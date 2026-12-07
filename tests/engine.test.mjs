// TDD tests for the puzzle engine — run with: node --test tests/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, createGame, objective } from '../game/src/engine.js';
import { ITEMS, OBJECTIVES } from '../game/src/data.js';

function solveToLampRoom() {
  const s = createGame();
  act(s, { type: 'hotspot', id: 'mantel' }); // matches
  act(s, { type: 'hotspot', id: 'shelf' }); // oil
  act(s, { type: 'hotspot', id: 'note' });
  act(s, { type: 'hotspot', id: 'drawer' });
  act(s, { type: 'hotspot', id: 'drawer-key' });
  // cellar: chest 3-1-7, take the spare wick
  act(s, { type: 'exit', to: 'cellar' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial2' });
  for (let i = 0; i < 7; i += 1) act(s, { type: 'hotspot', id: 'dial3' });
  assert.equal(s.flags.chestOpen, true);
  act(s, { type: 'hotspot', id: 'wick-chest' });
  assert.ok(s.inventory.includes('wick'));
  act(s, { type: 'exit', to: 'cottage' });
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'hotspot', id: 'crank-ground' });
  act(s, { type: 'hotspot', id: 'cloth-fence' });
  act(s, { type: 'inventory', item: 'key' });
  act(s, { type: 'hotspot', id: 'gate' });
  act(s, { type: 'inventory', item: 'oil' });
  act(s, { type: 'hotspot', id: 'lighthouse-door' });
  act(s, { type: 'hotspot', id: 'lighthouse-door' }); // enter
  return s;
}

function lightLamp(s) {
  act(s, { type: 'inventory', item: 'wick' });
  let r = act(s, { type: 'hotspot', id: 'lamp' });
  assert.equal(s.flags.wickFitted, true);
  act(s, { type: 'inventory', item: 'oil' });
  r = act(s, { type: 'hotspot', id: 'lamp' });
  assert.equal(s.flags.lampOiled, true);
  act(s, { type: 'inventory', item: 'matches' });
  r = act(s, { type: 'hotspot', id: 'lamp' });
  assert.equal(s.flags.lampLit, true);
  return r;
}

test('full solve chain reaches the win state', () => {
  const s = solveToLampRoom();
  assert.equal(s.scene, 'lighthouse');
  lightLamp(s);
  // combine cloth + oil -> oiled cloth
  act(s, { type: 'inventory', item: 'cloth' });
  act(s, { type: 'inventory', item: 'oil' });
  assert.ok(s.inventory.includes('oiledCloth'), 'combine should make oiled cloth');
  assert.ok(!s.inventory.includes('cloth'), 'cloth consumed by combine');
  assert.ok(s.inventory.includes('oil'), 'oil can is reusable — combining must not consume it');
  // clean lens
  act(s, { type: 'inventory', item: 'oiledCloth' });
  act(s, { type: 'hotspot', id: 'lens' });
  assert.equal(s.flags.lensClean, true);
  // crank the beam -> win
  act(s, { type: 'inventory', item: 'crank' });
  act(s, { type: 'hotspot', id: 'lens' });
  assert.equal(s.flags.won, true);
  assert.equal(s.won, true);
  assert.ok(s.winClicks > 0);
});

test('matches before oil is refused with a sensible line', () => {
  const s = solveToLampRoom();
  act(s, { type: 'inventory', item: 'matches' });
  const r = act(s, { type: 'hotspot', id: 'lamp' });
  assert.equal(s.flags.lampLit, false);
  assert.match(r.lines[0], /wick|oil/i);
});

test('lamp needs the wick before oil', () => {
  const s = createGame();
  act(s, { type: 'hotspot', id: 'mantel' });
  act(s, { type: 'hotspot', id: 'shelf' });
  act(s, { type: 'hotspot', id: 'note' });
  act(s, { type: 'hotspot', id: 'drawer' });
  act(s, { type: 'hotspot', id: 'drawer-key' });
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'inventory', item: 'key' });
  act(s, { type: 'hotspot', id: 'gate' });
  act(s, { type: 'inventory', item: 'oil' });
  act(s, { type: 'hotspot', id: 'lighthouse-door' });
  act(s, { type: 'hotspot', id: 'lighthouse-door' });
  // oil without the wick is refused
  act(s, { type: 'inventory', item: 'oil' });
  let r = act(s, { type: 'hotspot', id: 'lamp' });
  assert.equal(s.flags.lampOiled, false);
  assert.match(r.lines[0], /wick/i);
});

test('gull remembers what you did', () => {
  const s = createGame();
  let r = act(s, { type: 'exit', to: 'path' });
  r = act(s, { type: 'hotspot', id: 'gull' });
  assert.match(r.lines[0], /seen keepers fail before/i);
  act(s, { type: 'exit', to: 'cottage' });
  act(s, { type: 'hotspot', id: 'mantel' });
  act(s, { type: 'exit', to: 'path' });
  r = act(s, { type: 'hotspot', id: 'gull' });
  assert.match(r.lines[0], /matches/i);
  act(s, { type: 'exit', to: 'cottage' });
  act(s, { type: 'hotspot', id: 'shelf' });
  act(s, { type: 'exit', to: 'path' });
  r = act(s, { type: 'hotspot', id: 'gull' });
  assert.match(r.lines[0], /oil can/i);
});

