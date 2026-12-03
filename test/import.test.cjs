const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parseCsv, normalizeNba, normalizeNfl, normalizeNcaa, selectGames } = require("../scripts/build-question-pool.cjs");

test("CSV import handles quoted dates, escaped quotes, CRLF, and invalid rows", () => {
  const [row] = parseCsv('date,name\r\n"Sep 18, 1970","A ""quoted"" name"\r\n');
  assert.equal(row.date, "Sep 18, 1970");
  assert.equal(row.name, 'A "quoted" name');
  assert.throws(() => parseCsv('a,b\n"unfinished,b'), /Unterminated/);
  assert.throws(() => parseCsv("a,b\n1,2,3"), /column mismatch/);
});

test("NBA import preserves the selected team's side and excludes non-1960s Lakers", () => {
  const base = { team_id: "LAL", game_id: "196701010BOS", date_game: "1/1/1967",
    year_id: "1967", opp_id: "BOS", pts: "110", opp_pts: "115", is_playoffs: "0", sourceLine: 3 };
  const games = normalizeNba([base, { ...base, team_id: "MIN" },
    { ...base, date_game: "1/1/1970", opp_id: "OUT_OF_SCOPE" }], "LAL");
  assert.equal(games.length, 1);
  assert.equal(games[0].opponent, "Boston Celtics");
  assert.equal(games[0].scored, 110);
  assert.equal(games[0].allowed, 115);
  assert.equal(games[0].date, "1967-01-01");
  assert.throws(() => normalizeNba([{ ...base, opp_id: "UNKNOWN" }], "LAL"), /Unknown opponent/);
});

test("NFL import orients away scores correctly and rejects missing scores", () => {
  const row = { "Home.Team": "Chicago Bears", "Away.Team": "Minnesota Vikings",
    "Home.Team.Score": "13", "Away.Team.Score": "27", "Game.Date": "Sep 20, 1970",
    "Season.Year": "1970", Week: "1", sourceLine: 4 };
  const [away] = normalizeNfl([row]);
  assert.equal(away.scored, 27);
  assert.equal(away.allowed, 13);
  const [home] = normalizeNfl([{ ...row, "Home.Team": "Minnesota Vikings", "Away.Team": "Chicago Bears" }]);
  assert.equal(home.scored, 13);
  assert.equal(home.allowed, 27);
  assert.throws(() => normalizeNfl([{ ...row, "Home.Team.Score": "" }]), /Invalid opponent score/);
});

test("NCAA import reconstructs dates across calendar years and handles losing scores", () => {
  const teams = [{ TeamID: "1278", TeamName: "Minnesota" }, { TeamID: "1234", TeamName: "Opponent" }];
  const calendars = [{ Season: "2000", DayZero: "1999-11-01 00:00:00" }];
  const row = { Season: "2000", DayNum: "75", WTeamID: "1234", LTeamID: "1278",
    WScore: "80", LScore: "70", sourceLine: 5 };
  const [game] = normalizeNcaa([row], teams, calendars);
  assert.equal(game.date, "2000-01-15");
  assert.equal(game.scored, 70);
  assert.equal(game.allowed, 80);
  assert.throws(() => normalizeNcaa([row], teams, []), /Missing NCAA calendar/);
});

test("selection requires distinct completed games and balances seasons deterministically", () => {
  const games = Array.from({ length: 10 }, (_, i) => ({
    id: String(i), date: `200${i < 5 ? 0 : 1}-01-0${i % 5 + 1}`, season: i < 5 ? 2000 : 2001,
    scored: 100, allowed: 90
  }));
  const selected = selectGames(games, 6);
  assert.equal(selected.filter(g => g.season === 2000).length, 3);
  assert.deepEqual(selectGames([...games].reverse(), 6), selected);
  assert.throws(() => selectGames([...games, games[0]], 6), /Duplicate game/);
  assert.throws(() => selectGames(games, 11), /Need 11/);
});
