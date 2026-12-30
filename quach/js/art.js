// All the pixel art, drawn in code on tiny canvases that CSS scales up without smoothing.

export const INK = '#3f2d8f';

const rgb = {};
const toRgb = hex => rgb[hex] ||= [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

export class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); }
  set(x, y, col) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = col; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : null; }
  rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); }
  oval(cx, cy, rx, ry, col) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02) this.set(x, y, col);
  }
  line(x0, y0, x1, y1, col, thick = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), thick, thick, col);
  }
  // ASCII art: every character is looked up in the palette, '.' is see-through.
  art(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) this.set(x + i, y + j, pal[ch]); })); }
  outline(col) {
    const edge = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) edge.push([x, y]);
    edge.forEach(([x, y]) => this.set(x, y, col));
    return this;
  }
  stamp(other, x, y) { for (let j = 0; j < other.h; j++) for (let i = 0; i < other.w; i++) { const c = other.c[j * other.w + i]; if (c) this.set(x + i, y + j, c); } }
  paint(canvas) {
    if (canvas.width !== this.w) canvas.width = this.w;
    if (canvas.height !== this.h) canvas.height = this.h;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(this.w, this.h);
    this.c.forEach((col, i) => {
      if (!col) return;
      const [r, g, b] = toRgb(col);
      img.data.set([r, g, b, 255], i * 4);
    });
    ctx.putImageData(img, 0, 0);
  }
}

// A repeatable random, so leaves do not jump around between frames.
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

function sparkle(g, x, y, col, big) {
  g.set(x, y, '#ffffff');
  g.set(x - 1, y, col); g.set(x + 1, y, col); g.set(x, y - 1, col); g.set(x, y + 1, col);
  if (big) { g.set(x - 2, y, col); g.set(x + 2, y, col); g.set(x, y - 2, col); g.set(x, y + 2, col); }
}

/* ───────── Mochi, the sprout-headed study buddy ───────── */

const MOCHI = { o: '#5a47b0', w: '#fffaf5', s: '#e9defa', p: '#ffb3cf', k: '#5b50a8', g: '#a8e6a1', d: '#5fbf8f', y: '#ffe59a' };

export function mochi(mood = 'calm', frame = 0) {
  const g = new Grid(34, 36);
  const body = new Grid(34, 36);
  body.oval(9, 12, 3.2, 6, MOCHI.w);   // ears
  body.oval(24, 12, 3.2, 6, MOCHI.w);
  body.oval(16.5, 20, 11.5, 9.5, MOCHI.w); // head
  body.oval(16.5, 29, 7.5, 5, MOCHI.w);    // body
  body.outline(MOCHI.o);
  g.stamp(body, 0, 0);
  g.rect(9, 10, 1, 4, MOCHI.p); g.rect(24, 10, 1, 4, MOCHI.p); // inner ears
  // sprout
  const sway = frame % 8 < 4 ? 0 : 1;
  g.line(16, 10, 16, 6, MOCHI.d);
  g.oval(13 + sway, 5, 2.6, 1.6, MOCHI.g); g.oval(19 + sway, 4, 2.6, 1.6, MOCHI.g);
  g.set(12 + sway, 5, MOCHI.d); g.set(20 + sway, 4, MOCHI.d);
  // face
  if (mood === 'happy') {
    g.art(9, 19, ['.k.', 'k.k'], MOCHI); g.art(22, 19, ['.k.', 'k.k'], MOCHI);
    g.art(15, 23, ['kkkk', 'kppk', '.kk.'], MOCHI);
  } else if (mood === 'calm') {
    g.art(9, 20, ['k.k', '.k.'], MOCHI); g.art(22, 20, ['k.k', '.k.'], MOCHI);
    g.art(15, 23, ['k..k', '.kk.'], MOCHI);
  } else { // awake, blinking now and then
    const blink = frame % 24 === 0;
    g.art(9, 19, blink ? ['...', 'kkk'] : ['.kk', '.kw'], MOCHI);
    g.art(21, 19, blink ? ['...', 'kkk'] : ['kk.', 'wk.'], MOCHI);
    g.art(16, 23, ['kk'], MOCHI);
  }
  g.oval(8, 23, 2, 1.2, MOCHI.p); g.oval(25, 23, 2, 1.2, MOCHI.p);
  // little paws holding a book
  g.art(10, 27, [
    '.oooooooooooo.',
    'oyyyyyokyyyyyo',
    'oywwwyokywwwyo',
    'oyyyyyokyyyyyo',
    'oywwwyokywwwyo',
    '.oooooooooooo.',
  ], { o: MOCHI.o, y: '#ffd3e4', w: '#fffaf5', k: MOCHI.o });
  g.oval(10, 30, 1.6, 1.4, MOCHI.w); g.oval(23, 30, 1.6, 1.4, MOCHI.w);
  return g;
}

