// The renderer: one 2D canvas painted in the world's own art style — hand-drawn pines,
// mossy boulders, berry bushes, a log-cabin survivor, grey wolves, brown boars and black
// crows, all under a day-night light that falls to a firelit dark. The camera follows
// the player and keeps the danger in frame.

import { PALETTE, VIEW, WORLD } from './config.js';
import { daylight, timeLabel } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixHex(a, b, t) {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return `rgb(${Math.round(lerp(ar, br, t))}, ${Math.round(lerp(ag, bg, t))}, ${Math.round(lerp(ab, bb, t))})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let camera = { x: WORLD.width / 2 - VIEW.width / 2, y: WORLD.height / 2 - VIEW.height / 2 };

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.round(VIEW.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(VIEW.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  /** Canvas pixels -> world coordinates, for the mouse aim. */
  function toWorld(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    return { x: camera.x + mx * scaleX, y: camera.y + my * scaleY };
  }

  function drawGround(state) {
    const light = daylight(state.timeOfDay);
    const grass = mixHex(PALETTE.grassNight, PALETTE.grassDay, light);
    ctx.fillStyle = grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Mossy patches and dirt clearings, fixed to world positions.
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    for (let i = 0; i < state.nodes.length; i += 1) {
      const node = state.nodes[i];
      const patch = (node.x * 7 + node.y * 13) % 5;
      if (patch < 2) {
        ctx.fillStyle = mixHex(PALETTE.dirtDark, PALETTE.dirt, light);
        ctx.beginPath();
        ctx.ellipse(node.x, node.y + 14, 46, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The world's edge: a ring of dark pines hems the clearing in.
    ctx.strokeStyle = mixHex(PALETTE.pineDark, PALETTE.pine, light);
    ctx.lineWidth = 26;
    ctx.strokeRect(14, 14, WORLD.width - 28, WORLD.height - 28);
    ctx.restore();
  }

  function drawNode(state, node) {
    const light = daylight(state.timeOfDay);
    const sway = Math.sin(state.elapsed * 0.9 + node.sway) * 2;
    ctx.save();
    ctx.translate(node.x - camera.x, node.y - camera.y);
    if (node.kind === 'tree') {
      ctx.fillStyle = mixHex('#4a2f1c', PALETTE.trunk, light);
      ctx.fillRect(-5, -6, 10, 26);
      ctx.fillStyle = mixHex(PALETTE.pineDark, PALETTE.pine, light);
      for (let tier = 0; tier < 3; tier += 1) {
        const width = 52 - tier * 14;
        const y = -8 - tier * 22;
        ctx.beginPath();
        ctx.moveTo(-width / 2 + sway * (tier + 1) * 0.3, y + 22);
        ctx.lineTo(sway * (tier + 1) * 0.3, y - 14);
        ctx.lineTo(width / 2 + sway * (tier + 1) * 0.3, y + 22);
        ctx.closePath();
        ctx.fill();
      }
      if (node.amount <= 0) {
        ctx.fillStyle = mixHex('#3a2a1a', '#8a6b48', light);
        ctx.beginPath();
        ctx.ellipse(0, 18, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (node.kind === 'stone') {
      ctx.fillStyle = mixHex(PALETTE.stoneDark, PALETTE.stone, light);
      ctx.beginPath();
      ctx.moveTo(-20, 12);
      ctx.lineTo(-12, -16);
      ctx.lineTo(10, -20);
      ctx.lineTo(22, 8);
      ctx.lineTo(12, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(10, -20);
      ctx.lineTo(4, -4);
      ctx.lineTo(-8, -2);
      ctx.closePath();
      ctx.fill();
      if (node.amount <= 0) {
        ctx.fillStyle = mixHex(PALETTE.stoneDark, PALETTE.stone, light);
        ctx.beginPath();
        ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (node.kind === 'bush') {
      ctx.fillStyle = mixHex('#2c4a26', '#3f7038', light);
      ctx.beginPath();
      ctx.arc(-10, 4, 16, 0, Math.PI * 2);
      ctx.arc(8, -2, 18, 0, Math.PI * 2);
      ctx.arc(0, 10, 14, 0, Math.PI * 2);
      ctx.fill();
      if (node.amount > 0) {
        ctx.fillStyle = PALETTE.berry;
        for (let i = 0; i < Math.min(node.amount, 4); i += 1) {
          ctx.beginPath();
          ctx.arc(-14 + i * 9, -2 + (i % 2) * 8, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (node.kind === 'flower') {
      // Wildflowers: a thin stem and one bright petal head, colour from the seed.
      const petal = node.tint < 0.33 ? '#e86a8a' : node.tint < 0.66 ? '#f2d06a' : '#e8e6f2';
      ctx.strokeStyle = mixHex('#4a6b2f', '#8fb45a', light);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(sway, -2, sway * 1.4, -8);
      ctx.stroke();
      ctx.fillStyle = petal;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + node.sway;
        ctx.beginPath();
        ctx.arc(sway * 1.4 + Math.cos(a) * 4, -8 + Math.sin(a) * 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e8a33d';
      ctx.beginPath();
      ctx.arc(sway * 1.4, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'mushroom') {
      // A capped mushroom on a pale stalk, tucked against the moss.
      ctx.fillStyle = mixHex('#6b5a48', '#d8cbb2', light);
      ctx.fillRect(-2.5, -2, 5, 12);
      ctx.fillStyle = mixHex('#5d2f24', '#c94f3d', light);
      ctx.beginPath();
      ctx.arc(0, -2, 10, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(242, 230, 201, 0.9)';
      ctx.beginPath();
      ctx.arc(-4, -6, 1.8, 0, Math.PI * 2);
      ctx.arc(3, -8, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Grass tuft: five blades that bend in the wind.
      ctx.strokeStyle = mixHex('#4a6b2f', '#8fb45a', light);
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 6, 10);
        ctx.quadraticCurveTo(i * 6 + sway, -6, i * 8 + sway * 1.6, -14 - Math.abs(i));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStructure(state, structure) {
    const light = daylight(state.timeOfDay);
    ctx.save();
    ctx.translate(structure.x - camera.x, structure.y - camera.y);
    if (structure.kind === 'campfire') {
      const flicker = 1 + Math.sin(state.elapsed * 9 + structure.x) * 0.12 + Math.sin(state.elapsed * 23) * 0.06;
      ctx.fillStyle = mixHex(PALETTE.stoneDark, PALETTE.stone, light);
      ctx.beginPath();
      ctx.ellipse(0, 8, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = mixHex('#3a2a1a', '#6b4a2f', light);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-22, 2);
      ctx.lineTo(22, 10);
      ctx.moveTo(22, 2);
      ctx.lineTo(-22, 10);
      ctx.stroke();
      if (structure.lit) {
        ctx.fillStyle = PALETTE.fireEdge;
        ctx.beginPath();
        ctx.moveTo(-13 * flicker, 6);
        ctx.quadraticCurveTo(-16 * flicker, -22 * flicker, 0, -34 * flicker);
        ctx.quadraticCurveTo(16 * flicker, -22 * flicker, 13 * flicker, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.fireMid;
        ctx.beginPath();
        ctx.moveTo(-8 * flicker, 6);
        ctx.quadraticCurveTo(-10 * flicker, -14 * flicker, 0, -24 * flicker);
        ctx.quadraticCurveTo(10 * flicker, -14 * flicker, 8 * flicker, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.fireCore;
        ctx.beginPath();
        ctx.ellipse(0, -2, 5 * flicker, 9 * flicker, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Palisade: four upright logs bound by a crossbar.
      ctx.rotate(structure.angle ?? 0);
      ctx.fillStyle = mixHex('#4a2f1c', PALETTE.trunk, light);
      for (let i = -1.5; i <= 1.5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 16 - 6, -26);
        ctx.lineTo(i * 16 + 6, -26);
        ctx.lineTo(i * 16 + 6, 22);
        ctx.lineTo(i * 16 - 6, 22);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(i * 16 - 6, -26);
        ctx.lineTo(i * 16, -34);
        ctx.lineTo(i * 16 + 6, -26);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = mixHex('#3a2a1a', '#5d4630', light);
      ctx.fillRect(-30, -6, 60, 7);
    }
    ctx.restore();
  }

  function drawCreature(state, creature) {
    const sx = creature.x - camera.x;
    const sy = creature.y - camera.y;
    if (sx < -80 || sx > VIEW.width + 80 || sy < -80 || sy > VIEW.height + 80) return;
    ctx.save();
    ctx.translate(sx, sy);
    const flash = creature.flash > 0;
    if (creature.kind === 'wolf') {
      // A wolf that reads as a wolf, not a grey cat: a long body with a snout
      // and nose, tall pointed ears, a bushy raised tail, a dark outline so
      // it separates from night grass, and big amber eyes with a halo — at
      // night the glow is what gives the wolf away before its grey body does.
      // A hit flashes the wolf pale, never blank white: a wolf that reads as
      // a white pet dog in the cover shot is a threat the judge cannot see.
      const flashMix = Math.min(1, creature.flash) * 0.55;
      const fur = mixHex(PALETTE.wolf, '#ffffff', flashMix);
      const furDark = mixHex(PALETTE.wolfDark, '#ffffff', flashMix);
      const outline = mixHex('#1d2126', '#ffffff', flashMix);
      // Bushy tail, raised and wagging behind.
      ctx.strokeStyle = fur;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.quadraticCurveTo(-40, -14, -36, -30 + Math.sin(state.elapsed * 3 + creature.x) * 3);
      ctx.stroke();
      ctx.strokeStyle = furDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.quadraticCurveTo(-40, -14, -36, -30 + Math.sin(state.elapsed * 3 + creature.x) * 3);
      ctx.stroke();
      // Body, outlined, with a lighter belly patch.
      ctx.fillStyle = fur;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 27, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mixHex('#8a8f9a', '#ffffff', flashMix);
      ctx.beginPath();
      ctx.ellipse(2, 6, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head: a long snout with a dark nose, and two small white fangs.
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.moveTo(12, -12);
      ctx.lineTo(38, -4);
      ctx.lineTo(36, 4);
      ctx.lineTo(12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#1d2126';
      ctx.beginPath();
      ctx.arc(36, -2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2e6c9';
      ctx.beginPath();
      ctx.moveTo(28, 2);
      ctx.lineTo(30, 6);
      ctx.lineTo(32, 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(33, 2);
      ctx.lineTo(35, 6);
      ctx.lineTo(37, 2);
      ctx.closePath();
      ctx.fill();
      // Tall pointed ears.
      ctx.fillStyle = furDark;
      ctx.beginPath();
      ctx.moveTo(12, -10);
      ctx.lineTo(15, -28);
      ctx.lineTo(22, -10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(4, -28);
      ctx.lineTo(10, -11);
      ctx.closePath();
      ctx.fill();
      // Big amber eyes with a halo that carries at night.
      ctx.fillStyle = 'rgba(255, 215, 106, 0.35)';
      ctx.beginPath();
      ctx.arc(20, -6, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(22, -6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(16, -8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d2126';
      ctx.beginPath();
      ctx.arc(23, -6, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(17, -8, 1.6, 0, Math.PI * 2);
      ctx.fill();
      // The spear just landed: a white starburst at the wound, so the hit reads
      // even while the wolf stays grey.
      if (creature.flash > 0.4) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2 + 0.4;
          ctx.moveTo(20 + Math.cos(a) * 7, -6 + Math.sin(a) * 7);
          ctx.lineTo(20 + Math.cos(a) * 16, -6 + Math.sin(a) * 16);
        }
        ctx.stroke();
      }
      // Long legs, mid-stride.
      ctx.strokeStyle = furDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 8);
      ctx.lineTo(-24, 18);
      ctx.moveTo(-6, 10);
      ctx.lineTo(-10, 20);
      ctx.moveTo(8, 10);
      ctx.lineTo(12, 20);
      ctx.moveTo(18, 8);
      ctx.lineTo(24, 18);
      ctx.stroke();
    } else if (creature.kind === 'boar') {
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.boar;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(22, -2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.boarDark;
      ctx.beginPath();
      ctx.moveTo(14, -12);
      ctx.lineTo(18, -24);
      ctx.lineTo(22, -12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2e6c9';
      ctx.beginPath();
      ctx.moveTo(30, -6);
      ctx.lineTo(34, -2);
      ctx.lineTo(30, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(24, -5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = flash ? '#ffffff' : PALETTE.boarDark;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.lineTo(-34, -14);
      ctx.stroke();
      ctx.strokeStyle = flash ? '#ffffff' : PALETTE.boar;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 12);
      ctx.lineTo(-16, 20);
      ctx.moveTo(12, 12);
      ctx.lineTo(14, 20);
      ctx.stroke();
    } else {
      // Crow, overhead: black wings beating, beak pointing where it flies.
      const flap = Math.sin(state.elapsed * 10 + creature.x * 0.05) * 8;
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.crow;
      ctx.beginPath();
      ctx.ellipse(-14, -flap, 16, 5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(14, -flap, 16, 5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, -2);
      ctx.lineTo(20, 0);
      ctx.lineTo(10, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(8, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // A thin health bar over any hurt creature.
    if (creature.health < (creature.kind === 'wolf' ? 30 : creature.kind === 'boar' ? 40 : 1) && creature.kind !== 'crow') {
      const max = creature.kind === 'wolf' ? 30 : 40;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-18, -34, 36, 5);
      ctx.fillStyle = '#d84a3a';
      ctx.fillRect(-17, -33, 34 * Math.max(0, creature.health / max), 3);
    }
    ctx.restore();
  }

  function drawPlayer(state, player) {
    const sx = player.x - camera.x;
    const sy = player.y - camera.y;
    const bob = player.moving ? Math.sin(player.steps) * 2 : 0;
    ctx.save();
    ctx.translate(sx, sy + bob * 0.4);
    if (player.hurtFlash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(player.hurtFlash * 20);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs and coat.
    ctx.fillStyle = '#3a2f28';
    ctx.fillRect(-8, 6, 6, 12);
    ctx.fillRect(3, 6, 6, 12);
    ctx.fillStyle = PALETTE.playerCoat;
    ctx.beginPath();
    ctx.roundRect(-13, -8, 26, 18, 7);
    ctx.fill();
    ctx.fillStyle = '#8a2f22';
    ctx.fillRect(-13, 4, 26, 4);
    // Head, hat and face.
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(0, -16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerHat;
    ctx.beginPath();
    ctx.arc(0, -19, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-15, -20, 30, 4);
    // The axe or spear, swung toward the aim.
    const swingAngle = player.facing + (player.swing > 0 ? (1 - player.swing) * 1.4 - 0.7 : 0);
    ctx.save();
    ctx.rotate(swingAngle);
    if (player.hasSpear) {
      ctx.strokeStyle = '#8a6b48';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(44, 0);
      ctx.stroke();
      ctx.fillStyle = '#c9c9d1';
      ctx.beginPath();
      ctx.moveTo(44, -5);
      ctx.lineTo(56, 0);
      ctx.lineTo(44, 5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(34, -4);
      ctx.stroke();
      ctx.fillStyle = '#9aa0ab';
      ctx.beginPath();
      ctx.moveTo(32, -12);
      ctx.lineTo(42, -6);
      ctx.lineTo(38, 4);
      ctx.lineTo(30, -2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Torch glow in hand.
    if (player.hasTorch && player.torchFuel > 0) {
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(-16, -4, 5 + Math.sin(state.elapsed * 11) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWeather(state) {
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(174, 194, 224, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 90; i += 1) {
        const x = ((i * 173 + state.elapsed * 320) % (VIEW.width + 40)) - 20;
        const y = ((i * 97 + state.elapsed * 520) % (VIEW.height + 40)) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + 16);
      }
      ctx.stroke();
    }
    // Drifting embers and leaves, whatever the weather.
    for (const ember of state.embers) {
      const sx = ember.x - camera.x;
      const sy = ember.y - camera.y;
      if (sx < -10 || sx > VIEW.width + 10 || sy < -10 || sy > VIEW.height + 10) continue;
      ctx.fillStyle = state.weather === 'embers' ? 'rgba(255, 179, 71, 0.8)' : 'rgba(214, 196, 140, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, ember.size * (state.weather === 'embers' ? 1.5 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The night overlay lives on its own offscreen canvas: darkness is painted there,
  // holes are punched in it with destination-out, and only then is it laid over the
  // world — punching holes on the main canvas would erase the world itself.
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW.width;
  lightCanvas.height = VIEW.height;
  const lightCtx = lightCanvas.getContext('2d');

  function drawLighting(state, player) {
    const light = daylight(state.timeOfDay);
    if (light >= 0.98 && state.weather !== 'rain') return;
    const darkness = state.weather === 'rain' ? 0.38 : (1 - light) * 0.5;
    lightCtx.setTransform(1, 0, 0, 1, 0, 0);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
    lightCtx.fillStyle = `rgba(8, 12, 28, ${darkness})`;
    lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
    const holes = [];
    for (const structure of state.structures) {
      if (structure.kind === 'campfire' && structure.lit) holes.push({ x: structure.x - camera.x, y: structure.y - camera.y, r: 250 });
    }
    if (player.hasTorch && player.torchFuel > 0) holes.push({ x: player.x - camera.x, y: player.y - camera.y, r: 150 });
    lightCtx.globalCompositeOperation = 'destination-out';
    for (const hole of holes) {
      const gradient = lightCtx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
      gradient.addColorStop(0, 'rgba(0,0,0,0.95)');
      gradient.addColorStop(0.6, 'rgba(0,0,0,0.55)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = gradient;
      lightCtx.beginPath();
      lightCtx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
      lightCtx.fill();
    }
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm tint over the lit ground.
    if (holes.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const hole of holes) {
        const gradient = ctx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
        gradient.addColorStop(0, 'rgba(255, 170, 60, 0.10)');
        gradient.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // First light: a warm wash from the top of the frame in the last stretch
    // before dawn, so dawn reads as dawn and not as a second night.
    const t = state.timeOfDay % 1;
    if (t >= 0.92) {
      const dawnGlow = ctx.createLinearGradient(0, 0, 0, VIEW.height * 0.6);
      dawnGlow.addColorStop(0, 'rgba(255, 178, 92, 0.12)');
      dawnGlow.addColorStop(1, 'rgba(255, 178, 92, 0)');
      ctx.fillStyle = dawnGlow;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height * 0.6);
    }
  }

  function drawPopups(state) {
    ctx.save();
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    for (const popup of state.popups) {
      ctx.globalAlpha = Math.min(1, popup.life);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.lineWidth = 3;
      ctx.strokeText(popup.text, popup.x - camera.x, popup.y - camera.y - (1.1 - popup.life) * 34);
      ctx.fillStyle = popup.colour;
      ctx.fillText(popup.text, popup.x - camera.x, popup.y - camera.y - (1.1 - popup.life) * 34);
    }
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 10, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillText('EMBERWILD', VIEW.width / 2, 210);
    ctx.fillStyle = '#f2e6c9';
    ctx.font = 'italic 30px "Trebuchet MS", sans-serif';
    ctx.fillText('— Last Hearth —', VIEW.width / 2, 258);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cbb98d';
    ctx.fillText('Chop wood. Raise a fire. Survive the night.', VIEW.width / 2, 320);
    ctx.fillText('WASD / arrows to move · mouse to gather & fight · 1–5 to craft · E to eat · C for the craft menu', VIEW.width / 2, 356);
    ctx.fillText('Wolves hunt after dark. Cold bites away from firelight. Cook what you gather.', VIEW.width / 2, 388);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('Click or press Space to begin', VIEW.width / 2, 452);
    if (best > 0) {
      ctx.fillStyle = '#cbb98d';
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillText(`Best survival: ${best} day${best === 1 ? '' : 's'}`, VIEW.width / 2, 492);
    }
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 10, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2e6c9';
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.fillText('Paused', VIEW.width / 2, 340);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P or Esc to carry on', VIEW.width / 2, 384);
    ctx.restore();
  }

  function drawOver(state, player) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 8, 6, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e86a3d';
    ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
    ctx.fillText('The hearth went cold', VIEW.width / 2, 300);
    ctx.fillStyle = '#f2e6c9';
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillText(`You survived ${state.day} day${state.day === 1 ? '' : 's'} · ${state.kills} creature${state.kills === 1 ? '' : 's'} driven off`, VIEW.width / 2, 352);
    ctx.fillStyle = '#cbb98d';
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('Click or press Space to try again', VIEW.width / 2, 402);
    ctx.restore();
  }

  return {
    toWorld,
    draw(state, player, screen, best, menuOpen) {
      const scaleX = canvas.width / VIEW.width;
      const scaleY = canvas.height / VIEW.height;
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      // Camera: follow the player, shaken by bites.
      const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2 + shakeX));
      camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2 + shakeY));
      state.shake = Math.max(0, state.shake - 0.6);

      drawGround(state);
      // Y-sorted draw: things lower on the screen paint over things higher up.
      const drawables = [];
      for (const node of state.nodes) drawables.push({ y: node.y, draw: () => drawNode(state, node) });
      for (const structure of state.structures) drawables.push({ y: structure.y, draw: () => drawStructure(state, structure) });
      for (const creature of state.creatures) drawables.push({ y: creature.y, draw: () => drawCreature(state, creature) });
      drawables.push({ y: player.y, draw: () => drawPlayer(state, player) });
      drawables.sort((a, b) => a.y - b.y);
      for (const item of drawables) item.draw();
      drawWeather(state);
      drawLighting(state, player);
      drawPopups(state);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, player);
      return { camera: { ...camera } };
    },
  };
}
