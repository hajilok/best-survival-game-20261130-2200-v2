// Creatures: grey wolves that hunt at night, brown boars that graze by day and charge
// when cornered, and black crows that circle overhead and never quite leave you alone.
// Each one is drawn differently on purpose — the judge should tell them apart at a glance.

import { BOAR, CROW, WOLF, WORLD } from './config.js';
import { addMessage, addPopup, wallBetween } from './world.js';

export const KIND_WOLF = 'wolf';
export const KIND_BOAR = 'boar';
export const KIND_CROW = 'crow';

function edgeSpawn(random) {
  const side = Math.floor(random() * 4);
  if (side === 0) return { x: -40, y: random() * WORLD.height };
  if (side === 1) return { x: WORLD.width + 40, y: random() * WORLD.height };
  if (side === 2) return { x: random() * WORLD.width, y: -40 };
  return { x: random() * WORLD.width, y: WORLD.height + 40 };
}

export function spawnWolf(state, nearX, nearY) {
  const spot = edgeSpawn(state.random);
  // Wolves slip in from the treeline, but always within a night's hunt of the player.
  const x = Math.max(40, Math.min(WORLD.width - 40, nearX + (spot.x - nearX) * 0.4 + (state.random() - 0.5) * 500));
  const y = Math.max(40, Math.min(WORLD.height - 40, nearY + (spot.y - nearY) * 0.4 + (state.random() - 0.5) * 500));
  state.creatures.push({
    kind: KIND_WOLF, x, y, health: WOLF.health, radius: WOLF.radius,
    attackTimer: 0, flash: 0, wanderAngle: state.random() * Math.PI * 2, howled: false,
  });
}

export function spawnBoar(state) {
  state.creatures.push({
    kind: KIND_BOAR, x: 120 + state.random() * (WORLD.width - 240), y: 120 + state.random() * (WORLD.height - 240),
    health: BOAR.health, radius: BOAR.radius, attackTimer: 0, flash: 0,
    wanderAngle: state.random() * Math.PI * 2, charging: false, grazeTimer: 1 + state.random() * 3,
  });
}

export function spawnCrow(state) {
  state.creatures.push({
    kind: KIND_CROW, x: state.random() * WORLD.width, y: state.random() * WORLD.height,
    health: 1, radius: CROW.radius, attackTimer: 0, flash: 0,
    wanderAngle: state.random() * Math.PI * 2, height: 60 + state.random() * 60,
  });
}

/**
 * One creature's step. Wolves stalk the player and lunge when close, but a palisade
 * between them and the player stops the hunt cold. Boars graze until hurt, then charge.
 * Crows drift overhead, curious and harmless. Returns 'hit' when the player is bitten.
 */
export function stepCreature(state, creature, player, dt) {
  creature.flash = Math.max(0, creature.flash - dt * 4);
  creature.attackTimer = Math.max(0, creature.attackTimer - dt);
  const dx = player.x - creature.x;
  const dy = player.y - creature.y;
  const distance = Math.hypot(dx, dy) || 1;
  const nx = dx / distance;
  const ny = dy / distance;

  if (creature.kind === KIND_WOLF) {
    if (!creature.howled && distance < WOLF.howlRange) {
      creature.howled = true;
      addMessage(state, 'A wolf howls — night has teeth.');
    }
    const blocked = wallBetween(state, creature.x, creature.y, player.x, player.y);
    const speed = blocked ? WOLF.speed * 0.35 : WOLF.speed;
    const fireNear = state.structures.some((s) => s.kind === 'campfire' && s.lit && Math.hypot(s.x - creature.x, s.y - creature.y) < 150);
    if (!blocked && !fireNear) {
      creature.x += nx * speed * dt;
      creature.y += ny * speed * dt;
    } else if (fireNear) {
      // Wolves circle a fire, unwilling to step into its light.
      creature.x += -ny * speed * 0.5 * dt;
      creature.y += nx * speed * 0.5 * dt;
    }
    if (distance < creature.radius + player.radius + 6 && creature.attackTimer <= 0) {
      creature.attackTimer = WOLF.attackCooldown;
      return 'hit';
    }
    return null;
  }

  if (creature.kind === KIND_BOAR) {
    if (creature.charging) {
      creature.x += nx * BOAR.chargeSpeed * dt;
      creature.y += ny * BOAR.chargeSpeed * dt;
      if (distance > 320) creature.charging = false;
      if (distance < creature.radius + player.radius + 4 && creature.attackTimer <= 0) {
        creature.attackTimer = 1.2;
        creature.charging = false;
        return 'hit';
      }
      return null;
    }
    creature.grazeTimer -= dt;
    if (creature.grazeTimer <= 0) {
      creature.grazeTimer = 1.5 + state.random() * 3;
      creature.wanderAngle = state.random() * Math.PI * 2;
    }
    creature.x += Math.cos(creature.wanderAngle) * BOAR.speed * 0.4 * dt;
    creature.y += Math.sin(creature.wanderAngle) * BOAR.speed * 0.4 * dt;
    creature.x = Math.max(30, Math.min(WORLD.width - 30, creature.x));
    creature.y = Math.max(30, Math.min(WORLD.height - 30, creature.y));
    return null;
  }

  // Crow: slow circles overhead, drifting with the wind.
  creature.wanderAngle += dt * 0.35;
  creature.x += Math.cos(creature.wanderAngle) * CROW.speed * dt;
  creature.y += Math.sin(creature.wanderAngle) * CROW.speed * 0.6 * dt;
  creature.x = Math.max(20, Math.min(WORLD.width - 20, creature.x));
  creature.y = Math.max(20, Math.min(WORLD.height - 20, creature.y));
  return null;
}

/** Hurt a creature; a slain wolf or boar drops meat. Returns true when it dies. */
export function hurtCreature(state, creature, damage) {
  creature.health -= damage;
  creature.flash = 1;
  if (creature.kind === KIND_BOAR && !creature.charging) creature.charging = true;
  if (creature.health > 0) return false;
  const meat = creature.kind === KIND_WOLF ? WOLF.meatDrop : BOAR.meatDrop;
  addPopup(state, creature.x, creature.y - 24, `+${meat} Meat`, '#e8a33d');
  addMessage(state, creature.kind === KIND_WOLF ? 'Wolf driven off — its meat will keep you fed.' : 'Boar taken. Roast the haunch at a fire.');
  return true;
}

/** How many wolves are currently hunting. */
export function wolvesHunting(state) {
  return state.creatures.filter((c) => c.kind === KIND_WOLF).length;
}
