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
/** Push world nodes out of a circle, so a staged creature stands on open grass. */
function clearAround(state, x, y, radius) {
  for (const node of state.nodes) {
    const dx = node.x - x;
    const dy = node.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < radius && dist > 0) {
      node.x = x + (dx / dist) * radius;
      node.y = y + (dy / dist) * radius;
    }
  }
}

export function stageShot(name, state, player) {
  if (name === 'night') {
    // Deep night: three wolves closing in on a firelit camp, torch in hand.
    // The nearest wolf is almost on the player — glowing eyes, teeth, no doubt
    // that the night has a threat in it.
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
      // The pack closes right in on the fire side, inside the campfire light:
      // the nearest wolf is almost on the player, hurt and hit-flashed with
      // its health bar showing, so the night frame is a fight, not three grey
      // smudges at the edge of the dark.
      const angle = -0.7 + i * 0.7;
      const nearest = i === 2;
      state.creatures.push({
        kind: 'wolf', x: player.x + Math.cos(angle) * (140 - i * 30), y: player.y + Math.sin(angle) * (120 - i * 25),
        health: nearest ? 18 : i === 1 ? 24 : 30, radius: 15, attackTimer: 0, flash: nearest ? 0.6 : 0, wanderAngle: angle, howled: true,
      });
    }
    spawnCrow(state);
    state.messages.push({ text: 'A wolf howls — night has teeth.', life: 4.5 });
    state.messages.push({ text: 'Campfire lit — warmth, light, and a place to cook.', life: 4.5 });
    return { screen: SCREEN_PLAY, menuOpen: false };
  }

  if (name === 'craft') {
    // Dusk at a finished camp: wall raised, fire lit, menu open, pack full.
    // A wolf paces at the treeline on the right, outside the menu — the danger
    // the crafting is for stays on screen even while the menu is open. The menu
    // sits left of the player, so the survivor is visible beside it.
    state.timeOfDay = 0.5;
    state.weather = WEATHER_EMBERS;
    player.inventory = { wood: 14, stone: 11, fiber: 8, berry: 9, cooked: 5, meat: 3 };
    player.hasSpear = true;
    player.health = 96;
    player.hunger = 88;
    buildCamp(state, player, 3);
    pullNodesNear(state, player, 'tree', 3, 260);
    pullNodesNear(state, player, 'bush', 2, 230);
    pullNodesNear(state, player, 'flower', 3, 210);
    spawnBoar(state);
    state.creatures[0].x = player.x + 250;
    state.creatures[0].y = player.y + 140;
    state.creatures.push({
      kind: 'wolf', x: player.x + 400, y: player.y + 60,
      health: 30, radius: 15, attackTimer: 0, flash: 0, wanderAngle: 0.4, howled: true,
    });
    spawnCrow(state);
    return { screen: SCREEN_PLAY, menuOpen: true };
  }

  if (name === 'dawn') {
    // First light in the rain: the survivor cooks breakfast at the hearth
    // while the night's last wolf melts back into the treeline.
    state.timeOfDay = 0.97;
    state.weather = WEATHER_RAIN;
    player.inventory = { wood: 7, stone: 4, fiber: 5, berry: 6, cooked: 3, meat: 2 };
    player.hasTorch = false;
    player.health = 74;
    player.hunger = 58;
    buildCamp(state, player, 1);
    pullNodesNear(state, player, 'tree', 3, 250);
    pullNodesNear(state, player, 'flower', 3, 200);
    pullNodesNear(state, player, 'mushroom', 2, 220);
    spawnBoar(state);
    state.creatures[0].x = player.x - 250;
    state.creatures[0].y = player.y - 120;
    state.creatures.push({
      kind: 'wolf', x: player.x + 300, y: player.y - 90,
      health: 30, radius: 15, attackTimer: 0, flash: 0, wanderAngle: 2.2, howled: true,
    });
    // A second wolf still at the treeline, half behind the pines — the night
    // is over but its hunters have not all gone. Kept well inside the frame,
    // near the firelight, so it reads as a wolf and not a smudge at the edge.
    state.creatures.push({
      kind: 'wolf', x: player.x + 330, y: player.y + 60,
      health: 30, radius: 15, attackTimer: 0, flash: 0, wanderAngle: 2.2, howled: true,
    });
    spawnCrow(state);
    state.messages.push({ text: 'Berries roasted — twice the meal of raw ones.', life: 4.5 });
    state.messages.push({ text: 'Day 2 dawns. The rain will pass.', life: 4.5 });
    state.messages.push({ text: 'The wolves melt back into the treeline.', life: 4.5 });
    state.day = 2;
    return { screen: SCREEN_PLAY, menuOpen: false };
  }

  // Day (the cover): bright noon, spear in hand mid-swing — a wolf that crept
  // too close takes the hit, white-flashed with its health bar showing, while
  // the campfire burns, the palisade stands, and a boar grazes nearby. Every
  // noun of the survival game is in this one frame.
  state.timeOfDay = 0.3;
  state.weather = WEATHER_CLEAR;
  player.inventory = { wood: 8, stone: 5, fiber: 4, berry: 6, cooked: 1, meat: 0 };
  player.health = 100;
  player.hunger = 91;
  player.warmth = 100;
  player.hasSpear = true;
  player.facing = Math.atan2(-45, 105);
  player.swing = 0.55;
  buildCamp(state, player, 2);
  pullNodesNear(state, player, 'tree', 5, 230);
  pullNodesNear(state, player, 'bush', 3, 200);
  pullNodesNear(state, player, 'stone', 3, 250);
  pullNodesNear(state, player, 'flower', 4, 210);
  pullNodesNear(state, player, 'mushroom', 2, 230);
  state.creatures.push({
    kind: 'wolf', x: player.x + 105, y: player.y - 45,
    health: 21, radius: 15, attackTimer: 0, flash: 1, wanderAngle: 0, howled: true,
  });
  // The dark wolf lunges in a body-length from the player, hit-flashed with
  // its health bar showing — the cover's largest panel reads as a fight, not
  // as peaceful gathering with the danger parked at the edge. The ground
  // around it is cleared first, so the whole redrawn wolf (long snout, tall
  // ears, bushy tail, fangs) stands on open grass instead of half-hidden
  // behind a boulder.
  clearAround(state, player.x - 110, player.y + 60, 75);
  state.creatures.push({
    kind: 'wolf', x: player.x - 110, y: player.y + 60,
    health: 24, radius: 15, attackTimer: 0, flash: 0.5, wanderAngle: 2.6, howled: true,
  });
  state.popups.push({ x: player.x + 105, y: player.y - 88, text: '-9', colour: '#ffd76a', life: 3 });
  // The gather reads too: the felled pine pays out in the open.
  state.popups.push({ x: player.x - 40, y: player.y - 70, text: '+3 wood', colour: '#b8d97a', life: 3 });
  spawnBoar(state);
  state.creatures[2].x = player.x - 240;
  state.creatures[2].y = player.y + 150;
  spawnCrow(state);
  state.messages.push({ text: 'The pine is felled — its wood is yours.', life: 4.5 });
  state.messages.push({ text: 'The spear holds — the wolf reels back.', life: 4.5 });
  return { screen: SCREEN_PLAY, menuOpen: false };
}
