// Pixel Icon builder: src/*.txt -> icons/<size>/*.svg, animated/<size>/*.svg, cursors/*, sheet.svg, preview.html
// Usage: node build.mjs   (exits 1 if any icon breaks a hard rule)
import fs from 'node:fs';

// Every icon is exported at each size. A pixel is always a whole number of screen pixels, so edges stay sharp:
// 7 cells need a multiple of 7 to fill the box, so a cell is 2, 3, 4, 5 or 6 px. The 5x5 originals get a little padding.
const SIZES = [14, 21, 28, 35, 42], GRIDS = [5, 6, 7];
const validGrid = rows => GRIDS.includes(rows.length) && rows.every(r => r.length === rows.length && /^[.#qezcQEZCoOx]+$/.test(r));
const ROUND = { q: 'tl', e: 'tr', z: 'bl', c: 'br' }; // key position on a QWERTY keyboard = corner
const CUT = { Q: [1, 1], E: [-1, 1], Z: [1, -1], C: [-1, -1] }; // solid cell with that corner sliced off at 45 degrees
const errors = [], warnings = [];

function parse(file) {
  const out = [];
  let cur = null;
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line.startsWith('//')) return;
    if (!line) { cur = null; return; }
    if (!cur) {
      const [name, category = '', ...rest] = line.split('|').map(s => s.trim()), tags = rest.join(' | ');
      cur = { name, category, tags, rows: [], slash: false, at: `${file}:${i + 1}`, file };
      out.push(cur);
    } else if (line === '+slash') cur.slash = true;
    else cur.rows.push(line);
  });
  return out;
}

// o is part of a diagonal line (O joins only other O, never a solid shape), x is part of a diagonal line cut out of a solid shape
const filled = (rows, x, y) => !'.x'.includes(rows[y]?.[x] ?? '.');

