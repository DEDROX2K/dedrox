// Every move on Benchroom's motion bench, in Quach's colours. Each is a list of whole frames: nothing is tweened.
// The bench code is beside each one (F focus, T transition, H hover, N change, S on/off, Y typing, G guide, A app).
import { textTag } from './text-tag.js';

export const BEAT = 80;
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const timers = new WeakMap();

/** frame(i) for i = 0..n-1; a new run on the same key replaces the old one. */
export function run(key, n, frame, every = 1) {
  clearTimeout(timers.get(key));
  if (still()) return frame(n - 1);
  let i = 0;
  (function step() { frame(i); if (++i < n) timers.set(key, setTimeout(step, BEAT * every)); })();
}
const make = (cls, html = '') => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; return el; };
const layer = cls => { const el = make(`fx ${cls}`); el.setAttribute('aria-hidden', 'true'); document.body.append(el); return el; };
const put = (el, r, by = 0) => Object.assign(el.style, { left: `${r.x - by}px`, top: `${r.y - by}px`, width: `${r.w + 2 * by}px`, height: `${r.h + 2 * by}px` });
export const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };

/* F1, H1, H4: four corners close on a box from further out */
export function brackets(target, { faint = false, hold = 0 } = {}) {
  const el = layer(`fx-brackets${faint ? ' faint' : ''}`);
  el.innerHTML = '<i></i><i></i><i></i><i></i>';
  run(el, 3, i => put(el, box(target), [14, 2, 5][i]));
  const off = () => { clearTimeout(timers.get(el)); el.remove(); };
  if (hold) setTimeout(off, hold);
  return off;
}

/* F2, H2, N9: a dashed edge walks round, then goes */
export function ants(target, frames = 16) {
  const el = layer('fx-ants');
  run(el, frames, i => { put(el, box(target), 4); el.dataset.f = i % 4; }, 2);
  const off = () => { clearTimeout(timers.get(el)); el.remove(); };
  if (frames < 1000) setTimeout(off, still() ? 0 : BEAT * 2 * frames + 160);
  return off;
}

const ARROW = '<svg width="24" height="21" viewBox="0 0 8 7" shape-rendering="crispEdges" fill="currentColor"><path d="M5 0H4v2H0v3h4v2h1V6h1V5h1V4h1V3H7V2H6V1H5z"/></svg>';
/* F6, H3: a pixel arrow knocks beside a thing */
export function arrow(target, knock = false) {
  const el = layer('fx-arrow', ARROW);
  el.innerHTML = ARROW;
  const at = gap => { const r = box(target), room = r.x > 40; el.classList.toggle('flip', !room); put(el, { x: room ? r.x - 24 - gap : r.x + r.w + gap, y: r.y + r.h / 2 - 11, w: 24, h: 21 }); };
  const gaps = knock ? [44, 28, 8, 18, 8, 18, 6] : [20, 8, 12, 2];
  run(el, gaps.length, i => at(gaps[i]), knock ? 2 : 1);
  return () => { clearTimeout(timers.get(el)); el.remove(); };
}

/* F4: a crosshair finds a point */
export function crosshair(x, y) {
  const v = layer('fx-cross v'), h = layer('fx-cross h'), o = layer('fx-rect red');
  run(o, 12, i => {
    const p = [0, .3, .55, .75, .9, 1, 1, 1, 1, 1, 1, 1][i];
    v.style.left = `${x * p}px`; h.style.top = `${y * p}px`;
    o.hidden = i < 5; put(o, { x: x - 14, y: y - 14, w: 28, h: 28 });
    if (i === 11) { v.remove(); h.remove(); o.remove(); }
  });
  if (still()) { v.remove(); h.remove(); o.remove(); }
}

/* F5, T1, N1, N3, N4, S1: three outlines chase each other from one box to another */
export function zoom(from, to, done) {
  if (still()) return done?.();
  const rects = [0, 1, 2].map(() => layer('fx-rect'));
  run(rects, 8, i => {
    rects.forEach((el, k) => {
      const p = (i - k) / 5, mix = (a, b) => a + (b - a) * p;
      el.hidden = p < 0 || p > 1;
      put(el, { x: mix(from.x, to.x), y: mix(from.y, to.y), w: mix(from.w, to.w), h: mix(from.h, to.h) });
    });
    if (i === 7) { rects.forEach(el => el.remove()); done?.(); }
  });
}
export const grow = (r, d) => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

/* T4: venetian blinds open on the new page */
export function blinds(el) {
  if (still()) return;
  run(el, 5, i => {
    const w = [4, 9, 16, 23, 28][i];
    el.style.maskImage = i === 4 ? '' : `repeating-linear-gradient(#000 0 ${w}px,transparent ${w}px 28px)`;
  });
}

