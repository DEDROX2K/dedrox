---
name: pixel-icons
description: Draw new icons for this project's pixel icon pack (7x7 grid), in the style of the original artwork. Use when asked to add, extend, redraw or fix icons, or to keep growing the pack. Accepts a count ("30"), a theme ("weather"), or names ("lock, wifi, tent").
---

# Pixel icons

## What to draw

Draw only what the designer asked for: names in the request, or entries of `src/planned.txt` they approved. No surprise subjects. Put new ideas in `src/planned.txt` (`name | category | note`) and name them in your report for a decision. Delete a line once it is drawn.
The designer reviews in `preview.html`, marks icons Redo or Drop, and pastes the lists back. No mark means keep. Keep the preview minimal: icons, search, category, size. No cards, labels or extra panels. Move dropped names to `src/rejected.txt`.

## Grid

Every icon in the pack is 7x7. The build refuses anything else: icons are stretched to one box, so a second grid size means a second line weight, and the designer rejected that mix.

Icons are text grids in `src/icons.txt`. `node build.mjs` turns them into SVGs, `sheet.svg` and `preview.html`.
`src/originals.txt` is the designer's own 5x5 artwork. Never edit it. It is exported untouched to `originals/`, and the pack has a 7x7 version of each. Read it first, every time: it is the style.

## Shared parts

Never draw these again from memory. Copy them from the icon named here:
page `file`, calendar `calendar-add`, envelope `mail`, folder `folder`, cloud `cloud`, person `user-add` (small) and `user` (large), bubble `message`, picture `image`, floppy `save`, ring `circle`, eye `eye`, bell `bell`.
- A state goes in a 3x3 mark at the bottom right, with one empty cell around it: plus, minus, x, tick (4 wide), arrow, lock, square dot. "Off" is always the x mark.
- AI versions carry a plus-shaped sparkle in the top right 3x3.
- Opposites and directions are exact mirrors or rotations of one drawing.

## Format

    drop | nature | water liquid
    ..#..
    .#.#.
    #...#
    #...#
    .###.

`.` empty, `#` square. `q e z c` are squares with one rounded corner: top-left, top-right, bottom-left, bottom-right.
`o` is part of a real 45 degree line. It joins every diagonal neighbour that is also `o`, and a `#` it touches only at the corner. `O` joins only other `O` cells, so use it for a badge next to another shape. `x` is a 45 degree line cut out of a solid shape. `Q E Z C` (rarely needed: only a tilted tool such as ai-edit) are solid cells with that corner sliced off at 45 degrees. A last line `+slash` strikes the icon through, with a gap on both sides.

## Style

- One colour. A cell is full or empty. Lines are one cell thick, gaps are at least one cell.
- Fill the whole grid in at least one direction, and centre the shape.
- Diagonal lines are real lines: use `o`. An X, a tick, a chevron, an arrowhead, a slash or a pencil made of `#` cells touching at corners looks dithered, and the designer rejected it. Two parallel `o` lines need 3 cells between them or they fuse. The designer's own icons keep their steps.
- Rings are octagons: `o` corners between straight sides. No stair steps, in outlines or in solids. Rounded corners are for manufactured things: screens, plugs, cards, containers. Most icons have none.
- Solid or outline: outline for anything you click, open or edit; solid for a state, a value, or a picture of a real thing. Every solid icon outside the picture categories is listed with its reason in `src/solid.txt`, and the build stops on one that is not.
- Draw the one feature that identifies the object and drop the rest. If it needs a second feature to be understood, choose another object.
- Relatives share a construction: all arrows are rotations of one arrow, lock and unlock differ by the shackle.

## Loop

Work in batches of at most 30.

