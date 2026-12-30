// Game rules. Pure functions over a plain state object, so they can be tested in Node.

export const DEPTHS = [
  { name: 'The edge', need: 0, trees: 800, most: 1300 },
  { name: 'The deep wood', need: 120, trees: 1100, most: 1550 },
  { name: 'The heartwood', need: 600, trees: 1350, most: 1700 },
];
export const CONDITIONS = {
  thriving: 'Thriving',
  healthy: 'Healthy',
  thirsty: 'Thirsty',
  dry: 'Dry',
};
// depth: the shallowest layer where this one shows up
export const PETS = {
  rabbit:    { name: 'Rabbit',    depth: 0, how: 'Lives here already',        test: () => true },
  butterfly: { name: 'Butterfly', depth: 0, how: 'Finish 1 session',          test: s => s.sessions.length >= 1 },
  duck:      { name: 'Duck',      depth: 0, how: 'Focus for 1 hour',          test: s => s.totalMinutes >= 60 },
  fish:      { name: 'Fish',      depth: 0, how: 'Study 3 days in a row',     test: s => longestStreak(s) >= 3 },
  bug:       { name: 'Beetle',    depth: 0, how: 'Finish 10 sessions',        test: s => s.sessions.length >= 10 },
  ghost:     { name: 'Ghost',     depth: 0, how: 'Study after 10 at night',   test: s => s.sessions.some(x => { const h = new Date(x.at).getHours(); return h >= 22 || h < 5; }) },
  octopus:   { name: 'Octopus',   depth: 1, how: 'Meet in the deep wood',     test: s => s.totalMinutes >= 120 },
  invader:   { name: 'Visitor',   depth: 2, how: 'Meet in the heartwood',     test: s => s.totalMinutes >= 600 },
};

export const BADGES = [
  { id: 'first',   name: 'First trees',     hint: 'Finish 1 focus session',  test: s => s.sessions.length >= 1 },
  { id: 'ten',     name: 'Steady hands',    hint: 'Finish 10 sessions',      test: s => s.sessions.length >= 10 },
  { id: 'hour5',   name: 'Deep roots',      hint: 'Focus for 5 hours',       test: s => s.totalMinutes >= 300 },
  { id: 'hour25',  name: 'Old growth',      hint: 'Focus for 25 hours',      test: s => s.totalMinutes >= 1500 },
  { id: 'deep',    name: 'Into the deep',   hint: 'Open the deep wood',      test: s => s.totalMinutes >= DEPTHS[1].need },
  { id: 'friends', name: 'Five friends',    hint: 'Meet 5 kinds of pet',     test: s => Object.keys(s.met).length >= 5 },
  { id: 'streak3', name: 'Warm streak',     hint: 'Study 3 days in a row',   test: s => longestStreak(s) >= 3 },
  { id: 'streak7', name: 'Week of glow',    hint: 'Study 7 days in a row',   test: s => longestStreak(s) >= 7 },
];

export const QUESTS = [
  { id: 'two',   name: 'Finish 2 focus sessions', goal: 2,  got: (s, d) => sessionsOn(s, d).length },
  { id: 'fifty', name: 'Focus for 50 minutes',    goal: 50, got: (s, d) => minutesOn(s, d) },
  { id: 'task',  name: 'Tick off a task',         goal: 1,  got: (s, d) => s.tasks.filter(t => t.doneDay === d).length },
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
    totalMinutes: 0,
    met: {},               // {pet: times greeted}
    sessions: [],          // {at, day, minutes, subject}
    tasks: [],             // {id, text, done, doneDay, pomos}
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
  return s;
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
  s.lastDay = day;
  s.round += 1;
  const task = s.tasks.find(t => t.id === s.activeTask && !t.done);
  if (task) task.pomos = (task.pomos || 0) + 1;
  return { trees: treeCount(s.totalMinutes, 0) - treeCount(s.totalMinutes - minutes, 0) };
}

export function longestStreak(s) {
  let best = 0, n = 0, last = null;
  for (const d of [...new Set(s.sessions.map(x => x.day))].sort()) {
    n = last && addDays(last, 1) === d ? n + 1 : 1;
    best = Math.max(best, n);
    last = d;
  }
  return best;
}

// How the whole forest is doing, from how lately and how much you have studied.
export function condition(s, today) {
  if (!s.sessions.length) return 'healthy';
  const last = s.sessions.reduce((d, x) => x.day > d ? x.day : d, '');
  if (last >= addDays(today, -1)) return streak(s, today) >= 3 || minutesOn(s, today) >= s.settings.goal ? 'thriving' : 'healthy';
  return last >= addDays(today, -3) ? 'thirsty' : 'dry';
}

export const treeCount = (minutes, depth) => Math.min(DEPTHS[depth].most, DEPTHS[depth].trees + Math.floor(minutes / 3));
export const unlockedPets = s => Object.keys(PETS).filter(k => PETS[k].test(s));
export function meet(s, kind) {
  if (!PETS[kind]) return false;
  s.met[kind] = (s.met[kind] || 0) + 1;
  return s.met[kind] === 1;
}
