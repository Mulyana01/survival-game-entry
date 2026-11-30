// Island Survival — the island's creatures. The wild boar is the threat:
// it stalks the player after dark, charges, and gores. It fears campfire
// light and a spear. Seagulls drift overhead by day, purely for mood.
import { BOAR } from './config.js';

export function createCreatures(random) {
  const boars = [];
  const gulls = [];
  for (let i = 0; i < 5; i += 1) {
    gulls.push({
      x: random.range(0, 2200),
      y: random.range(0, 1500),
      phase: random.range(0, Math.PI * 2),
      speed: random.range(28, 55),
    });
  }
  return { random, boars, gulls, spawnIn: 20 };
}

/** Is any campfire close enough to scare this boar off? */
function nearFire(boar, structures) {
  for (const s of structures) {
    if (s.kind === 'campfire' && s.lit) {
      const d = Math.hypot(boar.x - s.x, boar.y - s.y);
      if (d < BOAR.fearRadius) return true;
    }
  }
  return false;
}

/**
 * Advance the creatures one step. Boars spawn at night (one at a time, up
 * to two) and chase the player; a spear hit drives one off. Returns the
 * damage dealt to the player this step (0 when nothing gored them).
 */
export function stepCreatures(creatures, state, dt, night) {
  let damage = 0;
  for (const gull of creatures.gulls) {
    gull.phase += dt * 0.4;
    gull.x += gull.speed * dt;
    if (gull.x > 2250) gull.x = -50;
  }

  creatures.spawnIn -= dt;
  if (night && creatures.boars.length < 2 && creatures.spawnIn <= 0) {
    creatures.spawnIn = creatures.random.range(14, 24);
    const angle = creatures.random.next() * Math.PI * 2;
    creatures.boars.push({
      x: state.player.x + Math.cos(angle) * 620,
      y: state.player.y + Math.sin(angle) * 620,
      health: BOAR.health,
      hitIn: 0,
      flash: 0,
      wander: creatures.random.next() * Math.PI * 2,
    });
  }

  for (const boar of creatures.boars) {
    if (boar.hitIn > 0) boar.hitIn -= dt;
    if (boar.flash > 0) boar.flash -= dt;
    const dx = state.player.x - boar.x;
    const dy = state.player.y - boar.y;
    const dist = Math.hypot(dx, dy) || 1;
    const scared = nearFire(boar, state.structures);
    const speed = (night ? BOAR.nightSpeed : BOAR.speed) * (scared ? -1 : 1);
    if (dist < 420 || scared) {
      // Chase the player — or flee from firelight.
      boar.x += (dx / dist) * speed * dt;
      boar.y += (dy / dist) * speed * dt;
      boar.facing = Math.atan2(dy, dx);
    } else {
      // Wander while the player is far away.
      boar.wander += (creatures.random.next() - 0.5) * dt * 2;
      boar.x += Math.cos(boar.wander) * BOAR.speed * 0.4 * dt;
      boar.y += Math.sin(boar.wander) * BOAR.speed * 0.4 * dt;
      boar.facing = boar.wander;
    }
    if (dist < BOAR.radius + 18 && boar.hitIn <= 0 && !scared) {
      damage += BOAR.damage;
      boar.hitIn = BOAR.hitCooldown;
      // Knock the boar back a little after a gore.
      boar.x -= (dx / dist) * 40;
      boar.y -= (dy / dist) * 40;
    }
  }
  // A boar that fled far from the player despawns at dawn.
  creatures.boars = creatures.boars.filter((b) => b.health > 0 && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 1400);
  return damage;
}

/** A spear swing: hurt every boar within reach in front of the player. */
export function spearHit(creatures, state) {
  let hits = 0;
  for (const boar of creatures.boars) {
    const dx = boar.x - state.player.x;
    const dy = boar.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 95) {
      boar.health -= 1;
      boar.flash = 0.25;
      // Shove the boar away from the player.
      boar.x += (dx / (dist || 1)) * 90;
      boar.y += (dy / (dist || 1)) * 90;
      hits += 1;
    }
  }
  return hits;
}
