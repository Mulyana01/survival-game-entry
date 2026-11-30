// Island Survival — inventory and crafting: what the player carries, what
// gathering gives, and what can be built from it. Building is the answer
// to the island's dangers: a campfire keeps the boar away and lights the
// night, a shelter lets you sleep and restore energy, a spear drives the
// boar off, a torch lights your way.
import { RECIPES } from './config.js';

export function createInventory() {
  return { wood: 0, food: 0, water: 0, stone: 0 };
}

export function canAfford(inventory, recipe) {
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'label' || item === 'key') continue;
    if ((inventory[item] ?? 0) < cost) return false;
  }
  return true;
}

function pay(inventory, recipe) {
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'label' || item === 'key') continue;
    inventory[item] -= cost;
  }
}

/**
 * Try to build `name` at the player's feet. Returns a message for the HUD
 * log, or null when it cannot be built.
 */
export function tryBuild(state, name) {
  const recipe = RECIPES[name];
  if (!recipe) return null;
  if (name === 'spear' && state.hasSpear) return 'You already carry a spear.';
  if (name === 'torch' && state.hasTorch) return 'You already carry a torch.';
  if (!canAfford(state.inventory, recipe)) {
    const missing = Object.entries(recipe)
      .filter(([item, cost]) => item !== 'label' && item !== 'key' && state.inventory[item] < cost)
      .map(([item, cost]) => `${cost - state.inventory[item]} more ${item}`)
      .join(', ');
    return `Need ${missing} for a ${recipe.label}.`;
  }
  pay(state.inventory, recipe);
  if (name === 'spear') {
    state.hasSpear = true;
    return 'Crafted a Spear! Press SPACE near a boar to strike.';
  }
  if (name === 'torch') {
    state.hasTorch = true;
    return 'Crafted a Torch! The night is less dark now.';
  }
  state.structures.push({
    kind: name,
    // Just ahead of the player, so the structure is visible beside them.
    x: state.player.x + Math.cos(state.player.facing) * 48,
    y: state.player.y + Math.sin(state.player.facing) * 48,
    lit: name === 'campfire',
    builtAt: state.weather.day,
  });
  if (name === 'campfire') return 'Campfire built! Its light keeps boars away.';
  return 'Shelter built! Press R beside it to sleep until dawn.';
}

/** What gathering a feature gives the player. */
export function gatherYield(kind) {
  if (kind === 'palm') return { wood: 2, food: 1, label: '+2 Wood, +1 Coconut' };
  if (kind === 'bush') return { food: 3, label: '+3 Berries' };
  if (kind === 'coconut') return { food: 2, label: '+2 Coconut' };
  if (kind === 'rock') return { stone: 2, label: '+2 Stone' };
  return { label: '' };
}

/** Is the player standing close enough to the spring to drink from it? */
export function atSpring(state) {
  const d = Math.hypot(state.player.x - state.island.spring.x, state.player.y - state.island.spring.y);
  return d < state.island.spring.radius + 30;
}