/* ───────── Chunky timer digits ───────── */

const DIGITS = {
  0: ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
  1: ['..##.', '.###.', '..##.', '..##.', '..##.', '..##.', '.####'],
  2: ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'],
  3: ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
  4: ['...##', '..###', '.#.##', '##.##', '#####', '...##', '...##'],
  5: ['#####', '##...', '####.', '...##', '...##', '##.##', '.###.'],
  6: ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
  7: ['#####', '...##', '...##', '..##.', '.##..', '.##..', '.##..'],
  8: ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
  9: ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'],
  ':': ['..', '##', '##', '..', '##', '##', '..'],
};

// Every font pixel is 2x2, so the outline stays thinner than the strokes.
export function digits(text) {
  const chars = [...text];
  const width = chars.reduce((n, c) => n + DIGITS[c][0].length * 2 + 3, 3);
  const face = new Grid(width, 19);
  let x = 2;
  for (const c of chars) {
    DIGITS[c].forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '#') face.rect(x + i * 2, 2 + j * 2, 2, 2, j < 2 ? '#ffffff' : j < 5 ? '#fff0f7' : '#ffd6ea');
    }));
    x += DIGITS[c][0].length * 2 + 3;
  }
  face.outline(INK);
  return face;
}

/* ───────── The bottle that fills while you focus ───────── */

export const BOTTLE_W = 100, BOTTLE_H = 156;

// Half-width of the bottle on each row: neck, shoulder, waist, ridged foot.
function halfWidth(y) {
  if (y < 26) return 14;
  if (y < 48) return Math.round(14 + 22 * Math.sin(((y - 26) / 22) * Math.PI / 2));
  if (y < 72) return 36;
  if (y < 96) return Math.round(36 - 4 * Math.sin(((y - 72) / 24) * Math.PI));
  if (y < 140) return 36;
  return 36 - Math.max(0, y - 145);
}

