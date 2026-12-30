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

## Motion

Every move on Open-Benchroom's motion bench is in `js/fx.js`, in whole frames with nothing tweened. Reduced motion shows the finished state.

| Bench | In Quach |
|---|---|
| F focus | brackets on the chosen task, ants when another tab changes things, crosshair on "Find me", arrow at Start after a break |
| T transitions | sheets open out of the button, blinds between book tabs, a lift between forest floors |
| H hover | brackets on rows, cards and the forest; an arrow in menus; ants while carrying a task to the timer |
| N changes | add, delete, finish, move, save, wrong input, mailbox, number changes |
| S on/off | sound and settings switches, power squares on Start, star pop, locked knock |
| Y typing | each kind of text lands its own way |
| G guide | three-step tour, replayed with `?` |
| A components | menu, month, priority, colour, slider, hint, loading squares, mailbox |
