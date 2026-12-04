"use strict";
const SportsQuiz = (() => {
  const bank = JSON.parse(document.getElementById("quiz-bank").textContent)
    .map(q => ({ ...q, answer: q.choices[0] }));
  const teams = ["gophers", "wolves", "vikings", "lakers", "twins"];
  const names = {
    gophers: "Golden Gophers basketball", wolves: "Minnesota Timberwolves",
    vikings: "Minnesota Vikings", lakers: "Minneapolis Lakers", twins: "Minnesota Twins"
  };
  const levels = ["Warm-up", "All-Star", "Legend"];
  const length = 12;

  function shuffle(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function celebration(correct) {
    if (!Number.isInteger(correct) || correct < 0 || correct > length) throw new Error("Invalid correct-answer count.");
    const rank = correct === length ? "Hall of Fame Fan"
      : correct >= 9 ? "All-Star Storyteller"
        : correct >= 6 ? "Sports Aficionado"
          : correct >= 3 ? "Hometown Enthusiast" : "Sports Story Explorer";
    const message = correct === length ? "A perfect round, Bob! Your sports knowledge deserves a standing ovation."
      : correct >= 9 ? "What a round, Bob! You've got a wonderful feel for the people behind the legends."
        : correct >= 6 ? "Well played, Bob! You're building a terrific collection of sports stories."
          : correct >= 3 ? "Great company, great stories, Bob. Every new discovery adds to your playbook!"
            : "Thanks for playing, Bob! Every legend starts with curiosity. You've got new stories to share.";
    return { rank, message, title: correct === length ? "Take a bow, Bob!" : "You're on the team, Bob!" };
  }

  function feedback(correct, index, streak, points) {
    const cheers = ["That's the spirit, Bob!", "Great call, Bob!", "You know your sports!", "Nicely played, Bob!"];
    const discoveries = ["A new story, Bob!", "One for your playbook!", "Keep exploring, Bob!", "Good company, new lore!"];
    if (correct && streak >= 3) return `On a roll, Bob! ${streak} straight! +${points}. `;
    return correct ? `${cheers[index % cheers.length]} +${points}. ` : `${discoveries[index % discoveries.length]} `;
  }

  function createGame(random = Math.random) {
    // Every team appears twice; two randomly chosen teams get a third question.
    const schedule = [...shuffle(teams, random), ...shuffle(teams, random), ...shuffle(teams, random).slice(0, 2)];
    const topics = shuffle([...Array(8).fill("person"), "lore", "lore", "moment", "moment"], random);
    const state = {
      index: 0, score: 0, correct: 0, streak: 0, bestStreak: 0, level: 0, peak: 0,
      current: null, answered: false, used: []
    };
    function pick() {
      const available = bank.filter(q => q.team === schedule[state.index] && !state.used.includes(q.id) &&
        (topics[state.index] === "person" ? ["player", "coach"].includes(q.topic) : q.topic === topics[state.index]));
      if (!available.length) throw new Error("No unused question available for this team and topic.");
      const distance = Math.min(...available.map(q => Math.abs(q.level - state.level)));
      const question = shuffle(available.filter(q => Math.abs(q.level - state.level) === distance), random)[0];
      state.current = { ...question, choices: shuffle(question.choices, random) };
      state.used.push(question.id);
      state.peak = Math.max(state.peak, question.level);
      state.answered = false;
    }
    pick();
    return {
      state,
      answer(choice) {
        if (state.answered) return null;
        if (!state.current.choices.includes(choice)) throw new Error("Invalid answer choice.");
        const correct = choice === state.current.answer;
        const points = correct ? (state.current.level + 1) * 10 : 0;
        state.answered = true;
        state.score += points;
        state.correct += Number(correct);
        state.streak = correct ? state.streak + 1 : 0;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        state.level = Math.max(0, Math.min(2, state.level + (correct ? 1 : -1)));
        return { correct, points };
      },
      next() {
        if (!state.answered) throw new Error("Answer this question before continuing.");
        if (state.index === length - 1) return false;
        state.index++;
        pick();
        return true;
      }
    };
  }
  return { bank, teams, names, levels, length, createGame, celebration, feedback };
})();
