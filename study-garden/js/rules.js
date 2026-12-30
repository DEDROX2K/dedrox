// Game rules. Pure functions over a plain state object, so they can be tested in Node.

export const SPECIES = {
  sakura:   { name: 'Sakura',      price: 0,   fruit: 'petals',     pay: 12, need: [0, 10, 35, 75, 130] },
  peach:    { name: 'Peach',       price: 40,  fruit: 'peaches',    pay: 16, need: [0, 15, 45, 95, 160] },
  lemon:    { name: 'Lemon drop',  price: 60,  fruit: 'lemons',     pay: 20, need: [0, 20, 55, 110, 190] },
  pine:     { name: 'Frost pine',  price: 90,  fruit: 'snow bells', pay: 26, need: [0, 25, 70, 140, 240] },
  wisteria: { name: 'Wisteria',    price: 140, fruit: 'blooms',     pay: 36, need: [0, 30, 90, 180, 300] },
  moon:     { name: 'Moon tree',   price: 260, fruit: 'stars',      pay: 60, need: [0, 45, 130, 260, 420] },
};
export const STAGES = ['Seed', 'Sprout', 'Sapling', 'Young tree', 'Full bloom'];
export const FRUIT_EVERY = 30; // water a grown tree needs for each harvest

export const DECOR = {
  flowers:  { name: 'Flower beds',  price: 30 },
  lantern:  { name: 'Glow lantern', price: 55 },
  pond:     { name: 'Lily pond',    price: 90 },
  bunny:    { name: 'Bunny friend', price: 120 },
  rainbow:  { name: 'Rainbow',      price: 200 },
};

export const PLOT_PRICES = [0, 0, 0, 50, 100, 180];

export const BADGES = [
  { id: 'first',    name: 'First drop',     hint: 'Finish 1 focus session', test: s => s.sessions.length >= 1 },
  { id: 'ten',      name: 'Steady hands',   hint: 'Finish 10 sessions',     test: s => s.sessions.length >= 10 },
  { id: 'hour5',    name: 'Deep roots',     hint: 'Focus for 5 hours',      test: s => s.totalMinutes >= 300 },
  { id: 'hour25',   name: 'Old growth',     hint: 'Focus for 25 hours',     test: s => s.totalMinutes >= 1500 },
  { id: 'bloom',    name: 'First bloom',    hint: 'Grow a tree fully',      test: s => s.plots.some(p => p.tree && stageOf(p.tree) === 4) },
  { id: 'grove',    name: 'Little grove',   hint: 'Plant 3 kinds of tree',  test: s => new Set(s.plots.filter(p => p.tree).map(p => p.tree.species)).size >= 3 },
  { id: 'streak3',  name: 'Warm streak',    hint: 'Study 3 days in a row',  test: s => streak(s, s.lastDay) >= 3 },
  { id: 'streak7',  name: 'Week of glow',   hint: 'Study 7 days in a row',  test: s => streak(s, s.lastDay) >= 7 },
];

export const QUESTS = [
  { id: 'two',    name: 'Finish 2 focus sessions', goal: 2,  pay: 15, got: (s, d) => sessionsOn(s, d).length },
  { id: 'fifty',  name: 'Focus for 50 minutes',    goal: 50, pay: 20, got: (s, d) => minutesOn(s, d) },
  { id: 'task',   name: 'Tick off a task',         goal: 1,  pay: 10, got: (s, d) => s.tasks.filter(t => t.doneDay === d).length },
];

export function dayKey(t = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12).getTime());
}

export function newState() {
  return {
    v: 1,
    coins: 30,
    water: 0,
    totalMinutes: 0,
    plots: PLOT_PRICES.map((price, i) => ({ open: price === 0, tree: i === 1 ? { species: 'sakura', water: 0, harvested: 0 } : null })),
    seeds: { sakura: 2 },
    decor: {},
    sessions: [],          // {at, day, minutes, subject}
    tasks: [],             // {id, text, done, doneDay, pomos}
    claimed: {},           // {day: [questId]}
    badges: [],
    lastDay: null,
    round: 0,              // focus sessions since the last long break
    settings: { focus: 25, short: 5, long: 15, goal: 100, sound: true, autoBreak: true },
    subject: 'General',
    subjects: ['General', 'Maths', 'Science', 'Language', 'Code'],
    activeTask: null,
    timer: { mode: 'focus', endAt: null, left: null, minutes: null },
  };
}

