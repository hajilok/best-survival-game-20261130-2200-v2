// Crafting: turn gathered wood, stone, fiber and berries into the things that keep
// a survivor alive — fire, light, a weapon, a wall, and a cooked meal.

import { FOOD, RECIPES } from './config.js';
import { addMessage, addPopup, nearestFire } from './world.js';

/** True when the inventory can pay a recipe's cost. */
export function canAfford(inventory, recipe) {
  for (const [item, count] of Object.entries(recipe.cost)) {
    if ((inventory[item] ?? 0) < count) return false;
  }
  return true;
}

/** Take a recipe's cost out of the inventory. */
function pay(inventory, recipe) {
  for (const [item, count] of Object.entries(recipe.cost)) inventory[item] -= count;
}

/**
 * Try to build one recipe at (x, y). Campfires and palisades become structures in the
 * world; the torch and spear go straight onto the player; cooking turns a raw berry
 * into a cooked one, but only beside a lit campfire. Returns a short result line.
 */
export function craft(state, player, key) {
  const recipe = RECIPES[key];
  if (!recipe) return null;
  if (!canAfford(player.inventory, recipe)) {
    addMessage(state, `Not enough for ${recipe.name} — ${recipe.blurb}`);
    return `${recipe.name}: need more`;
  }
  if (key === 'torch') {
    pay(player.inventory, recipe);
    player.hasTorch = true;
    player.torchFuel = 120;
    addMessage(state, 'Torch lit. The dark keeps its distance now.');
    return 'Torch lit';
  }
  if (key === 'spear') {
    pay(player.inventory, recipe);
    player.hasSpear = true;
    addMessage(state, 'Spear hafted. Wolves will think twice.');
    return 'Spear crafted';
  }
  if (key === 'cook') {
    const fire = nearestFire(state, player.x, player.y);
    if (!fire || fire.distance > 190) {
      addMessage(state, 'Cooking needs a lit campfire close by.');
      return 'No fire nearby';
    }
    pay(player.inventory, recipe);
    player.inventory.cooked = (player.inventory.cooked ?? 0) + 1;
    addPopup(state, player.x, player.y - 30, '+1 Cooked berries', '#ffb347');
    addMessage(state, 'Berries roasted — twice the meal of raw ones.');
    return 'Cooked berries';
  }
  // Structures: campfire and palisade.
  pay(player.inventory, recipe);
  const angle = player.facing;
  const x = player.x + Math.cos(angle) * 64;
  const y = player.y + Math.sin(angle) * 64;
  if (key === 'campfire') {
    state.structures.push({ kind: 'campfire', x, y, lit: true, fuel: 240 });
    addPopup(state, x, y - 30, 'Campfire built', '#ffd76a');
    addMessage(state, 'Campfire lit — warmth, light, and a place to cook.');
    return 'Campfire built';
  }
  state.structures.push({ kind: 'palisade', x, y, lit: false, fuel: 0, angle });
  addPopup(state, x, y - 30, 'Palisade raised', '#d8a05a');
  addMessage(state, 'Palisade raised. Wolves cannot cross it.');
  return 'Palisade raised';
}

/** Eat the best food on hand: cooked berries, then roast meat, then raw berries. */
export function eatBest(state, player) {
  const inv = player.inventory;
  if ((inv.cooked ?? 0) > 0) {
    inv.cooked -= 1;
    player.hunger = Math.min(100, player.hunger + FOOD.cookedBerry);
    addPopup(state, player.x, player.y - 30, `+${FOOD.cookedBerry} hunger`, '#ffb347');
    return 'Ate cooked berries';
  }
  if ((inv.meat ?? 0) > 0) {
    inv.meat -= 1;
    player.hunger = Math.min(100, player.hunger + FOOD.meat);
    addPopup(state, player.x, player.y - 30, `+${FOOD.meat} hunger`, '#e8a33d');
    return 'Ate roast haunch';
  }
  if ((inv.berry ?? 0) > 0) {
    inv.berry -= 1;
    player.hunger = Math.min(100, player.hunger + FOOD.berry);
    addPopup(state, player.x, player.y - 30, `+${FOOD.berry} hunger`, '#e58aa5');
    return 'Ate berries';
  }
  addMessage(state, 'Nothing to eat — pick berries or hunt a boar.');
  return 'Nothing to eat';
}

/** The crafting menu lines the HUD draws, with affordability marked. */
export function craftMenuLines(inventory) {
  return Object.entries(RECIPES).map(([key, recipe]) => ({
    key,
    name: recipe.name,
    blurb: recipe.blurb,
    cost: Object.entries(recipe.cost).map(([item, count]) => `${count} ${item}`).join(' + '),
    affordable: canAfford(inventory, recipe),
  }));
}
