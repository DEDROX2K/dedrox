import {
  PAIR,
  contacts,
  drafts,
  isReal,
  passing,
  presets,
  ranges,
  ringing,
  soundIds,
  tune
} from "./shared-6WIHRHAR.js";

// src/lib/controls.ts
var signed = (v) => v > 0 ? `+${v}` : `${v}`;
var unit = (format, parse = parseFloat) => ({
  format,
  parse
});
var percent = unit(
  (v) => `${Math.round(v * 100)}%`,
  (text) => parseFloat(text) / 100
);
var ms = unit((v) => `${Math.round(v)} ms`);
var hz = unit(
  (v) => v >= 1e3 ? `${(v / 1e3).toFixed(2)} kHz` : `${Math.round(v)} Hz`,
  (text) => parseFloat(text) * (/k/i.test(text) ? 1e3 : 1)
);
var st = unit((v) => `${signed(v)} st`);
var oct = unit((v) => `${signed(Number(v.toFixed(1)))} oct`);
var plain = unit((v) => v.toFixed(1));
var side = unit(
  (v) => v === 0 ? "Centre" : `${Math.round(Math.abs(v) * 100)}% ${v < 0 ? "L" : "R"}`,
  (text) => /^c/i.test(text) ? 0 : parseFloat(text) / 100 * (/l/i.test(text) ? -1 : 1)
);
var hasTone = (s) => s.tone > 0;
var hasWave = (s) => hasTone(s) && s.material === "none";
var every = [
  {
    id: "tone",
    name: "Tone",
    about: "What the sound is made of.",
    controls: [
      {
        kind: "slider",
        key: "tone",
        label: "Level",
        name: "Tone level",
        about: "How loud the pitched part is. At zero only the click is left.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent
      },
      {
        kind: "choice",
        key: "material",
        label: "Material",
        about: "Something struck, which rings at several pitches that fade one by one.",
        options: [
          { value: "none", label: "Off" },
          { value: "wood", label: "Wood" },
          { value: "glass", label: "Glass" },
          { value: "metal", label: "Metal" },
          { value: "steel", label: "Steel" },
          { value: "plastic", label: "Plastic" }
        ],
        when: hasTone
      },
      {
        kind: "slider",
        key: "strike",
        label: "Strike",
        about: "Soft like a fingertip, or hard like a stick, which is brighter.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
        when: (s) => hasTone(s) && s.material !== "none"
      },
      {
        kind: "choice",
        key: "wave",
        label: "Wave",
        about: "Sine is round, triangle brighter, square hollow, saw buzzy. Pulse is an old game.",
        options: [
          { value: "sine", label: "Sine" },
          { value: "triangle", label: "Tri" },
          { value: "square", label: "Square" },
          { value: "sawtooth", label: "Saw" },
          { value: "pulse", label: "Pulse" }
        ],
        when: hasWave
      },
      {
        kind: "slider",
        follow: "shift",
        key: "pitch",
        label: "Pitch",
        about: "How high or low it sits. Small controls suit higher sounds.",
        ...ranges.pitch,
        log: true,
        unit: hz,
        when: hasTone
      },
      {
        kind: "slider",
        key: "depth",
        label: "Depth",
        about: "Weight from an octave below, so it feels heavier.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
        when: hasTone
      },
      {
        kind: "slider",
        key: "width",
        label: "Width",
        about: "A second voice slightly out of tune, for a thicker sound.",
        min: 0,
        max: 60,
        step: 1,
        unit: unit((v) => `${v} ct`),
        when: hasWave
      },
      {
        kind: "slider",
        key: "metal",
        label: "Metal",
        about: "Bends the wave with a second one: an edge at first, then clang.",
        min: 0,
        max: 10,
        step: 0.1,
        unit: plain,
        when: hasWave
      },
      {
        kind: "slider",
        key: "ratio",
        label: "Metal ratio",
        about: "How far apart the two waves are. Whole numbers are musical.",
        min: 0.5,
        max: 8,
        step: 0.1,
        unit: unit(
          (v) => `\xD7 ${v.toFixed(1)}`,
          (text) => parseFloat(text.replace("\xD7", ""))
        ),
        when: (s) => hasWave(s) && s.metal > 0
      },
      {
        kind: "slider",
        key: "vary",
        label: "Vary",
        about: "A small random pitch change, so repeats don\u2019t sound mechanical.",
        min: 0,
        max: 400,
        step: 5,
        unit: unit(
          (v) => `\xB1 ${v} ct`,
          (text) => parseFloat(text.replace("\xB1", ""))
        )
      }
    ]
  },
  {
    id: "click",
    name: "Click",
    about: "The noise at the start: the part that feels like contact.",
    controls: [
      {
        kind: "slider",
        key: "click",
        label: "Level",
        name: "Click level",
        about: "A burst of noise at the start: the part that feels like contact.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent
      },
      {
        kind: "slider",
        follow: "shift",
        key: "clickTone",
        label: "Pitch",
        name: "Click pitch",
        about: "Low is a thud, high is a tick.",
        min: 200,
        max: 12e3,
        step: 10,
        log: true,
        unit: hz,
        when: (s) => s.click > 0
      },
      {
        kind: "slider",
        follow: "shift",
        key: "clickLength",
        label: "Length",
        name: "Click length",
        about: "Short is a tap, long is a breath of air.",
        ...ranges.clickLength,
        log: true,
        unit: ms,
        when: (s) => s.click > 0
      },
      {
        kind: "slider",
        follow: "alone",
        key: "clicks",
        label: "Contacts",
        about: "Two or three, a few milliseconds apart, sound like a switch.",
        min: 1,
        max: 4,
        step: 1,
        unit: unit((v) => `${v}`),
        when: (s) => s.click > 0
      },
      {
        kind: "slider",
        key: "swell",
        label: "Swell",
        about: "Rises and falls like something passing, with no sudden start.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
        when: (s) => s.click > 0
      }
    ]
  },
  {
    id: "shape",
    name: "Shape",
    about: "How it moves from start to finish.",
    controls: [
      {
        kind: "slider",
        follow: "scale",
        key: "volume",
        label: "Volume",
        about: "Interface sounds should sit under everything else.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent
      },
      {
        kind: "slider",
        key: "attack",
        label: "Attack",
        about: "How long the tone takes to arrive. Near zero is snappy.",
        min: 1,
        max: 300,
        step: 1,
        log: true,
        unit: ms,
        when: hasTone
      },
      {
        kind: "slider",
        key: "hold",
        label: "Hold",
        about: "How long it stays at full level.",
        ...ranges.hold,
        unit: ms,
        when: hasTone
      },
      {
        kind: "slider",
        follow: "shift",
        key: "decay",
        label: "Decay",
        about: "How long it takes to fade. Shorter feels smaller.",
        ...ranges.decay,
        log: true,
        unit: ms,
        when: hasTone
      },
      {
        kind: "slider",
        follow: "scale",
        key: "bend",
        label: "Bend",
        about: "Starts above or below the pitch and slides in. From above feels like a press, from below like a pop.",
        min: -24,
        max: 24,
        step: 1,
        unit: st,
        when: hasTone
      },
      {
        kind: "slider",
        key: "bendTime",
        label: "Bend time",
        about: "How long that slide takes.",
        min: 2,
        max: 400,
        step: 1,
        log: true,
        unit: ms,
        when: (s) => hasTone(s) && s.bend !== 0
      }
    ]
  },
  {
    id: "notes",
    name: "Notes",
    about: "One for an action, a few for an outcome.",
    controls: [
      {
        kind: "slider",
        follow: "alone",
        key: "notes",
        label: "Notes",
        about: "One for an action, two or three for an outcome.",
        min: 1,
        max: 5,
        step: 1,
        unit: unit((v) => `${v}`)
      },
      {
        kind: "slider",
        follow: "alone",
        key: "interval",
        label: "Interval",
        about: "Rising reads as good news, falling as bad.",
        min: -12,
        max: 12,
        step: 1,
        unit: st,
        when: (s) => s.notes > 1
      },
      {
        kind: "slider",
        follow: "scale",
        key: "gap",
        label: "Gap",
        about: "The time between notes.",
        ...ranges.gap,
        unit: ms,
        when: (s) => s.notes > 1
      }
    ]
  },
  {
    id: "filter",
    name: "Filter",
    about: "Which part of it gets through.",
    controls: [
      {
        kind: "choice",
        key: "filter",
        label: "Type",
        name: "Filter type",
        about: "Low takes off the brightness, high the weight, band both.",
        options: [
          { value: "none", label: "Off" },
          { value: "lowpass", label: "Low" },
          { value: "highpass", label: "High" },
          { value: "bandpass", label: "Band" }
        ]
      },
      {
        kind: "slider",
        follow: "shift",
        key: "cutoff",
        label: "Cutoff",
        about: "Where it starts to cut.",
        min: 100,
        max: 12e3,
        step: 10,
        log: true,
        unit: hz,
        when: (s) => s.filter !== "none"
      },
      {
        kind: "slider",
        key: "resonance",
        label: "Resonance",
        about: "How much it rings at the cutoff.",
        min: 0,
        max: 20,
        step: 0.5,
        unit: plain,
        when: (s) => s.filter !== "none"
      },
      {
        kind: "slider",
        follow: "scale",
        key: "sweep",
        label: "Sweep",
        about: "Opens up or closes down as the sound plays.",
        min: -4,
        max: 4,
        step: 0.1,
        unit: oct,
        when: (s) => s.filter !== "none"
      },
      {
        kind: "slider",
        key: "drive",
        label: "Drive",
        about: "Distortion: warmth at first, then grit.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent
      }
    ]
  },
  {
    id: "space",
    name: "Space",
    about: "What\u2019s around it.",
    controls: [
      {
        kind: "slider",
        key: "room",
        label: "Room",
        about: "Puts it in a space, further away the higher it goes.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent
      },
      {
        kind: "slider",
        key: "roomSize",
        label: "Room size",
        about: "From a small box to a hall.",
        min: 0.1,
        max: 3,
        step: 0.1,
        unit: unit((v) => `${v.toFixed(1)} s`),
        when: (s) => s.room > 0
      },
      {
        kind: "slider",
        key: "echo",
        label: "Echo",
        about: "Repeats it after itself.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent
      },
      {
        kind: "slider",
        key: "echoTime",
        label: "Echo time",
        about: "The wait between repeats.",
        ...ranges.echoTime,
        unit: ms,
        when: (s) => s.echo > 0
      },
      {
        kind: "slider",
        key: "echoRepeats",
        label: "Repeats",
        name: "Echo repeats",
        about: "How long they go on before dying away.",
        min: 0,
        max: 0.85,
        step: 0.01,
        unit: percent,
        when: (s) => s.echo > 0
      },
      {
        kind: "slider",
        follow: "scale",
        key: "pan",
        label: "Pan",
        about: "Left or right. Easiest to hear on headphones.",
        min: -1,
        max: 1,
        step: 0.05,
        unit: side
      }
    ]
  }
];
var FOR_REAL = {
  strike: true,
  pitch: true,
  vary: true,
  volume: true,
  decay: true,
  gap: true,
  filter: true,
  cutoff: true,
  resonance: true,
  sweep: true,
  drive: true,
  echo: true,
  echoTime: true,
  echoRepeats: true,
  room: true,
  roomSize: true,
  pan: true
};
var groups = every.map((group) => ({
  ...group,
  controls: group.controls.map((control) => ({
    ...control,
    when: (sound) => (!isReal(sound) || !!FOR_REAL[control.key]) && (!control.when || control.when(sound))
  }))
}));
var controls = new Map(
  groups.flatMap(
    ({ controls: controls2 }) => controls2.map((control) => [control.key, control])
  )
);
function snap({ min, max, step }, value) {
  const stepped = Math.round(value / step) * step;
  return Number(Math.min(Math.max(stepped, min), max).toFixed(3));
}
function toPosition({ min, max, log }, value) {
  return log ? Math.log(Math.max(value, min) / min) / Math.log(max / min) : (value - min) / (max - min);
}
function toValue(control, position) {
  const { min, max, log } = control;
  const at = Math.min(Math.max(position, 0), 1);
  return snap(control, log ? min * (max / min) ** at : min + at * (max - min));
}

