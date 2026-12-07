// Drawing only: the world's state and the current screen in, pixels out. The 1280x480
// playfield is scaled to fit the window and centred. The scene is painted, not flat:
// layered gradients, seeded brush dabs, grain, glow and steam, so the frame reads as a
// painted point-and-click scene. All text sits on its own dark panel — never on a face.
import { FIELD, FONT_SANS, FONT_SERIF, HOTSPOTS, INV_SLOTS, ITEMS, PALETTE } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const rng = createRandom(20261206);
/** Precomputed brush dabs and grain, so every frame paints identically. */
const DABS = [];
for (let i = 0; i < 900; i += 1) {
  DABS.push({ x: rng() * FIELD.width, y: 70 + rng() * 262, r: 2 + rng() * 9, a: 0.03 + rng() * 0.06, c: rng() });
}
const GRAIN = [];
for (let i = 0; i < 500; i += 1) {
  GRAIN.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, r: 0.6 + rng() * 1.4, a: 0.04 + rng() * 0.08 });
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function text(value, x, y, size, color, align, font, weight) {
    context.font = `${weight || ''} ${size}px ${font || FONT_SANS}`.trim();
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function ellipse(x, y, rx, ry, color, alpha) {
    context.globalAlpha = alpha === undefined ? 1 : alpha;
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  function brushPatch(x, y, w, h, colors, n) {
    for (let i = 0; i < n; i += 1) {
      const d = DABS[(i * 37 + Math.floor(x)) % DABS.length];
      const px = x + ((d.x * 7 + i * 13) % Math.max(1, w));
      const py = y + ((d.y * 3 + i * 29) % Math.max(1, h));
      ellipse(px, py, d.r, d.r * 0.6, colors[i % colors.length], d.a);
    }
  }

  function grain() {
    for (const g of GRAIN) ellipse(g.x, g.y, g.r, g.r, g.a > 0.08 ? '#000000' : '#ffffff', g.a);
  }

  // ---------- scene pieces ----------

  function drawWall(t) {
    const g = context.createLinearGradient(0, 70, 0, 332);
    g.addColorStop(0, '#7a5230');
    g.addColorStop(0.55, '#8a5f36');
    g.addColorStop(1, '#5d3a1c');
    context.fillStyle = g;
    context.fillRect(0, 70, FIELD.width, 262);
    brushPatch(0, 70, FIELD.width, 262, ['#a87c4a', '#5d3a1c', '#c99a5e', '#4a2c14'], 260);
    // Wainscot line.
    context.fillStyle = '#3d2410';
    context.fillRect(0, 296, FIELD.width, 4);
  }

  function drawWindow(t) {
    const x = 690, y = 82, w = 260, h = 114;
    // Frame.
    context.fillStyle = '#3d2410';
    context.fillRect(x - 8, y - 8, w + 16, h + 16);
    const g = context.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.5, PALETTE.skyMid);
    g.addColorStop(0.78, PALETTE.skyLow);
    g.addColorStop(1, '#f7c46a');
    context.fillStyle = g;
    context.fillRect(x, y, w, h);
    // Sun + glow.
    const sg = context.createRadialGradient(x + 178, y + 52, 4, x + 178, y + 52, 60);
    sg.addColorStop(0, 'rgba(255,236,170,0.95)');
    sg.addColorStop(0.35, 'rgba(255,190,90,0.55)');
    sg.addColorStop(1, 'rgba(255,190,90,0)');
    context.fillStyle = sg;
    context.fillRect(x, y, w, h);
    ellipse(x + 178, y + 52, 15, 15, '#ffeec0', 0.95);
    // Sea.
    const sea = context.createLinearGradient(0, y + 78, 0, y + h);
    sea.addColorStop(0, '#2a6b7a');
    sea.addColorStop(1, PALETTE.sea);
    context.fillStyle = sea;
    context.fillRect(x, y + 78, w, h - 78);
    context.strokeStyle = 'rgba(247,234,210,0.5)';
    context.lineWidth = 1.5;
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      const yy = y + 84 + i * 5;
      for (let px = x + 4; px < x + w - 4; px += 8) context.lineTo(px, yy + Math.sin(px * 0.3 + i * 2 + t) * 1.5);
      context.stroke();
    }
    // Ship silhouette + containers.
    context.fillStyle = '#241a12';
    context.fillRect(x + 18, y + 66, 120, 12);
    context.fillRect(x + 30, y + 52, 34, 14);
    context.fillRect(x + 68, y + 56, 20, 10);
    context.fillStyle = '#3a2a1a';
    context.fillRect(x + 96, y + 54, 16, 12);
    context.fillStyle = '#8a5a20';
    context.fillRect(x + 150, y + 58, 26, 8);
    context.fillRect(x + 180, y + 58, 26, 8);
    // Mullions.
    context.fillStyle = '#3d2410';
    context.fillRect(x + w / 2 - 3, y, 6, h);
    context.fillRect(x, y + h / 2 - 3, w, 6);
    brushPatch(x, y, w, h, ['#ffffff', '#ffd9a0'], 24);
  }

  function drawLantern(t) {
    const x = 648, y = 96;
    const glow = context.createRadialGradient(x, y + 18, 4, x, y + 18, 74);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    context.fillStyle = glow;
    context.fillRect(x - 80, y - 60, 160, 160);
    context.strokeStyle = '#2a1a0c';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x, 70);
    context.lineTo(x, y);
    context.stroke();
    context.fillStyle = '#1d130b';
    roundRect(x - 14, y, 28, 34, 6);
    context.fill();
    ellipse(x, y + 17, 9, 12, '#ffd98a', 0.95);
    ellipse(x, y + 17, 5, 7, '#fff3c4', 0.95);
  }

  function drawSign() {
    const x = 40, y = 78, w = 224, h = 30;
    context.fillStyle = '#3d2410';
    roundRect(x, y, w, h, 6);
    context.fill();
    context.fillStyle = '#8a6a35';
    context.fillRect(x + 4, y + 4, w - 8, 2);
    text('WARUNG KOPI LASTRI — SEJAK 1978', x + w / 2, y + 20, 13, PALETTE.gold, 'center', FONT_SANS, 'bold');
  }

  function drawFloorAndCounter() {
    // Floor strips at the sides of the counter.
    context.fillStyle = '#2e1c0e';
    context.fillRect(0, 300, 40, 32);
    context.fillRect(960, 300, 320, 32);
    context.strokeStyle = 'rgba(200,150,90,0.25)';
    context.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(960, 306 + i * 7);
      context.lineTo(1280, 306 + i * 7);
      context.stroke();
    }
    // Counter top + front.
    const g = context.createLinearGradient(0, 292, 0, 332);
    g.addColorStop(0, '#9a6a34');
    g.addColorStop(0.25, PALETTE.counter);
    g.addColorStop(1, '#5d3a1c');
    context.fillStyle = g;
    context.fillRect(40, 292, 920, 40);
    context.fillStyle = '#c99a5e';
    context.fillRect(40, 292, 920, 4);
    brushPatch(40, 296, 920, 36, ['#7a4e28', '#a87c4a', '#4a2c14'], 120);
    context.strokeStyle = 'rgba(40,20,8,0.5)';
    for (let px = 130; px < 960; px += 90) {
      context.beginPath();
      context.moveTo(px, 300);
      context.lineTo(px, 332);
      context.stroke();
    }
  }

  function drawSack() {
    const x = 52, y = 196, w = 128, h = 112;
    context.fillStyle = '#3d2410';
    ellipse(x + w / 2, y + h - 4, w / 2, 10, '#000000', 0.3);
    const g = context.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#c8a06a');
    g.addColorStop(0.5, '#a87c4a');
    g.addColorStop(1, '#7d5a30');
    context.fillStyle = g;
    context.beginPath();
    context.moveTo(x + 14, y + 26);
    context.quadraticCurveTo(x + w / 2, y - 6, x + w - 14, y + 26);
    context.lineTo(x + w - 4, y + h - 10);
    context.quadraticCurveTo(x + w / 2, y + h + 4, x + 4, y + h - 10);
    context.closePath();
    context.fill();
    // Burlap weave.
    context.strokeStyle = 'rgba(90,60,25,0.55)';
    context.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      context.beginPath();
      context.moveTo(x + 10 + i * 18, y + 30);
      context.lineTo(x + 8 + i * 18, y + h - 12);
      context.stroke();
    }
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(x + 8, y + 40 + i * 16);
      context.lineTo(x + w - 8, y + 38 + i * 16);
      context.stroke();
    }
    // Cinch + spilled beans.
    context.fillStyle = '#5d3a1c';
    context.fillRect(x + w / 2 - 22, y + 18, 44, 10);
    ellipse(x + w / 2, y + 14, 20, 7, '#8a6a35', 1);
    for (let i = 0; i < 12; i += 1) {
      ellipse(x + 18 + (i * 29) % 96, y + h - 2 + (i % 3) * 3, 4, 3, i % 2 ? '#3a2210' : '#5d3a1c', 1);
    }
  }

  function flame(x, y, s, t) {
    const fl = 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
    const glow = context.createRadialGradient(x, y, 2, x, y, 46 * s);
    glow.addColorStop(0, 'rgba(255,160,40,0.55)');
    glow.addColorStop(1, 'rgba(255,160,40,0)');
    context.fillStyle = glow;
    context.fillRect(x - 50 * s, y - 50 * s, 100 * s, 100 * s);
    context.fillStyle = PALETTE.flame;
    context.beginPath();
    context.moveTo(x - 16 * s, y);
    context.quadraticCurveTo(x - 20 * s, y - 26 * s * fl, x, y - 34 * s * fl);
    context.quadraticCurveTo(x + 20 * s, y - 26 * s * fl, x + 16 * s, y);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.flameCore;
    context.beginPath();
    context.moveTo(x - 8 * s, y);
    context.quadraticCurveTo(x - 10 * s, y - 14 * s * fl, x, y - 20 * s * fl);
    context.quadraticCurveTo(x + 10 * s, y - 14 * s * fl, x + 8 * s, y);
    context.closePath();
    context.fill();
  }

  function steam(x, y, t, strength) {
    context.strokeStyle = `rgba(247,234,210,${0.55 * strength})`;
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const ph = t * 1.4 + i * 2.1;
      context.beginPath();
      context.moveTo(x - 10 + i * 10, y);
      context.bezierCurveTo(x - 16 + i * 10, y - 12, x + 2 + i * 8, y - 20, x - 6 + i * 10 + Math.sin(ph) * 4, y - 30);
      context.stroke();
    }
  }

  function drawStoveAndKettle(state) {
    // Stove box on the counter.
    const g = context.createLinearGradient(208, 218, 208, 310);
    g.addColorStop(0, '#3a3a40');
    g.addColorStop(1, '#17171a');
    context.fillStyle = g;
    roundRect(208, 224, 150, 76, 8);
    context.fill();
    context.fillStyle = '#0c0c0e';
    roundRect(216, 232, 134, 58, 6);
    context.fill();
    // Burner + knobs.
    ellipse(283, 226, 34, 7, '#4a4a52', 1);
    ellipse(283, 226, 22, 4, '#66666e', 1);
    ellipse(232, 272, 6, 6, '#c9b18c', 1);
    ellipse(256, 272, 6, 6, '#c9b18c', 1);
    if (state.stoveOn) flame(283, 224, 1, state.t);
    // Copper kettle above the burner.
    const kg = context.createLinearGradient(232, 150, 336, 222);
    kg.addColorStop(0, '#d98a3e');
    kg.addColorStop(0.5, '#a85e22');
    kg.addColorStop(1, '#7a3e12');
    context.fillStyle = kg;
    context.beginPath();
    context.moveTo(244, 222);
    context.lineTo(240, 178);
    context.quadraticCurveTo(244, 156, 284, 152);
    context.quadraticCurveTo(324, 156, 328, 178);
    context.lineTo(324, 222);
    context.closePath();
    context.fill();
    // Spout + handle + lid.
    context.fillStyle = '#8a4e1a';
    context.beginPath();
    context.moveTo(240, 190);
    context.lineTo(214, 166);
    context.lineTo(222, 158);
    context.lineTo(244, 178);
    context.closePath();
    context.fill();
    context.strokeStyle = '#5d3a1c';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(330, 186, 16, -Math.PI / 2, Math.PI / 2);
    context.stroke();
    ellipse(284, 152, 14, 5, '#5d3a1c', 1);
    ellipse(284, 148, 5, 4, PALETTE.gold, 1);
    brushPatch(240, 160, 90, 60, ['#e8a860', '#7a3e12'], 26);
    if (state.stoveOn) {
      // Flames licking the kettle's sides (the centre flame glows behind it).
      flame(246, 222, 0.5, state.t);
      flame(322, 222, 0.5, state.t);
      // Steam curling from the spout, clear of the CERET label pill.
      steam(220, 162, state.t, state.coffeeReady ? 1 : 0.6);
    }
  }

  function drawLastri(state) {
    const cx = 492;
    // Body: kebaya teal + batik dots, apron cream.
    const g = context.createLinearGradient(cx - 70, 180, cx + 70, 300);
    g.addColorStop(0, '#2e6b6b');
    g.addColorStop(1, '#1d4a4a');
    context.fillStyle = g;
    context.beginPath();
    context.moveTo(cx - 58, 196);
    context.quadraticCurveTo(cx - 72, 250, cx - 66, 300);
    context.lineTo(cx + 66, 300);
    context.quadraticCurveTo(cx + 72, 250, cx + 58, 196);
    context.closePath();
    context.fill();
    for (let i = 0; i < 26; i += 1) {
      ellipse(cx - 50 + (i * 37) % 100, 208 + (i * 23) % 84, 2.5, 2.5, 'rgba(242,201,76,0.7)', 0.8);
    }
    context.fillStyle = '#e8dcc2';
    context.beginPath();
    context.moveTo(cx - 34, 210);
    context.lineTo(cx + 34, 210);
    context.lineTo(cx + 28, 300);
    context.lineTo(cx - 28, 300);
    context.closePath();
    context.fill();
    context.strokeStyle = 'rgba(120,80,40,0.5)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(cx, 212);
    context.lineTo(cx, 300);
    context.stroke();
    // Arms resting on the counter.
    context.fillStyle = '#2e6b6b';
    roundRect(cx - 78, 252, 30, 46, 12);
    context.fill();
    roundRect(cx + 48, 252, 30, 46, 12);
    context.fill();
    ellipse(cx - 62, 296, 13, 9, '#d9a06b', 1);
    ellipse(cx + 62, 296, 13, 9, '#d9a06b', 1);
    // Neck + head.
    context.fillStyle = '#c98f5c';
    context.fillRect(cx - 10, 176, 20, 22);
    const hg = context.createRadialGradient(cx - 12, 138, 6, cx, 150, 42);
    hg.addColorStop(0, '#e8b57e');
    hg.addColorStop(1, '#c98f5c');
    context.fillStyle = hg;
    context.beginPath();
    context.ellipse(cx, 148, 30, 34, 0, 0, Math.PI * 2);
    context.fill();
    // Sanggul (bun) + hair.
    context.fillStyle = '#241a12';
    context.beginPath();
    context.ellipse(cx, 118, 30, 14, 0, Math.PI, 0);
    context.fill();
    ellipse(cx, 112, 13, 11, '#241a12', 1);
    ellipse(cx, 112, 4, 4, PALETTE.gold, 1);
    // Face: eyes, brows, smile, blush.
    context.fillStyle = '#241a12';
    ellipse(cx - 11, 146, 2.6, 3.4, '#241a12', 1);
    ellipse(cx + 11, 146, 2.6, 3.4, '#241a12', 1);
    context.strokeStyle = '#241a12';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - 16, 138);
    context.lineTo(cx - 6, 137);
    context.moveTo(cx + 6, 137);
    context.lineTo(cx + 16, 138);
    context.stroke();
    context.strokeStyle = '#7a3a1a';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(cx, 158, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    ellipse(cx - 20, 158, 5, 3.5, 'rgba(214,90,60,0.45)', 1);
    ellipse(cx + 20, 158, 5, 3.5, 'rgba(214,90,60,0.45)', 1);
    ellipse(cx - 29, 150, 2.5, 2.5, PALETTE.gold, 1);
  }

  function drawDrawer(state) {
    const x = 636, y = 240, w = 128, h = 70;
    context.fillStyle = '#4a2c14';
    context.fillRect(x - 6, y - 6, w + 12, h + 12);
    const g = context.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#8a5f36');
    g.addColorStop(1, '#6e4522');
    context.fillStyle = g;
    context.fillRect(x, y, w, h);
    brushPatch(x, y, w, h, ['#a87c4a', '#4a2c14'], 20);
    if (!state.drawerOpen) {
      ellipse(x + w / 2, y + h / 2, 9, 9, '#d9b36a', 1);
      ellipse(x + w / 2, y + h / 2, 4, 4, '#8a6a35', 1);
      // Padlock.
      context.fillStyle = '#2a1a0c';
      roundRect(x + w / 2 - 8, y + h / 2 + 12, 16, 14, 3);
      context.fill();
      context.strokeStyle = '#d9b36a';
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(x + w / 2, y + h / 2 + 12, 6, Math.PI, 0);
      context.stroke();
    } else {
      // Open drawer: cup inside.
      context.fillStyle = '#2a1a0c';
      context.fillRect(x + 8, y + 6, w - 16, 26);
      context.fillStyle = '#f2ead8';
      roundRect(x + 44, y + 8, 40, 22, 4);
      context.fill();
      context.strokeStyle = '#2e6b8a';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x + 48, y + 20);
      context.lineTo(x + 80, y + 20);
      context.stroke();
      context.strokeStyle = '#7a3a1a';
      context.beginPath();
      context.moveTo(x + 60, y + 12);
      context.lineTo(x + 66, y + 24);
      context.stroke();
    }
  }

  function drawDarma(state) {
    const cx = 1076;
    // Table with white cloth.
    context.fillStyle = '#e8dcc2';
    roundRect(968, 296, 264, 36, 6);
    context.fill();
    brushPatch(968, 296, 264, 36, ['#c9b18c', '#ffffff'], 30);
    context.strokeStyle = 'rgba(120,80,40,0.4)';
    context.beginPath();
    context.moveTo(968, 312);
    context.lineTo(1232, 312);
    context.stroke();
    // Body: khaki shirt.
    const g = context.createLinearGradient(cx - 62, 190, cx + 62, 300);
    g.addColorStop(0, '#a89a6a');
    g.addColorStop(1, '#7a6e42');
    context.fillStyle = g;
    context.beginPath();
    context.moveTo(cx - 56, 200);
    context.quadraticCurveTo(cx - 68, 250, cx - 62, 300);
    context.lineTo(cx + 62, 300);
    context.quadraticCurveTo(cx + 68, 250, cx + 56, 200);
    context.closePath();
    context.fill();
    context.fillStyle = '#6e6238';
    context.fillRect(cx - 4, 204, 8, 92);
    // Left arm holding the letter.
    context.fillStyle = '#a89a6a';
    roundRect(cx - 88, 226, 34, 60, 12);
    context.fill();
    context.fillStyle = '#f2ead8';
    context.save();
    context.translate(cx - 96, 268);
    context.rotate(-0.28);
    context.fillRect(-14, -22, 28, 44);
    context.strokeStyle = '#8a8a7a';
    context.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(-10, -14 + i * 9);
      context.lineTo(10, -14 + i * 9);
      context.stroke();
    }
    context.restore();
    ellipse(cx - 96, 282, 12, 8, '#d9a06b', 1);
    // Right arm on table.
    roundRect(cx + 52, 252, 30, 44, 12);
    context.fill();
    ellipse(cx + 68, 292, 13, 9, '#d9a06b', 1);
    // Neck + head.
    context.fillStyle = '#b57e4e';
    context.fillRect(cx - 10, 172, 20, 22);
    const hg = context.createRadialGradient(cx - 12, 136, 6, cx, 148, 42);
    hg.addColorStop(0, '#d9a06b');
    hg.addColorStop(1, '#b57e4e');
    context.fillStyle = hg;
    context.beginPath();
    context.ellipse(cx, 146, 31, 35, 0, 0, Math.PI * 2);
    context.fill();
    // Cap + moustache.
    context.fillStyle = '#6e6238';
    context.beginPath();
    context.ellipse(cx, 120, 32, 13, 0, Math.PI, 0);
    context.fill();
    context.fillRect(cx - 32, 116, 64, 8);
    ellipse(cx, 116, 32, 5, '#8a7c50', 1);
    context.fillStyle = '#3a2a1a';
    ellipse(cx - 11, 144, 2.6, 3.4, '#3a2a1a', 1);
    ellipse(cx + 11, 144, 2.6, 3.4, '#3a2a1a', 1);
    context.strokeStyle = '#3a2a1a';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - 16, 136);
    context.lineTo(cx - 6, 135);
    context.moveTo(cx + 6, 135);
    context.lineTo(cx + 16, 136);
    context.stroke();
    context.fillStyle = '#4a3220';
    ellipse(cx, 160, 12, 4, '#4a3220', 1);
    context.strokeStyle = '#4a3220';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(cx, 166, 8, 0.2 * Math.PI, 0.8 * Math.PI);
    context.stroke();
    // Cup on the table: empty until served, then full + steam.
    const cupX = cx + 96;
    if (state.served) {
      context.fillStyle = '#f2ead8';
      roundRect(cupX - 12, 272, 24, 20, 3);
      context.fill();
      context.strokeStyle = '#2e6b8a';
      context.beginPath();
      context.moveTo(cupX - 8, 282);
      context.lineTo(cupX + 8, 282);
      context.stroke();
      ellipse(cupX, 272, 10, 3, '#3a2210', 1);
      steam(cupX, 268, state.t, 0.8);
    } else {
      context.fillStyle = '#d9cdb2';
      roundRect(cupX - 12, 272, 24, 20, 3);
      context.fill();
      ellipse(cupX, 272, 10, 3, '#8a7a5a', 1);
    }
    ellipse(cupX, 294, 16, 3, '#c9b18c', 1);
  }

  function drawHotspots(state) {
    const pulse = 0.55 + 0.45 * Math.sin(state.t * 3.2);
    for (const [id, hs] of Object.entries(HOTSPOTS)) {
      const hovered = state.hover === id;
      const done =
        (id === 'stove' && state.stoveOn) ||
        (id === 'drawer' && state.drawerOpen) ||
        (id === 'kettle' && state.coffeeReady) ||
        (id === 'sack' && state.beansInPot) ||
        (id === 'darma' && state.served);
      const ring = done ? '#7ec850' : PALETTE.gold;
      context.save();
      context.globalAlpha = hovered ? 1 : 0.55 + 0.4 * pulse;
      context.strokeStyle = ring;
      context.lineWidth = hovered ? 4 : 2.5;
      context.setLineDash([10, 6]);
      roundRect(hs.x - 6, hs.y - 6, hs.w + 12, hs.h + 12, 12);
      context.stroke();
      context.restore();
      // Label pill above the hotspot; measure the full drawn string (prefix included).
      const label = id === 'drawer' && state.drawerOpen ? 'LACI TERBUKA' : hs.label;
      const display = (done ? '✓ ' : '✦ ') + label;
      const labelY = hs.y - 30;
      context.font = `bold 15px ${FONT_SANS}`;
      const tw = context.measureText(display).width;
      const lx = Math.max(8, Math.min(FIELD.width - tw - 28, hs.x + hs.w / 2 - tw / 2 - 12));
      context.fillStyle = 'rgba(20,12,6,0.88)';
      roundRect(lx, labelY, tw + 24, 24, 12);
      context.fill();
      context.strokeStyle = done ? '#7ec850' : PALETTE.gold;
      context.lineWidth = 1.5;
      roundRect(lx, labelY, tw + 24, 24, 12);
      context.stroke();
      text(display, lx + 12, labelY + 17, 15, done ? '#b8e8a0' : PALETTE.gold, 'left', FONT_SANS, 'bold');
      if (hovered) {
        context.font = `13px ${FONT_SANS}`;
        const hw = context.measureText(hs.hint).width;
        const hx = Math.max(8, Math.min(FIELD.width - hw - 20, hs.x + hs.w / 2 - hw / 2 - 10));
        context.fillStyle = 'rgba(20,12,6,0.92)';
        roundRect(hx, hs.y + hs.h + 8, hw + 20, 22, 11);
        context.fill();
        text(hs.hint, hx + 10, hs.y + hs.h + 23, 13, PALETTE.cream, 'left');
      }
    }
  }

  // ---------- HUD / panels ----------

  function drawHud(state, clockText) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, 50);
    context.fillStyle = PALETTE.hudLine;
    context.fillRect(0, 50, FIELD.width, 2);
    text('KOPI TERAKHIR BU LASTRI', 16, 26, 24, PALETTE.gold, 'left', FONT_SERIF, 'bold');
    text('Warung Pelabuhan Sunda Kelapa — Jakarta', 16, 44, 12, PALETTE.muted, 'left');
    // Objectives, centre.
    const objs = state.objectives || [];
    let ox = 480;
    for (const o of objs) {
      text(o.done ? '☑' : '☐', ox, 30, 16, o.done ? '#7ec850' : PALETTE.cream, 'left');
      text(o.label, ox + 22, 30, 14, o.done ? '#b8e8a0' : PALETTE.cream, 'left');
      ox += 22 + context.measureText(o.label).width + 26;
    }
    // Clock + steps + mute, right: two rows, no overlap.
    text(clockText, 1060, 28, 26, state.clock >= 318 ? '#ff8a6a' : PALETTE.cream, 'left', FONT_SERIF, 'bold');
    text('/ 05:30 feri', 1148, 28, 13, PALETTE.muted, 'left');
    text(`Langkah ${state.steps}`, 1060, 46, 12, PALETTE.muted, 'left');
    text(state.muted ? 'SUARA: MATI [M]' : 'SUARA: ON [M]', 1264, 46, 11, PALETTE.muted, 'right');
    // Rules line.
    context.fillStyle = '#2a1a0c';
    context.fillRect(0, 52, FIELD.width, 18);
    text('Klik hotspot berlabel emas  •  Pilih benda di tas lalu klik hotspot  •  Sajikan kopi sebelum 05:30', FIELD.width / 2, 65, 13, PALETTE.gold, 'center');
  }

  function wrapLine(value, maxWidth, size, font) {
    context.font = `${size}px ${font}`;
    const words = value.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (context.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 2);
  }

  function drawDialogue(state) {
    context.fillStyle = PALETTE.dialog;
    context.fillRect(0, 336, FIELD.width, 62);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, 336);
    context.lineTo(FIELD.width, 336);
    context.stroke();
    text(state.dialogue.speaker, 16, 360, 15, PALETTE.gold, 'left', FONT_SANS, 'bold');
    const lines = wrapLine(state.dialogue.text, 1000, 19, FONT_SERIF);
    lines.forEach((ln, i) => text(ln, 120, 362 + i * 22, 19, PALETTE.cream, 'left', FONT_SERIF, 'italic'));
    if (state.selected) {
      const name = ITEMS[state.selected].name;
      context.fillStyle = 'rgba(242,201,76,0.18)';
      roundRect(1050, 346, 214, 40, 8);
      context.fill();
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 1.5;
      roundRect(1050, 346, 214, 40, 8);
      context.stroke();
      text('DIPILIH:', 1062, 362, 11, PALETTE.gold, 'left', FONT_SANS, 'bold');
      text(name, 1062, 380, 14, PALETTE.cream, 'left', FONT_SANS, 'bold');
    } else {
      text('Klik benda di tas untuk memilih', 1062, 368, 12, PALETTE.muted, 'left');
    }
  }

  function drawItemIcon(id, cx, cy) {
    if (id === 'lighter') {
      context.fillStyle = '#c0392b';
      roundRect(cx - 10, cy - 14, 20, 28, 4);
      context.fill();
      context.fillStyle = '#8a8a92';
      context.fillRect(cx - 4, cy - 20, 8, 7);
      flame(cx, cy - 20, 0.45, 1.2);
    } else if (id === 'key') {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(cx - 6, cy - 4, 8, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(cx + 2, cy - 4);
      context.lineTo(cx + 16, cy - 4);
      context.moveTo(cx + 12, cy - 4);
      context.lineTo(cx + 12, cy + 3);
      context.moveTo(cx + 16, cy - 4);
      context.lineTo(cx + 16, cy + 3);
      context.stroke();
    } else if (id === 'cup') {
      context.fillStyle = '#f2ead8';
      roundRect(cx - 13, cy - 8, 26, 18, 4);
      context.fill();
      context.strokeStyle = '#2e6b8a';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx - 9, cy + 2);
      context.lineTo(cx + 9, cy + 2);
      context.stroke();
      context.strokeStyle = '#7a3a1a';
      context.beginPath();
      context.moveTo(cx - 2, cy - 6);
      context.lineTo(cx + 3, cy + 6);
      context.stroke();
    } else if (id === 'coffee') {
      context.fillStyle = '#f2ead8';
      roundRect(cx - 13, cy - 8, 26, 18, 4);
      context.fill();
      ellipse(cx, cy - 8, 10, 3, '#3a2210', 1);
      steam(cx, cy - 10, 1.2, 0.7);
    } else if (id === 'beans') {
      for (let i = 0; i < 5; i += 1) ellipse(cx - 10 + (i % 3) * 10, cy - 6 + Math.floor(i / 3) * 10, 5, 4, i % 2 ? '#3a2210' : '#5d3a1c', 1);
    }
  }

  function drawInventory(state) {
    context.fillStyle = '#1d130b';
    context.fillRect(0, 398, FIELD.width, 82);
    context.fillStyle = PALETTE.hudLine;
    context.fillRect(0, 398, FIELD.width, 2);
    text('TAS BU LASTRI', 16, 424, 15, PALETTE.gold, 'left', FONT_SANS, 'bold');
    text('Klik benda untuk memilih,', 16, 444, 12, PALETTE.muted, 'left');
    text('klik lagi untuk batal.', 16, 460, 12, PALETTE.muted, 'left');
    for (let i = 0; i < 4; i += 1) {
      const slot = INV_SLOTS[i];
      const id = state.inventory[i];
      const selected = id && state.selected === id;
      context.fillStyle = selected ? 'rgba(242,201,76,0.25)' : 'rgba(0,0,0,0.35)';
      roundRect(slot.x, slot.y, slot.w, slot.h, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.gold : '#6b4a26';
      context.lineWidth = selected ? 3 : 1.5;
      roundRect(slot.x, slot.y, slot.w, slot.h, 8);
      context.stroke();
      if (id) {
        drawItemIcon(id, slot.x + slot.w / 2, slot.y + 26);
        text(ITEMS[id].name, slot.x + slot.w / 2, slot.y + 58, 11, selected ? PALETTE.gold : PALETTE.cream, 'center', FONT_SANS, 'bold');
      } else {
        text('— kosong —', slot.x + slot.w / 2, slot.y + 40, 11, '#6b5a44', 'center');
      }
    }
    // Recipe note, right.
    context.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(736, 406, 528, 66, 8);
    context.fill();
    context.strokeStyle = '#6b4a26';
    context.lineWidth = 1;
    roundRect(736, 406, 528, 66, 8);
    context.stroke();
    text('✎  RESEP BAPAK', 752, 428, 12, PALETTE.gold, 'left', FONT_SANS, 'bold');
    text('Biji robusta + air mendidih + cangkir pusaka.', 752, 448, 13, PALETTE.cream, 'left', FONT_SERIF, 'italic');
    text('Feri 05:30  •  3 tugas  •  Satu cangkir terakhir untuk menyelamatkan warung.', 752, 466, 12, PALETTE.muted, 'left');
  }

  function drawEndPanel(state, won, stars, clockText) {
    context.fillStyle = 'rgba(10,6,3,0.62)';
    context.fillRect(0, 70, FIELD.width, 328);
    const x = 240, y = 86, w = 800, h = 296;
    context.fillStyle = '#241708';
    roundRect(x, y, w, h, 14);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    roundRect(x, y, w, h, 14);
    context.stroke();
    if (won) {
      text('★  WARUNG SELAMAT!  ★', FIELD.width / 2, y + 56, 38, PALETTE.gold, 'center', FONT_SERIF, 'bold');
      text('Pak Darma menyeruput, terdiam, lalu merobek surat gusur itu.', FIELD.width / 2, y + 96, 19, PALETTE.cream, 'center', FONT_SERIF, 'italic');
      text('“Persis seperti kopi almarhum bapakmu, Lastri. Warung ini tetap buka.”', FIELD.width / 2, y + 122, 18, PALETTE.cream, 'center', FONT_SERIF, 'italic');
      const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      text(starText, FIELD.width / 2, y + 168, 34, PALETTE.gold, 'center');
      text(`Waktu: ${clockText}  •  Langkah: ${state.steps}  •  Kopi: tubruk sempurna`, FIELD.width / 2, y + 204, 16, PALETTE.muted, 'center');
      text('Bu Lastri menyeduh satu cangkir lagi — kali ini untuk dirinya sendiri.', FIELD.width / 2, y + 232, 15, PALETTE.muted, 'center', FONT_SERIF, 'italic');
    } else {
      text('FERI BERANGKAT…', FIELD.width / 2, y + 56, 38, '#ff8a6a', 'center', FONT_SERIF, 'bold');
      text('Jam 05:30 lewat. Pak Darma berdiri, surat gusur masih di tangannya.', FIELD.width / 2, y + 96, 19, PALETTE.cream, 'center', FONT_SERIF, 'italic');
      text('Tapi kompor masih hangat — dan Bu Lastri tidak pernah menyerah.', FIELD.width / 2, y + 122, 18, PALETTE.cream, 'center', FONT_SERIF, 'italic');
      text(`Waktu habis: 05:30  •  Langkah: ${state.steps}`, FIELD.width / 2, y + 204, 16, PALETTE.muted, 'center');
    }
    context.fillStyle = 'rgba(242,201,76,0.2)';
    roundRect(FIELD.width / 2 - 150, y + 248, 300, 34, 17);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    roundRect(FIELD.width / 2 - 150, y + 248, 300, 34, 17);
    context.stroke();
    text('Klik di sini untuk Main Lagi', FIELD.width / 2, y + 271, 16, PALETTE.gold, 'center', FONT_SANS, 'bold');
  }

  function drawVignette() {
    const g = context.createRadialGradient(640, 240, 200, 640, 240, 720);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** Paint one frame. `helpers` carries clockText / objectives / stars from the world. */
  function draw(state, screen, helpers) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const st = { ...state, objectives: helpers.objectives, clockText: helpers.clockText };
    drawWall(state.t);
    drawWindow(state.t);
    drawLantern(state.t);
    drawSign();
    drawFloorAndCounter();
    drawSack();
    drawStoveAndKettle(state);
    drawLastri(state);
    drawDrawer(state);
    drawDarma(state);
    drawHotspots(state);
    drawVignette();
    grain();
    drawHud(st, helpers.clockText);
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_WIN) drawEndPanel(state, true, helpers.stars, helpers.clockText);
    else if (screen === SCREEN_LOSE) drawEndPanel(state, false, 0, helpers.clockText);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
