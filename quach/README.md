# Quach

A pixel study tracker with a pomodoro timer. Finish a focus session, get water, grow your trees.

- No sign-in and no server. Everything is saved in the browser; back it up from Settings.
- Plain HTML, CSS and JavaScript with no build step. Serve this folder with any static server.
- `npm test` checks the game rules.

| Where | What |
|---|---|
| `js/rules.js` | economy, growth, streaks, quests, badges |
| `js/art.js` | all the pixel art, drawn in code |
| `js/app.js` | timer, screens, sounds |
| `js/sound.js`, `js/motion.js` | sounds and stepped movement, following Open-Benchroom |
| `assets/` | Pixel Icons, cursors, fonts and the tonette sound engine (MIT) from Open-Benchroom |

Type is Chivo and Chivo Mono. Spacing sits on a 4px grid.

No soft shadows and no offset shadows: edges are solid borders.

One point of water is one focused minute. Only finished focus sessions give water.
