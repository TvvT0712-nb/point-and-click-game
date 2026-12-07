// Pointer input: converts canvas pixels to logical 1280x720 coordinates and
// hit-tests, topmost first: win/title buttons, inventory slots, hotspots, exits.
import { SCENE_BOTTOM, SCENE_TOP, W, H } from './render.js';
import { currentExits, currentHotspots } from './engine.js';
import { ITEMS } from './data.js';

export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H,
  };
}

function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function hitTest(state, screen, p, buttons) {
  // title / win buttons first
  if (screen === 'title' && buttons.startButton && inRect(p, buttons.startButton)) {
    return { type: 'start' };
  }
  if ((screen === 'win' || state.won) && buttons.winButton && inRect(p, buttons.winButton)) {
    return { type: 'restart' };
  }
  // inventory bar
  if (p.y >= SCENE_BOTTOM) {
    const slot = 76;
    const gap = 10;
    const x0 = 16;
    const y = SCENE_BOTTOM + 22;
    for (let i = 0; i < 6; i += 1) {
      const x = x0 + i * (slot + gap);
      if (p.x >= x && p.x <= x + slot && p.y >= y && p.y <= y + slot) {
        const item = state.inventory[i];
        if (item) return { type: 'inventory', item };
        return { type: 'none' };
      }
    }
    return { type: 'none' };
  }
  // hotspots (topmost = last defined wins, so check in reverse)
  const hots = currentHotspots(state);
  for (let i = hots.length - 1; i >= 0; i -= 1) {
    if (inRect(p, hots[i])) return { type: 'hotspot', id: hots[i].id };
  }
  // exits
  for (const ex of currentExits(state)) {
    if (inRect(p, ex)) return { type: 'exit', to: ex.to };
  }
  return { type: 'none' };
}

/** Hover target for the tooltip/highlight: hotspot id, exit id, or null. */
export function hoverTest(state, screen, p) {
  if (screen !== 'play' || p.y < SCENE_TOP || p.y >= SCENE_BOTTOM) return null;
  const hots = currentHotspots(state);
  for (let i = hots.length - 1; i >= 0; i -= 1) {
    if (inRect(p, hots[i])) return hots[i].id;
  }
  for (const ex of currentExits(state)) {
    if (inRect(p, ex)) return ex.id;
  }
  return null;
}

/** Keyboard play: Tab cycles every clickable thing, Enter uses it, 1-6 pick an
 * inventory item, M mutes, Esc deselects. The focus ring is the same gold ring
 * as the hover highlight, so keyboard and pointer share one visible language. */
export function focusables(state) {
  const list = [];
  for (const hot of currentHotspots(state)) list.push({ type: 'hotspot', id: hot.id });
  for (const ex of currentExits(state)) list.push({ type: 'exit', id: ex.id, to: ex.to });
  for (const item of state.inventory) list.push({ type: 'inventory', item });
  return list;
}

export function focusId(entry) {
  if (!entry) return null;
  return entry.type === 'inventory' ? `inv:${entry.item}` : entry.id;
}
