import {
  comesAs,
  levelOf,
  limits
} from "./shared-LCIKSQ5X.js";
import {
  learn
} from "./shared-6WIHRHAR.js";

// src/lib/struck/model.ts
var GONE = Math.log(3e3);
var HIGHEST = 17e3;
function push(contact, rate2) {
  const frames = Math.max(Math.round(contact / 1e3 * rate2), 2);
  return Float64Array.from(
    { length: frames },
    (_, i) => (1 - Math.cos(2 * Math.PI * (i + 0.5) / frames)) / frames
  );
}
function rub({ lasts, peak }, rate2, seed) {
  const next = own(seed);
  const frames = Math.round(lasts / 1e3 * rate2);
  const step = 3e4 / rate2;
  const pushed = new Float64Array(frames);
  let at = 0;
  let from = 0;
  let to = next() * 2 - 1;
  for (let i = 0; i < frames; i++) {
    const t = i / frames;
    const speed = Math.sin(
      Math.PI / 2 * (t < peak ? t / peak : (1 - t) / (1 - peak))
    );
    at += speed * step;
    while (at >= 1) {
      at--;
      from = to;
      to = next() * 2 - 1;
    }
    pushed[i] = (from + (to - from) * at) * Math.sqrt(speed) * speed * 0.05;
  }
  return pushed;
}
function ring(into, from, pushed, hz, damping, level, rate2) {
  const gone = GONE + Math.log(Math.abs(level) + 1e-9);
  if (hz > HIGHEST || gone <= 0) return;
  const turn = 2 * Math.PI * hz / rate2;
  const kept = Math.exp(-damping / rate2);
  const a = 2 * kept * Math.cos(turn);
  const b = -kept * kept;
  const gain = level * Math.sin(turn);
  const end = Math.min(
    into.length,
    from + pushed.length + Math.ceil(Math.min(gone, GONE) / damping * rate2)
  );
  let last = 0;
  let before = 0;
  for (let i = from, n = 0; i < end; i++, n++) {
    const now = a * last + b * before + (n < pushed.length ? pushed[n] : 0);
    before = last;
    last = now;
    into[i] += now * gain;
  }
}
var dampingOf = ({ loss, held }, hz) => Math.PI * hz * loss + held;
function own(seed) {
  let at = Math.round(seed * 1e3) % 2147483647 || 1;
  return () => (at = at * 48271 % 2147483647) / 2147483647;
}
var whole = () => 1;
function modesOf({ pitch, modes, crowd }) {
  const all = modes.flatMap(
    ([times, level, beside], i) => beside ? [
      { hz: pitch * times, level, order: i, share: Math.cos },
      { hz: pitch * beside, level, order: i, share: Math.sin }
    ] : [{ hz: pitch * times, level, order: i, share: whole }]
  );
  if (!crowd) return all;
  const next = own(pitch + crowd.from);
  const step = (crowd.to - crowd.from) / crowd.count;
  for (let i = 0; i < crowd.count; i++)
    all.push({
      // Evenly spread, as they are in a plate, but never on a grid.
      hz: crowd.from + step * (i + next()),
      level: crowd.level * (0.4 + 0.6 * next()) * (next() < 0.5 ? -1 : 1),
      order: 1 + i % 6,
      share: whole
    });
  return all;
}
function lasting({ hits, near = [] }) {
  const latest = Math.max(0, ...near.map(([ms]) => ms));
  return Math.max(
    ...hits.map(({ at, body, contact, slide: slide2, up = 0, damped = 1 }) => {
      const lowest = dampingOf(body, body.pitch * 2 ** (up / 12)) * damped;
      const pushed = (slide2?.lasts ?? contact * 1.3) + at * 1.05;
      return (pushed + latest) / 1e3 + GONE / lowest;
    })
  ) + 2e-3;
}
function loudnessOf(samples, rate2) {
  const smooth = 1 - Math.exp(-2 * Math.PI * 1500 / rate2);
  const size = Math.round(rate2 * 0.05);
  const powers = new Float32Array(samples.length);
  let low = 0;
  let sum = 0;
  let most = 0;
  for (let i = 0; i < samples.length; i++) {
    low += (samples[i] - low) * smooth;
    powers[i] = (samples[i] + (samples[i] - low) * 0.585) ** 2;
    sum += powers[i] - (powers[i - size] ?? 0);
    most = Math.max(most, sum);
  }
  return 10 * Math.log10(most / size + 1e-12);
}
function strike(thing, { rate: rate2, random = () => 0.5, strength = 1, transpose = 0 }) {
  const shift = 2 ** (transpose / 12);
  const either = () => random() * 2 - 1;
  const frames = Math.ceil(lasting(thing) * rate2);
  const dry = new Float32Array(frames);
  for (const hit2 of thing.hits) {
    const { at, body, force, contact, rattle = 0, up = 0, damped = 1 } = hit2;
    const hard = strength * (1 + 0.12 * either());
    const pushed = hit2.slide ? rub(hit2.slide, rate2, 1 + random() * 1e6) : push(contact * hard ** -0.2 * (1 + 0.05 * either()), rate2);
    const spot = 0.16 * either();
    const angle = Math.PI / 4 + 0.35 * either();
    const start = Math.round(at * (1 + 0.04 * either()) / 1e3 * rate2);
    const modes = modesOf(body).map(({ hz, level, order, share }) => ({
      hz: hz * shift * 2 ** (up / 12),
      level: level * force * hard * Math.cos(order * spot) * share(angle)
    }));
    const blow = (from, share, by) => {
      for (const { hz, level } of modes)
        ring(
          dry,
          from,
          by,
          hz,
          dampingOf(body, hz) * damped,
          level * share,
          rate2
        );
    };
    blow(start, 1, pushed);
    if (rattle > 0) {
      const short = push(Math.min(contact, 0.12), rate2);
      for (const { hz } of modes.slice(0, 4)) {
        const later = contact / 1e3 + (1 + random()) / hz;
        if (later < 0.015)
          blow(
            start + Math.round(later * rate2),
            rattle * 0.3 * Math.exp(-later * 250),
            short
          );
      }
    }
  }
  const slow = 1 - Math.exp(-2 * Math.PI * 90 / rate2);
  let under = 0;
  for (let i = 0; i < frames; i++) {
    under += (dry[i] - under) * slow;
    dry[i] -= under;
  }
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const add = (ms, level, side, dull) => {
    const late = Math.round(ms / 1e3 * rate2);
    const l = level * thing.level * Math.sqrt((1 - side) / 2) * Math.SQRT2;
    const r = level * thing.level * Math.sqrt((1 + side) / 2) * Math.SQRT2;
    let smooth = 0;
    for (let i = late; i < frames; i++) {
      smooth += (dry[i - late] - smooth) * dull;
      left[i] += smooth * l;
      right[i] += smooth * r;
    }
  };
  add(0, 1, 0, 1);
  for (const [ms, level, side] of thing.near ?? []) add(ms, level, side, 0.45);
  return [left, right];
}

