// src/lib/engine.ts
var defaults = {
  volume: 0.6,
  wave: "sine",
  material: "none",
  strike: 0.7,
  tone: 1,
  pitch: 440,
  bend: 0,
  bendTime: 30,
  depth: 0,
  width: 0,
  metal: 0,
  ratio: 2,
  click: 0,
  clickTone: 3e3,
  clickLength: 10,
  clicks: 1,
  swell: 0,
  attack: 1,
  hold: 0,
  decay: 120,
  filter: "none",
  cutoff: 2e3,
  resonance: 0,
  sweep: 0,
  notes: 1,
  interval: 5,
  gap: 90,
  drive: 0,
  echo: 0,
  echoTime: 140,
  echoRepeats: 0.35,
  room: 0,
  roomSize: 0.8,
  pan: 0,
  vary: 0
};
var SILENT = 1e-4;
var semitones = (n) => 2 ** (n / 12);
var MATERIALS = {
  wood: [
    [1, 1],
    [2.572, 0.6],
    [4.644, 0.4],
    [6.984, 0.25],
    [9.723, 0.12]
  ],
  glass: [
    [1, 1],
    [2.32, 0.6],
    [4.25, 0.35],
    [6.63, 0.2],
    [9.38, 0.1]
  ],
  metal: [
    [1, 1, 1.0031],
    [2.03, 0.25],
    [3, 0.6, 3.0076],
    [4.74, 0.4],
    [5.09, 0.35],
    [6.05, 0.3, 6.0718]
  ],
  // Solid all through: many pitches close together and none in charge, so it
  // clacks where a bell sings.
  steel: [
    [1, 0.7, 1.0265],
    [1.4225, 0.8, 1.4479],
    [1.4662, 0.5, 1.4995],
    [1.7892, 1, 1.8769],
    [1.9646, 0.7, 1.9787],
    [2.1453, 0.9, 2.1562],
    [2.2534, 0.5, 2.3332],
    [2.4926, 0.8, 2.5662],
    [2.7141, 0.6, 2.771]
  ],
  plastic: [
    [1, 1],
    [1.47, 0.8],
    [2.09, 0.7],
    [2.56, 0.6]
  ]
};
function ringing({ material, strike }, pitch) {
  if (material === "none") return [];
  const reach = 400 * 2 ** (strike * 5.5);
  const partials = MATERIALS[material].map(([times, level, beside]) => ({
    times,
    beside,
    level: level / (1 + (pitch * times / reach) ** 2),
    // Each fades in the same number of its own cycles, so high ones go first.
    lasts: 1 / times
  }));
  const all = Math.hypot(...partials.map(({ level }) => level));
  return partials.map((partial) => ({ ...partial, level: partial.level / all })).filter(({ level, times }) => level > 0.01 && pitch * times < 18e3);
}
var PAIR = 0.65;
function contacts(clicks) {
  return Array.from(
    { length: clicks },
    (_, i) => 0.01 * (1 - 0.7 ** i) / 0.3
  );
}
function passing(swell, at) {
  const peak = Math.max(swell * 0.9, 0.02);
  return Math.sin(
    Math.PI / 2 * (at < peak ? at / peak : (1 - at) / (1 - peak))
  );
}
var real;
var learn = (how) => {
  real = how;
};
var isReal = ({ real: real2 }) => !!real2 && real2 !== "none";
function unnamed(sound2) {
  if (sound2.real !== "none") return sound2;
  const rest = { ...sound2 };
  delete rest.real;
  return rest;
}
function length(settings) {
  const s = { ...defaults, ...settings };
  const voice = s.tone > 0 ? s.attack + s.hold + s.decay : 0;
  const click = s.click > 0 ? s.clickLength + contacts(s.clicks)[s.clicks - 1] * 1e3 : 0;
  const body = isReal(s) && real?.lasts(s) || ((s.notes - 1) * s.gap + Math.max(voice, click, 1)) / 1e3;
  const echoes = s.echo > 0 ? 1 + Math.log(1e-3) / Math.log(Math.max(s.echoRepeats, 0.01)) : 0;
  const echo = echoes * s.echoTime / 1e3;
  return Math.min(body + echo + (s.room > 0 ? s.roomSize : 0), 10);
}
function curve(shape) {
  const points = new Float32Array(2049);
  for (let i = 0; i < points.length; i++) points[i] = shape(i / 1024 - 1);
  return points;
}
var limit = curve((x) => {
  const level = Math.abs(x);
  if (level < 0.6) return x;
  return Math.sign(x) * (0.6 + 0.35 * Math.tanh((level - 0.6) / 0.35));
});
var noises = /* @__PURE__ */ new WeakMap();
function noise(ctx) {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}
var pulses = /* @__PURE__ */ new WeakMap();
function pulse(ctx) {
  let wave = pulses.get(ctx);
  if (!wave) {
    const real2 = Float32Array.from(
      { length: 200 },
      (_, i) => i ? Math.sin(i * Math.PI / 4) / i : 0
    );
    wave = ctx.createPeriodicWave(real2, new Float32Array(200));
    pulses.set(ctx, wave);
  }
  return wave;
}
var rooms = /* @__PURE__ */ new WeakMap();
function room(ctx, size) {
  const made = rooms.get(ctx);
  if (made?.size === size) return made.buffer;
  const frames = Math.ceil(ctx.sampleRate * size);
  const buffer = ctx.createBuffer(2, frames, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < frames; i++) {
      const left = 1 - i / frames;
      smooth += (Math.random() * 2 - 1 - smooth) * (0.15 + 0.6 * left);
      data[i] = smooth * left ** 3;
    }
  }
  rooms.set(ctx, { size, buffer });
  return buffer;
}
function schedule(ctx, settings, at = 0, { transpose = 0, gain = 1 } = {}) {
  const s = { ...defaults, ...settings };
  const top = ctx.sampleRate / 2 - 100;
  const hz = (value) => Math.min(Math.max(value, 10), top);
  const sec = (ms) => ms / 1e3;
  const bus = ctx.createStereoPanner();
  bus.pan.value = s.pan;
  const out = ctx.createGain();
  out.gain.value = s.volume * gain;
  const limiter = ctx.createWaveShaper();
  limiter.curve = limit;
  bus.connect(out).connect(limiter).connect(ctx.destination);
  if (s.echo > 0) {
    const send = ctx.createGain();
    send.gain.value = s.echo;
    const delay = ctx.createDelay(2);
    delay.delayTime.value = sec(s.echoTime);
    const repeats = ctx.createGain();
    repeats.gain.value = Math.min(s.echoRepeats, 0.85);
    bus.connect(send).connect(delay).connect(out);
    delay.connect(repeats).connect(delay);
  }
  if (s.room > 0) {
    const send = ctx.createGain();
    send.gain.value = s.room * 1.5;
    const reverb = ctx.createConvolver();
    reverb.buffer = room(ctx, s.roomSize);
    bus.connect(send).connect(reverb).connect(out);
  }
  const drift = (Math.random() * 2 - 1) * s.vary / 100;
  const driven = curve(
    (x) => Math.tanh(x * (1 + s.drive * 24)) * (1 - s.drive * 0.4)
  );
  const through = (start2, end) => {
    const mix = ctx.createGain();
    let last = mix;
    if (s.drive > 0) {
      const drive = ctx.createWaveShaper();
      drive.curve = driven;
      last = last.connect(drive);
    }
    if (s.filter !== "none") {
      const filter = ctx.createBiquadFilter();
      filter.type = s.filter;
      filter.Q.value = s.filter === "bandpass" ? 0.7 + s.resonance / 2 : s.resonance;
      filter.frequency.setValueAtTime(hz(s.cutoff * 2 ** s.sweep), start2);
      filter.frequency.exponentialRampToValueAtTime(hz(s.cutoff), end);
      last = last.connect(filter);
    }
    last.connect(bus);
    return mix;
  };
  const struck = isReal(s) ? real?.play(ctx, s, transpose) : void 0;
  if (struck) {
    const source = ctx.createBufferSource();
    source.buffer = struck;
    source.playbackRate.value = semitones(drift);
    source.connect(through(at, at + struck.duration));
    source.start(at);
    return out;
  }
  for (let i = 0; i < s.notes; i++) {
    const start2 = at + sec(i * s.gap);
    const shift = semitones(transpose + drift + i * s.interval);
    const pitch = s.pitch * shift;
    const peak = start2 + sec(Math.max(s.attack, 0.5));
    const fall = peak + sec(s.hold);
    const end = fall + sec(Math.max(s.decay, 2));
    const mix = through(start2, end);
    if (s.tone > 0) {
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0, start2);
      envelope.gain.linearRampToValueAtTime(s.tone * 0.5, peak);
      envelope.gain.setValueAtTime(s.tone * 0.5, fall);
      if (s.wave === "pulse" && s.material === "none") {
        const steps = Math.min(15, Math.ceil((end - fall) * 240));
        for (let step = 1; step <= steps; step++)
          envelope.gain.setValueAtTime(
            s.tone * 0.5 * (1 - step / steps),
            fall + (end - fall) * step / steps
          );
      } else envelope.gain.exponentialRampToValueAtTime(SILENT, end);
      envelope.connect(mix);
      const voice = (type, times) => {
        const osc = ctx.createOscillator();
        if (type === "pulse") osc.setPeriodicWave(pulse(ctx));
        else osc.type = type;
        osc.frequency.setValueAtTime(
          hz(pitch * times * semitones(s.bend)),
          start2
        );
        osc.frequency.exponentialRampToValueAtTime(
          hz(pitch * times),
          start2 + sec(Math.max(s.bendTime, 1))
        );
        osc.start(start2);
        osc.stop(end + 0.01);
        return osc;
      };
      for (const { times, beside, level, lasts } of ringing(s, pitch)) {
        const ring = ctx.createGain();
        const loud = s.tone * 0.5 * level;
        ring.gain.setValueAtTime(0, start2);
        ring.gain.linearRampToValueAtTime(loud, peak);
        ring.gain.setValueAtTime(loud, fall);
        ring.gain.exponentialRampToValueAtTime(
          loud * SILENT * 2,
          fall + (end - fall) * lasts
        );
        ring.gain.setValueAtTime(0, fall + (end - fall) * lasts);
        ring.connect(mix);
        if (beside)
          [times, beside].forEach((at2, second) => {
            const share = ctx.createGain();
            share.gain.value = second ? 1 - PAIR : PAIR;
            voice("sine", at2).connect(share).connect(ring);
          });
        else voice("sine", times).connect(ring);
      }
      const tones = s.material === "none" ? [voice(s.wave, 1)] : [];
      if (s.width > 0 && tones.length)
        tones.push(voice(s.wave, semitones(s.width / 100)));
      for (const osc of tones) {
        const level = ctx.createGain();
        level.gain.value = 1 / tones.length;
        osc.connect(level).connect(envelope);
      }
      if (s.depth > 0) {
        const level = ctx.createGain();
        level.gain.value = s.depth;
        voice("sine", 0.5).connect(level).connect(envelope);
      }
      if (s.metal > 0 && tones.length) {
        const amount = ctx.createGain();
        amount.gain.setValueAtTime(s.metal * pitch, start2);
        amount.gain.exponentialRampToValueAtTime(1, end);
        voice("sine", s.ratio).connect(amount);
        for (const osc of tones) amount.connect(osc.frequency);
      }
    }
    if (s.click > 0)
      contacts(s.clicks).forEach((later, n) => {
        const from = start2 + later;
        const stop = from + sec(Math.max(s.clickLength, 1));
        const tone = s.clickTone * shift * (n % 2 ? 0.8 : 1);
        const source = ctx.createBufferSource();
        source.buffer = noise(ctx);
        const colour = ctx.createBiquadFilter();
        colour.type = "bandpass";
        colour.frequency.value = hz(tone);
        colour.Q.value = s.swell > 0 ? 3 : 1;
        const level = ctx.createGain();
        const even = Math.min(Math.sqrt(8e3 / s.clickTone), 5);
        const loud = s.click * even * 0.6 ** n * (s.swell > 0 ? Math.sqrt(3) : 1);
        if (s.swell > 0) {
          const speeds = Array.from(
            { length: 65 },
            (_, i2) => passing(s.swell, i2 / 64)
          );
          level.gain.setValueCurveAtTime(
            speeds.map((speed) => loud * speed ** 2),
            from,
            stop - from
          );
          colour.frequency.setValueCurveAtTime(
            speeds.map((speed) => hz(tone * (0.3 + 0.7 * speed))),
            from,
            stop - from
          );
        } else {
          level.gain.setValueAtTime(loud, from);
          level.gain.exponentialRampToValueAtTime(SILENT, stop);
        }
        source.connect(colour).connect(level).connect(mix);
        source.start(from, Math.random() * 0.5);
        source.stop(stop);
      });
  }
  return out;
}
var context;
function contextNow() {
  if (!context) {
    context = new AudioContext({ latencyHint: "interactive" });
    lookAfter(context);
  }
  return context;
}
function wake() {
  if (navigator.userActivation?.isActive === false) return;
  const ctx = contextNow();
  if (ctx.state !== "running") start(ctx);
}
var starting;
function start(ctx) {
  const now = ctx.resume();
  starting = now;
  const done = () => {
    if (starting === now) starting = void 0;
  };
  now.then(done, done);
  return now;
}
var STUCK = 250;
function lookAfter(ctx) {
  let at = -1;
  let since = 0;
  let pressed = 0;
  const look = ({ timeStamp }) => {
    at = ctx.currentTime;
    since = performance.now();
    pressed = timeStamp;
  };
  const isStuck = (event) => {
    if (ctx.state === "running" && ctx.currentTime === at)
      return Math.min(performance.now() - since, event.timeStamp - pressed) > STUCK;
    look(event);
    return false;
  };
  const onPress = (event) => {
    if (!event.isTrusted) return;
    if (isStuck(event)) {
      look(event);
      void ctx.suspend().catch(() => {
      });
      start(ctx);
    } else if (ctx.state !== "running") start(ctx);
  };
  const early = { capture: true, passive: true };
  for (const type of ["pointerdown", "pageshow", "focus", "visibilitychange"])
    window.addEventListener(type, isStuck, early);
  for (const type of ["pointerup", "click", "keydown"])
    window.addEventListener(type, onPress, early);
}
var isAwake = () => context?.state === "running";
function rouse() {
  if (!navigator.userActivation?.hasBeenActive) return void 0;
  return contextNow().resume();
}
var LATE = 1e3;
var MOMENT = 0.02;
var FULL = 3;
var moment = -1;
var together = 0;
function roomFor(now) {
  if (now - moment > MOMENT) {
    moment = now;
    together = 0;
  }
  return Math.min(1, 4 ** (FULL - ++together));
}
function play(settings, options) {
  if (navigator.userActivation?.hasBeenActive === false) return () => {
  };
  const ctx = contextNow();
  const waiting = ctx.state !== "running" ? start(ctx) : starting;
  const out = schedule(ctx, settings, ctx.currentTime + 5e-3, {
    ...options,
    gain: (options?.gain ?? 1) * roomFor(performance.now() / 1e3)
  });
  const end = (after) => setTimeout(() => out.disconnect(), after);
  const lasts = length(settings) * 1e3 + 500;
  let done = end(waiting ? LATE : lasts);
  let isOver = false;
  waiting?.then(
    () => {
      clearTimeout(done);
      if (!isOver) done = end(lasts);
    },
    () => {
    }
  );
  return () => {
    isOver = true;
    clearTimeout(done);
    out.gain.setTargetAtTime(0, ctx.currentTime, 8e-3);
    setTimeout(() => out.disconnect(), 80);
  };
}

