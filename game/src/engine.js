// The Last Light — puzzle engine. Pure logic, no DOM, no canvas.
// Every player action goes through `act(state, action)` and returns a list of
// log lines plus the effects it caused, so the renderer and the tests share it.

import {
  CHEST_CODE,
  COMBINES,
  SCENES,
  WRONG_USE,
  hotspotById,
  objectiveIndex,
  visibleHotspots,
} from './data.js';

export function createGame() {
  return {
    scene: 'cottage',
    inventory: [],
    selected: null,
    flags: {
      tookMatches: false, tookOil: false, tookKey: false, tookCrank: false, tookCloth: false,
      tookWick: false, wickFitted: false, chestOpen: false, dial1: 0, dial2: 0, dial3: 0,
      readNote: false, drawerOpen: false, gateUnlocked: false, doorOiled: false,
      lampOiled: false, lampLit: false, lensClean: false, crankUsed: false, won: false,
    },
    log: ['Rain on the roof. The lamp is dark, and the ships are out there.'],
    clicks: 0,
    startedAt: Date.now(),
    won: false,
    winClicks: 0,
    winSeconds: 0,
    // transient fx, consumed by the renderer each frame
    fx: { pulse: null, flash: null, banner: null, sceneFade: 0 },
    hovered: null,
    focused: null, // keyboard focus: hotspot id, exit id, or `inv:<item>`
  };
}

export function objective(state) {
  return objectiveIndex(state);
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 3) state.log.shift();
}

function has(state, item) {
  return state.inventory.includes(item);
}

function takeItem(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}

function removeItem(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selected === item) state.selected = null;
}

/** The win check: beam cranked after lamp lit and lens clean. */
function checkWin(state) {
  if (state.flags.lampLit && state.flags.lensClean && state.flags.crankUsed && !state.flags.won) {
    state.flags.won = true;
    state.won = true;
    state.winClicks = state.clicks;
    state.winSeconds = Math.round((Date.now() - state.startedAt) / 1000);
    state.fx.banner = 'THE LIGHT IS BACK';
    pushLog(state, 'The beam sweeps the sea — dawn will find the ships safe. You did it, Keeper.');
  }
}

/** Use `item` on hotspot `hot`. Returns the log lines it produced. */
export function useItemOn(state, item, hot) {
  const lines = [];
  const say = (t) => { lines.push(t); pushLog(state, t); };

  // --- gate ---
  if (hot.id === 'gate') {
    if (item === 'key') {
      if (state.flags.gateUnlocked) { say('The gate already stands open.'); return lines; }
      state.flags.gateUnlocked = true;
      removeItem(state, 'key');
      state.fx.flash = 'gate';
      say('The brass key turns with a salt-crusted grind — the gate swings open.');
      return lines;
    }
  }
  // --- lighthouse door ---
  if (hot.id === 'lighthouse-door') {
    if (item === 'oil') {
      if (state.flags.doorOiled) { say('The hinges are already oiled. Push the door.'); return lines; }
      state.flags.doorOiled = true;
      state.fx.flash = 'door';
      say('Oil seeps into the rusted hinges. The door groans — and gives.');
      return lines;
    }
  }
  // --- lamp ---
  if (hot.id === 'lamp') {
    if (item === 'wick') {
      if (state.flags.wickFitted) { say('The wick is already fitted.'); return lines; }
      state.flags.wickFitted = true;
      removeItem(state, 'wick');
      state.fx.flash = 'lamp';
      say('You fit the spare wick into the lamp. Now it will hold a flame.');
      return lines;
    }
    if (item === 'oil') {
      if (state.flags.lampOiled) { say('The lamp is already oiled.'); return lines; }
      if (!state.flags.wickFitted) { say(WRONG_USE['oil:lamp']); return lines; }
      state.flags.lampOiled = true;
      say('You pour oil into the lamp. The wick drinks it dark.');
      return lines;
    }
    if (item === 'matches') {
      if (state.flags.lampLit) { say('The lamp already burns.'); return lines; }
      if (!state.flags.wickFitted) { say('The wick is burnt to a stub — no spark will catch. Fit a spare wick first.'); return lines; }
      if (!state.flags.lampOiled) { say(WRONG_USE['matches:lamp']); return lines; }
      state.flags.lampLit = true;
      state.fx.flash = 'lamp';
      say('The match catches — the lamp flares, then settles to a dim, salt-fogged glow. The lens is still grimed.');
      return lines;
    }
  }
  // --- lens ---
  if (hot.id === 'lens') {
    if (item === 'oiledCloth') {
      if (state.flags.lensClean) { say('The lens already shines.'); return lines; }
      state.flags.lensClean = true;
      removeItem(state, 'oiledCloth');
      state.fx.flash = 'lens';
      say('The oiled cloth cuts through the salt. The lens clears — glass bright as a held breath.');
      return lines;
    }
    if (item === 'crank') {
      if (!state.flags.lensClean) { say(WRONG_USE['crank:lens']); return lines; }
      if (!state.flags.lampLit) { say('The crank turns, but there is no light to throw. Light the lamp first.'); return lines; }
      state.flags.crankUsed = true;
      removeItem(state, 'crank');
      state.fx.flash = 'beam';
      say('You fit the crank and turn. The lens wakes — and the beam sweeps out over the sea!');
      checkWin(state);
      return lines;
    }
  }
  // --- fallback: a written wrong-combination line, else generic ---
  const key = `${item}:${hot.id}`;
  if (WRONG_USE[key]) { say(WRONG_USE[key]); return lines; }
  say(`That does nothing useful here.`);
  return lines;
}

