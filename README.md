# Bindsite

Drug discovery in five-minute sessions: 67 lessons, spaced review, a word list and reminders. It's a plain website with no framework and no server of its own.

Live at https://bryanleetl.github.io/Bindsite/ (GitHub Pages serves the `main` branch as it is).

| Part | What it does |
|---|---|
| `content/` | The lessons, word list and drawings. **Edit these**, not `data.json`. Format in `content/README.md`. |
| `build.mjs` | Turns `content/` into `data.json`, checks quizzes for giveaways, and stamps a version number on every file. |
| `index.html`, `app.css`, `app.js` | The app. |
| `reminders.js` | Turns notifications on and talks to the reminder sender. |
| `sw.js` | Background helper: offline copy, and showing notifications. |
| `reminder-sender/` | The small Cloudflare Worker that sends reminders. |
| `tests/` | Plays every lesson and checks what happens when things go wrong. |

## Changing something

1. Edit the file, then run `node build.mjs`. **Always do this**, even for a change to `app.js` or `app.css`. Phones only pick up a new version when the version number changes.
2. Run the tests: `npm i --no-save playwright-core miniflare@4 axe-core`, then `node tests/app.test.mjs`. It needs Chrome. Add a word to run only matching tests, such as `node tests/app.test.mjs streak`.
3. Commit to `main`. The site updates in about a minute. Phones show the new version the second time the app is opened, or on the next tab change.

## Things to keep as they are

- `id` and `start_url` in `manifest.webmanifest`. Changing them makes a phone treat this as a different app, which loses progress and notification permission.
- The `bindsite_v2` storage name in `app.js`. It holds each person's progress.
- Question wording, where possible. A reworded question counts as new in spaced review.

## Things that go out of date

- Facts about AI models, trials and approvals. When they've been rechecked, change `checked` in `build.mjs`. The app shows a notice once that date is six months old.
- The reminder sender runs on Cloudflare's free plan and needs no renewal. Its signing key was made inside Cloudflare and isn't stored anywhere else. If the Worker is deleted, everyone has to turn reminders on again.

The font is Nunito, under the SIL Open Font License (`fonts/LICENSE.txt`).
