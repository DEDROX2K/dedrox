import {
  defaults,
  down,
  isAwake,
  isReal,
  originals,
  play,
  rouse,
  unnamed,
  up,
  wake
} from "./shared-6WIHRHAR.js";

// src/lib/motion.ts
var clamp = (value, min, max) => Math.min(Math.max(value, min), max);
var round = (value, digits) => Number(value.toFixed(digits));
function motion(settings) {
  const s = { ...defaults, ...settings };
  const fade = s.tone > 0 ? s.decay : s.clickLength;
  const beats = (s.notes - 1) * s.gap;
  const settle = clamp(s.hold + fade * 0.8, 70, 450);
  const swell = s.tone > 0 ? 0 : s.clickLength * s.swell;
  const hit = clamp(s.attack + swell + 24, 24, 90);
  const duration = beats + hit + settle;
  const weight = clamp(Math.log2(2e3 / s.pitch) / 4, 0, 1);
  const punch = (0.03 + 0.09 * weight) * clamp(s.volume / 0.5, 0.4, 1.3);
  const slow = clamp(s.attack / 60, 0, 1);
  const into = `cubic-bezier(${round(0.2 + slow * 0.4, 2)}, ${round(1 - slow, 2)}, 0.3, 1)`;
  const spring = clamp(s.bend / 12, 0, 1);
  const out = spring ? `cubic-bezier(0.34, ${round(1 + spring * 1.2, 2)}, 0.64, 1)` : "cubic-bezier(0.23, 1, 0.32, 1)";
  const frame = (time, y, scale, easing) => ({
    offset: round(clamp(time / duration, 0, 1), 4),
    translate: `0 ${round(y, 1)}px`,
    scale: String(round(scale, 3)),
    easing
  });
  const from = clamp(s.bend * -0.6, -10, 10);
  const frames = [frame(0, 0, 1, into)];
  for (let i = 0; i < s.notes; i++) {
    const y = clamp(i * s.interval * -1.2, -14, 14) + (i ? 0 : from);
    const scale = s.notes === 1 ? 1 - punch : 1 + punch;
    const at = i * s.gap + hit;
    frames.push(frame(at, y, scale, out));
    if (i < s.notes - 1 && s.gap > hit + 30)
      frames.push(frame((i + 1) * s.gap, y, 1, into));
  }
  frames.push(frame(duration, 0, 1, out));
  return { duration: Math.round(duration), keyframes: frames };
}
var moving = /* @__PURE__ */ new WeakMap();
function animate(element, settings) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { duration, keyframes } = motion(settings);
  const frames = [...keyframes];
  const last = moving.get(element);
  if (last?.playState === "running") {
    const { translate, scale } = getComputedStyle(element);
    frames[0] = { ...frames[0], translate, scale, composite: "replace" };
    last.cancel();
  }
  const next = element.animate(frames, { duration, composite: "add" });
  moving.set(element, next);
  return next;
}
function motionCss(name, settings) {
  const { duration, keyframes } = motion(settings);
  const steps = keyframes.map(
    ({ offset, translate, scale, easing }) => `  ${round(offset * 100, 1)}% {
    translate: ${translate};
    scale: ${scale};
    animation-timing-function: ${easing};
  }`
  );
  return `@keyframes ${name} {
${steps.join("\n")}
}

@media (prefers-reduced-motion: no-preference) {
  .${name} {
    animation: ${name} ${duration}ms;
    animation-composition: add;
  }
}
`;
}