/** Combine two inventory items. */
export function combineItems(state, a, b) {
  const lines = [];
  const say = (t) => { lines.push(t); pushLog(state, t); };
  const comboKey = [a, b].sort().join('+');
  const combo = COMBINES[comboKey];
  if (combo && combo.requires(state)) {
    for (const item of combo.consumes ?? [a, b]) removeItem(state, item);
    takeItem(state, combo.result);
    state.fx.flash = 'combine';
    say(combo.text);
    return lines;
  }
  if (a === b) { say('You already hold that.'); return lines; }
  say(`Those two do not belong together.`);
  return lines;
}

/** Click a hotspot with no item selected (examine / take / special). */
function clickHotspotPlain(state, hot) {
  const lines = [];
  const say = (t) => { lines.push(t); pushLog(state, t); };
  state.fx.pulse = hot.id;

  switch (hot.kind) {
    case 'take': {
      if (state.flags[hot.takenFlag]) { say('Nothing more here.'); return lines; }
      state.flags[hot.takenFlag] = true;
      takeItem(state, hot.item);
      state.fx.flash = 'pickup';
      say(hot.takeText);
      return lines;
    }
    case 'read': {
      if (!state.flags.readNote) state.flags.readNote = true;
      say(hot.examine);
      return lines;
    }
    case 'drawer': {
      if (state.flags.drawerOpen) { say('The drawer stands open. The brass key is gone — no, wait. There it is.'); return lines; }
      state.flags.drawerOpen = true;
      state.fx.flash = 'drawer';
      say('The drawer sticks, then gives. Inside: a heavy brass key.');
      return lines;
    }
    case 'gate': {
      say(state.flags.gateUnlocked
        ? 'The gate stands open to the lighthouse yard.'
        : 'Locked fast. The keyhole is crusted with salt — it wants its brass key.');
      return lines;
    }
    case 'door': {
      if (!state.flags.gateUnlocked) { say('You cannot reach the door — the iron gate bars the yard.'); return lines; }
      if (!state.flags.doorOiled) { say('The lighthouse door is swollen and rusted shut. It needs oil on its hinges.'); return lines; }
      state.scene = 'lighthouse';
      state.selected = null;
      state.fx.sceneFade = 1;
      say('The door swings open. You climb into the lamp room.');
      return lines;
    }
    case 'gull': {
      // The gull remembers what you have done — its line changes with progress.
      if (state.flags.won) say('The gull is gone — flown out to meet the dawn.');
      else if (state.flags.lampLit) say('The gull stretches its wings toward the light. Somewhere out there, a ship will see it tonight.');
      else if (state.flags.gateUnlocked) say('The gull watches you pass the gate. It has seen keepers fail before — but never one who got this far.');
      else if (state.flags.tookOil) say('The gull pecks at the oil can, then at you. It knows what lamp oil smells like — and what a dark lamp means.');
      else if (state.flags.tookMatches) say('The gull eyes your matches. It has watched a hundred keepers strike a hundred matches — and still the lamp stays dark.');
      else say(hot.examine);
      return lines;
    }
    case 'dial': {
      const key = `dial${hot.dial + 1}`;
      state.flags[key] = (state.flags[key] + 1) % 10;
      const d = [state.flags.dial1, state.flags.dial2, state.flags.dial3];
      if (d[0] === CHEST_CODE[0] && d[1] === CHEST_CODE[1] && d[2] === CHEST_CODE[2] && !state.flags.chestOpen) {
        state.flags.chestOpen = true;
        state.fx.flash = 'chest';
        say(`The dials settle on ${d.join('-')}. The lock clicks open — inside, a spare wick.`);
      } else {
        say(`The dial turns. The lock now reads ${d.join('-')}.`);
      }
      return lines;
    }
    case 'chest': {
      if (state.flags.chestOpen) { say('The chest stands open. Inside: a spare wick, still stiff with new cotton.'); return lines; }
      const d = [state.flags.dial1, state.flags.dial2, state.flags.dial3];
      say(`A brass combination lock. Three dials, reading ${d.join('-')}. The note holds the numbers.`);
      return lines;
    }
    case 'lamp': {
      if (state.flags.lampLit) say('The lamp burns — dim through the salt-grimed lens. Clean the lens, then crank the beam.');
      else if (state.flags.lampOiled) say('The lamp is oiled and waiting. It needs a spark.');
      else if (!state.flags.wickFitted) say('The great lamp, cold and dark. Its wick is burnt to a stub — it needs a spare wick first.');
      else say(hot.examine);
      return lines;
    }
    case 'lens': {
      if (state.flags.lensClean) say('The lens shines, ready to throw the light.');
      else say(hot.examine);
      return lines;
    }
    case 'examine':
    default:
      say(hot.examine);
      return lines;
  }
}

