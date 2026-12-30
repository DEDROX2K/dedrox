/* Pixel Icon. Built by build.mjs: edit src/component.js, not this file.
   <px-icon name="trash"></px-icon>              an icon, or an animation by its name
   <px-icon name="trash" size="28"></px-icon>    size in pixels: 14, 21, 28, 35 or 42 fill the box exactly (28 if left out)
   <px-hand state="thinking"></px-hand>          the hand; change state and it moves there without a jump
   <px-icon name="saved" animated></px-icon>     saved, thinking and spinner are both an icon and an animation: this picks the animation
   Colour follows the text colour. Add label="Delete" when the icon stands alone, without text next to it.
   Icons with a hover motion play it when the button or link around them is hovered or focused. Add still to turn that off. */
(() => {
  if (typeof customElements === 'undefined' || customElements.get('px-icon')) return;
  const DATA = /*DATA*/{};
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), NS = 'http://www.w3.org/2000/svg';
  const own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;

  // Animations rest while they are off screen.
  const seen = new IntersectionObserver(list => { for (const e of list) { e.target.visible = e.isIntersecting; e.target.wake(); } });
  const live = new Set();
  addEventListener('resize', () => live.forEach(e => e.fit())); // also fires when the zoom or the screen scaling changes
  calm.addEventListener('change', () => live.forEach(e => e.restart()));

  class Pixel extends HTMLElement {
    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>:host{display:inline-block;flex:none;line-height:0;vertical-align:middle}:host([hidden]){display:none}svg{display:block;overflow:visible}</style>';
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('viewBox', '0 0 7 7');
      this.svg.setAttribute('fill', 'currentColor');
      this.svg.setAttribute('aria-hidden', 'true');
      this.path = this.svg.appendChild(document.createElementNS(NS, 'path'));
      root.append(this.svg);
      this.queue = [];
    }
    connectedCallback() { live.add(this); this.fit(); this.name(); this.restart(); seen.observe(this); }
    disconnectedCallback() { live.delete(this); seen.unobserve(this); this.visible = false; clearTimeout(this.timer); this.timer = 0; }
    attributeChangedCallback(k, was, now) {
      if (!this.isConnected || was === now) return;
      if (k === 'size') this.fit(); else if (k === 'label') this.name(); else this.change();
    }
    name() {
      const l = this.getAttribute('label');
      if (l) { this.setAttribute('role', 'img'); this.setAttribute('aria-label', l); this.removeAttribute('aria-hidden'); }
      else { this.removeAttribute('role'); this.removeAttribute('aria-label'); this.setAttribute('aria-hidden', 'true'); }
    }
    // A cell is always a whole number of screen pixels, also at 125% and 150% scaling. The browser puts the corner on a whole pixel by itself.
    // Do not nudge it with a transform: that is what makes it blurry.
    fit() {
      const size = parseFloat(this.getAttribute('size')) || 28, d = devicePixelRatio || 1;
      const px = Math.max(1, Math.round(size * d / 7)) * 7 / d;
      this.style.width = this.style.height = size + 'px';
      this.svg.style.width = this.svg.style.height = px + 'px';
    }
    show(d) { this.path.setAttribute('d', d || ''); }
    // Frames wait in a queue; next() refills it.
    wake() { if (this.visible && !this.timer && !calm.matches) this.step(); }
    step() {
      this.timer = 0;
      if (!this.visible) return;
      if (!this.queue.length && !this.next()) return;
      const [d, ms] = this.queue.shift();
      this.show(d);
      this.timer = setTimeout(() => this.step(), ms);
    }
    play(frames) { clearTimeout(this.timer); this.timer = 0; this.queue = frames; this.wake(); }
    next() { return false; }
    change() { this.restart(); }
  }
  const zip = ([ms, frames]) => frames.map((d, i) => [d, ms[i]]);

  class PxIcon extends Pixel {
    static observedAttributes = ['name', 'size', 'label', 'animated'];
    connectedCallback() {
      super.connectedCallback();
      this.area = this.closest('button,a,[role=button],[role=menuitem],[role=tab],[data-px-hover]') || this;
      this.over = e => { if (e.type === 'pointerenter' ? e.pointerType !== 'touch' : this.area.matches(':focus-visible')) this.hover(); };
      this.area.addEventListener('pointerenter', this.over);
      this.area.addEventListener('focus', this.over);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this.area?.removeEventListener('pointerenter', this.over);
      this.area?.removeEventListener('focus', this.over);
    }
    restart() {
      const n = this.getAttribute('name') || '';
      this.clip = own(DATA.icons, n) && !this.hasAttribute('animated') ? null : own(DATA.clips, n);
      this.d = this.clip ? this.clip[2][this.clip[0] ? 0 : this.clip[2].length - 1] : own(DATA.icons, n);
      if (n && !this.d) console.warn(`px-icon: there is no icon called "${n}"`);
      this.show(this.d);
      this.play(this.clip ? zip(this.clip.slice(1)) : []);
    }
    next() {
      if (!this.clip?.[0]) return false;
      this.queue = zip(this.clip.slice(1));
      return true;
    }
    hover() {
      if (this.timer || this.hasAttribute('still') || calm.matches) return;
      if (this.clip) { if (!this.clip[0]) this.play(zip(this.clip.slice(1))); return; }
      const h = own(DATA.hovers, this.getAttribute('name'));
      if (h) this.play([...zip(h), [this.d, 0]]);
    }
  }

  // Every state starts from the fist and goes back to it, so any state can follow any other.
  class PxHand extends Pixel {
    static observedAttributes = ['state', 'size', 'label'];
    restart() { this.pose = null; this.change(); }
    change() {
      const n = this.getAttribute('state') || 'fist', s = own(DATA.hand.states, n), [ms, [fist]] = DATA.hand.fist;
      if (n !== 'fist' && !s) console.warn(`px-hand: there is no state called "${n}"`);
      if (calm.matches) { this.pose = s; this.queue = []; clearTimeout(this.timer); this.timer = 0; this.show(s ? s.loop[2].at(-1) : fist); return; }
      const out = this.pose?.in ? this.pose.in[2].toReversed().map(d => [d, 70]) : [];
      if (!this.pose) this.show(fist);
      this.pose = s;
      this.play([...out, [fist, ms[0]], ...(s?.in ? zip(s.in.slice(1)) : []), ...(s ? zip(s.loop.slice(1)) : [])]);
    }
    next() {
      if (!this.pose?.loop[0]) return false;
      this.queue = zip(this.pose.loop.slice(1));
      return true;
    }
  }
  customElements.define('px-icon', PxIcon);
  customElements.define('px-hand', PxHand);
})();