// src/lib/struck/objects.ts
var DESK = [
  [0.9, 0.3, 0],
  [2.7, 0.14, -0.5],
  [4.3, 0.11, 0.6],
  [7.9, 0.06, -0.7],
  [11.3, 0.045, 0.7]
];
var CASE = {
  pitch: 205,
  modes: [
    [1, 1],
    [1.93, 0.9],
    [2.84, 0.62],
    [4.1, 0.4],
    [5.7, 0.25]
  ],
  loss: 0.09,
  held: 70
};
var CAP = {
  pitch: 1180,
  modes: [
    [1, 0.5],
    [1.62, 0.42],
    [2.31, 0.36],
    [3.2, 0.24]
  ],
  crowd: { from: 1900, to: 9500, count: 26, level: 0.3 },
  loss: 0.036,
  held: 150
};
var LOOSE = { ...CAP, pitch: 1420, loss: 0.055 };
var REED = {
  pitch: 590,
  modes: [
    [1, 1],
    [2.1, 0.3],
    [3.3, 0.16]
  ],
  loss: 0.012,
  held: 26
};
var surface = (from, to, held) => ({
  pitch: from,
  modes: [
    [1, 0.5],
    [1.7, 0.4]
  ],
  crowd: { from: from * 1.4, to, count: 22, level: 0.4 },
  loss: 0.06,
  held
});
var PLASTIC = surface(900, 9e3, 320);
var slid = (body, { at = 0, note = 0, force = 1, slide: slide2 }) => [
  {
    at,
    body,
    force,
    contact: 1,
    up: note / 2,
    slide: slide2 ?? { lasts: 100, peak: 0.5 }
  }
];
var keyOf = (name, CAP2) => ({
  name,
  near: DESK,
  highest: 14,
  touch(touch) {
    const { at = 0, how, note = 0, force = 1, soft = 1, damped = 1 } = touch;
    if (how === "slide") return slid(PLASTIC, touch);
    const same = { up: note, damped };
    const under = { up: note / 3, damped };
    const cap = (at2, much, contact, rattle) => ({
      at: at2,
      body: CAP2,
      force: much * force,
      contact: contact * soft,
      ...rattle && { rattle },
      ...same
    });
    if (how === "light") return [cap(at, 0.5, 0.15, 0.25)];
    const lands = how === "press" ? at + 5.5 : at;
    const down = [cap(lands, 0.8, 0.17, 0.35)];
    if (!touch.clear)
      down.unshift({
        at: lands,
        body: CASE,
        force: 0.42 * force,
        contact: 1.1 * soft,
        ...under
      });
    if (damped < 1)
      down.push({
        at: lands,
        body: REED,
        force: 0.5 * force,
        contact: 0.5 * soft,
        up: note,
        damped: damped * 2
      });
    if (how === "hit") return down;
    return [
      cap(at, 0.14, 0.2),
      ...down,
      {
        at: at + 84,
        body: LOOSE,
        force: 0.34 * force,
        contact: 0.15 * soft,
        rattle: 0.25,
        ...same
      },
      {
        at: at + 84,
        body: CASE,
        force: 0.07 * force,
        contact: 0.9 * soft,
        ...under
      }
    ];
  }
});
var key = keyOf("Key", CAP);
var keycap = keyOf("Keycap", {
  ...CAP,
  modes: [
    [1, 0.3],
    [1.62, 0.32],
    [2.31, 0.5],
    [2.86, 0.9],
    [3.4, 0.5]
  ],
  crowd: { from: 1900, to: 8500, count: 26, level: 0.17 },
  loss: 0.012,
  held: 230
});
var materials = { key, keycap };
var tapped = ({ touch, near }) => ({
  hits: touch({ how: "press" }),
  near,
  level: 1
});
var things = {
  key: tapped(key),
  keycap: tapped(keycap)
};

