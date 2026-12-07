// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. One screen of play (plus the win/lose
// overlays): the point-and-click game starts at once, no title screen hiding the scene.
//
// ?shot=start|play|serve|end stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot. Clicks are resolved in logical
// coordinates: inventory slots first, then the end-panel button, then the hotspots.
import { FIELD, HOTSPOTS, INV_SLOTS } from './config.js';
import { createWorld, EVENT_LOSE, EVENT_WIN } from './world.js';
import { ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PLAY, SCREEN_WIN } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);
const sound = createSound();

/** Expose the world for automated playtests (and for the ?shot= scenes). */
window.__world = world;

function helpers() {
  return {
    objectives: world.objectives(),
    clockText: world.clockText(),
    stars: world.stars(),
  };
}

function announce(message) {
  status.textContent = message;
}

function screenFor() {
  if (world.state.won) return SCREEN_WIN;
  if (world.state.lost) return SCREEN_LOSE;
  return SCREEN_PLAY;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, helpers());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function hitHotspot(p) {
  for (const [id, hs] of Object.entries(HOTSPOTS)) {
    if (p.x >= hs.x - 6 && p.x <= hs.x + hs.w + 6 && p.y >= hs.y - 6 && p.y <= hs.y + hs.h + 6) return id;
  }
  return null;
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let last = performance.now();
  let best = 0;
  try {
    best = Number.parseInt(window.localStorage.getItem('kopi-terakhir-bu-lastri.best') ?? '0', 10) || 0;
  } catch {
    best = 0;
  }
  world.state.best = best;

  function playSoundFor(events) {
    if (events & EVENT_WIN) sound.win();
    else if (events & EVENT_LOSE) sound.lose();
    else if (events) sound.click();
  }

  function handleClick(p) {
    // End panels: click the "Main Lagi" button.
    if (world.state.won || world.state.lost) {
      if (p.x >= 490 && p.x <= 790 && p.y >= 334 && p.y <= 368) {
        world.reset();
        announce('Mulai lagi. Feri berangkat 05:30.');
        sound.click();
      }
      return;
    }
    if (p.key) {
      if (p.key >= '1' && p.key <= '4') {
        const id = world.state.inventory[Number(p.key) - 1];
        if (id) {
          world.selectItem(id);
          sound.click();
          announce(`Dipilih: ${id}.`);
        }
      } else if (p.key === 'Escape') {
        world.state.selected = null;
      }
      return;
    }
    // Inventory slots.
    for (let i = 0; i < INV_SLOTS.length; i += 1) {
      const slot = INV_SLOTS[i];
      if (p.x >= slot.x && p.x <= slot.x + slot.w && p.y >= slot.y && p.y <= slot.y + slot.h) {
        const id = world.state.inventory[i];
        if (id) {
          world.selectItem(id);
          sound.click();
          announce(`Dipilih: ${id}. Klik hotspot untuk menggunakannya.`);
        }
        return;
      }
    }
    const hotspot = hitHotspot(p);
    if (hotspot) {
      const before = world.state.coffeeReady;
      const events = world.clickHotspot(hotspot);
      if (world.state.coffeeReady && !before) sound.pour();
      else if (world.state.stoveOn && hotspot === 'stove') sound.fire();
      else playSoundFor(events);
      announce(world.state.dialogue.text);
      if (events & EVENT_WIN) {
        const score = Math.max(0, 1000 - world.state.steps * 10);
        if (score > best) {
          best = score;
          world.state.best = best;
          try {
            window.localStorage.setItem('kopi-terakhir-bu-lastri.best', String(best));
          } catch {
            // Storage off: best lasts this visit only.
          }
        }
      }
      return;
    }
    world.clickEmpty();
    sound.click();
    announce(world.state.dialogue.text);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART) {
      world.reset();
      announce('Mulai lagi. Feri berangkat 05:30.');
    }
    if (actions & ACTION_MUTE) {
      world.state.muted = sound.toggleMute();
      announce(world.state.muted ? 'Suara mati.' : 'Suara hidup.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    world.state.t += dt;
    handleActions();
    // Hover.
    const p = input.pointer();
    world.state.hover = p.x < 0 ? null : hitHotspot(p);
    canvas.style.cursor = world.state.hover ? 'pointer' : 'default';
    for (const click of input.takeClicks()) handleClick(click);
    renderer.draw(world.state, screenFor(), helpers());
  }

  announce('Kopi Terakhir Bu Lastri. Klik hotspot berlabel emas. Sajikan kopi sebelum 05:30.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
