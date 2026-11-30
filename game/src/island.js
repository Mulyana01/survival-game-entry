// Island Survival — the island itself: its shape, and everything growing
// or lying on it that the player can gather, chop, drink from or hide
// behind. Generation is seeded, so the same seed grows the same island.
//
// The island is an ellipse of grass ringed by sand, set in the sea. A
// freshwater spring sits inland (the water source); palms give wood and
// coconuts, berry bushes give food, rocks give stone.
import { COUNTS, WORLD } from './config.js';

export const KIND_PALM = 'palm';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_COCONUT = 'coconut';
export const KIND_FLOWER = 'flower';

// Ellipse radii of the island (grass) and of the sand ring around it.
const ISLAND_RX = 980;
const ISLAND_RY = 660;
const SAND_RX = 1080;
const SAND_RY = 740;
const CENTRE_X = WORLD.width / 2;
const CENTRE_Y = WORLD.height / 2;

function insideEllipse(x, y, rx, ry) {
  const dx = (x - CENTRE_X) / rx;
  const dy = (y - CENTRE_Y) / ry;
  return dx * dx + dy * dy <= 1;
}

export function onIsland(x, y) {
  return insideEllipse(x, y, SAND_RX, SAND_RY);
}
export function onGrass(x, y) {
  return insideEllipse(x, y, ISLAND_RX, ISLAND_RY);
}
export function islandCentre() {
  return { x: CENTRE_X, y: CENTRE_Y };
}

// A point on grass, away from the spring and the spawn clearing.
function scatterPoint(random, minR) {
  for (let tries = 0; tries < 60; tries += 1) {
    const angle = random.next() * Math.PI * 2;
    const r = Math.sqrt(random.next());
    const x = CENTRE_X + Math.cos(angle) * ISLAND_RX * 0.94 * r;
    const y = CENTRE_Y + Math.sin(angle) * ISLAND_RY * 0.94 * r;
    const dx = x - CENTRE_X;
    const dy = y - CENTRE_Y;
    if (dx * dx + dy * dy < minR * minR) continue;
    if (Math.hypot(x - (CENTRE_X - 330), y - (CENTRE_Y - 190)) < 130) continue;
    return { x, y };
  }
  return { x: CENTRE_X + 200, y: CENTRE_Y };
}

/** Build the island's features for a seed. Every feature is plain data. */
export function createIsland(random) {
  const features = [];
  const add = (kind, x, y, extra = {}) => {
    features.push({ kind, x, y, amount: extra.amount ?? 1, ...extra });
  };
  for (let i = 0; i < COUNTS.palms; i += 1) {
    const p = scatterPoint(random, 90);
    add(KIND_PALM, p.x, p.y, { amount: 3, lean: random.range(-0.25, 0.25), size: random.range(0.85, 1.25) });
  }
  for (let i = 0; i < COUNTS.rocks; i += 1) {
    const p = scatterPoint(random, 120);
    add(KIND_ROCK, p.x, p.y, { amount: 2, size: random.range(0.7, 1.4) });
  }
  for (let i = 0; i < COUNTS.bushes; i += 1) {
    const p = scatterPoint(random, 90);
    add(KIND_BUSH, p.x, p.y, { amount: 4, size: random.range(0.8, 1.2) });
  }
  for (let i = 0; i < COUNTS.coconuts; i += 1) {
    const p = scatterPoint(random, 90);
    add(KIND_COCONUT, p.x, p.y, { amount: 2, size: 1 });
  }
  for (let i = 0; i < COUNTS.flowers; i += 1) {
    const p = scatterPoint(random, 60);
    add(KIND_FLOWER, p.x, p.y, { color: random.pick(['#ff8fb3', '#ffd166', '#c084fc', '#ffffff']) });
  }
  // The freshwater spring: the island's water source, north-west inland.
  const spring = { x: CENTRE_X - 330, y: CENTRE_Y - 190, radius: 78 };
  return { features, spring };
}

/** The solid things a player or boar bumps into (palms and rocks). */
export function solidRadius(feature) {
  if (feature.kind === KIND_PALM) return 14 * (feature.size ?? 1);
  if (feature.kind === KIND_ROCK) return 20 * (feature.size ?? 1);
  return 0;
}