// src/lib/ranges.ts
var ranges = {
  pitch: { min: 60, max: 4e3, step: 1 },
  clickLength: { min: 1, max: 400, step: 1 },
  hold: { min: 0, max: 400, step: 5 },
  decay: { min: 5, max: 2e3, step: 1 },
  gap: { min: 15, max: 400, step: 5 },
  echoTime: { min: 20, max: 600, step: 5 }
};
function fitTo(key, value) {
  const { min, max, step } = ranges[key];
  return Math.min(Math.max(Math.round(value / step) * step, min), max);
}

// src/lib/tune.ts
var SCALE = [0, 2, 4, 7, 9];
var BEAT = 40;
var LENGTHS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96];
var ASIDE = { add: 2, rate: 5, undo: 2 };
var inScale = (semitone) => SCALE.includes((semitone % 12 + 12) % 12);
var fits = (from, notes, interval) => Array.from({ length: notes }, (_, i) => from + i * interval).every(inScale);
var noteAt = (i) => 12 * Math.floor(i / SCALE.length) + SCALE[(i % SCALE.length + SCALE.length) % SCALE.length];
function notesUp(sound2, tap, notes) {
  const from = Math.round(above(sound2.pitch, tap));
  let i = -20;
  while (noteAt(i) < from) i++;
  return noteAt(i + notes) - from;
}
function lower({ pitch, notes, interval }, tap) {
  const from = Math.round(above(pitch, tap));
  return [-5, -7, -4, -3].find((by) => fits(from + by, notes, interval)) ?? -12;
}
var above = (pitch, tap) => 12 * Math.log2(pitch / tap);
var pitchAt = (tap, semitones2) => fitTo("pitch", tap * 2 ** (semitones2 / 12));
function nearestPitch({ pitch, notes, interval }, tap) {
  const at = above(pitch, tap);
  const { min, max } = ranges.pitch;
  let best;
  for (let i = Math.floor(at) - 6; i <= at + 7; i++) {
    const hz = tap * 2 ** (i / 12);
    if (hz < min || hz > max || !fits(i, notes, interval)) continue;
    if (best === void 0 || Math.abs(i - at) < Math.abs(best - at)) best = i;
  }
  return best === void 0 ? pitch : pitchAt(tap, best);
}
function nearestInterval({ pitch, notes, interval }, tap) {
  if (notes < 2 || interval === 0) return interval;
  const from = Math.round(above(pitch, tap));
  const way = Math.sign(interval);
  let best = 12 * way;
  for (let size = 1; size < 12; size++)
    if (fits(from, notes, size * way) && Math.abs(size * way - interval) < Math.abs(best - interval))
      best = size * way;
  return best;
}
function nearestTune(sound2, tap) {
  if (sound2.notes < 2 || sound2.interval === 0)
    return { pitch: nearestPitch(sound2, tap) };
  const at = above(sound2.pitch, tap);
  let best = { pitch: sound2.pitch, interval: sound2.interval };
  let least = Infinity;
  const way = Math.sign(sound2.interval);
  for (let size = 1; size <= 12; size++) {
    const interval = size * way;
    const pitch = nearestPitch({ ...sound2, interval }, tap);
    if (!fits(Math.round(above(pitch, tap)), sound2.notes, interval)) continue;
    const off = Math.abs(above(pitch, tap) - at) + Math.abs(interval - sound2.interval);
    if (off < least) {
      least = off;
      best = { pitch, interval };
    }
  }
  return best;
}
var onBeat = (gap, beat = BEAT) => fitTo("gap", Math.max(Math.round(gap / beat), 1) * beat);
function inBeats(key, length2, beat = BEAT) {
  if (length2 <= 0) return length2;
  const off = (at) => Math.abs(Math.log(at * beat / 2 / length2));
  const nearest = LENGTHS.reduce((a, b) => off(b) < off(a) ? b : a);
  return fitTo(key, nearest * beat / 2);
}
function tune(sounds) {
  const tap = sounds.tap.pitch;
  const tuned = { ...sounds };
  for (const id of Object.keys(sounds)) {
    const sound2 = sounds[id];
    const pitch = sound2.pitch * 2 ** ((ASIDE[id] ?? 0) / 12);
    tuned[id] = {
      ...sound2,
      ...nearestTune({ ...sound2, pitch }, tap),
      gap: onBeat(sound2.gap),
      decay: inBeats("decay", sound2.decay),
      hold: inBeats("hold", sound2.hold),
      // Without a tone the noise is the whole sound, not the start of one.
      ...sound2.tone === 0 && {
        clickLength: inBeats("clickLength", sound2.clickLength)
      },
      ...sound2.echo > 0 && {
        echoTime: fitTo("echoTime", Math.round(sound2.echoTime / BEAT) * BEAT)
      }
    };
  }
  return tuned;
}

