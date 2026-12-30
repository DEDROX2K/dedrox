import * as R from './rules.js';
import * as A from './art.js';
import { play, arrive, soundOn, setSound } from './sound.js';
import { build, say } from './motion.js';

const KEY = 'quach';
const OLD_KEY = 'sip-and-sprout';
const $ = id => document.getElementById(id);
const icon = (name, size = 14) => `<px-icon name="${name}" size="${size}"></px-icon>`;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function load() {
  try { return R.restore(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY))); } catch { return R.newState(); }
}
let S = load();
let selected = 1;
let tab = 'tasks';
let frame = 0;
let happyUntil = 0;
let pouring = null;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Could not save in this browser'); }
}
// Another tab changed the garden: take its copy.
addEventListener('storage', e => { if (e.key === KEY) { S = load(); renderAll(); } });

/* ── feedback ── */
function toast(text, ico = 'sparkles') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon(ico)}<span>${esc(text)}</span>`;
  $('toasts').append(el);
  build([el]);
  setTimeout(() => el.remove(), 3600);
}

let bits = [];
function burst(x = innerWidth / 2, y = innerHeight / 3, n = 80) {
  if (calm.matches) return;
  const cols = ['#ffb7d5', '#c9b2ff', '#a8dcff', '#b9efbf', '#ffe38a', '#ffffff'];
  for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 10 - 2, c: cols[i % cols.length], s: 4 + (i % 3) * 3, life: 70 });
  if (bits.length === n) requestAnimationFrame(fall);
}
function fall() {
  const c = $('confetti'), ctx = c.getContext('2d');
  if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
  ctx.clearRect(0, 0, c.width, c.height);
  bits = bits.filter(b => b.life-- > 0);
  for (const b of bits) {
    b.x += b.vx; b.y += b.vy; b.vy += 0.4; b.vx *= 0.97;
    ctx.fillStyle = b.c;
    ctx.fillRect(Math.round(b.x / 4) * 4, Math.round(b.y / 4) * 4, b.s, b.s);
  }
  if (bits.length) requestAnimationFrame(fall); else ctx.clearRect(0, 0, c.width, c.height);
}

function badges() {
  const fresh = R.checkBadges(S);
  fresh.forEach(b => toast(`Badge: ${b.name}`, 'medal'));
  if (fresh.length) setTimeout(() => play('achievement'), 700);
}

/* ── timer ── */
const total = () => (S.timer.minutes || S.settings[S.timer.mode]) * 60000;
const left = () => S.timer.endAt ? Math.max(0, S.timer.endAt - Date.now()) : (S.timer.left ?? total());
const running = () => !!S.timer.endAt;

function setMode(mode) {
  S.timer = { mode, endAt: null, left: null, minutes: null };
  save(); renderTimer(); renderInspector();
}
// Leaving a focus session loses it, so ask first.
let after = null;
function leave(then) {
  if (S.timer.mode !== 'focus' || (!running() && S.timer.left == null)) return then();
  after = then;
  openSheet('<h2>Stop this session?</h2><div>Only finished sessions give water, so this one will not count.</div><div class="row"><button class="btn" data-leave>Stop session</button><button class="btn ghost" data-close>Keep going</button></div>');
}
function startPause() {
  if (running()) {
    S.timer.left = left(); S.timer.endAt = null; play('toggle');
  } else {
    S.timer.minutes ||= S.settings[S.timer.mode];
    S.timer.endAt = Date.now() + left(); S.timer.left = null; play('accept');
    if (self.Notification?.permission === 'default') Notification.requestPermission();
  }
  save(); renderTimer(); renderInspector();
}
function finish() {
  const { mode, endAt } = S.timer;
  const minutes = S.timer.minutes || S.settings[mode];
  if (mode === 'focus') {
    const got = R.completeFocus(S, minutes, endAt);
    badges();
    const next = S.round % 4 === 0 ? 'long' : 'short';
    S.timer = { mode: next, endAt: null, left: null, minutes: null };
    if (S.settings.autoBreak) { S.timer.minutes = S.settings[next]; S.timer.endAt = Date.now() + S.settings[next] * 60000; }
    happyUntil = Date.now() + 12000;
    play('complete'); burst();
    celebrate(minutes, got);
    notify('Focus done', `+${got.water} water for your trees`);
  } else {
    S.timer = { mode: 'focus', endAt: null, left: null, minutes: null };
    play('notify'); toast('Break is over, ready when you are', 'timer'); notify('Break over', 'Time to focus');
  }
  save(); renderAll();
}
function notify(title, body) {
  if (document.hidden && self.Notification?.permission === 'granted') { try { new Notification(title, { body }); } catch { /* some phones only allow this from a worker */ } }
}

function renderTimer() {
  const ms = left(), secs = Math.ceil(ms / 1000);
  const text = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  if ($('clock').textContent !== text) $('clock').textContent = text;
  document.title = running() ? `${text} · ${S.timer.mode === 'focus' ? 'Focus' : 'Break'}` : 'Quach';
  const started = running() || S.timer.left != null;
  const state = running() ? 'pause' : started ? 'resume' : 'start';
  if ($('startBtn').dataset.state !== state) {
    $('startBtn').dataset.state = state;
    $('startBtn').innerHTML = `${icon(running() ? 'pause' : 'play', 21)}<span>${state[0].toUpperCase() + state.slice(1)}</span>`;
  }
  document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === S.timer.mode));
  const done = S.round % 4 || (S.timer.mode === 'long' ? 4 : 0);
  const rounds = S.timer.mode === 'focus' ? `Session ${S.round % 4 + 1} of 4` : `${done || 4} of 4 done`;
  const task = S.tasks.find(t => t.id === S.activeTask && !t.done);
  const onTask = `${rounds} · ${task ? task.text : S.subject}`;
  if ($('onTask').textContent !== onTask) $('onTask').textContent = onTask;
  const line = S.timer.mode !== 'focus'
    ? (running() ? 'Stretch, sip some water, look away' : 'A short break is ready')
    : running() ? 'Mochi is studying with you'
    : started ? 'Paused, your page is kept'
    : `Finish it to earn ${S.settings.focus} water`;
  say($('say'), line);
  drawSquares();
  drawBottle();
}

function drawBottle() {
  const done = 1 - left() / total();
  const onBreak = S.timer.mode !== 'focus';
  // Focus fills the bottle, a break drinks it back down.
  const lvl = 0.14 + 0.86 * (onBreak ? 1 - done : done);
  const mood = Date.now() < happyUntil ? 'happy' : running() ? 'calm' : 'awake';
  A.bottle(Math.min(1, Math.max(0, lvl)), calm.matches ? 0 : frame, mood, onBreak).paint($('bottle'));
}

// Benchroom's squares: they fill as the time goes, and now and then one blinks.
function drawSquares() {
  const box = $('squares');
  if (!box.children.length) box.innerHTML = '<i></i>'.repeat(20);
  const on = Math.floor((1 - left() / total()) * 20);
  [...box.children].forEach((sq, i) => {
    sq.className = i < on ? 'on' : i === on && running() && frame % 8 < 4 ? 'next' : '';
  });
  if (running() && frame % 5 === 0) box.children[Math.floor(Math.random() * on)]?.classList.add('blink');
}

function renderPals() {
  const lv = R.level(S.totalMinutes).n;
  $('pals').innerHTML = A.PALS.map(p => `<figure class="pal ${p.id} ${lv < p.level ? 'locked' : ''}"><canvas data-pal="${p.id}"></canvas><figcaption>${lv < p.level ? 'Lv ' + p.level : p.name}</figcaption></figure>`).join('');
  $('pals').querySelectorAll('canvas').forEach(c => A.pal(c.dataset.pal, c.closest('.locked')).paint(c));
}
function drawSky() {
  A.sky($('sky'), Math.ceil(innerWidth / 6), Math.ceil(innerHeight / 6), calm.matches ? 0 : Math.floor(frame / 3));
}
addEventListener('resize', drawSky);

function renderChoices() {
  $('lengths').innerHTML = [15, 25, 45, 60].map(m => `<button data-len="${m}" aria-pressed="${S.settings.focus === m}">${m} min</button>`).join('');
  $('subjects').innerHTML = S.subjects.map(s => `<button data-subject="${esc(s)}" aria-pressed="${S.subject === s}">${esc(s)}</button>`).join('')
    + '<button data-subject-add>+ Add</button>';
}

/* ── garden ── */
const gardenUi = {
  stage: R.stageOf,
  fruit: R.fruitReady,
};
function drawGarden() {
  A.garden(S, calm.matches ? 0 : frame, selected, gardenUi).paint($('scene'));
  if (pouring) {
    A.wateringCan(frame).paint($('can'));
    if (--pouring.ticks <= 0) { pouring = null; $('can').hidden = true; }
  }
}

function renderPlots() {
  $('plots').innerHTML = S.plots.map((p, i) => {
    const [x, y] = A.PLOTS[i];
    const label = !p.open ? `Locked plot, ${R.PLOT_PRICES[i]} coins` : !p.tree ? 'Empty plot' : `${R.SPECIES[p.tree.species].name}, ${R.STAGES[R.stageOf(p.tree)]}`;
    const style = `left:${(x - 24) / A.GARDEN_W * 100}%;top:${(y - 52) / A.GARDEN_H * 100}%;width:${48 / A.GARDEN_W * 100}%;height:${54 / A.GARDEN_H * 100}%`;
    return `<button data-plot="${i}" style="${style}" aria-label="Plot ${i + 1}: ${label}" aria-pressed="${i === selected}"></button>`;
  }).join('');
}

function renderInspector() {
  const i = selected, p = S.plots[i];
  let html;
  if (!p.open) {
    const price = R.PLOT_PRICES[i];
    html = `<div class="who"><h3>Locked meadow</h3><small>Clear this patch to plant one more tree.</small></div>
      <button class="btn yellow" data-act="unlock" ${S.coins < price ? 'disabled' : ''}>${icon('coins')} Unlock · ${price}</button>`;
  } else if (!p.tree) {
    const have = Object.keys(R.SPECIES).filter(id => S.seeds[id] > 0);
    html = `<div class="who"><h3>Empty soil</h3><small>${have.length ? 'Pick a seed to plant.' : 'No seeds left. Get some in the shop.'}</small></div>`
      + have.map(id => `<button class="seed" data-plant="${id}"><canvas data-tree="${id}" data-stage="4"></canvas>${R.SPECIES[id].name} ×${S.seeds[id]}</button>`).join('')
      + (have.length ? '' : '<button class="btn blue" data-tab-go="shop">Open shop</button>');
  } else {
    const t = p.tree, sp = R.SPECIES[t.species], stage = R.stageOf(t), ready = R.fruitReady(t);
    const hint = stage < 4 ? `${R.toNext(t)} water until ${R.STAGES[stage + 1].toLowerCase()}` : ready > 0 ? `Your ${sp.fruit} are ready!` : `${R.toNext(t)} water until new ${sp.fruit}`;
    html = `<div class="who"><h3>${sp.name} · ${R.STAGES[stage]}</h3><small>${hint}</small><span class="bar"><i style="width:${Math.round((ready > 0 ? 1 : R.progress(t)) * 100)}%"></i></span></div>`
      + (ready > 0 ? `<button class="btn yellow" data-act="harvest">${icon('gift', 21)} Harvest · ${ready * sp.pay}</button>` : '')
      + (S.water > 0 ? `<button class="btn blue" data-act="water">${icon('drop', 21)} Water · ${Math.min(S.water, R.toNext(t))}</button>`
        : running() ? '' : `<button class="btn blue" data-go-focus>${icon('play', 21)} ${S.timer.left != null ? 'Resume' : 'Start'} to earn water</button>`);
  }
  $('inspector').innerHTML = html;
  paintSprites($('inspector'));
}

function paintSprites(root) {
  root.querySelectorAll('canvas[data-tree]').forEach(c => A.tree(c.dataset.tree, +c.dataset.stage).paint(c));
  root.querySelectorAll('canvas[data-mochi]').forEach(c => A.mochi(c.dataset.mochi).paint(c));
}

function act(name) {
  const i = selected;
  if (name === 'water') {
    const out = R.waterTree(S, i);
    if (!out) return;
    const [x, y] = A.PLOTS[i];
    $('can').style.left = `${Math.min(x + 4, A.GARDEN_W - 28) / A.GARDEN_W * 100}%`;
    $('can').style.top = `${Math.max(0, y - 58) / A.GARDEN_H * 100}%`;
    $('can').hidden = false;
    pouring = { ticks: 14 };
    play('drop');
    if (out.grew) { toast(`It grew into a ${R.STAGES[out.stage].toLowerCase()}`, 'sprout'); burstAt($('can'), 50); setTimeout(() => play('achievement'), 500); }
    badges();
  } else if (name === 'harvest') {
    const coins = R.harvest(S, i);
    if (coins) { play('success'); toast(`Harvested +${coins} coins`, 'coins'); burstAt($('inspector'), 45); }
  } else if (name === 'unlock') {
    if (R.unlockPlot(S, i)) { play('unlock'); toast('New patch of meadow', 'unlock'); }
  }
  save(); renderAll();
}
function burstAt(el, n) {
  const r = el.getBoundingClientRect();
  burst(r.x + r.width / 2, r.y + r.height / 2, n);
}

/* ── status bar ── */
function renderStatus() {
  const today = R.dayKey();
  const mins = R.minutesOn(S, today);
  const hearts = Math.min(3, Math.floor(mins / S.settings.goal * 3));
  $('hearts').innerHTML = [0, 1, 2].map(i => icon(i < hearts ? 'heart-filled' : 'heart', 14)).join('');
  $('hearts').setAttribute('aria-label', `Daily goal: ${mins} of ${S.settings.goal} minutes`);
  $('today').textContent = `${mins}/${S.settings.goal}`;
  $('streak').textContent = R.streak(S, today);
  $('coins').textContent = S.coins;
  $('water').textContent = S.water;
  $('soundBtn').innerHTML = icon(soundOn() ? 'volume' : 'volume-mute');
  $('soundBtn').setAttribute('aria-pressed', soundOn());
  const lv = R.level(S.totalMinutes);
  $('levelName').textContent = `Lv ${lv.n}`;
  $('levelBar').style.width = `${Math.round(lv.into / lv.size * 100)}%`;
}
function renderClock() {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  $('date').textContent = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${d.toLocaleDateString('en', { weekday: 'short' })}`;
  $('ampm').textContent = d.getHours() < 12 ? 'AM' : 'PM';
  $('time').textContent = `${pad(d.getHours() % 12 || 12)}:${pad(d.getMinutes())}`;
}

