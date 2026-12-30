import * as R from './rules.js';
import * as A from './art.js';

const KEY = 'sip-and-sprout';
const $ = id => document.getElementById(id);
const icon = (name, size = 14) => `<px-icon name="${name}" size="${size}"></px-icon>`;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function load() {
  try { return R.restore(JSON.parse(localStorage.getItem(KEY))); } catch { return R.newState(); }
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

/* ── sound ── */
let audio;
function chirp(notes, gap = 0.09) {
  if (!S.settings.sound) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  notes.forEach((hz, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * gap;
    o.type = 'triangle'; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.25);
  });
}
const SOUND = { tap: [660], start: [523, 659, 784], done: [523, 659, 784, 1047, 784, 1047], water: [880, 740, 988, 830, 1175], coin: [988, 1319], no: [220, 196] };

/* ── feedback ── */
function toast(text, ico = 'sparkles') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon(ico)}<span>${esc(text)}</span>`;
  $('toasts').append(el);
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
  R.checkBadges(S).forEach(b => toast(`Badge: ${b.name}`, 'medal'));
}

/* ── timer ── */
const total = () => (S.timer.minutes || S.settings[S.timer.mode]) * 60000;
const left = () => S.timer.endAt ? Math.max(0, S.timer.endAt - Date.now()) : (S.timer.left ?? total());
const running = () => !!S.timer.endAt;

function setMode(mode) {
  S.timer = { mode, endAt: null, left: null, minutes: null };
  save(); renderTimer();
}
function startPause() {
  if (running()) {
    S.timer.left = left(); S.timer.endAt = null; chirp(SOUND.tap);
  } else {
    S.timer.minutes ||= S.settings[S.timer.mode];
    S.timer.endAt = Date.now() + left(); S.timer.left = null; chirp(SOUND.start);
    if (self.Notification?.permission === 'default') Notification.requestPermission();
  }
  save(); renderTimer();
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
    chirp(SOUND.done); burst();
    celebrate(minutes, got);
    notify('Focus done', `+${got.water} water for your trees`);
  } else {
    S.timer = { mode: 'focus', endAt: null, left: null, minutes: null };
    chirp(SOUND.start); toast('Break is over. Ready when you are', 'timer'); notify('Break over', 'Time to focus');
  }
  save(); renderAll();
}
function notify(title, body) {
  if (document.hidden && self.Notification?.permission === 'granted') { try { new Notification(title, { body }); } catch { /* some phones only allow this from a worker */ } }
}

function renderTimer() {
  const ms = left(), secs = Math.ceil(ms / 1000);
  const text = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  if ($('clockText').textContent !== text || !$('digits').dataset.done) { A.digits(text).paint($('digits')); $('digits').dataset.done = 1; $('clockText').textContent = text; }
  document.title = running() ? `${text} · ${S.timer.mode === 'focus' ? 'Focus' : 'Break'}` : 'Sip & Sprout — study garden';
  const started = running() || S.timer.left != null;
  const state = running() ? 'pause' : started ? 'resume' : 'start';
  if ($('startBtn').dataset.state !== state) {
    $('startBtn').dataset.state = state;
    $('startBtn').innerHTML = `${icon(running() ? 'pause' : 'play', 21)}<span>${state[0].toUpperCase() + state.slice(1)}</span>`;
  }
  document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === S.timer.mode));
  const done = S.round % 4 || (S.timer.mode === 'long' ? 4 : 0);
  $('rounds').innerHTML = [0, 1, 2, 3].map(i => icon(i < done ? 'heart-filled' : 'heart')).join('');
  const say = S.timer.mode !== 'focus'
    ? (running() ? 'Stretch, sip some water, look far away ♡' : 'A little break is waiting')
    : running() ? 'Mochi is studying with you… the bottle is filling!'
    : started ? 'Paused. Mochi is keeping your page.'
    : `Finish it to earn ${S.settings.focus} water`;
  if ($('say').textContent !== say) $('say').textContent = say;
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

function renderChoices() {
  $('lengths').innerHTML = [15, 25, 45, 60].map(m => `<button data-len="${m}" aria-pressed="${S.settings.focus === m}">${m} min</button>`).join('');
  $('subjects').innerHTML = S.subjects.map(s => `<button data-subject="${esc(s)}" aria-pressed="${S.subject === s}">${esc(s)}</button>`).join('')
    + '<button data-subject-add aria-label="Add subject">+</button>';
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
      + `<button class="btn blue" data-act="water" ${S.water <= 0 ? 'disabled' : ''}>${icon('drop', 21)} ${S.water > 0 ? `Water · ${Math.min(S.water, R.toNext(t))}` : 'Focus to earn water'}</button>`;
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
    chirp(SOUND.water);
    if (out.grew) { toast(`It grew into a ${R.STAGES[out.stage].toLowerCase()}!`, 'sprout'); burstAt($('can'), 50); setTimeout(() => chirp(SOUND.done), 500); }
    badges();
  } else if (name === 'harvest') {
    const coins = R.harvest(S, i);
    if (coins) { chirp(SOUND.coin); toast(`Harvested +${coins} coins`, 'coins'); burstAt($('inspector'), 45); }
  } else if (name === 'unlock') {
    if (R.unlockPlot(S, i)) { chirp(SOUND.done); toast('New patch of meadow!', 'unlock'); }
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
  $('hearts').innerHTML = [0, 1, 2].map(i => icon(i < hearts ? 'heart-filled' : 'heart', 21)).join('');
  $('hearts').setAttribute('aria-label', `Daily goal: ${mins} of ${S.settings.goal} minutes`);
  $('hearts').title = `Daily goal: ${mins} / ${S.settings.goal} min`;
  $('streak').textContent = R.streak(S, today);
  $('coins').textContent = S.coins;
  $('water').textContent = S.water;
  $('soundBtn').innerHTML = icon(S.settings.sound ? 'volume' : 'volume-mute');
  $('soundBtn').setAttribute('aria-pressed', S.settings.sound);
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
           <div class="empty"><small>Tap a task to count your sessions on it.</small></div>`
        : `<div class="empty"><canvas data-mochi="calm"></canvas>No tasks yet.<br>Write one tiny thing to start.</div>`);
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
      ${top.length ? top.map(([s, m]) => `<div class="meter"><span>${esc(s)}</span><span class="bar"><i style="width:${m / top[0][1] * 100}%"></i></span><span>${hm(m)}</span></div>`).join('') : '<div class="empty">Finish a session and it shows here.</div>'}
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
        <span class="grow">${s.name}<small>${s.need[4]} water to bloom · gives ${s.pay} coins</small><small>You have ${S.seeds[id] || 0}</small></span>
        <button class="btn yellow small" data-seed="${id}" ${S.coins < (s.price || 15) ? 'disabled' : ''}>${icon('coins')} ${s.price || 15}</button></div>`).join('')}
      <h3>Decorations</h3>${Object.entries(R.DECOR).map(([id, d]) => `<div class="item"><span class="grow">${d.name}</span>
        <button class="btn ${S.decor[id] ? 'green' : 'yellow'} small" data-decor="${id}" ${S.decor[id] || S.coins < d.price ? 'disabled' : ''}>${S.decor[id] ? `${icon('check')} Placed` : `${icon('coins')} ${d.price}`}</button></div>`).join('')}`;
  },
};

