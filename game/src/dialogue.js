// Every spoken line in the game. Pip the cat remembers what the player has done:
// the line he gives depends on the flags in the world, so the same click says
// something new after each step. Mira speaks when the player examines a thing.

/**
 * Pip's line for the current progress. `flags` is the world state; the order of
 * the checks is the order of the story.
 */
export function pipLine(flags) {
  if (flags.phase === 'won') {
    return 'Three ships safe, and the light holds. The storm can howl all it likes now, Mira.';
  }
  if (flags.phase === 'storm') {
    return 'The storm took the dark. The lamp still waits, Mira. Try again — quicker this time.';
  }
  if (flags.lampLit) {
    const left = 3 - flags.shipsGuided;
    if (left === 0) return 'All three home. Look at that beam go, Mira. Look at it.';
    if (left === 1) return 'One ship left out there. Keep the beam on it — click it as it passes.';
    return `${left} ships still out there. Click each one as it crosses the window, and the light will bring it home.`;
  }
  if (flags.oilPoured && flags.hasFlint) {
    return 'The wick drinks. Now the spark, Mira — strike the flint before the wind takes it.';
  }
  if (flags.oilPoured) {
    return 'Oil in, but no spark. The flint striker is in the toolbox, and the storm is not waiting.';
  }
  if (flags.hasOil && flags.hasFlint) {
    return 'Oil and spark. Pour the oil into the lamp, then strike. The lamp is waiting, Mira.';
  }
  if (flags.hasOil) {
    return 'Oil in hand. The flint striker is in the toolbox — it bites, mind your fingers.';
  }
  if (flags.hasFlint) {
    return 'A spark with nothing to burn. The brass oil can is on the bench, Mira.';
  }
  return 'The storm is coming, Mira. The lamp is dark and the ships are out there. Oil, then spark.';
}

/** Mira's line when the player clicks the great lamp. */
export function lampLine(flags) {
  if (flags.lampLit) return 'The lamp burns bright. Guide the ships home — click each one as it passes.';
  if (flags.oilPoured && flags.hasFlint) return 'Oil in the lamp, flint in hand. Strike!';
  if (flags.oilPoured) return 'Oil in, but no spark. The flint striker is in the toolbox.';
  if (flags.hasOil) return 'The lamp is dry. Pour the oil in first — the brass can is in my pack.';
  return 'The lamp is dry as bone. It needs oil first — the brass can on the bench.';
}

/** Mira's line when the player clicks the storm sea through the window. */
export function seaLine(flags) {
  if (flags.phase === 'won') return 'Three lights on the water, all heading home. We did it, Pip.';
  if (flags.lampLit) {
    const left = 3 - flags.shipsGuided;
    return left === 1
      ? 'One ship left, fighting the swell. The beam will find it.'
      : `${left} ships out there, fighting the swell. The beam will find them.`;
  }
  if (flags.phase === 'storm') return 'Rain like nails. The sea has swallowed the horizon.';
  return 'Three ships out there, fighting the swell. The lamp must burn before the storm swallows them.';
}

/** What the inventory strip says about an object when the player clicks it. */
export function itemLine(item) {
  if (item === 'oil') return 'Brass oil can, still warm from the bench. Lamp oil, thick and gold.';
  if (item === 'flint') return 'Flint striker, sharp as a promise. One good strike and the dark gives up.';
  return '';
}

/** The line shown when a pickup is taken. */
export function pickupLine(item) {
  if (item === 'oil') return 'Oil can in my pack. Now the flint striker, in the toolbox.';
  if (item === 'flint') return 'Flint striker in my pack. One strike and the lamp wakes.';
  return '';
}