/* ── study book ── */
const views = {
  tasks() {
    const open = [...S.tasks].sort((a, b) => a.done - b.done);
    return `<form class="add" id="addTask"><input name="text" maxlength="120" placeholder="What will you study?" aria-label="New task" autocomplete="off"><button class="btn green small" aria-label="Add task">${icon('plus')}</button></form>`
      + (open.length
        ? `<ul class="list">${open.map(t => `<li class="${t.done ? 'done' : ''} ${t.id === S.activeTask && !t.done ? 'active' : ''}">
            <button class="tick" role="checkbox" aria-checked="${t.done}" aria-label="Done" data-tick="${t.id}">${t.done ? icon('check') : ''}</button>
            <button class="grow" data-focus-task="${t.id}">${esc(t.text)}</button>
            ${t.pomos ? `<span class="chip" title="Sessions spent">${icon('timer')}${t.pomos}</span>` : ''}
            <button class="quiet" data-del="${t.id}" aria-label="Delete task">${icon('trash')}</button></li>`).join('')}</ul>
           <small class="note">Tap a task to count sessions on it</small>`
        : `<div class="empty"><canvas data-mochi="calm"></canvas>No tasks yet<br>Write one small thing to start</div>`);
  },
  journal() {
    const today = R.dayKey();
    const week = [...Array(7)].map((_, i) => R.addDays(today, i - 6));
    const mins = week.map(d => R.minutesOn(S, d));
    const max = Math.max(S.settings.goal, ...mins);
    const bySubject = {};
    S.sessions.forEach(x => { bySubject[x.subject] = (bySubject[x.subject] || 0) + x.minutes; });
    const top = Object.entries(bySubject).sort((a, b) => b[1] - a[1]);
    const dow = new Date().getDay();
    const heat = [...Array(12 * 7 + dow + 1)].map((_, i, a) => {
      const d = R.addDays(today, i - a.length + 1), m = R.minutesOn(S, d);
      return `<i data-n="${m === 0 ? 0 : m < S.settings.goal / 2 ? 1 : m < S.settings.goal ? 2 : 3}" title="${d}: ${m} min"></i>`;
    }).join('');
    const hm = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
    return `<div class="stats">
        <div class="stat"><b>${hm(R.minutesOn(S, today))}</b><small>today</small></div>
        <div class="stat"><b>${hm(mins.reduce((a, b) => a + b, 0))}</b><small>7 days</small></div>
        <div class="stat"><b>${hm(S.totalMinutes)}</b><small>all time</small></div></div>
      <h3>This week</h3>
      <div class="week">${week.map((d, i) => `<div class="${d === today ? 'today' : ''}"><span>${mins[i] || ''}</span><i style="height:${mins[i] / max * 90}px"></i><span>${new Date(d + 'T12:00').toLocaleDateString('en', { weekday: 'narrow' })}</span></div>`).join('')}</div>
      <h3>Last 12 weeks</h3><div class="heat">${heat}</div>
      <h3>By subject</h3>
      ${top.length ? top.map(([s, m]) => `<div class="meter"><span>${esc(s)}</span><span class="bar"><i style="width:${m / top[0][1] * 100}%"></i></span><span>${hm(m)}</span></div>`).join('') : '<div class="empty">Finish a session and it shows here</div>'}
      ${S.sessions.length ? `<h3>Recent</h3><ul class="list">${S.sessions.slice(-6).reverse().map(x => `<li>${icon('drop')}<span class="grow">${esc(x.subject)} · ${x.minutes} min</span><small>${new Date(x.at).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small></li>`).join('')}</ul>` : ''}`;
  },
  quests() {
    const day = R.dayKey(), claimed = S.claimed[day] || [];
    return `<h3>Today's quests</h3><ul class="list">${R.QUESTS.map(q => {
      const got = Math.min(q.goal, q.got(S, day)), taken = claimed.includes(q.id);
      return `<li class="${taken ? 'done' : ''}">${icon(taken ? 'success-badge' : 'star')}<span class="grow">${q.name}<br><small>${got} / ${q.goal}</small></span>
        <button class="btn yellow small" data-claim="${q.id}" ${taken || got < q.goal ? 'disabled' : ''}>${taken ? 'Done' : `+${q.pay}`}</button></li>`;
    }).join('')}</ul>
    <h3>Badges ${S.badges.length}/${R.BADGES.length}</h3>
    <div class="badges">${R.BADGES.map(b => `<div class="badge ${S.badges.includes(b.id) ? 'on' : ''}">${icon(S.badges.includes(b.id) ? 'medal' : 'lock', 28)}<b>${b.name}</b><small>${b.hint}</small></div>`).join('')}</div>`;
  },
  shop() {
    return `<h3>Seeds</h3>${Object.entries(R.SPECIES).map(([id, s]) => `<div class="item"><canvas data-tree="${id}" data-stage="4"></canvas>
        <span class="grow"><b>${s.name}</b><small>${s.need[4]} water, pays ${s.pay}</small><small>Owned ${S.seeds[id] || 0}</small></span>
        <button class="btn yellow small" data-seed="${id}" ${S.coins < (s.price || 15) ? 'disabled' : ''}>${icon('coins')} ${s.price || 15}</button></div>`).join('')}
      <h3>Decorations</h3>${Object.entries(R.DECOR).map(([id, d]) => `<div class="item"><span class="grow"><b>${d.name}</b></span>
        <button class="btn ${S.decor[id] ? 'green' : 'yellow'} small" data-decor="${id}" ${S.decor[id] || S.coins < d.price ? 'disabled' : ''}>${S.decor[id] ? `${icon('check')} Placed` : `${icon('coins')} ${d.price}`}</button></div>`).join('')}`;
  },
};