function check(icon) {
  const { rows, name, at } = icon, bad = m => errors.push(`${at} ${name}: ${m}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) bad('name must be kebab-case');
  const N = rows.length;
  if (!validGrid(rows)) { bad('needs a 5x5, 6x6 or 7x7 grid of . # q e z c Q E Z C o O x'); return false; }
  let x0 = N, x1 = -1, y0 = N, y1 = -1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!filled(rows, x, y)) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    const r = ROUND[rows[y][x]];
    if (r) {
      const dx = r[1] === 'l' ? -1 : 1, dy = r[0] === 't' ? -1 : 1;
      if (filled(rows, x + dx, y) || filled(rows, x, y + dy)) bad(`rounded cell at row ${y + 1} col ${x + 1} is not an outer corner`);
    }
  }
  if (x1 - x0 !== N - 1 && y1 - y0 !== N - 1) bad('must span the whole grid in at least one direction');
  if (x0 + x1 !== N - 1) warnings.push(`${name}: off-centre horizontally`);
  if (y0 + y1 !== N - 1) warnings.push(`${name}: off-centre vertically`);
  return true;
}

// Trace the merged outline, so there are no hairline seams between cells.
export function path(rows, ox = 0, oy = 0, s = 1) {
  const N = rows.length, edges = new Map();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!filled(rows, x, y)) continue;
    const add = (ax, ay, bx, by, nx, ny) => {
      if (filled(rows, nx, ny)) return;
      const k = `${ax},${ay}`;
      if (!edges.has(k)) edges.set(k, []);
      edges.get(k).push({ ax, ay, bx, by, x, y });
    };
    add(x, y, x + 1, y, x, y - 1); add(x + 1, y, x + 1, y + 1, x + 1, y);
    add(x + 1, y + 1, x, y + 1, x, y + 1); add(x, y + 1, x, y, x - 1, y);
  }
  const X = v => ox + v * s, Y = v => oy + v * s;
  let d = '';
  while (edges.size) {
    const loop = [];
    let e = [...edges.values()][0][0];
    while (e) {
      const k = `${e.ax},${e.ay}`, l = edges.get(k);
      l.splice(l.indexOf(e), 1); if (!l.length) edges.delete(k);
      loop.push(e);
      const next = edges.get(`${e.bx},${e.by}`);
      e = next && (next.find(n => n.x === e.x && n.y === e.y) || next[0]); // stay on this cell where cells only touch diagonally
    }
    const n = loop.length;
    const arc = i => { // does the corner between edge i and i+1 get rounded?
      const a = loop[i], b = loop[(i + 1) % n], r = ROUND[rows[a.y][a.x]];
      return !!r && a.x === b.x && a.y === b.y && a.bx === a.x + (r[1] === 'r') && a.by === a.y + (r[0] === 'b');
    };
    let start = 0;
    const dir = v => `${v.bx - v.ax},${v.by - v.ay}`;
    // begin where a straight run begins: not mid-arc, and not mid-line unless an arc just ended
    const at = i => (i + n) % n;
    while (arc(at(start - 1)) || (dir(loop[start]) === dir(loop[at(start - 1)]) && !arc(at(start - 2)))) start++;
    d += `M${X(loop[start].ax)} ${Y(loop[start].ay)}`;
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n, a = loop[i];
      if (arc(i)) { const b = loop[(i + 1) % n]; d += `A${s} ${s} 0 0 1 ${X(b.bx)} ${Y(b.by)}`; k++; continue; }
      const b = loop[(i + 1) % n];
      if (k < n - 1 && dir(a) === dir(b) && !arc((i + 1) % n)) continue;
      if (k === n - 1) continue; // Z closes it
      d += a.ay === a.by ? `H${X(a.bx)}` : `V${Y(a.by)}`;
    }
    d += 'Z';
  }
  return d;
}

// Diagonals. Cells marked o or x join their diagonal neighbours as one 45 degree line, as thick as a straight one,
// with ends like a square turned on its corner. Worked out on quarter cells, each split into 4 triangles, so shapes merge exactly.
const Q = 4;
let cracks = []; // cells the last diagonal() left touching without joining
// solid cells that an o joins, with the direction the line arrives in
function joints(rows) {
  const out = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === 'o') for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if ('#qezc'.includes(rows[y + dy]?.[x + dx] ?? '.') && !filled(rows, x + dx, y) && !filled(rows, x, y + dy)) out.push([x + dx, y + dy, dx, dy]);
  }));
  return out;
}
function diagonal(rows, slash = false) {
  const N = rows.length, n = N * Q, on = new Uint8Array(n * n * 4), at = (x, y) => rows[y]?.[x] ?? '.';
  const mid = [[.5, 1 / 6], [5 / 6, .5], [.5, 5 / 6], [1 / 6, .5]]; // middle of the top, right, bottom and left triangle
  const paint = (test, v) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let t = 0; t < 4; t++) if (test((x + mid[t][0]) / Q, (y + mid[t][1]) / Q)) on[(y * n + x) * 4 + t] = v; };
  // a 45 degree bar through (cx, cy) going (dx, dy), from a to b along the way, w wide to each side (all measured along the x axis)
  const bar = (cx, cy, dx, dy, a, b, w, v) => paint((x, y) => { const u = (x - cx) * dx, k = (y - cy) * dy, along = (u + k) / 2; return along > a && along < b && Math.abs(u - k) < w; }, v);
  paint((x, y) => 'x#qezc'.includes(at(Math.floor(x), Math.floor(y))), 1);
  paint((x, y) => { const c = CUT[at(Math.floor(x), Math.floor(y))]; return !!c && (x % 1 - .5) * c[0] + (y % 1 - .5) * c[1] > 0; }, 1);
  for (const [x, y, dx, dy] of joints(rows)) if (at(x, y) === '#') for (const [sx, sy] of [[-dx, dy], [dx, -dy]]) {
    if (filled(rows, x + sx, y) || filled(rows, x, y + sy)) continue;
    paint((px, py) => Math.floor(px) === x && Math.floor(py) === y && (px - x - .5) * sx + (py - y - .5) * sy > .75, 0);
  }
  if (slash) { bar(0, 0, 1, 1, -1, N + 1, 1.5, 0); bar(0, 0, 1, 1, .375, N - .375, .75, 1); }
  for (const [mark, v] of [['x', 0], ['oO', 1]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!mark.includes(at(x, y))) continue;
    const links = [];
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const next = at(x + dx, y + dy), solid = at(x, y) === 'o' && '#qezc'.includes(next) && !filled(rows, x + dx, y) && !filled(rows, x, y + dy);
      if (next === at(x, y) || solid) links.push([dx, dy, solid ? .875 : .5]);
    }
    // the end of a line runs on into the solid cell in front of it, so no gap is left beside it
    if (links.length === 1 && at(x, y) === 'o') { const [dx, dy] = links[0]; if ('#qezc'.includes(at(x - dx, y - dy))) links.push([-dx, -dy, .875]); }
    const line = links.length === 1 || (links.length === 2 && links[0][0] === -links[1][0] && links[0][1] === -links[1][1]);
    for (const [dx, dy, far] of links) bar(x + .5, y + .5, dx, dy, links.length === 1 ? -.125 : 0, far, .75, v);
    if (!line) paint((px, py) => Math.abs(px - x - .5) < .5 && Math.abs(py - y - .5) < .5 && Math.abs(px - x - .5) + Math.abs(py - y - .5) < .75, v); // a joint, or a dot on its own
  }
  const part = new Int32Array(on.length).fill(-1), flood = (start, id) => {
    const todo = [start]; part[start] = id;
    while (todo.length) {
      const v = todo.pop(), t = v % 4, c = v >> 2, x = c % n, y = (c - x) / n;
      const next = [c * 4 + (t + 1) % 4, c * 4 + (t + 3) % 4, t === 0 ? y > 0 ? (c - n) * 4 + 2 : -1 : t === 1 ? x < n - 1 ? (c + 1) * 4 + 3 : -1 : t === 2 ? y < n - 1 ? (c + n) * 4 : -1 : x > 0 ? (c - 1) * 4 + 1 : -1];
      for (const w of next) if (w >= 0 && on[w] && part[w] < 0) { part[w] = id; todo.push(w); }
    }
  };
  let parts = 0; for (let v = 0; v < on.length; v++) if (on[v] && part[v] < 0) flood(v, parts++);
  const of = (x, y) => { const ids = new Set(); for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) for (let t = 0; t < 4; t++) { const v = ((y * Q + b) * n + x * Q + a) * 4 + t; if (on[v]) ids.add(part[v]); } return ids; };
  cracks = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ('oO'.includes(at(x, y))) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
    if ((!dx && !dy) || !filled(rows, x + dx, y + dy)) continue;
    const near = of(x + dx, y + dy);
    if (![...of(x, y)].some(i => near.has(i))) cracks.push(`${x + 1},${y + 1} and ${x + dx + 1},${y + dy + 1}`);
  }
  // Outline: every triangle edge that has nothing on its other side.
  const edges = new Map(), key = p => p[0] + ',' + p[1];
  const add = (a, b) => { const back = key(b) + '>' + key(a); if (edges.has(back)) edges.delete(back); else edges.set(key(a) + '>' + key(b), [a, b]); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let t = 0; t < 4; t++) if (on[(y * n + x) * 4 + t]) {
    const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], m = [x + .5, y + .5], a = c[t], b = c[(t + 1) % 4];
    add(a, b); add(b, m); add(m, a);
  }
  const from = new Map();
  for (const e of edges.values()) { const k = key(e[0]); if (!from.has(k)) from.set(k, []); from.get(k).push(e); }
  const f = v => +(v / Q).toFixed(3);
  let d = '';
  while (from.size) {
    let e = [...from.values()][0][0]; const pts = [];
    while (e) {
      const k = key(e[0]), l = from.get(k); l.splice(l.indexOf(e), 1); if (!l.length) from.delete(k);
      pts.push(e[0]);
      const next = from.get(key(e[1])), [vx, vy] = [e[1][0] - e[0][0], e[1][1] - e[0][1]];
      // where shapes only touch at a point, turn right and stay on the same one
      e = next && next.map(o => { const wx = o[1][0] - o[0][0], wy = o[1][1] - o[0][1]; return [Math.atan2(vx * wy - vy * wx, vx * wx + vy * wy), o]; }).sort((p, q) => q[0] - p[0])[0][1];
    }
    const L = pts.length, turn = pts.filter((p, i) => { const a = pts[(i + L - 1) % L], b = pts[(i + 1) % L]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-9; });
    const T = turn.length, corner = p => { // the outer corner of a rounded cell
      if (p[0] % Q || p[1] % Q) return false;
      const X = p[0] / Q, Y = p[1] / Q;
      return at(X, Y) === 'q' || at(X - 1, Y) === 'e' || at(X, Y - 1) === 'z' || at(X - 1, Y - 1) === 'c';
    };
    const round = turn.map((p, i) => {
      const a = turn[(i + T - 1) % T], b = turn[(i + 1) % T], X = p[0] / Q, Y = p[1] / Q;
      if (!corner(p) || (a[0] !== p[0] && a[1] !== p[1]) || (b[0] !== p[0] && b[1] !== p[1])) return null;
      const c = [Math.sign(a[0] - p[0]) + Math.sign(b[0] - p[0]), Math.sign(a[1] - p[1]) + Math.sign(b[1] - p[1])]; // points into the shape
      if (at(X + (c[0] < 0 ? -1 : 0), Y + (c[1] < 0 ? -1 : 0)) !== (c[1] > 0 ? c[0] > 0 ? 'q' : 'e' : c[0] > 0 ? 'z' : 'c')) return null;
      return [a, b].map(o => [p[0] + Math.sign(o[0] - p[0]) * Q, p[1] + Math.sign(o[1] - p[1]) * Q]);
    });
    const pts2 = turn.flatMap((p, i) => round[i] ? [[...round[i][0]], [...round[i][1], 'arc']] : [p]);
    if (pts2[0][2]) pts2.push(pts2.shift());
    pts2.forEach((p, i) => {
      const a = pts2[i - 1];
      if (p[2]) { d += `A1 1 0 0 1 ${f(p[0])} ${f(p[1])}`; return; }
      if (a && a[0] === p[0] && a[1] === p[1]) return;
      d += !i ? `M${f(p[0])} ${f(p[1])}` : p[1] === a[1] ? `H${f(p[0])}` : p[0] === a[0] ? `V${f(p[1])}` : `L${f(p[0])} ${f(p[1])}`;
    });
    d += 'Z';
  }
  return d;
}
function draw({ rows, slash }) {
  return slash || rows.some(r => /[oOxQEZC]/.test(r)) ? diagonal(rows, slash) : path(rows);
}

const originals = parse('src/originals.txt'), drawn = parse('src/icons.txt');
for (const o of originals) o.original = true;
const all = [...originals, ...drawn].filter(check), pack = all.filter(i => !i.original);
for (const i of pack) if (i.rows.length !== 7) errors.push(`${i.at} ${i.name}: the pack is 7x7 only, so every line has the same weight`);

for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
  const a = all[i], b = all[j];
  if (a.name === b.name && a.original === b.original) errors.push(`${b.at} duplicate name ${b.name}`);
  if (a.rows.length !== b.rows.length) continue;
  const A = a.rows.join('') + (a.slash ? '#' : '.'), B = b.rows.join('') + (b.slash ? '#' : '.');
  let cells = 0; for (let k = 0; k < A.length; k++) cells += (A[k] === '.') !== (B[k] === '.');
  if (A === B) errors.push(`${b.at} ${b.name}: same pixels as ${a.name}`);
  else if (cells < 2 && A.length === B.length) warnings.push(`${a.name} / ${b.name}: only 1 cell apart`);
}
// Animations: strips of frames that switch hard, with no smoothing.
const animations = parse('src/animations.txt').map(a => {
  const [mode, ms, about] = [a.category, ...a.tags.split('|').map(s => s.trim())];
  const bad = m => errors.push(`${a.at} ${a.name}: ${m}`);
  const cells = a.rows.map(r => r.split(/\s+/)), count = cells[0]?.length ?? 0;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.name)) bad('name must be kebab-case');
  if (mode !== 'loop' && mode !== 'once') bad('mode must be loop or once');
  if (cells.some(r => r.length !== count) || !Array.from({ length: count }, (_, f) => cells.map(r => r[f])).every(validGrid)) { bad('every frame must be a full 5x5, 6x6 or 7x7 grid'); return null; }
  let times = (ms || '').split(/\s+/).map(Number);
  if (times.length === 1) times = Array(count).fill(times[0]);
  if (times.length !== count || times.some(t => !(t > 0))) { bad('needs one duration, or one per frame'); return null; }
  return { name: a.name, mode, about, times, grid: a.rows.length, frames: Array.from({ length: count }, (_, f) => cells.map(r => r[f])) };
}).filter(Boolean);
// The hand (src/hand.txt) and the hover motions (src/hovers.txt) are strips too.
function strips(file, hover) {
  return parse(file).map(a => {
    const cells = a.rows.map(r => r.split(/\s+/)), count = cells[0].length, head = [a.category, ...a.tags.split('|')].map(s => s.trim());
    const [mode, ms, about = ''] = hover ? ['once', head[0]] : head;
    let times = ms.split(/\s+/).map(Number);
    if (times.length === 1) times = Array(count).fill(times[0]);
    const frames = Array.from({ length: count }, (_, f) => cells.map(r => r[f]));
    if (!frames.every(f => validGrid(f) && f.length === 7) || times.length !== count || times.some(t => !(t > 0)) || !/^(loop|once)$/.test(mode)) { errors.push(`${a.at} ${a.name}: bad strip`); return null; }
    return { name: a.name, mode, about, times, frames };
  }).filter(Boolean);
}
const hovers = strips('src/hovers.txt', true), handParts = Object.fromEntries(strips('src/hand.txt').map(p => [p.name, p]));
for (const h of hovers) if (!pack.some(i => i.name === h.name)) errors.push(`src/hovers.txt: no icon named ${h.name}`);
const hand = { fist: handParts.fist, states: {} };
for (const [k, p] of Object.entries(handParts)) if (k !== 'fist') (hand.states[k.split('.')[0]] ??= {})[k.split('.')[1]] = p;
// Joined clips, for places that can only show a file. The same parts, played one after another. The number is how often a repeating part runs.
const STORIES = {};
for (const [name, [about, ...steps]] of Object.entries(STORIES)) {
  const f = [], t = [], put = (g, ms) => { if (f.length && f.at(-1).join() === g.join()) t[t.length - 1] = Math.max(t.at(-1), ms); else { f.push(g); t.push(ms); } };
  const fist = () => put(hand.fist.frames[0], hand.fist.times[0]);
  fist();
  for (const [k, n = 1] of steps) {
    const { in: a, loop: b } = hand.states[k], last = k === steps.at(-1)[0];
    a?.frames.forEach((g, i) => put(g, a.times[i]));
    for (let c = 0; c < n; c++) b.frames.forEach((g, i) => put(g, b.times[i]));
    if (!last) { a?.frames.toReversed().forEach(g => put(g, 80)); fist(); }
  }
  animations.push({ name, mode: 'once', about, times: t, grid: 7, frames: f });
}
const animNames = new Set();
for (const a of animations) { if (animNames.has(a.name)) errors.push(`duplicate animation ${a.name}`); animNames.add(a.name); }

// The hands (src/hands.txt): 16x16, the cursors' grid, so they are sharp at 16, 32 and 48 px. What they do on hover is in
// src/hand-motions.txt. A frame may move a hand past its 16 cells, so frames are traced on a wider sheet.
const HAND_SIZES = [16, 32, 48], PAD = 3;
const hands = Object.fromEntries(parse('src/hands.txt').map(h => {
  if (h.rows.length !== 16 || h.rows.some(r => !/^[.#]{16}$/.test(r))) errors.push(`${h.at} ${h.name}: hands need a 16x16 grid of . and #`);
  return [h.name, h.rows];
}));
// drawings that are only frames (src/hand-frames.txt)
const handExtra = Object.fromEntries(parse('src/hand-frames.txt').map(h => [h.name, h.rows]));
function handFrame(name, ops) {
  let cells = new Set();
  const load = n => { const rows = hands[n] || handExtra[n];
    if (!rows) errors.push(`src/hand-motions.txt: no hand named ${n}`); cells = new Set((rows || []).flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [x + ',' + y] : [])))); };
  const map = fn => { cells = new Set([...cells].map(k => fn(...k.split(',').map(Number)).join(','))); };
  load(name);
  for (const op of ops) {
    const n = op.slice(op[0] === '+' ? 1 : 2).split(',').map(Number);
    if (op[0] === '=') load(op.slice(1));
    else if (op === 'c') cells = new Set([...cells].filter(k => Number(k.split(',')[1]) <= 15));
    else if (op[0] === 'm') map((x, y) => [x + n[0], y + n[1]]);
    else if (op[0] === 'l') map((x, y) => [x + (y < 6 ? n[0] : y < 10 ? Math.trunc(n[0] / 2) : 0), y]);
    else if (op[0] === 'p') map((x, y) => (x >= n[0] && x <= n[2] && y >= n[1] && y <= n[3] ? [x + n[4], y + n[5]] : [x, y]));
    else if (op[0] === '+') cells.add(n.join(','));
    else errors.push(`src/hand-motions.txt: unknown step ${op}`);
  }
  const W = 16 + PAD * 2, sheet = Array.from({ length: W }, (_, y) => Array.from({ length: W }, (_, x) => (cells.has(`${x - PAD},${y - PAD}`) ? '#' : '.')).join(''));
  return path(sheet, -PAD, -PAD);
}
const handMoves = {};
for (const line of fs.readFileSync('src/hand-motions.txt', 'utf8').split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('//')) continue;
  const [name, ms, strip] = line.split('|').map(s => s.trim()), frames = strip.split(' / ').map(x => handFrame(name, x.trim().split(/\s+/)));
  handMoves[name] = [frames.map(() => Number(ms)), frames, '0 0 16 16'];
}
if (errors.length) { errors.forEach(e => console.log('ERROR ' + e)); process.exit(1); }
const handArt = Object.fromEntries(Object.entries(hands).map(([n, rows]) => [n, path(rows)]));
for (const size of HAND_SIZES) {
  fs.mkdirSync(`hands/${size}`, { recursive: true });
  for (const [n, d] of Object.entries(handArt)) fs.writeFileSync(`hands/${size}/${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 16 16" fill="currentColor"><path d="${d}"/></svg>\n`);
}
fs.writeFileSync('hands/hands.json', JSON.stringify({ hands: handArt, motions: handMoves }) + '\n');

