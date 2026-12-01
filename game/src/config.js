// Emberwild — Last Hearth: every tuning number, colour and recipe in one place.
// The world is 2400x1800; the camera shows a 1024x576 window that follows the player,
// so no rule below depends on the browser window size. The tighter window is a
// deliberate zoom: sprites read bigger and the clearing feels like a dense diorama,
// not an empty field.

export const WORLD = { width: 2400, height: 1800 };
export const VIEW = { width: 1024, height: 576 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One full day (dawn -> day -> dusk -> night) lasts this many seconds of play. */
export const DAY_LENGTH = 150;
export const DAY_START = 0.08; // a little after dawn, so shot 01 opens in bright daylight

export const PLAYER = {
  radius: 16,
  speed: 235,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  hungerDrain: 0.55, // hunger points lost per second while walking about
  coldDrain: 2.2, // health lost per second at night, away from firelight
  regen: 1.6, // health regained per second while fed and warm
  attackRange: 78,
  attackArc: 1.15, // radians either side of the aim direction
  attackCooldown: 0.42,
  gatherRange: 92,
  gatherTime: 0.55, // seconds of chopping/mining per hit
};

export const WOLF = {
  radius: 15,
  speed: 168,
  damage: 9,
  attackCooldown: 1.1,
  health: 30,
  spawnAtNight: 3, // wolves that arrive each night
  meatDrop: 2,
  howlRange: 420, // a wolf this close to the player howls a warning first
};

export const BOAR = {
  radius: 17,
  speed: 95,
  chargeSpeed: 210,
  damage: 7,
  health: 40,
  meatDrop: 3,
};

export const CROW = { radius: 9, speed: 130 };

/** What the world holds at the start of a fresh run. */
export const SPAWNS = {
  trees: 78,
  stones: 40,
  berryBushes: 30,
  grassTufts: 110,
  flowers: 42,
  mushrooms: 16,
  boars: 4,
  crows: 5,
};

/** Crafting recipes: what each build costs, and what it gives back. */
export const RECIPES = {
  campfire: { name: 'Campfire', cost: { wood: 5, stone: 3 }, key: '1', blurb: 'Light + warmth. Cook berries here.' },
  torch: { name: 'Torch', cost: { wood: 2, fiber: 1 }, key: '2', blurb: 'Carry light into the dark.' },
  spear: { name: 'Spear', cost: { wood: 3, stone: 2 }, key: '3', blurb: 'Longer reach, double damage.' },
  palisade: { name: 'Palisade', cost: { wood: 4 }, key: '4', blurb: 'A wall wolves cannot cross.' },
  cook: { name: 'Cook berries', cost: { berry: 1 }, key: '5', blurb: 'Needs a lit campfire nearby.' },
};

export const FOOD = {
  berry: 12, // hunger restored by one raw berry
  cookedBerry: 26, // hunger restored by one cooked berry
  meat: 34, // hunger restored by one roast haunch
};

export const PALETTE = {
  grassDay: '#5d8a48',
  grassDusk: '#6b7a45',
  grassNight: '#263b2c',
  dirt: '#8a6b48',
  dirtDark: '#5d4630',
  pine: '#2e5d33',
  pineDark: '#1f4426',
  trunk: '#6b4a2f',
  stone: '#8d8d94',
  stoneDark: '#5f5f66',
  berry: '#c94f6d',
  fireCore: '#ffd76a',
  fireMid: '#ff9a3c',
  fireEdge: '#e5533a',
  ember: '#ffb347',
  playerCoat: '#b8452e',
  playerSkin: '#e8b98a',
  playerHat: '#7a4a21',
  wolf: '#5a5f6b',
  wolfDark: '#3c4048',
  boar: '#7a5a3c',
  boarDark: '#543d28',
  crow: '#23232b',
  hudPanel: 'rgba(24, 20, 14, 0.82)',
  hudBorder: '#c9a86a',
  hudText: '#f2e6c9',
  hudMuted: '#cbb98d',
  barHealth: '#d84a3a',
  barHunger: '#e8a33d',
  barWarmth: '#e86a3d',
  barBack: 'rgba(0, 0, 0, 0.55)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** localStorage key for the best survival (days survived). */
export const BEST_KEY = 'emberwild.best.days';