/* T5: a lift between floors. Call before the canvas is redrawn: it keeps a picture of the floor being left. */
export function lift(canvas, down) {
  if (still()) return;
  const old = document.createElement('canvas');
  old.width = canvas.width; old.height = canvas.height; old.className = 'fx-floor';
  old.getContext('2d').drawImage(canvas, 0, 0);
  canvas.parentElement.append(old);
  const way = down ? 1 : -1;
  run(old, 7, i => {
    const p = [0, 8, 30, 62, 88, 104, 100][i];
    old.style.transform = `translateY(${-p * way}%)`;
    canvas.style.transform = i === 6 ? '' : `translateY(${(100 - p) * way}%)`;
    if (i === 6) old.remove();
  });
}

/* N7, S6: it shakes, or knocks back */
export function shake(el, knock = false) {
  const moves = knock ? [10, -4, 8, -2, 3, 0] : [-8, 8, -6, 6, -2, 0];
  el.classList.add('fx-wrong');
  run(el, 6, i => { el.style.translate = `${moves[i]}px 0`; if (i === 5) el.classList.remove('fx-wrong'); });
}

/* S4: squares pop off it, or fall back in */
export function pop(target, on = true) {
  if (still()) return;
  const r = box(target), cx = r.x + r.w / 2 - 3, cy = r.y + r.h / 2 - 3;
  const bits = Array.from({ length: 8 }, () => layer('fx-bit'));
  run(bits, 6, i => {
    const d = [14, 24, 32, 36, 38, 0][on ? i : 5 - i];
    bits.forEach((el, k) => { el.hidden = !d; put(el, { x: cx + Math.cos(k * Math.PI / 4) * d, y: cy + Math.sin(k * Math.PI / 4) * d, w: 6, h: 6 }); });
    if (i === 5) bits.forEach(el => el.remove());
  });
}

/* S2, A9: eight squares power up beside a thing */
export function power(host) {
  const el = make('fx-power', '<i></i>'.repeat(8));
  host.append(el);
  run(el, 14, i => { [...el.children].forEach((sq, k) => sq.classList.toggle('on', k < i)); if (i === 13) el.remove(); }, 1.5);
}

/* S3, A4: rows are born one after another: a sliver, struck through, whole */
export function born(rows) {
  const all = [...rows];
  if (still() || !all.length) return;
  run(all[0], Math.min(all.length, 16) + 3, i => all.forEach((row, k) => {
    const age = i - Math.min(k, 15);
    row.style.visibility = age >= 0 ? '' : 'hidden';
    row.style.clipPath = age === 0 ? 'inset(0 90% 0 0)' : age === 1 ? 'inset(35% 0)' : '';
  }));
}

/* N6: a line crosses it */
export function strike(el) {
  const line = document.createElement('i');
  line.className = 'fx-strike';
  el.append(line);
  run(line, 5, i => { line.style.width = `${[30, 65, 100, 100, 100][i]}%`; if (i === 4) line.remove(); });
}

/* A10: loading squares over the whole page */
export function loading(beats = 10) {
  if (still()) return;
  const el = layer('fx-loading');
  el.innerHTML = `<div>${'<i></i>'.repeat(10)}</div><b>Growing your forest</b>`;
  const squares = el.querySelectorAll('i');
  run(el, beats + 3, i => {
    squares.forEach((sq, k) => sq.classList.toggle('on', k < i));
    if (i > beats) el.style.clipPath = i === beats + 1 ? 'inset(46% 0)' : 'inset(50% 50%)';
    if (i === beats + 2) el.remove();
  });
}

/* Y2, Y8-Y15: ways for words to land. Each says how word k looks at frame i. */
const age = (k, i) => i - k;
const ORDER = [4, 0, 7, 2, 8, 5, 1, 9, 3, 6];
const LOOKS = {
  y2: (k, i) => age(k, i) < 0 ? 'gone' : age(k, i) === 0 ? 'ink' : '',
  y8: (k, i) => i < 3 ? (k <= i * 4 ? 'blank' : 'gone') : i - 3 < k ? 'blank' : '',
  y9: (k, i) => age(k, i) < 0 ? 'gone' : age(k, i) === 0 ? 'blank' : age(k, i) === 1 ? 'ink' : '',
  y10: (k, i) => age(k, i) < 0 ? 'gone' : age(k, i) === 0 ? 'ink' : age(k, i) === 1 ? 'grey' : '',
  y11: (k, i) => { const g = Math.floor((k + 1) / 2.5); return g > i ? 'gone' : g === i ? 'ink' : ''; },
  y12: (k, i) => { const d = i - ORDER[k % 10] - Math.floor(k / 10) * 10; return d < 0 ? 'gone' : d === 0 ? 'ink' : ''; },
  y13: (k, i) => age(k, i) < -1 ? 'gone' : age(k, i) === -1 ? 'blank' : age(k, i) === 0 ? 'ink' : '',
  y14: (k, i) => { const d = i - Math.floor(k / 5) * 2; return d < 0 ? 'gone' : d === 0 ? 'blank' : d === 1 ? 'ink' : ''; },
  y15: (k, i, word) => age(k, i) < 0 ? 'gone' : age(k, i) === 0 ? 'ink' : /\d|tree|forest|pet|done|friend/i.test(word) ? 'green' : '',
};
export function type(el, look = 'y2') {
  if (!el) return;
  const text = el.textContent.trim();
  if (!text || still()) return;
  el.setAttribute('aria-label', text);
  const words = text.split(/\s+/).map(w => Object.assign(document.createElement('span'), { textContent: w }));
  el.replaceChildren(...words.flatMap(w => [w, ' ']));
  const n = words.length + 4;
  run(el, n, i => words.forEach((w, k) => {
    const l = i === n - 1 ? (look === 'y15' && LOOKS.y15(0, 9, w.textContent) === 'green' ? 'green' : '') : LOOKS[look](k, i, w.textContent);
    w.className = l ? `w-${l}` : '';
  }), look === 'y11' || look === 'y14' ? 2 : 1);
}
/** Text that changes now and then: it lands again only when it says something new. */
export function say(el, text, look) {
  if (el.dataset.text === text) return;
  el.dataset.text = text;
  el.textContent = text;
  type(el, look);
}