// src/lib/sounds.ts
var sound = (settings) => ({
  ...defaults,
  ...settings
});
var drafts = {
  tap: sound({
    pitch: 430,
    bend: 9,
    bendTime: 22,
    depth: 0.35,
    decay: 75,
    click: 0.35,
    clickTone: 3200,
    clickLength: 8
  }),
  toggle: sound({
    cutoff: 2700,
    wave: "triangle",
    pitch: 620,
    bend: -4,
    bendTime: 18,
    decay: 80,
    click: 0.4,
    clickTone: 2200,
    clickLength: 12
  }),
  select: sound({
    cutoff: 3800,
    pitch: 820,
    decay: 55,
    metal: 0.6,
    ratio: 2,
    click: 0.2,
    clickTone: 4200,
    clickLength: 6,
    volume: 0.5
  }),
  tick: sound({
    cutoff: 5200,
    pitch: 1300,
    decay: 22,
    click: 0.3,
    clickTone: 5200,
    clickLength: 4,
    volume: 0.4
  }),
  type: sound({
    cutoff: 1300,
    tone: 0.35,
    pitch: 210,
    bend: 5,
    bendTime: 12,
    decay: 38,
    click: 0.8,
    clickTone: 2100,
    clickLength: 18,
    vary: 90,
    volume: 0.5
  }),
  check: sound({
    cutoff: 3e3,
    pitch: 660,
    notes: 2,
    interval: 7,
    gap: 65,
    decay: 130,
    click: 0.15,
    clickTone: 3600,
    clickLength: 6,
    volume: 0.5
  }),
  open: sound({
    clickTone: 1900,
    clickLength: 14,
    wave: "triangle",
    pitch: 360,
    bend: -7,
    bendTime: 90,
    attack: 8,
    decay: 170,
    filter: "lowpass",
    cutoff: 2400,
    sweep: -2,
    resonance: 4
  }),
  notify: sound({
    clickTone: 5600,
    clickLength: 9,
    cutoff: 3600,
    pitch: 780,
    metal: 1.1,
    ratio: 3.5,
    notes: 2,
    interval: 5,
    gap: 120,
    decay: 520,
    room: 0.25,
    roomSize: 1.1,
    volume: 0.45
  }),
  success: sound({
    clickTone: 2700,
    clickLength: 7,
    cutoff: 1800,
    pitch: 392,
    width: 8,
    notes: 3,
    interval: 7,
    gap: 85,
    decay: 380,
    depth: 0.2,
    room: 0.2,
    roomSize: 0.9,
    volume: 0.5
  }),
  error: sound({
    clickTone: 1100,
    clickLength: 16,
    wave: "sawtooth",
    pitch: 185,
    notes: 2,
    interval: -2,
    gap: 120,
    decay: 170,
    filter: "lowpass",
    cutoff: 900,
    sweep: 1,
    drive: 0.1,
    volume: 0.35
  }),
  step: sound({
    wave: "triangle",
    pitch: 980,
    metal: 0.3,
    ratio: 3,
    decay: 34,
    click: 0.35,
    clickTone: 2900,
    clickLength: 5,
    cutoff: 4400,
    volume: 0.45
  }),
  like: sound({
    pitch: 523,
    bend: -12,
    bendTime: 45,
    attack: 3,
    decay: 110,
    depth: 0.2,
    click: 0.1,
    clickTone: 6200,
    clickLength: 5,
    cutoff: 3300,
    volume: 0.55
  }),
  rate: sound({
    pitch: 740,
    metal: 1.4,
    ratio: 3,
    decay: 180,
    click: 0.12,
    clickTone: 6800,
    clickLength: 4,
    cutoff: 4800,
    volume: 0.4
  }),
  delete: sound({
    wave: "triangle",
    pitch: 240,
    bend: 12,
    bendTime: 120,
    decay: 160,
    click: 0.5,
    clickTone: 900,
    clickLength: 60,
    filter: "lowpass",
    cutoff: 1700,
    volume: 0.55
  }),
  shutter: sound({
    tone: 0.1,
    pitch: 172,
    notes: 2,
    interval: 0,
    gap: 70,
    decay: 20,
    click: 1,
    clickTone: 3300,
    clickLength: 22,
    filter: "highpass",
    cutoff: 950,
    volume: 0.5
  }),
  digit: sound({
    pitch: 700,
    depth: 0.1,
    decay: 48,
    click: 0.25,
    clickTone: 1700,
    clickLength: 9,
    cutoff: 2900,
    volume: 0.45
  }),
  unlock: sound({
    wave: "triangle",
    pitch: 494,
    notes: 2,
    interval: 12,
    gap: 70,
    decay: 210,
    metal: 0.4,
    click: 0.5,
    clickTone: 1850,
    clickLength: 10,
    cutoff: 3500,
    room: 0.12,
    volume: 0.45
  }),
  copy: sound({
    pitch: 1080,
    notes: 2,
    interval: 0,
    gap: 45,
    decay: 24,
    click: 0.6,
    clickTone: 4600,
    clickLength: 5,
    cutoff: 5e3,
    volume: 0.4
  }),
  undo: sound({
    wave: "triangle",
    pitch: 568,
    bend: 7,
    bendTime: 60,
    notes: 2,
    interval: -5,
    gap: 55,
    decay: 85,
    click: 0.15,
    clickTone: 2300,
    clickLength: 8,
    cutoff: 2550,
    volume: 0.45
  }),
  lift: sound({
    pitch: 300,
    bend: -6,
    bendTime: 40,
    decay: 60,
    click: 0.15,
    clickTone: 2500,
    clickLength: 5,
    cutoff: 2200,
    volume: 0.45
  }),
  drop: sound({
    pitch: 130,
    bend: 8,
    bendTime: 25,
    depth: 0.6,
    decay: 90,
    click: 0.5,
    clickTone: 700,
    clickLength: 14,
    cutoff: 1100,
    volume: 0.7
  }),
  swipe: sound({
    tone: 0.15,
    pitch: 332,
    decay: 50,
    click: 0.7,
    clickTone: 2e3,
    clickLength: 70,
    filter: "bandpass",
    cutoff: 1900,
    sweep: 1.5,
    volume: 0.5
  }),
  add: sound({
    pitch: 640,
    bend: -5,
    bendTime: 25,
    metal: 0.9,
    decay: 130,
    click: 0.25,
    clickTone: 2650,
    clickLength: 9,
    cutoff: 3100,
    volume: 0.5
  }),
  expand: sound({
    wave: "triangle",
    pitch: 412,
    bend: -3,
    bendTime: 60,
    attack: 5,
    decay: 80,
    clickTone: 2050,
    clickLength: 11,
    filter: "lowpass",
    cutoff: 1600,
    volume: 0.45
  }),
  dialog: sound({
    pitch: 220,
    bend: -5,
    bendTime: 110,
    attack: 12,
    decay: 260,
    depth: 0.4,
    clickTone: 1300,
    clickLength: 20,
    cutoff: 1450,
    room: 0.2,
    roomSize: 0.6,
    volume: 0.55
  }),
  failure: sound({
    wave: "sawtooth",
    pitch: 147,
    notes: 3,
    interval: -3,
    gap: 140,
    decay: 260,
    depth: 0.3,
    clickTone: 800,
    clickLength: 24,
    filter: "lowpass",
    cutoff: 700,
    sweep: 0.8,
    drive: 0.15,
    volume: 0.4
  }),
  warning: sound({
    wave: "triangle",
    pitch: 587,
    notes: 2,
    interval: 0,
    gap: 160,
    hold: 40,
    decay: 120,
    width: 14,
    metal: 0.8,
    ratio: 1.5,
    clickTone: 1500,
    clickLength: 15,
    filter: "lowpass",
    cutoff: 2600,
    volume: 0.45
  }),
  info: sound({
    pitch: 880,
    attack: 4,
    decay: 340,
    metal: 0.5,
    clickTone: 5900,
    clickLength: 7,
    cutoff: 4100,
    room: 0.15,
    volume: 0.4
  }),
  accept: sound({
    pitch: 480,
    notes: 2,
    interval: 5,
    gap: 70,
    decay: 150,
    depth: 0.15,
    click: 0.1,
    clickTone: 3500,
    clickLength: 7,
    cutoff: 2850,
    volume: 0.45
  }),
  achievement: sound({
    pitch: 330,
    notes: 5,
    interval: 5,
    gap: 75,
    decay: 420,
    metal: 0.6,
    ratio: 3,
    clickTone: 6500,
    clickLength: 6,
    cutoff: 3900,
    room: 0.3,
    roomSize: 1.4,
    volume: 0.42
  }),
  progress: sound({
    pitch: 460,
    decay: 40,
    click: 0.1,
    clickTone: 3900,
    clickLength: 4,
    cutoff: 2750,
    volume: 0.35
  }),
  complete: sound({
    pitch: 554,
    notes: 2,
    interval: 4,
    gap: 100,
    decay: 460,
    width: 6,
    clickTone: 3050,
    clickLength: 8,
    cutoff: 3200,
    room: 0.2,
    volume: 0.45
  }),
  count: sound({
    pitch: 800,
    hold: 60,
    decay: 60,
    clickTone: 4e3,
    clickLength: 6,
    cutoff: 3700,
    volume: 0.4
  }),
  alarm: sound({
    wave: "square",
    pitch: 1047,
    notes: 4,
    interval: 0,
    gap: 110,
    hold: 30,
    decay: 50,
    clickTone: 5400,
    clickLength: 8,
    filter: "lowpass",
    cutoff: 3250,
    volume: 0.28
  }),
  refresh: sound({
    tone: 0.2,
    pitch: 270,
    bend: -9,
    bendTime: 160,
    decay: 160,
    click: 0.6,
    clickTone: 1550,
    clickLength: 180,
    filter: "bandpass",
    cutoff: 2350,
    sweep: -2,
    volume: 0.5
  }),
  record: sound({
    pitch: 622,
    notes: 2,
    interval: 5,
    gap: 110,
    hold: 50,
    decay: 90,
    clickTone: 2750,
    clickLength: 10,
    cutoff: 2650,
    volume: 0.4
  }),
  stop: sound({
    pitch: 831,
    notes: 2,
    interval: -5,
    gap: 110,
    hold: 50,
    decay: 95,
    clickTone: 2450,
    clickLength: 12,
    cutoff: 2450,
    volume: 0.4
  }),
  send: sound({
    pitch: 475,
    bend: -14,
    bendTime: 90,
    attack: 10,
    decay: 110,
    click: 0.3,
    clickTone: 3100,
    clickLength: 90,
    cutoff: 3400,
    volume: 0.5
  }),
  receive: sound({
    pitch: 610,
    bend: 5,
    bendTime: 30,
    notes: 2,
    interval: 4,
    gap: 80,
    decay: 100,
    depth: 0.15,
    clickTone: 2350,
    clickLength: 9,
    cutoff: 2500,
    volume: 0.5
  }),
  ring: sound({
    pitch: 698,
    notes: 5,
    interval: 4,
    gap: 130,
    hold: 40,
    decay: 200,
    width: 20,
    metal: 0.3,
    clickTone: 4300,
    clickLength: 8,
    cutoff: 3650,
    echo: 0.2,
    volume: 0.42
  }),
  answer: sound({
    pitch: 510,
    bend: -7,
    bendTime: 70,
    decay: 180,
    depth: 0.2,
    click: 0.2,
    clickTone: 2600,
    clickLength: 10,
    cutoff: 2300,
    volume: 0.5
  }),
  hangup: sound({
    wave: "triangle",
    pitch: 425,
    notes: 2,
    interval: -7,
    gap: 130,
    hold: 40,
    decay: 140,
    click: 0.2,
    clickTone: 1250,
    clickLength: 18,
    cutoff: 1350,
    volume: 0.45
  }),
  connect: sound({
    pitch: 350,
    notes: 2,
    interval: 9,
    gap: 95,
    decay: 240,
    metal: 0.7,
    clickTone: 3350,
    clickLength: 7,
    cutoff: 2950,
    room: 0.1,
    volume: 0.45
  }),
  disconnect: sound({
    pitch: 590,
    notes: 2,
    interval: -9,
    gap: 95,
    decay: 240,
    metal: 0.7,
    clickTone: 1650,
    clickLength: 13,
    cutoff: 1550,
    room: 0.1,
    volume: 0.45
  })
};
var soundIds = Object.keys(drafts);
var originals = tune(drafts);
var up = (id, notes) => ({
  transpose: notesUp(originals[id], originals.tap.pitch, notes)
});
var down = (id) => ({
  transpose: lower(originals[id], originals.tap.pitch)
});
var soundNames = {
  tap: "Tap",
  toggle: "Toggle",
  select: "Select",
  tick: "Tick",
  type: "Type",
  check: "Check",
  open: "Open",
  notify: "Notify",
  success: "Success",
  error: "Error",
  step: "Step",
  like: "Like",
  rate: "Rate",
  delete: "Delete",
  shutter: "Shutter",
  digit: "Digit",
  unlock: "Unlock",
  copy: "Copy",
  undo: "Undo",
  lift: "Lift",
  drop: "Drop",
  swipe: "Swipe",
  add: "Add",
  expand: "Expand",
  dialog: "Dialog",
  failure: "Failure",
  warning: "Warning",
  info: "Info",
  accept: "Accept",
  achievement: "Achievement",
  progress: "Progress",
  complete: "Complete",
  count: "Count",
  alarm: "Time\u2019s up",
  refresh: "Refresh",
  record: "Record",
  stop: "Stop",
  send: "Send",
  receive: "Receive",
  ring: "Ring",
  answer: "Answer",
  hangup: "Hang up",
  connect: "Connect",
  disconnect: "Disconnect"
};
var presets = [
  {
    // A block and a hard stick: over at once, and as much knock as note.
    name: "Wood",
    sound: sound({
      material: "wood",
      strike: 0.7,
      pitch: 520,
      decay: 80,
      click: 0.6,
      clickTone: 1200,
      clickLength: 12
    })
  },
  {
    // A fingernail on a wine glass: high, clean and slow to fade.
    name: "Glass",
    sound: sound({
      material: "glass",
      strike: 0.8,
      pitch: 1400,
      decay: 480,
      click: 0.08,
      clickTone: 8e3,
      clickLength: 4,
      volume: 0.28
    })
  },
  {
    // It rises a little for as long as it rings, as the bubble nears the top.
    name: "Bubble",
    sound: sound({
      pitch: 900,
      bend: -9,
      bendTime: 120,
      attack: 3,
      decay: 120
    })
  },
  {
    // A felt mallet: only the lowest of what it strikes rings.
    name: "Soft",
    sound: sound({
      material: "wood",
      strike: 0,
      pitch: 300,
      attack: 8,
      decay: 240,
      depth: 0.25
    })
  },
  {
    // A handbell, with a hand on it sooner than most ringers would.
    name: "Bell",
    sound: sound({
      material: "metal",
      strike: 0.75,
      pitch: 620,
      decay: 1280,
      click: 0.12,
      clickTone: 4200,
      clickLength: 6,
      room: 0.12,
      roomSize: 1.2,
      volume: 0.3
    })
  },
  {
    // A console's pulse wave, up an octave as fast as it could change notes.
    name: "Arcade",
    sound: sound({
      wave: "pulse",
      pitch: 520,
      notes: 2,
      interval: 12,
      gap: 40,
      hold: 20,
      decay: 80,
      volume: 0.25
    })
  },
  {
    // A key that touches, then lands 10 ms later, on a plate that rings a bit.
    name: "Switch",
    sound: sound({
      material: "plastic",
      strike: 0.6,
      tone: 0.7,
      pitch: 420,
      decay: 80,
      click: 1,
      clickTone: 3300,
      clickLength: 8,
      clicks: 2,
      volume: 0.9
    })
  },
  {
    // Something passing by: louder and higher the faster it goes.
    name: "Air",
    sound: sound({
      tone: 0,
      click: 0.5,
      clickTone: 1e3,
      clickLength: 240,
      swell: 0.25,
      volume: 0.3
    })
  }
];

export {
  defaults,
  ringing,
  PAIR,
  contacts,
  passing,
  learn,
  isReal,
  unnamed,
  length,
  schedule,
  wake,
  isAwake,
  rouse,
  play,
  ranges,
  BEAT,
  nearestPitch,
  nearestInterval,
  onBeat,
  tune,
  drafts,
  soundIds,
  originals,
  up,
  down,
  soundNames,
  presets
};
