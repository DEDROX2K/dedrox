import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';

test('a finished session gives water and coins', () => {
  const s = R.newState();
  R.completeFocus(s, 25, new Date(2026, 0, 2, 10).getTime());
  assert.equal(s.water, 25);
  assert.equal(s.coins, 35);
  assert.equal(R.minutesOn(s, '2026-01-02'), 25);
});

test('watering grows a tree one step at a time and never overspends', () => {
  const s = R.newState();
  s.water = 25;
  assert.deepEqual(R.waterTree(s, 1), { used: 10, grew: true, stage: 1 });
  assert.equal(s.water, 15);
  R.waterTree(s, 1);
  assert.equal(s.water, 0);
  assert.equal(R.waterTree(s, 1), null);
});

test('a grown tree pays once per fruit', () => {
  const s = R.newState();
  s.plots[1].tree.water = 130;
  assert.equal(R.harvest(s, 1), 12);
  assert.equal(R.harvest(s, 1), 0);
  s.plots[1].tree.water += R.FRUIT_EVERY;
  assert.equal(R.fruitReady(s.plots[1].tree), 1);
});

test('shop refuses what you cannot pay for', () => {
  const s = R.newState();
  assert.equal(R.buySeed(s, 'moon'), false);
  assert.equal(R.unlockPlot(s, 3), false);
  assert.equal(s.coins, 30);
  assert.equal(R.plant(s, 0, 'sakura'), true);
  assert.equal(s.seeds.sakura, 1);
});

test('streak counts back over month ends and survives a quiet today', () => {
  const s = R.newState();
  for (const d of [30, 31, 32]) R.completeFocus(s, 25, new Date(2026, 0, d, 9).getTime());
  assert.equal(R.streak(s, '2026-02-01'), 3);
  assert.equal(R.streak(s, '2026-02-02'), 3);
  assert.equal(R.streak(s, '2026-02-03'), 0);
});

test('levels and broken saves', () => {
  assert.equal(R.level(0).n, 1);
  assert.equal(R.level(50).n, 2);
  assert.equal(R.restore({ v: 1, plots: [{ open: true, tree: { species: 'nope' } }] }).plots[0].tree, null);
  assert.equal(R.restore('junk').coins, 30);
});
