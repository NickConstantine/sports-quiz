const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");
const engine = html.match(/<script id="quiz-engine">([\s\S]*?)<\/script>/)[1];
const historyText = html.match(/<script id="quiz-history" type="application\/json">([\s\S]*?)<\/script>/)[1];
const history = JSON.parse(historyText);
const quiz = runInNewContext(`${engine}\nSportsQuiz;`, {
  document: { getElementById: () => ({ textContent: historyText }) }
});

function seededRandom(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

test("question bank has unambiguous choices, sources, and all difficulty levels per team", () => {
  for (const q of quiz.bank) {
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4);
    assert.ok(q.choices.includes(q.answer));
    assert.equal(new URL(q.source).protocol, "https:");
  }
  for (const team of quiz.teams) {
    assert.equal(new Set(quiz.bank.filter(q => q.team === team).map(q => q.level)).size, 3);
  }
});

test("each team exceeds 500 unique questions with one archive question per distinct game", () => {
  assert.equal(quiz.bank.length, 2080);
  assert.equal(new Set(quiz.bank.map(q => q.id)).size, quiz.bank.length);
  assert.equal(new Set(quiz.bank.map(q => q.prompt)).size, quiz.bank.length);
  for (const team of quiz.teams) {
    const questions = quiz.bank.filter(q => q.team === team);
    assert.equal(questions.length, 520);
    const archive = questions.filter(q => q.gameId);
    assert.equal(new Set(archive.map(q => q.gameId)).size, 512);
    assert.equal(new Set(history.games[team].map(g => g.date)).size, 512);
    for (const q of archive) {
      const game = history.games[team].find(g => g.id === q.gameId);
      const expected = [game.opponent, String(game.scored), String(game.allowed),
        String(Math.abs(game.scored - game.allowed))][q.questionType];
      assert.equal(q.answer, expected);
      assert.ok(q.explanation.includes(game.opponent));
      assert.ok(q.explanation.includes(String(game.scored)));
      assert.ok(q.explanation.includes(String(game.allowed)));
      assert.ok(game.sourceLine >= 2);
      if (team === "lakers") assert.match(game.date, /^196\d-/);
    }
  }
});

test("rounds stay balanced and unique across varied random seeds and answer patterns", () => {
  for (let seed = 1; seed <= 120; seed++) {
    const game = quiz.createGame(seededRandom(seed));
    const seen = new Set();
    const counts = {};
    for (let i = 0; i < quiz.length; i++) {
      const q = game.state.current;
      assert.ok(!seen.has(q.id));
      seen.add(q.id);
      counts[q.team] = (counts[q.team] || 0) + 1;
      assert.equal(new Set(q.choices).size, 4);
      const choice = (seed + i) % 3 ? q.answer : q.choices.find(c => c !== q.answer);
      game.answer(choice);
      assert.equal(game.next(), i < quiz.length - 1);
    }
    assert.deepEqual(Object.values(counts), [3, 3, 3, 3]);
  }
});

test("scoring uses displayed difficulty, adjusts up and down, and ignores double answers", () => {
  const game = quiz.createGame(seededRandom(5));
  assert.throws(() => game.next(), /Answer this question/);
  assert.throws(() => game.answer("not a choice"), /Invalid answer/);
  assert.equal(game.state.answered, false);
  assert.equal(game.answer(game.state.current.answer).points, 10);
  assert.equal(game.state.level, 1);
  assert.equal(game.answer(game.state.current.answer), null);
  assert.equal(game.state.score, 10);
  game.next();
  assert.equal(game.answer(game.state.current.answer).points, 20);
  assert.equal(game.state.level, 2);
  game.next();
  const wrong = game.state.current.choices.find(c => c !== game.state.current.answer);
  assert.equal(game.answer(wrong).points, 0);
  assert.equal(game.state.level, 1);
  assert.equal(game.state.streak, 0);
  assert.equal(game.state.bestStreak, 2);
  assert.equal(game.state.peak, 2);
});

test("perfect and zero-score rounds finish cleanly and replay starts fresh", () => {
  for (const correct of [true, false]) {
    const game = quiz.createGame(seededRandom(42));
    let expectedScore = 0;
    for (let i = 0; i < quiz.length; i++) {
      const q = game.state.current;
      if (correct) expectedScore += (q.level + 1) * 10;
      game.answer(correct ? q.answer : q.choices.find(c => c !== q.answer));
      game.next();
    }
    assert.equal(game.state.score, expectedScore);
    assert.equal(game.state.correct, correct ? 12 : 0);
    assert.equal(game.state.bestStreak, correct ? 12 : 0);
  }
  const fresh = quiz.createGame();
  assert.equal(fresh.state.score, 0);
  assert.equal(fresh.state.index, 0);
  assert.equal(fresh.state.used.length, 1);
});
