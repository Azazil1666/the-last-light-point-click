// The game state and its rules: what a click does, what the storm does, what the
// ships do, and how the score is counted. Nothing here draws anything; render.js
// paints whatever this state holds. The puzzle is three steps long, in story order:
// take the oil, take the flint, pour the oil, strike the spark, light the lamp,
// then guide three ships home before the storm swallows them.

import {
  FIELD,
  HOTSPOTS,
  LAYOUT,
  LIGHTNING,
  SCORE,
  SHIP_COUNT,
  SHIP_JITTER,
  SHIP_SCHEDULE,
  SHIP_SPEED,
  STEP,
  STORM_SECONDS,
} from './config.js';
import { itemLine, lampLine, pickupLine, pipLine, seaLine } from './dialogue.js';

export const PHASE_PLAY = 'play';
export const PHASE_WON = 'won';
export const PHASE_STORM = 'storm';

/** A fresh world for `seed`: the storm, the lightning and the ships are all seeded. */
export function createWorld(random) {
  const state = {
    seed: 1,
    random,
    time: 0,
    stormLeft: STORM_SECONDS,
    phase: PHASE_PLAY,
    paused: false,
    hasOil: false,
    hasFlint: false,
    oilGone: false,
    flintGone: false,
    oilPoured: false,
    lampLit: false,
    shipsGuided: 0,
    shipsLost: 0,
    ships: [],
    shipsSpawned: 0,
    score: 0,
    winBonus: 0,
    lightningIn: 6,
    lightningFlash: 0,
    litAt: 0,
    beamAngle: -0.5,
    hover: null,
    focus: null,
    selectedItem: null,
    dialogue: { speaker: 'PIP', text: pipLine({}) },
    toast: '',
  };
  return {
    state,
    reset(seed = 1) {
      state.seed = seed;
      state.random = random;
      state.time = 0;
      state.stormLeft = STORM_SECONDS;
      state.phase = PHASE_PLAY;
      state.paused = false;
      state.hasOil = false;
      state.hasFlint = false;
      state.oilGone = false;
      state.flintGone = false;
      state.oilPoured = false;
      state.lampLit = false;
      state.shipsGuided = 0;
      state.shipsLost = 0;
      state.ships = [];
      state.shipsSpawned = 0;
      state.score = 0;
      state.winBonus = 0;
      state.lightningIn = 6;
      state.lightningFlash = 0;
      state.litAt = 0;
      state.beamAngle = -0.5;
      state.hover = null;
      state.focus = null;
      state.selectedItem = null;
      state.dialogue = { speaker: 'PIP', text: pipLine({}) };
      state.toast = '';
    },
    /** One fixed step. Returns a set of event names the loop may announce or sound. */
    step(dt) {
      const events = new Set();
      if (state.paused || state.phase !== PHASE_PLAY) return events;
      state.time += dt;
      // The storm clock only threatens a dark lamp: once it burns, the light holds.
      if (!state.lampLit) {
        state.stormLeft = Math.max(0, state.stormLeft - dt);
        if (state.stormLeft <= 0) {
          state.phase = PHASE_STORM;
          state.dialogue = { speaker: 'PIP', text: pipLine(state) };
          events.add('storm');
          return events;
        }
      }
      // Lightning, seeded: a gap, then a short flash.
      state.lightningIn -= dt;
      if (state.lightningIn <= 0) {
        state.lightningFlash = LIGHTNING.flash;
        state.lightningIn =
          LIGHTNING.minGap + state.random() * (LIGHTNING.maxGap - LIGHTNING.minGap);
        events.add('thunder');
      }
      if (state.lightningFlash > 0) state.lightningFlash = Math.max(0, state.lightningFlash - dt);
      // The beam sweeps across the sea once the lamp is lit.
      if (state.lampLit) state.beamAngle = -0.25 + 0.35 * Math.sin(state.time * 0.45);
      // Ships arrive on a seeded schedule after the lamp is lit, and sail on.
      if (state.lampLit && state.shipsSpawned < SHIP_COUNT) {
        const due =
          SHIP_SCHEDULE[state.shipsSpawned] + (state.random() * 2 - 1) * SHIP_JITTER;
        if (state.time - state.litAt >= due) {
          state.ships.push({
            id: state.shipsSpawned,
            x: LAYOUT.window.x + LAYOUT.window.w + 30,
            y: LAYOUT.window.y + 300 + state.shipsSpawned * 26,
            speed: SHIP_SPEED,
            guided: false,
          });
          state.shipsSpawned += 1;
          events.add('ship');
        }
      }
      for (const ship of state.ships) {
        if (ship.guided) {
          ship.x -= ship.speed * 0.4 * dt;
          continue;
        }
        ship.x -= ship.speed * dt;
        if (ship.x < LAYOUT.window.x - 70) {
          ship.gone = true;
          state.shipsLost += 1;
          state.dialogue = {
            speaker: 'MIRA',
            text: 'A ship slipped past in the dark. The light was not on it in time.',
          };
          events.add('lost');
        }
      }
      state.ships = state.ships.filter((ship) => !ship.gone);
      return events;
    },
    /** Which hotspot (or ship) holds point (x, y) in logical coordinates, if any. */
    hotspotAt(x, y) {
      // Ships are checked first: they move, and they are the win.
      for (const ship of state.ships) {
        if (!ship.guided && Math.abs(x - ship.x) < 46 && Math.abs(y - ship.y) < 30) {
          return 'ship';
        }
      }
      // Pip sits in front of the window, so he answers before the sea does.
      const order = ['pip', 'oil', 'flint', 'lamp', 'window'];
      for (const id of order) {
        const r = HOTSPOTS[id];
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return id;
      }
      return null;
    },
    /** The hotspots Tab can reach right now: taken pickups leave the list. */
    tabbables() {
      const list = [];
      if (!state.oilGone) list.push('oil');
      if (!state.flintGone) list.push('flint');
      list.push('lamp', 'pip', 'window');
      return list;
    },
    /** Use the named hotspot (or a ship) at point (x, y). Returns the sound to play. */
    use(id, x = 0, y = 0) {
      if (state.phase === PHASE_STORM) {
        this.reset(state.seed);
        return 'click';
      }
      if (state.phase === PHASE_WON) return 'click';
      if (id === 'ship') return this.guideShip(x, y);
      if (id === 'oil') {
        if (state.oilGone) {
          state.dialogue = { speaker: 'MIRA', text: 'The oil can is in my pack already.' };
          return 'click';
        }
        state.hasOil = true;
        state.oilGone = true;
        state.score += SCORE.pickup;
        state.dialogue = { speaker: 'MIRA', text: pickupLine('oil') };
        return 'pickup';
      }
      if (id === 'flint') {
        if (state.flintGone) {
          state.dialogue = { speaker: 'MIRA', text: 'The flint striker is in my pack already.' };
          return 'click';
        }
        state.hasFlint = true;
        state.flintGone = true;
        state.score += SCORE.pickup;
        state.dialogue = { speaker: 'MIRA', text: pickupLine('flint') };
        return 'pickup';
      }
      if (id === 'lamp') {
        if (state.lampLit) {
          state.dialogue = { speaker: 'MIRA', text: lampLine(state) };
          return 'click';
        }
        if (state.oilPoured && state.hasFlint) {
          state.lampLit = true;
          state.litAt = state.time;
          state.score += SCORE.lit;
          state.dialogue = { speaker: 'PIP', text: pipLine(state) };
          return 'light';
        }
        if (state.oilPoured && !state.hasFlint) {
          state.dialogue = { speaker: 'MIRA', text: lampLine(state) };
          return 'click';
        }
        if (state.hasOil) {
          state.oilPoured = true;
          state.hasOil = false;
          state.score += SCORE.pour;
          state.dialogue = { speaker: 'MIRA', text: 'The wick drinks it up. Now a spark — the flint striker.' };
          return 'pour';
        }
        state.dialogue = { speaker: 'MIRA', text: lampLine(state) };
        return 'click';
      }
      if (id === 'pip') {
        state.dialogue = { speaker: 'PIP', text: pipLine(state) };
        return 'talk';
      }
      if (id === 'window') {
        state.dialogue = { speaker: 'MIRA', text: seaLine(state) };
        return 'click';
      }
      return 'click';
    },
    /** Guide the ship under the click: the scored loop after the lamp is lit. */
    guideShip(x, y) {
      const ship =
        state.ships.find((s) => !s.guided && Math.abs(x - s.x) < 46 && Math.abs(y - s.y) < 30) ??
        state.ships.find((s) => !s.guided);
      if (!ship) return 'click';
      ship.guided = true;
      state.shipsGuided += 1;
      state.score += SCORE.ship;
      if (state.shipsGuided >= SHIP_COUNT) {
        state.phase = PHASE_WON;
        state.winBonus = Math.round(state.stormLeft) * SCORE.winBonusPerSecond;
        state.score += state.winBonus;
        state.dialogue = { speaker: 'PIP', text: pipLine(state) };
        return 'win';
      }
      state.dialogue = { speaker: 'PIP', text: pipLine(state) };
      return 'bell';
    },
    /** Examine an inventory object: it says what it is for. */
    examine(item) {
      state.selectedItem = item;
      state.dialogue = { speaker: 'MIRA', text: itemLine(item) };
      return 'click';
    },
    /** How many of the three goal steps are done: oil, flint, lamp. */
    goalDone() {
      return (state.oilPoured || state.hasOil ? 1 : 0) + (state.hasFlint ? 1 : 0) + (state.lampLit ? 1 : 0);
    },
  };
}

/** The fixed-step alias the loop and the shots share. */
export { STEP };