export function bottle(level, frame, mood, onBreak) {
  const g = new Grid(BOTTLE_W, BOTTLE_H);
  const cx = 50, top = 16, bottom = 150;
  const waterTop = Math.round(bottom - 3 - level * 108);
  const water = onBreak
    ? { a: '#ffd6e8', b: '#ffc0dc', c: '#f9a8d0', line: '#ffffff' }
    : { a: '#bfeaff', b: '#a3dcff', c: '#8ac9fb', line: '#ffffff' };
  const inside = (x, y) => y >= top && y <= bottom && Math.abs(x - cx + 0.5) <= halfWidth(y)
    && !(y > 146 && (Math.abs(x - cx) < 4 || Math.abs(Math.abs(x - cx) - 19) < 3));

  for (let y = top; y <= bottom; y++) for (let x = 10; x < 90; x++) {
    if (!inside(x, y)) continue;
    const wave = Math.round(Math.sin((x + frame * 2) / 7) * 1.6);
    const surface = waterTop + wave;
    let col = (x + y) % 2 === 0 && y < 40 ? '#f0fff4' : '#f7fdff';
    if (y >= surface) {
      const deep = (y - surface) / Math.max(1, bottom - surface);
      col = deep < 0.45 ? water.a : deep < 0.78 ? water.b : water.c;
      if (Math.abs(deep - 0.45) < 0.05 && (x + y) % 2) col = water.b;
      if (Math.abs(deep - 0.78) < 0.05 && (x + y) % 2) col = water.c;
      if (y === surface) col = water.line;
      if (y === surface + 1) col = water.b;
    }
    g.set(x, y, col);
  }

  // bubbles rising through the water
  const r = rng(11);
  for (let i = 0; i < 16; i++) {
    const x = 20 + Math.floor(r() * 60), speed = 1 + Math.floor(r() * 3);
    const span = bottom - waterTop - 8;
    if (span < 8) break;
    const y = bottom - 5 - ((Math.floor(r() * 200) + frame * speed) % span);
    if (inside(x, y)) { g.set(x, y, '#ffffff'); if (i % 3 === 0) { g.set(x + 1, y, '#ffffff'); g.set(x, y - 1, '#ffffff'); g.set(x + 1, y - 1, '#e6f7ff'); } }
  }

  // Mochi bobs on the water
  const bob = Math.round(Math.sin(frame / 5) * 2);
  const my = Math.min(108, Math.max(52, waterTop - 24)) + bob;
  g.stamp(mochi(mood, frame), 33, my);
  // water in front of Mochi, dithered so they look submerged
  for (let y = Math.max(waterTop + 2, my); y < my + 36; y++) for (let x = 33; x < 67; x++)
    if (inside(x, y) && (x + y * 2) % 8 === 0 && y > waterTop + 2) g.set(x, y, water.a);

  // ridges, shine and the glass edge
  for (const y of [122, 130, 138]) for (let x = 14; x < 86; x++) if (inside(x, y) && x % 2) g.set(x, y, '#ffffff');
  for (let y = 50; y < 112; y++) { const x = cx - halfWidth(y) + 4; g.set(x, y, '#ffffff'); if (y < 92) g.set(x + 1, y, '#ffffff'); }
  g.rect(cx - 30, 116, 2, 3, '#ffffff'); g.rect(cx + 29, 56, 2, 20, '#ffffff');
  const edge = [];
  for (let y = top - 1; y <= bottom + 1; y++) for (let x = 8; x < 92; x++)
    if (!inside(x, y) && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1))) edge.push([x, y]);
  edge.forEach(([x, y]) => g.set(x, y, '#63c3ee'));

  // cap
  const cap = new Grid(BOTTLE_W, BOTTLE_H);
  cap.rect(33, 3, 34, 13, '#8fdcf5');
  cap.rect(31, 16, 38, 4, '#c4efff');
  cap.outline('#4fb4e4');
  g.stamp(cap, 0, 0);
  for (let x = 36; x < 66; x += 4) g.rect(x, 6, 2, 9, '#b9ecfc');
  g.rect(35, 4, 30, 1, '#e8fbff');
  for (let x = 35; x < 65; x += 3) g.set(x, 17, '#fff3a8');

  // sparkles around the glass
  [[9, 30, '#b6f0a8'], [90, 34, '#b6f0a8'], [6, 86, '#ffbfdc'], [93, 82, '#d8c2ff'], [7, 134, '#8fd6ff'], [92, 128, '#ffe38a']]
    .forEach(([x, y, c], i) => { const t = (frame + i * 3) % 14; if (t < 10) sparkle(g, x, y, c, t > 2 && t < 6); });
  return g;
}

/* ───────── Trees ───────── */

const LEAF = { //      light      mid        base       shade      outline    fruit
  sakura:   ['#fff0f7', '#ffd0e6', '#ffb3d6', '#f493c4', '#c9699f', '#ff7fb0'],
  peach:    ['#e9ffd8', '#c5f2b4', '#a3e3a6', '#7fcb9a', '#549f88', '#ffab91'],
  lemon:    ['#f4ffd0', '#dcf7a6', '#bfe98f', '#98cf83', '#659e6e', '#ffe45e'],
  pine:     ['#eafffb', '#bcf0ea', '#94dcdc', '#72bccd', '#4d8cab', '#ffffff'],
  wisteria: ['#f3eaff', '#dcc8ff', '#c3a8fb', '#a78bee', '#7c66c4', '#ff9fd6'],
  moon:     ['#eef0ff', '#c9d2ff', '#aab3fa', '#8b8ee8', '#5f5cbb', '#ffef9c'],
};
const WOOD = { a: '#d9a98f', b: '#b98274', o: '#86586a' };

export const TREE_W = 48, TREE_H = 56;

function canopy(g, species, blobs, seed) {
  const [light, mid, base, shade, edge] = LEAF[species];
  const c = new Grid(TREE_W, TREE_H);
  blobs.forEach(([x, y, r]) => c.oval(x, y, r, r * 0.9, shade));
  blobs.forEach(([x, y, r]) => c.oval(x - 1, y - 1.5, r - 1.5, r * 0.9 - 1.5, base));
  blobs.forEach(([x, y, r]) => c.oval(x - 2, y - 3, r * 0.55, r * 0.45, mid));
  blobs.forEach(([x, y, r]) => c.oval(x - 3, y - 4, r * 0.25, r * 0.2, light));
  const rand = rng(seed);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rand() * TREE_W), y = Math.floor(rand() * TREE_H), at = c.get(x, y);
    if (at === base) c.art(x, y, ['mm', '.m'], { m: rand() > 0.5 ? mid : shade });
    else if (at === mid) c.set(x, y, light);
    else if (at === shade) c.set(x, y, base);
  }
  c.outline(edge);
  g.stamp(c, 0, 0);
}

