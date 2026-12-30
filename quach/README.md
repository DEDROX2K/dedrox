# Quach

A pixel study tracker with a pomodoro timer. The forest shows how you have been using it.

- No sign-in and no server. Everything is saved in the browser; back it up from Settings.
- Plain HTML, CSS and JavaScript with no build step. Serve this folder with any static server.
- `npm test` checks the game rules.

| Where | What |
|---|---|
| `js/rules.js` | forest condition, pets, streaks, quests, badges |
| `js/forest.js` | the forest world, walking, panning and pets |
| `js/art.js` | the sunset sky |
| `js/app.js` | timer, screens, sounds |
| `js/sound.js`, `js/motion.js` | sounds and stepped movement, following Open-Benchroom |
| `assets/` | Pixel Icons, cursors, fonts and the tonette sound engine (MIT) from Open-Benchroom |

Type is Chivo and Chivo Mono. Spacing sits on a 4px grid.

No soft shadows and no offset shadows: edges are solid borders.

Only finished focus sessions count.

| In the forest | Comes from |
|---|---|
| Trees | focused minutes |
| Leaf colour | how lately you studied |
| Water | your streak |
| Rocks | open tasks |
| Flowers | finished tasks |
| Pets | milestones; click one to meet it |
| Deeper layers | 120 and 600 focused minutes |