// src/lib/limits.ts
var CONSTANT = ["tick", "type", "step", "digit", "progress"];
var FREQUENT = [
  "tap",
  "toggle",
  "select",
  "check",
  "open",
  "expand",
  "swipe",
  "lift",
  "drop",
  "copy",
  "undo",
  "send",
  "like",
  "count"
];
var limits = {
  constant: { loud: -22, long: 0.25 },
  frequent: { loud: -18, long: 0.8 },
  rare: { loud: -13, long: 2 }
};
var QUIET = -42;
var SHARP_UNDER = 4;
var levelOf = (id) => CONSTANT.includes(id) ? limits.constant : FREQUENT.includes(id) ? limits.frequent : limits.rare;
var STEP = 0.01;
var db = (power) => 10 * Math.log10(power + 1e-12);
var POWER = {
  sine: 0.5,
  triangle: 1 / 3,
  square: 1,
  sawtooth: 1 / 3,
  pulse: 0.25
};
var CENTRE = 0.5;
function passed({ filter, resonance }, cutoff, hz2) {
  const at = hz2 / cutoff;
  if (filter === "none") return 1;
  if (filter === "bandpass") {
    const q2 = 0.7 + resonance / 2;
    return 1 / (1 + (q2 * (at - 1 / at)) ** 2);
  }
  const q = 10 ** (resonance / 20);
  const under = (1 - at ** 2) ** 2 + (at / q) ** 2;
  return (filter === "lowpass" ? 1 : at ** 4) / under;
}
function fading(from, to, end, lasts) {
  const a = Math.max(from, 0);
  const b = Math.min(to, lasts);
  if (b <= a) return 0;
  const rate = 2 * Math.log(end) / lasts;
  return (Math.exp(rate * b) - Math.exp(rate * a)) / rate;
}
function outline(s, typical = false) {
  const noteAt = (i) => i * s.gap / 1e3;
  const attack = Math.max(s.attack, 0.5) / 1e3;
  const hold = s.hold / 1e3;
  const decay = Math.max(s.decay, 2) / 1e3;
  const clickFor = Math.max(s.clickLength, 1) / 1e3;
  const even = Math.min(Math.sqrt(8e3 / s.clickTone), 5);
  const driven = 1 + s.drive * 24;
  const size = s.room > 0 ? s.roomSize : 0;
  const hits = contacts(s.clicks);
  const lasts = noteAt(s.notes - 1) + Math.max(attack + hold + decay, clickFor + hits[hits.length - 1]);
  const stepped = s.wave === "pulse" && s.material === "none";
  const powers = new Float64Array(Math.ceil((lasts + size) / STEP) + 1);
  let energy = 0;
  for (let note = 0; note < s.notes; note++) {
    const up = 2 ** (note * s.interval / 12);
    const voices = [
      ...s.material === "none" ? [{ times: 1, power: POWER[s.wave], lasts: 1, beats: 0 }] : ringing(s, s.pitch * up).map(({ times, beside, level, lasts: lasts2 }) => ({
        times,
        power: level ** 2 / 2,
        lasts: lasts2,
        beats: beside ? (beside - times) * s.pitch * up : 0
      })),
      { times: 0.5, power: s.depth ** 2 / 2, lasts: 1, beats: 0 }
    ].filter(({ power }) => power > 0);
    const fadingOf = (from, to, lasts2) => {
      if (!stepped)
        return fading(
          from,
          to,
          s.material === "none" ? 2e-4 / Math.max(s.tone, 1e-3) : 2e-4,
          decay * lasts2
        );
      const left = (t) => (1 - Math.min(Math.max(t / decay, 0), 1)) ** 3;
      return (left(from) - left(to)) * decay / 3;
    };
    const click = (s.click * even) ** 2 / 3 * (1.57 * s.clickTone * up / 22050) / (1 + (s.clickTone * up / 8e3) ** 2.5);
    const start = noteAt(note);
    for (let i = Math.floor(start / STEP); i * STEP < start + lasts; i++) {
      const t = (i + 0.5) * STEP - start;
      if (t < 0 || i >= powers.length) continue;
      const from = Math.max(t - STEP / 2, 0);
      const to = t + STEP / 2;
      const top = attack + hold;
      const rising = Math.min(to, attack);
      const before = Math.max(rising ** 3 - from ** 3, 0) / (3 * attack ** 2) + Math.max(Math.min(to, top) - Math.max(from, attack), 0);
      let clicked = 0;
      hits.forEach((hit, n) => {
        const at = Math.min(Math.max((t - hit) / clickFor, 0), 1);
        clicked += 0.36 ** n * (s.swell > 0 ? passing(s.swell, at) ** 4 * (0.4 + 0.9 * passing(s.swell, at)) * STEP : fading(from - hit, to - hit, 1e-4, clickFor));
      });
      const left = Math.max(1 - t / (attack + hold + decay), 0);
      const cutoff = s.cutoff * 2 ** (s.sweep * left);
      let toned = 0;
      for (const { times, power: power2, lasts: lasts2, beats } of voices)
        toned += power2 * // A pair starts in step, and drifts in and out of it.
        (beats ? PAIR ** 2 + (1 - PAIR) ** 2 + 2 * PAIR * (1 - PAIR) * Math.cos(2 * Math.PI * beats * t) : 1) * passed(s, cutoff, s.pitch * up * times) * (before + fadingOf(from - top, to - top, lasts2));
      const fromTone = (s.tone * 0.5) ** 2 * toned / STEP;
      const through = passed(s, cutoff, s.clickTone * up);
      const fromClick = click * clicked / STEP * (s.filter === "bandpass" ? through * 0.6 : Math.sqrt(through));
      let power = fromTone + fromClick;
      if (s.drive > 0) {
        const x = Math.sqrt(power * 2);
        power = (Math.tanh(x * driven) * (1 - s.drive * 0.4)) ** 2 * (x * driven > 1 ? 0.8 : 0.5);
      }
      powers[i] += power;
      energy += (fromTone * (typical ? 2 : 4) + fromClick * (s.swell > 0 ? 1.5 : 0.6)) * STEP;
    }
  }
  if (size) {
    const tail = (s.room * 1.5) ** 2 * energy;
    const from = lasts / 4;
    for (let i = 0; i < powers.length; i++) {
      const left = 1 - (i * STEP - from) / size;
      if (left > 0 && left <= 1) powers[i] += tail * left ** 6;
    }
  }
  let loudest = 0;
  let peak = 0;
  for (let i = 0; i < powers.length; i++) {
    let sum = 0;
    for (let j = i; j < i + 5; j++) sum += powers[j] ?? 0;
    loudest = Math.max(loudest, sum / 5);
    peak = Math.max(peak, powers[i]);
  }
  const last = powers.findLastIndex((power) => power > peak / 1e3);
  return {
    loudness: db(loudest * CENTRE * s.volume ** 2),
    heardFor: (last + 1) * STEP
  };
}
function mayBeSharp(s) {
  const inside = (hz2) => hz2 > 1800 && hz2 < 5200;
  if (s.tone > 0 && s.material !== "none") {
    let all = 0;
    let sharp = 0;
    for (const { times, level, lasts } of ringing(s, s.pitch)) {
      const energy = level ** 2 * lasts;
      all += energy;
      if (inside(s.pitch * times)) sharp += energy;
    }
    if (sharp > all * 0.45) return true;
    return s.click > s.tone * 0.4 && inside(s.clickTone);
  }
  const metal = s.metal > 0.4 ? s.ratio * s.pitch : 0;
  return s.tone > 0 && [s.pitch, s.pitch + metal, Math.abs(s.pitch - metal)].some(inside) || s.click > s.tone * 0.4 && inside(s.clickTone);
}

