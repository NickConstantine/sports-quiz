const { readFile, writeFile } = require("node:fs/promises");
const { join } = require("node:path");

const teams = ["gophers", "wolves", "vikings", "lakers", "twins"];
const topics = ["player", "coach", "lore", "moment"];
const root = join(__dirname, "..");

function validatePool(bank) {
  const ids = new Set(), prompts = new Set();
  for (const q of bank) {
    const fail = message => { throw new Error(`${q.id || "Unnamed question"}: ${message}`); };
    if (!teams.includes(q.team) || !q.id?.startsWith(`${q.team}-`)) fail("invalid team or ID");
    if (ids.has(q.id)) fail("duplicate ID");
    ids.add(q.id);
    if (!Number.isInteger(q.level) || q.level < 0 || q.level > 2) fail("invalid difficulty");
    if (!topics.includes(q.topic)) fail("invalid topic");
    for (const field of ["prompt", "explanation", "source"]) {
      if (typeof q[field] !== "string" || !q[field].trim()) fail(`missing ${field}`);
    }
    const normalized = q.prompt.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (prompts.has(normalized)) fail("duplicate question");
    prompts.add(normalized);
    if (!Array.isArray(q.choices) || q.choices.length !== 4 ||
        q.choices.some(c => typeof c !== "string" || !c.trim()) ||
        new Set(q.choices.map(c => c.trim().toLowerCase())).size !== 4) fail("need four distinct choices");
    if (new URL(q.source).protocol !== "https:") fail("source must use HTTPS");
  }
  for (const team of teams) {
    const pool = bank.filter(q => q.team === team);
    if (pool.length < 200) throw new Error(`${team}: need at least 200 questions, found ${pool.length}`);
    if (pool.filter(q => ["player", "coach"].includes(q.topic)).length < pool.length * 0.65) {
      throw new Error(`${team}: at least 65% of questions must focus on people`);
    }
    for (const topic of topics) {
      if (pool.filter(q => q.topic === topic).length < 8) throw new Error(`${team}: need eight ${topic} questions`);
    }
    if (new Set(pool.map(q => q.level)).size !== 3) throw new Error(`${team}: missing difficulty level`);
  }
}

async function main() {
  const bank = (await Promise.all(teams.map(async team => {
    const rows = JSON.parse(await readFile(join(root, "questions", `${team}.json`), "utf8"));
    return rows.map(q => ({ ...q, team }));
  }))).flat();
  validatePool(bank);
  const path = join(root, "index.html");
  let html = await readFile(path, "utf8");
  const engine = await readFile(join(__dirname, "quiz-engine.js"), "utf8");
  const dataMarker = /<script id="quiz-(?:history|bank)" type="application\/json">[\s\S]*?<\/script>/;
  const engineMarker = /(<script id="quiz-engine">)[\s\S]*?(<\/script>)/;
  if (!dataMarker.test(html) || !engineMarker.test(html)) throw new Error("Missing quiz build markers");
  html = html.replace(dataMarker, () =>
    `<script id="quiz-bank" type="application/json">${JSON.stringify(bank).replace(/</g, "\\u003c")}</script>`);
  html = html.replace(engineMarker, (_, open, close) => `${open}\n${engine}\n  ${close}`);
  await writeFile(path, html, "utf8");
  for (const team of teams) console.log(`${team}: ${bank.filter(q => q.team === team).length} lore questions`);
  console.log(`Total: ${bank.length}. Embedded data and engine updated.`);
}

module.exports = { validatePool };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