/**
 * One player action. `action` is one of:
 *  {type:'hotspot', id}  {type:'inventory', item}  {type:'exit', to}
 * Returns {lines} — the log lines produced. Mutates state.
 */
export function act(state, action) {
  state.clicks += 1;
  state.fx.pulse = null;
  let lines = [];

  if (action.type === 'exit') {
    state.scene = action.to;
    state.selected = null;
    state.fx.sceneFade = 1;
    const name = action.to === 'cottage' ? "the cottage" : action.to === 'path' ? 'the cliff path' : 'the lamp room';
    lines = [`You step out into ${name}.`];
    pushLog(state, lines[0]);
    return { lines };
  }

  if (action.type === 'inventory') {
    const item = action.item;
    if (!has(state, item)) return { lines: [] };
    if (state.selected && state.selected !== item) {
      lines = combineItems(state, state.selected, item);
      state.selected = null;
      return { lines };
    }
    state.selected = state.selected === item ? null : item;
    return { lines: [] };
  }

  if (action.type === 'hotspot') {
    const hot = hotspotById(action.id);
    if (!hot || hot.scene !== state.scene) return { lines: [] };
    if (hot.visible && !hot.visible(state)) return { lines: [] };
    if (state.selected) {
      const item = state.selected;
      state.selected = null;
      lines = useItemOn(state, item, hot);
      return { lines };
    }
    lines = clickHotspotPlain(state, hot);
    return { lines };
  }

  return { lines: [] };
}

/** Hotspots visible right now (for render + input hit-testing). */
export function currentHotspots(state) {
  return visibleHotspots(state);
}

/** Exits of the current scene (for render + input). */
export function currentExits(state) {
  return SCENES[state.scene].exits;
}
