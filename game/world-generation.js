// Thornwild Hollow — world generation.
// Builds the wilderness: a seeded scatter of pine trees, boulders and
// berry brambles across a meadow, plus a soft clearing at the spawn point
// so the player always starts somewhere readable.
window.THORN = window.THORN || {};

THORN.makeRng = function makeRng(seed) {
  let state = (seed >>> 0) || 123456789;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
};

THORN.WORLD = { width: 2400, height: 1800 };

THORN.generateWorld = function generateWorld(seed) {
  const rng = THORN.makeRng(seed);
  const nodes = [];
  const spawn = { x: THORN.WORLD.width / 2, y: THORN.WORLD.height / 2 };
  const clearOfSpawn = (x, y, r) => Math.hypot(x - spawn.x, y - spawn.y) > r;

  function scatter(kind, count, radius, hp, yieldKind, yieldAmt) {
    for (let i = 0; i < count; i++) {
      const x = 40 + rng() * (THORN.WORLD.width - 80);
      const y = 40 + rng() * (THORN.WORLD.height - 80);
      if (!clearOfSpawn(x, y, 130)) continue;
      nodes.push({
        id: nodes.length + 1, kind, x, y, radius,
        hp, maxHp: hp, yieldKind, yieldAmt,
        sway: rng() * Math.PI * 2, berries: kind === 'bramble' ? 3 : 0,
        shade: 0.85 + rng() * 0.3, dead: false,
      });
    }
  }

  scatter('pine', 95, 17, 3, 'wood', 3);
  scatter('oak', 40, 20, 4, 'wood', 4);
  scatter('boulder', 55, 16, 4, 'stone', 3);
  scatter('bramble', 48, 15, 1, 'berries', 2);
  scatter('mushroomRing', 16, 12, 1, 'mushroom', 1);

  // Decorative grass tufts and flowers, purely visual.
  const tufts = [];
  for (let i = 0; i < 420; i++) {
    tufts.push({
      x: rng() * THORN.WORLD.width, y: rng() * THORN.WORLD.height,
      h: 6 + rng() * 9, tone: rng(), flower: rng() > 0.86,
    });
  }
  return { nodes, tufts, spawn };
};

THORN.nodeAt = function nodeAt(world, x, y, reach) {
  let best = null; let bestDist = reach;
  for (const n of world.nodes) {
    if (n.dead) continue;
    const d = Math.hypot(n.x - x, n.y - y) - n.radius;
    if (d < bestDist) { bestDist = d; best = n; }
  }
  return best;
};
