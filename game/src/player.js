// The survivor: movement, hunger, warmth, health, and the swing of an axe or spear.
// One job: keep the numbers honest — hunger falls, cold bites at night, food and fire
// put the numbers back.

import { FOOD, PLAYER, WORLD } from './config.js';
import { addMessage, isNight, nearestFire } from './world.js';
import { gatherHit, nearestNode } from './gather.js';
import { hurtCreature } from './creatures.js';

/** A fresh survivor standing in the middle of the clearing. */
export function createPlayer() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    radius: PLAYER.radius,
    facing: -Math.PI / 2,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    inventory: { wood: 0, stone: 0, fiber: 0, berry: 0, cooked: 0, meat: 0 },
    hasTorch: false,
    torchFuel: 0,
    hasSpear: false,
    attackTimer: 0,
    gatherTimer: 0,
    swing: 0, // 0..1, the axe swing's animation progress
    hurtFlash: 0,
    moving: false,
    steps: 0,
  };
}

/**
 * One step of the survivor. `move` is a normalised direction, `aim` the mouse in world
 * space, `attacking` whether the mouse is held. Returns event flags for the loop.
 */
export function stepPlayer(state, player, move, aim, attacking, dt) {
  const events = { hitByWolf: false, died: false, gathered: null, attacked: false };
  player.attackTimer = Math.max(0, player.attackTimer - dt);
  player.gatherTimer = Math.max(0, player.gatherTimer - dt);
  player.swing = Math.max(0, player.swing - dt * 3);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 3);

  // Steering.
  player.moving = move.x !== 0 || move.y !== 0;
  if (player.moving) {
    player.x += move.x * PLAYER.speed * dt;
    player.y += move.y * PLAYER.speed * dt;
    player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
    player.y = Math.max(24, Math.min(WORLD.height - 24, player.y));
    player.steps += dt * 10;
  }

  // Aim follows the mouse; the swing follows the aim.
  const aimDx = aim.x - player.x;
  const aimDy = aim.y - player.y;
  if (Math.hypot(aimDx, aimDy) > 12) player.facing = Math.atan2(aimDy, aimDx);

  // Hunger always falls; starving eats health too.
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) {
    player.health -= 1.4 * dt;
    if (state.elapsed % 1 < dt) addMessage(state, 'Starving — eat something, anything.');
  }

  // Cold: night drains health unless firelight or a torch is close.
  const night = isNight(state.timeOfDay);
  const fire = nearestFire(state, player.x, player.y);
  const nearFire = fire !== null && fire.distance < 220;
  if (night && !nearFire && !player.hasTorch) {
    player.warmth = Math.max(0, player.warmth - 6 * dt);
    if (player.warmth <= 0) player.health -= PLAYER.coldDrain * dt;
  } else {
    player.warmth = Math.min(PLAYER.maxWarmth, player.warmth + (nearFire ? 14 : 4) * dt);
    if (player.hunger > 25 && player.warmth > 40) {
      player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.regen * dt);
    }
  }
  if (player.hasTorch) player.torchFuel = Math.max(0, player.torchFuel - dt);

  // Attack / gather on mouse hold.
  if (attacking && player.attackTimer <= 0) {
    player.attackTimer = PLAYER.attackCooldown;
    player.swing = 1;
    events.attacked = true;
    const node = nearestNode(state, player.x + Math.cos(player.facing) * 40, player.y + Math.sin(player.facing) * 40);
    const inReach = node && Math.hypot(node.x - player.x, node.y - player.y) <= PLAYER.gatherRange + node.radius;
    if (inReach) {
      events.gathered = gatherHit(state, player, node);
    } else {
      // Swing at creatures inside the arc.
      const range = player.hasSpear ? PLAYER.attackRange + 46 : PLAYER.attackRange;
      const damage = player.hasSpear ? 22 : 12;
      for (let i = state.creatures.length - 1; i >= 0; i -= 1) {
        const creature = state.creatures[i];
        const dx = creature.x - player.x;
        const dy = creature.y - player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > range + creature.radius) continue;
        let angleDiff = Math.atan2(dy, dx) - player.facing;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        if (Math.abs(angleDiff) > PLAYER.attackArc) continue;
        if (hurtCreature(state, creature, damage)) {
          if (creature.kind !== 'crow') {
            player.inventory.meat = (player.inventory.meat ?? 0) + (creature.kind === 'wolf' ? 2 : 3);
          }
          state.creatures.splice(i, 1);
          state.kills += 1;
        }
        break;
      }
    }
  }

  if (player.health <= 0) {
    player.health = 0;
    events.died = true;
  }
  return events;
}

/** Apply a wolf or boar bite: lose health, flash red, shake the camera. */
export function hurtPlayer(state, player, damage) {
  player.health = Math.max(0, player.health - damage);
  player.hurtFlash = 1;
  state.shake = 9;
  if (player.health <= 0) return true;
  return false;
}

/** Total items carried, for the HUD's inventory line. */
export function inventoryTotal(player) {
  return Object.values(player.inventory).reduce((sum, count) => sum + count, 0);
}