test('chest opens only on 3-1-7', () => {
  const s = createGame();
  act(s, { type: 'exit', to: 'cellar' });
  act(s, { type: 'hotspot', id: 'dial1' });
  assert.equal(s.flags.chestOpen, false);
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial2' });
  for (let i = 0; i < 7; i += 1) act(s, { type: 'hotspot', id: 'dial3' });
  assert.equal(s.flags.chestOpen, true);
  const r = act(s, { type: 'hotspot', id: 'wick-chest' });
  assert.ok(s.inventory.includes('wick'));
  assert.match(r.lines[0], /Spare Wick/i);
});

test('dry cloth on lens is refused; crank before clean is refused', () => {
  const s = solveToLampRoom();
  lightLamp(s);
  act(s, { type: 'inventory', item: 'cloth' });
  let r = act(s, { type: 'hotspot', id: 'lens' });
  assert.equal(s.flags.lensClean, false);
  assert.match(r.lines[0], /smears|oil/i);
  act(s, { type: 'inventory', item: 'crank' });
  r = act(s, { type: 'hotspot', id: 'lens' });
  assert.equal(s.flags.crankUsed, false);
  assert.match(r.lines[0], /Clean it first/i);
});

test('gate needs the key; door needs oil; wrong items answer in fiction', () => {
  const s = createGame();
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'inventory', item: 'matches' }); // not held yet -> no-op
  act(s, { type: 'hotspot', id: 'gate' });
  assert.equal(s.flags.gateUnlocked, false);
  // go back, get key, unlock
  act(s, { type: 'exit', to: 'cottage' });
  act(s, { type: 'hotspot', id: 'drawer' });
  act(s, { type: 'hotspot', id: 'drawer-key' });
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'inventory', item: 'key' });
  const r = act(s, { type: 'hotspot', id: 'gate' });
  assert.equal(s.flags.gateUnlocked, true);
  assert.match(r.lines[0], /swings open/i);
  // key is consumed
  assert.ok(!s.inventory.includes('key'));
  // door: oil on gate is a sensible refusal
  act(s, { type: 'hotspot', id: 'shelf' }); // not in this scene -> no-op
  act(s, { type: 'exit', to: 'cottage' });
  act(s, { type: 'hotspot', id: 'shelf' });
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'inventory', item: 'oil' });
  const r2 = act(s, { type: 'hotspot', id: 'gate' });
  assert.match(r2.lines[0], /locked/i);
});

test('drawer key is hidden until the drawer opens', () => {
  const s = createGame();
  const r = act(s, { type: 'hotspot', id: 'drawer-key' });
  assert.deepEqual(r.lines, []);
  assert.ok(!s.inventory.includes('key'));
});

test('objective says crank once the lens is clean, not "lens is grimed"', () => {
  const s = solveToLampRoom();
  lightLamp(s);
  assert.equal(objective(s), 5);
  act(s, { type: 'inventory', item: 'cloth' });
  act(s, { type: 'inventory', item: 'oil' });
  act(s, { type: 'inventory', item: 'oiledCloth' });
  act(s, { type: 'hotspot', id: 'lens' });
  assert.equal(s.flags.lensClean, true);
  assert.equal(objective(s), 6);
  assert.match(OBJECTIVES[objective(s)], /Crank the beam/i);
});

test('objective advances through the chain', () => {
  const s = createGame();
  assert.equal(objective(s), 0);
  act(s, { type: 'hotspot', id: 'note' });
  assert.equal(objective(s), 1);
  act(s, { type: 'hotspot', id: 'drawer' });
  act(s, { type: 'hotspot', id: 'drawer-key' });
  assert.equal(objective(s), 2);
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'inventory', item: 'key' });
  act(s, { type: 'hotspot', id: 'gate' });
  assert.equal(objective(s), 3);
});

test('combining early is not a dead end: oil survives for door and lamp', () => {
  const s = createGame();
  act(s, { type: 'hotspot', id: 'mantel' });
  act(s, { type: 'hotspot', id: 'shelf' });
  act(s, { type: 'hotspot', id: 'drawer' });
  act(s, { type: 'hotspot', id: 'drawer-key' });
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'hotspot', id: 'cloth-fence' });
  // combine FIRST, before the door or the lamp ever see oil
  act(s, { type: 'inventory', item: 'cloth' });
  act(s, { type: 'inventory', item: 'oil' });
  assert.ok(s.inventory.includes('oil'), 'oil must survive the combine');
  act(s, { type: 'inventory', item: 'key' });
  act(s, { type: 'hotspot', id: 'gate' });
  act(s, { type: 'inventory', item: 'oil' });
  const r = act(s, { type: 'hotspot', id: 'lighthouse-door' });
  assert.equal(s.flags.doorOiled, true);
});

test('every item has a name and the inventory never duplicates', () => {
  const s = createGame();
  act(s, { type: 'hotspot', id: 'mantel' });
  act(s, { type: 'hotspot', id: 'mantel' });
  assert.deepEqual(s.inventory, ['matches']);
  for (const item of Object.values(ITEMS)) assert.ok(item.name.length > 0);
});
