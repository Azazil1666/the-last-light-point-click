// Every tuning number, colour and layout rect in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. All art is drawn in code: no image or audio files ship with the game.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of storm warning at the start of a game: light the lamp before it runs out. */
export const STORM_SECONDS = 300;

/** Score for each deed. The win bonus is the storm seconds left, times two. */
export const SCORE = { pickup: 10, pour: 25, spark: 25, lit: 100, ship: 100, winBonusPerSecond: 2 };

/** Ships appear this long (seconds) after the lamp is lit, plus a seeded jitter. */
export const SHIP_SCHEDULE = [6, 14, 22];
export const SHIP_JITTER = 2;
export const SHIP_SPEED = 22;
export const SHIP_COUNT = 3;

/** Lightning: a flash every few seconds, seeded, so the storm feels alive. */
export const LIGHTNING = { minGap: 7, maxGap: 13, flash: 0.18 };

export const PALETTE = {
  hud: '#141a26',
  hudLine: '#2c3547',
  wall: '#3a2f2b',
  wallDark: '#2c2320',
  floor: '#4a3428',
  floorLine: '#5d4433',
  windowSky: '#1d2b4a',
  windowSkyLow: '#3d2f4d',
  sea: '#16283e',
  seaLight: '#2b4a68',
  bench: '#6b4a2f',
  benchTop: '#8a6238',
  brass: '#d9a441',
  brassDark: '#9c7426',
  glass: '#cfe8ef',
  flame: '#ffc93c',
  flameCore: '#fff3b0',
  beam: 'rgba(255, 201, 60, 0.20)',
  coat: '#b3372e',
  coatDark: '#7e231d',
  skin: '#f2c9a0',
  hair: '#3a2417',
  cat: '#2e2a26',
  catEye: '#ffd94d',
  parchment: '#f3e6c8',
  parchmentDark: '#d9c49a',
  ink: '#2b2118',
  muted: '#9aa3b2',
  text: '#eef1f5',
  gold: '#f2c94c',
  ring: '#ffd94d',
  danger: '#e5534b',
  good: '#7ddb8a',
};

/** Big readable type for HUD and dialogue; the game ships no font files. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'last-light.best';

// ---- layout: every rect the renderer and the input layer agree on ----

export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 64 },
  scene: { x: 0, y: 64, w: 1280, h: 528 },
  bottom: { x: 0, y: 592, w: 1280, h: 128 },
  dialogue: { x: 16, y: 600, w: 856, h: 112 },
  inventory: { x: 888, y: 600, w: 376, h: 112 },
  window: { x: 90, y: 92, w: 470, h: 400 },
  bench: { x: 90, y: 512, w: 360, h: 72 },
  lamp: { x: 812, y: 138, w: 220, h: 448 },
  mira: { x: 640, y: 252, w: 130, h: 332 },
  pip: { x: 470, y: 478, w: 128, h: 106 },
};

// Hotspots the player can click. The three the bounty asks for are the lamp, the
// two pickups on the bench, and Pip (the cat) plus the window makes five in all:
// every one of them advances the goal or tells the player what to do next.
export const HOTSPOTS = {
  oil: { x: 138, y: 446, w: 112, h: 66, label: 'BRASS OIL CAN', verb: 'Take the oil can' },
  flint: { x: 272, y: 436, w: 112, h: 76, label: 'FLINT STRIKER', verb: 'Take the flint striker' },
  lamp: { x: 812, y: 138, w: 220, h: 440, label: 'THE GREAT LAMP', verb: 'Light the lamp' },
  pip: { x: 470, y: 478, w: 128, h: 100, label: 'PIP THE CAT', verb: 'Talk to Pip' },
  window: { x: 100, y: 102, w: 450, h: 378, label: 'THE STORM SEA', verb: 'Watch the sea' },
};

/** Tab order for keyboard play: the bench first, then the lamp, the cat, the sea. */
export const TAB_ORDER = ['oil', 'flint', 'lamp', 'pip', 'window'];
