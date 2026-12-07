// The Last Light — canvas renderer. Dark Botanical direction translated to canvas:
// dominant near-black night, warm brass/gold accents, cream text, serif display type.
// Logical playfield 1280x720: top bar 0..64, scene 64..600, bottom bar 600..720.
import { ITEMS, OBJECTIVES } from './data.js';
import { currentExits, currentHotspots, objective } from './engine.js';
import { focusId } from './input.js';

export const W = 1280;
export const H = 720;
export const SCENE_TOP = 64;
export const SCENE_BOTTOM = 600;

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const C = {
  night: '#0f0f0f',
  panel: '#17130e',
  panelLine: '#3a2f22',
  gold: '#c9b896',
  lampGold: '#f2c94c',
  cream: '#f5f3ee',
  muted: '#b8ab93',
  warm: '#d4a574',
  pink: '#e8b4b8',
  danger: '#e5534b',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function stars(ctx, seed, n, yMax) {
  ctx.fillStyle = 'rgba(245,243,238,0.85)';
  for (let i = 0; i < n; i += 1) {
    const x = ((seed * 7919 + i * 373) % 1280);
    const y = SCENE_TOP + ((seed * 104729 + i * 911) % (yMax - SCENE_TOP));
    const r = (i % 3) * 0.5 + 0.7;
    ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function moon(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3);
  g.addColorStop(0, 'rgba(242,201,76,0.35)');
  g.addColorStop(1, 'rgba(242,201,76,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(201,184,150,0.5)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.18, 0, Math.PI * 2);
  ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function rain(ctx, t, x0, x1, y0, y1) {
  ctx.strokeStyle = 'rgba(180,200,230,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 40; i += 1) {
    const x = x0 + ((i * 173 + Math.floor(t * 900)) % (x1 - x0));
    const y = y0 + ((i * 97 + Math.floor(t * 1400)) % (y1 - y0));
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
  }
  ctx.stroke();
}

/** The keeper: a hooded figure with a lantern, same silhouette in every scene.
 *  Drawn LARGE and warm-lit: at contact-sheet size she must read as a person,
 *  not a dark smudge — cloak mid-brown with a hard gold rim on the lamp side. */
function keeper(ctx, x, y, t) {
  const bob = Math.sin(t * 1.4) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(2.1, 2.1);
  // cloak — mid-brown, light enough to separate from near-black floors/walls
  ctx.fillStyle = '#6b5636';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-18, -34, -8, -52);
  ctx.quadraticCurveTo(0, -58, 8, -52);
  ctx.quadraticCurveTo(18, -34, 14, 0);
  ctx.closePath();
  ctx.fill();
  // warm rim light on the cloak's lamp side
  ctx.strokeStyle = 'rgba(242,201,76,1)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, -52);
  ctx.quadraticCurveTo(18, -34, 14, 0);
  ctx.stroke();
  // hood
  ctx.fillStyle = '#6e5a34';
  ctx.beginPath();
  ctx.arc(0, -52, 11, 0, Math.PI * 2);
  ctx.fill();
  // face: warm skin, not a black hole — she must read as a person at
  // contact-sheet size. Two eyes, and a white beard: she is Mara, the old
  // keeper, and the beard is what makes her a character, not a shadow.
  ctx.fillStyle = '#e8c39e';
  ctx.beginPath();
  ctx.arc(2, -52, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.beginPath(); ctx.arc(-0.5, -54, 1.2, 0, Math.PI * 2); ctx.arc(4.5, -54, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(-4, -48);
  ctx.quadraticCurveTo(2, -30, 8, -48);
  ctx.quadraticCurveTo(2, -44, -4, -48);
  ctx.closePath();
  ctx.fill();
  // lantern + a pool of light at her feet so she reads on dark floors
  const pool = ctx.createRadialGradient(14, 0, 2, 14, 0, 60);
  pool.addColorStop(0, 'rgba(242,201,76,0.35)');
  pool.addColorStop(1, 'rgba(242,201,76,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(-46, -60, 120, 120);
  const lg = ctx.createRadialGradient(20, -26, 2, 20, -26, 48);
  lg.addColorStop(0, 'rgba(242,201,76,0.6)');
  lg.addColorStop(1, 'rgba(242,201,76,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(-16, -62, 72, 72);
  ctx.strokeStyle = '#8a6f3f';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, -34, 10, 16);
  ctx.fillStyle = C.lampGold;
  ctx.fillRect(17, -31, 6, 10);
  ctx.restore();
}

function drawItemIcon(ctx, itemId, x, y, s) {
  // s = slot size; icon drawn centred in (x, y, s, s)
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  const u = s / 56;
  ctx.scale(u, u);
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  if (itemId === 'matches') {
    ctx.fillStyle = '#a33327';
    rr(ctx, -14, -8, 28, 16, 3); ctx.fill();
    ctx.strokeStyle = C.cream; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.strokeStyle = '#e8b4b8'; ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-8, -8); ctx.moveTo(4, -14); ctx.lineTo(4, -8); ctx.stroke();
    ctx.fillStyle = C.lampGold; ctx.beginPath(); ctx.arc(-8, -15, 2.5, 0, Math.PI * 2); ctx.arc(4, -15, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'oil') {
    ctx.fillStyle = '#8a6f3f';
    rr(ctx, -12, -6, 24, 22, 4); ctx.fill();
    ctx.fillStyle = '#c9b896';
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(18, -16); ctx.lineTo(22, -16); ctx.lineTo(14, -2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5c4a28'; ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(12, 4); ctx.stroke();
    ctx.fillStyle = C.lampGold; ctx.beginPath(); ctx.arc(0, 10, 3, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'key') {
    ctx.strokeStyle = C.lampGold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-6, -6, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(18, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(16, 12); ctx.moveTo(15, 5); ctx.lineTo(19, 9); ctx.stroke();
  } else if (itemId === 'crank') {
    ctx.strokeStyle = '#b8ab93'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(20, 0); ctx.lineTo(20, -12); ctx.stroke();
    ctx.fillStyle = '#8a6f3f'; ctx.beginPath(); ctx.arc(20, -14, 4, 0, Math.PI * 2); ctx.fill();
  } else if (itemId === 'cloth' || itemId === 'oiledCloth') {
    ctx.fillStyle = itemId === 'oiledCloth' ? '#7d8a5a' : '#cfc4ae';
    ctx.beginPath();
    ctx.moveTo(-14, -10); ctx.quadraticCurveTo(0, -16, 14, -10);
    ctx.quadraticCurveTo(18, 0, 12, 12); ctx.quadraticCurveTo(0, 16, -12, 12);
    ctx.quadraticCurveTo(-18, 0, -14, -10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,50,30,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.quadraticCurveTo(0, 0, 8, -6); ctx.stroke();
    if (itemId === 'oiledCloth') {
      ctx.fillStyle = 'rgba(242,201,76,0.8)';
      ctx.beginPath(); ctx.arc(4, 4, 3, 0, Math.PI * 2); ctx.arc(-4, 8, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scenes ----

function drawCottage(ctx, s, t) {
  // warm plank walls
  const wall = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  wall.addColorStop(0, '#4a3421');
  wall.addColorStop(1, '#2e2013');
  ctx.fillStyle = wall;
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = SCENE_TOP + 44; y < SCENE_BOTTOM; y += 44) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // floor
  ctx.fillStyle = '#241a10';
  ctx.fillRect(0, 520, W, SCENE_BOTTOM - 520);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let x = 40; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x - 20, SCENE_BOTTOM); ctx.stroke(); }
  // rug
  ctx.fillStyle = '#5c2e2a';
  rr(ctx, 480, 540, 320, 44, 8); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, 492, 548, 296, 28, 6); ctx.stroke();

  // window with rain + moon
  ctx.fillStyle = '#0e1a2c';
  rr(ctx, 1050, 130, 130, 140, 6); ctx.fill();
  moon(ctx, 1115, 175, 16);
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 5; rr(ctx, 1050, 130, 130, 140, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1115, 130); ctx.lineTo(1115, 270); ctx.moveTo(1050, 200); ctx.lineTo(1180, 200); ctx.stroke();
  rain(ctx, t, 1054, 1176, 134, 266);

  // mantel shelf with matches (hotspot 150,150,170x90)
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(150, 225, 170, 12);
  ctx.fillStyle = '#7d5a33';
  ctx.fillRect(150, 150, 170, 75);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.strokeRect(150, 150, 170, 75);
  if (!s.flags.tookMatches) {
    ctx.save(); ctx.translate(235, 195); ctx.scale(1.15, 1.15); drawItemIcon(ctx, 'matches', -28, -28, 56); ctx.restore();
  }
  // candle stub + small brass vase dress the mantel once the matches are gone
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.arc(180, 205, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d9c0';
  ctx.fillRect(177, 188, 6, 16);
  ctx.fillStyle = '#8a6f3f';
  ctx.beginPath(); ctx.moveTo(296, 224); ctx.lineTo(300, 196); ctx.lineTo(312, 196); ctx.lineTo(316, 224); ctx.closePath(); ctx.fill();

  // fireplace (hotspot 330,380,170x150) — stone courses, cold hearth
  ctx.fillStyle = '#5a5148';
  rr(ctx, 330, 380, 170, 150, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(330, 420); ctx.lineTo(500, 420); ctx.moveTo(330, 465); ctx.lineTo(500, 465); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(415, 380); ctx.lineTo(415, 420); ctx.moveTo(372, 465); ctx.lineTo(372, 530); ctx.moveTo(458, 465); ctx.lineTo(458, 530); ctx.stroke();
  ctx.fillStyle = '#14100c';
  rr(ctx, 360, 420, 110, 110, 6); ctx.fill();
  // banked embers: the fire is out, but the coals still breathe warm light
  const ember = ctx.createRadialGradient(415, 500, 4, 415, 500, 70);
  ember.addColorStop(0, 'rgba(232,120,50,0.55)');
  ember.addColorStop(0.6, 'rgba(200,90,40,0.18)');
  ember.addColorStop(1, 'rgba(200,90,40,0)');
  ctx.fillStyle = ember;
  ctx.fillRect(345, 430, 140, 100);
  ctx.fillStyle = '#e8873a';
  ctx.beginPath(); ctx.arc(400, 508, 4, 0, Math.PI * 2); ctx.arc(428, 512, 3, 0, Math.PI * 2); ctx.arc(414, 518, 2.5, 0, Math.PI * 2); ctx.fill();
  // warm pool on the floor in front of the hearth
  const hearthPool = ctx.createRadialGradient(415, 545, 4, 415, 545, 90);
  hearthPool.addColorStop(0, 'rgba(232,140,60,0.16)');
  hearthPool.addColorStop(1, 'rgba(232,140,60,0)');
  ctx.fillStyle = hearthPool;
  ctx.fillRect(325, 455, 180, 140);
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(352, 410, 126, 12);
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(375, 500); ctx.lineTo(375, 528); ctx.moveTo(455, 500); ctx.lineTo(455, 528); ctx.stroke();
  ctx.fillStyle = 'rgba(120,90,60,0.5)';
  ctx.beginPath(); ctx.arc(415, 505, 22, 0, Math.PI * 2); ctx.fill(); // cold ash glow hint

  // oil shelf (hotspot 560,120,150x100)
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(560, 210, 150, 10);
  ctx.fillStyle = '#7d5a33';
  ctx.fillRect(560, 120, 150, 90);
  if (!s.flags.tookOil) {
    ctx.save(); ctx.translate(635, 168); ctx.scale(1.2, 1.2); drawItemIcon(ctx, 'oil', -28, -28, 56); ctx.restore();
  }

  // table + note (hotspot 700,330,130x80)
  ctx.fillStyle = '#5c4023';
  ctx.fillRect(690, 400, 150, 10);
  ctx.fillRect(700, 410, 12, 90);
  ctx.fillRect(818, 410, 12, 90);
  ctx.fillStyle = '#f5f3ee';
  ctx.save(); ctx.translate(765, 372); ctx.rotate(-0.06); ctx.fillRect(-60, -28, 120, 56); ctx.restore();
  ctx.fillStyle = '#3a2f22';
  ctx.font = '10.5px ' + SANS;
  ctx.fillText('Lamp dark. Needs', 716, 362);
  ctx.fillText('OIL, then a SPARK.', 716, 377);
  ctx.fillText('Clean lens, CRANK.', 716, 392);

  // desk + drawer (hotspot 880,380,150x110)
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(880, 380, 150, 110);
  ctx.fillStyle = '#5c4023';
  ctx.fillRect(872, 372, 166, 12);
  const drawerOpen = s.flags.drawerOpen;
  ctx.fillStyle = drawerOpen ? '#2e2013' : '#6b4a2a';
  ctx.fillRect(895, 415, 120, drawerOpen ? 26 : 60);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
  ctx.strokeRect(895, 415, 120, drawerOpen ? 26 : 60);
  ctx.beginPath(); ctx.arc(955, drawerOpen ? 428 : 445, 5, 0, Math.PI * 2); ctx.stroke();
  if (drawerOpen && !s.flags.tookKey) {
    ctx.save(); ctx.translate(955, 400); drawItemIcon(ctx, 'key', -28, -28, 56); ctx.restore();
  }
  // books on desk
  ctx.fillStyle = '#7d3b2e'; ctx.fillRect(890, 356, 40, 16);
  ctx.fillStyle = '#2e4a3a'; ctx.fillRect(892, 342, 36, 14);

  // door (exit to path) — a round porthole shows the moonlit cliff outside
  ctx.fillStyle = '#3a2a18';
  rr(ctx, 1120, 300, 120, 260, 6); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; rr(ctx, 1120, 300, 120, 260, 6); ctx.stroke();
  ctx.fillStyle = '#16283e';
  ctx.beginPath(); ctx.arc(1180, 368, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(1180, 368, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath(); ctx.arc(1187, 360, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.lampGold; ctx.beginPath(); ctx.arc(1228, 440, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.cream; ctx.font = 'bold 15px ' + SANS; ctx.fillText('CLIFF PATH →', 1128, 290);

  keeper(ctx, 640, 530, t);
}

function drawCellar(ctx, s, t) {
  // stone cellar — cold grey-brown walls, a hanging lantern, the sea chest
  const wall = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  wall.addColorStop(0, '#2e2a24');
  wall.addColorStop(1, '#171310');
  ctx.fillStyle = wall;
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  // stone courses
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let y = SCENE_TOP + 52; y < SCENE_BOTTOM; y += 52) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let x = 60; x < W; x += 130) {
    ctx.beginPath(); ctx.moveTo(x, SCENE_TOP); ctx.lineTo(x, SCENE_TOP + 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 65, SCENE_TOP + 52); ctx.lineTo(x + 65, SCENE_TOP + 104); ctx.stroke();
  }
  // floor
  ctx.fillStyle = '#14100c';
  ctx.fillRect(0, 520, W, SCENE_BOTTOM - 520);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  for (let x = 40; x < W; x += 110) { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x - 16, SCENE_BOTTOM); ctx.stroke(); }

  // hanging lantern — the cellar's only warm light
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(640, SCENE_TOP); ctx.lineTo(640, 120); ctx.stroke();
  const lg = ctx.createRadialGradient(640, 150, 2, 640, 150, 130);
  lg.addColorStop(0, 'rgba(242,201,76,0.5)');
  lg.addColorStop(1, 'rgba(242,201,76,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(510, 20, 260, 260);
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 2;
  ctx.strokeRect(628, 128, 24, 34);
  ctx.fillStyle = C.lampGold;
  ctx.fillRect(632, 134, 16, 22);

  // barrels (hotspot 150,380,180x140)
  ctx.fillStyle = '#4a3421';
  for (const bx of [170, 250]) {
    ctx.beginPath(); ctx.ellipse(bx, 450, 42, 62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e2013'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(bx, 420, 42, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bx, 480, 42, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.ellipse(210, 392, 44, 12, 0, 0, Math.PI * 2); ctx.fill();

  // cobweb (hotspot 950,120,150x100)
  ctx.strokeStyle = 'rgba(245,243,238,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 5; i += 1) {
    const a = (i / 5) * Math.PI * 0.5;
    ctx.moveTo(950, 120);
    ctx.lineTo(950 + Math.cos(a) * 140, 120 + Math.sin(a) * 90);
  }
  for (let r = 1; r <= 3; r += 1) {
    ctx.moveTo(950 + 40 * r, 120 + 8 * r);
    ctx.quadraticCurveTo(1020, 130 + 20 * r, 1080, 120 + 30 * r);
  }
  ctx.stroke();

  // sea chest (hotspot 520,360,240x160) — wood, brass bands, domed lid
  const chestOpen = s.flags.chestOpen;
  ctx.fillStyle = '#5c4023';
  rr(ctx, 520, 400, 240, 120, 10); ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath(); ctx.ellipse(640, 400, 120, 36, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(560, 400); ctx.lineTo(560, 520); ctx.moveTo(720, 400); ctx.lineTo(720, 520); ctx.stroke();
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 2;
  rr(ctx, 520, 400, 240, 120, 10); ctx.stroke();
  // brass lock plate with the three dials
  ctx.fillStyle = '#3a2f22';
  rr(ctx, 600, 440, 80, 60, 6); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2; rr(ctx, 600, 440, 80, 60, 6); ctx.stroke();
  const dials = [s.flags.dial1, s.flags.dial2, s.flags.dial3];
  for (let i = 0; i < 3; i += 1) {
    const cx = 585 + i * 60;
    const cy = 425;
    ctx.fillStyle = chestOpen ? '#2e4a3a' : '#14100b';
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = chestOpen ? '#7d8a5a' : C.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = C.cream;
    ctx.font = 'bold 20px ' + SANS;
    ctx.fillText(String(dials[i]), cx - 6, cy + 7);
  }
  if (chestOpen) {
    // open lid + the spare wick inside
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.ellipse(640, 372, 120, 30, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#171310';
    ctx.fillRect(540, 380, 200, 24);
    if (!s.flags.tookWick) {
      ctx.fillStyle = '#f5f3ee';
      ctx.fillRect(620, 368, 40, 10);
      ctx.fillStyle = '#d9c98a';
      ctx.fillRect(624, 364, 32, 4);
    }
    ctx.fillStyle = C.lampGold; ctx.font = 'bold 14px ' + SANS;
    ctx.fillText('OPEN', 612, 470);
  } else {
    ctx.fillStyle = C.cream; ctx.font = 'bold 14px ' + SANS;
    ctx.fillText('LOCKED', 602, 470);
  }

  // stairs up to the cottage (exit 1120,300,120x260)
  ctx.fillStyle = '#241a10';
  rr(ctx, 1120, 300, 120, 260, 6); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; rr(ctx, 1120, 300, 120, 260, 6); ctx.stroke();
  ctx.fillStyle = '#3a2f22';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(1132, 520 - i * 42, 96, 12);
  ctx.fillStyle = C.cream; ctx.font = 'bold 15px ' + SANS;
  ctx.fillText('↑ COTTAGE', 1128, 290);
  // back exit sign (cellar door, bottom-left)
  ctx.fillStyle = C.muted; ctx.font = '13px ' + SANS;
  ctx.fillText('The cellar smells of salt, dust and old rope.', 60, 580);

  keeper(ctx, 300, 530, t);
}

function drawPath(ctx, s, t) {
  // night sky + sea — lifted so the scene reads moonlit, not black
  const sky = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  sky.addColorStop(0, '#0e1a2e');
  sky.addColorStop(0.55, '#1a3050');
  sky.addColorStop(1, '#12233a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  stars(ctx, 7, 90, 300);
  moon(ctx, 1080, 130, 26);
  // sea (left)
  ctx.fillStyle = '#16324a';
  ctx.fillRect(0, 300, 420, 300);
  ctx.strokeStyle = 'rgba(200,220,240,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const y = 330 + i * 55;
    ctx.beginPath();
    for (let x = 0; x <= 420; x += 20) ctx.lineTo(x, y + Math.sin(x / 60 + t * 1.2 + i) * 5);
    ctx.stroke();
  }
  // moon path on water: shimmering dashes, not a solid column
  ctx.fillStyle = 'rgba(242,201,76,0.45)';
  for (let i = 0; i < 7; i += 1) {
    const w = 30 + ((i * 53) % 70);
    ctx.fillRect(200 - w / 2 + Math.sin(t + i) * 6, 320 + i * 36, w, 5);
  }
  // a ship out there, feeling for the light that is not there — big enough
  // to read, with lit windows so it is a ship, not a smudge
  ctx.fillStyle = '#0a0f16';
  ctx.beginPath(); ctx.moveTo(100, 330); ctx.lineTo(300, 330); ctx.lineTo(278, 356); ctx.lineTo(122, 356); ctx.closePath(); ctx.fill();
  ctx.fillRect(188, 292, 10, 40);
  ctx.fillStyle = '#0a0f16';
  ctx.beginPath(); ctx.moveTo(188, 292); ctx.lineTo(246, 292); ctx.lineTo(246, 300); ctx.lineTo(188, 300); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(242,201,76,0.95)';
  ctx.fillRect(150, 338, 10, 8);
  ctx.fillRect(196, 338, 10, 8);
  ctx.fillRect(240, 338, 10, 8);
  ctx.beginPath(); ctx.arc(193, 288, 4, 0, Math.PI * 2); ctx.fill();
  // label on a dark pill so cream text passes contrast on the sea
  ctx.fillStyle = 'rgba(8,12,20,0.72)';
  rr(ctx, 292, 332, 218, 24, 6); ctx.fill();
  ctx.fillStyle = C.cream; ctx.font = 'bold 13px ' + SANS;
  ctx.fillText('a ship, waiting for the light', 300, 349);
  // cliff grass
  ctx.fillStyle = '#223522';
  ctx.fillRect(0, 460, W, SCENE_BOTTOM - 460);
  ctx.fillStyle = '#24361f';
  ctx.beginPath(); ctx.moveTo(0, 500); ctx.quadraticCurveTo(400, 460, 800, 500); ctx.quadraticCurveTo(1100, 530, 1280, 490); ctx.lineTo(1280, 600); ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();
  // path stones
  ctx.fillStyle = '#3a3a32';
  for (let i = 0; i < 6; i += 1) { ctx.beginPath(); ctx.ellipse(180 + i * 150, 545 + (i % 2) * 12, 34, 10, 0, 0, Math.PI * 2); ctx.fill(); }

  // lighthouse tower (right, hotspot door 1130,250,130x300) — wide enough to
  // read as a tower behind its door, lamp room on top
  ctx.fillStyle = '#23282e';
  ctx.beginPath(); ctx.moveTo(1100, 560); ctx.lineTo(1130, 240); ctx.lineTo(1270, 240); ctx.lineTo(1280, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e343c';
  ctx.fillRect(1112, 300, 60, 22);
  ctx.fillRect(1240, 400, 40, 22);
  // lamp room (dark)
  ctx.fillStyle = '#1a1d22';
  ctx.fillRect(1120, 182, 150, 58);
  ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 3; ctx.strokeRect(1120, 182, 150, 58);
  ctx.fillStyle = '#0c0e11';
  ctx.fillRect(1136, 194, 118, 34);
  // roof cap
  ctx.fillStyle = '#2e343c';
  ctx.beginPath(); ctx.moveTo(1112, 182); ctx.lineTo(1200, 158); ctx.lineTo(1280, 182); ctx.closePath(); ctx.fill();
  // door
  ctx.fillStyle = s.flags.doorOiled ? '#4a3421' : '#33261a';
  rr(ctx, 1130, 250, 130, 300, 8); ctx.fill();
  ctx.strokeStyle = s.flags.doorOiled ? C.gold : '#6b4a2a'; ctx.lineWidth = 3; rr(ctx, 1130, 250, 130, 300, 8); ctx.stroke();
  ctx.fillStyle = C.lampGold; ctx.beginPath(); ctx.arc(1242, 410, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.cream; ctx.font = 'bold 15px ' + SANS;
  ctx.fillText(s.flags.doorOiled ? 'LIGHTHOUSE — OPEN' : 'LIGHTHOUSE DOOR', 1100, 240);

  // iron gate (hotspot 560,180,180x280) — stone posts + bright bars so it
  // reads as a gate at a glance; locked: shut; unlocked: swung open on its
  // hinge, so the open state reads at a glance
  ctx.fillStyle = '#3a3a32';
  ctx.fillRect(548, 168, 22, 300);
  ctx.fillRect(730, 168, 22, 300);
  ctx.fillStyle = '#4a4a40';
  ctx.fillRect(544, 160, 30, 14);
  ctx.fillRect(726, 160, 30, 14);
  ctx.strokeStyle = s.flags.gateUnlocked ? '#c8ccd2' : '#9aa0a8';
  ctx.lineWidth = 6;
  ctx.save();
  if (s.flags.gateUnlocked) {
    ctx.translate(566, 460);
    ctx.rotate(-0.62);
    ctx.translate(-566, -460);
  }
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath(); ctx.moveTo(570 + i * 32, 180); ctx.lineTo(570 + i * 32, 460); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(560, 220); ctx.lineTo(740, 220); ctx.moveTo(560, 420); ctx.lineTo(740, 420); ctx.stroke();
  ctx.restore();
  if (!s.flags.gateUnlocked) {
    ctx.fillStyle = C.lampGold;
    ctx.beginPath(); ctx.arc(650, 320, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f0f0f'; ctx.beginPath(); ctx.arc(650, 320, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // gate state label on a dark pill — gold on near-black passes 4.5:1
  ctx.fillStyle = 'rgba(8,12,20,0.72)';
  const gateLabel = s.flags.gateUnlocked ? 'THE GATE STANDS OPEN' : 'IRON GATE — LOCKED';
  ctx.font = 'bold 16px ' + SANS;
  const gw = ctx.measureText(gateLabel).width + 20;
  rr(ctx, 545, 140, gw, 26, 6); ctx.fill();
  ctx.fillStyle = s.flags.gateUnlocked ? C.lampGold : C.cream;
  ctx.fillText(gateLabel, 555, 158);

  // fence + cloth (hotspot 830,300,110x90)
  ctx.strokeStyle = '#5c4a28'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(830, 300); ctx.lineTo(940, 300); ctx.moveTo(830, 380); ctx.lineTo(940, 380); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(845, 290); ctx.lineTo(845, 390); ctx.moveTo(925, 290); ctx.lineTo(925, 390); ctx.stroke();
  if (!s.flags.tookCloth) {
    ctx.save(); ctx.translate(885, 345); ctx.rotate(0.1); drawItemIcon(ctx, 'cloth', -28, -28, 56); ctx.restore();
  }

  // crank in grass (hotspot 330,480,120x60)
  if (!s.flags.tookCrank) {
    ctx.save(); ctx.translate(390, 510); drawItemIcon(ctx, 'crank', -28, -28, 56); ctx.restore();
  }
  ctx.fillStyle = '#24361f';
  ctx.beginPath(); ctx.ellipse(390, 528, 46, 8, 0, 0, Math.PI * 2); ctx.fill();

  // gull (hotspot 960,470,90x60)
  ctx.fillStyle = '#cfd4d8';
  ctx.beginPath(); ctx.ellipse(1005, 500, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1026, 488, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a33d'; ctx.beginPath(); ctx.moveTo(1034, 486); ctx.lineTo(1042, 489); ctx.lineTo(1034, 492); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f0f0f'; ctx.beginPath(); ctx.arc(1028, 486, 1.8, 0, Math.PI * 2); ctx.fill();

  // back exit sign
  ctx.fillStyle = C.cream; ctx.font = 'bold 15px ' + SANS;
  ctx.fillText('← COTTAGE', 24, 290);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
  rr(ctx, 20, 300, 110, 260, 6); ctx.stroke();

  keeper(ctx, 470, 530, t);
}

function drawLighthouse(ctx, s, t) {
  // brass-dark interior — lifted so the room reads, not just its lamp
  const wall = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  wall.addColorStop(0, '#3a2a16');
  wall.addColorStop(1, '#1c130a');
  ctx.fillStyle = wall;
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  // riveted panels
  ctx.strokeStyle = 'rgba(201,184,150,0.14)';
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, SCENE_TOP); ctx.lineTo(x, SCENE_BOTTOM); ctx.stroke(); }
  ctx.fillStyle = 'rgba(201,184,150,0.25)';
  for (let x = 20; x < W; x += 160) for (let y = 90; y < SCENE_BOTTOM; y += 120) { ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
  // floor
  ctx.fillStyle = '#1a140c';
  ctx.fillRect(0, 520, W, SCENE_BOTTOM - 520);

  // storm window (hotspot 100,140,150x160) — a living sea through the glass:
  // moonlit water, a ship waiting below, so the window says "lighthouse"
  ctx.save();
  ctx.beginPath(); ctx.arc(175, 220, 72, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#16283e';
  ctx.fillRect(103, 148, 144, 144);
  const winMoon = ctx.createRadialGradient(215, 178, 4, 215, 178, 46);
  winMoon.addColorStop(0, 'rgba(245,233,200,0.9)');
  winMoon.addColorStop(1, 'rgba(245,233,200,0)');
  ctx.fillStyle = winMoon;
  ctx.fillRect(169, 132, 92, 92);
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath(); ctx.arc(215, 178, 13, 0, Math.PI * 2); ctx.fill();
  // sea inside the window, with a moon path and a waiting ship
  ctx.fillStyle = '#1d3a55';
  ctx.fillRect(103, 236, 144, 56);
  ctx.fillStyle = 'rgba(242,201,76,0.4)';
  ctx.fillRect(196, 240, 34, 4);
  ctx.fillRect(204, 252, 22, 4);
  ctx.fillRect(200, 264, 28, 4);
  ctx.fillStyle = '#0a0f16';
  ctx.beginPath(); ctx.moveTo(128, 258); ctx.lineTo(172, 258); ctx.lineTo(164, 268); ctx.lineTo(136, 268); ctx.closePath(); ctx.fill();
  ctx.fillRect(146, 244, 4, 14);
  ctx.fillStyle = 'rgba(242,201,76,0.95)';
  ctx.fillRect(150, 261, 4, 3);
  ctx.restore();
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(175, 220, 72, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(103, 220); ctx.lineTo(247, 220); ctx.moveTo(175, 148); ctx.lineTo(175, 292); ctx.stroke();
  // lightning flash
  if (Math.sin(t * 0.7) > 0.92) {
    ctx.strokeStyle = 'rgba(245,243,238,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(190, 160); ctx.lineTo(175, 200); ctx.lineTo(188, 200); ctx.lineTo(168, 250); ctx.stroke();
  }
  rain(ctx, t, 110, 240, 155, 285);

  // Fresnel lens (hotspot 520,130,240x150)
  const lit = s.flags.lampLit;
  const clean = s.flags.lensClean;
  const glow = ctx.createRadialGradient(640, 205, 10, 640, 205, 380);
  if (lit) {
    if (clean) {
      glow.addColorStop(0, 'rgba(255,236,160,0.98)');
      glow.addColorStop(0.35, 'rgba(242,201,76,0.75)');
      glow.addColorStop(1, 'rgba(242,201,76,0)');
    } else {
      glow.addColorStop(0, 'rgba(242,201,76,0.4)');
      glow.addColorStop(1, 'rgba(242,201,76,0)');
    }
  } else {
    glow.addColorStop(0, 'rgba(120,140,170,0.12)');
    glow.addColorStop(1, 'rgba(120,140,170,0)');
  }
  ctx.fillStyle = glow;
  ctx.fillRect(380, -55, 520, 520);
  ctx.fillStyle = clean ? (lit ? '#f6e27a' : '#d9c98a') : '#7d8a96';
  ctx.beginPath(); ctx.ellipse(640, 205, 110, 72, 0, 0, Math.PI * 2); ctx.fill();
  // lit clean glass gets a bright inner core so it reads as glowing glass,
  // not a flat gold disc
  if (lit && clean) {
    ctx.fillStyle = 'rgba(255,243,196,0.4)';
    ctx.beginPath(); ctx.ellipse(640, 205, 66, 42, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Fresnel prisms: vertical ribs + radial spokes, not concentric rings
  // (kept light so the ribs read as glass, not bars over the lens)
  ctx.strokeStyle = 'rgba(120,90,40,0.45)'; ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(640 + i * 24, 138); ctx.lineTo(640 + i * 24, 272); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(530, 205); ctx.lineTo(750, 205); ctx.stroke();
  // glass highlight
  ctx.strokeStyle = 'rgba(245,243,238,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(640, 205, 88, 54, 0, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(640, 205, 110, 72, 0, 0, Math.PI * 2); ctx.stroke();
  // grime streaks while dirty
  if (!clean) {
    ctx.strokeStyle = 'rgba(40,50,55,0.55)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(560, 160); ctx.lineTo(600, 240); ctx.moveTo(700, 150); ctx.lineTo(670, 250); ctx.stroke();
  }
  // brass frame + crank socket
  ctx.fillStyle = '#8a6f3f';
  ctx.fillRect(600, 280, 80, 14);
  ctx.fillStyle = '#5c4a28';
  ctx.beginPath(); ctx.arc(640, 294, 10, 0, Math.PI * 2); ctx.fill();
  if (s.flags.crankUsed) {
    ctx.save(); ctx.translate(640, 294); ctx.rotate(t * 0.4); drawItemIcon(ctx, 'crank', -28, -28, 56); ctx.restore();
  }

  // lamp (hotspot 540,290,200x120)
  ctx.fillStyle = '#6b4a2a';
  rr(ctx, 540, 330, 200, 80, 8); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; rr(ctx, 540, 330, 200, 80, 8); ctx.stroke();
  // brass bands so the lamp body reads as a built object, not a plain box
  ctx.strokeStyle = 'rgba(242,201,76,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(540, 356); ctx.lineTo(740, 356); ctx.moveTo(540, 384); ctx.lineTo(740, 384); ctx.stroke();
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(620, 300, 40, 34);
  if (lit) {
    const fl = ctx.createRadialGradient(640, 300, 2, 640, 300, 120);
    fl.addColorStop(0, 'rgba(242,201,76,0.95)');
    fl.addColorStop(1, 'rgba(242,201,76,0)');
    ctx.fillStyle = fl;
    ctx.fillRect(520, 180, 240, 240);
    // warm wash across the whole room when the lamp burns
    const wash = ctx.createRadialGradient(640, 320, 20, 640, 320, 560);
    wash.addColorStop(0, 'rgba(242,201,76,0.35)');
    wash.addColorStop(1, 'rgba(242,201,76,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.moveTo(640, 250 + Math.sin(t * 9) * 4);
    ctx.quadraticCurveTo(660, 282, 640, 306);
    ctx.quadraticCurveTo(620, 282, 640, 250 + Math.sin(t * 9) * 4);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(640, 268);
    ctx.quadraticCurveTo(650, 288, 640, 302);
    ctx.quadraticCurveTo(630, 288, 640, 268);
    ctx.fill();
  } else {
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(632, 288, 16, 16);
  }

  // beam when won
  if (s.flags.won || s.flags.crankUsed) {
    const sweep = Math.sin(t * 0.5) * 0.5;
    ctx.save();
    ctx.translate(640, 205);
    ctx.rotate(sweep * 0.6);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(242,201,76,0.85)');
    beam.addColorStop(1, 'rgba(242,201,76,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(560, -130); ctx.lineTo(560, 130); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    // hot core of the beam so it reads as light, not a wash
    const core = ctx.createLinearGradient(0, 0, 560, 0);
    core.addColorStop(0, 'rgba(255,243,196,0.9)');
    core.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(560, -46); ctx.lineTo(560, 46); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // logbook table (hotspot 150,420,140x90)
  ctx.fillStyle = '#5c4023';
  ctx.fillRect(140, 500, 160, 10);
  ctx.fillRect(150, 510, 12, 60);
  ctx.fillRect(278, 510, 12, 60);
  ctx.fillStyle = '#f5f3ee';
  ctx.save(); ctx.translate(220, 470); ctx.rotate(-0.04); ctx.fillRect(-58, -30, 116, 60); ctx.restore();
  ctx.strokeStyle = '#3a2f22'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(172, 460); ctx.lineTo(268, 460); ctx.moveTo(172, 474); ctx.lineTo(268, 474); ctx.stroke();

  // spiral stairs (hotspot 980,380,180x180) — central pole + treads
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(1070, 560); ctx.lineTo(1070, 380); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const y = 560 - i * 34;
    ctx.moveTo(1000, y);
    ctx.quadraticCurveTo(1070, y - 18, 1140, y - 8);
  }
  ctx.stroke();
  ctx.fillStyle = '#5c4a28';
  for (let i = 0; i < 5; i += 1) { ctx.fillRect(1000, 556 - i * 34, 140, 8); }

  // exit door — a round porthole shows the night outside, so it reads as a
  // door out, not a blank panel
  ctx.fillStyle = '#3a2a18';
  rr(ctx, 20, 300, 110, 260, 6); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; rr(ctx, 20, 300, 110, 260, 6); ctx.stroke();
  ctx.fillStyle = '#16283e';
  ctx.beginPath(); ctx.arc(75, 368, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6f3f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(75, 368, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath(); ctx.arc(82, 360, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.cream; ctx.font = 'bold 15px ' + SANS; ctx.fillText('↓ OUTSIDE', 30, 290);

  // Mara stands at the lamp, about to crank — in the warm wash, beside the
  // lens, so the keeper reads as the person doing the job
  keeper(ctx, 470, 530, t);
}

// ---------------------------------------------------------------- HUD ----

function drawTopBar(ctx, s) {
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 0, W, SCENE_TOP);
  ctx.strokeStyle = C.panelLine;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, SCENE_TOP); ctx.lineTo(W, SCENE_TOP); ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.font = 'bold 22px ' + SERIF;
  ctx.fillText('THE LAST LIGHT', 20, 40);
  ctx.fillStyle = C.cream;
  ctx.font = '15px ' + SANS;
  const obj = OBJECTIVES[objective(s)];
  const ow = ctx.measureText(obj).width;
  ctx.fillText(obj, (W - ow) / 2 + 60, 40);
  ctx.fillStyle = C.muted;
  ctx.font = '13px ' + SANS;
  const sceneName = s.scene === 'cottage' ? "Keeper's Cottage" : s.scene === 'cellar' ? 'Cellar' : s.scene === 'path' ? 'Cliff Path' : 'Lamp Room';
  ctx.fillText(sceneName, W - ctx.measureText(sceneName).width - 20, 40);
}

function drawBottomBar(ctx, s, mouse) {
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, SCENE_BOTTOM, W, H - SCENE_BOTTOM);
  ctx.strokeStyle = C.panelLine;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, SCENE_BOTTOM); ctx.lineTo(W, SCENE_BOTTOM); ctx.stroke();
  // inventory slots
  const slot = 76;
  const gap = 10;
  const x0 = 16;
  for (let i = 0; i < 6; i += 1) {
    const x = x0 + i * (slot + gap);
    const y = SCENE_BOTTOM + 22;
    const item = s.inventory[i];
    ctx.fillStyle = item ? '#241c12' : '#14100b';
    rr(ctx, x, y, slot, slot, 10); ctx.fill();
    const isFocusedSlot = item && s.focused === `inv:${item}`;
    ctx.strokeStyle = s.selected === item || isFocusedSlot ? C.lampGold : C.panelLine;
    ctx.lineWidth = s.selected === item || isFocusedSlot ? 3 : 1.5;
    rr(ctx, x, y, slot, slot, 10); ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, x + 10, y + 6, slot - 20);
      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + SANS;
      const name = ITEMS[item].name;
      ctx.fillText(name, x + (slot - ctx.measureText(name).width) / 2, y + slot - 6);
    }
  }
  // log lines
  ctx.font = '13px ' + SANS;
  const logX = x0 + 6 * (slot + gap) + 16;
  s.log.forEach((line, i) => {
    ctx.fillStyle = i === s.log.length - 1 ? C.cream : C.muted;
    ctx.fillText(line.slice(0, 118), logX, SCENE_BOTTOM + 36 + i * 22);
  });
  // hint
  ctx.fillStyle = C.muted;
  ctx.font = '12px ' + SANS;
  ctx.fillText('Click to examine — or Tab to browse, Enter to use. Click an item, then an object, to use it.', logX, SCENE_BOTTOM + 108);
}

function drawHotspotHighlights(ctx, s, mouse, t) {
  const now = performance.now();
  const hots = currentHotspots(s);
  for (let hi = 0; hi < hots.length; hi += 1) {
    const hot = hots[hi];
    const isHover = s.hovered === hot.id;
    const isFocus = s.focused === hot.id;
    const pulse = s.fx.pulse === hot.id ? (now % 600) / 600 : -1;
    // glimmer: a small pulsing gold sparkle at every hotspot's centre, so a
    // static screenshot still shows what is clickable — hover is not the
    // only affordance. Skipped for the hovered/focused one (it has the box).
    if (!isHover && !isFocus) {
      const cx = hot.x + hot.w / 2;
      const cy = hot.y + hot.h / 2;
      const tw = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2 + hi * 1.7));
      ctx.save();
      ctx.globalAlpha = tw;
      const gl = ctx.createRadialGradient(cx, cy, 1, cx, cy, 12);
      gl.addColorStop(0, 'rgba(242,201,76,0.95)');
      gl.addColorStop(1, 'rgba(242,201,76,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(cx - 12, cy - 12, 24, 24);
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (isHover || isFocus) {
      ctx.save();
      ctx.strokeStyle = 'rgba(242,201,76,0.95)';
      ctx.lineWidth = isFocus ? 3.5 : 2.5;
      ctx.setLineDash(isFocus ? [] : [8, 6]);
      rr(ctx, hot.x - 4, hot.y - 4, hot.w + 8, hot.h + 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (pulse >= 0) {
      ctx.save();
      ctx.globalAlpha = 1 - pulse;
      ctx.strokeStyle = C.lampGold;
      ctx.lineWidth = 3;
      const pad = 4 + pulse * 18;
      rr(ctx, hot.x - pad, hot.y - pad, hot.w + pad * 2, hot.h + pad * 2, 12);
      ctx.stroke();
      ctx.restore();
    }
  }
  // exits
  for (const ex of currentExits(s)) {
    if (s.hovered === ex.id || s.focused === ex.id) {
      ctx.save();
      ctx.strokeStyle = 'rgba(242,201,76,0.95)';
      ctx.lineWidth = s.focused === ex.id ? 3.5 : 2.5;
      ctx.setLineDash(s.focused === ex.id ? [] : [8, 6]);
      rr(ctx, ex.x - 4, ex.y - 4, ex.w + 8, ex.h + 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
}

function drawTooltip(ctx, s, mouse) {
  // hover label tooltip (drawn last, above the top bar — never hidden under it)
  // keyboard focus shows the same label when the mouse is not hovering.
  const anchor = s.hovered || s.focused;
  if (!anchor) return;
  const hot = currentHotspots(s).find((h) => h.id === anchor)
    || currentExits(s).find((e) => e.id === anchor);
  if (!hot) return;
  const label = hot.label + (s.selected ? `  —  use ${ITEMS[s.selected].name}` : '');
  ctx.font = 'bold 14px ' + SANS;
  const w = ctx.measureText(label).width + 20;
  // hover anchors to the cursor; keyboard focus anchors to the hotspot itself
  const fromHover = s.hovered != null;
  const mx = fromHover && mouse ? mouse.x : hot.x + hot.w / 2;
  const my = fromHover && mouse ? mouse.y : hot.y + hot.h + 8;
  const x = Math.min(Math.max(mx + 14, 8), W - w - 8);
  const y = Math.max(Math.min(my + 18, SCENE_BOTTOM - 34), SCENE_TOP + 8);
  ctx.fillStyle = 'rgba(15,15,15,0.92)';
  rr(ctx, x, y, w, 26, 6); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1; rr(ctx, x, y, w, 26, 6); ctx.stroke();
  ctx.fillStyle = C.cream;
  ctx.fillText(label, x + 10, y + 18);
}

function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(10,12,16,0.94)';
  ctx.fillRect(0, 0, W, H);
  // lighthouse silhouette
  ctx.fillStyle = '#1a1d22';
  ctx.beginPath(); ctx.moveTo(880, 720); ctx.lineTo(920, 220); ctx.lineTo(1010, 220); ctx.lineTo(1050, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#23282e';
  ctx.fillRect(905, 170, 120, 52);
  const sweep = Math.sin(t * 0.4) * 0.5;
  ctx.save();
  ctx.translate(965, 196);
  ctx.rotate(-0.35 + sweep * 0.3);
  const beam = ctx.createLinearGradient(0, 0, -700, 0);
  beam.addColorStop(0, 'rgba(242,201,76,0.5)');
  beam.addColorStop(1, 'rgba(242,201,76,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-700, -70); ctx.lineTo(-700, 70); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  stars(ctx, 3, 70, 400);
  ctx.fillStyle = C.gold;
  ctx.font = 'bold 64px ' + SERIF;
  ctx.fillText('THE LAST LIGHT', 90, 250);
  ctx.fillStyle = C.pink;
  ctx.font = 'italic 22px ' + SERIF;
  ctx.fillText('A point-and-click tale of one keeper, one storm, and one dark lamp.', 92, 296);
  ctx.fillStyle = C.cream;
  ctx.font = '16px ' + SANS;
  ctx.fillText('The lamp has gone dark and the ships are out there. Find oil, a spark,', 92, 350);
  ctx.fillText('a clean lens and the crank — and bring the light back before dawn.', 92, 376);
  // start button
  const bx = 92, by = 430, bw = 260, bh = 58;
  ctx.fillStyle = C.lampGold;
  rr(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.fillStyle = '#14100b';
  ctx.font = 'bold 20px ' + SANS;
  ctx.fillText('BEGIN THE NIGHT', bx + 34, by + 37);
  ctx.fillStyle = C.muted;
  ctx.font = '13px ' + SANS;
  ctx.fillText('Click objects to examine them. Click an item, then an object, to use it.', 92, 530);
  ctx.fillText('Click two inventory items to combine them. Every click answers.', 92, 552);
  return { x: bx, y: by, w: bw, h: bh };
}

function drawWin(ctx, s, t) {
  ctx.fillStyle = 'rgba(10,12,8,0.38)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(242,201,76,0.8)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = C.lampGold;
  ctx.font = 'bold 58px ' + SERIF;
  const title = 'THE LIGHT IS BACK';
  ctx.fillText(title, (W - ctx.measureText(title).width) / 2, 260);
  ctx.restore();
  ctx.fillStyle = C.cream;
  ctx.font = '19px ' + SANS;
  const line = 'The beam sweeps the sea. Dawn will find the ships safe — because of you, Keeper.';
  ctx.fillText(line, (W - ctx.measureText(line).width) / 2, 310);
  ctx.fillStyle = C.gold;
  ctx.font = '17px ' + SANS;
  const stats = `Solved in ${s.winClicks} clicks · ${Math.floor(s.winSeconds / 60)}m ${String(s.winSeconds % 60).padStart(2, '0')}s`;
  ctx.fillText(stats, (W - ctx.measureText(stats).width) / 2, 350);
  const bx = (W - 240) / 2, by = 400, bw = 240, bh = 54;
  ctx.fillStyle = C.lampGold;
  rr(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.fillStyle = '#14100b';
  ctx.font = 'bold 19px ' + SANS;
  ctx.fillText('PLAY AGAIN', bx + 62, by + 35);
  return { x: bx, y: by, w: bw, h: bh };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let lastFlash = null;
  let flashAt = 0;

  function draw(state, screen, mouse, t) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.night;
    ctx.fillRect(0, 0, W, H);

    if (screen === 'title') {
      drawTitle(ctx, t);
      return { startButton: { x: 92, y: 430, w: 260, h: 58 } };
    }

    if (state.scene === 'cottage') drawCottage(ctx, state, t);
    else if (state.scene === 'cellar') drawCellar(ctx, state, t);
    else if (state.scene === 'path') drawPath(ctx, state, t);
    else drawLighthouse(ctx, state, t);

    drawHotspotHighlights(ctx, state, mouse, t);
    drawTopBar(ctx, state);
    drawBottomBar(ctx, state, mouse);
    drawTooltip(ctx, state, mouse);

    // pickup / use flash: brief gold wash
    if (state.fx.flash && state.fx.flash !== lastFlash) {
      lastFlash = state.fx.flash;
      flashAt = performance.now();
    }
    const fAge = (performance.now() - flashAt) / 450;
    if (fAge < 1 && lastFlash) {
      ctx.save();
      ctx.globalAlpha = (1 - fAge) * 0.16;
      ctx.fillStyle = C.lampGold;
      ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
      ctx.restore();
    }
    // scene fade-in
    if (state.fx.sceneFade > 0) {
      ctx.save();
      ctx.globalAlpha = state.fx.sceneFade * 0.55;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
      ctx.restore();
      state.fx.sceneFade = Math.max(0, state.fx.sceneFade - 0.04);
    }
    // banner (not over the win screen — it has its own title)
    if (state.fx.banner && screen !== 'win' && !state.won) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = C.lampGold;
      ctx.font = 'bold 34px ' + SERIF;
      const b = state.fx.banner;
      const bw = ctx.measureText(b).width + 60;
      rr(ctx, (W - bw) / 2, 110, bw, 58, 10); ctx.fill();
      ctx.fillStyle = '#14100b';
      ctx.fillText(b, (W - ctx.measureText(b).width) / 2, 148);
      ctx.restore();
    }

    if (screen === 'win' || state.won) {
      return { winButton: drawWin(ctx, state, t) };
    }
    return {};
  }

  return { draw, W, H };
}
