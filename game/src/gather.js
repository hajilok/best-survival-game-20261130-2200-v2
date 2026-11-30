// Gathering: chopping trees, mining stone, picking berries and pulling fiber.
// One job each: find the nearest node in range, work it for a moment, take its yield.

import { PLAYER } from './config.js';
import { NODE_BUSH, NODE_GRASS, NODE_STONE, NODE_TREE, addMessage, addPopup } from './world.js';

const YIELDS = {
  [NODE_TREE]: { item: 'wood', perHit: 1, label: 'Wood', colour: '#d8a05a' },
  [NODE_STONE]: { item: 'stone', perHit: 1, label: 'Stone', colour: '#c9c9d1' },
  [NODE_BUSH]: { item: 'berry', perHit: 1, label: 'Berries', colour: '#e58aa5' },
  [NODE_GRASS]: { item: 'fiber', perHit: 1, label: 'Fiber', colour: '#b8d97a' },
};

/** The nearest gatherable node to (x, y) within the player's gather range. */
export function nearestNode(state, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    const distance = Math.hypot(node.x - x, node.y - y);
    if (distance < bestDistance && distance <= PLAYER.gatherRange + node.radius) {
      bestDistance = distance;
      best = node;
    }
  }
  return best;
}

/**
 * Work the node under the player's aim for one hit: the node loses one unit, the
 * inventory gains it, and a popup says so. Returns the node hit, or null.
 */
export function gatherHit(state, player, node) {
  if (!node || node.amount <= 0) return null;
  const spec = YIELDS[node.kind];
  node.amount -= 1;
  player.inventory[spec.item] = (player.inventory[spec.item] ?? 0) + spec.perHit;
  addPopup(state, node.x, node.y - 26, `+${spec.perHit} ${spec.label}`, spec.colour);
  if (node.amount === 0) {
    if (node.kind === NODE_TREE) addMessage(state, 'The pine is felled — its wood is yours.');
    if (node.kind === NODE_BUSH) addMessage(state, 'Bush picked clean. Berries cook well at a fire.');
    if (node.kind === NODE_STONE) addMessage(state, 'The boulder is spent.');
  }
  return node;
}

/** Count of nodes of one kind still standing (for the HUD's world line). */
export function nodesLeft(state, kind) {
  let count = 0;
  for (const node of state.nodes) if (node.kind === kind && node.amount > 0) count += 1;
  return count;
}