let shown = '';
function renderBook() {
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  // Keep what is being typed when the page is redrawn.
  const input = $('tabBody').querySelector('input[name=text]');
  const draft = input?.value, typing = input && document.activeElement === input;
  $('tabBody').innerHTML = views[tab]();
  paintSprites($('tabBody'));
  if (shown !== tab) { shown = tab; build($('tabBody').children); }
  const again = $('tabBody').querySelector('input[name=text]');
  if (again && draft) again.value = draft;
  if (again && typing) again.focus();
}

/* ── sheets ── */
function openSheet(html) {
  $('sheet').innerHTML = html;
  $('modal').hidden = false;
  paintSprites($('sheet'));
  build([$('sheet')]);
  build($('sheet').querySelectorAll('.row > *'), 240);
  $('sheet').querySelector('button, input')?.focus();
}
const closeSheet = () => { $('modal').hidden = true; };

function celebrate(minutes, got) {
  openSheet(`<h2 style="justify-content:center">Session done</h2>
    <canvas data-mochi="happy"></canvas>
    <div><px-hand state="done" size="48"></px-hand></div>
    <div>${minutes} minutes of focus</div>
    <div class="row"><span class="chip drop">${icon('drop')}+${got.water} water</span><span class="chip coin">${icon('coins')}+${got.coins} coins</span></div>
    <div class="row"><button class="btn blue" data-go-water>${icon('drop', 21)} Water my trees</button><button class="btn ghost" data-close>Later</button></div>`);
}

