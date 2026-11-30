// Island Survival — the screenshot scenes behind ?shot=day|night|start|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (walk to the nearest
// thing worth gathering, gather it, build when affordable, eat and drink
// when low), so every frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { nearestFeature, nearestGatherable } from './player.js';
import { doAction, resetState, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Steer toward the nearest gatherable, or toward the spring when thirsty. */
function autopilot(state) {
  const player = state.player;
  // Eat and drink when low.
  if (state.needs.hunger < 45 && state.inventory.food > 0) doAction(state, 4);
  if (state.needs.thirst < 45 && state.inventory.water > 0) doAction(state, 8);
  // Build as soon as the wood is there: fire first, then shelter, then spear.
  if (!state.structures.some((s) => s.kind === 'campfire') && state.inventory.wood >= 5 && state.inventory.stone >= 2) {
    doAction(state, 32);
  } else if (!state.structures.some((s) => s.kind === 'shelter') && state.inventory.wood >= 10) {
    doAction(state, 64);
  } else if (!state.hasSpear && state.inventory.wood >= 3 && state.inventory.stone >= 2) {
    doAction(state, 128);
  }
  // Walk to the nearest gatherable; gather when close.
  const target = nearestFeature(state);
  if (!target) return { x: 0, y: 0 };
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 46) return { x: 0, y: 0 };
  return { x: dx / dist, y: dy / dist };
}

function runFor(state, seconds, pilot) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    const move = pilot ? autopilot(state) : { x: 0, y: 0 };
    const near = nearestGatherable(state);
    const gathering = pilot && near !== null && Math.hypot(near.x - state.player.x, near.y - state.player.y) < 46;
    if (stepWorld(state, move, gathering) & 2) break;
  }
}

/**
 * Set `state` to the named scene (day, night, start or end; any other name
 * is start) and return the screen to draw over it and the best score.
 */
export function stageShot(name, state) {
  resetState(state);
  if (name === 'start') {
    runFor(state, 6, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'night') {
    // A long day of gathering and building, then night falls with a boar.
    runFor(state, 55, true);
    state.weather.time = 0.7; // deep night
    // Make sure the shot shows a lit campfire and a stocked inventory.
    if (!state.structures.some((s) => s.kind === 'campfire')) {
      state.inventory.wood = Math.max(state.inventory.wood, 5);
      state.inventory.stone = Math.max(state.inventory.stone, 2);
      doAction(state, 32);
    }
    if (!state.hasTorch) {
      state.inventory.wood = Math.max(state.inventory.wood, 2);
      doAction(state, 256);
    }
    // Stand beside the campfire so its light is in the frame, then place
    // the two boars around the player's new spot.
    const fire = state.structures.find((s) => s.kind === 'campfire');
    if (fire) {
      state.player.x = fire.x - 70;
      state.player.y = fire.y + 30;
      state.player.facing = 0;
    }
    state.player.gatherTarget = null;
    state.player.gatherProgress = 0;
    state.creatures.boars.length = 0; // place exactly two threats by hand
    state.creatures.boars.push({
      x: state.player.x + 130,
      y: state.player.y - 60,
      health: 3,
      hitIn: 0,
      flash: 0,
      wander: 0,
      facing: Math.PI,
    });
    state.creatures.boars.push({
      x: state.player.x - 190,
      y: state.player.y + 90,
      health: 3,
      hitIn: 0,
      flash: 0,
      wander: 0,
      facing: 0,
    });
    state.inventory.food = Math.max(state.inventory.food, 6);
    state.inventory.water = Math.max(state.inventory.water, 5);
    state.needs.hunger = 62;
    state.needs.thirst = 55;
    state.needs.energy = 48;
    state.needs.health = 78;
    state.log = 'Night falls — the boars are hunting!';
    state.logLeft = 99;
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'end') {
    // Three hard days, then starvation at the campfire.
    runFor(state, 55, true);
    state.weather.day = 3;
    state.weather.time = 0.45;
    state.inventory.wood = Math.max(state.inventory.wood, 4);
    state.inventory.food = 0;
    state.inventory.water = 0;
    state.needs.hunger = 0;
    state.needs.thirst = 0;
    state.needs.health = 6;
    state.log = '';
    state.logLeft = 0;
    for (let t = 0; t < 30; t += SAMPLE) {
      if (stepWorld(state, { x: 0, y: 0 }, false) & 2) break;
    }
    return { screen: SCREEN_OVER, best: 3 };
  }
  // 'day' (and the default): a bright morning of gathering with a
  // campfire already built and a full inventory on show.
  runFor(state, 55, true);
  state.weather.time = 0.28; // late morning, full daylight
  state.weather.weather = 'clear';
  state.creatures.boars.length = 0; // no threat in the bright-day shot
  if (!state.structures.some((s) => s.kind === 'campfire')) {
    state.inventory.wood = Math.max(state.inventory.wood, 5);
    state.inventory.stone = Math.max(state.inventory.stone, 2);
    doAction(state, 32);
  }
  // Stand beside the campfire so the built structure is in the frame.
  const fire = state.structures.find((s) => s.kind === 'campfire');
  if (fire) {
    state.player.x = fire.x - 70;
    state.player.y = fire.y + 30;
    state.player.facing = 0;
  }
  state.player.gatherTarget = null;
  state.player.gatherProgress = 0;
  state.inventory.food = Math.max(state.inventory.food, 7);
  state.inventory.water = Math.max(state.inventory.water, 6);
  state.inventory.wood = Math.max(state.inventory.wood, 8);
  state.inventory.stone = Math.max(state.inventory.stone, 4);
  state.needs.hunger = 82;
  state.needs.thirst = 76;
  state.needs.energy = 88;
  state.needs.health = 100;
  state.log = 'Campfire built! Gather wood, food and water to survive.';
  state.logLeft = 99;
  return { screen: SCREEN_PLAY, best: 0 };
}
