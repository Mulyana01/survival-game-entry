// Island Survival — the sky: the day/night cycle and the random weather
// events that make each day different. Time is a fraction of the day:
// 0 dawn, 0.25 noon, 0.62 dusk, 0.62–0.96 night, then dawn again.
import { DAY_LENGTH, NIGHT_END, NIGHT_START } from './config.js';

export const WEATHER_CLEAR = 'clear';
export const WEATHER_RAIN = 'rain';
export const WEATHER_HEAT = 'heat';

const EVENT_GAP_MIN = 18; // seconds between random weather rolls
const EVENT_GAP_MAX = 34;

/** Create the sky state for a fresh run. */
export function createWeather(random) {
  return {
    random,
    time: 0.06, // start just after dawn
    day: 1,
    weather: WEATHER_CLEAR,
    weatherLeft: 0,
    nextEventIn: random.range(EVENT_GAP_MIN, EVENT_GAP_MAX),
    message: '',
    messageLeft: 0,
    raindrops: [],
  };
}

/** Is it dark out right now? */
export function isNight(weather) {
  return weather.time >= NIGHT_START && weather.time < NIGHT_END;
}

/** 0 = pitch dark, 1 = full daylight, for the light overlay. */
export function daylight(weather) {
  const t = weather.time;
  if (t < 0.1) return 0.35 + (t / 0.1) * 0.65; // dawn
  if (t < 0.55) return 1; // day
  if (t < NIGHT_START) return 1 - ((t - 0.55) / (NIGHT_START - 0.55)) * 0.75; // dusk
  if (t < NIGHT_END) return 0.25; // night
  return 0.25 + ((t - NIGHT_END) / (1 - NIGHT_END)) * 0.75; // pre-dawn
}

/** Warm colour of the sun at this time of day (for sky + light tint). */
export function sunTint(weather) {
  const t = weather.time;
  if (t < 0.12) return '#ffb347'; // dawn gold
  if (t < 0.55) return '#fff3c4'; // noon white-gold
  if (t < NIGHT_START) return '#ff8c42'; // sunset orange
  return '#7fa8ff'; // moonlight blue
}

function announce(weather, message, seconds = 4) {
  weather.message = message;
  weather.messageLeft = seconds;
}

/** Advance the clock and roll weather events. Returns 'dawn' on a new day. */
export function stepWeather(weather, dt) {
  const before = weather.time;
  weather.time += dt / DAY_LENGTH;
  let event = null;
  if (weather.time >= 1) {
    weather.time -= 1;
    weather.day += 1;
    event = 'dawn';
    announce(weather, `Day ${weather.day} — you survived another night!`, 5);
  }
  if (weather.messageLeft > 0) weather.messageLeft -= dt;

  weather.nextEventIn -= dt;
  if (weather.weatherLeft > 0) {
    weather.weatherLeft -= dt;
    if (weather.weatherLeft <= 0) {
      weather.weather = WEATHER_CLEAR;
      announce(weather, 'The sky clears.', 3);
    }
  } else if (weather.nextEventIn <= 0) {
    weather.nextEventIn = weather.random.range(EVENT_GAP_MIN, EVENT_GAP_MAX);
    const roll = weather.random.next();
    if (roll < 0.4) {
      weather.weather = WEATHER_RAIN;
      weather.weatherLeft = weather.random.range(8, 14);
      announce(weather, 'Rain! Fresh water falls — your thirst eases.', 4);
    } else if (roll < 0.65) {
      weather.weather = WEATHER_HEAT;
      weather.weatherLeft = weather.random.range(8, 12);
      announce(weather, 'Heat wave! You get thirsty much faster.', 4);
    }
  }

  // Keep a little rain on screen while it rains.
  if (weather.weather === WEATHER_RAIN) {
    while (weather.raindrops.length < 90) {
      weather.raindrops.push({
        x: weather.random.range(0, 1280),
        y: weather.random.range(-40, 0),
        speed: weather.random.range(420, 640),
      });
    }
  } else {
    weather.raindrops.length = 0;
  }
  for (const drop of weather.raindrops) {
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * 0.18 * dt;
    if (drop.y > 820) {
      drop.y = weather.random.range(-40, 0);
      drop.x = weather.random.range(0, 1280);
    }
  }
  return event;
}

/** Short label for the HUD clock. */
export function timeLabel(weather) {
  if (weather.time < 0.1) return 'Dawn';
  if (weather.time < 0.55) return 'Day';
  if (weather.time < NIGHT_START) return 'Dusk';
  if (weather.time < NIGHT_END) return 'Night';
  return 'Dawn';
}