export function tree(species, stage, fruit = false, frame = 0) {
  const g = new Grid(TREE_W, TREE_H);
  const [light, mid, base, shade, edge, pop] = LEAF[species];
  const floor = 52;
  // soil mound
  g.oval(24, floor, 13, 3, '#d8b49c'); g.oval(23, floor - 1, 10, 2, '#ecd0b4');
  if (stage === 0) {
    g.oval(24, floor - 3, 3, 2.5, pop === '#ffffff' ? '#bcd9ef' : pop);
    g.set(23, floor - 4, '#ffffff'); g.line(24, floor - 6, 24, floor - 7, '#5fbf8f'); g.set(25, floor - 8, '#a8e6a1'); g.set(26, floor - 8, '#a8e6a1');
    return g;
  }
  if (stage === 1) {
    const s = new Grid(TREE_W, TREE_H);
    s.line(23, floor - 2, 23, floor - 10, '#6cc58f', 2);
    s.oval(18, floor - 11, 5, 3, base); s.oval(30, floor - 13, 5, 3, mid);
    s.outline(edge);
    g.stamp(s, 0, 0);
    g.set(17, floor - 12, light); g.set(29, floor - 14, light);
    return g;
  }
  const t = new Grid(TREE_W, TREE_H);
  const trunk = (w, h) => {
    t.rect(24 - w / 2, floor - h, w, h, WOOD.a);
    t.rect(24 + w / 2 - 2, floor - h, 2, h, WOOD.b);
    t.rect(24 - w / 2 - 1, floor - 2, w + 2, 2, WOOD.b);
  };
  const sway = frame % 12 < 6 ? 0 : 1;

  if (species === 'pine') {
    trunk(stage === 4 ? 6 : 4, 8 + stage);
    t.outline(WOOD.o);
    g.stamp(t, 0, 0);
    const tiers = stage + 1;
    const c = new Grid(TREE_W, TREE_H);
    for (let k = 0; k < tiers - 1; k++) {
      const half = 9 + stage * 2 - k * 3, y0 = floor - 8 - k * 8;
      for (let y = 0; y < 12; y++) {
        const w = Math.round(half * (y / 11));
        for (let x = -w; x <= w; x++) c.set(24 + x + (k > 1 ? sway : 0), y0 - 11 + y, x > w * 0.35 ? shade : y > 8 ? base : x < -w * 0.4 ? light : mid);
      }
      for (let x = -half + 1; x < half; x += 4) c.set(24 + x, y0 + 1, shade);
    }
    c.outline(edge);
    g.stamp(c, 0, 0);
  } else {
    const h = [0, 0, 14, 18, 20][stage];
    trunk(stage === 2 ? 4 : stage === 3 ? 6 : 8, h);
    if (stage > 2) { t.line(24, floor - h + 6, 16, floor - h - 2, WOOD.a, 2); t.line(24, floor - h + 4, 31, floor - h - 3, WOOD.b, 2); }
    t.outline(WOOD.o);
    g.stamp(t, 0, 0);
    if (stage > 2) { g.rect(22, floor - 9, 1, 4, WOOD.b); g.rect(25, floor - 14, 1, 3, WOOD.b); }
    const shapes = {
      2: [[24 + sway, 31, 10], [19, 35, 6], [30, 35, 6]],
      3: [[24 + sway, 23, 12], [15, 30, 9], [33, 30, 9], [24, 32, 9]],
      4: [[24 + sway, 15, 13], [13, 23, 11], [35, 23, 11], [18, 30, 10], [31, 30, 10], [24, 24, 12]],
    };
    canopy(g, species, shapes[stage], 7 + stage * 13 + species.length);
    if (species === 'wisteria' && stage > 2) {
      [8, 14, 20, 29, 35, 40].forEach((x, i) => {
        const y = stage === 4 ? 30 + (i % 3) * 2 : 34 + (i % 2) * 2, len = stage === 4 ? 11 - (i % 2) * 3 : 6;
        for (let j = 0; j < len; j++) { const dx = j > len / 2 ? sway : 0; g.set(x + dx, y + j, j % 2 ? mid : base); if (j < len - 3) g.set(x + 1 + dx, y + j, shade); }
      });
    }
  }

  if (stage === 4) {
    const spots = species === 'pine'
      ? [[17, 40], [31, 38], [24, 28], [20, 20], [30, 45], [14, 46]]
      : [[13, 21], [23, 11], [34, 19], [27, 27], [17, 31], [38, 28], [30, 8]];
    spots.forEach(([x, y], i) => {
      if (species === 'sakura') { g.art(x - 1, y - 1, ['.w.', 'wyw', '.w.'], { w: '#ffffff', y: '#ffd36e' }); if (!fruit) return; }
      if (species === 'wisteria' && !fruit) return;
      if (species === 'moon') { if (fruit || i % 2) sparkle(g, x, y, pop, fruit && (frame + i * 2) % 8 < 3); return; }
      if (fruit) { g.oval(x, y + 1, 2.2, 2.2, pop); g.set(x - 1, y, '#ffffff'); g.set(x + 1, y + 3, edge); g.set(x + 1, y - 2, '#5fbf8f'); }
      else if (species === 'peach' || species === 'lemon') g.rect(x, y, 2, 2, pop);
      else if (species === 'pine') g.set(x, y, '#ffffff');
    });
  }
  return g;
}

