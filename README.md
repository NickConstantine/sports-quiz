# Bob's Sports Quiz

A relaxed sports trivia game made for Bob, inspired by the format of
[Lace's PNW Plant Quiz](https://nickconstantine.github.io/plant-quiz/).

**[Play the quiz](https://nickconstantine.github.io/sports-quiz/)**

## The game

- 12 questions per round: three each about Minnesota Golden Gophers men's
  basketball, the Minnesota Timberwolves, the Minnesota Vikings, and the
  Los Angeles Lakers circa 1967 (the 1966-67 and 1967-68 seasons).
- 32 original questions with shuffled choices and no repeated questions in a round.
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
histories. Lakers questions distinguish the two seasons surrounding 1967.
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

## Publishing

GitHub Pages serves the root of `main`, matching the simple static-site publishing
approach of the reference quiz. Push changes to `main` to update the live game.
The `.nojekyll` file disables unnecessary Jekyll processing.

Theme previews: append `?scoutTheme=light` or `?scoutTheme=dark` to the URL.