function settings(message = '') {
  const f = (k, label, min, max) => `<label class="field">${label}<input type="number" name="${k}" min="${min}" max="${max}" value="${S.settings[k]}" required></label>`;
  openSheet(`<h2 style="justify-content:center">${icon('settings-gear', 21)} Settings</h2>
    <form id="settingsForm" style="display:contents">
      ${f('focus', 'Focus minutes', 1, 180)}${f('short', 'Short break', 1, 60)}${f('long', 'Long break', 1, 90)}${f('goal', 'Daily goal (minutes)', 10, 900)}
      <div class="field">Start breaks by itself<button type="button" class="switch" role="switch" aria-label="Start breaks by itself" aria-checked="${S.settings.autoBreak}">${icon(S.settings.autoBreak ? 'toggle-on' : 'toggle-off', 35)}</button></div>
      <div class="row"><button class="btn green">Save</button><button type="button" class="btn ghost" data-close>Cancel</button></div>
    </form>
    <small>Your garden is saved only in this browser. Keep a backup if you care about it.</small>
    <div class="row">
      <button class="btn ghost small" data-export>${icon('download')} Back up</button>
      <button class="btn ghost small" data-import>${icon('upload')} Restore</button>
      <button class="btn ghost small" data-wipe>${icon('trash')} Start over</button>
    </div>
    <input type="file" id="file" accept="application/json" hidden>
    <small>${esc(message)}</small>`);
}