1. Read `src/originals.txt`, `src/icons.txt` and `src/rejected.txt`. Take the subjects from the request or the approved plan.
2. Append the grids to `src/icons.txt`. Run `node build.mjs` and fix every ERROR. Read each warning: "1 cell apart" is fine for real pairs (lock/unlock) and a problem for unrelated icons.
3. Run `node tools/sheet.mjs <temp dir> <names, comma separated>`. It renders `named.png` and `blind.png`, plus `key.txt`. Look at `named.png`. Redraw anything lopsided, blotchy or heavier than its neighbours.
   Then look at the 40 px exports of the whole category side by side, not only the new icons: weight, size and construction must match.
4. Start a fresh subagent. Give it only the path of `blind.png`, tell it to open nothing else, and ask for one guess per number. Do not tell it any names or themes.
5. Compare its guesses with `key.txt`. A guess with the same meaning passes. For each miss, redraw and test again, at most twice. After that, delete the icon and add `name: reason` to `src/rejected.txt`.
6. Report the counts: drawn, passed, redrawn, rejected. List the icons you are least sure of, so the designer can judge them.

Stop when the requested count is reached, or when more than half of a batch is rejected. A small grid holds a limited number of readable pictures, and padding the pack with unreadable ones makes it worse.

## Animations

`src/animations.txt` holds filmstrips: a header (`name | loop or once | milliseconds | description`), then one line per grid row with the frames side by side (7 lines for a 7x7 hand). The build writes self-contained SVGs.

- Frames switch hard. Never fade, slide by half cells or scale.
- Reuse poses from `src/icons.txt` as key frames. Keep the palm in the same cells from frame to frame, or it looks like a jump.
- `once` stops on its last frame, so end on a pose that reads alone. Hold 80 to 160 ms per moving frame.
- Test with `node tools/sheet.mjs <temp dir> --animations`. Ask the blind tester what each strip does, what state it communicates, and which frames look broken.
- Check opposites carefully. A thumb down and a finger pointing down must never be confused.

## When to slant

Slants are for thin lines only: arrows, chevrons, x, check, pencil, connector, slash. The designer rejected slants on everything else. Solids, rings, animals, nature and speech bubble tails use square steps (moon, circle, play, shield). Relatives match: never slant one and step the other.
The build warns `crack between` when a slant touches a cell without joining it. There must be no such warning. Then look at every slanted icon at 80 px or larger: cracks do not show at 16 px.

## Cursors

`src/cursors.txt` holds the cursors on a **16x16 grid of `.` and `#` only**: `name | cursor | click point in cells from the top left | when to use it`. No `o`, no cut or rounded cells, no edge: slants blur at cursor size, and 7 cells are too few for a hand. The designer called the 7x7 set broken and not sharp.

- One flat shape, shown as a negative of what is under it. Separate parts, such as fingers, with 1 empty cell.
- Arrow variants share one small arrow in the top left and carry a 7x7 mark. The tip is always 0,0.
- `src/cursor-overlay.js` draws whole screen pixels and snaps the position to them. Always test at 100%, 125%, 150% and 200% display scale (`--force-device-scale-factor`): the designer's screen is at 125%, and a test at 100% alone hides the blur.

## Sizes

14, 21, 28, 35 and 42 px, because 7 cells only fill a multiple of 7.

## The hand, hover motions and the component

- `src/hand.txt`: one hand for the big AI moments (welcome, waiting, thinking, loading, writing, saved, done, sent, error, stopped). Small waits use `spinner`. Every state starts from `fist` and returns to it, so states join without a jump. `<state>.in` is the way there, `<state>.loop` repeats or stops on its last frame.
- Joined clips (`STORIES` in build.mjs) are put together from those same states. Never draw them by hand.
- `src/hovers.txt`: two to five frames for an icon under the pointer. Leave out the icon itself at both ends. Move one part only: the lid, the clapper, the arrow.
- Animation frames may use `o` and `x`, the same as icons.
- `src/component.js` becomes `pixel-icon.js` (`<px-icon>`, `<px-hand>`). Never line icons up with a fractional CSS transform: the browser already does it, and the transform makes them blurry.
