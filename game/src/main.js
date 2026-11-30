// Island Survival — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps (several in a slow frame, none in a
// fast one), and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the island. ?shot=day|night|start|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createState, doAction, EVENT_HIT, EVENT_OVER, resetState, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetState(state);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood, food and water — and watch the night.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const days = state.weather.day - 1;
    if (days > best) {
      best = days;
      saveBest(best);
    }
    announce(`Game over. You survived ${days} days. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // Build / eat / drink / sleep / spear actions, one flag at a time.
    for (const flag of [32, 64, 128, 256, 4, 8, 16]) {
      if (actions & flag) {
        const message = doAction(state, flag);
        if (message) {
          state.log = message;
          state.logLeft = 4;
        }
      }
    }
    if ((actions & ACTION_CONFIRM) && state.hasSpear) {
      const message = doAction(state, 1);
      if (message) {
        state.log = message;
        state.logLeft = 3;
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen shows the island living: gulls drift, the sea moves.
      // Demo mode: needs never drain behind the title.
      stepWorld(state, { x: 0, y: 0 }, false, STEP, true);
      return;
    }
    const events = stepWorld(state, input.direction(), input.gathering());
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(`A boar gored you! Health ${Math.round(state.needs.health)}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best, input);
  }

  // Leaving the tab pauses a running game rather than letting needs drain unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Island Survival. Press Space or tap to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
