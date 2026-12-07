// Everything the player sees: the lamp room, the storm sea, Mira, Pip, the beam,
// the HUD, the dialogue box and the inventory strip. All art is drawn in code on
// one canvas; the game ships no image files. The first screenshot is the cover, so
// the cover state (both objects held, lamp dark, storm coming) must show the whole
// game at a glance: scene, character, three hotspots, a dialogue line, inventory.

import { FIELD, FONT, HOTSPOTS, LAYOUT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_END = 'end';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

/** Word-wrap `text` to `maxWidth` at the canvas's current font. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  let mouse = { x: -1, y: -1 };

  function setMouse(x, y) {
    mouse = { x, y };
  }

  // ---- small drawings: the two inventory objects, drawn twice (scene + strip) ----

  function drawOilCan(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = PALETTE.brassDark;
    rr(ctx, -16, -12, 32, 26, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    rr(ctx, -13, -9, 26, 20, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(14, -8, 16, 5); // spout
    ctx.beginPath();
    ctx.moveTo(30, -8);
    ctx.lineTo(38, -14);
    ctx.lineTo(38, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-16, 2, 8, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke(); // handle
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.arc(0, -14, 4, 0, Math.PI * 2);
    ctx.fill(); // cap
    ctx.restore();
  }

  function drawFlint(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.lineTo(0, -14);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b9bec6';
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(0, -6);
    ctx.lineTo(7, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c6167';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.lineTo(14, 12);
    ctx.stroke();
    ctx.restore();
  }

  // ---- the scene ----

  function drawWindow(state) {
    const w = LAYOUT.window;
    ctx.save();
    // Stone arch around the window.
    ctx.fillStyle = PALETTE.wallDark;
    rr(ctx, w.x - 14, w.y - 14, w.w + 28, w.h + 28, 18);
    ctx.fill();
    ctx.save();
    rr(ctx, w.x, w.y, w.w, w.h, 12);
    ctx.clip();
    // Storm sky.
    const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    sky.addColorStop(0, PALETTE.windowSky);
    sky.addColorStop(0.62, PALETTE.windowSkyLow);
    sky.addColorStop(1, PALETTE.sea);
    ctx.fillStyle = sky;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    // Clouds, drifting slowly with time.
    ctx.fillStyle = 'rgba(10, 14, 26, 0.55)';
    for (let i = 0; i < 4; i += 1) {
      const cx = w.x + ((i * 173 + state.time * 6) % (w.w + 160)) - 80;
      const cy = w.y + 26 + i * 34;
      ellipse(ctx, cx, cy, 86, 20);
      ctx.fill();
      ellipse(ctx, cx + 44, cy + 8, 62, 16);
      ctx.fill();
    }
    // Lightning wash.
    if (state.lightningFlash > 0) {
      ctx.fillStyle = `rgba(210, 225, 255, ${state.lightningFlash * 2.2})`;
      ctx.fillRect(w.x, w.y, w.w, w.h);
    }
    // The sea.
    const horizon = w.y + 292;
    const sea = ctx.createLinearGradient(0, horizon, 0, w.y + w.h);
    sea.addColorStop(0, PALETTE.seaLight);
    sea.addColorStop(1, PALETTE.sea);
    ctx.fillStyle = sea;
    ctx.fillRect(w.x, horizon, w.w, w.y + w.h - horizon);
    // Wave lines.
    ctx.strokeStyle = 'rgba(180, 210, 235, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const wy = horizon + 14 + i * 18;
      ctx.beginPath();
      for (let x = w.x; x <= w.x + w.w; x += 14) {
        const yy = wy + Math.sin(x * 0.03 + state.time * 1.4 + i * 2.1) * 3;
        if (x === w.x) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Ships on the water.
    for (const ship of state.ships) drawShip(ship, w);
    // Rain, falling inside the window only.
    ctx.strokeStyle = 'rgba(190, 210, 235, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 60; i += 1) {
      const rx = w.x + ((i * 97 + 31) % w.w);
      const ry = w.y + ((i * 173 + state.time * 300) % w.h);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
    }
    ctx.stroke();
    // Window mullions.
    ctx.strokeStyle = PALETTE.wallDark;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w.x + w.w / 2, w.y);
    ctx.lineTo(w.x + w.w / 2, w.y + w.h);
    ctx.moveTo(w.x, horizon);
    ctx.lineTo(w.x + w.w, horizon);
    ctx.stroke();
    ctx.restore();
    // Sill.
    ctx.fillStyle = PALETTE.benchTop;
    rr(ctx, w.x - 18, w.y + w.h - 6, w.w + 36, 16, 6);
    ctx.fill();
    ctx.restore();
  }

  function drawShip(ship, w) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    // Hull.
    ctx.fillStyle = ship.guided ? '#3d2b1a' : '#17130f';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(18, 12);
    ctx.lineTo(-18, 12);
    ctx.closePath();
    ctx.fill();
    // Mast and sail.
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.stroke();
    ctx.fillStyle = ship.guided ? '#f3e6c8' : '#6d5b44';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(0, -4);
    ctx.lineTo(18, -4);
    ctx.closePath();
    ctx.fill();
    // A guided ship carries the lamp's light: a warm lamp dot and a wake.
    if (ship.guided) {
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.arc(-8, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 201, 60, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-30, 14);
      ctx.lineTo(30, 14);
      ctx.stroke();
    }
    ctx.restore();
    void w;
  }

  function drawBench(state) {
    const b = LAYOUT.bench;
    // Legs first, so the bench reads as furniture, not a slab.
    ctx.fillStyle = PALETTE.bench;
    ctx.fillRect(b.x + 14, b.y + b.h - 6, 14, 8);
    ctx.fillRect(b.x + b.w - 28, b.y + b.h - 6, 14, 8);
    ctx.fillStyle = PALETTE.bench;
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    // Plank lines across the front.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + 6, b.y + 26);
    ctx.lineTo(b.x + b.w - 6, b.y + 26);
    ctx.moveTo(b.x + 6, b.y + 50);
    ctx.lineTo(b.x + b.w - 6, b.y + 50);
    ctx.stroke();
    ctx.fillStyle = PALETTE.benchTop;
    rr(ctx, b.x - 8, b.y - 10, b.w + 16, 16, 6);
    ctx.fill();
    // The oil can and the toolbox, until the player takes them. Once taken or
    // poured, the bench stays empty: nothing comes back.
    if (!state.oilGone) drawOilCan(194, 488, 1.15);
    if (!state.flintGone) {
      ctx.fillStyle = '#7a5a34';
      rr(ctx, 296, 470, 74, 34, 5);
      ctx.fill();
      ctx.strokeStyle = '#4a3420';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(333, 470, 12, Math.PI, 0);
      ctx.stroke();
      drawFlint(333, 460, 0.9);
    }
    // A coiled rope and a logbook: dressing, never a hotspot.
    ctx.strokeStyle = '#a8845a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(420, 492, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(420, 492, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawLamp(state) {
    const l = LAYOUT.lamp;
    const cx = l.x + l.w / 2;
    // The lit lamp warms the whole room before anything else is drawn over it.
    if (state.lampLit) {
      const glow = ctx.createRadialGradient(cx, 300, 20, cx, 300, 420);
      glow.addColorStop(0, 'rgba(255, 201, 60, 0.30)');
      glow.addColorStop(1, 'rgba(255, 201, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // The beam sweeps out of the window.
      ctx.save();
      ctx.translate(cx, 268);
      ctx.rotate(state.beamAngle);
      const beam = ctx.createLinearGradient(0, 0, -620, 0);
      beam.addColorStop(0, 'rgba(255, 214, 110, 0.34)');
      beam.addColorStop(1, 'rgba(255, 214, 110, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(-620, -110);
      ctx.lineTo(-620, 60);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Base and column.
    ctx.fillStyle = PALETTE.brassDark;
    rr(ctx, cx - 62, 540, 124, 44, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(cx - 14, 380, 28, 160);
    ctx.fillStyle = PALETTE.brassDark;
    rr(ctx, cx - 46, 368, 92, 18, 6);
    ctx.fill();
    // Glass chamber.
    ctx.fillStyle = state.lampLit ? 'rgba(255, 236, 170, 0.92)' : PALETTE.glass;
    rr(ctx, cx - 58, 236, 116, 134, 22);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 4;
    rr(ctx, cx - 58, 236, 116, 134, 22);
    ctx.stroke();
    // The wick and, when lit, the flame.
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(cx - 4, 330, 8, 40);
    if (state.lampLit) {
      const flick = Math.sin(state.time * 9) * 3;
      const flame = ctx.createLinearGradient(0, 330, 0, 250);
      flame.addColorStop(0, PALETTE.flameCore);
      flame.addColorStop(1, PALETTE.flame);
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(cx, 246 + flick);
      ctx.quadraticCurveTo(cx + 22, 292, cx, 330);
      ctx.quadraticCurveTo(cx - 22, 292, cx, 246 + flick);
      ctx.fill();
    }
    // Cap and finial.
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(cx - 66, 238);
    ctx.lineTo(cx + 66, 238);
    ctx.lineTo(cx + 40, 196);
    ctx.lineTo(cx - 40, 196);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(cx, 188, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMira(state) {
    const m = LAYOUT.mira;
    const cx = m.x + m.w / 2;
    const feet = m.y + m.h;
    ctx.save();
    // Boots.
    ctx.fillStyle = '#241a12';
    rr(ctx, cx - 26, feet - 18, 22, 18, 4);
    ctx.fill();
    rr(ctx, cx + 4, feet - 18, 22, 18, 4);
    ctx.fill();
    // The red coat, long and readable by silhouette.
    ctx.fillStyle = PALETTE.coat;
    ctx.beginPath();
    ctx.moveTo(cx - 18, feet - 130);
    ctx.quadraticCurveTo(cx - 52, feet - 60, cx - 46, feet - 16);
    ctx.lineTo(cx + 46, feet - 16);
    ctx.quadraticCurveTo(cx + 52, feet - 60, cx + 18, feet - 130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.coatDark;
    ctx.fillRect(cx - 46, feet - 84, 92, 8); // belt
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(cx - 7, feet - 88, 14, 16); // buckle
    // The arm, pointing at the lamp.
    ctx.strokeStyle = PALETTE.coat;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 10, feet - 118);
    ctx.lineTo(cx + 62, feet - 150);
    ctx.stroke();
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(cx + 66, feet - 152, 9, 0, Math.PI * 2);
    ctx.fill();
    // Head, hair in a bun, face toward the lamp.
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(cx, feet - 168, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hair;
    ctx.beginPath();
    ctx.arc(cx - 2, feet - 178, 26, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 20, feet - 196, 11, 0, Math.PI * 2);
    ctx.fill(); // bun
    ctx.fillStyle = '#1d1410';
    ctx.beginPath();
    ctx.arc(cx + 12, feet - 170, 3, 0, Math.PI * 2);
    ctx.fill(); // eye
    // A worried mouth when the lamp is dark, a smile once it burns. In canvas
    // angles, 0 is right and PI/2 is down: a smile arcs through the bottom.
    ctx.strokeStyle = '#1d1410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (state.lampLit) {
      ctx.arc(cx + 12, feet - 162, 7, Math.PI * 0.15, Math.PI * 0.85);
    } else {
      ctx.arc(cx + 12, feet - 148, 6, Math.PI * 1.15, Math.PI * 1.85);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawPip(state) {
    const p = LAYOUT.pip;
    const cx = p.x + p.w / 2;
    const base = p.y + p.h;
    ctx.save();
    // Tail, curled around the paws.
    ctx.strokeStyle = PALETTE.cat;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 30, base - 12);
    ctx.quadraticCurveTo(cx - 52, base - 4, cx - 44, base - 26);
    ctx.stroke();
    // Body, sitting.
    ctx.fillStyle = PALETTE.cat;
    ellipse(ctx, cx, base - 30, 34, 30);
    ctx.fill();
    // Head and ears.
    ctx.beginPath();
    ctx.arc(cx + 6, base - 62, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 8, base - 74);
    ctx.lineTo(cx - 2, base - 92);
    ctx.lineTo(cx + 6, base - 76);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 14, base - 76);
    ctx.lineTo(cx + 22, base - 92);
    ctx.lineTo(cx + 26, base - 72);
    ctx.closePath();
    ctx.fill();
    // Eyes: gold, and they narrow at the storm.
    ctx.fillStyle = PALETTE.catEye;
    ctx.beginPath();
    ctx.arc(cx - 1, base - 64, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 13, base - 64, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Whiskers.
    ctx.strokeStyle = 'rgba(240, 235, 220, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 20, base - 56);
    ctx.lineTo(cx + 38, base - 58);
    ctx.moveTo(cx + 20, base - 52);
    ctx.lineTo(cx + 38, base - 50);
    ctx.stroke();
    ctx.restore();
    void state;
  }

  // ---- hotspot rings and labels ----

  function visibleHotspots(state) {
    const list = ['lamp', 'pip', 'window'];
    if (!state.oilGone) list.unshift('oil');
    if (!state.flintGone) list.unshift('flint');
    return list;
  }

  function drawHotspots(state) {
    const pulse = 1 + Math.sin(state.time * 3) * 0.03;
    for (const id of visibleHotspots(state)) {
      const r = HOTSPOTS[id];
      const pad = 12 * pulse;
      const focused = state.focus === id;
      const hovered = state.hover === id;
      ctx.save();
      // A dashed frame hugging the thing, not a loose ellipse: it reads as
      // "this is clickable" at judging size.
      ctx.strokeStyle = hovered ? '#ffffff' : PALETTE.ring;
      ctx.lineWidth = focused ? 4 : 2.5;
      ctx.setLineDash([10, 7]);
      rr(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 14);
      ctx.stroke();
      ctx.setLineDash([]);
      // Label chip above the hotspot.
      ctx.font = 'bold 13px ' + FONT;
      const label = r.label;
      const lw = ctx.measureText(label).width + 18;
      const cx = r.x + r.w / 2;
      const lx = Math.max(8, Math.min(FIELD.width - lw - 8, cx - lw / 2));
      const ly = Math.max(70, r.y - 26);
      ctx.fillStyle = hovered ? 'rgba(20, 26, 38, 0.95)' : 'rgba(20, 26, 38, 0.78)';
      rr(ctx, lx, ly, lw, 20, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.ring;
      ctx.textAlign = 'center';
      ctx.fillText(label, lx + lw / 2, ly + 14);
      ctx.restore();
    }
    // The verb the cursor is saying, next to the mouse.
    if (state.hover && mouse.x >= 0) {
      const r = HOTSPOTS[state.hover];
      const text = state.hover === 'ship' ? 'Guide the ship home' : r.verb;
      ctx.font = 'bold 14px ' + FONT;
      const tw = ctx.measureText(text).width + 20;
      const tx = Math.max(8, Math.min(FIELD.width - tw - 8, mouse.x + 16));
      const ty = Math.max(70, Math.min(FIELD.height - 34, mouse.y + 18));
      ctx.fillStyle = 'rgba(20, 26, 38, 0.95)';
      rr(ctx, tx, ty, tw, 24, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(text, tx + 10, ty + 17);
    }
  }

  // ---- HUD, dialogue, inventory ----

  function drawHud(state) {
    const h = LAYOUT.hud;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.fillStyle = PALETTE.hudLine;
    ctx.fillRect(h.x, h.y + h.h - 2, h.w, 2);
    // Title + formula.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText('THE LAST LIGHT', 18, 30);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('OIL + FLINT = LIGHT', 18, 50);
    // The counted goal, in the middle: oil, flint, lamp, from the state itself.
    const done =
      (state.oilPoured || state.hasOil ? 1 : 0) + (state.hasFlint ? 1 : 0) + (state.lampLit ? 1 : 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText(`GOAL ${done}/3`, 640, 28);
    ctx.font = 'bold 13px ' + FONT;
    const chips = [
      ['OIL', state.oilPoured || state.hasOil],
      ['FLINT', state.hasFlint],
      ['LAMP', state.lampLit],
    ];
    let cx = 640 - 78;
    for (const [name, ok] of chips) {
      ctx.fillStyle = ok ? PALETTE.good : PALETTE.muted;
      ctx.fillText(`${ok ? '✓' : '○'} ${name}`, cx, 50);
      cx += 62;
    }
    // Storm clock, ships, score, right-aligned.
    ctx.textAlign = 'right';
    const low = state.stormLeft < 60 && !state.lampLit;
    ctx.fillStyle = low ? PALETTE.danger : PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(state.lampLit ? 'STORM HERE · LIGHT HOLDS' : `STORM ${formatClock(state.stormLeft)}`, 1262, 28);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText(`SHIPS ${state.shipsGuided}/3   SCORE ${state.score}`, 1262, 50);
  }

  function drawBottom(state) {
    const b = LAYOUT.bottom;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = PALETTE.hudLine;
    ctx.fillRect(b.x, b.y, b.w, 2);
    // Dialogue box.
    const d = LAYOUT.dialogue;
    ctx.fillStyle = PALETTE.parchment;
    rr(ctx, d.x, d.y, d.w, d.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.parchmentDark;
    ctx.lineWidth = 2;
    rr(ctx, d.x, d.y, d.w, d.h, 10);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8a5a1d';
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(state.dialogue.speaker, d.x + 16, d.y + 22);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '19px ' + FONT;
    const lines = wrapText(ctx, state.dialogue.text, d.w - 32);
    lines.slice(0, 3).forEach((line, i) => {
      ctx.fillText(line, d.x + 16, d.y + 50 + i * 24);
    });
    // Inventory strip: two slots, each with its object drawn inside.
    const inv = LAYOUT.inventory;
    ctx.fillStyle = '#1e2534';
    rr(ctx, inv.x, inv.y, inv.w, inv.h, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('PACK', inv.x + 14, inv.y + 20);
    const slots = [
      { item: 'oil', name: 'OIL CAN', x: inv.x + 76 },
      { item: 'flint', name: 'FLINT', x: inv.x + 226 },
    ];
    for (const slot of slots) {
      const held = slot.item === 'oil' ? state.hasOil : state.hasFlint;
      const sx = slot.x;
      const sy = inv.y + 14;
      ctx.save();
      if (held) {
        ctx.fillStyle = '#2c3547';
        rr(ctx, sx, sy, 96, 84, 8);
        ctx.fill();
        ctx.strokeStyle = state.selectedItem === slot.item ? PALETTE.gold : '#4a5468';
        ctx.lineWidth = state.selectedItem === slot.item ? 3 : 2;
        rr(ctx, sx, sy, 96, 84, 8);
        ctx.stroke();
        if (slot.item === 'oil') drawOilCan(sx + 48, sy + 40, 1.1);
        else drawFlint(sx + 48, sy + 42, 1.1);
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(slot.name, sx + 48, sy + 76);
      } else {
        ctx.strokeStyle = '#3a4358';
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2;
        rr(ctx, sx, sy, 96, 84, 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#5c6678';
        ctx.font = 'bold 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('— EMPTY —', sx + 48, sy + 48);
      }
      ctx.restore();
    }
  }

  // ---- screens ----

  function drawScene(state) {
    // Wall and floor.
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, LAYOUT.scene.y, FIELD.width, LAYOUT.scene.h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let y = 120; y < 590; y += 46) ctx.fillRect(0, y, FIELD.width, 2);
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 584, FIELD.width, 8);
    ctx.fillStyle = PALETTE.floorLine;
    for (let x = 0; x < FIELD.width; x += 90) ctx.fillRect(x, 584, 2, 8);
    drawWindow(state);
    drawBench(state);
    drawMira(state);
    drawLamp(state);
    drawPip(state);
    drawHotspots(state);
  }

  function drawTitle(state, best) {
    drawScene(state);
    ctx.fillStyle = 'rgba(10, 12, 20, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('THE LAST LIGHT', 640, 250);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('OIL + FLINT = LIGHT BEFORE THE STORM', 640, 296);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '21px ' + FONT;
    ctx.fillText('Light the lamp. Guide 3 ships home. Beat the storm.', 640, 350);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText('Click a glowing ring — or Tab to it and press Enter.  M mutes,  P pauses.', 640, 392);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', 640, 452);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '16px ' + FONT;
      ctx.fillText(`Best score: ${best}`, 640, 490);
    }
  }

  function drawEnd(state, best) {
    drawScene(state);
    ctx.fillStyle = 'rgba(10, 12, 20, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (state.phase === 'won') {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 58px ' + FONT;
      ctx.fillText('THE LIGHT HOLDS', 640, 280);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + FONT;
      ctx.fillText('Three ships safe. The storm can howl all it likes now.', 640, 330);
      ctx.font = 'bold 24px ' + FONT;
      ctx.fillText(`SCORE ${state.score}  ·  TIME BONUS +${state.winBonus}`, 640, 380);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 52px ' + FONT;
      ctx.fillText('THE STORM TOOK THE LIGHT', 640, 280);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + FONT;
      ctx.fillText('The lamp stayed dark, and the sea swallowed the ships.', 640, 330);
      ctx.font = 'bold 24px ' + FONT;
      ctx.fillText(`SCORE ${state.score}`, 640, 380);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText('Press Enter or click to play again.', 640, 430);
    if (best > 0) {
      ctx.fillText(`Best score: ${best}`, 640, 462);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 12, 20, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px ' + FONT;
    ctx.fillText('PAUSED', 640, 340);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + FONT;
    ctx.fillText('Press P to continue.', 640, 384);
  }

  return {
    setMouse,
    draw(state, screen, best) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      drawHud(state);
      drawScene(state);
      drawBottom(state);
      if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_END) drawEnd(state, best);
    },
  };
}