function renderAll() {
  renderStatus(); renderTimer(); renderChoices(); renderPals(); renderPlots(); renderInspector(); renderBook(); drawGarden();
}

/* ── events ── */
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('modal')) closeSheet(); return; }
  const d = b.dataset;
  if (b.id === 'startBtn') startPause();
  else if (b.id === 'resetBtn') leave(() => setMode(S.timer.mode));
  else if (b.id === 'skipBtn') leave(() => setMode(S.timer.mode === 'focus' ? 'short' : 'focus'));
  else if (d.leave !== undefined) { closeSheet(); after?.(); }
  else if (d.goFocus !== undefined) { if (S.timer.mode !== 'focus') setMode('focus'); startPause(); }
  else if (b.id === 'soundBtn') { setSound(!soundOn()); renderStatus(); }
  else if (b.classList.contains('switch')) { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); b.innerHTML = icon(v ? 'toggle-on' : 'toggle-off', 35); play('toggle'); }
  else if (b.id === 'settingsBtn') settings();
  else if (d.mode) { if (d.mode !== S.timer.mode) leave(() => setMode(d.mode)); }
  else if (d.len) {
    if ((running() || S.timer.left != null) && S.timer.mode === 'focus') { toast('Reset the timer to change its length', 'timer'); play('warning'); return; }
    S.settings.focus = +d.len; setMode('focus'); renderChoices();
  }
  else if (d.subject) { S.subject = d.subject; save(); renderChoices(); }
  else if (d.subjectAdd !== undefined) openSheet(`<h2 style="justify-content:center">New subject</h2><form id="subjectForm" style="display:contents"><label class="field"><input type="text" name="name" maxlength="20" required aria-label="Subject name"></label><div class="row"><button class="btn green">Add</button><button type="button" class="btn ghost" data-close>Cancel</button></div></form>`);
  else if (d.plot !== undefined) { selected = +d.plot; play('select'); renderPlots(); renderInspector(); drawGarden(); }
  else if (d.act) act(d.act);
  else if (d.plant) { if (R.plant(S, selected, d.plant)) { play('drop'); toast(`${R.SPECIES[d.plant].name} planted`, 'sprout'); badges(); save(); renderAll(); } }
  else if (d.tab) { tab = d.tab; renderBook(); }
  else if (d.tabGo) { tab = d.tabGo; renderBook(); $('tabs').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  else if (d.tick) {
    const t = S.tasks.find(x => x.id === d.tick);
    t.done = !t.done; t.doneDay = t.done ? R.dayKey() : null;
    play(t.done ? 'complete' : 'undo'); save(); renderAll();
  }
  else if (d.focusTask) { S.activeTask = S.activeTask === d.focusTask ? null : d.focusTask; save(); renderBook(); }
  else if (d.del) { S.tasks = S.tasks.filter(x => x.id !== d.del); play('delete'); save(); renderBook(); }
  else if (d.claim) { const c = R.claimQuest(S, d.claim, R.dayKey()); if (c) { play('success'); toast(`Quest done +${c} coins`, 'coins'); burstAt(b, 30); save(); renderAll(); } }
  else if (d.seed) { if (R.buySeed(S, d.seed)) { play('add'); toast(`${R.SPECIES[d.seed].name} seed is yours`, 'bag'); save(); renderAll(); } }
  else if (d.decor) { if (R.buyDecor(S, d.decor)) { play('add'); toast(`${R.DECOR[d.decor].name} added to your garden`, 'sparkles'); save(); renderAll(); } }
  else if (d.close !== undefined) closeSheet();
  else if (d.goWater !== undefined) { closeSheet(); if (!S.plots[selected].tree) selected = Math.max(0, S.plots.findIndex(p => p.tree)); renderPlots(); renderInspector(); $('garden').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else if (d.export !== undefined) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
    a.download = `quach-${R.dayKey()}.json`;
    a.click(); URL.revokeObjectURL(a.href);
  }
  else if (d.import !== undefined) $('file').click();
  else if (d.wipe !== undefined) openSheet(`<h2 style="justify-content:center">Start over?</h2><div>This removes your trees, coins and study history from this browser. It cannot be undone.</div><div class="row"><button class="btn" data-wipe-yes>Erase everything</button><button class="btn ghost" data-close>Keep my garden</button></div>`);
  else if (d.wipeYes !== undefined) { S = R.newState(); selected = 1; save(); closeSheet(); renderAll(); }
});

