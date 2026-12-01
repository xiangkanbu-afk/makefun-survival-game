// Thornwild Hollow — game bootstrap and main loop.
// Owns the game state: world, player, inventory, structures, creatures,
// hunger/health drain, camera, messages and the day counter. Shot modes
// (?shot=day|camp|night) stage deterministic scenes for screenshots.
window.THORN = window.THORN || {};

const VIEW_W = 960; const VIEW_H = 600;

function newGame(seed, startFrac) {
  const world = THORN.generateWorld(seed);
  const game = {
    world,
    player: THORN.createPlayer(world.spawn.x, world.spawn.y),
    clock: THORN.createClock(startFrac),
    inv: { wood: 0, stone: 0, berries: 0, mushroom: 0, cookedFood: 0 },
    structures: [], creatures: [],
    camera: { x: 0, y: 0 },
    input: null, rng: THORN.makeRng(seed * 7 + 3),
    kills: 0, message: '', messageT: 0, shake: 0, shakeX: 0, shakeY: 0,
    spawnT: 2, dt: 0, gatherCd: 0, over: false,
  };
  return game;
}

function survivalTick(game, dt) {
  const p = game.player;
  const nearFire = !!THORN.nearestFire(game, 130);
  p.hunger -= dt * (100 / 95); // empty in ~95 s without food
  if (p.hunger <= 0) { p.hunger = 0; p.hp -= dt * 4; }
  if (THORN.phaseOf(game.clock).isNight && !nearFire) p.hp -= dt * 0.55; // cold dark
  if (nearFire && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + dt * 1.1);   // firelight mends
  if (p.hp <= 0 && !p.dead) { p.hp = 0; p.dead = true; game.over = true; }
}

function stepGame(game, dt, time) {
  game.dt = dt;
  THORN.advanceClock(game.clock, dt);
  THORN.updatePlayer(game, dt);
  survivalTick(game, dt);
  THORN.spawnNightCreatures(game);
  THORN.updateCreatures(game, dt);
  if (game.gatherCd > 0) game.gatherCd -= dt;
  const wantGather = game.input.keys.has('e') || game.input.clicked;
  if (wantGather && game.gatherCd <= 0 && !game.player.dead) {
    game.gatherCd = 0.3;
    const fought = THORN.strikeCreatures(game);
    const msg = THORN.gatherStrike(game);
    if (msg) game.message = msg;
    if (msg || fought) game.messageT = 3.2;
  }
  game.input.clicked = false;
  game.camera.x = Math.max(0, Math.min(THORN.WORLD.width - VIEW_W, game.player.x - VIEW_W / 2));
  game.camera.y = Math.max(0, Math.min(THORN.WORLD.height - VIEW_H, game.player.y - VIEW_H / 2));
  if (game.messageT > 0) game.messageT -= dt;
  if (game.shake > 0) {
    game.shake = Math.max(0, game.shake - dt * 9);
    game.shakeX = (Math.random() - 0.5) * game.shake * 2;
    game.shakeY = (Math.random() - 0.5) * game.shake * 2;
  } else { game.shakeX = 0; game.shakeY = 0; }
  void time;
}

function handleCraftKeys(game) {
  for (const r of THORN.RECIPES) {
    if (game.input.keys.has(r.key)) {
      game.input.keys.delete(r.key);
      const nearFire = !!THORN.nearestFire(game, 130);
      game.message = THORN.craft(game, r.id, nearFire);
      game.messageT = 3.4;
    }
  }
  if (game.input.keys.has('q')) { game.input.keys.delete('q'); game.message = THORN.eatRaw(game); game.messageT = 3; }
  if (game.input.keys.has('f')) { game.input.keys.delete('f'); game.message = THORN.eatCooked(game); game.messageT = 3; }
}