// src/lib/struck/jobs.ts
var press = (note = 0, more = {}) => ({
  how: "press",
  note,
  ...more
});
var hit = (at, note = 0, more = {}) => ({
  how: "hit",
  at,
  note,
  ...more
});
var light = (at, note = 0, more = {}) => ({
  how: "light",
  at,
  note,
  ...more
});
var slide = (at, lasts, peak, more = {}) => ({ how: "slide", at, slide: { lasts, peak }, ...more });
var tune = (gap, notes, more = {}) => notes.map((note, i) => hit(i * gap, note, { damped: 0.6, ...more }));
var jobs = {
  // Pressing. One touch, and what sets them apart is how hard it is.
  tap: [press()],
  select: [hit(0, 9, { force: 0.6, soft: 0.9 })],
  type: [press(-5, { force: 0.7, soft: 1.2, damped: 1.8 })],
  digit: [press(7, { force: 0.5, damped: 1.5 })],
  tick: [light(0, 12, { damped: 1.4 })],
  step: [light(0, 9)],
  progress: [light(0, 4, { soft: 1.6 })],
  rate: [hit(0, 9, { damped: 0.5 })],
  count: [light(0, 2, { damped: 0.8 })],
  // A switch goes over a point and falls to the other side.
  toggle: [light(0, 9, { force: 0.5 }), hit(32, 4)],
  // Something catches it and lets it go.
  check: [light(0, 4, { force: 0.7 }), hit(80, 9, { damped: 0.8 })],
  // Two teeth of a key, and then the bolt.
  unlock: [
    light(0, 7, { force: 0.5 }),
    light(40, 9, { force: 0.6 }),
    hit(120, 0, { force: 1.2 })
  ],
  // A curtain that opens and closes.
  shutter: [
    light(0, 12, { force: 0.8 }),
    light(16, 7, { force: 0.5 }),
    hit(80, -5, { damped: 2 }),
    light(96, 9, { force: 0.5 })
  ],
  // One sheet put on another.
  copy: [light(0, 9, { force: 0.7 }), light(40, 12)],
  undo: [light(0, 9), hit(40, 4, { force: 0.8 })],
  // Two things pop apart.
  like: [light(0, 0, { force: 0.6 }), hit(40, 12, { damped: 0.8 })],
  add: [light(0, 2, { force: 0.5 }), hit(40, 9, { damped: 0.8 })],
  // Moving. Late speed goes up and away, and early speed comes to rest.
  open: [slide(0, 120, 0.75), hit(120, 7, { force: 0.6, soft: 1.5 })],
  expand: [slide(0, 60, 0.7), light(60, 4, { soft: 1.4 })],
  dialog: [
    slide(0, 120, 0.4, { note: -5 }),
    hit(120, -3, { soft: 2, damped: 0.8 })
  ],
  swipe: [slide(0, 140, 0.35)],
  send: [light(0, 0, { force: 0.5 }), slide(20, 180, 0.8, { note: 7 })],
  receive: [
    slide(0, 100, 0.3),
    hit(80, 7, { damped: 0.7 }),
    hit(160, 12, { damped: 0.6 })
  ],
  refresh: [slide(0, 200, 0.5), light(200, 7)],
  lift: [light(0, 4, { soft: 1.6 }), slide(10, 60, 0.8, { force: 0.5 })],
  // It lands, and bounces less each time.
  drop: [
    hit(0, -5, { force: 1.1, soft: 1.4 }),
    hit(62, -3, { force: 0.4, soft: 1.4 }),
    light(98, 0, { force: 0.25, soft: 1.4 })
  ],
  // Pulled away, and into the bin.
  delete: [
    slide(0, 100, 0.7, { note: -5 }),
    hit(120, -12, { force: 1.2, soft: 1.6, damped: 1.6 })
  ],
  // Telling. Up is good, down isn't, and level means look here.
  notify: tune(120, [7, 12]),
  success: tune(80, [0, 7, 12]),
  accept: tune(80, [2, 7], { damped: 0.8 }),
  complete: tune(120, [4, 7], { damped: 0.45 }),
  achievement: tune(80, [0, 4, 7, 9, 12], { damped: 0.45 }),
  info: [hit(0, 2, { soft: 2, damped: 0.4 })],
  warning: tune(160, [4, 4], { damped: 1, force: 1.1 }),
  // Nothing rings: it's as if it were blocked.
  error: tune(120, [-8, -10], { damped: 2.2, soft: 1.3 }),
  failure: tune(160, [-5, -8, -12], { damped: 1.2, soft: 1.3 }),
  alarm: tune(120, [12, 12, 12, 12], { damped: 1.2, force: 1.1 }),
  ring: tune(120, [7, 12, 7, 12, 7], { damped: 0.7 }),
  record: tune(120, [4, 9], { damped: 1 }),
  stop: tune(120, [9, 4], { damped: 1.4 }),
  // A plug goes in and catches, or comes out.
  connect: [
    slide(0, 60, 0.4, { force: 0.7 }),
    hit(80, 0),
    hit(160, 9, { damped: 0.6 })
  ],
  disconnect: [
    hit(0, 9, { force: 0.8 }),
    hit(80, 0),
    slide(90, 80, 0.3, { force: 0.6 })
  ],
  // Picked up, and put back down.
  answer: [slide(0, 60, 0.7, { force: 0.6 }), ...tune(80, [2, 9])],
  hangup: [
    hit(0, 0, { damped: 1.3 }),
    hit(120, -8, { force: 1.2, soft: 1.5, damped: 1.4 })
  ]
};
var own2 = {
  key: {
    like: [
      light(0, 4, { force: 0.8 }),
      hit(40, 16, { damped: 0.4, clear: true })
    ],
    lift: tune(80, [-10, -5], { damped: 1, soft: 1.8 }),
    ring: tune(120, [9, 14, 9, 14, 9], { damped: 0.4, clear: true }),
    hangup: [
      hit(0, 4, { damped: 0.9, clear: true }),
      hit(120, -5, { damped: 0.9 })
    ],
    connect: [light(0, -5), hit(80, 4, { damped: 0.6, clear: true })],
    disconnect: [light(0, 4), hit(80, -5, { damped: 0.6, clear: true })]
  }
};
var LIKE = {
  keycap: "key"
};
function touchesFor(id, material) {
  const mine = own2[material]?.[id] ?? own2[LIKE[material]]?.[id];
  if (mine) return [...mine];
  const { highest } = materials[material];
  const top = Math.max(...jobs[id].map(({ note = 0 }) => note));
  const down = 12 * Math.ceil(Math.max(top - highest, 0) / 12);
  return jobs[id].map((one) => ({ ...one, note: (one.note ?? 0) - down }));
}
var loudFor = (id) => ({
  [limits.constant.loud]: -31,
  [limits.frequent.loud]: -26,
  [limits.rare.loud]: -23
})[levelOf(id).loud];
function raw(id, material) {
  const { touch, near } = materials[material];
  return {
    hits: touchesFor(id, material).flatMap(touch),
    near,
    level: 1
  };
}
var made = /* @__PURE__ */ new Map();
function thingFor(id, material) {
  const name = `${material} ${id}`;
  let thing = made.get(name);
  if (!thing) {
    thing = raw(id, material);
    const rate2 = 24e3;
    const loudness = loudnessOf(strike(thing, { rate: rate2 })[0], rate2);
    thing.level = 10 ** ((loudFor(id) - loudness) / 20);
    made.set(name, thing);
  }
  return thing;
}