document.addEventListener('change', async e => {
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  try {
    const raw = JSON.parse(await e.target.files[0].text());
    if (raw?.v !== 1) throw new Error('not a backup');
    S = R.restore(raw); save(); renderAll(); settings('Backup restored.');
  } catch { settings('That file is not a Quach backup.'); }
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(e.target);
  if (e.target.id === 'addTask') {
    const text = String(data.get('text')).trim();
    if (!text) return;
    const t = { id: Date.now().toString(36), text, done: false, doneDay: null, pomos: 0 };
    S.tasks.push(t); S.activeTask ||= t.id;
    e.target.reset(); save(); renderBook(); $('tabBody').querySelector('input[name=text]').focus(); play('add');
  } else if (e.target.id === 'settingsForm') {
    for (const k of ['focus', 'short', 'long', 'goal']) S.settings[k] = Math.round(+data.get(k));
    S.settings.autoBreak = e.target.querySelector('.switch').getAttribute('aria-checked') === 'true';
    save(); closeSheet(); renderAll(); toast('Saved', 'check'); play('success');
  } else if (e.target.id === 'subjectForm') {
    const name = String(data.get('name')).trim();
    if (name && !S.subjects.includes(name)) S.subjects.push(name);
    if (name) S.subject = name;
    save(); closeSheet(); renderChoices();
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (e.code === 'Space' && $('modal').hidden && !e.target.closest('button, input, textarea, select')) { e.preventDefault(); startPause(); }
});

// The first press is the first time the browser lets us be heard.
addEventListener('pointerdown', arrive, { once: true });

/* ── start ── */
const fav = document.createElement('link');
fav.rel = 'icon'; fav.href = A.paintFavicon();
document.head.append(fav);

badges();
renderClock();
renderAll();
drawSky();
build(document.querySelectorAll('.status, .panel'));
if (running() && left() <= 0) finish();

// One slow heartbeat drives the timer and all the pixel animation.
setInterval(() => {
  frame++;
  if (running() && left() <= 0) finish();
  renderTimer();
  drawGarden();
  if (frame % 8 === 0) { renderClock(); drawSky(); }
  if (frame % 240 === 0) { renderStatus(); renderBook(); }
}, 140);