// src/lib/match.ts
var NEAR = 1e-9;
function room(own, control) {
  if (control.follow !== "shift") return { below: 0, above: 0 };
  const at = soundIds.map((id) => toPosition(control, own[id][control.key]));
  return { below: Math.min(...at), above: 1 - Math.max(...at) };
}
function shift(at, move, { below, above }) {
  if (move > above) return at + above + (1 - at - above) * (move - above);
  if (move < -below) return (at - below) * (1 + move + below);
  return at + move;
}
function shiftBetween(from, to, { below, above }) {
  const by = to - from;
  const up = 1 - from - above;
  const down = from - below;
  if (by > above && up > NEAR) return above + (by - above) / up;
  if (by < -below && down > NEAR) return -below - (1 - to / down);
  return by;
}
function moveTo(own, moves, id, key, value) {
  const control = controls.get(key);
  const start = own[id][key];
  if (control.kind === "choice")
    return value === start ? void 0 : value;
  if (control.follow === "scale") {
    const last = moves[key];
    const move = typeof last === "object" ? last : { times: 1, from0: 0 };
    const next = start === 0 ? { ...move, from0: value } : { ...move, times: value / start };
    return next.times === 1 && next.from0 === 0 ? void 0 : next;
  }
  if (value === start) return void 0;
  return shiftBetween(
    toPosition(control, start),
    toPosition(control, value),
    room(own, control)
  );
}
function applyMoves(own, moves) {
  const sounds = { ...own };
  for (const id of soundIds) sounds[id] = { ...own[id] };
  for (const [key, move] of Object.entries(moves)) {
    const control = controls.get(key);
    if (!control || move === void 0 || move === null) continue;
    if (control.kind === "choice") {
      for (const id of soundIds) Object.assign(sounds[id], { [key]: move });
      continue;
    }
    const space = room(own, control);
    for (const id of soundIds) {
      const start = own[id][control.key];
      if (typeof move === "object") {
        const value = start === 0 ? move.from0 : start * move.times;
        sounds[id][control.key] = toValue(control, toPosition(control, value));
      } else if (typeof move === "number") {
        const at = shift(toPosition(control, start), move, space);
        sounds[id][control.key] = toValue(control, at);
      }
    }
  }
  return sounds;
}
var APART = [
  "pitch",
  "clickTone",
  "clickLength",
  "cutoff",
  "volume"
];
var QUICK = [
  "tick",
  "type",
  "step",
  "digit",
  "progress",
  "count"
];
var SLIDES = [
  "open",
  "expand",
  "dialog",
  "like",
  "delete",
  "lift",
  "drop",
  "refresh",
  "send",
  "answer"
];
var slidesOn = ({ bend, bendTime, decay }) => bend !== 0 && bendTime >= decay;
var SPREAD = {
  count: 6,
  expand: 6,
  lift: -4,
  dialog: -3
};
var STRUCK_SPREAD = { send: -3 };
var AIR_SPREAD = {
  open: -1,
  expand: -8,
  unlock: -5,
  send: 7,
  receive: 4,
  answer: -4
};
function within(key, value) {
  const control = controls.get(key);
  return toValue(control, toPosition(control, value));
}
function ease(decay, preset) {
  const { max } = controls.get("decay");
  const from = Math.max(preset, max / 2);
  if (decay <= from || from >= max) return decay;
  return max - (max - from) * Math.exp((from - decay) / (max - from));
}
function inCharacter(preset) {
  const moves = {};
  for (const key of APART)
    moves[key] = moveTo(drafts, {}, "tap", key, preset[key]);
  const apart = applyMoves(drafts, moves);
  const sounds = { ...drafts };
  for (const id of soundIds) {
    const original = drafts[id];
    const sound = { ...preset };
    for (const key of APART) sound[key] = apart[id][key];
    const more = preset.material !== "none" ? STRUCK_SPREAD : preset.swell > 0 ? AIR_SPREAD : {};
    const spread = 2 ** (((SPREAD[id] ?? 0) + (more[id] ?? 0)) / 12);
    if (spread !== 1)
      for (const key of ["pitch", "clickTone", "cutoff"])
        sound[key] = within(key, sound[key] * spread);
    const longer = original.decay / drafts.tap.decay;
    sound.decay = within("decay", ease(preset.decay * longer, preset.decay));
    if (original.notes > 1 || QUICK.includes(id)) {
      sound.notes = original.notes;
      sound.interval = original.interval;
      sound.gap = original.gap;
    }
    if (slidesOn(preset))
      sound.bendTime = within(
        "bendTime",
        preset.bendTime * sound.decay / preset.decay
      );
    if (SLIDES.includes(id) && preset.bend === 0) {
      if (preset.material === "none") {
        sound.bend = original.bend;
        sound.bendTime = original.bendTime;
      } else if (original.notes === 1) {
        sound.notes = 2;
        sound.interval = -original.bend;
        sound.gap = within("gap", Math.max(original.bendTime, 60));
      }
    }
    if (preset.wave === "pulse" && SLIDES.includes(id) && original.notes === 1)
      sound.interval = -Math.sign(original.bend) * Math.abs(preset.interval);
    if (preset.tone === 0) {
      sound.clickLength = within(
        "clickLength",
        Math.min(
          preset.clickLength * Math.sqrt(longer),
          // One breath for each note, not one long one over them all.
          preset.swell > 0 && original.notes > 1 ? original.gap * 3 : Infinity
        )
      );
      const higher = (sound.pitch / preset.pitch) ** (preset.swell > 0 ? 2 : 1);
      sound.clickTone = within("clickTone", preset.clickTone * higher);
      sound.cutoff = within("cutoff", preset.cutoff * higher);
      if (preset.swell > 0) {
        const way = original.notes > 1 ? original.interval : SLIDES.includes(id) ? -original.bend : 0;
        sound.swell = within(
          "swell",
          preset.swell * (way > 0 ? 1.8 : way < 0 ? 0.3 : 1)
        );
      }
    }
    sounds[id] = sound;
  }
  return sounds;
}