/* ───────── The garden ───────── */

export const GARDEN_W = 208, GARDEN_H = 168;
// Ground point (bottom centre) of each plot.
export const PLOTS = [[36, 97], [104, 91], [172, 97], [42, 147], [106, 153], [168, 145]];

// Flat-bottomed clouds built from blocks, with a darker step inside.
function cloud(g, x, y, s = 1) {
  const block = (bx, by, w, h, col) => g.rect(x + Math.round(bx * s), y + Math.round(by * s), Math.round(w * s), Math.round(h * s), col);
  block(0, 10, 40, 4, '#ffdbe4'); block(4, 7, 30, 3, '#ffdbe4'); block(9, 4, 18, 3, '#ffdbe4'); block(13, 1, 9, 3, '#ffdbe4');
  block(6, 12, 26, 2, '#f9c3da'); block(22, 8, 8, 3, '#f9c3da');
}
const plus = (g, x, y, col, big) => { g.rect(x - (big ? 3 : 1), y, big ? 7 : 3, 1, col); g.rect(x, y - (big ? 3 : 1), 1, big ? 7 : 3, col); };

const SUNSET = ['#ad9bff', '#bd9bff', '#d29afd', '#ee98ee', '#ff98da', '#ff9abb', '#ff9a9c', '#fd9a7e', '#fc9660', '#fb9140', '#fa8c2c'];

export function sky(canvas, w, h, frame) {
  const g = new Grid(w, h);
  SUNSET.forEach((col, i) => g.rect(0, Math.floor(i * h / SUNSET.length), w, Math.ceil(h / SUNSET.length) + 1, col));
  const r = rng(23);
  for (let i = 0; i < w * h / 260; i++) {
    const x = Math.floor(r() * w), y = Math.floor(r() * h * 0.62);
    if ((frame + i * 7) % 23 < 4) continue;
    if (i % 9 === 0) plus(g, x, y, '#ffdbe4', i % 18 === 0); else g.set(x, y, i % 3 ? '#ffdbe4' : '#ffffff');
  }
  const span = w + 90;
  [[0.05, 0.34, 1.4], [0.42, 0.22, 1], [0.78, 0.4, 1.9], [0.3, 0.72, 1.2], [0.64, 0.84, 0.8], [0.9, 0.12, 0.7]]
    .forEach(([x, y, s], i) => cloud(g, Math.floor((x * span + frame * (i % 2 ? 0.5 : 0.3)) % span) - 60, Math.floor(y * h), s));
  g.paint(canvas);
}

/* ───────── Pals that join you as you level up ───────── */

