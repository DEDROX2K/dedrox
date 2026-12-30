// The forest: a deep, pannable pixel world, played like an old desktop game.
// What grows in it comes from how you have used the app. Drawn with Pixel Icons on a dotted grid.
import * as R from './rules.js';

export const W = 56, H = 40;
const CELL = 24, PX = 14; // a cell, and the icon inside it: 2 screen pixels per icon pixel

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

/* ── the world: same history, same forest ── */

export function generate(state, depth, today) {
  const rand = rng(97 + depth * 7919);
  const map = Array.from({ length: H }, () => Array(W).fill(null));
  const cx = W >> 1, cy = H >> 1;
  // every cell in a fixed shuffled order; more study simply takes more of the list
  const order = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(x - cx) + Math.abs(y - cy) > 2) order.push([x, y]);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let next = 0;
  const put = (kind, n) => { for (; n > 0 && next < order.length; next++) { const [x, y] = order[next]; if (!map[y][x]) { map[y][x] = kind; n--; } } };

  // gates come first so nothing grows over them
  if (depth < R.DEPTHS.length - 1) map[cy - 4][cx + 7] = 'door';
  if (depth > 0) map[cy + 3][cx - 5] = 'ladder';

  put('rock', 90);
  put('water', Math.min(260, 40 + R.streak(state, today) * 16));
  put('rock', Math.min(40, state.tasks.filter(t => !t.done).length)); // each open task sits in the way
  put('flower', Math.min(120, state.tasks.filter(t => t.done).length * 2));
  put('mushroom', Math.min(80, Math.floor(state.sessions.length / 2)));
  // trees crowd into groves, with clearings left between them
  const groves = Array.from({ length: 34 + depth * 8 }, () => [Math.floor(rand() * W), Math.floor(rand() * H), rand() < 0.3 + depth * 0.25]);
  const near = order.map(([x, y]) => {
    let best = Infinity, dark = false;
    for (const [gx, gy, isPine] of groves) { const d = Math.hypot(x - gx, y - gy); if (d < best) { best = d; dark = isPine; } }
    return { x, y, dark, score: best + rand() * 2.6 };
  }).sort((a, b) => a.score - b.score);
  let trees = R.treeCount(state.totalMinutes, depth);
  for (const c of near) {
    if (!trees) break;
    if (!map[c.y][c.x]) { map[c.y][c.x] = c.dark ? 'pine' : 'tree'; trees--; }
  }
  return map;
}

const SOLID = new Set(['rock', 'water']);
export const walkable = (map, x, y) => x >= 0 && y >= 0 && x < W && y < H && !SOLID.has(map[y][x]);

// Shortest way there, as a list of steps. Empty if there is none.
export function path(map, from, to) {
  if (!walkable(map, to.x, to.y)) return [];
  const key = (x, y) => y * W + x, came = new Map([[key(from.x, from.y), null]]), queue = [from];
  while (queue.length) {
    const c = queue.shift();
    if (c.x === to.x && c.y === to.y) {
      const out = [];
      for (let n = c; n && (n.x !== from.x || n.y !== from.y); n = came.get(key(n.x, n.y))) out.unshift(n);
      return out;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx, y = c.y + dy;
      if (walkable(map, x, y) && !came.has(key(x, y))) { came.set(key(x, y), c); queue.push({ x, y }); }
    }
  }
  return [];
}

/* ── looks ── */

// Leaves change with how the forest is doing.
const LEAVES = {
  thriving: ['#3c9655', '#2e7d5b'],
  healthy: ['#4c8f4a', '#3f7a58'],
  thirsty: ['#a2a13a', '#7f8a46'],
  dry: ['#c2843c', '#94704a'],
};
const GROUND = ['#fbfdff', '#f1f5fb', '#e8ecf8']; // deeper is dimmer
const INK = { rock: '#343247', water: '#3f8fd8', flower: '#e8649f', mushroom: '#b4609c', door: '#3f2d8f', ladder: '#3f2d8f', dot: '#d6d4e4', player: '#e0245e', reach: '#d9d5ea' };
const PET_INK = { rabbit: '#d9702f', duck: '#d79a12', cat: '#c9622c', butterfly: '#c04fc0', fish: '#1d7fc4', paw: '#8a5a3b', octopus: '#d0487a', ghost: '#7c6bd6', invader: '#2f9e8f' };