// src/lib/set.ts
var flat = {
  pitch: 0,
  length: 0,
  loudness: 0,
  brightness: 0,
  room: 0
};
var signed2 = (value, unit2) => `${value > 0 ? "+" : ""}${value}${unit2}`;
var share = {
  min: -1,
  max: 1,
  step: 0.01,
  unit: {
    format: (value) => signed2(Math.round(value * 100), "%"),
    parse: (text) => parseFloat(text) / 100
  }
};
var mixControls = [
  {
    key: "pitch",
    label: "Pitch",
    about: "Moves them all by the same interval.",
    min: -12,
    max: 12,
    step: 1,
    unit: { format: (value) => signed2(value, " st"), parse: parseFloat }
  },
  {
    key: "length",
    label: "Length",
    about: "Quick ones stay quick, whatever the rest do.",
    ...share
  },
  {
    key: "loudness",
    label: "Loudness",
    about: "Up to what\u2019s comfortable for how often each one plays.",
    ...share
  },
  {
    key: "brightness",
    label: "Brightness",
    about: "Darker and rounder, or clearer with more edge.",
    ...share
  },
  {
    key: "room",
    label: "Room",
    about: "Dry and close, or further away in a space.",
    ...share
  }
];
var slider = (key) => controls.get(key);
var fit = (control, value) => toValue(control, toPosition(control, value));
function transpose(sounds, key, octaves) {
  if (!octaves) return;
  const control = slider(key);
  const space = room(sounds, control);
  const by = octaves / Math.log2(control.max / control.min);
  for (const id of soundIds)
    sounds[id][key] = toValue(
      control,
      shift(toPosition(control, sounds[id][key]), by, space)
    );
}
function brighten(sound, by) {
  const { metal, depth, strike } = sound;
  const struck = sound.material !== "none";
  if (struck)
    sound.strike = fit(
      slider("strike"),
      by > 0 ? strike + (1 - strike) * by * 0.8 : strike * (1 + by * 0.8)
    );
  if (by > 0) {
    if (!struck) sound.metal = fit(slider("metal"), metal + by * 1.2);
    sound.depth = fit(slider("depth"), depth * (1 - by * 0.7));
  } else if (by < 0) {
    sound.metal = fit(slider("metal"), metal * (1 + by * 0.8));
    sound.depth = fit(slider("depth"), depth + (1 - depth) * -by * 0.3);
    if (sound.filter === "none") {
      const { max } = slider("cutoff");
      const click = sound.click > 0 ? sound.clickTone * 0.6 : 0;
      const lowest = Math.min(Math.max(sound.pitch * 2, click), max);
      sound.filter = "lowpass";
      sound.cutoff = fit(slider("cutoff"), max * (lowest / max) ** -by);
    }
  }
}
var TIMES = ["decay", "hold", "clickLength"];
var RHYTHM = ["attack", "gap"];
var onSetBeat = (gap, { length }) => fit(slider("gap"), gap * 3 ** (length / 2));
function stretch(sound, length, space, slides) {
  const next = { ...sound };
  if (length) {
    const times = 3 ** length;
    for (const key of TIMES) next[key] = fit(slider(key), sound[key] * times);
    if (slides) next.bendTime = fit(slider("bendTime"), sound.bendTime * times);
    for (const key of RHYTHM)
      next[key] = fit(slider(key), sound[key] * Math.sqrt(times));
  }
  if (space)
    next.room = fit(
      slider("room"),
      space > 0 ? sound.room + (1 - sound.room) * space * 0.6 : sound.room * (1 + space)
    );
  return next;
}
function highest(fine) {
  if (fine(1)) return 1;
  let low = -1;
  let high = 1;
  for (let i = 0; i < 7; i++) {
    const middle = (low + high) / 2;
    if (fine(middle)) low = middle;
    else high = middle;
  }
  return low;
}
function lengthen(id, before, sound, mix, slides) {
  const { long } = levelOf(id);
  const typical = levelOf(id) !== limits.constant;
  const heardFor = (sound2) => outline(sound2, typical).heardFor;
  const most = Math.max(before ? heardFor(before) : 0, long * 0.88 - 0.03);
  const at = (share2) => {
    const less = Math.min(share2, 0);
    const more = Math.max(share2, 0);
    const next = stretch(
      sound,
      mix.length > 0 ? mix.length * more + less : mix.length + less,
      mix.room > 0 && !less ? mix.room * more : Math.max(Math.min(mix.room, 0) + less, -1),
      slides
    );
    return before ? { ...next, gap: onSetBeat(sound.gap, mix) } : next;
  };
  return at(highest((share2) => heardFor(at(share2)) <= most));
}
var QUIETER = 16;
function settle(id, before, sound, loudness) {
  const { loud } = levelOf(id);
  const now = outline(sound).loudness;
  const was = before ? outline(before).loudness : now;
  const often = levelOf(id) !== limits.rare;
  const sharp = often && mayBeSharp(sound);
  const comfortable = loud - 1.5 - (sharp ? SHARP_UNDER : 0);
  const kept = !before || !sharp || mayBeSharp(before);
  const most = kept ? Math.max(was, comfortable) : comfortable;
  const least = Math.min(was, QUIET + 5);
  const from = Math.min(Math.max(now, least), most);
  const to = loudness > 0 ? from + (most - from) * loudness : from - Math.min(Math.max(from - least, 0), QUIETER) * -loudness;
  if (to === now) return sound;
  const { volume } = sound;
  const next = fit(slider("volume"), volume * 10 ** ((to - now) / 20));
  return { ...sound, volume: Math.max(next, 0.01) };
}
function draftFrom(character) {
  const sounds = inCharacter(character);
  const slides = slidesOn(sounds.tap);
  for (const id of soundIds)
    sounds[id] = lengthen(id, null, sounds[id], flat, slides);
  return sounds;
}
var setFrom = (character) => tune(draftFrom(character));
function applyMix(base, mix) {
  if (Object.values(mix).every((at) => at === 0)) return base;
  const sounds = { ...base };
  for (const id of soundIds) sounds[id] = { ...base[id] };
  transpose(sounds, "pitch", mix.pitch / 12);
  const colour = mix.pitch / 12 + mix.brightness * 1.2;
  transpose(sounds, "clickTone", colour);
  transpose(sounds, "cutoff", colour);
  for (const id of soundIds) {
    brighten(sounds[id], mix.brightness);
    const sound = lengthen(id, base[id], sounds[id], mix, slidesOn(base.tap));
    sounds[id] = settle(id, base[id], sound, mix.loudness);
  }
  return sounds;
}
function editBetween(key, from, to) {
  if (from === to) return void 0;
  const control = controls.get(key);
  if (control.kind === "choice" || control.follow === "alone" || typeof from !== "number" || typeof to !== "number")
    return to;
  if (control.follow === "scale")
    return from === 0 ? { plus: to } : { times: to / from };
  const start = toPosition(control, from);
  const end = toPosition(control, to);
  if (start === end) return void 0;
  if (control.follow === "shift") return end - start;
  return end > start ? (end - start) / (1 - start) : end / start - 1;
}
function familyValue(key, value, edit) {
  const control = slider(key);
  if (typeof edit === "object")
    return fit(
      control,
      "times" in edit ? value / (edit.times || 1) : value - edit.plus
    );
  const by = edit;
  const at = toPosition(control, value);
  if (control.follow === "shift") return toValue(control, at - by);
  if (by > 0) return toValue(control, by < 1 ? (at - by) / (1 - by) : 0);
  return toValue(control, by > -1 ? at / (1 + by) : 1);
}
function applyEdit(key, from, edit) {
  const control = controls.get(key);
  if (control.kind === "choice") return edit;
  const start = from;
  if (typeof edit === "object")
    return fit(
      control,
      "times" in edit ? start * edit.times : start + edit.plus
    );
  const by = edit;
  if (control.follow === "alone") return by;
  const at = toPosition(control, start);
  if (control.follow === "shift") return toValue(control, at + by);
  return toValue(control, by > 0 ? at + (1 - at) * by : at * (1 + by));
}
function applyEditsTo(from, edits) {
  const sound = { ...from };
  for (const [key, edit] of Object.entries(edits ?? {}))
    if (controls.has(key) && edit !== null)
      Object.assign(sound, { [key]: applyEdit(key, from[key], edit) });
  return sound;
}
function applyEdits(set, edits) {
  const sounds = { ...set };
  for (const id of soundIds)
    if (edits[id]) sounds[id] = applyEditsTo(set[id], edits[id]);
  return sounds;
}
function withValues(set, edits, values) {
  const next = { ...edits };
  for (const key of Object.keys(values)) {
    if (!controls.has(key)) continue;
    const edit = editBetween(key, set[key], values[key]);
    if (edit === void 0) delete next[key];
    else next[key] = edit;
  }
  return Object.keys(next).length ? next : void 0;
}