export const PALS = [
  { id: 'berry', name: 'Berry', level: 1, rows: [
    '......gg........', '....ggooogg.....', '...oopppppoo....', '..opppppppppo...', '.opwppppppwppo..', '.oppkppppkpppo..', '.opPpppppppPpo..', '.opppkkkkppppo..', '..oppppppppppo..', '...oppppppppo...', '....oppppppo....', '.....oo..oo.....'] },
  { id: 'puff', name: 'Puff', level: 2, rows: [
    '......ooo.......', '...ooowwwooo....', '..owwwwwwwwwo...', '.owwwwwwwwwwwo..', 'owwwkwwwwwkwwwo.', 'owwPwwwkwwwPwwo.', 'owwwwwwwwwwwwwo.', '.owwwwwwwwwwwo..', '..ooowwwwwooo...', '.....ooooo......'] },
  { id: 'flit', name: 'Flit', level: 4, rows: [
    '....o.....o.....', '...oyo...oyo....', 'oo.oyyoooyyo.oo.', 'oboyyyyyyyyyobo.', 'obbyykyyykyybbo.', 'obbyPyykyyPybbo.', 'ob.oyyyyyyyo.bo.', 'o...oyyyyyo...o.', '.....oo.oo......'] },
  { id: 'nib', name: 'Nib', level: 6, rows: [
    '.......s........', '......sss.......', '....oosssoo.....', '...ollllllllo...', '..olllllllllllo.', '..ollkllllklllo.', '..olPllkklllPlo.', '...ollllllllllo.', '....oolllllloo..', '......oo..oo....'] },
];
const PAL_INK = { o: '#3f2d8f', p: '#ff7fb0', P: '#ffaecd', g: '#7fd8a0', w: '#ffffff', k: '#2c1c6e', y: '#ffe27a', b: '#8d6cf0', l: '#c9b2ff', s: '#ffe27a' };

export function pal(id, locked) {
  const g = new Grid(16, 14);
  const p = PALS.find(x => x.id === id);
  g.art(0, 1, p.rows, locked ? Object.fromEntries(Object.keys(PAL_INK).map(k => [k, k === 'o' || k === 'k' ? '#a99ad8' : '#d8cdf5'])) : PAL_INK);
  return g;
}

