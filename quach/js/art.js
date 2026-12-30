// The sunset behind everything, drawn on a tiny canvas that CSS scales up without smoothing.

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

export function paintFavicon() {
  const g = new Grid(14, 14);
  g.art(0, 0, ['....oooooo....', '....oooooo....', '..oooooooooo..', '..oooooooooo..', 'oooooooooooooo', 'oooooooooooooo', '..oooooooooo..', '..oooooooooo..', '......oooo....', '......oooo....', '......oooo....', '......oooo....', '....oooooo....', '....oooooo....'], { o: '#3c9655' });
  const c = document.createElement('canvas');
  g.paint(c);
  return c.toDataURL();
}
