import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
import { generate, path, walkable, W, H } from '../js/forest.js';

const on = (s, day, minutes = 25, hour = 10) => R.completeFocus(s, minutes, new Date(2026, 0, day, hour).getTime());
const count = (map, kind) => map.flat().filter(k => k === kind).length;

test('a finished session is recorded and adds trees', () => {
  const s = R.newState();
  assert.ok(on(s, 2).trees > 0);
  assert.equal(R.minutesOn(s, '2026-01-02'), 25);
});

test('the forest grows with study and is the same each time', () => {
  const s = R.newState();
  const before = generate(s, 0, '2026-01-02');
  on(s, 2, 90);
  const after = generate(s, 0, '2026-01-02');
  assert.equal(count(after, 'tree') + count(after, 'pine'), R.treeCount(90, 0));
  assert.ok(count(after, 'tree') > count(before, 'tree'));
  assert.deepEqual(after, generate(s, 0, '2026-01-02'));
});

test('open tasks leave rocks and finished ones leave flowers', () => {
  const s = R.newState();
  const rocks = count(generate(s, 0, '2026-01-02'), 'rock');
  s.tasks = [{ id: 'a', done: false }, { id: 'b', done: true }];
  const map = generate(s, 0, '2026-01-02');
  assert.equal(count(map, 'rock'), rocks + 1);
  assert.equal(count(map, 'flower'), 2);
});

test('condition dries out when you stay away', () => {
  const s = R.newState();
  assert.equal(R.condition(s, '2026-01-10'), 'healthy');
  for (const d of [1, 2, 3]) on(s, d);
  assert.equal(R.condition(s, '2026-01-03'), 'thriving');
  assert.equal(R.condition(s, '2026-01-06'), 'thirsty');
  assert.equal(R.condition(s, '2026-01-09'), 'dry');
});

test('pets unlock from history and are counted when met', () => {
  const s = R.newState();
  assert.deepEqual(R.unlockedPets(s), ['rabbit']);
  for (const d of [1, 2, 3]) on(s, d, 25, 23);
  assert.ok(['butterfly', 'duck', 'fish', 'ghost'].every(k => R.unlockedPets(s).includes(k)));
  assert.equal(R.longestStreak(s), 3);
  assert.equal(R.meet(s, 'rabbit'), true);
  assert.equal(R.meet(s, 'rabbit'), false);
  assert.equal(R.meet(s, 'dragon'), false);
});

test('walking goes round rocks and water', () => {
  const map = generate(R.newState(), 0, '2026-01-02');
  const from = { x: W >> 1, y: H >> 1 };
  const way = path(map, from, { x: from.x + 2, y: from.y });
  assert.ok(way.length >= 2);
  assert.ok(way.every(c => walkable(map, c.x, c.y)));
  assert.deepEqual(path(map, from, { x: -1, y: 0 }), []);
});

test('streak counts back over month ends and survives a quiet today', () => {
  const s = R.newState();
  for (const d of [30, 31, 32]) on(s, d);
  assert.equal(R.streak(s, '2026-02-01'), 3);
  assert.equal(R.streak(s, '2026-02-02'), 3);
  assert.equal(R.streak(s, '2026-02-03'), 0);
});

test('levels, and old saves from the garden still load', () => {
  assert.equal(R.level(50).n, 2);
  const s = R.restore({ v: 1, coins: 90, plots: [], totalMinutes: 40 });
  assert.equal(s.totalMinutes, 40);
  assert.equal(s.coins, undefined);
  assert.equal(R.restore('junk').totalMinutes, 0);
});
