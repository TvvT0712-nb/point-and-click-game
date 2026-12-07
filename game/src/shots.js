// Screenshot staging: drive the real engine forward to a real game state for
// each shot, so every frame is what a short game really looks like.
//   ?shot=cover  — lamp room, lamp lit dim, lens still grimed, full inventory
//   ?shot=pickup — cottage, matches just taken, mantel hovered
//   ?shot=path   — cliff path, gate open, lighthouse door hovered
//   ?shot=win    — the win screen, beam sweeping
import { act, createGame } from './engine.js';

function solveToLampRoom() {
  const s = createGame();
  act(s, { type: 'hotspot', id: 'mantel' });
  act(s, { type: 'hotspot', id: 'shelf' });
  act(s, { type: 'hotspot', id: 'note' });
  act(s, { type: 'hotspot', id: 'drawer' });
  act(s, { type: 'hotspot', id: 'drawer-key' });
  // cellar: open the chest (3-1-7) and take the spare wick
  act(s, { type: 'exit', to: 'cellar' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial1' });
  act(s, { type: 'hotspot', id: 'dial2' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'dial3' });
  act(s, { type: 'hotspot', id: 'wick-chest' });
  act(s, { type: 'exit', to: 'cottage' });
  act(s, { type: 'exit', to: 'path' });
  act(s, { type: 'hotspot', id: 'crank-ground' });
  act(s, { type: 'hotspot', id: 'cloth-fence' });
  act(s, { type: 'inventory', item: 'key' });
  act(s, { type: 'hotspot', id: 'gate' });
  act(s, { type: 'inventory', item: 'oil' });
  act(s, { type: 'hotspot', id: 'lighthouse-door' });
  act(s, { type: 'hotspot', id: 'lighthouse-door' });
  return s;
}

function lightLamp(s) {
  act(s, { type: 'inventory', item: 'wick' });
  act(s, { type: 'hotspot', id: 'lamp' });
  act(s, { type: 'inventory', item: 'oil' });
  act(s, { type: 'hotspot', id: 'lamp' });
  act(s, { type: 'inventory', item: 'matches' });
  act(s, { type: 'hotspot', id: 'lamp' });
}

export function stageShot(name) {
  if (name === 'cellar') {
    const s = createGame();
    act(s, { type: 'hotspot', id: 'note' });
    act(s, { type: 'exit', to: 'cellar' });
    act(s, { type: 'hotspot', id: 'dial1' });
    act(s, { type: 'hotspot', id: 'dial1' });
    act(s, { type: 'hotspot', id: 'dial1' });
    act(s, { type: 'hotspot', id: 'dial2' });
    act(s, { type: 'hotspot', id: 'dial3' });
    s.hovered = 'chest';
    return { state: s, screen: 'play', mouse: { x: 640, y: 440 } };
  }
  if (name === 'pickup') {
    const s = createGame();
    act(s, { type: 'hotspot', id: 'mantel' });
    s.hovered = 'mantel';
    return { state: s, screen: 'play', mouse: { x: 235, y: 195 } };
  }
  if (name === 'path') {
    const s = solveToLampRoom();
    // step back out to the path for the gate-open frame
    act(s, { type: 'exit', to: 'path' });
    s.hovered = 'lighthouse-door';
    return { state: s, screen: 'play', mouse: { x: 1195, y: 400 } };
  }
  if (name === 'win') {
    const s = solveToLampRoom();
    lightLamp(s);
    act(s, { type: 'inventory', item: 'cloth' });
    act(s, { type: 'inventory', item: 'oil' });
    act(s, { type: 'inventory', item: 'oiledCloth' });
    act(s, { type: 'hotspot', id: 'lens' });
    act(s, { type: 'inventory', item: 'crank' });
    act(s, { type: 'hotspot', id: 'lens' });
    // a real play-through takes minutes, not the milliseconds staging took
    s.winSeconds = 247;
    return { state: s, screen: 'win', mouse: { x: 640, y: 430 } };
  }
  // cover (default): lamp room, lamp lit AND lens clean — the bright gold
  // lens is the hero, crank in hand, hovering the lens: the next action is
  // legible in one frame (objective: "Crank the beam — throw the light!").
  const s = solveToLampRoom();
  lightLamp(s);
  act(s, { type: 'inventory', item: 'cloth' });
  act(s, { type: 'inventory', item: 'oil' }); // combine -> oiled cloth
  act(s, { type: 'inventory', item: 'oiledCloth' });
  act(s, { type: 'hotspot', id: 'lens' }); // lens clean, glass bright
  act(s, { type: 'hotspot', id: 'lens' }); // plain examine: log now ends
  // "lens clears / lens shines" — no stale "lens is still grimed" line
  act(s, { type: 'inventory', item: 'crank' }); // crank selected, ready to use
  s.hovered = 'lens';
  return { state: s, screen: 'play', mouse: { x: 640, y: 205 } };
}
