// The Last Light — a point-and-click adventure.
// Pure game data: scenes, hotspots, items, dialogue. No DOM, no canvas here,
// so the puzzle engine can be unit-tested in Node.

export const ITEMS = {
  matches: { id: 'matches', name: 'Matches', blurb: 'A box of dry matches.' },
  oil: { id: 'oil', name: 'Oil Can', blurb: 'Lamp oil. Heavy, full.' },
  key: { id: 'key', name: 'Brass Key', blurb: 'A heavy brass key, sea-green at the edges.' },
  crank: { id: 'crank', name: 'Crank Handle', blurb: 'The lens crank handle, dropped in the grass.' },
  cloth: { id: 'cloth', name: 'Lens Cloth', blurb: 'A soft cloth, stiff with salt.' },
  oiledCloth: { id: 'oiledCloth', name: 'Oiled Cloth', blurb: 'Cloth damp with lamp oil — good for glass.' },
  wick: { id: 'wick', name: 'Spare Wick', blurb: 'A fresh lamp wick, still stiff with new cotton.' },
};

export const SCENES = {
  cottage: {
    id: 'cottage',
    name: "Keeper's Cottage",
    exits: [
      { id: 'exit-path', label: 'Cliff Path', to: 'path', x: 1120, y: 300, w: 120, h: 260 },
      { id: 'exit-cellar', label: 'Cellar Door', to: 'cellar', x: 60, y: 470, w: 120, h: 90 },
    ],
  },
  cellar: {
    id: 'cellar',
    name: 'Cellar',
    exits: [{ id: 'exit-cottage2', label: 'Up to Cottage', to: 'cottage', x: 1120, y: 300, w: 120, h: 260 }],
  },
  path: {
    id: 'path',
    name: 'Cliff Path',
    exits: [
      { id: 'exit-cottage', label: "Back to Cottage", to: 'cottage', x: 20, y: 300, w: 110, h: 260 },
    ],
  },
  lighthouse: {
    id: 'lighthouse',
    name: 'Lamp Room',
    exits: [{ id: 'exit-path2', label: 'Back Outside', to: 'path', x: 20, y: 300, w: 110, h: 260 }],
  },
};

// The cellar chest combination, from the keeper's note: the lamp was first
// lit on the 3rd day of the 1st month, in the 7th year of the keeper's watch.
export const CHEST_CODE = [3, 1, 7];

