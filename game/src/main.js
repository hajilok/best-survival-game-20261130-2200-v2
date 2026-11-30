// Emberwild — Last Hearth: boot and the one loop. Input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title, play,
// paused and game over.
//
// ?seed=N fixes the forest, the wolves and the weather. ?shot=day|night|craft|dawn
// (with &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP, WOLF } from './config.js';
import { createRandom } from './random.js';
import { advanceClock, createWorld, isNight, spawnAmbient } from './world.js';
import { createPlayer, hurtPlayer, stepPlayer } from './player.js';
import { ACTION_CONFIRM, ACTION_COOK, ACTION_CRAFT_FIRE, ACTION_CRAFT_SPEAR, ACTION_CRAFT_TORCH, ACTION_CRAFT_WALL, ACTION_EAT, ACTION_MENU, ACTION_PAUSE, createInput } from './input.js';
import { craft, eatBest } from './craft.js';
import { spawnBoar, spawnCrow, spawnWolf, stepCreature, wolvesHunting } from './creatures.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const player = createPlayer();
const renderer = createRenderer(canvas);
const audio = createAudio();

// The first creatures: boars grazing, crows overhead. Wolves arrive with the night.
for (let i = 0; i < 4; i += 1) spawnBoar(state);
for (let i = 0; i < 5; i += 1) spawnCrow(state);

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
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state, player);
  // Let the fire flicker, the wolves close in and the embers drift before the frame.
  for (let i = 0; i < 90; i += 1) {
    state.elapsed += STEP;
    for (const popup of state.popups) popup.life -= STEP;
    state.popups = state.popups.filter((p) => p.life > 0);
    spawnAmbient(state, 1);
    for (const ember of state.embers) {
      ember.x += ember.vx * STEP;
      ember.y += ember.vy * STEP;
      ember.life -= STEP;
    }
    state.embers = state.embers.filter((e) => e.life > 0);
  }
  let painted = 0;
  function paint() {
    renderer.draw(state, player, scene.screen, 0, scene.menuOpen);
    drawHud(canvas.getContext('2d'), state, player, scene.screen, scene.menuOpen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const hudCtx = canvas.getContext('2d');
  let screen = SCREEN_TITLE;
  let best = readBest();
  let menuOpen = false;
  let accumulator = 0;
  let last = performance.now();
  let nightSpawned = false;
  let wasNight = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    Object.assign(state, fresh);
    const freshPlayer = createPlayer();
    Object.assign(player, freshPlayer);
    for (let i = 0; i < 4; i += 1) spawnBoar(state);
    for (let i = 0; i < 5; i += 1) spawnCrow(state);
    accumulator = 0;
    nightSpawned = false;
    wasNight = false;
    menuOpen = false;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood and stone, raise a fire before dark.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.day > best) {
      best = state.day;
      saveBest(best);
    }
    announce(`The hearth went cold. You survived ${state.day} days.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_MENU) menuOpen = !menuOpen;
    if (actions & ACTION_CRAFT_FIRE) { craft(state, player, 'campfire'); audio.craft(); }
    if (actions & ACTION_CRAFT_TORCH) { craft(state, player, 'torch'); audio.craft(); }
    if (actions & ACTION_CRAFT_SPEAR) { craft(state, player, 'spear'); audio.craft(); }
    if (actions & ACTION_CRAFT_WALL) { craft(state, player, 'palisade'); audio.craft(); }
    if (actions & ACTION_COOK) { craft(state, player, 'cook'); audio.craft(); }
    if (actions & ACTION_EAT) { eatBest(state, player); audio.eat(); }
    if (input.takeClick()) audio.unlock();
  }

  function step() {
    // The clock, the weather and a new dawn.
    const dawned = advanceClock(state, STEP);
    if (dawned) {
      audio.dawn();
      state.messages.push({ text: `Day ${state.day} dawns. The night is behind you.`, life: 4.5 });
      nightSpawned = false;
    }
    // Nightfall brings the wolves — three of them, once a night.
    const night = isNight(state.timeOfDay);
    if (night && !nightSpawned) {
      nightSpawned = true;
      for (let i = 0; i < WOLF.spawnAtNight; i += 1) spawnWolf(state, player.x, player.y);
      audio.howl();
    }
    if (!night) nightSpawned = false;
    wasNight = night;

    // Ambient drift: embers on a clear dusk, leaves in the day.
    if (state.embers.length < 40 && Math.random() < 0.3) spawnAmbient(state, 1);
    for (const ember of state.embers) {
      ember.x += ember.vx * STEP;
      ember.y += ember.vy * STEP;
      ember.life -= STEP;
    }
    state.embers = state.embers.filter((e) => e.life > 0);
    for (const popup of state.popups) popup.life -= STEP;
    state.popups = state.popups.filter((p) => p.life > 0);
    for (const message of state.messages) message.life -= STEP;
    state.messages = state.messages.filter((m) => m.life > 0);

    // Campfires burn down; a spent fire goes dark.
    for (const structure of state.structures) {
      if (structure.kind === 'campfire' && structure.lit) {
        structure.fuel -= STEP;
        if (structure.fuel <= 0) {
          structure.lit = false;
          state.messages.push({ text: 'The campfire burned down. Feed it wood — build another.', life: 4.5 });
        }
      }
    }
    const nearestFire = state.structures.find((s) => s.kind === 'campfire' && s.lit);
    audio.setFireLevel(nearestFire ? Math.max(0, 1 - Math.hypot(nearestFire.x - player.x, nearestFire.y - player.y) / 400) : 0);

    // The player, then every creature.
    const aim = renderer.toWorld(input.mouse().x, input.mouse().y);
    const events = stepPlayer(state, player, input.moveDirection(), aim, input.mouse().down, STEP);
    if (events.attacked && events.gathered) audio.chop();
    else if (events.attacked) audio.mine();
    if (events.died) {
      endGame();
      return;
    }
    for (let i = state.creatures.length - 1; i >= 0; i -= 1) {
      const creature = state.creatures[i];
      const result = stepCreature(state, creature, player, STEP);
      if (result === 'hit' && hurtPlayer(state, player, creature.kind === 'wolf' ? 9 : 7)) {
        audio.hurt();
        endGame();
        return;
      }
      if (result === 'hit') audio.hurt();
    }
    // Wolves that wandered far off melt back into the treeline at dawn.
    if (!night && wolvesHunting(state) > 0) {
      state.creatures = state.creatures.filter((c) => c.kind !== 'wolf' || Math.hypot(c.x - player.x, c.y - player.y) < 900);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title screen still breathes: clock and embers drift behind the words.
      if (screen === SCREEN_TITLE) {
        state.elapsed += Math.min((now - last) / 1000, MAX_FRAME);
        if (state.embers.length < 40) spawnAmbient(state, 1);
      }
    }
    renderer.draw(state, player, screen, best, menuOpen);
    if (screen !== SCREEN_TITLE) drawHud(hudCtx, state, player, screen, menuOpen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberwild, Last Hearth. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