// Merge a saved or imported object over a fresh state, so missing fields never crash the app.
export function restore(raw) {
  const s = newState();
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return s;
  for (const k of Object.keys(s)) if (raw[k] !== undefined) s[k] = raw[k];
  s.settings = { ...newState().settings, ...raw.settings };
  s.timer = { ...newState().timer, ...raw.timer };
  s.plots = newState().plots.map((p, i) => {
    const q = raw.plots?.[i];
    if (!q) return p;
    const tree = q.tree && SPECIES[q.tree.species] ? q.tree : null;
    return { open: !!q.open, tree };
  });
  return s;
}

export const stageOf = tree => {
  const need = SPECIES[tree.species].need;
  let i = 0;
  while (i < 4 && tree.water >= need[i + 1]) i++;
  return i;
};

export function fruitReady(tree) {
  const full = SPECIES[tree.species].need[4];
  if (tree.water < full) return 0;
  return Math.floor((tree.water - full) / FRUIT_EVERY) + 1 - tree.harvested;
}

// Water needed before the next thing happens (a new stage, or the next fruit).
export function toNext(tree) {
  const need = SPECIES[tree.species].need;
  const stage = stageOf(tree);
  if (stage < 4) return need[stage + 1] - tree.water;
  return FRUIT_EVERY - ((tree.water - need[4]) % FRUIT_EVERY);
}

export function progress(tree) {
  const need = SPECIES[tree.species].need;
  const stage = stageOf(tree);
  if (stage < 4) return (tree.water - need[stage]) / (need[stage + 1] - need[stage]);
  return ((tree.water - need[4]) % FRUIT_EVERY) / FRUIT_EVERY;
}

export const sessionsOn = (s, day) => s.sessions.filter(x => x.day === day);
export const minutesOn = (s, day) => sessionsOn(s, day).reduce((n, x) => n + x.minutes, 0);

export function streak(s, today) {
  if (!today) return 0;
  const days = new Set(s.sessions.map(x => x.day));
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function level(minutes) {
  // Level n starts at 25 * (n-1) * n minutes: 0, 50, 150, 300, 500 ...
  let n = 1;
  while (25 * n * (n + 1) <= minutes) n++;
  const from = 25 * (n - 1) * n, to = 25 * n * (n + 1);
  return { n, into: minutes - from, size: to - from };
}

export function checkBadges(s) {
  const fresh = BADGES.filter(b => !s.badges.includes(b.id) && b.test(s));
  s.badges.push(...fresh.map(b => b.id));
  return fresh;
}

export function completeFocus(s, minutes, at = Date.now()) {
  const day = dayKey(at);
  s.sessions.push({ at, day, minutes, subject: s.subject });
  s.totalMinutes += minutes;
  s.water += minutes;
  const coins = Math.max(1, Math.round(minutes / 5));
  s.coins += coins;
  s.lastDay = day;
  s.round += 1;
  const task = s.tasks.find(t => t.id === s.activeTask && !t.done);
  if (task) task.pomos = (task.pomos || 0) + 1;
  return { water: minutes, coins };
}

export function waterTree(s, i) {
  const tree = s.plots[i]?.tree;
  if (!tree || s.water <= 0) return null;
  const before = stageOf(tree);
  const used = Math.min(s.water, toNext(tree));
  tree.water += used;
  s.water -= used;
  return { used, grew: stageOf(tree) > before, stage: stageOf(tree) };
}

export function harvest(s, i) {
  const tree = s.plots[i]?.tree;
  if (!tree) return 0;
  const n = fruitReady(tree);
  if (n <= 0) return 0;
  tree.harvested += n;
  const coins = n * SPECIES[tree.species].pay;
  s.coins += coins;
  return coins;
}

function spend(s, price) {
  if (s.coins < price) return false;
  s.coins -= price;
  return true;
}
export function buySeed(s, id) {
  if (!SPECIES[id] || !spend(s, SPECIES[id].price || 15)) return false;
  s.seeds[id] = (s.seeds[id] || 0) + 1;
  return true;
}
export function plant(s, i, id) {
  const p = s.plots[i];
  if (!p?.open || p.tree || !(s.seeds[id] > 0)) return false;
  s.seeds[id] -= 1;
  p.tree = { species: id, water: 0, harvested: 0 };
  return true;
}
export function unlockPlot(s, i) {
  const p = s.plots[i];
  if (!p || p.open || !spend(s, PLOT_PRICES[i])) return false;
  p.open = true;
  return true;
}
export function buyDecor(s, id) {
  if (!DECOR[id] || s.decor[id] || !spend(s, DECOR[id].price)) return false;
  s.decor[id] = true;
  return true;
}
export function claimQuest(s, id, day) {
  const q = QUESTS.find(x => x.id === id);
  const done = (s.claimed[day] ||= []);
  if (!q || done.includes(id) || q.got(s, day) < q.goal) return 0;
  done.push(id);
  s.coins += q.pay;
  return q.pay;
}
