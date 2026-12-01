// Thornwild Hollow — world rendering on a 2D canvas.
// Draws the meadow, resource nodes, structures, creatures and the
// player, then lays night darkness over everything except the warm
// pools of firelight (and a faint ring around the player).
window.THORN = window.THORN || {};

function drawPine(ctx, n, time) {
  const sway = Math.sin(time * 1.3 + n.sway) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(n.x, n.y + 8, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(n.x - 3, n.y - 2, 6, 12);
  const green = n.kind === 'oak' ? '#3f7d3a' : '#2e6b34';
  ctx.fillStyle = green;
  for (let i = 0; i < 3; i++) {
    const w = 22 - i * 5; const y = n.y - 8 - i * 11;
    ctx.beginPath();
    ctx.moveTo(n.x - w + sway * i * 0.4, y + 10);
    ctx.lineTo(n.x + sway * (i + 1) * 0.4, y - 8);
    ctx.lineTo(n.x + w + sway * i * 0.4, y + 10);
    ctx.closePath(); ctx.fill();
  }
  if (n.kind === 'oak') {
    ctx.fillStyle = '#d9574f';
    ctx.beginPath(); ctx.arc(n.x - 8, n.y - 16, 3, 0, Math.PI * 2); ctx.arc(n.x + 9, n.y - 24, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBoulder(ctx, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(n.x, n.y + 8, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.moveTo(n.x - 16, n.y + 8); ctx.lineTo(n.x - 10, n.y - 10); ctx.lineTo(n.x + 4, n.y - 15);
  ctx.lineTo(n.x + 15, n.y - 4); ctx.lineTo(n.x + 16, n.y + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8adb4';
  ctx.beginPath(); ctx.moveTo(n.x - 10, n.y - 10); ctx.lineTo(n.x + 4, n.y - 15); ctx.lineTo(n.x + 6, n.y - 2); ctx.lineTo(n.x - 4, n.y + 1); ctx.closePath(); ctx.fill();
  if (n.hp < n.maxHp) { ctx.fillStyle = '#565b61'; ctx.fillRect(n.x - 2, n.y - 6, 2, 9); ctx.fillRect(n.x + 4, n.y - 2, 2, 7); }
}

function drawBramble(ctx, n, time) {
  ctx.strokeStyle = '#4c5d23'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + n.sway;
    ctx.beginPath(); ctx.moveTo(n.x, n.y + 4);
    ctx.quadraticCurveTo(n.x + Math.cos(a) * 10, n.y - 6, n.x + Math.cos(a) * 14, n.y + 2 + Math.sin(time + i) * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#c93b6e';
  const spots = [[-8, -4], [6, -8], [10, 2], [-3, -11], [1, 0]];
  for (let i = 0; i < Math.min(n.berries + 2, spots.length); i++) {
    ctx.beginPath(); ctx.arc(n.x + spots[i][0], n.y + spots[i][1], 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMushrooms(ctx, n) {
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(n.x - 6, n.y - 4, 3, 6); ctx.fillRect(n.x + 4, n.y - 2, 3, 5);
  ctx.fillStyle = '#b5502e';
  ctx.beginPath(); ctx.arc(n.x - 4, n.y - 4, 6, Math.PI, 0); ctx.arc(n.x + 6, n.y - 2, 5, Math.PI, 0); ctx.fill();
}

function drawCampfire(ctx, s, time) {
  ctx.fillStyle = '#7a7f85';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 15, s.y + Math.sin(a) * 7, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#5d4028'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(s.x - 11, s.y + 5); ctx.lineTo(s.x + 11, s.y - 3); ctx.moveTo(s.x - 11, s.y - 3); ctx.lineTo(s.x + 11, s.y + 5); ctx.stroke();
  const f = 1 + Math.sin(time * 11 + s.flicker) * 0.16 + Math.sin(time * 23 + s.flicker * 2) * 0.08;
  const grad = ctx.createRadialGradient(s.x, s.y - 8, 2, s.x, s.y - 8, 20 * f);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.45, '#ffb347'); grad.addColorStop(1, 'rgba(230,90,20,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(s.x - 11 * f, s.y + 2);
  ctx.quadraticCurveTo(s.x, s.y - 30 * f, s.x + 11 * f, s.y + 2);
  ctx.quadraticCurveTo(s.x, s.y + 7, s.x - 11 * f, s.y + 2); ctx.fill();
}

function drawWall(ctx, s) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle + Math.PI / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-19, 6, 38, 5);
  ctx.fillStyle = '#8a613c';
  ctx.fillRect(-18, -13, 8, 24); ctx.fillRect(-4, -15, 8, 26); ctx.fillRect(10, -13, 8, 24);
  ctx.fillStyle = '#a87c4c'; ctx.fillRect(-18, -13, 8, 5); ctx.fillRect(-4, -15, 8, 5); ctx.fillRect(10, -13, 8, 5);
  ctx.fillStyle = '#6f4c2c'; ctx.fillRect(-19, -3, 38, 4);
  ctx.restore();
  if (s.hp < 12) { ctx.strokeStyle = '#3d2a16'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x - 8, s.y - 10); ctx.lineTo(s.x + 2, s.y + 2); ctx.lineTo(s.x - 3, s.y + 11); ctx.stroke(); }
}

function drawCreature(ctx, c, time) {
  const p = null; void p;
  ctx.save(); ctx.translate(c.x, c.y + Math.sin(c.wobble) * 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.hurtT > 0 ? '#8e4a5e' : '#4a3b52';
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2); ctx.fill(); // body
  ctx.beginPath(); ctx.arc(14, -5, 8, 0, Math.PI * 2); ctx.fill();          // head
  ctx.beginPath();                                                                // ears
  ctx.moveTo(9, -11); ctx.lineTo(12, -18); ctx.lineTo(15, -11);
  ctx.moveTo(15, -11); ctx.lineTo(19, -17); ctx.lineTo(21, -10); ctx.fill();
  ctx.strokeStyle = '#4a3b52'; ctx.lineWidth = 4;                                  // tail + legs
  ctx.beginPath(); ctx.moveTo(-16, -2); ctx.quadraticCurveTo(-24, -8, -22, -14 + Math.sin(time * 6 + c.wobble) * 3); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-9, 8); ctx.lineTo(-9, 13); ctx.moveTo(9, 8); ctx.lineTo(9, 13); ctx.stroke();
  ctx.fillStyle = '#ffd94d';                                                       // glowing eyes
  ctx.beginPath(); ctx.arc(17, -6, 1.8, 0, Math.PI * 2); ctx.arc(12, -6, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e8e8';                                                       // fangs
  ctx.beginPath(); ctx.moveTo(18, -1); ctx.lineTo(19.5, 3); ctx.lineTo(21, -1); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, pl, time) {
  ctx.save(); ctx.translate(pl.x, pl.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 12, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bob = pl.moving ? Math.sin(pl.walkPhase) * 2 : Math.sin(time * 2) * 0.7;
  ctx.translate(0, bob * 0.4);
  ctx.fillStyle = pl.hurtT > 0 ? '#c0574a' : '#2f6f8f';                            // coat
  ctx.beginPath(); ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b98a';                                                       // head
  ctx.beginPath(); ctx.arc(0, -12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d4028';                                                       // hair + pack
  ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#7a5230'; ctx.fillRect(-13, -2, 6, 11);
  const fx = Math.cos(pl.facing); const fy = Math.sin(pl.facing);
  ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 4;                                  // arm toward facing
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(4 + fx * 10, fy * 10); ctx.stroke();
  if (pl.hasAxe || pl.swingT > 0) {                                                // axe
    const swing = pl.swingT > 0 ? Math.sin((0.28 - pl.swingT) / 0.28 * Math.PI) * 0.9 : 0.25;
    ctx.save(); ctx.translate(4 + fx * 11, fy * 11); ctx.rotate(pl.facing + swing);
    ctx.strokeStyle = '#6f4c2c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, 0); ctx.stroke();
    ctx.fillStyle = '#9aa0a6'; ctx.fillRect(8, -5, 6, 8);
    ctx.restore();
  }
  ctx.restore();
}

THORN.renderWorld = function renderWorld(ctx, game, viewW, viewH, time) {
  const cam = game.camera;
  const phase = THORN.phaseOf(game.clock);
  // Meadow base with a soft checker of grass tones.
  ctx.fillStyle = '#5d8a48';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.fillStyle = '#649550';
  const tile = 64;
  for (let gx = Math.floor(cam.x / tile); gx <= Math.floor((cam.x + viewW) / tile); gx++) {
    for (let gy = Math.floor(cam.y / tile); gy <= Math.floor((cam.y + viewH) / tile); gy++) {
      if ((gx + gy) % 2 === 0) ctx.fillRect(gx * tile - cam.x, gy * tile - cam.y, tile, tile);
    }
  }
  ctx.save();
  ctx.translate(-cam.x + game.shakeX, -cam.y + game.shakeY);
  ctx.strokeStyle = '#3d5c2e'; ctx.lineWidth = 10;                                  // world edge thicket
  ctx.strokeRect(5, 5, THORN.WORLD.width - 10, THORN.WORLD.height - 10);
  for (const t of game.world.tufts) {
    ctx.strokeStyle = t.tone > 0.5 ? '#4e7a3c' : '#6fa055'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x - 3, t.y - t.h); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + 3, t.y - t.h * 0.8); ctx.stroke();
    if (t.flower) { ctx.fillStyle = '#e8d44d'; ctx.beginPath(); ctx.arc(t.x, t.y - t.h, 2.4, 0, Math.PI * 2); ctx.fill(); }
  }
  const drawables = [];
  for (const n of game.world.nodes) if (!n.dead) drawables.push({ y: n.y + 10, draw: () => {
    if (n.kind === 'pine' || n.kind === 'oak') drawPine(ctx, n, time);
    else if (n.kind === 'boulder') drawBoulder(ctx, n);
    else if (n.kind === 'bramble') drawBramble(ctx, n, time);
    else drawMushrooms(ctx, n);
  } });
  for (const s of game.structures) drawables.push({ y: s.y + 12, draw: () => (s.kind === 'campfire' ? drawCampfire(ctx, s, time) : drawWall(ctx, s)) });
  for (const c of game.creatures) if (!c.dead) drawables.push({ y: c.y + 12, draw: () => drawCreature(ctx, c, time) });
  drawables.push({ y: game.player.y + 13, draw: () => drawPlayer(ctx, game.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  ctx.restore();

  // Night: darken, then cut firelight pools back out with 'destination-out'
  // on a separate overlay so the world shows through warmly.
  if (phase.darkness > 0.02) {
    const overlay = THORN.renderWorld._overlay || (THORN.renderWorld._overlay = document.createElement('canvas'));
    overlay.width = viewW; overlay.height = viewH;
    const octx = overlay.getContext('2d');
    octx.clearRect(0, 0, viewW, viewH);
    octx.fillStyle = `rgba(10, 14, 44, ${0.78 * phase.darkness})`;
    octx.fillRect(0, 0, viewW, viewH);
    octx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r, strength) => {
      const g = octx.createRadialGradient(x, y, r * 0.15, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = g; octx.beginPath(); octx.arc(x, y, r, 0, Math.PI * 2); octx.fill();
    };
    for (const s of game.structures) if (s.kind === 'campfire') {
      cut(s.x - cam.x, s.y - cam.y, THORN.FIRE_SAFE_RADIUS + 34 + Math.sin(time * 9 + s.flicker) * 7, 0.96);
    }
    cut(game.player.x - cam.x, game.player.y - cam.y, 74, 0.55);
    octx.globalCompositeOperation = 'source-over';
    ctx.drawImage(overlay, 0, 0);
    // Warm tint inside firelight.
    ctx.save(); ctx.globalCompositeOperation = 'overlay';
    for (const s of game.structures) if (s.kind === 'campfire') {
      const g = ctx.createRadialGradient(s.x - cam.x, s.y - cam.y, 4, s.x - cam.x, s.y - cam.y, 130);
      g.addColorStop(0, 'rgba(255,170,60,0.35)'); g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, 130, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
};