export function garden(state, frame, selected, ui) {
  const g = new Grid(GARDEN_W, GARDEN_H);
  const bands = ['#b09bff', '#cb9afd', '#ee98ee', '#ff99c9', '#ff9a9c', '#fc9660'];
  for (let y = 0; y < 62; y++) for (let x = 0; x < GARDEN_W; x++) {
    const f = y / 11, i = Math.min(5, Math.floor(f));
    const dither = f - i > 0.6 && (x + y) % 2 === 0;
    g.set(x, y, bands[Math.min(5, i + (dither ? 1 : 0))]);
  }
  const r = rng(5);
  for (let i = 0; i < 18; i++) { const x = Math.floor(r() * GARDEN_W), y = Math.floor(r() * 34); if ((frame + i * 5) % 20 < 14) plus(g, x, y, '#ffdbe4', i % 6 === 0); }
  if (state.decor.rainbow) ['#ffc4d8', '#ffdcb8', '#fff3b0', '#c8f3c0', '#bfe6ff', '#dccbff'].forEach((col, i) => {
    for (let a = 0; a <= 180; a++) { const t = a * Math.PI / 180; g.rect(Math.round(104 - Math.cos(t) * (86 - i * 2)), Math.round(66 - Math.sin(t) * (60 - i * 2)), 1, 2, col); }
  });
  const drift = frame / 6;
  cloud(g, Math.floor((drift + 10) % 250) - 40, 8, 1);
  cloud(g, Math.floor((drift * 0.7 + 150) % 250) - 40, 26, 0.8);

  // far hills
  for (let x = 0; x < GARDEN_W; x++) {
    const a = Math.round(52 + Math.sin(x / 23) * 6), b = Math.round(60 + Math.sin(x / 17 + 2) * 4);
    for (let y = a; y < 70; y++) g.set(x, y, y === a ? '#e4fbe9' : '#cdf1dd');
    for (let y = b; y < 74; y++) g.set(x, y, y === b ? '#d9f8d4' : '#bdeac6');
  }
  // round trees and a cottage up on the hills
  [[8, 52, 7], [52, 54, 5], [62, 56, 6], [122, 53, 6], [134, 55, 4], [197, 51, 8]].forEach(([x, y, s], i) => {
    const b = new Grid(24, 30);
    b.rect(11, 16, 2, 10, '#c79c97'); b.oval(12, 12, s, s, ['#b6e8c6', '#ffd3e8', '#d9ccff'][i % 3]); b.oval(10, 10, s / 2, s / 2.4, ['#d5f6dc', '#ffe8f3', '#ece4ff'][i % 3]);
    b.outline(['#7fc4a0', '#e39cc2', '#a795df'][i % 3]);
    g.stamp(b, x - 12, y - 14);
  });
  const home = new Grid(44, 40);
  home.rect(8, 18, 28, 18, '#fff6ee');
  home.rect(30, 6, 5, 9, '#d9a9c8');
  for (let y = 0; y < 15; y++) home.rect(21 - 2 - y, 5 + y, 6 + y * 2, 1, y % 4 === 3 ? '#f296bf' : '#ffb3d2');
  home.rect(11, 24, 8, 8, '#ffe68a'); home.rect(15, 24, 1, 8, '#fff9d6'); home.rect(11, 28, 8, 1, '#fff9d6');
  home.rect(24, 25, 8, 11, '#c3a8fb'); home.set(30, 31, '#ffffff'); home.oval(28, 25, 4, 2.5, '#c3a8fb');
  home.outline('#8d7fd6');
  g.stamp(home, 76, 25);
  const puff = frame % 24;
  g.oval(108 + Math.sin(puff / 4) * 2, 30 - puff / 2, 1 + puff / 10, 1 + puff / 12, '#ffffff');
  // meadow
  for (let y = 66; y < GARDEN_H; y++) for (let x = 0; x < GARDEN_W; x++) {
    const stripe = y > 118 && (x + y) % 2 === 0 && y % 4 < 2;
    g.set(x, y, y < 68 ? '#e3fbd2' : stripe ? '#bce9b4' : '#c9f0bd');
  }
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(r() * GARDEN_W), y = 71 + Math.floor(r() * (GARDEN_H - 75));
    if (i % 5 === 0) g.art(x, y, ['.p.', 'pyp', '.p.'], { p: ['#ffffff', '#ffc8e0', '#e2d0ff'][i % 3], y: '#ffe27a' });
    else g.art(x, y, ['d.d', '.d.'], { d: '#98d6a0' });
  }
  // picket fence
  for (let x = 2; x < GARDEN_W; x += 9) { g.rect(x, 63, 4, 10, '#fffaf5'); g.set(x + 1, 62, '#fffaf5'); g.set(x + 2, 62, '#fffaf5'); g.rect(x + 3, 63, 1, 10, '#e3d6f5'); }
  g.rect(0, 66, GARDEN_W, 2, '#f1e8ff'); g.rect(0, 73, GARDEN_W, 1, '#98d6a0');

  // stepping stones up to the cottage, mushrooms and a little sign
  [[99, 76], [94, 83], [73, 98], [70, 108], [130, 122], [138, 134]].forEach(([x, y]) => { g.oval(x, y, 5, 2, '#f4ecdf'); });
  [[13, 84], [198, 92], [202, 100]].forEach(([x, y]) => g.art(x, y, ['..ooo..', '.opwpo.', 'opppwpo', 'ooooooo', '..occo.', '..ooo..'], { o: '#a86a9a', p: '#ff9fc6', w: '#ffffff', c: '#fff6ee' }));
  g.art(4, 126, ['ooooooooooooo', 'obbbbbbbbbbbo', 'obbhbbbbbhbbo', 'obhhhbbbhhhbo', 'obbhbbbbbhbbo', 'obbbbbbbbbbbo', 'ooooooooooooo', '.....obo.....', '.....obo.....', '.....obo.....'], { o: '#8f6a86', b: '#e8c3a8', h: '#ff8fbf' });

  if (state.decor.pond) {
    g.oval(72, 119, 20, 8, '#8fc9ee'); g.oval(72, 118, 18, 6, '#c3ebff');
    g.oval(65, 119, 4, 2, '#9fdc9b'); g.set(65, 117, '#ffb3d6'); g.rect(64, 116, 3, 1, '#ffd0e6');
    const k = frame % 16; if (k < 8) g.rect(74 + k, 117, 5, 1, '#ffffff'); g.rect(80, 122, 4, 1, '#ffffff');
  }

  PLOTS.forEach(([x, y], i) => {
    const plot = state.plots[i];
    if (i === selected) {
      g.oval(x, y - 3, 21, 8, frame % 8 < 4 ? '#fff6b8' : '#ffffff'); g.oval(x, y - 3, 18, 6, '#d6f7c8');
    }
    if (!plot.open) {
      g.art(x - 6, y - 19, ['...oooooo...', '..o......o..', '..o......o..', '.oooooooooo.', '.oyyyyyyyyo.', '.oyyyooyyyo.', '.oyyyooyyyo.', '.oyyyyoyyyo.', '.oyyyyyyyyo.', '.oooooooooo.'], { o: '#a58bd6', y: '#ffe9a8' });
      return;
    }
    if (!plot.tree) {
      g.oval(x, y - 3, 13, 4, '#c49d86'); g.oval(x, y - 4, 11, 3, '#dcb9a0');
      g.rect(x - 1, y - 9, 3, 7, '#fffaf5'); g.rect(x - 3, y - 7, 7, 3, '#fffaf5');
      return;
    }
    g.stamp(tree(plot.tree.species, ui.stage(plot.tree), ui.fruit(plot.tree) > 0, frame + i * 3), x - 24, y - 55);
    if (ui.fruit(plot.tree) > 0) {
      const by = y - 60 + (frame % 6 < 3 ? 0 : 1);
      g.art(x - 4, Math.max(1, by), ['..ooooo..', '.oyyyyyo.', 'oyywyyyyo', 'oyyyyyyyo', 'oyyyyyyyo', '.oyyyyyo.', '..ooooo..'], { o: '#d9a441', y: '#ffe27a', w: '#ffffff' });
    }
  });

  if (state.decor.flowers) [[6, 112], [190, 120], [132, 108], [76, 160], [142, 162], [8, 160]].forEach(([x, y], i) => {
    const col = ['#ff9fc6', '#c3a8fb', '#ffd36e'][i % 3];
    for (let k = 0; k < 3; k++) { const fx = x + k * 5, fy = y - (k % 2) * 3; g.rect(fx + 1, fy + 3, 1, 3, '#5fbf8f'); g.art(fx, fy, ['.p.', 'pwp', '.p.'], { p: col, w: '#ffffff' }); }
  });
  if (state.decor.lantern) {
    const x = 138, y = 104;
    for (let j = -9; j < 10; j++) for (let i = -9; i < 10; i++) if (i * i + j * j < 80 && (i + j + (frame >> 3)) % 2 === 0) g.set(x + i, y + j, '#fff6c2');
    g.rect(x, y + 4, 1, 16, '#8d7fd6'); g.rect(x - 2, y + 20, 5, 2, '#8d7fd6');
    g.art(x - 3, y - 6, ['..ooo..', '.ooooo.', 'oyyyyyo', 'oyywyyo', 'oyyyyyo', '.ooooo.'], { o: '#8d7fd6', y: '#ffe27a', w: '#ffffff' });
  }
  if (state.decor.bunny) {
    const hop = frame % 40 < 4 ? -3 : 0;
    g.art(183, 146 + hop, [
      '..oo...oo..', '.owwo.owwo.', '.owpo.opwo.', '.owpo.opwo.', '.owwo.owwo.', '..owwowwo..',
      '.owwwwwwwo.', 'owwwwwwwwwo', 'owkwwwwwkwo', 'owppwkwppwo', '.owwwwwwwo.', '..owwwwwo..', '.owwowowwo.', '..oo.o.oo..',
    ], { o: '#a58bd6', w: '#ffffff', p: '#ffb3cf', k: '#5b50a8' });
  }
  // butterflies
  [[60, 80, '#ffb3d6'], [150, 120, '#c3a8fb']].forEach(([x, y, col], i) => {
    const bx = Math.round(x + Math.sin(frame / 14 + i * 2) * 14), by = Math.round(y + Math.sin(frame / 7 + i) * 5);
    g.art(bx, by, frame % 4 < 2 ? ['p...p', 'ppkpp', '.pkp.'] : ['.p.p.', '.pkp.', '..k..'], { p: col, k: '#6f66c9' });
  });
  return g;
}

/* ───────── Small things ───────── */

export function wateringCan(frame) {
  const g = new Grid(28, 26);
  const c = new Grid(28, 26);
  c.rect(11, 8, 13, 11, '#c3a8fb'); c.line(11, 14, 4, 8, '#c3a8fb', 3); c.rect(2, 6, 5, 4, '#dcc8ff');
  c.line(14, 7, 17, 3, '#a78bee', 2); c.line(17, 3, 22, 7, '#a78bee', 2); c.outline('#7c66c4');
  g.stamp(c, 0, 0);
  g.rect(13, 10, 9, 2, '#f3eaff'); g.art(15, 13, ['p.p', 'ppp', '.p.'], { p: '#ff9fc6' });
  for (let i = 0; i < 4; i++) { const t = (frame + i * 3) % 12; g.rect(2 + (i % 3) - (t >> 2), 11 + t, 1, 2, '#63c3ee'); }
  return g;
}

export function paintFavicon() {
  const c = document.createElement('canvas');
  tree('sakura', 4).paint(c);
  return c.toDataURL();
}