// toolbar/sounds.ts
function getReal(some) {
  const real = some.filter((sound) => sound && isReal(sound));
  if (real.length && typeof window !== "undefined")
    void import("./shared-5QIBNUU4.js").then(({ prepare }) => prepare(real));
}
var sounds = originals;
var apps;
var panels;
var NONE = "none";
var isKnown = (name) => name === NONE || !!(Object.hasOwn(sounds, name) && sounds[name]);
function setSounds(set) {
  apps = set;
  sounds = { ...originals, ...panels ?? apps };
  getReal(Object.values(sounds));
}
function setPanelSounds(set) {
  panels = set;
  setSounds(apps);
}
var MUTED = "tonette-muted";
var VOLUME = "tonette-volume";
var settingListeners = /* @__PURE__ */ new Set();
var mutedHere = false;
var volumeHere = 1;
function isMuted() {
  try {
    if (localStorage.getItem(MUTED) !== null) return true;
  } catch {
  }
  return mutedHere;
}
function setMuted(muted) {
  try {
    if (muted) localStorage.setItem(MUTED, "");
    else localStorage.removeItem(MUTED);
    mutedHere = false;
  } catch {
    mutedHere = muted;
  }
  settingListeners.forEach((listener) => listener());
}
function getVolume() {
  try {
    const kept = localStorage.getItem(VOLUME);
    if (kept !== null) return between(Number(kept));
  } catch {
  }
  return volumeHere;
}
var between = (volume) => (
  // Anything that isn't a number is as if nobody had said.
  Number.isNaN(volume) ? 1 : Math.min(Math.max(volume, 0), 1)
);
function setVolume(volume) {
  const next = between(volume);
  try {
    if (next < 1) localStorage.setItem(VOLUME, String(next));
    else localStorage.removeItem(VOLUME);
    volumeHere = 1;
  } catch {
    volumeHere = next;
  }
  settingListeners.forEach((listener) => listener());
}
var level = () => getVolume() ** 2;
function onSettings(listener) {
  const onStorage = ({ key }) => {
    if (key === MUTED || key === VOLUME || key === null) listener();
  };
  settingListeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    settingListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
var playListeners = /* @__PURE__ */ new Set();
function onPlay(listener) {
  playListeners.add(listener);
  return () => {
    playListeners.delete(listener);
  };
}
function getReadyNow() {
  if (!isMuted()) wake();
}
function getReady() {
  if (!isMuted()) requestAnimationFrame(() => setTimeout(wake));
}
var POINTING = 0.5;
var LATE = 500;
function playHover() {
  const loud = level();
  if (isMuted() || !loud) return;
  if (!isAwake()) {
    const asked = performance.now();
    void rouse()?.then(() => {
      if (isAwake() && performance.now() - asked < LATE) playHover();
    });
    return;
  }
  if (sounds.hover) play(sounds.hover, { gain: loud });
  else play(sounds.tick, { gain: loud * POINTING });
}
var instead = (name) => name;
function setInstead(tell = (name) => name) {
  instead = tell;
}
function play2(sound, { on, ...options } = {}, by) {
  if (by === void 0 && typeof sound === "string") sound = instead(sound);
  const loud = level();
  if (isMuted() || !loud) return () => {
  };
  const settings = typeof sound === "string" ? sounds[sound] : sound;
  if (!settings) return () => {
  };
  if (typeof sound !== "string") getReal([settings]);
  if (on) animate(on, settings);
  if (typeof sound === "string")
    playListeners.forEach((listener) => listener(sound, by));
  return play(settings, { ...options, gain: (options.gain ?? 1) * loud });
}

// toolbar/listen.ts
var KINDS = {
  toggle: "[role=switch], input[type=checkbox][switch]",
  check: "input[type=checkbox], [role=checkbox], [role=menuitemcheckbox]",
  choice: "input[type=radio], [role=radio], [role=tab], [role=menuitemradio], [role=treeitem]",
  option: "[role=option]",
  slider: "input[type=range], [role=slider]",
  native: "select",
  button: "button, summary, [role=button], [role=menuitem], [role=combobox]:not(input), input[type=button], input[type=submit], input[type=reset], input[type=image]",
  link: "a[href], [role=link]"
};
var ANY = Object.values(KINDS).join(", ");
var FIELD = "textarea, [contenteditable]:not([contenteditable=false]), input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=image], [type=file], [type=color])";
var LAYERS = "[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox], [popover]:not([popover=manual], [role=tooltip])";
var LEAVING = "[data-state=closed], [data-closed], [data-ending-style], [data-exiting], [aria-hidden=true], [aria-hidden=true] *, [inert], [inert] *";
var OURS = "[data-tonette], nextjs-portal";
var AFTER = 150;
var TICK = 70;
var action = null;
var kindOf = (control) => Object.keys(KINDS).find((kind) => control.matches(KINDS[kind]));
function usualKind(element, { links, typing } = {}) {
  const kind = kindOf(element);
  if (kind === "toggle" || kind === "check") return kind;
  if (kind === "choice" || kind === "option" || kind === "native")
    return "select";
  if (kind === "slider") return "tick";
  if (kind === "link") return links ? "tap" : null;
  if (typing && !kind && element.matches(FIELD)) return "type";
  if (kind !== "button") return null;
  if (element.hasAttribute("aria-pressed")) return "toggle";
  const popup = element.getAttribute("aria-haspopup") ?? "false";
  if (popup !== "false") return popup === "dialog" ? "dialog" : "open";
  if (element.matches("summary, [aria-expanded]")) return "expand";
  return "tap";
}
var givenTo = (element) => element.getAttribute("data-sound");
var nameOf = givenTo;
function setNames(names) {
  nameOf = names ?? givenTo;
}
function play3(id, control, options) {
  const name = control && (control === action?.control ? action.named : nameOf(control));
  play2(name && isKnown(name) ? name : id, options, control);
}
var isOff = (control) => control.matches(":disabled, [aria-disabled=true]");
function controlAt(element) {
  const near = element?.closest(ANY) ?? element?.closest("label")?.control ?? null;
  let control = near?.matches(ANY) ? near : null;
  if (!element?.closest(FIELD)) {
    for (let el = element; el && el !== control; el = el.parentElement)
      if (nameOf(el) !== null) {
        if (!control || !el.contains(control)) control = el;
        break;
      }
  }
  return control && !isOff(control) ? control : null;
}
function isOn(element) {
  if (element instanceof HTMLInputElement && /^(checkbox|radio)$/.test(element.type))
    return element.checked;
  if (element.matches("summary"))
    return element.closest("details")?.open ?? null;
  for (const name of ["checked", "pressed", "selected", "expanded"]) {
    const value = element.getAttribute(`aria-${name}`);
    if (value !== null) return value !== "false";
  }
  return null;
}
var openLayers = () => new Set(
  [...document.querySelectorAll(LAYERS)].filter(
    (layer) => !layer.matches(LEAVING) && (!layer.hasAttribute("popover") || layer.matches(":popover-open")) && layer.checkVisibility({ visibilityProperty: true })
  )
);
function isDialog(layer) {
  if (!layer.matches("dialog, [role=dialog], [role=alertdialog]")) return false;
  if (layer.matches(":modal, [aria-modal=true], [role=alertdialog]"))
    return true;
  for (let el = layer, i = 0; el && i < 3; i++) {
    const { position, transform, top, inset } = el.style;
    if (position && (transform || top || inset)) return false;
    el = el.parentElement;
  }
  return !layer.hasAttribute("popover");
}
function answer(action2, { links }) {
  const { control, was, layers, changed, clicked, escaped } = action2;
  const kind = control && kindOf(control);
  const now = openLayers();
  const opened = [...now].filter((layer) => !layers.has(layer));
  const closed = [...layers].filter((layer) => !now.has(layer));
  if (opened.some(isDialog)) return ["dialog"];
  const on = control && isOn(control);
  const flipped = was !== null && on !== was;
  const next = flipped ? on : !was;
  if (kind === "toggle" || kind === "check") {
    if (clicked || flipped) return [kind, !next];
  } else if (kind === "choice") {
    if (flipped && on) return ["select"];
    if (clicked && !was && !closed.length) return ["select"];
  } else if (kind === "option") {
    if (clicked || closed.length) return ["select"];
  } else if (kind === "button" && control.hasAttribute("aria-pressed") && (clicked || flipped))
    return ["toggle", !next];
  if (closed.some(isDialog)) return ["dialog", true];
  const item = control?.matches("[role^=menuitem]");
  if (opened.length) return ["open"];
  if (closed.length && !item) return ["open", true];
  if (kind === "button" && flipped && !item) return ["expand", !on];
  if (!control)
    for (const [element, isOnNow] of changed) {
      if (element.matches(KINDS.choice)) {
        if (isOnNow) return ["select"];
      } else if (element.hasAttribute("aria-expanded"))
        return ["expand", !isOnNow];
    }
  if (escaped && [...layers].some(isDialog)) return ["dialog", true];
  if (clicked && kind === "button" && !item) {
    const popup = control.getAttribute("aria-haspopup") ?? "false";
    if (popup !== "false") return [popup === "dialog" ? popup : "open", !!was];
    if (control.hasAttribute("aria-expanded")) return ["expand", !!was];
  }
  if (clicked && kind === "button") return ["tap"];
  const plain = clicked && control && (!kind || kind === "link");
  if (plain && (links || nameOf(control))) return ["tap"];
  return null;
}
var STATES = [
  "open",
  "data-state",
  "data-closed",
  "data-ending-style",
  "data-exiting",
  "aria-hidden",
  "aria-checked",
  "aria-pressed",
  "aria-selected",
  "aria-expanded",
  "aria-valuenow"
];
function claim() {
  if (action) action.done = true;
}
function targetOf(event) {
  const [first] = event.composedPath();
  if (!(first instanceof Node)) return null;
  const element = first instanceof Element ? first : first.parentElement;
  return event.target.closest?.(OURS) ? null : element;
}
var POINTED = `${KINDS.button}, ${KINDS.link}, ${KINDS.option}, [role=tab], [role^=menuitem]`;
var STAYS = 45;
var hoversItself = (control, given) => control.matches(POINTED) && kindOf(control) !== "toggle" && // One that's silent, unless only its press is.
(given !== NONE || control.hasAttribute("data-plays"));
var HOVER = "data-hover-sound";
function hoverSaid(control) {
  const said = control.getAttribute(HOVER);
  return said === null ? void 0 : !/^(off|none|false)$/.test(said);
}
function hoversAs(control, hover2, given) {
  const name = given ?? usualKind(control, { links: linked });
  const said = typeof hover2 === "object" && name !== null && name !== NONE;
  return (said ? hover2[name] : void 0) ?? hoversItself(control, given);
}
var canHover = (element) => controlAt(element) === element;
var soundsOnHover = (control) => panels2 ? panels2(control) : hoverSaid(control) ?? hoversAs(control, apps2, givenTo(control));
function hover() {
  let over = null;
  let soon;
  let at = "";
  const place = ({ screenX, screenY }) => `${screenX} ${screenY}`;
  const stop = new AbortController();
  const early = { capture: true, passive: true, signal: stop.signal };
  const onPointerOver = (event) => {
    const target = targetOf(event);
    const control = target && controlAt(target);
    if (control === over) return;
    over = control;
    clearTimeout(soon);
    if (!control || event.pointerType !== "mouse" || place(event) === at)
      return;
    if (event.buttons || !soundsOnHover(control)) return;
    soon = setTimeout(playHover, STAYS);
  };
  window.addEventListener("pointerover", onPointerOver, early);
  window.addEventListener("pointermove", (event) => at = place(event), early);
  window.addEventListener(
    "pointerout",
    ({ relatedTarget }) => {
      if (relatedTarget) return;
      over = null;
      clearTimeout(soon);
    },
    early
  );
  window.addEventListener(
    "pointerdown",
    () => {
      clearTimeout(soon);
      getReady();
    },
    early
  );
  return () => {
    stop.abort();
    clearTimeout(soon);
  };
}
var apps2 = false;
var linked;
var panels2;
var stopHover;
function updateHover() {
  if (!!(panels2 ?? apps2) === !!stopHover) return;
  if (stopHover) stopHover();
  stopHover = stopHover ? void 0 : hover();
}
function setPanelHover(what) {
  panels2 = what;
  updateHover();
}
function listen(options = {}) {
  let checking;
  let resting;
  let held = false;
  let repeated = false;
  let ticked = 0;
  let tickedAt;
  let tickedOn;
  const observer = new MutationObserver((records) => {
    if (!action) return;
    for (const { type, target, attributeName } of records) {
      if (type !== "attributes" || !(target instanceof Element)) continue;
      if (attributeName === "aria-valuenow") {
        const moved = target === action.control || target.matches(":focus");
        if (moved && target.matches(KINDS.slider)) tick(target);
      } else if (attributeName?.startsWith("aria-")) {
        const on = isOn(target);
        if (on !== null) action.changed.set(target, on);
      }
    }
    check();
  });
  const rest = () => {
    clearTimeout(resting);
    resting = setTimeout(() => observer.disconnect(), AFTER);
  };
  const check = () => {
    clearTimeout(checking);
    checking = setTimeout(() => {
      if (!action || action.done) return;
      const [id, lower] = answer(action, options) ?? [];
      if (!id) return;
      action.done = true;
      observer.disconnect();
      play3(id, action.control, lower ? down(id) : void 0);
    });
  };
  const begin = (control, time, escaped = false) => {
    clearTimeout(checking);
    action = {
      time,
      control,
      named: control && nameOf(control),
      was: control && isOn(control),
      layers: openLayers(),
      changed: /* @__PURE__ */ new Map(),
      clicked: false,
      escaped,
      done: false
    };
    observer.disconnect();
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: STATES
    });
    if (!held) rest();
  };
  const tick = (slider) => {
    if (action) action.done = true;
    const number = (name, fallback) => Number(
      slider.getAttribute(`aria-value${name}`) ?? slider.getAttribute(name) ?? fallback
    );
    const min = number("min", 0);
    const max = number("max", 100);
    const value = slider instanceof HTMLInputElement ? slider.valueAsNumber : number("now", min);
    const time = performance.now();
    if (slider === tickedOn && value === tickedAt) return;
    if (time - ticked < TICK) return;
    ticked = time;
    tickedAt = value;
    tickedOn = slider;
    const at = max > min ? (value - min) / (max - min) : 0.5;
    play3("tick", slider, up("tick", Math.round(at * 10) - 6));
  };
  const onPointerDown = (event) => {
    const target = targetOf(event);
    if (!target || !event.isPrimary) return;
    held = true;
    repeated = false;
    clearTimeout(resting);
    const control = controlAt(target);
    begin(control, event.timeStamp);
    if (control && (nameOf(control) !== NONE || control.hasAttribute("data-plays")))
      getReady();
  };
  const onPointerEnd = (event) => {
    held = false;
    if (event.type === "pointercancel") action = null;
    else if (action?.control)
      if (event.pointerType === "mouse") getReady();
      else getReadyNow();
    rest();
  };
  const onKeyDown = (event) => {
    const { key, repeat, metaKey, ctrlKey, timeStamp } = event;
    const target = targetOf(event);
    if (target && key === "Tab" && !repeat) getReady();
    if (!target || /^(Tab|Shift|Meta|Control|Alt)$/.test(key)) return;
    repeated = repeat;
    if (target.matches(FIELD) && !/^(Enter|Escape)$/.test(key) && !metaKey && !ctrlKey)
      return;
    if (repeat) return rest();
    const presses = key === "Enter" || key === " ";
    const active = target.getAttribute("aria-activedescendant");
    begin(
      presses ? controlAt(active && document.getElementById(active) || target) : null,
      timeStamp,
      key === "Escape"
    );
    check();
  };
  const onClick = (event) => {
    const target = targetOf(event);
    if (!target || repeated) return;
    const { timeStamp, isTrusted } = event;
    const recent = action && timeStamp - action.time < 50;
    if (!isTrusted && !recent) return;
    const control = controlAt(target);
    if (!action || action.clicked && !recent) begin(control, timeStamp);
    const now = action;
    if (now.control !== control || now.time === timeStamp) {
      now.control = control;
      now.named = control && nameOf(control);
      now.was = control instanceof HTMLInputElement && /^(checkbox|radio)$/.test(control.type) ? control.type === "checkbox" && !control.checked : control && isOn(control);
    }
    now.clicked = true;
    check();
    rest();
  };
  const onInput = (event) => {
    const target = targetOf(event);
    if (!target) return;
    if (target.matches(KINDS.slider)) tick(target);
    else if (target.matches(FIELD) && (options.typing || nameOf(target) !== null)) {
      const { inputType } = event;
      const back = inputType?.startsWith("delete");
      play3("type", target, back ? down("type") : void 0);
    }
  };
  const onChange = (event) => {
    const target = targetOf(event);
    if (!target?.matches(KINDS.native) || !event.isTrusted) return;
    claim();
    play3("select", target);
  };
  const stop = new AbortController();
  const early = { capture: true, passive: true, signal: stop.signal };
  window.addEventListener("pointerdown", onPointerDown, early);
  window.addEventListener("pointerup", onPointerEnd, early);
  window.addEventListener("pointercancel", onPointerEnd, early);
  window.addEventListener("keydown", onKeyDown, early);
  window.addEventListener("keyup", () => repeated = false, early);
  window.addEventListener("click", onClick, early);
  window.addEventListener("input", onInput, early);
  window.addEventListener("change", onChange, early);
  apps2 = options.hover ?? false;
  linked = options.links;
  updateHover();
  return () => {
    stop.abort();
    apps2 = false;
    updateHover();
    observer.disconnect();
    clearTimeout(checking);
    clearTimeout(resting);
    action = null;
  };
}