function renderBook() {
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  // Keep what is being typed when the page is redrawn.
  const input = $('tabBody').querySelector('input[name=text]');
  const draft = input?.value, typing = input && document.activeElement === input;
  $('tabBody').innerHTML = views[tab]();
  paintSprites($('tabBody'));
  const again = $('tabBody').querySelector('input[name=text]');
  if (again && draft) again.value = draft;
  if (again && typing) again.focus();
}

/* ── sheets ── */
function openSheet(html) {
  $('sheet').innerHTML = html;
  $('modal').hidden = false;
  paintSprites($('sheet'));
  $('sheet').querySelector('button, input')?.focus();
}
const closeSheet = () => { $('modal').hidden = true; };

function celebrate(minutes, got) {
  openSheet(`<h2 style="justify-content:center">You did it!</h2>
    <canvas data-mochi="happy"></canvas>
    <div>${minutes} minutes of focus</div>
    <div class="row"><span class="chip drop">${icon('drop')}+${got.water} water</span><span class="chip coin">${icon('coins')}+${got.coins} coins</span></div>
    <div class="row"><button class="btn blue" data-go-water>${icon('drop', 21)} Water my trees</button><button class="btn ghost" data-close>Later</button></div>`);
}

function settings(message = '') {
  const f = (k, label, min, max) => `<label class="field">${label}<input type="number" name="${k}" min="${min}" max="${max}" value="${S.settings[k]}" required></label>`;
  openSheet(`<h2 style="justify-content:center">${icon('settings-gear', 21)} Settings</h2>
    <form id="settingsForm" style="display:contents">
      ${f('focus', 'Focus minutes', 1, 180)}${f('short', 'Short break', 1, 60)}${f('long', 'Long break', 1, 90)}${f('goal', 'Daily goal (minutes)', 10, 900)}
      <label class="field">Start breaks by itself<input type="checkbox" name="autoBreak" ${S.settings.autoBreak ? 'checked' : ''}></label>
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
  renderStatus(); renderTimer(); renderChoices(); renderPlots(); renderInspector(); renderBook(); drawGarden();
}

/* ── events ── */
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('modal')) closeSheet(); return; }
  const d = b.dataset;
  if (b.id === 'startBtn') startPause();
  else if (b.id === 'resetBtn') { setMode(S.timer.mode); chirp(SOUND.tap); }
  else if (b.id === 'skipBtn') setMode(S.timer.mode === 'focus' ? 'short' : 'focus');
  else if (b.id === 'soundBtn') { S.settings.sound = !S.settings.sound; save(); renderStatus(); chirp(SOUND.tap); }
  else if (b.id === 'settingsBtn') settings();
  else if (d.mode) setMode(d.mode);
  else if (d.len) {
    if ((running() || S.timer.left != null) && S.timer.mode === 'focus') { toast('Reset the timer to change its length', 'timer'); return; }
    S.settings.focus = +d.len; setMode('focus'); renderChoices();
  }
  else if (d.subject) { S.subject = d.subject; save(); renderChoices(); }
  else if (d.subjectAdd !== undefined) openSheet(`<h2 style="justify-content:center">New subject</h2><form id="subjectForm" style="display:contents"><label class="field"><input type="text" name="name" maxlength="20" required aria-label="Subject name"></label><div class="row"><button class="btn green">Add</button><button type="button" class="btn ghost" data-close>Cancel</button></div></form>`);
  else if (d.plot !== undefined) { selected = +d.plot; chirp(SOUND.tap); renderPlots(); renderInspector(); drawGarden(); }
  else if (d.act) act(d.act);
  else if (d.plant) { if (R.plant(S, selected, d.plant)) { chirp(SOUND.water); toast(`${R.SPECIES[d.plant].name} planted`, 'sprout'); badges(); save(); renderAll(); } }
  else if (d.tab) { tab = d.tab; renderBook(); }
  else if (d.tabGo) { tab = d.tabGo; renderBook(); $('tabs').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  else if (d.tick) {
    const t = S.tasks.find(x => x.id === d.tick);
    t.done = !t.done; t.doneDay = t.done ? R.dayKey() : null;
    chirp(t.done ? SOUND.coin : SOUND.tap); save(); renderAll();
  }
  else if (d.focusTask) { S.activeTask = S.activeTask === d.focusTask ? null : d.focusTask; save(); renderBook(); }
  else if (d.del) { S.tasks = S.tasks.filter(x => x.id !== d.del); save(); renderBook(); }
  else if (d.claim) { const c = R.claimQuest(S, d.claim, R.dayKey()); if (c) { chirp(SOUND.coin); toast(`Quest done +${c} coins`, 'coins'); burstAt(b, 30); save(); renderAll(); } }
  else if (d.seed) { if (R.buySeed(S, d.seed)) { chirp(SOUND.coin); toast(`${R.SPECIES[d.seed].name} seed is yours`, 'bag'); save(); renderAll(); } }
  else if (d.decor) { if (R.buyDecor(S, d.decor)) { chirp(SOUND.done); toast(`${R.DECOR[d.decor].name} added to your garden`, 'sparkles'); save(); renderAll(); } }
  else if (d.close !== undefined) closeSheet();
  else if (d.goWater !== undefined) { closeSheet(); $('garden').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else if (d.export !== undefined) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
    a.download = `sip-and-sprout-${R.dayKey()}.json`;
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
  } catch { settings('That file is not a Sip & Sprout backup.'); }
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(e.target);
  if (e.target.id === 'addTask') {
    const text = String(data.get('text')).trim();
    if (!text) return;
    const t = { id: Date.now().toString(36), text, done: false, doneDay: null, pomos: 0 };
    S.tasks.push(t); S.activeTask ||= t.id;
    e.target.reset(); save(); renderBook(); $('tabBody').querySelector('input[name=text]').focus(); chirp(SOUND.tap);
  } else if (e.target.id === 'settingsForm') {
    for (const k of ['focus', 'short', 'long', 'goal']) S.settings[k] = Math.round(+data.get(k));
    S.settings.autoBreak = data.has('autoBreak');
    save(); closeSheet(); renderAll(); toast('Saved', 'check');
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

/* ── doodles on the paper ── */
[
  ['y = a(x − p)² + q', 1, 90], ['sin 60° = √3/2', 86, 12], ['E = mc²', 4, 74], ['∫ x dx = x²/2 + C', 76, 92], ['a² + b² = c²', 38, 95],
  ['If + S + were', 88, 52], ['XX ──╳── XY', 3, 93], ['(1) (2) (3)', 92, 76], ['π ≈ 3.14159', 30, 8],
].forEach(([t, x, y]) => $('paper').insertAdjacentHTML('beforeend', `<span style="left:${x}%;top:${y}%">${t}</span>`));
[['1\nH', 95, 30, '#ffb7d5'], ['3\nLi', 1, 52, '#9ad9a5'], ['11\nNa', 95, 40, '#8cc8f5'], ['12\nMg', 1, 62, '#8cc8f5']]
  .forEach(([t, x, y, c]) => $('paper').insertAdjacentHTML('beforeend', `<span class="tile" style="left:${x}%;top:${y}%;color:${c}">${t}</span>`));

/* ── start ── */
const fav = document.createElement('link');
fav.rel = 'icon'; fav.href = A.paintFavicon();
document.head.append(fav);

badges();
renderClock();
renderAll();
if (running() && left() <= 0) finish();

// One slow heartbeat drives the timer and all the pixel animation.
setInterval(() => {
  frame++;
  if (running() && left() <= 0) finish();
  renderTimer();
  drawGarden();
  if (frame % 8 === 0) renderClock();
  if (frame % 240 === 0) { renderStatus(); renderBook(); }
}, 140);
