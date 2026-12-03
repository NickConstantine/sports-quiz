# Bob's Sports Quiz

A relaxed sports trivia game made for Bob, inspired by the format of
[Lace's PNW Plant Quiz](https://nickconstantine.github.io/plant-quiz/).

**[Play the quiz](https://nickconstantine.github.io/sports-quiz/)**

## The game

- 12 questions per round: three each about Minnesota Golden Gophers men's
  basketball, the Minnesota Timberwolves, the Minnesota Vikings, and the
  Los Angeles Lakers of the 1960s.
- **2,080 questions: 520 per team**, with shuffled choices and no repeated
  questions in a round. Each team has eight introductory history questions and
  512 additional archival questions, each based on a different game.
- Adaptive difficulty: a correct answer moves the target up one level; an
  incorrect answer moves it down. If that team's unused questions at the target
  level run out, the closest available level is used.
- Easy / All-Star / Legend questions earn 10 / 20 / 30 points respectively.
  Wrong answers cost nothing. Peak difficulty means the hardest question shown.
- Immediate explanations and source links, a final scoreboard, and replay.
- No timer, sign-in, tracking, cookies, external assets, or saved personal data.
- Big buttons, keyboard controls (1-4 to answer; Enter on the focused Next button),
  screen-reader feedback, and automatic light/dark appearance.
- Compact portrait and landscape layouts designed to fit without scrolling.
  At extreme browser zoom or unusually small viewports, accessibility takes
  priority: content remains reachable rather than being clipped.
- Mobile-first welcome screen: a two-column team grid, larger tiles, safe-area
  spacing, and a full-width play button near the bottom. Wider screens expand
  to four columns; short landscape screens use a compact layout.

## Run locally

Open `index.html` directly in a browser. Everything needed to play is in that
single file, including the question bank. There is no build or installation.

To run the game-logic tests, use Node.js 22+:

```powershell
node --test
```

The tests cover question integrity, balanced non-repeating rounds, adaptive
difficulty, scoring, duplicate-answer protection, and replay initialization.

## Editing

The `quiz-engine` script in `index.html` contains the question bank and rules.
Each question row contains the team, difficulty (0-2), prompt, four choices
**with the correct answer first**, explanation, and source key. The game shuffles
choices before showing them. Keep at least three questions per team so a round
can always finish.

Historical facts are linked to the University of Minnesota, Pro Football Hall of
Fame, Vikings coaching history, Basketball Reference, and referenced team/season
histories. All Lakers archive questions concern Los Angeles games played from
1960 through 1969; the introductory Lakers questions focus on 1966-68.
Team logos are embedded in the HTML, so they work offline without requests to
third-party servers. Sources: ESPN's public CDN for the
[Golden Gophers](https://a.espncdn.com/i/teamlogos/ncaa/500/135.png),
[Timberwolves](https://a.espncdn.com/i/teamlogos/nba/500/min.png),
[Vikings](https://a.espncdn.com/i/teamlogos/nfl/500/min.png), and
[Lakers](https://a.espncdn.com/i/teamlogos/nba/500/lal.png).
Team marks belong to their respective owners and identify the quiz's subjects;
no affiliation or endorsement is implied. The Lakers tile uses their modern
identification mark; its trivia still focuses on 1966-68.
No player photos or copied question-bank text are included.
This is an unofficial fan-made game, not affiliated with any team or league.

## Expanded question pool and sources

The expanded pool is **game-result trivia**, not 2,000 individually researched
player biographies or milestones. Questions ask about opponents, points scored,
points allowed, or victory/defeat margins. A given game contributes exactly one
question, not multiple rewordings of the same fact. Numerical distractors are
generated; correct answers and explanations are derived from recorded results.
Opponent questions use other opponents from the same archived season.

| Team | Questions | Archival coverage |
| --- | ---: | --- |
| Golden Gophers men's basketball | 520 | 1984-85 through 2021-22 NCAA seasons |
| Timberwolves | 520 | 1989-90 through 2014-15 NBA seasons |
| Vikings | 520 | 1970 through 2015 NFL seasons (including January 2016) |
| Los Angeles Lakers | 520 | Games played October 1960 through December 1969 |

These are historical snapshots, not live feeds. Games are sampled across seasons
to avoid concentrating on just a few years. Ties are excluded. College results
describe games as played, including games later vacated; they do not imply that
vacated wins or titles count in official records.

Data attribution and reproducibility:

- [FiveThirtyEight Historical NBA Elo](https://github.com/fivethirtyeight/data/tree/4c1ff5e3aef1816ae04af63218015066e186c147/nba-elo),
  with game information from Basketball Reference, licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Changes: selected team/game facts, normalized dates and names, and original
  question/distractor generation; Elo ratings are not used.
- [NFL-ELO-Data by cabyrd4](https://github.com/cabyrd4/NFL-ELO-Data/tree/6155fb48a0db8183416cc089052b138ecade5937),
  an archive of individual results collected from Pro Football Reference.
- [Kaggle NCAA men's data mirror](https://github.com/joshmccoy2/NCAA_March_Madness/tree/32a76162645bb42795c4c8da8f5ac915c7563919):
  compact results, team identifiers, and season calendars. NCAA DayNum values
  are converted using the matching DayZero calendar, never guessed.

The HTML's `quiz-history` JSON contains the selected source records, pinned
upstream URLs, SHA-256 checksums, and original CSV row numbers. Each question
also links to its NBA box score, NFL weekly results, or NCAA season schedule.
No upstream question-bank text is copied.

To reproduce the embedded pool (Node.js 22+, network access on the first run):

```powershell
npm run build:pool
node --test
```

The build caches downloads in the OS temporary directory, validates checksums,
and replaces only the generated `quiz-history` JSON in `index.html`. An existing
cache can be supplied with `npm run build:pool -- --cache "C:\path\to\cache"`.
Raw CSV files are not needed to play and are not shipped with the site.
The tests enforce the actual 520-per-team threshold, unique games/prompts,
four distinct choices, answer derivation, the Lakers decade restriction,
date/score normalization, and complete balanced rounds.

## Publishing

GitHub Pages serves the root of `main`, matching the simple static-site publishing
approach of the reference quiz. Push changes to `main` to update the live game.
The `.nojekyll` file disables unnecessary Jekyll processing.

Theme previews: append `?scoutTheme=light` or `?scoutTheme=dark` to the URL.
