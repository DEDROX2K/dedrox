/* Pixel cursors as a negative overlay: one flat shape that inverts whatever is under it.
   Made by build.mjs from src/cursor-overlay.js. Load it on the page with a normal script tag.
   Buttons, links, text fields and disabled controls are handled. For anything else, set the cursor in CSS:
     .canvas { --cursor: grab }        .canvas.dragging { --cursor: grabbing }
   Touch screens keep their normal behaviour. The real cursor returns if this script does not run. */
(() => {
  const CURSORS = /*CURSORS*/{}, CELLS = 16, CELL = 1.5; // CELL: size of one cursor pixel, rounded to whole screen pixels
  if (!matchMedia('(any-pointer: fine)').matches) return;
  const root = document.documentElement, style = document.createElement('style'), box = document.createElement('canvas'), ink = box.getContext('2d');
  style.textContent = `
.pixel-cursor-on, .pixel-cursor-on *, .pixel-cursor-on ::backdrop { cursor: none !important }
:where(html) { --cursor: default }
:where(a[href], button, select, summary, label, [role="button"], input) { --cursor: pointer }
:where(textarea, [contenteditable=""], [contenteditable="true"], input:not([type]), input:is([type="text"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="password"], [type="number"])) { --cursor: text }
:where(:disabled, [aria-disabled="true"]) { --cursor: not-allowed }
#pixel-cursor { all: initial; position: fixed; inset: 0 auto auto 0; margin: 0; padding: 0; border: 0; background: none; overflow: visible; pointer-events: none; z-index: 2147483647; mix-blend-mode: difference; image-rendering: pixelated; display: block }
#pixel-cursor[hidden] { display: none }
`;
  box.id = 'pixel-cursor'; box.hidden = true; box.setAttribute('aria-hidden', 'true');
  document.head.append(style);
  let x = 0, y = 0, shown = '', ratio = 0, cell = 1, queued = false;
  const under = () => { let e = document.elementFromPoint(x, y); while (e?.shadowRoot) { const i = e.shadowRoot.elementFromPoint(x, y); if (!i || i === e) break; e = i; } return e; };
  function update() {
    queued = false;
    const e = under(); if (!e) return hide();
    let name = getComputedStyle(e).getPropertyValue('--cursor').trim(); if (!CURSORS[name]) name = 'default';
    // Open dialogs and popovers sit above everything else on the page, so the cursor moves into them.
    const home = e.closest('dialog:modal, :popover-open') || document.body;
    if (box.parentNode !== home) home.append(box);
    // A page with no background colour has nothing to invert, so give it the white it already shows.
    const clear = n => /^rgba\(.*, 0\)$|^transparent$/.test(getComputedStyle(n).backgroundColor);
    if (clear(root) && clear(document.body)) root.style.backgroundColor = '#fff';
    const [rows, hx, hy] = CURSORS[name];
    if (shown !== name || ratio !== devicePixelRatio) {
      shown = name; ratio = devicePixelRatio; cell = Math.max(1, Math.round(CELL * ratio));
      box.width = box.height = CELLS * cell; box.style.width = box.style.height = CELLS * cell / ratio + 'px';
      ink.fillStyle = '#fff';
      rows.forEach((r, j) => { for (let i = 0; i < CELLS; i++) if (r >> (CELLS - 1 - i) & 1) ink.fillRect(i * cell, j * cell, cell, cell); });
    }
    box.hidden = false; root.classList.add('pixel-cursor-on');
    box.style.transform = 'none';
    const at = box.getBoundingClientRect(); // not 0,0 when a parent has a transform
    const snap = (v, h) => Math.round(v * ratio - h * cell) / ratio; // land on a whole screen pixel
    box.style.transform = `translate(${snap(x, hx) - at.left}px, ${snap(y, hy) - at.top}px)`;
  }
  const hide = () => { box.hidden = true; root.classList.remove('pixel-cursor-on'); };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  const move = e => { if (e.pointerType === 'touch') return hide(); x = e.clientX; y = e.clientY; update(); };
  for (const t of ['pointermove', 'pointerdown', 'pointerup', 'dragover']) addEventListener(t, move, { capture: true, passive: true });
  for (const t of ['scroll', 'keyup', 'transitionend']) addEventListener(t, () => { if (!box.hidden) queue(); }, { capture: true, passive: true });
  root.addEventListener('pointerleave', hide); addEventListener('blur', hide);
  // a class or style change can change the cursor without the mouse moving
  new MutationObserver(l => { if (!box.hidden && l.some(m => m.target !== box && m.target !== root)) queue(); }).observe(root, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'disabled', 'open'] });
})();
