// The HUD, drawn in the same wood-and-parchment art as the world: health, hunger and
// warmth bars with icons, a small inventory strip, the day clock, the craft menu, and
// the toast messages that tell the player what just happened.

import { PALETTE, VIEW } from './config.js';
import { timeLabel } from './world.js';
import { craftMenuLines } from './craft.js';
import { wolvesHunting } from './creatures.js';

function drawBar(ctx, x, y, width, height, fraction, colour, icon, label) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, width + 52, height + 8, 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(icon, x + 12, y + height / 2 + 1);
  ctx.fillStyle = PALETTE.barBack;
  ctx.beginPath();
  ctx.roundRect(x + 28, y, width, height, 5);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x + 28, y, Math.max(0, width * Math.min(1, fraction)), height, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 32, y + height / 2 + 1);
  ctx.restore();
}

function drawInventory(ctx, player) {
  const items = [
    { key: 'wood', icon: '🪵', name: 'Wood' },
    { key: 'stone', icon: '🪨', name: 'Stone' },
    { key: 'fiber', icon: '🌿', name: 'Fiber' },
    { key: 'berry', icon: '🫐', name: 'Berries' },
    { key: 'cooked', icon: '🍢', name: 'Cooked' },
    { key: 'meat', icon: '🍖', name: 'Meat' },
  ];
  const slot = 74;
  const totalWidth = items.length * slot + 12;
  const x0 = (VIEW.width - totalWidth) / 2;
  // 52px tall so the item names sit inside the panel with room to spare —
  // at 46px the labels rode the bottom edge and read as clipped.
  const y = VIEW.height - 64;
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x0, y, totalWidth, 52, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  items.forEach((item, i) => {
    const cx = x0 + 12 + i * slot + slot / 2;
    const count = player.inventory[item.key] ?? 0;
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText(item.icon, cx - 14, y + 26);
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = count > 0 ? PALETTE.hudText : PALETTE.hudMuted;
    ctx.fillText(String(count), cx + 14, y + 26);
    ctx.font = '11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(item.name, cx, y + 44);
  });
  ctx.restore();
}

function drawCraftMenu(ctx, player) {
  const lines = craftMenuLines(player.inventory);
  const width = 430;
  const height = 44 + lines.length * 52;
  // The menu sits left of the camera-centred player, so the survivor stays
  // visible beside it while crafting instead of hiding behind the panel.
  const x = (VIEW.width - width) / 2 - 240;
  const y = 110;
  ctx.save();
  ctx.fillStyle = 'rgba(24, 20, 14, 0.92)';
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('Craft — press 1–5 (C to close)', x + 18, y + 28);
  lines.forEach((line, i) => {
    const ly = y + 52 + i * 52;
    ctx.fillStyle = line.affordable ? PALETTE.hudText : PALETTE.hudMuted;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText(`[${line.key}] ${line.name}`, x + 18, ly);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = line.affordable ? '#b8d97a' : '#8b7a5a';
    ctx.fillText(line.cost, x + 18, ly + 20);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText(line.blurb, x + 210, ly + 20);
  });
  ctx.restore();
}

export function drawHud(ctx, state, player, screen, menuOpen, best) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Top-left: the three survival bars.
  drawBar(ctx, 16, 16, 180, 18, player.health / 100, PALETTE.barHealth, '♥', `Health ${Math.ceil(player.health)}`);
  drawBar(ctx, 16, 46, 180, 18, player.hunger / 100, PALETTE.barHunger, '🍖', `Hunger ${Math.ceil(player.hunger)}`);
  drawBar(ctx, 16, 76, 180, 18, player.warmth / 100, PALETTE.barWarmth, '🔥', `Warmth ${Math.ceil(player.warmth)}`);

  // Top-right: day clock, weather, and the wolf warning.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(VIEW.width - 236, 12, 220, 88, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.fillText(timeLabel(state.timeOfDay, state.day), VIEW.width - 28, 34);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '14px "Trebuchet MS", sans-serif';
  const weatherName = state.weather === 'rain' ? 'Rain' : state.weather === 'embers' ? 'Embers drifting' : 'Clear skies';
  ctx.fillText(`${weatherName} · Score ${state.day * 100 + state.kills * 25}`, VIEW.width - 28, 58);
  // Day-progress track: a sun that slides to a moon, so the player can see dusk
  // coming and know how long the light lasts.
  const trackX = VIEW.width - 208;
  const trackY = 70;
  const trackW = 164;
  ctx.fillStyle = PALETTE.barBack;
  ctx.beginPath();
  ctx.roundRect(trackX, trackY, trackW, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.roundRect(trackX, trackY, trackW * (state.timeOfDay % 1), 6, 3);
  ctx.fill();
  const markerX = trackX + trackW * (state.timeOfDay % 1);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.timeOfDay % 1 < 0.55 ? '☀' : '☾', markerX, trackY + 4);
  ctx.textAlign = 'right';
  const wolves = wolvesHunting(state);
  if (wolves > 0) {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`⚠ ${wolves} ${wolves === 1 ? 'wolf' : 'wolves'} hunting`, VIEW.width - 28, 122);
  }

  // Bottom centre: inventory strip.
  drawInventory(ctx, player);

  // Bottom-left: controls reminder.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(24, 20, 14, 0.7)';
  ctx.beginPath();
  ctx.roundRect(16, VIEW.height - 64, 330, 52, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText('WASD move · Click gather / fight', 28, VIEW.height - 44);
  ctx.fillText('1–5 craft · E eat · C menu · P pause', 28, VIEW.height - 24);

  // Toast messages under the top bars.
  ctx.textAlign = 'left';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  state.messages.forEach((message, i) => {
    ctx.globalAlpha = Math.min(1, message.life);
    ctx.fillStyle = '#f2e6c9';
    ctx.fillText(message.text, 16, 128 + i * 22);
  });
  ctx.globalAlpha = 1;

  if (menuOpen) drawCraftMenu(ctx, player);
  ctx.restore();
}