const glyphs = {};
async function loadGlyphs(names) {
  await Promise.all(names.map(async name => {
    const svg = await (await fetch(`assets/pixel-icons/icons/14/${name}.svg`)).text();
    glyphs[name] = new Path2D([...svg.matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(''));
  }));
}

/* ── the window you look through ── */

export function mount(canvas, { getState, onSay, onMeet, onDepth, onLift, sound }) {
  const ctx = canvas.getContext('2d');
  let map, depth = 0, pets = [], walk = [], hover = null, tick = 0, cond = 'healthy';
  const player = { x: W >> 1, y: H >> 1 };
  const cam = { x: 0, y: 0 };
  const shakes = new Map();
  let width = 0, height = 0, ready = false;

  const clampCam = () => {
    cam.x = Math.max(0, Math.min(W * CELL - width, cam.x));
    cam.y = Math.max(0, Math.min(H * CELL - height, cam.y));
  };
  const centre = () => { cam.x = player.x * CELL + CELL / 2 - width / 2; cam.y = player.y * CELL + CELL / 2 - height / 2; clampCam(); };
  // keep the walker away from the edges, moving a whole cell at a time
  function follow() {
    const sx = player.x * CELL - cam.x, sy = player.y * CELL - cam.y, m = CELL * 3;
    if (sx < m || sx > width - m - CELL || sy < m || sy > height - m - CELL) {
      if (sx < 0 || sx > width || sy < 0 || sy > height) return centre();
      if (sx < m) cam.x -= CELL; else if (sx > width - m - CELL) cam.x += CELL;
      if (sy < m) cam.y -= CELL; else if (sy > height - m - CELL) cam.y += CELL;
      clampCam();
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect(), d = devicePixelRatio || 1;
    if (!r.width || !r.height) return;
    const first = !width;
    width = Math.round(r.width); height = Math.round(r.height);
    canvas.width = Math.round(width * d); canvas.height = Math.round(height * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (first) centre(); else clampCam();
    draw();
  }

  function icon(name, x, y, colour, dx = 0, dy = 0) {
    const g = glyphs[name];
    if (!g) return;
    ctx.save();
    ctx.translate(Math.round(x * CELL - cam.x) + (CELL - PX) / 2 + dx, Math.round(y * CELL - cam.y) + (CELL - PX) / 2 + dy);
    ctx.fillStyle = colour;
    ctx.fill(g);
    ctx.restore();
  }
  const box = (x, y, colour, size = 20) => {
    ctx.strokeStyle = colour; ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(x * CELL - cam.x) + (CELL - size) / 2 + 1, Math.round(y * CELL - cam.y) + (CELL - size) / 2 + 1, size - 2, size - 2);
  };

  function draw() {
    if (!ready || !width) return;
    ctx.fillStyle = GROUND[depth];
    ctx.fillRect(0, 0, width, height);
    const [leaf, pine] = LEAVES[cond];
    const x0 = Math.floor(cam.x / CELL), y0 = Math.floor(cam.y / CELL);
    for (let y = y0; y <= y0 + Math.ceil(height / CELL) && y < H; y++) for (let x = x0; x <= x0 + Math.ceil(width / CELL) && x < W; x++) {
      const kind = map[y][x];
      const shaking = shakes.get(y * W + x);
      const dx = shaking ? (shaking % 2 ? 2 : -2) : 0;
      const reach = Math.abs(x - player.x) + Math.abs(y - player.y);
      if (reach > 0 && reach <= 2 && walkable(map, x, y)) box(x, y, INK.reach, 22);
      if (!kind) { ctx.fillStyle = INK.dot; ctx.fillRect(Math.round(x * CELL - cam.x) + 10, Math.round(y * CELL - cam.y) + 10, 4, 4); continue; }
      if (kind === 'tree') icon('tree', x, y, leaf, dx);
      else if (kind === 'pine') icon('pine', x, y, pine, dx);
      else if (kind === 'water') icon('waves', x, y, INK.water, dx || ((tick + x + y) % 12 < 6 ? 0 : 2));
      else if (kind === 'rock') { // a squat black stone, as on an old map
        const px = Math.round(x * CELL - cam.x) + 4 + dx, py = Math.round(y * CELL - cam.y) + 6;
        ctx.fillStyle = INK.rock; ctx.fillRect(px + 4, py, 8, 4); ctx.fillRect(px + 2, py + 4, 12, 4); ctx.fillRect(px, py + 8, 16, 4);
      } else icon(kind, x, y, INK[kind], dx);
      if (kind === 'door' || kind === 'ladder') box(x, y, INK.door, 24);
    }
    for (const p of pets) {
      if (p.fade > 0 && p.fade % 2) continue; // blinks in and out
      icon(p.kind, p.x, p.y, PET_INK[p.kind], 0, p.hop ? -4 : 0);
      if (p.love > 0) icon('heart-filled', p.x, p.y - 1, INK.player, 0, 6);
    }
    if (walk.length) box(walk.at(-1).x, walk.at(-1).y, INK.player);
    else if (hover && walkable(map, hover.x, hover.y)) box(hover.x, hover.y, INK.door);
    icon('paw', player.x, player.y, getState().settings.color || INK.player, 0, walk.length && tick % 2 ? -2 : 0);
  }

  /* pets come and go */
  const crowd = { dry: 1, thirsty: 4, healthy: 9, thriving: 16 };
  function spawn(nearby) {
    const s = getState();
    const kinds = R.unlockedPets(s).filter(k => R.PETS[k].depth <= depth);
    if (!kinds.length) return;
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    for (let tries = 0; tries < 40; tries++) {
      // mostly near the window, so there is something to see
      const x = nearby ? Math.floor((cam.x + Math.random() * width) / CELL) : Math.floor(Math.random() * W);
      const y = nearby ? Math.floor((cam.y + Math.random() * height) / CELL) : Math.floor(Math.random() * H);
      const ground = map[y]?.[x];
      if (kind === 'fish' ? ground !== 'water' : ground !== null) continue;
      if (x === player.x && y === player.y) continue;
      pets.push({ kind, x, y, life: 60 + Math.floor(Math.random() * 130), fade: 6, love: 0, hop: false, leaving: false });
      return;
    }
  }
  function movePets() {
    for (const p of pets) {
      p.life--;
      if (p.love > 0) p.love--;
      if (p.fade > 0) p.fade--;
      else if (p.leaving) p.gone = true;
      if (p.life <= 0 && !p.leaving) { p.leaving = true; p.fade = 6; }
      p.hop = false;
      if (p.love || p.leaving || tick % 4 || Math.random() > 0.5) continue;
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
      const x = p.x + dx, y = p.y + dy;
      const ok = p.kind === 'fish' ? map[y]?.[x] === 'water' : walkable(map, x, y) && !['door', 'ladder'].includes(map[y][x]);
      if (ok) { p.x = x; p.y = y; p.hop = true; }
    }
    pets = pets.filter(p => !p.gone);
    if (pets.length < crowd[cond] && Math.random() < 0.25) spawn(Math.random() < 0.7);
  }

  function greet(p) {
    p.love = 14; p.life = Math.max(p.life, 40); p.leaving = false; p.fade = 0;
    sound('like');
    onMeet(p.kind);
  }

  function arrive() {
    const kind = map[player.y][player.x];
    if (kind === 'door') {
      const need = R.DEPTHS[depth + 1].need;
      if (getState().totalMinutes < need) { sound('warning'); onSay(`The way is grown shut. It opens at ${need} focus minutes.`); }
      else go(depth + 1);
    } else if (kind === 'ladder') go(depth - 1);
    else if (kind === 'flower') { sound('drop'); onSay('Flowers from a finished task.'); }
    else if (kind === 'mushroom') { sound('drop'); onSay('A mushroom, grown from your sessions.'); }
    else if (kind) onSay('Leaves rustle overhead.');
  }

  function go(to) {
    onLift?.(to > depth);
    depth = to;
    map = generate(getState(), depth, R.dayKey());
    player.x = W >> 1; player.y = H >> 1;
    walk = []; pets = [];
    centre();
    for (let i = 0; i < crowd[cond]; i++) spawn(true);
    sound('expand');
    onDepth(depth);
    onSay(`You step into ${R.DEPTHS[depth].name.toLowerCase()}.`);
    draw();
  }

  function poke(x, y) {
    const pet = pets.find(p => p.x === x && p.y === y);
    if (pet) { greet(pet); onSay(`You meet a ${R.PETS[pet.kind].name.toLowerCase()}.`); return; }
    const kind = map[y]?.[x];
    if (kind === 'rock') { shakes.set(y * W + x, 4); sound('lift'); onSay('A rock. Open tasks leave rocks behind.'); }
    else if (kind === 'water') { shakes.set(y * W + x, 4); sound('drop'); onSay('Water. A longer streak fills more of it.'); }
    else {
      const way = path(map, player, { x, y });
      if (way.length) { if (kind) shakes.set(y * W + x, 4); walk = way; sound('tick'); }
    }
  }

  function step(dx, dy) {
    const x = player.x + dx, y = player.y + dy;
    const pet = pets.find(p => p.x === x && p.y === y);
    if (pet) { greet(pet); onSay(`You meet a ${R.PETS[pet.kind].name.toLowerCase()}.`); }
    if (!walkable(map, x, y)) { if (map[y]?.[x]) { shakes.set(y * W + x, 4); sound('lift'); } return; }
    walk = []; player.x = x; player.y = y;
    follow(); arrive(); draw();
  }

  /* pointer: drag pans, a click walks */
  let drag = null;
  const cellAt = e => {
    const r = canvas.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left + cam.x) / CELL), y: Math.floor((e.clientY - r.top + cam.y) / CELL) };
  };
  canvas.addEventListener('pointerdown', e => {
    if (!ready || e.button) return;
    drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false };
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', e => {
    if (!ready) return;
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      canvas.classList.add('dragging');
      cam.x = drag.cx - Math.round(dx / 4) * 4; cam.y = drag.cy - Math.round(dy / 4) * 4;
      clampCam();
    } else hover = cellAt(e);
    draw();
  });
  const release = e => {
    if (drag && !drag.moved && e.type === 'pointerup') { const c = cellAt(e); poke(c.x, c.y); draw(); }
    drag = null;
    canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('wheel', e => {
    if (!ready) return;
    const before = `${cam.x},${cam.y}`;
    cam.x += e.shiftKey ? e.deltaY : e.deltaX; cam.y += e.shiftKey ? 0 : e.deltaY;
    clampCam();
    // at the edge of the forest the page scrolls as usual
    if (before !== `${cam.x},${cam.y}`) { e.preventDefault(); draw(); }
  }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key];
    if (way && ready) { e.preventDefault(); step(...way); }
  });
  new ResizeObserver(resize).observe(canvas);

  const api = {
    // call after anything that changes history
    refresh() {
      const s = getState();
      cond = R.condition(s, R.dayKey());
      if (depth && s.totalMinutes < R.DEPTHS[depth].need) depth = 0;
      map = generate(s, depth, R.dayKey());
      if (!walkable(map, player.x, player.y)) map[player.y][player.x] = null;
      onDepth(depth);
      draw();
    },
    home() { centre(); draw(); },
    player: () => ({ x: player.x * CELL - cam.x + CELL / 2, y: player.y * CELL - cam.y + CELL / 2 }),
    beat() {
      if (!ready) return;
      tick++;
      if (walk.length) {
        const to = walk.shift();
        player.x = to.x; player.y = to.y;
        follow();
        if (!walk.length) arrive();
      }
      for (const [k, n] of shakes) n > 1 ? shakes.set(k, n - 1) : shakes.delete(k);
      if (!still()) movePets();
      draw();
    },
  };

  loadGlyphs(['tree', 'pine', 'waves', 'flower', 'mushroom', 'door', 'ladder', 'paw', 'heart-filled', ...Object.keys(R.PETS)]).then(() => {
    ready = true;
    api.refresh();
    resize();
    for (let i = 0; i < crowd[cond]; i++) spawn(true);
    draw();
  });
  return api;
}
