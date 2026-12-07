// The Last Light — boot and main loop.
// ?shot=cover|pickup|path|win stages a screenshot scene instead of the loop,
// paints it twice and sets window.__shotReady.
import { act, createGame } from './engine.js';
import { createRenderer, W, H } from './render.js';
import { focusId, focusables, hitTest, hoverTest, toLogical } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);

// Dev/test hook: the live state, for automated play-throughs. Read-only use.
window.__game = {
  get state() { return state; },
  get screen() { return screen; },
};

let state = createGame();
let screen = 'title';
let mouse = { x: 0, y: 0 };
let buttons = {};
let startTime = performance.now();

function elapsed() {
  return (performance.now() - startTime) / 1000;
}

function playSfxFor(lines, hadSelected) {
  if (!lines || lines.length === 0) { sfx.click(); return; }
  const text = lines.join(' ');
  if (/Picked up/.test(text)) sfx.pickup();
  else if (/swings open|turns with|groans|wakes|beam sweeps/.test(text)) sfx.unlock();
  else if (/does nothing|does not belong|needs|will not|Nothing/.test(text)) sfx.error();
  else if (/THE LIGHT IS BACK|did it/.test(text)) sfx.win();
  else sfx.use();
}

function handleClick(p) {
  const hit = hitTest(state, screen, p, buttons);
  if (hit.type === 'start') {
    screen = 'play';
    sfx.click();
    return;
  }
  if (hit.type === 'restart') {
    state = createGame();
    screen = 'play';
    sfx.click();
    return;
  }
  if (hit.type === 'none' || screen !== 'play') return;
  if (hit.type === 'inventory') {
    const hadSelected = state.selected;
    const r = act(state, { type: 'inventory', item: hit.item });
    playSfxFor(r.lines, hadSelected);
    return;
  }
  if (hit.type === 'hotspot') {
    const r = act(state, { type: 'hotspot', id: hit.id });
    playSfxFor(r.lines, false);
    if (state.won) screen = 'win';
    return;
  }
  if (hit.type === 'exit') {
    const r = act(state, { type: 'exit', to: hit.to });
    playSfxFor(r.lines, false);
  }
}

canvas.addEventListener('mousemove', (e) => {
  mouse = toLogical(canvas, e.clientX, e.clientY);
  if (screen === 'play') state.hovered = hoverTest(state, screen, mouse);
  canvas.style.cursor = state.hovered ? 'pointer' : 'default';
});
canvas.addEventListener('click', (e) => {
  mouse = toLogical(canvas, e.clientX, e.clientY);
  handleClick(mouse);
});
canvas.addEventListener('mouseleave', () => { state.hovered = null; });

function activateFocused() {
  const list = focusables(state);
  const entry = list.find((e) => focusId(e) === state.focused);
  if (!entry) return;
  if (entry.type === 'hotspot') {
    const r = act(state, { type: 'hotspot', id: entry.id });
    playSfxFor(r.lines, false);
    if (state.won) screen = 'win';
  } else if (entry.type === 'exit') {
    const r = act(state, { type: 'exit', to: entry.to });
    playSfxFor(r.lines, false);
  } else if (entry.type === 'inventory') {
    const r = act(state, { type: 'inventory', item: entry.item });
    playSfxFor(r.lines, false);
  }
  // the focused thing may have moved or vanished; clear a stale focus
  const still = focusables(state).some((e) => focusId(e) === state.focused);
  if (!still) state.focused = null;
}

window.addEventListener('keydown', (e) => {
  if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    screen = 'play';
    sfx.click();
    e.preventDefault();
    return;
  }
  if (screen !== 'play') return;
  if (e.key === 'Tab') {
    const list = focusables(state);
    if (list.length === 0) return;
    const idx = list.findIndex((en) => focusId(en) === state.focused);
    const next = e.shiftKey
      ? (idx <= 0 ? list.length - 1 : idx - 1)
      : (idx + 1) % list.length;
    state.focused = focusId(list[next]);
    sfx.click();
    e.preventDefault();
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (state.focused) { activateFocused(); e.preventDefault(); }
  } else if (e.key === 'Escape') {
    state.selected = null;
    state.focused = null;
  } else if (e.key >= '1' && e.key <= '6') {
    const item = state.inventory[Number(e.key) - 1];
    if (item) {
      const r = act(state, { type: 'inventory', item });
      playSfxFor(r.lines, false);
    }
  } else if (e.key === 'm' || e.key === 'M') {
    sfx.toggleMute();
  }
});

function frame(now) {
  const t = reduceMotion ? 1.2 : elapsed();
  buttons = renderer.draw(state, screen, mouse, t) || {};
  requestAnimationFrame(frame);
}

if (shot) {
  const staged = stageShot(shot);
  state = staged.state;
  screen = staged.screen;
  if (staged.mouse) mouse = staged.mouse;
  let painted = 0;
  (function paint() {
    buttons = renderer.draw(state, screen, mouse, 1.2) || {};
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }());
} else {
  requestAnimationFrame(frame);
}