// Hotspot definitions. Each hotspot: id, scene, rect (logical 1280x720, scene area
// is y 64..600), label, visible(state), and either take (item id) or examine text,
// or a custom onClick / onUse handled by the engine via `kind`.
export const HOTSPOTS = [
  // ---- Cottage ----
  {
    id: 'mantel', scene: 'cottage', x: 150, y: 150, w: 170, h: 90, label: 'Mantel',
    kind: 'take', item: 'matches', takenFlag: 'tookMatches',
    examine: 'A stone mantel. A box of matches sits beside a cold candle.',
    takeText: 'Picked up the Matches. Dry — good.',
  },
  {
    id: 'shelf', scene: 'cottage', x: 560, y: 120, w: 150, h: 100, label: 'Oil Shelf',
    kind: 'take', item: 'oil', takenFlag: 'tookOil',
    examine: 'The oil shelf. One can left, full to the brim.',
    takeText: 'Picked up the Oil Can. Lamp oil — the lamp will drink this.',
  },
  {
    id: 'note', scene: 'cottage', x: 700, y: 330, w: 130, h: 80, label: "Keeper's Note",
    kind: 'read', flag: 'readNote',
    examine: 'A note in your own hand: “Lamp dark. Needs OIL, then a SPARK. Lens salt-grimed — clean it with an OILED cloth, then CRANK the beam. Spare wick in the cellar chest — the lock is three numbers: the day the lamp was first lit, 3rd day, 1st month, 7th year of my watch. — M.”',
    takeText: 'You read the note again. Oil, spark, clean lens, crank the beam — and the spare wick is in the cellar chest, lock 3-1-7.',
  },
  {
    id: 'drawer', scene: 'cottage', x: 880, y: 380, w: 150, h: 110, label: 'Desk Drawer',
    kind: 'drawer',
    examine: 'The desk drawer sticks. Something brass glints inside.',
  },
  {
    id: 'drawer-key', scene: 'cottage', x: 900, y: 400, w: 110, h: 70, label: 'Brass Key',
    kind: 'take', item: 'key', takenFlag: 'tookKey',
    visible: (s) => s.flags.drawerOpen && !s.flags.tookKey,
    examine: 'A heavy brass key. It fits the iron gate, if the storm has not swollen it shut.',
    takeText: 'Picked up the Brass Key.',
  },
  {
    id: 'window-cottage', scene: 'cottage', x: 1050, y: 130, w: 130, h: 140, label: 'Rainy Window',
    kind: 'examine',
    examine: 'Rain hammers the glass. Out there the lighthouse stands dark — and the ships keep coming.',
  },
  {
    id: 'fireplace', scene: 'cottage', x: 330, y: 380, w: 170, h: 150, label: 'Cold Fireplace',
    kind: 'examine',
    examine: 'The fire is out. You let it die when the lamp did — no point warming a house while ships go blind.',
  },
  // ---- Cellar ----
  {
    id: 'chest', scene: 'cellar', x: 520, y: 360, w: 240, h: 160, label: 'Sea Chest',
    kind: 'chest',
    examine: 'A sea chest, banded in brass. A combination lock holds it shut — three dials.',
  },
  {
    id: 'dial1', scene: 'cellar', x: 560, y: 400, w: 50, h: 50, label: 'First Dial',
    kind: 'dial', dial: 0,
    examine: 'The first dial of the chest lock. Click to turn it.',
  },
  {
    id: 'dial2', scene: 'cellar', x: 620, y: 400, w: 50, h: 50, label: 'Second Dial',
    kind: 'dial', dial: 1,
    examine: 'The second dial of the chest lock. Click to turn it.',
  },
  {
    id: 'dial3', scene: 'cellar', x: 680, y: 400, w: 50, h: 50, label: 'Third Dial',
    kind: 'dial', dial: 2,
    examine: 'The third dial of the chest lock. Click to turn it.',
  },
  {
    id: 'wick-chest', scene: 'cellar', x: 600, y: 380, w: 80, h: 60, label: 'Spare Wick',
    kind: 'take', item: 'wick', takenFlag: 'tookWick',
    visible: (s) => s.flags.chestOpen && !s.flags.tookWick,
    examine: 'A spare lamp wick, still stiff with new cotton.',
    takeText: 'Picked up the Spare Wick. The lamp will hold a flame again.',
  },
  {
    id: 'barrels', scene: 'cellar', x: 150, y: 380, w: 180, h: 140, label: 'Barrels',
    kind: 'examine',
    examine: 'Barrels of rainwater and salt pork. The keeper lived off the sea and the rain.',
  },
  {
    id: 'cobweb', scene: 'cellar', x: 950, y: 120, w: 150, h: 100, label: 'Cobweb',
    kind: 'examine',
    examine: 'A cobweb, thick as sailcloth. Nothing has disturbed this cellar in years — except you.',
  },
  // ---- Cliff Path ----
  {
    id: 'gate', scene: 'path', x: 560, y: 180, w: 180, h: 280, label: 'Iron Gate',
    kind: 'gate',
    examine: 'The iron gate to the lighthouse yard. Locked. The keyhole is crusted with salt.',
  },
  {
    id: 'crank-ground', scene: 'path', x: 330, y: 480, w: 120, h: 60, label: 'Crank Handle',
    kind: 'take', item: 'crank', takenFlag: 'tookCrank',
    examine: 'The lens crank handle, dropped in the wet grass and half-buried.',
    takeText: 'Picked up the Crank Handle. The lens will not turn without this.',
  },
  {
    id: 'cloth-fence', scene: 'path', x: 830, y: 300, w: 110, h: 90, label: 'Lens Cloth',
    kind: 'take', item: 'cloth', takenFlag: 'tookCloth',
    examine: 'Your lens cloth, snagged on the fence and stiff with salt spray.',
    takeText: 'Picked up the Lens Cloth.',
  },
  {
    id: 'sea', scene: 'path', x: 60, y: 120, w: 220, h: 160, label: 'The Sea',
    kind: 'examine',
    examine: 'Black water, white teeth. Somewhere out there a ship is feeling for the light that is not there.',
  },
  {
    id: 'lighthouse-door', scene: 'path', x: 1130, y: 250, w: 130, h: 300, label: 'Lighthouse Door',
    kind: 'door',
    visible: (s) => s.flags.gateUnlocked,
    examine: 'The lighthouse door. Swollen and rusted shut — it will not move without oil.',
  },
  {
    id: 'gull', scene: 'path', x: 960, y: 470, w: 90, h: 60, label: 'Gull',
    kind: 'gull',
    examine: 'A gull hunched against the wind, glaring at you. It has seen keepers fail before.',
  },
  // ---- Lighthouse lamp room ----
  {
    id: 'lamp', scene: 'lighthouse', x: 540, y: 290, w: 200, h: 120, label: 'The Lamp',
    kind: 'lamp',
    examine: 'The great lamp, cold and dark. Its brass is dull; the wick is dry.',
  },
  {
    id: 'lens', scene: 'lighthouse', x: 520, y: 130, w: 240, h: 150, label: 'The Lens',
    kind: 'lens',
    examine: 'The Fresnel lens, filmed with salt. Light through this would scatter like a candle in fog.',
  },
  {
    id: 'logbook', scene: 'lighthouse', x: 150, y: 420, w: 140, h: 90, label: 'Logbook',
    kind: 'examine',
    examine: 'The logbook, last entry in your hand: “Storm rising. Lamp dark. If the light fails, the Grey Gull fails with it.”',
  },
  {
    id: 'stairs', scene: 'lighthouse', x: 980, y: 380, w: 180, h: 180, label: 'Spiral Stairs',
    kind: 'examine',
    examine: 'The spiral stairs wind down into the dark tower. You have climbed them a thousand nights.',
  },
  {
    id: 'storm-window', scene: 'lighthouse', x: 100, y: 140, w: 150, h: 160, label: 'Storm Window',
    kind: 'examine',
    examine: 'Lightning walks the horizon. Dawn is hours away — the ships cannot wait for it.',
  },
];

