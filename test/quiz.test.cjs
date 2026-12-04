const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const { validatePool } = require("../scripts/build-question-pool.cjs");

const root = join(__dirname, "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const engine = html.match(/<script id="quiz-engine">([\s\S]*?)<\/script>/)[1];
const bankText = html.match(/<script id="quiz-bank" type="application\/json">([\s\S]*?)<\/script>/)[1];
const quiz = runInNewContext(`${engine}\nSportsQuiz;`, {
  document: { getElementById: () => ({ textContent: bankText }) }
});
const sourceBank = Array.from(quiz.teams).flatMap(team =>
  JSON.parse(readFileSync(join(root, "questions", `${team}.json`), "utf8")).map(q => ({ ...q, team })));

function seededRandom(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

test("shipped lore pool matches its editable sources and meets quality/size constraints", () => {
  validatePool(sourceBank);
  assert.deepEqual(JSON.parse(bankText), sourceBank);
  assert.equal(engine.trim(), readFileSync(join(root, "scripts", "quiz-engine.js"), "utf8").trim());
  for (const q of quiz.bank) {
    assert.ok(q.choices.includes(q.answer));
    assert.doesNotMatch(q.prompt, /how many points did the (?:Wolves|Vikings|Lakers|Gophers) (?:score|allow) vs\./i);
  }
});

test("pool validator rejects duplicate facts-by-prompt and ambiguous choices", () => {
  const duplicate = [...sourceBank, { ...sourceBank[0], id: "gophers-extra-id" }];
  assert.throws(() => validatePool(duplicate), /duplicate question/);
  const invalid = [{ ...sourceBank[0], choices: ["Same", "same", "Other", "Another"] }, ...sourceBank.slice(1)];
  assert.throws(() => validatePool(invalid), /distinct choices/);
});

test("every round includes all five teams, eight people questions and two pivotal moments", () => {
  const thirdAppearances = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const game = quiz.createGame(seededRandom(seed));
    const seen = new Set(), counts = {}, topics = { person: 0, lore: 0, moment: 0 };
    for (let i = 0; i < quiz.length; i++) {
      const q = game.state.current;
      assert.ok(!seen.has(q.id));
      seen.add(q.id);
      counts[q.team] = (counts[q.team] || 0) + 1;
      topics[["player", "coach"].includes(q.topic) ? "person" : q.topic]++;
      assert.equal(new Set(q.choices).size, 4);
      game.answer((seed + i) % 3 ? q.answer : q.choices.find(c => c !== q.answer));
      assert.equal(game.next(), i < quiz.length - 1);
    }
    assert.deepEqual(Object.keys(counts).sort(), [...quiz.teams].sort());
    assert.deepEqual(Object.values(counts).sort(), [2, 2, 2, 3, 3]);
    assert.deepEqual(topics, { person: 8, lore: 2, moment: 2 });
    for (const [team, count] of Object.entries(counts)) if (count === 3) thirdAppearances.add(team);
  }
  assert.equal(thirdAppearances.size, 5);
});

test("scoring stays honest, never subtracts points, and ignores double answers", () => {
  const game = quiz.createGame(seededRandom(5));
  assert.throws(() => game.next(), /Answer this question/);
  assert.throws(() => game.answer("not a choice"), /Invalid answer/);
  assert.equal(game.state.answered, false);
  const firstPoints = (game.state.current.level + 1) * 10;
  assert.equal(game.answer(game.state.current.answer).points, firstPoints);
  assert.equal(game.state.level, 1);
  assert.equal(game.answer(game.state.current.answer), null);
  assert.equal(game.state.score, firstPoints);
  game.next();
  const nextPoints = (game.state.current.level + 1) * 10;
  assert.equal(game.answer(game.state.current.answer).points, nextPoints);
  assert.equal(game.state.level, 2);
  game.next();
  const wrong = game.state.current.choices.find(c => c !== game.state.current.answer);
  assert.equal(game.answer(wrong).points, 0);
  assert.equal(game.state.score, firstPoints + nextPoints);
  assert.equal(game.state.level, 1);
  assert.equal(game.state.streak, 0);
  assert.equal(game.state.bestStreak, 2);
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

test("every score earns a warm fan title without falsely claiming a perfect game", () => {
  const ranks = new Set();
  for (let correct = 0; correct <= quiz.length; correct++) {
    const result = quiz.celebration(correct);
    assert.ok(result.rank.length > 0);
    assert.match(result.message, /Bob/);
    assert.doesNotMatch(`${result.message} ${result.title}`, /failed|poor|bad|try harder/i);
    if (correct < quiz.length) assert.doesNotMatch(result.message, /perfect/i);
    ranks.add(result.rank);
  }
  assert.equal(ranks.size, 5);
  assert.match(quiz.feedback(true, 1, 3, 20), /3 straight.*\+20/);
  assert.doesNotMatch(quiz.feedback(false, 0, 0, 0), /wrong|incorrect|lost|fail|perfect/i);
  assert.throws(() => quiz.celebration(13), /Invalid/);
});
