/* Pixel cursors as a negative overlay: one flat shape that inverts whatever is under it.
   Made by build.mjs from src/cursor-overlay.js. Load it on the page with a normal script tag.
   Buttons, links, text fields and disabled controls are handled. For anything else, set the cursor in CSS:
     .canvas { --cursor: grab }        .canvas.dragging { --cursor: grabbing }
   Touch screens keep their normal behaviour. The real cursor returns if this script does not run. */
(() => {
  const CURSORS = {"default":[[32768,49152,57344,61440,63488,64512,65024,65280,65408,65472,65504,64512,60928,52736,34560,1792],0,0],"pointer":[[1536,1536,1536,1536,1728,1752,1755,26331,30427,30719,16383,8191,8191,4094,2044,2044],6,0],"grab":[[384,3504,3504,3510,3510,3510,3510,52662,60854,61438,32766,32766,16382,8188,4088,4088],8,8],"grabbing":[[0,0,0,0,3504,3510,3510,3510,28670,61438,32766,32766,16382,8188,4088,4088],8,8],"text":[[3808,3808,256,256,256,256,256,256,256,256,256,256,256,3808,3808,0],7.5,7.5],"vertical-text":[[0,0,0,0,49158,49158,49158,16376,49158,49158,49158,0,0,0,0,0],7.5,7.5],"crosshair":[[256,256,256,256,256,0,0,63806,0,0,256,256,256,256,256,0],7.5,7.5],"cell":[[0,0,960,960,960,960,16380,16380,16380,16380,960,960,960,960,0,0],7.5,7.5],"move":[[256,896,1984,4064,4368,12568,28956,65534,28956,12568,4368,4064,1984,896,256,0],7.5,7.5],"ew-resize":[[0,0,0,2080,6192,14392,32764,65534,32764,14392,6192,2080,0,0,0,0],7.5,7.5],"ns-resize":[[256,896,1984,4064,8176,896,896,896,896,896,8176,4064,1984,896,256,0],7.5,7.5],"nwse-resize":[[65024,64512,63488,63488,64512,52736,34560,900,460,252,124,124,252,508,0,0],7,7],"nesw-resize":[[508,252,124,124,252,460,900,34560,52736,64512,63488,63488,64512,65024,0,0],7,7],"col-resize":[[896,896,896,896,5008,13208,29596,62366,29596,13208,5008,896,896,896,896,0],7.5,7.5],"row-resize":[[256,896,1984,4064,0,0,65534,65534,65534,0,0,4064,1984,896,256,0],7.5,7.5],"not-allowed":[[1984,8176,15480,30748,31756,60942,50950,50054,49606,57582,24700,28732,15480,8176,1984,0],7.5,7.5],"no-drop":[[32768,49152,57344,61440,63488,64512,65024,65280,63488,55395,39031,6206,28,62,119,99],0,0],"wait":[[16380,16380,6168,6168,7128,3504,1632,960,960,1632,3504,7128,7128,7128,16380,16380],8,8],"progress":[[32768,49152,57344,61440,63488,64512,65024,65280,63488,55423,38946,6164,8,28,62,127],0,0],"help":[[32768,49152,57344,61440,63488,64512,65024,65280,63488,55358,39011,6151,12,0,12,12],0,0],"copy":[[32768,49152,57344,61440,63488,64512,65024,65280,63488,55324,38940,6271,127,127,28,28],0,0],"alias":[[32768,49152,57344,61440,63488,64512,65024,65280,63488,55327,38927,6151,15,29,56,112],0,0],"context-menu":[[32768,49152,57344,61440,63488,64512,65024,65280,63488,55423,38977,6237,65,93,65,127],0,0],"zoom-in":[[7936,32704,29120,58592,50272,57184,50272,58592,29120,32736,8048,56,28,14,7,2],5.5,5.5],"zoom-out":[[7936,32704,29120,57568,49248,57184,49248,57568,29120,32736,8048,56,28,14,7,2],5.5,5.5],"pen":[[0,24,60,30,206,484,1008,2032,4064,8128,16256,32512,32256,31744,63488,49152],0,16],"brush":[[3,7,14,28,56,112,224,448,2432,7168,32256,65280,65024,64512,64512,63488],0,16],"eraser":[[16,56,124,254,511,1022,1020,2552,7408,15968,32512,65408,32512,15872,7168,0],3,14],"comment":[[32766,65535,65535,65535,65535,58983,58983,65535,65535,65535,65535,32766,30720,28672,24576,16384],1,16],"ai":[[32776,49160,57372,61567,63516,64520,65032,65280,63488,55296,38912,6144,0,0,0,0],0,0]}, CELLS = 16, CELL = 1.5; // CELL: size of one cursor pixel, rounded to whole screen pixels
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
