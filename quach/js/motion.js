// Movement from Benchroom's game feel: a surface arrives as a dot, then a line, then the whole of it.
// Every frame is held and none is tweened. 80ms a frame.
export const BEAT = 80;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const frame = clipPath => ({ clipPath, easing: 'step-end' });
const DOT = 'inset(50% 50% 50% 50% round 4px)', LINE = 'inset(46% 0 46% 0 round 4px)', FULL = 'inset(-8px -8px -8px -8px round 4px)';
const OPEN = [frame(DOT), frame(LINE), frame(FULL), frame(FULL)];

/** One element after another, in the order given. */
export function build(els, wait = 0) {
  if (still()) return;
  [...els].forEach((el, i) => el.animate(OPEN, { duration: BEAT * 3, delay: wait + BEAT * Math.min(i, 24), fill: 'backwards' }));
}

/** Text that forms word by word. */
export function say(el, text) {
  if (el.dataset.text === text) return;
  el.dataset.text = text;
  el.setAttribute('aria-label', text);
  const words = text.split(' ').map(w => Object.assign(document.createElement('span'), { textContent: w }));
  el.replaceChildren(...words.flatMap(w => [w, ' ']));
  if (still()) return;
  words.forEach((w, i) => w.animate([{ visibility: 'hidden' }, { visibility: 'visible' }], { duration: 1, delay: BEAT * i, fill: 'backwards' }));
}