// --- Shot staging: deterministic scenes for the screenshots. ---
function stageShot(game, shot) {
  const p = game.player;
  if (shot === 'day') {
    game.clock.t = 0.2 * THORN.DAY_LENGTH;
    game.inv.wood = 3; game.inv.berries = 2; game.inv.stone = 1;
    // Stand the player beside a pine and a bramble, mid-gather.
    const pine = game.world.nodes.find((n) => n.kind === 'pine');
    const bramble = game.world.nodes.find((n) => n.kind === 'bramble');
    if (pine) { p.x = pine.x + 34; p.y = pine.y + 20; p.facing = Math.atan2(pine.y - p.y, pine.x - p.x); p.swingT = 0.2; p.hasAxe = false; }
    if (bramble) { bramble.x = p.x - 84; bramble.y = p.y + 44; } // next target, in frame
    const rock = game.world.nodes.find((n) => n.kind === 'boulder');
    if (rock) { rock.x = p.x + 120; rock.y = p.y - 52; }
    game.message = 'Chopping… gather wood, stone and berries before dark.'; game.messageT = 99;
  } else if (shot === 'camp') {
    game.clock.t = 0.52 * THORN.DAY_LENGTH; // dusk, fire matters soon
    game.inv.wood = 4; game.inv.stone = 3; game.inv.berries = 3; game.inv.mushroom = 1; game.inv.cookedFood = 1;
    p.hasAxe = true; p.hunger = 68; p.hp = 92;
    game.structures.push({ kind: 'campfire', x: p.x + 52, y: p.y + 16, hp: 30, flicker: 2 });
    game.structures.push({ kind: 'wall', x: p.x - 58, y: p.y - 30, hp: 24, angle: 0.4 });
    game.structures.push({ kind: 'wall', x: p.x - 30, y: p.y - 66, hp: 24, angle: 1.1 });
    game.structures.push({ kind: 'wall', x: p.x + 66, y: p.y - 44, hp: 24, angle: -0.5 });
    p.facing = Math.atan2(16, 52);
    game.message = 'Camp built: fire lit, walls up, dinner cooking.'; game.messageT = 99;
  } else if (shot === 'night') {
    game.clock.t = 0.72 * THORN.DAY_LENGTH;
    game.inv.wood = 2; game.inv.stone = 1; game.inv.berries = 1; game.inv.cookedFood = 1;
    p.hasAxe = true; p.hunger = 54; p.hp = 77; game.kills = 1;
    game.structures.push({ kind: 'campfire', x: p.x - 40, y: p.y + 30, hp: 30, flicker: 5 });
    game.structures.push({ kind: 'wall', x: p.x + 88, y: p.y + 6, hp: 18, angle: 1.57 });
    const w1 = THORN.createCreature(p.x + 190, p.y - 60, game.rng); w1.state = 'circle';
    const w2 = THORN.createCreature(p.x - 210, p.y - 110, game.rng); w2.state = 'stalk';
    game.creatures.push(w1, w2);
    p.facing = Math.atan2(-60, 190);
    game.message = 'Thornwolves circle the firelight — they will not cross it.'; game.messageT = 99;
  }
  game.camera.x = Math.max(0, Math.min(THORN.WORLD.width - VIEW_W, p.x - VIEW_W / 2));
  game.camera.y = Math.max(0, Math.min(THORN.WORLD.height - VIEW_H, p.y - VIEW_H / 2));
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 20261201);
  const shot = params.get('shot');
  let game = newGame(seed, shot === 'night' ? 0.72 : shot === 'camp' ? 0.52 : 0.14);
  game.input = THORN.createInput(canvas);
  if (shot) stageShot(game, shot);
  window.__thorn = game; // play-test hook

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = now / 1000;
    if (!shot) { // staged scenes hold still for the camera
      if (!game.over) { handleCraftKeys(game); stepGame(game, dt, time); }
      else if (game.input.keys.has('r')) { game = newGame(seed, 0.14); game.input = THORN.createInput(canvas); window.__thorn = game; }
    }
    THORN.renderWorld(ctx, game, VIEW_W, VIEW_H, time);
    THORN.renderHud(ctx, game, VIEW_W, VIEW_H);
    if (game.over) THORN.renderGameOver(ctx, game, VIEW_W, VIEW_H);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
