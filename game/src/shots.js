// The screenshot scenes behind ?shot=cover|oil|lit|win. Each one plays the real
// rules forward from a fresh world with a fixed seed — real clicks through
// world.use, real steps through world.step — then freezes the storm clock at the
// moment the picture is taken, so the frame is what a short game really looks like
// at that moment and the same seed always gives the same frame. No scene is drawn
// by hand: every pixel comes from the game's own renderer.

import { STEP } from './config.js';
import { pipLine } from './dialogue.js';
import { SCREEN_END, SCREEN_PLAY } from './render.js';

/** The storm seconds the cover shows: mid-crisis, not the opening minute. */
const COVER_STORM = 252; // 04:12
const OIL_STORM = 268; // 04:28
const LIT_STORM = 141; // 02:21
const WIN_STORM = 63; // 01:03

/** Step the world until `ready(state)` is true, at most `limit` seconds. */
function stepUntil(world, ready, limit = 120) {
  for (let t = 0; t < limit / STEP; t += 1) {
    world.step(STEP);
    if (ready(world.state)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (cover, oil, lit or win; any other name is
 * cover) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset(1);
  const state = world.state;
  state.lightningIn = 999;
  state.lightningFlash = 0;

  if (name === 'oil') {
    world.use('oil');
    state.stormLeft = OIL_STORM;
    state.time = 5;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'lit' || name === 'win') {
    world.use('oil');
    world.use('flint');
    world.use('lamp'); // pours the oil
    world.use('lamp'); // strikes the flint: the lamp lights
    // Let the first ship sail in, then guide it home.
    stepUntil(world, (s) => s.ships.length > 0 && s.ships[0].x < 480);
    const first = state.ships[0];
    if (first) world.use('ship', first.x, first.y);
    if (name === 'lit') {
      state.stormLeft = LIT_STORM;
      state.time = 24;
      return { screen: SCREEN_PLAY };
    }
    // Win: let the other two ships arrive and guide them too. The clock is set
    // before the last guide, so the time bonus on the end screen matches it.
    stepUntil(world, (s) => s.shipsSpawned >= 3);
    const remaining = [...state.ships].filter((ship) => !ship.guided);
    remaining.forEach((ship, i) => {
      if (i === remaining.length - 1) state.stormLeft = WIN_STORM;
      world.use('ship', ship.x, ship.y);
    });
    state.time = 48;
    return { screen: SCREEN_END };
  }

  // Cover: both objects in the pack, lamp still dark, storm closing in. The
  // dialogue is Pip's line for this exact progress, as a click on Pip gives it.
  world.use('oil');
  world.use('flint');
  state.dialogue = { speaker: 'PIP', text: pipLine(state) };
  state.stormLeft = COVER_STORM;
  state.time = 8;
  return { screen: SCREEN_PLAY };
}