/* Y7: a few words at a time, the newest a green block with the writing square */
export function typer(el, text) {
  if (el.dataset.text === text) return;
  el.dataset.text = text;
  el.setAttribute('aria-label', text);
  const words = text.match(/\S+\s*/g) || [];
  if (still()) { el.textContent = text; return; }
  run(el, words.length + 1, i => {
    if (i === words.length) { el.textContent = text; return; }
    const block = Object.assign(document.createElement('span'), { className: 'w-green', textContent: words[i].trim() });
    el.replaceChildren(words.slice(0, i).join(''), block, Object.assign(document.createElement('i'), { className: 'w-caret' }));
  });
}

/* Y16: the background follows the words, line by line */
export function wrap(el) {
  const tag = textTag(el.textContent);
  el.replaceChildren(tag);
}

/* A18: the mailbox. flag 0 down, 1 on its way, 2 up */
export function mailbox(flag) {
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const red = '#f0645c', pole = '#c23a33';
  const up = flag >= 2 ? r(11, 1, 1, 7, pole) + r(12, 1, 2, 3, red)
    : flag === 1 ? r(9, 7, 1, 1, pole) + r(10, 6, 1, 1, pole) + r(11, 5, 1, 1, pole) + r(12, 4, 1, 1, pole) + r(12, 2, 2, 2, red)
    : r(7, 7, 4, 1, pole) + r(11, 7, 3, 3, red);
  return `<svg width="22" height="21" viewBox="0 0 15 14" shape-rendering="crispEdges" aria-hidden="true">${r(5, 10, 2, 4, '#2f2173')}${r(3, 3, 6, 1, '#d5c2ff')}${r(2, 4, 8, 1, '#8f74e8')}${r(1, 5, 10, 5, '#8f74e8')}${r(1, 5, 3, 5, '#5f4fa8')}${up}</svg>`;
}
export const flagUp = (el, to = 2) => run(el, 6, i => { el.innerHTML = mailbox(to ? [0, 1, 2, 1, 2, 2][i] : [2, 1, 0, 0, 0, 0][i]); }, 2);

/* H1, H3, H4: faint marks answer the pointer and the keyboard */
export function hover(selector, kind = 'brackets') {
  let held = null, off = null;
  const drop = () => { off?.(); off = held = null; };
  const on = el => {
    if (el === held) return;
    drop();
    if (el) { held = el; off = kind === 'arrow' ? arrow(el) : brackets(el, { faint: true }); }
  };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') { const el = e.target.closest?.(selector); if (el || held?.matches(selector)) on(el); } });
  document.addEventListener('focusin', e => { if (e.target.matches?.(`${selector}:focus-visible`)) on(e.target); });
  for (const t of ['pointerdown', 'wheel', 'scroll', 'focusout']) document.addEventListener(t, drop, { capture: true, passive: true });
}

/* A16: our own hover hint */
export function tooltips() {
  let tip = null, timer = 0, at = null;
  const hide = () => { clearTimeout(timer); at = null; tip?.remove(); tip = null; };
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const el = e.target.closest?.('[title], [data-tip]');
    if (el?.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }
    if (el === at) return;
    hide();
    if (!el) return;
    at = el;
    timer = setTimeout(() => {
      tip = make('tip'); tip.textContent = el.dataset.tip; tip.setAttribute('role', 'tooltip'); document.body.append(tip);
      const r = box(el), b = box(tip), below = r.y + r.h + 8 + b.h < innerHeight;
      tip.style.left = `${Math.round(Math.min(innerWidth - b.w - 8, Math.max(8, r.x + r.w / 2 - b.w / 2)))}px`;
      tip.style.top = `${Math.round(below ? r.y + r.h + 8 : r.y - b.h - 8)}px`;
      born([tip]);
    }, 380);
  }, true);
  document.addEventListener('pointerdown', hide, true);
  document.addEventListener('keydown', hide, true);
}
