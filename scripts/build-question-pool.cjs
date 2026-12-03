const { createHash } = require("node:crypto");
const { readFile, writeFile, mkdir } = require("node:fs/promises");
const { join } = require("node:path");
const { tmpdir } = require("node:os");

const sources = {
  nba: {
    url: "https://raw.githubusercontent.com/fivethirtyeight/data/4c1ff5e3aef1816ae04af63218015066e186c147/nba-elo/nbaallelo.csv",
    sha256: "d46ed3540ee8d9eca31b3e94cc8c777e0be5156173d814ebf65b8195e8d616bc",
    credit: "FiveThirtyEight Historical NBA Elo; game information from Basketball Reference (CC BY 4.0)."
  },
  nfl: {
    url: "https://raw.githubusercontent.com/cabyrd4/NFL-ELO-Data/6155fb48a0db8183416cc089052b138ecade5937/all_nfl_game_history.csv",
    sha256: "41a104a844f7dc2ca2bf5a1fb18014025a441cae92d5c5aaea59fa6994d619ec",
    credit: "cabyrd4/NFL-ELO-Data; individual game facts originally collected from Pro Football Reference."
  },
  ncaa: {
    url: "https://raw.githubusercontent.com/joshmccoy2/NCAA_March_Madness/32a76162645bb42795c4c8da8f5ac915c7563919/MRegularSeasonCompactResults.csv",
    sha256: "f8ef74b8c5eab66fd230ce3142ff34acb278f18ba0e80c3220cd3db2e7b77939",
    credit: "Kaggle NCAA men's compact results, mirrored by joshmccoy2/NCAA_March_Madness."
  },
  teams: {
    url: "https://raw.githubusercontent.com/joshmccoy2/NCAA_March_Madness/32a76162645bb42795c4c8da8f5ac915c7563919/MTeams.csv",
    sha256: "a43d8dd2b09cd19a845974b4e85816a5928978f703fcbbe2c94bcdcf15a597a5",
    credit: "Matching Kaggle men's NCAA team identifiers and names."
  },
  seasons: {
    url: "https://raw.githubusercontent.com/joshmccoy2/NCAA_March_Madness/32a76162645bb42795c4c8da8f5ac915c7563919/MSeasons.csv",
    sha256: "a2791f8f832ecbf7cf8203d9d932aff28815fe0cca7276a29fbd7b44c0395f87",
    credit: "Matching Kaggle NCAA season calendar (1985-2022)."
  }
};