// Wrong-combination responses: itemId -> hotspotId -> line. Fallback is generic.
export const WRONG_USE = {
  'matches:lamp': 'The wick is dry as bone. A spark alone will not catch — the lamp needs oil first.',
  'matches:door': 'You strike a match against the rust. Nothing. The door needs oil, not fire.',
  'matches:gate': 'A match will not pick a lock.',
  'matches:lens': 'Waving a flame at the lens only fogs it more.',
  'key:door': 'The door is not locked — it is rusted shut. A key will not help.',
  'key:lamp': 'There is no keyhole on the lamp.',
  'key:lens': 'The lens has no lock.',
  'oil:gate': 'The gate is not rusted — it is locked. Oil will not turn a keyhole.',
  'oil:lens': 'Pouring oil straight on the lens would only smear it. Put oil on the cloth first.',
  'crank:lamp': 'The crank fits the lens mechanism, not the lamp.',
  'crank:lens': 'The lens is too grimed — the crank strains and slips. Clean it first.',
  'crank:door': 'The door needs oil, not leverage.',
  'crank:gate': 'The gate needs its key.',
  'cloth:lamp': 'Wiping the lamp with a dry, salty cloth does nothing.',
  'cloth:lens': 'The dry cloth just smears the salt around. It needs oil on it first.',
  'oiledCloth:lamp': 'The lamp is brass, not glass — the cloth belongs on the lens.',
  'oiledCloth:door': 'The door needs oil poured on its hinges, not a wiped cloth.',
  'oiledCloth:gate': 'The gate needs its key.',
  'key:drawer': 'The drawer is already open — the key was inside it.',
  'oil:drawer': 'The drawer is open already.',
  'wick:lamp': 'The wick is already fitted.',
  'wick:lens': 'The lens needs a cloth, not a wick.',
  'wick:gate': 'The gate needs its key.',
  'wick:door': 'The door needs oil on its hinges.',
  'oil:lamp': 'You pour oil in, but the wick is burnt to a stub — it will not hold a flame. The spare wick is in the cellar chest.',
};

export const COMBINES = {
  // itemA + itemB (either order) -> result
  'cloth+oil': {
    result: 'oiledCloth',
    // the oil can is reusable — only the cloth is consumed, so combining early
    // can never strand the player without oil for the door or the lamp.
    consumes: ['cloth'],
    text: 'You damp the cloth with lamp oil. Now it will cut through the salt on the lens.',
    requires: (s) => s.inventory.includes('cloth') && s.inventory.includes('oil'),
  },
};

export const OBJECTIVES = [
  'Relight the lamp before dawn.',
  'The note says: oil, then a spark — and the lens must be cleaned and cranked.',
  'Unlock the iron gate to the lighthouse yard.',
  'The lighthouse door is rusted shut. Oil its hinges.',
  'Inside: oil the lamp, then light it with a match.',
  'The lens is grimed. Clean it with an oiled cloth, then crank the beam.',
  'The lens shines. Crank the beam — throw the light!',
  'The light is back — the ships are safe.',
];

export function objectiveIndex(s) {
  if (s.flags.won) return 7;
  if (s.flags.lampLit && s.flags.lensClean) return 6;
  if (s.flags.lampLit) return 5;
  if (s.scene === 'lighthouse') return 4;
  if (s.flags.gateUnlocked) return 3;
  if (s.flags.tookKey) return 2;
  if (s.flags.readNote) return 1;
  return 0;
}

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) ?? null;
}

export function visibleHotspots(state) {
  return HOTSPOTS.filter((h) => h.scene === state.scene && (!h.visible || h.visible(state)));
}
