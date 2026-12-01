// Thornwild Hollow — player controller: keyboard movement, mouse facing,
// gathering with E / click, and eating. Movement is collision-aware
// against resource nodes and placed walls.
window.THORN = window.THORN || {};

THORN.createPlayer = function createPlayer(x, y) {
  return {
    x, y, radius: 13, speed: 168,
    hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
    facing: -Math.PI / 2, moving: false, walkPhase: 0,
    hasAxe: false, swingT: 0, hurtT: 0, dead: false,
  };
};

THORN.createInput = function createInput(canvas) {
  const input = { keys: new Set(), mouseX: 0, mouseY: 0, mouseDown: false, clicked: false };
  addEventListener('keydown', (e) => {
    input.keys.add(e.key.toLowerCase());
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  });
  addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', () => { input.mouseDown = true; input.clicked = true; });
  addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
};

function blockedBy(game, nx, ny, radius) {
  for (const n of game.world.nodes) {
    if (n.dead || n.kind === 'bramble' || n.kind === 'mushroomRing') continue;
    if (Math.hypot(n.x - nx, n.y - ny) < n.radius + radius - 4) return true;
  }
  for (const s of game.structures) {
    if (s.kind === 'wall' && Math.hypot(s.x - nx, s.y - ny) < 20 + radius - 4) return true;
  }
  return false;
}

THORN.updatePlayer = function updatePlayer(game, dt) {
  const p = game.player; const input = game.input;
  if (p.dead) return;
  let dx = 0; let dy = 0;
  if (input.keys.has('w') || input.keys.has('arrowup')) dy -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) dy += 1;
  if (input.keys.has('a') || input.keys.has('arrowleft')) dx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) dx += 1;
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (p.moving) {
    dx /= len; dy /= len;
    const nx = Math.max(16, Math.min(THORN.WORLD.width - 16, p.x + dx * p.speed * dt));
    const ny = Math.max(16, Math.min(THORN.WORLD.height - 16, p.y + dy * p.speed * dt));
    if (!blockedBy(game, nx, p.y, p.radius)) p.x = nx;
    if (!blockedBy(game, p.x, ny, p.radius)) p.y = ny;
    p.walkPhase += dt * 9;
  }
  // Face the mouse (camera-centred), falling back to movement direction.
  const cam = game.camera;
  const wx = cam.x + input.mouseX; const wy = cam.y + input.mouseY;
  if (input.mouseX || input.mouseY) p.facing = Math.atan2(wy - p.y, wx - p.x);
  else if (p.moving) p.facing = Math.atan2(dy, dx);
  if (p.swingT > 0) p.swingT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
};

// One gather strike on the nearest node in reach. Returns a message or ''.
THORN.gatherStrike = function gatherStrike(game) {
  const p = game.player;
  const node = THORN.nodeAt(game.world, p.x, p.y, 46);
  p.swingT = 0.28;
  if (!node) return '';
  if (node.kind === 'bramble') {
    if (node.berries > 0) {
      node.berries -= 1;
      game.inv.berries += 1;
      if (node.berries <= 0) node.dead = true;
      return 'Picked berries. Eat them raw (Q) or skewer them.';
    }
    return '';
  }
  node.hp -= p.hasAxe ? 2 : 1;
  game.shake = Math.max(game.shake, 2);
  if (node.hp > 0) return node.kind === 'boulder' ? 'Chipping stone…' : 'Chopping…';
  node.dead = true;
  game.inv[node.yieldKind] = (game.inv[node.yieldKind] || 0) + node.yieldAmt;
  const label = { wood: 'wood', stone: 'stone', mushroom: 'mushrooms' }[node.yieldKind] || node.yieldKind;
  return `Gathered ${node.yieldAmt} ${label}.`;
};

THORN.eatRaw = function eatRaw(game) {
  if (game.inv.berries > 0) {
    game.inv.berries -= 1;
    game.player.hunger = Math.min(game.player.maxHunger, game.player.hunger + 14);
    return 'Ate raw berries (+14 hunger).';
  }
  if (game.inv.mushroom > 0) {
    game.inv.mushroom -= 1;
    game.player.hunger = Math.min(game.player.maxHunger, game.player.hunger + 10);
    game.player.hp = Math.max(1, game.player.hp - 4);
    return 'Raw mushroom: filling but it bites back (-4 health). Cook it!';
  }
  return 'Nothing raw to eat — pick berries first.';
};

THORN.eatCooked = function eatCooked(game) {
  if ((game.inv.cookedFood || 0) <= 0) return 'No cooked food. Craft a skewer or soup (keys 4 / 5).';
  game.inv.cookedFood -= 1;
  game.player.hunger = Math.min(game.player.maxHunger, game.player.hunger + 34);
  game.player.hp = Math.min(game.player.maxHp, game.player.hp + 6);
  return 'Ate cooked food (+34 hunger, +6 health).';
};