// Cursors: 16x16 grids of whole square cells. The overlay script draws them on exact screen pixels, inverting what is under them.
const cursors = parse('src/cursors.txt').map(c => {
  const [hot = '', ...about] = c.tags.split('|').map(s => s.trim()), xy = hot.split(',').map(Number);
  if (c.rows.length !== 16 || c.rows.some(r => !/^[.#]{16}$/.test(r))) { errors.push(`${c.at} ${c.name}: cursors need a 16x16 grid of . and #`); return null; }
  if (xy.length !== 2 || xy.some(v => !(v >= 0 && v <= 16))) { errors.push(`${c.at} ${c.name}: click point must be two numbers from 0 to 16`); return null; }
  return { name: c.name, about: about.join(' '), hot: xy, bits: c.rows.map(r => parseInt(r.replace(/\./g, '0').replace(/#/g, '1'), 2)), d: path(c.rows), grid: 16 };
}).filter(Boolean);

// These three also run inside preview.html, so what you copy there is what is in the folders.
// `d` is a path in cell units; place() moves it onto whole pixels at one size.
function place(d, grid, size) {
  const c = Math.floor(size / grid), o = Math.floor((size - grid * c) / 2);
  return d.replace(/([MHVLA])([^MHVLAZ]+)/g, (_, k, v) => {
    const n = v.trim().split(/\s+/).map(Number);
    if (k === 'A') return `A${c} ${c} 0 0 1 ${o + n[5] * c} ${o + n[6] * c}`;
    return k + n.map(x => +(o + x * c).toFixed(2)).join(' ');
  });
}
function still(i, size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="currentColor"><path d="${place(i.d, i.grid, size)}"/></svg>`;
}
function moving({ name, mode, times, frames, grid }, size) {
  const total = times.reduce((a, b) => a + b), id = 'px-' + name + '-' + size, last = frames.length - 1;
  const rest = mode === 'once' ? last : 0; // shown when motion is turned off
  const pct = v => +(v / total * 100).toFixed(3) + '%';
  let t = 0, css = '', body = '';
  frames.forEach((d, i) => {
    const from = t, to = t += times[i];
    const keys = [i ? '0%{opacity:0}' : '', `${pct(from)}{opacity:1}`, i === last ? '100%{opacity:1}' : `${pct(to)},100%{opacity:0}`].join('');
    css += `@keyframes ${id}-${i}{${keys}}.${id}-${i}{opacity:${+(i === rest)};animation:${id}-${i} ${total}ms step-end ${mode === 'loop' ? 'infinite' : 'forwards'}}`;
    body += `<path class="${id}-${i}" d="${place(d, grid, size)}"/>`;
  });
  css += `@media(prefers-reduced-motion:reduce){[class^="${id}-"]{animation:none}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="currentColor"><style>${css}</style>${body}</svg>`;
}

// The solid and outline rule: see src/solid.txt.
const solidOk = new Set(fs.readFileSync('src/solid.txt', 'utf8').split(/\r?\n/).filter(l => l.includes(':') && !l.startsWith('//')).flatMap(l => l.split(':')[1].trim().split(/\s+/)));
const PICTURES = new Set(['hands', 'objects', 'devices', 'places and transport', 'nature', 'math']);
const isSolid = rows => [0, 1, 2, 3, 4].some(y => [0, 1, 2, 3, 4].some(x => [0, 1, 2].every(b => [0, 1, 2].every(a => rows[y + b][x + a] !== '.'))));
for (const n of solidOk) if (!pack.some(i => i.name === n)) errors.push(`src/solid.txt: no icon named ${n}`);
for (const i of pack) if (!PICTURES.has(i.category) && !solidOk.has(i.name) && isSolid(i.rows)) errors.push(`${i.at} ${i.name}: solid. Draw it as an outline, or list it in src/solid.txt`);

for (const i of all) { cracks = []; i.d = draw(i); i.grid = i.rows.length; if (cracks.length) warnings.push(`${i.name}: crack between ${cracks[0]}`); }
warnings.forEach(w => console.log('warn  ' + w));
errors.forEach(e => console.log('ERROR ' + e));
if (errors.length) process.exit(1);


for (const a of animations) a.frames = a.frames.map((f, i) => { cracks = []; const d = draw({ rows: f }); if (cracks.length) console.log(`warn  ${a.name} frame ${i + 1}: crack between ${cracks[0]}`); return d; });
const drawStrip = (p, at) => p.frames.map((f, i) => { cracks = []; const d = draw({ rows: f }); if (cracks.length) console.log(`warn  ${at} frame ${i + 1}: crack between ${cracks[0]}`); return d; });
for (const h of hovers) h.frames = drawStrip(h, 'hover ' + h.name);
for (const p of Object.values(handParts)) p.frames = drawStrip(p, 'hand ' + p.name);
for (const [dir, list, svg] of [['icons', pack, still], ['originals', originals, still], ['animated', animations, moving]]) for (const size of SIZES) {
  const to = `${dir}/${size}`, wanted = new Set(list.map(i => i.name + '.svg'));
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(to)) if (f.endsWith('.svg') && !wanted.has(f)) fs.unlinkSync(`${to}/${f}`);
  for (const i of list) fs.writeFileSync(`${to}/${i.name}.svg`, svg(i, size) + '\n');
}

fs.mkdirSync('cursors', { recursive: true });
const overlay = fs.readFileSync('src/cursor-overlay.js', 'utf8').replace('/*CURSORS*/{}', () => JSON.stringify(Object.fromEntries(cursors.map(c => [c.name, [c.bits, ...c.hot]]))));
const cursorFiles = new Set(['cursors.js', ...cursors.map(c => c.name + '.svg')]);
for (const f of fs.readdirSync('cursors')) if (/\.(svg|png|css|js)$/.test(f) && !cursorFiles.has(f)) fs.unlinkSync('cursors/' + f);
for (const c of cursors) fs.writeFileSync(`cursors/${c.name}.svg`, still(c, 32) + '\n');
fs.writeFileSync('cursors/cursors.js', overlay);

// The component: one file with everything in it, for a script tag or an import.
const clip = p => [p.mode === 'loop' ? 1 : 0, p.times, p.frames];
const bundle = {
  icons: Object.fromEntries(pack.map(i => [i.name, i.d])),
  clips: Object.fromEntries(animations.filter(a => a.grid === 7).map(a => [a.name, clip(a)])),
  hovers: Object.fromEntries(hovers.map(h => [h.name, [h.times, h.frames]])),
  hand: { fist: [hand.fist.times, hand.fist.frames], states: Object.fromEntries(Object.entries(hand.states).map(([k, v]) => [k, { ...(v.in && { in: clip(v.in) }), loop: clip(v.loop) }])) },
};
fs.writeFileSync('pixel-icon.js', fs.readFileSync('src/component.js', 'utf8').replace('/*DATA*/{}', () => JSON.stringify(bundle)));

// One sheet with the original artwork's spacing: icons 5 cells wide, 16 cells between columns, 10 between rows.
const cols = 12, W = cols * 64 + 64, H = Math.ceil(all.length / cols) * 48 + 64;
fs.writeFileSync('sheet.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#F0EFEB"/>` +
  all.map((i, n) => `<path id="${i.name}" transform="translate(${64 + (n % cols) * 64 - i.rows.length * 2} ${56 + Math.floor(n / cols) * 48 - i.rows.length * 2}) scale(4)" d="${i.d}"/>`).join('') + '</svg>\n');

const data = all.map(({ name, category, tags, d, grid, original }) => ({ name, category, tags, d, grid, original, hover: hovers.find(h => h.name === name && !original) }));
// planned.txt: one per line, name | category | note
const made = new Set([...all.map(i => i.name), ...animNames]);
const planned = fs.readFileSync('src/planned.txt', 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('//'))
  .map(l => { const [name, category, note = ''] = l.split('|').map(s => s.trim()); return { name, category, note }; }).filter(p => !made.has(p.name));
// the AI hand's ten states, shown with the other animations
const aiHand = Object.entries(hand.states).map(([k, v]) => ({ name: 'ai-hand-' + k, mode: v.loop.mode, about: v.loop.about, times: v.loop.times, frames: v.loop.frames, grid: 7 }));
const shownHands = [
  ...Object.entries(handArt).map(([name, d]) => ({ name, d, frames: handMoves[name]?.[1], times: handMoves[name]?.[0] })),
];
const recent = fs.readFileSync('src/recent.txt', 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('//')).map(l => l.split(' | '));
const page = { recent, icons: data, hands: shownHands, animations: [...animations, ...aiHand].map(({ name, mode, about, times, frames, grid }) => ({ name, mode, about, times, frames, grid })), cursors: cursors.map(({ name, about, hot, d, grid }) => ({ name, about, hot, d, grid })), planned: planned.map(p => p.name), sizes: SIZES };
let html = fs.readFileSync('src/preview.template.html', 'utf8');
for (const [k, v] of Object.entries(page)) html = html.replace(`/*${k.toUpperCase()}*/[]`, () => JSON.stringify(v));
fs.writeFileSync('preview.html', html);
console.log(`ok    ${pack.length} icons, ${originals.length} originals, ${animations.length} animations, ${cursors.length} cursors, ${planned.length} planned, ${hovers.length} hover motions, ${Object.keys(hand.states).length} hand states, ${Object.keys(handArt).length} hands`);