// src/lib/struck/real.ts
var evened = /* @__PURE__ */ new Map();
function touched(name, thing, softer) {
  if (softer === 1) return thing;
  const key2 = `${name} ${softer}`;
  const hits = thing.hits.map((hit2) => ({
    ...hit2,
    contact: hit2.contact * softer,
    // What's soft doesn't rattle.
    rattle: (hit2.rattle ?? 0) / Math.max(softer, 1) ** 2
  }));
  const heard = (thing2) => loudnessOf(strike(thing2, { rate: 24e3 })[0], 24e3);
  let more = evened.get(key2);
  if (more === void 0) {
    more = 10 ** ((heard(thing) - heard({ ...thing, hits })) / 20);
    evened.set(key2, more);
  }
  return { ...thing, hits, level: thing.level * more };
}
function asSet(sound, transpose) {
  const found = comesAs(sound);
  if (!found) return void 0;
  const { id, material, from } = found;
  const up = transpose + 12 * Math.log2(sound.pitch / from.pitch);
  const longer = sound.decay / from.decay;
  const apart = sound.gap / from.gap;
  const softer = 2 ** ((from.strike - sound.strike) * 3.5);
  const thing = touched(sound.real, thingFor(id, material), softer);
  const made2 = {
    ...thing,
    // The engine turns it up to the volume it comes with.
    level: thing.level / from.volume,
    hits: thing.hits.map((hit2) => ({
      ...hit2,
      at: hit2.at * apart,
      up: (hit2.up ?? 0) + up,
      damped: (hit2.damped ?? 1) / longer,
      ...hit2.slide && {
        slide: { ...hit2.slide, lasts: hit2.slide.lasts * longer }
      }
    }))
  };
  return { made: made2, key: [sound.real, up, longer, apart, softer].join() };
}
var ahead = /* @__PURE__ */ new Map();
var MOST = 100;
var rate = 48e3;
var take = (thing, at = rate) => ({
  rate: at,
  sides: strike(thing, { rate: at, random: Math.random })
});
var waiting = /* @__PURE__ */ new Map();
var busy = false;
var soon = (then) => typeof requestIdleCallback === "function" ? requestIdleCallback(then, { timeout: 2e3 }) : setTimeout(then, 30);
function work() {
  const [next] = waiting;
  busy = !!next;
  if (!next) return;
  const [key2, thing] = next;
  waiting.delete(key2);
  ahead.set(key2, take(thing));
  for (const old of ahead.keys()) {
    if (ahead.size <= MOST) break;
    ahead.delete(old);
  }
  soon(work);
}
function makeAhead(key2, thing) {
  if (ahead.has(key2)) return;
  waiting.set(key2, thing);
  if (!busy) {
    busy = true;
    soon(work);
  }
}
function prepare(sounds = []) {
  learn({
    lasts(sound) {
      const found = asSet(sound, 0);
      return found && lasting(found.made);
    },
    play(ctx, sound, transpose) {
      const found = asSet(sound, transpose);
      if (!found) return void 0;
      const { key: key2, made: made2 } = found;
      const live = !("startRendering" in ctx);
      if (live) rate = ctx.sampleRate;
      const { sides, rate: at } = live && ahead.get(key2) || take(made2, ctx.sampleRate);
      if (live) {
        ahead.delete(key2);
        makeAhead(key2, made2);
      }
      const buffer = ctx.createBuffer(2, sides[0].length, at);
      sides.forEach((side, i) => buffer.getChannelData(i).set(side));
      return buffer;
    }
  });
  waiting.clear();
  for (const sound of sounds) {
    const found = sound && asSet(sound, 0);
    if (found) makeAhead(found.key, found.made);
  }
}

export {
  prepare
};
