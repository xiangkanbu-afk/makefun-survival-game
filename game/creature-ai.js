// Thornwild Hollow — creature AI.
// Thornwolves prowl out of the dark after nightfall. They stalk the
// player, bite when close, batter walls that block them, and will not
// cross the warm ring of a campfire — firelight is the player's shield.
window.THORN = window.THORN || {};

THORN.FIRE_SAFE_RADIUS = 118;

THORN.createCreature = function createCreature(x, y, rng) {
  return {
    x, y, radius: 14, speed: 62 + rng() * 26, hp: 5,
    state: 'stalk', biteT: 0, wobble: rng() * Math.PI * 2,
    hurtT: 0, dead: false,
  };
};

THORN.spawnNightCreatures = function spawnNightCreatures(game) {
  const phase = THORN.phaseOf(game.clock);
  if (!phase.isNight) return;
  const target = 2 + game.clock.day * 2;
  const alive = game.creatures.filter((c) => !c.dead).length;
  game.spawnT -= game.dt;
  if (alive >= target || game.spawnT > 0) return;
  game.spawnT = 3.5;
  const a = game.rng() * Math.PI * 2;
  const dist = 430 + game.rng() * 160;
  const x = Math.max(24, Math.min(THORN.WORLD.width - 24, game.player.x + Math.cos(a) * dist));
  const y = Math.max(24, Math.min(THORN.WORLD.height - 24, game.player.y + Math.sin(a) * dist));
  game.creatures.push(THORN.createCreature(x, y, game.rng));
};

function insideFirelight(game, x, y) {
  return game.structures.some((s) => s.kind === 'campfire' &&
    Math.hypot(s.x - x, s.y - y) < THORN.FIRE_SAFE_RADIUS);
}

THORN.updateCreatures = function updateCreatures(game, dt) {
  const p = game.player;
  for (const c of game.creatures) {
    if (c.dead) continue;
    if (c.hurtT > 0) c.hurtT -= dt;
    if (c.biteT > 0) c.biteT -= dt;
    c.wobble += dt * 3;
    const dx = p.x - c.x; const dy = p.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    const guarded = insideFirelight(game, p.x, p.y) || insideFirelight(game, c.x, c.y);

    // A wall between wolf and player gets battered down first.
    let wall = null;
    for (const s of game.structures) {
      if (s.kind !== 'wall') continue;
      if (Math.hypot(s.x - c.x, s.y - c.y) < 30) { wall = s; break; }
    }

    if (guarded && dist < 190) {
      c.state = 'circle'; // pace at the edge of the light, snarling
      const orbit = Math.atan2(c.y - p.y, c.x - p.x) + dt * 0.55;
      const ring = Math.max(dist, THORN.FIRE_SAFE_RADIUS + 26);
      c.x = p.x + Math.cos(orbit) * ring;
      c.y = p.y + Math.sin(orbit) * ring;
    } else if (wall && dist > 30) {
      c.state = 'batter';
      if (c.biteT <= 0) { c.biteT = 0.8; wall.hp -= 3; game.shake = Math.max(game.shake, 1.5); if (wall.hp <= 0) wall.ruined = true; }
    } else if (dist > 26) {
      c.state = 'stalk';
      const step = c.speed * dt;
      const nx = c.x + (dx / dist) * step; const ny = c.y + (dy / dist) * step;
      if (!insideFirelight(game, nx, ny)) { c.x = nx; c.y = ny; }
      else c.state = 'circle';
    } else {
      c.state = 'bite';
      if (c.biteT <= 0 && !p.dead) {
        c.biteT = 0.9;
        p.hp -= 9; p.hurtT = 0.35;
        game.message = 'A thornwolf bites you! Fight back (E / click) or reach firelight.';
        game.shake = Math.max(game.shake, 4);
      }
    }
  }
  game.creatures = game.creatures.filter((c) => !c.dead);
  game.structures = game.structures.filter((s) => !s.ruined);
};

// Player strike against creatures in reach (shares the gather key).
THORN.strikeCreatures = function strikeCreatures(game) {
  let hit = false;
  for (const c of game.creatures) {
    if (Math.hypot(c.x - game.player.x, c.y - game.player.y) < 58) {
      c.hp -= game.player.hasAxe ? 2 : 1; c.hurtT = 0.25; hit = true;
      const kb = Math.atan2(c.y - game.player.y, c.x - game.player.x);
      c.x += Math.cos(kb) * 16; c.y += Math.sin(kb) * 16;
      if (c.hp <= 0) { c.dead = true; game.kills += 1; game.inv.berries += 1; game.message = 'Thornwolf down! It dropped a berry it had stolen.'; }
    }
  }
  return hit;
};