// src/lib/struck/sets.ts
var sets = [
  {
    name: "Keys",
    material: "key",
    other: { keycap: ["type", "drop"] },
    like: "Switch",
    drawn: []
  }
];
var madeOf = ({ material, other }, id) => Object.keys(other).find(
  (one) => other[one].includes(id)
) ?? material;
var nameOf = (material, id) => `${material} ${id}`;
var MOVING = ["open", "expand", "swipe", "send", "refresh"];
var heardAt = (id) => ({
  [limits.constant.loud]: -32,
  [limits.frequent.loud]: -27,
  [limits.rare.loud]: -24
})[levelOf(id).loud] + (MOVING.includes(id) ? 3.5 : 0);
function named(sound, material, id) {
  const more = 10 ** ((heardAt(id) - outline(sound).loudness) / 20);
  const volume = Math.min(Math.round(sound.volume * more * 100) / 100, 1);
  return { ...sound, volume, real: nameOf(material, id) };
}
var made = /* @__PURE__ */ new Map();
function setNamed(name) {
  if (!name) return void 0;
  const before = made.get(name);
  if (before) return before;
  const real = sets.find((set) => set.name === name);
  const preset = presets.find((preset2) => preset2.name === (real?.like ?? name));
  if (!preset) return void 0;
  const sounds = setFrom(preset.sound);
  if (real) {
    for (const id of soundIds)
      if (!real.drawn.includes(id))
        sounds[id] = named(sounds[id], madeOf(real, id), id);
  }
  made.set(name, sounds);
  return sounds;
}
var setNames = [...presets, ...sets].map(
  ({ name }) => name
);
function comesAs(sound) {
  if (!isReal(sound)) return void 0;
  for (const set of sets)
    for (const id of soundIds) {
      const material = madeOf(set, id);
      if (sound.real === nameOf(material, id))
        return { id, material, from: setNamed(set.name)[id] };
    }
  return void 0;
}

export {
  limits,
  levelOf,
  groups,
  controls,
  snap,
  toPosition,
  toValue,
  moveTo,
  applyMoves,
  QUICK,
  inCharacter,
  flat,
  mixControls,
  draftFrom,
  applyMix,
  editBetween,
  familyValue,
  applyEditsTo,
  applyEdits,
  withValues,
  setNamed,
  setNames,
  comesAs
};