// src/lib/changes.ts
var hoverFrom = ({
  hover: hover2,
  pointing
}) => !!hover2 && (pointing && Object.keys(pointing).length ? pointing : true);
var silence = { ...defaults, volume: 0 };
function withChanges(set, changes = {}) {
  const make = (name, asked) => {
    const change = name === "all" ? void 0 : changes[name];
    const own = Object.hasOwn(set, name) ? set[name] : void 0;
    if (!change) return own ?? set.tap;
    const { from, ...values } = change;
    const start = from === "none" ? silence : from && !asked.includes(from) ? make(from, [...asked, name]) : own ?? set.tap;
    return unnamed({ ...start, ...values });
  };
  const names = Object.keys({ ...set, ...changes });
  return Object.fromEntries(
    names.filter((name) => name !== "all").map((name) => [name, make(name, [])])
  );
}
function complete(originals2, sounds2 = {}) {
  const all = { ...originals2 };
  for (const [name, sound] of Object.entries(sounds2))
    if (sound) all[name] = { ...defaults, ...sound };
  return all;
}

export {
  motion,
  animate,
  motionCss,
  NONE,
  isKnown,
  setSounds,
  setPanelSounds,
  isMuted,
  setMuted,
  getVolume,
  setVolume,
  onSettings,
  onPlay,
  playHover,
  setInstead,
  play2 as play,
  KINDS,
  ANY,
  FIELD,
  OURS,
  kindOf,
  usualKind,
  givenTo,
  setNames,
  claim,
  hoversItself,
  hoverSaid,
  hoversAs,
  canHover,
  setPanelHover,
  listen,
  hoverFrom,
  withChanges,
  complete
};
