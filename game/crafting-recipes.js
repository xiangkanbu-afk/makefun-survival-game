// Thornwild Hollow — crafting recipes and building placement.
// Recipes turn gathered wood and stone into tools, food and shelter.
// Crafting is instant but costs resources; building places a structure
// in the world at the player's feet.
window.THORN = window.THORN || {};

THORN.RECIPES = [
  { key: '1', id: 'stoneAxe', name: 'Stone Axe', cost: { wood: 2, stone: 2 },
    blurb: 'Chop and mine twice as fast', needs: null },
  { key: '2', id: 'campfireKit', name: 'Campfire', cost: { wood: 3, stone: 2 },
    blurb: 'Place a fire: light, warmth, cooking', needs: null },
  { key: '3', id: 'wallKit', name: 'Wooden Wall', cost: { wood: 2 },
    blurb: 'Place a wall segment that blocks creatures', needs: null },
  { key: '4', id: 'berrySkewer', name: 'Berry Skewer', cost: { berries: 2 },
    blurb: 'A quick snack, better cooked at a fire', needs: null },
  { key: '5', id: 'mushroomSoup', name: 'Shroom Soup', cost: { mushroom: 2, berries: 1 },
    blurb: 'Hearty food, restores health too', needs: 'campfire' },
];

THORN.canAfford = function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
};

THORN.payCost = function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
};

const SHORT_NAMES = { wood: 'wood', stone: 'stone', berries: 'berries', mushroom: 'shrooms' };
THORN.costText = function costText(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${SHORT_NAMES[k] || k}`).join(' + ');
};

// Attempt to craft recipe `id`. Returns a short result message.
// `nearFire` is true when the player stands beside a lit campfire.
THORN.craft = function craft(game, id, nearFire) {
  const recipe = THORN.RECIPES.find((r) => r.id === id);
  if (!recipe) return 'Nothing to craft.';
  if (recipe.needs === 'campfire' && !nearFire) return `${recipe.name} needs a campfire nearby.`;
  if (id === 'stoneAxe' && game.player.hasAxe) return 'You already carry a stone axe.';
  if (!THORN.canAfford(game.inv, recipe.cost)) return `Not enough for ${recipe.name} (${THORN.costText(recipe.cost)}).`;
  THORN.payCost(game.inv, recipe.cost);

  if (id === 'stoneAxe') { game.player.hasAxe = true; return 'Crafted a stone axe. Gathering is faster now.'; }
  if (id === 'campfireKit') {
    game.structures.push({ kind: 'campfire', x: game.player.x + 34, y: game.player.y + 10, hp: 30, flicker: Math.random() * 9 });
    return 'You built a campfire. Its light keeps the dark at bay.';
  }
  if (id === 'wallKit') {
    const a = game.player.facing;
    game.structures.push({ kind: 'wall', x: game.player.x + Math.cos(a) * 40, y: game.player.y + Math.sin(a) * 40, hp: 24, angle: a });
    return 'You raised a wooden wall.';
  }
  if (id === 'berrySkewer') { game.inv.cookedFood = (game.inv.cookedFood || 0) + 1; return 'Made a berry skewer (cooked food).'; }
  if (id === 'mushroomSoup') { game.inv.cookedFood = (game.inv.cookedFood || 0) + 2; return 'Cooked mushroom soup at the fire (+2 cooked food).'; }
  return 'Crafted.';
};

THORN.nearestFire = function nearestFire(game, range) {
  let best = null; let bd = range;
  for (const s of game.structures) {
    if (s.kind !== 'campfire') continue;
    const d = Math.hypot(s.x - game.player.x, s.y - game.player.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
};
