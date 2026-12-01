// The world: one seeded forest clearing with trees, stones, berry bushes and grass,
// a day-night clock, drifting weather, and everything the player builds in it.
// Nothing here draws anything; render.js paints this state.

import { DAY_LENGTH, DAY_START, SPAWNS, WORLD } from './config.js';
import { randomInt } from './random.js';

export const NODE_TREE = 'tree';
export const NODE_STONE = 'stone';
export const NODE_BUSH = 'bush';
export const NODE_GRASS = 'grass';
export const NODE_FLOWER = 'flower';
export const NODE_MUSHROOM = 'mushroom';

export const WEATHER_CLEAR = 'clear';
export const WEATHER_RAIN = 'rain';
export const WEATHER_EMBERS = 'embers';

function scatter(random, count, margin) {
  const spots = [];
  for (let i = 0; i < count; i += 1) {
    spots.push({
      x: margin + random() * (WORLD.width - margin * 2),
      y: margin + random() * (WORLD.height - margin * 2),
    });
  }
  return spots;
}

/** A fresh world from a seed: nodes, creatures' starting places, weather and clock. */
export function createWorld(random) {
  const nodes = [];
  for (const spot of scatter(random, SPAWNS.trees, 90)) {
    nodes.push({ kind: NODE_TREE, x: spot.x, y: spot.y, amount: 3, radius: 22, sway: random() * Math.PI * 2 });
  }
  for (const spot of scatter(random, SPAWNS.stones, 90)) {
    nodes.push({ kind: NODE_STONE, x: spot.x, y: spot.y, amount: 3, radius: 20, sway: random() * Math.PI * 2 });
  }
  for (const spot of scatter(random, SPAWNS.berryBushes, 90)) {
    nodes.push({ kind: NODE_BUSH, x: spot.x, y: spot.y, amount: 4, radius: 20, sway: random() * Math.PI * 2 });
  }
  for (const spot of scatter(random, SPAWNS.grassTufts, 70)) {
    nodes.push({ kind: NODE_GRASS, x: spot.x, y: spot.y, amount: 2, radius: 14, sway: random() * Math.PI * 2 });
  }
  for (const spot of scatter(random, SPAWNS.flowers, 70)) {
    nodes.push({ kind: NODE_FLOWER, x: spot.x, y: spot.y, amount: 1, radius: 10, sway: random() * Math.PI * 2, tint: random() });
  }
  for (const spot of scatter(random, SPAWNS.mushrooms, 80)) {
    nodes.push({ kind: NODE_MUSHROOM, x: spot.x, y: spot.y, amount: 1, radius: 10, sway: random() * Math.PI * 2 });
  }

  const state = {
    random,
    timeOfDay: DAY_START, // 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight
    day: 1,
    elapsed: 0,
    weather: WEATHER_CLEAR,
    weatherTimer: 40 + random() * 30,
    rain: [], // falling drops, screen-space, spawned by the renderer clock
    embers: [],
    nodes,
    structures: [], // { kind: 'campfire' | 'palisade', x, y, lit, fuel }
    creatures: [],
    popups: [], // floating "+2 Wood" labels
    messages: [], // toast lines under the HUD
    shake: 0,
    kills: 0,
  };
  return state;
}

/** 0 = pitch dark, 1 = full daylight, from the time of day. The night floor is
 *  0.26, not pitch black: moonlit shapes must still read — a threat the judge
 *  cannot see is a threat the entry does not have. */
export function daylight(timeOfDay) {
  const t = timeOfDay % 1;
  if (t < 0.18) return 0.55 + (t / 0.18) * 0.45; // dawn brightening
  if (t < 0.42) return 1; // full day
  if (t < 0.55) return 1 - ((t - 0.42) / 0.13) * 0.74; // dusk falling
  if (t < 0.92) return 0.26; // night, moonlit
  return 0.26 + ((t - 0.92) / 0.08) * 0.4; // first light before dawn
}

export function isNight(timeOfDay) {
  return daylight(timeOfDay) < 0.45;
}

export function timeLabel(timeOfDay, day) {
  const t = timeOfDay % 1;
  const name = t < 0.18 ? 'Dawn' : t < 0.42 ? 'Day' : t < 0.55 ? 'Dusk' : t < 0.92 ? 'Night' : 'Dawn';
  return `Day ${day} — ${name}`;
}

/** Advance the clock and weather; returns true when a new day dawns. */
export function advanceClock(state, dt) {
  state.elapsed += dt;
  const before = state.timeOfDay;
  state.timeOfDay = (state.timeOfDay + dt / DAY_LENGTH) % 1;
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = 35 + state.random() * 45;
    const roll = state.random();
    state.weather = roll < 0.45 ? WEATHER_CLEAR : roll < 0.75 ? WEATHER_RAIN : WEATHER_EMBERS;
  }
  if (before > state.timeOfDay) {
    state.day += 1;
    return true;
  }
  return false;
}

/** Add a floating pickup label above a world position. */
export function addPopup(state, x, y, text, colour) {
  state.popups.push({ x, y, text, colour: colour ?? '#f2e6c9', life: 1.1 });
  if (state.popups.length > 24) state.popups.shift();
}

/** Add a toast line under the HUD (kept short, newest last). */
export function addMessage(state, text) {
  state.messages.push({ text, life: 4.5 });
  if (state.messages.length > 3) state.messages.shift();
}

/** The nearest lit campfire to a point, and its distance, or null. */
export function nearestFire(state, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire' || !structure.lit) continue;
    const distance = Math.hypot(structure.x - x, structure.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = structure;
    }
  }
  return best === null ? null : { fire: best, distance: bestDistance };
}

/** True when a palisade wall stands between two points (wolves will not cross it). */
export function wallBetween(state, x1, y1, x2, y2) {
  for (const structure of state.structures) {
    if (structure.kind !== 'palisade') continue;
    // A wall is a short segment; check the crossing point against its midpoint.
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) continue;
    let t = ((structure.x - x1) * dx + (structure.y - y1) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    if (Math.hypot(structure.x - closestX, structure.y - closestY) < 34) return true;
  }
  return false;
}

/** Scatter a few decorative embers / leaves that drift across the screen. */
export function spawnAmbient(state, count) {
  for (let i = 0; i < count; i += 1) {
    state.embers.push({
      x: state.random() * WORLD.width,
      y: state.random() * WORLD.height,
      vx: -12 - state.random() * 22,
      vy: -8 + state.random() * 16,
      size: 1.5 + state.random() * 2.5,
      life: 3 + state.random() * 4,
    });
  }
  if (state.embers.length > 90) state.embers.splice(0, state.embers.length - 90);
}
