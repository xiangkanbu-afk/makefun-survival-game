// Thornwild Hollow — HUD rendering: health and hunger bars, the day
// clock, the inventory strip, the crafting menu and message lines.
// Drawn in the same flat colours as the world so it reads as one game.
window.THORN = window.THORN || {};

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(12,16,10,0.72)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a3f35'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 1);
}

function itemSlot(ctx, x, y, label, count, color) {
  ctx.fillStyle = 'rgba(12,16,10,0.72)'; ctx.fillRect(x, y, 74, 46);
  ctx.strokeStyle = '#c9b98a'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, 73, 45);
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + 16, y + 17, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(String(count), x + 66, y + 18);
  ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + 37, y + 37);
}

THORN.renderHud = function renderHud(ctx, game, viewW, viewH) {
  const p = game.player;
  ctx.save();
  bar(ctx, 16, 14, 210, 18, p.hp / p.maxHp, p.hp > 30 ? '#d84f3d' : '#ff2d1e', `Health ${Math.ceil(p.hp)}`);
  bar(ctx, 16, 40, 210, 18, p.hunger / p.maxHunger, '#e8a33d', `Hunger ${Math.ceil(p.hunger)}`);

  // Clock pill, top centre.
  const clockLabel = THORN.clockText(game.clock);
  ctx.font = 'bold 14px system-ui, sans-serif';
  const tw = ctx.measureText(clockLabel).width + 26;
  ctx.fillStyle = 'rgba(12,16,10,0.72)'; ctx.fillRect(viewW / 2 - tw / 2, 12, tw, 28);
  ctx.fillStyle = THORN.phaseOf(game.clock).isNight ? '#aebfff' : '#ffe9a8';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(clockLabel, viewW / 2, 27);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`Wolves felled: ${game.kills}`, viewW - 16, 27);

  // Inventory strip, bottom left.
  const items = [
    ['Wood', game.inv.wood, '#a87c4c'], ['Stone', game.inv.stone, '#9aa0a6'],
    ['Berries', game.inv.berries, '#c93b6e'], ['Mushroom', game.inv.mushroom, '#b5502e'],
    ['Cooked', game.inv.cookedFood || 0, '#e07b2a'],
  ];
  items.forEach(([label, count, color], i) => itemSlot(ctx, 16 + i * 80, viewH - 60, label, count, color));
  if (p.hasAxe) {
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Stone axe equipped', 16, viewH - 70);
  }

  // Crafting panel, right side.
  const nearFire = !!THORN.nearestFire(game, 130);
  ctx.fillStyle = 'rgba(12,16,10,0.78)'; ctx.fillRect(viewW - 272, 92, 256, 176);
  ctx.strokeStyle = '#c9b98a'; ctx.strokeRect(viewW - 271.5, 92.5, 255, 175);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(nearFire ? 'Crafting (by the fire)' : 'Crafting', viewW - 258, 112);
  ctx.font = '11px system-ui, sans-serif';
  THORN.RECIPES.forEach((r, i) => {
    const afford = THORN.canAfford(game.inv, r.cost) && !(r.id === 'stoneAxe' && p.hasAxe);
    ctx.fillStyle = afford ? '#ffffff' : '#9a9a8e';
    ctx.fillText(`[${r.key}] ${r.name} — ${THORN.costText(r.cost)}`, viewW - 258, 136 + i * 24);
    ctx.fillStyle = '#b9bfae'; ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(r.blurb, viewW - 246, 148 + i * 24);
    ctx.font = '11px system-ui, sans-serif';
  });

  // Controls hint, bottom right — clear of the inventory strip.
  ctx.fillStyle = 'rgba(12,16,10,0.6)'; ctx.fillRect(432, viewH - 58, 512, 24);
  ctx.fillStyle = '#e8e4d2'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WASD move · Mouse aim · E gather / fight · Q raw · F cooked · 1–5 craft', 688, viewH - 45);
  if (game.message && game.messageT > 0) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    const mw = ctx.measureText(game.message).width + 30;
    ctx.fillStyle = 'rgba(12,16,10,0.82)'; ctx.fillRect(viewW / 2 - mw / 2, 52, mw, 30);
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(game.message, viewW / 2, 68);
  }
  ctx.restore();
};

THORN.renderGameOver = function renderGameOver(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(8,8,18,0.78)'; ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('The hollow claims another', viewW / 2, viewH / 2 - 50);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You survived ${game.clock.day} day${game.clock.day === 1 ? '' : 's'} and felled ${game.kills} thornwolves.`, viewW / 2, viewH / 2);
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press R to try again', viewW / 2, viewH / 2 + 44);
};
