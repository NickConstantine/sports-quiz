# Bob's Sports Quiz

A relaxed, encouraging quiz about the people and stories behind Minnesota sports.
Inspired by [Lace's PNW Plant Quiz](https://nickconstantine.github.io/plant-quiz/).

**[Play the quiz](https://nickconstantine.github.io/sports-quiz/)**

## Round two: people, personalities, and pivotal moments

The old bulk box-score questions have been replaced with **1,006 authored lore
questions**. There are no randomly sampled game-score questions or generated
numerical distractors.

| Team | Questions | Focus |
| --- | ---: | --- |
| Golden Gophers men's basketball | 200 | Players, coaches, traditions, NCAA/NIT moments |
| Minnesota Timberwolves | 200 | Personalities, nicknames, signature skills, playoff runs |
| Minnesota Vikings | 201 | Legends, coaches, celebrations, postseason and memorable games |
| Minneapolis Lakers | 200 | The original Minneapolis era, 1947-1960 |
| Minnesota Twins | 205 | Players, managers, baseball lore, World Series memories |

The Lakers moved to Los Angeles in **1960**, not 1967. Their tile now uses the
historic Minneapolis mark, and questions focus on that Minnesota chapter.
College questions distinguish vacated accomplishments from official records.

Each 12-question round includes:

- Every team at least twice; two randomly chosen teams appear a third time.
- **Eight player/coach questions, two traditions/lore questions, and two pivotal
  moments**, in shuffled order.
- Four shuffled answer choices, no repeated question within a round, and
  immediate explanations with supporting source links.
- Adaptive difficulty: correct answers move the target up one level; other
  answers ease it down. The closest unused difficulty for the team/topic is used.
- Warm-up / All-Star / Legend questions earn 10 / 20 / 30 points for correct
  answers. **No points are deducted.** The scoreboard remains an honest count of
  points and correct answers; peak difficulty means the hardest question shown.

Every round ends with encouragement and a fan title: Sports Story Explorer,
Hometown Enthusiast, Sports Aficionado, All-Star Storyteller, or Hall of Fame Fan.
New discoveries are welcomed, correct answers celebrated, and streaks cheered.
Only a genuinely perfect round is described as perfect.

## Mobile-first and offline

Unboxed team logos identify the subjects without suggesting selectable filters.
Larger team marks and names make the home screen easier to read on phones.
The home screen labels the historic Minneapolis team simply "Lakers".
Question screens use the available height for larger answer buttons, with the
scoreboard at the top and the Next action near the bottom.
Answer text starts at 22–28px in portrait layouts and only scales down when a
long answer needs more room to keep the question and feedback on one screen.

Large answer buttons, a full-width play button on phones, safe-area spacing,
compact landscape layouts, and automatic light/dark appearance. Content is never
clipped to hide overflow; extreme zoom or unusually small viewports may scroll.

Keyboard: 1-4 to answer; Enter on the focused Next button to continue.
Feedback is announced to screen readers, and correct answers are marked with text
as well as color.

Open `index.html` directly in a browser. All questions, logos, styles, and scripts
are embedded. No installation, runtime network requests, timer, sign-in, tracking,
cookies, or saved personal data. Source links open only when selected.

## Editing and validation

Editable questions live in `questions/<team>.json`. Each question has a stable ID,
difficulty (0-2), topic (`player`, `coach`, `lore`, `moment`), short prompt, four
choices **with the correct answer first**, concise explanation, and source URL.
Questions use original wording; sources support the underlying facts.

Game selection, scoring, and celebration logic live in `scripts/quiz-engine.js`.
After editing content or that engine, rebuild the self-contained HTML and test:

```powershell
npm run build:pool
npm test
```

Node.js 22+ is required for development, but not to play. The build has no external
dependencies and needs no network. It validates at least 200 questions per team,
unique IDs/prompts, four distinct choices, topic coverage, source URLs, and a
minimum 65% player/coach focus per pool. It embeds the questions and engine into
`index.html`; edit the source files rather than the generated script/data blocks.

Tests check source/build parity, content integrity, all five teams in every round,
the people-first topic mix, adaptive scoring, duplicate-answer protection,
replay, and positive but honest celebrations at every possible result.

## Sources and team marks

Individual questions link to team/league histories and biographies, the Naismith
and Pro Football Halls of Fame, the National Baseball Hall of Fame, SABR, Sports
Reference, and historical encyclopedia entries. Links and relevant supporting
pages were checked during curation; these are historical questions, not live feeds.

Embedded identification marks:
[Gophers](https://a.espncdn.com/i/teamlogos/ncaa/500/135.png),
[Timberwolves](https://a.espncdn.com/i/teamlogos/nba/500/min.png),
[Vikings](https://a.espncdn.com/i/teamlogos/nfl/500/min.png),
[Twins](https://a.espncdn.com/i/teamlogos/mlb/500/min.png), and
[historic Minneapolis Lakers](https://www.sportslogos.net/logos/view/ehdguza6e3dn3h2ay4cbulnpn/Minneapolis-Lakers-Logo/1948/Primary-Logo).
Team marks belong to their respective owners. This is an unofficial fan-made game,
not affiliated with or endorsed by any team or league. No player photos or
third-party question-bank text are included.

## Publishing

GitHub Pages serves the root of `main`. Rebuild and test, then push to `main` to
update the game. `.nojekyll` disables unnecessary Jekyll processing.

Theme previews: append `?scoutTheme=light` or `?scoutTheme=dark` to the URL.