const nbaNames = {
  ATL: "Atlanta Hawks", BAL: "Baltimore Bullets", BOS: "Boston Celtics",
  BRK: "Brooklyn Nets", CHA: "Charlotte Bobcats", CHH: "Charlotte Hornets",
  CHI: "Chicago Bulls", CHO: "Charlotte Hornets", CHP: "Chicago Packers",
  CHZ: "Chicago Zephyrs", CIN: "Cincinnati Royals", CLE: "Cleveland Cavaliers",
  DAL: "Dallas Mavericks", DEN: "Denver Nuggets", DET: "Detroit Pistons",
  GSW: "Golden State Warriors", HOU: "Houston Rockets", IND: "Indiana Pacers",
  LAC: "LA Clippers", LAL: "LA Lakers", MEM: "Memphis Grizzlies", MIA: "Miami Heat",
  MIL: "Milwaukee Bucks", MIN: "Minnesota Timberwolves", NJN: "New Jersey Nets",
  NOH: "New Orleans Hornets", NOK: "NO/OKC Hornets", NOP: "New Orleans Pelicans",
  NYK: "New York Knicks", OKC: "Oklahoma City Thunder", ORL: "Orlando Magic",
  PHI: "Philadelphia 76ers", PHO: "Phoenix Suns", PHW: "Philadelphia Warriors",
  POR: "Portland Trail Blazers", SAC: "Sacramento Kings", SAS: "San Antonio Spurs",
  SDR: "San Diego Rockets", SEA: "Seattle SuperSonics", SFW: "San Francisco Warriors",
  STL: "St. Louis Hawks", SYR: "Syracuse Nationals", TOR: "Toronto Raptors",
  UTA: "Utah Jazz", VAN: "Vancouver Grizzlies", WAS: "Washington Wizards",
  WSB: "Washington Bullets"
};

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '"') {
      if (quoted && input[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(field); field = "";
    } else if (c === "\n" && !quoted) {
      row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = "";
    } else field += c;
  }
  requireValue(!quoted, "Unterminated CSV quote.");
  if (field || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  const headers = rows.shift();
  requireValue(headers?.length > 1, "Missing CSV header.");
  return rows.filter(r => r.some(Boolean)).map((r, i) => {
    requireValue(r.length === headers.length, `CSV column mismatch at row ${i + 2}.`);
    return Object.fromEntries([...headers.map((h, j) => [h, r[j]]), ["sourceLine", i + 2]]);
  });
}

function integer(value, label) {
  requireValue(/^\d+$/.test(String(value)), `Invalid ${label}: ${value}`);
  return Number(value);
}

function isoDate(value) {
  const date = value instanceof Date ? value : new Date(
    /^\d{4}-\d{2}-\d{2}/.test(value) ? `${value.slice(0, 10)}T00:00:00Z` : `${value} UTC`
  );
  requireValue(Number.isFinite(date.getTime()), `Invalid date: ${value}`);
  return date.toISOString().slice(0, 10);
}

function game(id, date, season, opponent, scored, allowed, sourceLine, extra = {}) {
  requireValue(opponent, `Unknown opponent for ${id}.`);
  return {
    id, date: isoDate(date), season: integer(season, "season"), opponent,
    scored: integer(scored, "team score"), allowed: integer(allowed, "opponent score"),
    sourceLine, ...extra
  };
}

function normalizeNba(rows, code) {
  return rows.filter(r => r.team_id === code)
    .filter(r => code !== "LAL" || (isoDate(r.date_game) >= "1960-01-01" && isoDate(r.date_game) <= "1969-12-31"))
    .map(r =>
    game(r.game_id, r.date_game, r.year_id, nbaNames[r.opp_id], r.pts, r.opp_pts,
      r.sourceLine, { playoffs: r.is_playoffs === "1" })
  );
}

function normalizeNfl(rows) {
  return rows.filter(r => [r["Home.Team"], r["Away.Team"]].includes("Minnesota Vikings"))
    .filter(r => Number(r["Season.Year"]) <= 2015).map(r => {
      const home = r["Home.Team"] === "Minnesota Vikings";
      const opponent = r[home ? "Away.Team" : "Home.Team"].replace("Washington Redskins", "Washington");
      return game(isoDate(r["Game.Date"]), r["Game.Date"], r["Season.Year"], opponent,
        r[home ? "Home.Team.Score" : "Away.Team.Score"],
        r[home ? "Away.Team.Score" : "Home.Team.Score"], r.sourceLine,
        { week: integer(r.Week, "NFL week") });
    });
}

function normalizeNcaa(rows, teamRows, seasonRows) {
  const names = new Map(teamRows.map(r => [r.TeamID, r.TeamName]));
  const calendars = new Map(seasonRows.map(r => [r.Season, r.DayZero.slice(0, 10)]));
  requireValue(names.get("1278") === "Minnesota", "Unexpected NCAA Minnesota identifier.");
  return rows.filter(r => [r.WTeamID, r.LTeamID].includes("1278"))
    .filter(r => Number(r.Season) <= 2022).map(r => {
      requireValue(calendars.has(r.Season), `Missing NCAA calendar for ${r.Season}.`);
      const date = new Date(`${calendars.get(r.Season)}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + integer(r.DayNum, "NCAA day number"));
      const won = r.WTeamID === "1278";
      const opponentId = won ? r.LTeamID : r.WTeamID;
      return game(`${r.Season}-${r.DayNum}-${opponentId}`, date, r.Season, names.get(opponentId),
        won ? r.WScore : r.LScore, won ? r.LScore : r.WScore, r.sourceLine);
    });
}

function selectGames(games, count = 512) {
  const ids = new Set(), dates = new Set(), seasons = new Map();
  for (const g of games) {
    requireValue(!ids.has(g.id) && !dates.has(g.date), `Duplicate game: ${g.id}`);
    ids.add(g.id); dates.add(g.date);
    if (g.scored === g.allowed) continue;
    if (!seasons.has(g.season)) seasons.set(g.season, []);
    seasons.get(g.season).push(g);
  }
  const hash = g => createHash("sha256").update(g.id).digest("hex");
  const groups = [...seasons].sort(([a], [b]) => a - b).map(([, group]) =>
    group.sort((a, b) => hash(a).localeCompare(hash(b))));
  const selected = [];
  // Round-robin seasons so large pools are not dominated by a handful of years.
  for (let i = 0; selected.length < count; i++) {
    let added = 0;
    for (const group of groups) {
      if (group[i] && selected.length < count) { selected.push(group[i]); added++; }
    }
    requireValue(added > 0, `Need ${count} distinct completed games; found ${selected.length}.`);
  }
  return selected.sort((a, b) => a.date.localeCompare(b.date));
}

async function loadSource(name, cache) {
  const path = join(cache, `${name}.csv`);
  let bytes;
  try { bytes = await readFile(path); }
  catch (error) {
    if (error.code !== "ENOENT") throw error;
    const response = await fetch(sources[name].url);
    requireValue(response.ok, `Source download failed (${response.status}): ${name}`);
    bytes = Buffer.from(await response.arrayBuffer());
    requireValue(createHash("sha256").update(bytes).digest("hex") === sources[name].sha256,
      `Source checksum mismatch: ${name}`);
    await writeFile(path, bytes);
  }
  requireValue(createHash("sha256").update(bytes).digest("hex") === sources[name].sha256,
    `Cached source checksum mismatch: ${name}`);
  return parseCsv(bytes.toString("utf8"));
}

async function main() {
  const args = process.argv.slice(2);
  requireValue(args.length === 0 || (args.length === 2 && args[0] === "--cache"),
    "Usage: node scripts\\build-question-pool.cjs [--cache DIRECTORY]");
  const cache = args[1] || join(tmpdir(), "bob-sports-quiz-sources");
  await mkdir(cache, { recursive: true });
  const loaded = Object.fromEntries(await Promise.all(Object.keys(sources).map(async name =>
    [name, await loadSource(name, cache)])));
  const history = {
    sources,
    games: {
      gophers: selectGames(normalizeNcaa(loaded.ncaa, loaded.teams, loaded.seasons)),
      wolves: selectGames(normalizeNba(loaded.nba, "MIN")),
      vikings: selectGames(normalizeNfl(loaded.nfl)),
      lakers: selectGames(normalizeNba(loaded.nba, "LAL"))
    }
  };
  const path = join(__dirname, "..", "index.html");
  const html = await readFile(path, "utf8");
  const marker = /(<script id="quiz-history" type="application\/json">)[\s\S]*?(<\/script>)/;
  requireValue(marker.test(html), "Missing quiz-history build marker.");
  const json = JSON.stringify(history).replace(/</g, "\\u003c");
  await writeFile(path, html.replace(marker, (_, open, close) => `${open}${json}${close}`), "utf8");
  for (const [team, games] of Object.entries(history.games)) {
    console.log(`${team}: ${games.length} distinct games (${games[0].date} to ${games.at(-1).date})`);
  }
}

module.exports = { parseCsv, normalizeNba, normalizeNfl, normalizeNcaa, selectGames };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
