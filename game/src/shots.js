// The screenshot scenes behind ?shot=day|night|craft|dawn. Each one stages the real
// game — a seeded world, a real player, real structures and real creatures — then lets
// the simulation run a few seconds so fire flickers, wolves close in and embers drift.
// The same seed always gives the same frame.

import { SCREEN_PLAY } from './render.js';
import { WEATHER_CLEAR, WEATHER_EMBERS, WEATHER_RAIN } from './world.js';
import { spawnBoar, spawnCrow, spawnWolf } from './creatures.js';

/** Pull a few standing nodes of one kind next to the player, for a busy frame. */
function pullNodesNear(state, player, kind, count, radius) {
  let placed = 0;
  for (const node of state.nodes) {
    if (placed >= count || node.kind !== kind || node.amount <= 0) continue;
    const angle = (placed / count) * Math.PI * 2 + 0.6;
    node.x = player.x + Math.cos(angle) * radius;
    node.y = player.y + Math.sin(angle) * radius * 0.7;
    placed += 1;
  }
}

function buildCamp(state, player, walls) {
  state.structures.push({ kind: 'campfire', x: player.x + 150, y: player.y + 60, lit: true, fuel: 240 });
  for (let i = 0; i < walls; i += 1) {
    const angle = -0.6 + i * 0.7;
    state.structures.push({
      kind: 'palisade',
      x: player.x + 150 + Math.cos(angle) * 120,
      y: player.y + 60 + Math.sin(angle) * 120,
      lit: false,
      fuel: 0,
      angle: angle + Math.PI / 2,
    });
  }
}

/**
 * Stage the named scene on a fresh world and player. Returns the screen to draw and
 * whether the craft menu should be open over it.
 */
export function stageShot(name, state, player) {
  if (name === 'night') {
    // Deep night: three wolves closing in on a firelit camp, torch in hand.
    state.timeOfDay = 0.75;
    state.weather = WEATHER_CLEAR;
    player.inventory = { wood: 9, stone: 6, fiber: 3, berry: 4, cooked: 2, meat: 1 };
    player.hasTorch = true;
    player.torchFuel = 110;
    player.hasSpear = true;
    player.health = 82;
    player.hunger = 64;
    buildCamp(state, player, 2);
    for (let i = 0; i < 3; i += 1) {
      const angle = -2.4 + i * 0.9;
      state.creatures.push({
        kind: 'wolf', x: player.x + Math.cos(angle) * (215 - i * 25), y: player.y + Math.sin(angle) * (185 - i * 25),
        health: 30, radius: 15, attackTimer: 0, flash: 0, wanderAngle: angle, howled: true,
      });
    }
    spawnCrow(state);
    state.messages.push({ text: 'A wolf howls — night has teeth.', life: 4.5 });
    state.messages.push({ text: 'Campfire lit — warmth, light, and a place to cook.', life: 4.5 });
    return { screen: SCREEN_PLAY, menuOpen: false };
  }

  if (name === 'craft') {
    // Dusk at a finished camp: wall raised, fire lit, menu open, pack full.
    state.timeOfDay = 0.5;
    state.weather = WEATHER_EMBERS;
    player.inventory = { wood: 14, stone: 11, fiber: 8, berry: 9, cooked: 5, meat: 3 };
    player.hasSpear = true;
    player.health = 96;
    player.hunger = 88;
    buildCamp(state, player, 3);
    pullNodesNear(state, player, 'tree', 3, 320);
    pullNodesNear(state, player, 'bush', 2, 280);
    spawnBoar(state);
    state.creatures[0].x = player.x - 260;
    state.creatures[0].y = player.y + 120;
    spawnCrow(state);
    return { screen: SCREEN_PLAY, menuOpen: true };
  }

  if (name === 'dawn') {
    // First light in the rain: the survivor cooks breakfast at the hearth.
    state.timeOfDay = 0.95;
    state.weather = WEATHER_RAIN;
    player.inventory = { wood: 7, stone: 4, fiber: 5, berry: 6, cooked: 3, meat: 2 };
    player.hasTorch = false;
    player.health = 74;
    player.hunger = 58;
    buildCamp(state, player, 1);
    pullNodesNear(state, player, 'tree', 2, 300);
    spawnBoar(state);
    state.creatures[0].x = player.x - 300;
    state.creatures[0].y = player.y - 140;
    spawnCrow(state);
    state.messages.push({ text: 'Berries roasted — twice the meal of raw ones.', life: 4.5 });
    state.messages.push({ text: 'Day 2 dawns. The rain will pass.', life: 4.5 });
    state.day = 2;
    return { screen: SCREEN_PLAY, menuOpen: false };
  }

  // Day (the cover): bright noon, axe in hand, wood already gathered, camp built.
  state.timeOfDay = 0.3;
  state.weather = WEATHER_CLEAR;
  player.inventory = { wood: 8, stone: 5, fiber: 4, berry: 6, cooked: 1, meat: 0 };
  player.health = 100;
  player.hunger = 91;
  player.warmth = 100;
  buildCamp(state, player, 2);
  pullNodesNear(state, player, 'tree', 4, 260);
  pullNodesNear(state, player, 'bush', 2, 240);
  pullNodesNear(state, player, 'stone', 2, 300);
  spawnBoar(state);
  state.creatures[0].x = player.x - 280;
  state.creatures[0].y = player.y + 160;
  spawnCrow(state);
  state.messages.push({ text: 'The pine is felled — its wood is yours.', life: 4.5 });
  return { screen: SCREEN_PLAY, menuOpen: false };
}
