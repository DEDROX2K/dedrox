// The guide: Quach's head telling you something, in the three shapes picked on the bench (G2 words, G3 a tag on the
// thing, G4 a strip along the bottom). Each spawns in whole frames: a dot, a line, the whole of it.
import { run, box, still, brackets, type, wrap } from './fx.js';

const OPEN = ['inset(48% 48% round 4px)', 'inset(46% 0 round 4px)', ''];
const born = (el, i, from) => { el.style.visibility = i < from ? 'hidden' : ''; el.style.clipPath = i < from ? '' : OPEN[Math.min(i - from, 2)]; };
const STEPS = [
  { shape: 'g2', on: '#startBtn', text: 'Start a session here. Every finished one grows your forest.' },
  { shape: 'g3', on: '.forest-window', text: 'This is your forest. Drag it, walk it, greet the pets.' },
  { shape: 'g4', on: '.book', text: 'Tasks, journal, quests and pets live in this book.' },
];

export function guide(onDone) {
  let n = 0, off = null;
  const root = document.createElement('div');
  root.className = 'guide';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Guide');
  document.body.append(root);
  const end = () => { off?.(); root.remove(); document.removeEventListener('keydown', key); onDone?.(); };
  const key = e => { if (e.key === 'Escape') end(); };
  document.addEventListener('keydown', key);

  function show() {
    const step = STEPS[n], target = document.querySelector(step.on);
    off?.();
    target.scrollIntoView({ block: 'nearest' });
    root.innerHTML = `<div class="gd gd-${step.shape}"><img class="gd-head" src="assets/favicon.svg" alt=""><div class="gd-body"><p class="gd-say"></p><div class="gd-row"><button class="btn small green">${n === STEPS.length - 1 ? 'Done' : 'Next'}</button><button class="btn small ghost" data-skip>Skip</button></div></div></div>`;
    const card = root.firstChild, head = card.querySelector('.gd-head'), say = card.querySelector('.gd-say'), row = card.querySelector('.gd-row');
    say.textContent = step.text;
    const r = box(target);
    if (step.shape === 'g3') {
      card.style.left = `${Math.max(8, Math.min(innerWidth - 288, r.x + 24))}px`;
      card.style.top = `${Math.max(8, Math.min(innerHeight - 200, r.y + 40))}px`;
    }
    off = brackets(target);
    row.querySelector('button').onclick = () => { if (++n < STEPS.length) show(); else end(); };
    row.querySelector('[data-skip]').onclick = end;
    row.querySelector('button').focus({ preventScroll: true });
    if (still()) return;
    run(root, 14, i => {
      born(card, i, 0);
      head.style.translate = `0 ${[100, 55, 18, 0][Math.min(Math.max(i - 2, 0), 3)]}%`;
      say.style.visibility = i < 4 ? 'hidden' : '';
      born(row, i, 9);
      if (i === 4) { if (step.shape === 'g2') wrap(say); else type(say, step.shape === 'g4' ? 'y13' : 'y2'); }
    });
  }
  show();
}
