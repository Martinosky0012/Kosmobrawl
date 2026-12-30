const CONFIG = require('../shared/config');

const BOT_NAMES = [
  'NOVA-7', 'VEX', 'KRAKEN', 'SOLARIS', 'ORION',
  'DRIFTER', 'LYRA', 'PHANTOM', 'QUASAR', 'ZED-9'
];

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function distPointToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function pickWeighted(items) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

class GameWorld {
  constructor() {
    this.players = new Map();
    this.minerals = new Map();
    this.asteroids = new Map();
    this.projectiles = new Map();
    this.events = [];

    this.nextMineralId = 1;
    this.nextAsteroidId = 1;
    this.nextProjectileId = 1;
    this.nextBotId = 1;

    this.mineralDefs = Object.values(CONFIG.MINERALS).filter((m) => m.weight > 0);
    this.asteroidSizeDefs = Object.values(CONFIG.ASTEROID_SIZES);

    this.populateInitialWorld();
  }

  populateInitialWorld() {
    for (let i = 0; i < CONFIG.WORLD.MAX_MINERALS; i++) {
      this.spawnMineral();
    }
    for (let i = 0; i < CONFIG.WORLD.MAX_ASTEROIDS; i++) {
      this.spawnAsteroid();
    }
    this.maintainBots();
  }

  findSafeSpawn(padding = 180) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;
    let best = { x: W / 2, y: H / 2 };
    let bestScore = -1;

    for (let attempt = 0; attempt < 24; attempt++) {
      const x = rand(padding, W - padding);
      const y = rand(padding, H - padding);
      let minDist = Infinity;

      for (const a of this.asteroids.values()) {
        const d = Math.hypot(a.x - x, a.y - y) - a.radius;
        if (d < minDist) minDist = d;
      }
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < minDist) minDist = d;
      }

      if (minDist > bestScore) {
        bestScore = minDist;
        best = { x, y };
        if (minDist > 260) break;
      }
    }
    return best;
  }

  spawnMineral(custom = null) {
    const typeDef = custom && custom.type
      ? CONFIG.MINERALS[custom.type]
      : pickWeighted(this.mineralDefs);
    const sizeDef = custom && custom.size
      ? CONFIG.MINERAL_SIZES.find((s) => s.id === custom.size) || CONFIG.MINERAL_SIZES[0]
      : pickWeighted(CONFIG.MINERAL_SIZES);

    const id = this.nextMineralId++;
    const pad = 100;
    const value = Math.max(5, Math.round(typeDef.baseValue * sizeDef.valueMult));

    const mineral = {
      id,
      type: typeDef.id,
      size: sizeDef.id,
      radius: sizeDef.radius,
      value,
      x: custom ? clamp(custom.x, 40, CONFIG.WORLD.WIDTH - 40) : rand(pad, CONFIG.WORLD.WIDTH - pad),
      y: custom ? clamp(custom.y, 40, CONFIG.WORLD.HEIGHT - 40) : rand(pad, CONFIG.WORLD.HEIGHT - pad),
      vx: custom && custom.vx !== undefined ? custom.vx : rand(-10, 10),
      vy: custom && custom.vy !== undefined ? custom.vy : rand(-10, 10),
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.9, 0.9),
      variant: Math.floor(Math.random() * 3)
    };

    this.minerals.set(id, mineral);
    return mineral;
  }

  spawnAsteroid() {
    const sizeDef = pickWeighted(this.asteroidSizeDefs);
    const id = this.nextAsteroidId++;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(sizeDef.speedMin, sizeDef.speedMax);

    // Spawn away from players if possible
    let x = rand(120, CONFIG.WORLD.WIDTH - 120);
    let y = rand(120, CONFIG.WORLD.HEIGHT - 120);
    for (let i = 0; i < 10; i++) {
      let tooClose = false;
      for (const p of this.players.values()) {
        if (p.alive && Math.hypot(p.x - x, p.y - y) < 340) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) break;
      x = rand(120, CONFIG.WORLD.WIDTH - 120);
      y = rand(120, CONFIG.WORLD.HEIGHT - 120);
    }

    const asteroid = {
      id,
      size: sizeDef.id,
      radius: sizeDef.radius,
      hp: sizeDef.hp,
      maxHp: sizeDef.hp,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.6, 0.6),
      variant: Math.floor(Math.random() * 3)
    };

    this.asteroids.set(id, asteroid);
    return asteroid;
  }

  getShipDef(shipId = 'scout') {
    const ships = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS) || {};
    return ships[shipId] || ships.scout || {
      id: 'scout',
      name: 'MK-I Star Scout',
      price: 0,
      baseHp: CONFIG.SHIP.BASE_MAX_HP,
      speedMult: 1.0,
      baseShield: 30,
      baseShieldRegen: 3,
      scale: 1.18
    };
  }

  getShipMaxHp(shipId, hullLevel = 0) {
    const ship = this.getShipDef(shipId);
    return ship.baseHp + (hullLevel || 0) * CONFIG.SHIP.HP_UPGRADE_STEP;
  }

  getShieldRegenPerSec(player) {
    if (!player) return 0;
    const ship = this.getShipDef(player.shipId);
    const levels = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.UPGRADES && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen.levels) || [{ flatBonus: 0, mult: 1 }];
    const lvl = levels[player.shieldRegenLevel || 0] || levels[0];
    return Math.round((ship.baseShieldRegen || 0) * lvl.mult + lvl.flatBonus);
  }

  addPlayer(id, { name, colorId, isBot = false } = {}) {
    const cleanName = String(name || 'PILOT')
      .replace(/[^\w\s\-]/g, '')
      .trim()
      .slice(0, 16) || 'PILOT';

    const validColor = CONFIG.SHIP.COLORS.find((c) => c.id === colorId)
      || CONFIG.SHIP.COLORS[Math.floor(Math.random() * CONFIG.SHIP.COLORS.length)];

    const spawn = this.findSafeSpawn();
    const now = Date.now();
    const starterShip = this.getShipDef('scout');

    const player = {
      id,
      name: cleanName,
      colorId: validColor.id,
      shipId: starterShip.id,
      ownedShips: [starterShip.id],
      isBot,
      alive: true,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      angle: rand(0, Math.PI * 2),
      hp: starterShip.baseHp,
      maxHp: starterShip.baseHp,
      shield: starterShip.baseShield || 0,
      maxShield: starterShip.baseShield || 0,
      shieldRegenLevel: 0,
      lastShieldHitAt: 0,
      hullLevel: 0,
      magnetLevel: 0,
      repairCount: 0,
      totalSpent: 0,
      money: !isBot && CONFIG.TEST_MODE && CONFIG.TEST_MODE.ENABLED ? CONFIG.TEST_MODE.STARTING_MONEY : 0,
      score: 0,
      kills: 0,
      weapon: 'pulse',
      ownedWeapons: ['pulse'],
      weaponLevels: { pulse: 1 },
      lastFireAt: 0,
      lastDamagedAt: 0,
      invulnUntil: now + 1800,
      shieldActiveUntil: 0,
      shieldCooldownUntil: 0,
      abilityCooldowns: { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 },
      sprintStamina: (CONFIG.SPRINT && CONFIG.SPRINT.MAX_STAMINA) || 100,
      sprintActive: false,
      lastSprintAt: 0,
      input: {
        ax: 0,
        ay: 0,
        angle: 0,
        firing: false,
        sprinting: false
      },
      botAi: isBot ? { nextDecisionAt: 0, targetAngle: rand(0, Math.PI * 2) } : null
    };

    this.players.set(id, player);
    if (!isBot) {
      this.maintainBots();
    }
    return player;
  }

  removePlayer(id) {
    this.players.delete(id);
    this.maintainBots();
  }

  maintainBots() {
    let humanCount = 0;
    const bots = [];
    for (const p of this.players.values()) {
      if (p.isBot) bots.push(p);
      else humanCount++;
    }

    const desiredBots = Math.max(0, CONFIG.WORLD.BOT_TARGET_POPULATION - humanCount);

    while (bots.length < desiredBots) {
      const botId = `bot_${this.nextBotId++}`;
      const name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
      const bot = this.addPlayer(botId, { name, isBot: true });
      bots.push(bot);
    }

    while (bots.length > desiredBots) {
      const removed = bots.pop();
      this.players.delete(removed.id);
    }
  }

  setPlayerInput(id, input) {
    const p = this.players.get(id);
    if (!p || !p.alive) return;
    p.input.ax = clamp(Number(input.ax) || 0, -1, 1);
    p.input.ay = clamp(Number(input.ay) || 0, -1, 1);
    if (typeof input.angle === 'number' && Number.isFinite(input.angle)) {
      p.input.angle = input.angle;
      p.angle = input.angle;
    }
    p.input.firing = Boolean(input.firing);
    p.input.sprinting = Boolean(input.sprinting);
  }

  isSprintEligible(player, leaderInfo = null) {
    if (!player || !player.alive) return false;
    const S = CONFIG.SPRINT || { MP_MAX_WORTH: 1200 };
    if (this.getPlayerNetWorth(player) <= (S.MP_MAX_WORTH || 1200)) return true;
    return this.isShieldEligible(player, leaderInfo);
  }

  buyWeapon(playerId, weaponId) {
    const p = this.players.get(playerId);
    const w = CONFIG.WEAPONS[weaponId];
    if (!p || !p.alive || !w) return { ok: false, reason: 'Invalid weapon' };

    if (p.ownedWeapons.includes(weaponId)) {
      p.weapon = weaponId;
      return { ok: true, equipped: weaponId, money: p.money };
    }

    if (p.money < w.price) {
      return { ok: false, reason: 'Not enough credits' };
    }

    p.money -= w.price;
    p.totalSpent = (p.totalSpent || 0) + w.price;
    p.ownedWeapons.push(weaponId);
    p.weaponLevels[weaponId] = 1;
    p.weapon = weaponId;
    this.pushEvent({ type: 'shopBuy', playerId: p.id, x: p.x, y: p.y, label: w.name.toUpperCase() });
    return { ok: true, bought: weaponId, equipped: weaponId, level: 1, money: p.money };
  }

  upgradeWeapon(playerId, weaponId) {
    const p = this.players.get(playerId);
    const w = CONFIG.WEAPONS[weaponId];
    if (!p || !p.alive || !w) return { ok: false, reason: 'Invalid weapon' };
    if (!p.ownedWeapons.includes(weaponId)) {
      return { ok: false, reason: 'Buy weapon first' };
    }

    const curLevel = p.weaponLevels[weaponId] || 1;
    const stats = CONFIG.getWeaponStats(weaponId, curLevel);
    if (!stats.nextUpgradeCost) {
      return { ok: false, reason: 'Weapon already max level' };
    }
    if (p.money < stats.nextUpgradeCost) {
      return { ok: false, reason: 'Not enough credits' };
    }

    p.money -= stats.nextUpgradeCost;
    p.totalSpent = (p.totalSpent || 0) + stats.nextUpgradeCost;
    const nextLevel = curLevel + 1;
    p.weaponLevels[weaponId] = nextLevel;
    p.weapon = weaponId;
    const nextStats = CONFIG.getWeaponStats(weaponId, nextLevel);
    this.pushEvent({
      type: 'weaponUpgrade',
      playerId: p.id,
      weaponId,
      level: nextLevel,
      dps: nextStats.dps,
      label: w.name.toUpperCase(),
      colorInt: w.colorInt,
      x: Math.round(p.x),
      y: Math.round(p.y)
    });
    return { ok: true, weaponId, level: nextLevel, dps: nextStats.dps, money: p.money };
  }

  getRepairStats(player) {
    return CONFIG.getRepairStats(player.hp, player.maxHp);
  }

  buyRepair(playerId) {
    const p = this.players.get(playerId);
    if (!p || !p.alive) return { ok: false, reason: 'Not alive' };
    if (p.hp >= p.maxHp) return { ok: false, reason: 'Hull already full' };

    const now = Date.now();
    const dmgWait = CONFIG.SHIP.REPAIR_NO_DAMAGE_MS - (now - (p.lastDamagedAt || 0));
    if (dmgWait > 0) {
      return { ok: false, reason: `Took damage (${(dmgWait / 1000).toFixed(1)}s)`, damageCooldownMs: dmgWait };
    }

    const { cost, healAmount } = this.getRepairStats(p);
    if (healAmount <= 0) return { ok: false, reason: 'Hull already full' };
    if (p.money < cost) return { ok: false, reason: 'Not enough credits' };

    p.money -= cost;
    p.hp = Math.min(p.maxHp, p.hp + healAmount);
    this.pushEvent({ type: 'heal', playerId: p.id, x: p.x, y: p.y, amount: healAmount, cost });
    return { ok: true, hp: p.hp, money: p.money, cost, healed: healAmount };
  }

  buyHullUpgrade(playerId) {
    const p = this.players.get(playerId);
    if (!p || !p.alive) return { ok: false, reason: 'Not alive' };
    if (p.hullLevel >= CONFIG.SHIP.HP_UPGRADE_MAX_LEVEL) {
      return { ok: false, reason: 'Hull already maxed' };
    }
    const cost = CONFIG.getHullUpgradeCost(p.hullLevel);
    if (p.money < cost) return { ok: false, reason: 'Not enough credits' };

    p.money -= cost;
    p.totalSpent = (p.totalSpent || 0) + cost;
    p.hullLevel += 1;
    p.maxHp += CONFIG.SHIP.HP_UPGRADE_STEP;
    p.hp = Math.min(p.maxHp, p.hp + CONFIG.SHIP.HP_UPGRADE_STEP);
    this.pushEvent({ type: 'hullUpgrade', playerId: p.id, x: p.x, y: p.y, maxHp: p.maxHp });
    return { ok: true, maxHp: p.maxHp, hp: p.hp, hullLevel: p.hullLevel, cost, money: p.money };
  }

  buyMagnetUpgrade(playerId) {
    const p = this.players.get(playerId);
    if (!p || !p.alive) return { ok: false, reason: 'Not alive' };
    const levels = CONFIG.TOOLS.magnet.levels;
    if (p.magnetLevel + 1 >= levels.length) {
      return { ok: false, reason: 'Magnet already maxed' };
    }
    const next = levels[p.magnetLevel + 1];
    if (p.money < next.price) {
      return { ok: false, reason: 'Not enough credits' };
    }

    p.money -= next.price;
    p.totalSpent = (p.totalSpent || 0) + next.price;
    p.magnetLevel += 1;
    this.pushEvent({
      type: 'magnetUpgrade',
      playerId: p.id,
      x: Math.round(p.x),
      y: Math.round(p.y),
      level: p.magnetLevel
    });
    return { ok: true, magnetLevel: p.magnetLevel, money: p.money };
  }

  buyShip(playerId, shipId) {
    const p = this.players.get(playerId);
    const ships = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS) || {};
    const ship = ships[shipId];
    if (!p || !p.alive || !ship) return { ok: false, reason: 'Invalid ship class' };
    if (!Array.isArray(p.ownedShips)) p.ownedShips = ['scout'];

    if (p.ownedShips.includes(shipId)) {
      const oldMax = p.maxHp || 1;
      const hpRatio = Math.min(1, p.hp / oldMax);
      p.shipId = shipId;
      p.maxHp = this.getShipMaxHp(shipId, p.hullLevel);
      p.hp = Math.min(p.maxHp, Math.max(1, Math.round(p.maxHp * hpRatio)));
      p.maxShield = ship.baseShield || 0;
      p.shield = p.maxShield;
      this.pushEvent({
        type: 'spShipEquip',
        playerId: p.id,
        label: ship.name.toUpperCase(),
        x: Math.round(p.x),
        y: Math.round(p.y)
      });
      return { ok: true, equipped: shipId, money: p.money };
    }

    if (p.money < ship.price) {
      return { ok: false, reason: `Need ₵${ship.price}` };
    }

    p.money -= ship.price;
    p.totalSpent = (p.totalSpent || 0) + ship.price;
    p.ownedShips.push(shipId);
    p.shipId = shipId;
    p.maxHp = this.getShipMaxHp(shipId, p.hullLevel);
    p.hp = p.maxHp;
    p.maxShield = ship.baseShield || 0;
    p.shield = p.maxShield;
    this.pushEvent({
      type: 'spShipEquip',
      playerId: p.id,
      label: ship.name.toUpperCase(),
      x: Math.round(p.x),
      y: Math.round(p.y)
    });
    return { ok: true, bought: shipId, equipped: shipId, money: p.money };
  }

  buyShieldRegenUpgrade(playerId) {
    const p = this.players.get(playerId);
    if (!p || !p.alive) return { ok: false, reason: 'Not alive' };
    const levels = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.UPGRADES && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen.levels) || [];
    const curLv = p.shieldRegenLevel || 0;
    if (curLv + 1 >= levels.length) {
      return { ok: false, reason: 'Shield Regen already maxed' };
    }
    const next = levels[curLv + 1];
    if (p.money < next.price) {
      return { ok: false, reason: 'Not enough credits' };
    }

    p.money -= next.price;
    p.totalSpent = (p.totalSpent || 0) + next.price;
    p.shieldRegenLevel = curLv + 1;
    this.pushEvent({
      type: 'spUpgrade',
      playerId: p.id,
      label: 'SHIELD REGEN',
      level: p.shieldRegenLevel,
      x: Math.round(p.x),
      y: Math.round(p.y)
    });
    return { ok: true, shieldRegenLevel: p.shieldRegenLevel, money: p.money };
  }

  getPlayerNetWorth(player) {
    if (!player) return 0;
    return Math.round((player.money || 0) + (player.totalSpent || 0));
  }

  getLeaderMoneyInfo() {
    let leaderWealth = 0;
    let leaderId = null;
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const wealth = this.getPlayerNetWorth(p);
      if (wealth > leaderWealth) {
        leaderWealth = wealth;
        leaderId = p.id;
      }
    }
    const threshold = Math.max(
      CONFIG.NEBULA_SHIELD.MIN_THRESHOLD,
      Math.round(leaderWealth * CONFIG.NEBULA_SHIELD.LEADER_WEALTH_PCT)
    );
    return { leaderMoney: leaderWealth, leaderWealth, leaderId, threshold };
  }

  isShieldEligible(player, leaderInfo = null) {
    if (!player || !player.alive) return false;
    if (!player.isBot && CONFIG.TEST_MODE && CONFIG.TEST_MODE.ENABLED && CONFIG.TEST_MODE.ALLOW_SHIELD_ALWAYS) {
      return true;
    }
    const info = leaderInfo || this.getLeaderMoneyInfo();
    if (player.id === info.leaderId && info.leaderWealth >= CONFIG.NEBULA_SHIELD.MIN_THRESHOLD) {
      return false;
    }
    return this.getPlayerNetWorth(player) <= info.threshold;
  }

  activateShield(playerId) {
    const p = this.players.get(playerId);
    if (!p || !p.alive) return { ok: false, reason: 'Not alive' };
    const now = Date.now();
    if (!this.isShieldEligible(p)) {
      return { ok: false, reason: 'Credits above 20% of leader' };
    }
    if (now < p.shieldActiveUntil) {
      return { ok: false, reason: 'Shield already active' };
    }
    if (now < p.shieldCooldownUntil) {
      return { ok: false, reason: 'Shield recharging' };
    }

    p.shieldActiveUntil = now + CONFIG.NEBULA_SHIELD.DURATION_MS;
    p.shieldCooldownUntil = p.shieldActiveUntil + CONFIG.NEBULA_SHIELD.COOLDOWN_MS;
    this.pushEvent({
      type: 'shieldOn',
      playerId: p.id,
      x: Math.round(p.x),
      y: Math.round(p.y)
    });
    return { ok: true, activeUntil: p.shieldActiveUntil, cooldownUntil: p.shieldCooldownUntil };
  }

  firePiercingBeam(player, { range, width, damage, knockback = 120, colorInt = 0x00f5d4, mega = false, weaponId = 'prism_laser' }) {
    const now = Date.now();
    const ship = this.getShipDef(player.shipId);
    const cos = Math.cos(player.angle);
    const sin = Math.sin(player.angle);
    const muzzleDist = ship.muzzleOffset || (CONFIG.SHIP.RADIUS + 8);
    const x1 = player.x + cos * muzzleDist;
    const y1 = player.y + sin * muzzleDist;
    const x2 = clamp(x1 + cos * range, 0, CONFIG.WORLD.WIDTH);
    const y2 = clamp(y1 + sin * range, 0, CONFIG.WORLD.HEIGHT);
    const halfW = Math.max(6, width * 0.5);

    this.pushEvent({
      type: 'laserBeam',
      playerId: player.id,
      weaponId,
      mega: Boolean(mega),
      x1: Math.round(x1),
      y1: Math.round(y1),
      x2: Math.round(x2),
      y2: Math.round(y2),
      width,
      colorInt
    });

    let hits = 0;
    for (const target of this.players.values()) {
      if (!target.alive || target.id === player.id) continue;
      const d = distPointToSegment(target.x, target.y, x1, y1, x2, y2);
      if (d > CONFIG.SHIP.RADIUS + halfW) continue;
      if (now < target.shieldActiveUntil) {
        this.pushEvent({ type: 'shieldDeflect', x: Math.round(target.x), y: Math.round(target.y) });
        continue;
      }
      if (now < target.invulnUntil) continue;
      this.damagePlayer(target, damage, player.id, cos, sin, knockback);
      this.pushEvent({ type: 'hit', x: Math.round(target.x), y: Math.round(target.y), colorInt, splashRadius: 0 });
      hits += 1;
    }

    for (const [aid, a] of Array.from(this.asteroids.entries())) {
      const d = distPointToSegment(a.x, a.y, x1, y1, x2, y2);
      if (d > a.radius + halfW) continue;
      a.hp -= damage;
      a.vx += cos * 14;
      a.vy += sin * 14;
      this.pushEvent({ type: 'hit', x: Math.round(a.x), y: Math.round(a.y), colorInt, splashRadius: 0 });
      if (a.hp <= 0) this.shatterAsteroid(aid, a);
      hits += 1;
    }

    return hits;
  }

  useAbility(playerId, abilityId) {
    const p = this.players.get(playerId);
    const ab = CONFIG.ABILITIES && CONFIG.ABILITIES[abilityId];
    if (!p || !p.alive || !ab) return { ok: false, reason: 'Invalid ability' };

    const now = Date.now();
    if (!p.abilityCooldowns) p.abilityCooldowns = { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 };
    const readyAt = p.abilityCooldowns[abilityId] || 0;
    if (now < readyAt) {
      return { ok: false, reason: `Recharging (${((readyAt - now) / 1000).toFixed(1)}s)` };
    }
    if (abilityId !== 'dash' && now < p.shieldActiveUntil) {
      return { ok: false, reason: 'Weapons offline during Nebula Shield' };
    }

    if (abilityId === 'dash') {
      let dx = p.input.ax;
      let dy = p.input.ay;
      const mag = Math.hypot(dx, dy);
      if (mag > 0.15) {
        dx /= mag;
        dy /= mag;
      } else {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
      }
      const startX = Math.round(p.x);
      const startY = Math.round(p.y);
      p.vx = dx * ab.impulse;
      p.vy = dy * ab.impulse;
      p.invulnUntil = Math.max(p.invulnUntil || 0, now + ab.invulnMs);
      p.abilityCooldowns.dash = now + ab.cooldownMs;
      this.pushEvent({
        type: 'dashBurst',
        playerId: p.id,
        x: startX,
        y: startY,
        dx: Number(dx.toFixed(3)),
        dy: Number(dy.toFixed(3)),
        colorInt: ab.colorInt
      });
      return { ok: true, abilityId, cooldownMs: ab.cooldownMs };
    }

    if (abilityId === 'mega_beam') {
      const ship = this.getShipDef(p.shipId);
      const tierBonus = 1 + Math.max(0, (ship.baseHp - 100) / 900);
      const dmg = Math.round(ab.damage * tierBonus);
      p.vx -= Math.cos(p.angle) * ab.recoil;
      p.vy -= Math.sin(p.angle) * ab.recoil;
      p.abilityCooldowns.mega_beam = now + ab.cooldownMs;
      const hits = this.firePiercingBeam(p, {
        range: ab.range,
        width: ab.width,
        damage: dmg,
        knockback: 260,
        colorInt: ab.colorInt,
        mega: true,
        weaponId: 'mega_beam'
      });
      return { ok: true, abilityId, hits, cooldownMs: ab.cooldownMs };
    }

    if (abilityId === 'arc_lightning') {
      const candidates = [];
      for (const t of this.players.values()) {
        if (!t.alive || t.id === p.id || now < t.invulnUntil || now < t.shieldActiveUntil) continue;
        candidates.push({ kind: 'player', ref: t, x: t.x, y: t.y });
      }
      for (const [aid, a] of this.asteroids.entries()) {
        candidates.push({ kind: 'asteroid', id: aid, ref: a, x: a.x, y: a.y });
      }

      const hitSet = new Set();
      const segments = [];
      let curX = p.x;
      let curY = p.y;
      let curRange = ab.range;
      let curDmg = ab.damage;

      for (let hop = 0; hop < ab.maxTargets; hop++) {
        let best = null;
        let bestDist = curRange;
        for (const c of candidates) {
          if (hitSet.has(c)) continue;
          const d = Math.hypot(c.x - curX, c.y - curY);
          // Prefer enemy players over asteroids slightly when both are in range
          const scoreDist = c.kind === 'player' ? d * 0.72 : d;
          if (d <= curRange && scoreDist < bestDist) {
            bestDist = scoreDist;
            best = c;
          }
        }
        if (!best) break;
        hitSet.add(best);
        segments.push({ x1: Math.round(curX), y1: Math.round(curY), x2: Math.round(best.x), y2: Math.round(best.y) });
        if (best.kind === 'player') {
          this.damagePlayer(best.ref, Math.round(curDmg), p.id, best.x - curX, best.y - curY, 95);
        } else {
          best.ref.hp -= Math.round(curDmg);
          if (best.ref.hp <= 0) this.shatterAsteroid(best.id, best.ref);
        }
        this.pushEvent({ type: 'hit', x: Math.round(best.x), y: Math.round(best.y), colorInt: ab.colorInt, splashRadius: 0 });
        curX = best.x;
        curY = best.y;
        curRange = ab.hopRange;
        curDmg *= ab.decay;
      }

      if (segments.length === 0) {
        return { ok: false, reason: 'No target in range' };
      }
      p.abilityCooldowns.arc_lightning = now + ab.cooldownMs;
      this.pushEvent({
        type: 'chainLightning',
        playerId: p.id,
        x: Math.round(p.x),
        y: Math.round(p.y),
        segments,
        colorInt: ab.colorInt
      });
      return { ok: true, abilityId, hits: segments.length, cooldownMs: ab.cooldownMs };
    }

    if (abilityId === 'nova_pulse') {
      p.abilityCooldowns.nova_pulse = now + ab.cooldownMs;
      let hits = 0;
      for (const t of this.players.values()) {
        if (!t.alive || t.id === p.id) continue;
        const d = Math.hypot(t.x - p.x, t.y - p.y);
        if (d > ab.radius + CONFIG.SHIP.RADIUS) continue;
        if (now < t.shieldActiveUntil) {
          this.pushEvent({ type: 'shieldDeflect', x: Math.round(t.x), y: Math.round(t.y) });
          continue;
        }
        if (now < t.invulnUntil) continue;
        this.damagePlayer(t, ab.damage, p.id, t.x - p.x, t.y - p.y, ab.knockback);
        hits += 1;
      }
      for (const [aid, a] of Array.from(this.asteroids.entries())) {
        const d = Math.hypot(a.x - p.x, a.y - p.y);
        if (d > ab.radius + a.radius) continue;
        const nx = (a.x - p.x) / Math.max(1, d);
        const ny = (a.y - p.y) / Math.max(1, d);
        a.vx += nx * 160;
        a.vy += ny * 160;
        a.hp -= ab.damage;
        if (a.hp <= 0) this.shatterAsteroid(aid, a);
        hits += 1;
      }
      // Erase enemy projectiles caught in the shockwave!
      let erased = 0;
      for (const [pid, pr] of Array.from(this.projectiles.entries())) {
        if (pr.ownerId === p.id) continue;
        if (Math.hypot(pr.x - p.x, pr.y - p.y) <= ab.radius) {
          this.projectiles.delete(pid);
          erased += 1;
        }
      }
      this.pushEvent({
        type: 'novaPulse',
        playerId: p.id,
        x: Math.round(p.x),
        y: Math.round(p.y),
        radius: ab.radius,
        colorInt: ab.colorInt
      });
      return { ok: true, abilityId, hits, erased, cooldownMs: ab.cooldownMs };
    }

    return { ok: false, reason: 'Unknown ability' };
  }

  pushEvent(ev) {
    if (this.events.length < 120) {
      this.events.push(ev);
    }
  }

  update(dt) {
    const now = Date.now();
    this.events = [];

    this.updateBots(now);
    this.updatePlayers(dt, now);
    this.updateMinerals(dt);
    this.updateAsteroids(dt, now);
    this.updateProjectiles(dt, now);

    // Replenish world
    if (this.minerals.size < CONFIG.WORLD.MAX_MINERALS) {
      this.spawnMineral();
    }
    if (this.asteroids.size < CONFIG.WORLD.MAX_ASTEROIDS) {
      this.spawnAsteroid();
    }
  }

  updateBots(now) {
    for (const bot of this.players.values()) {
      if (!bot.isBot) continue;

      if (!bot.alive) {
        // Respawn bot after short pause
        if (now > (bot.respawnAt || 0)) {
          const spawn = this.findSafeSpawn();
          const starterShip = this.getShipDef('scout');
          bot.alive = true;
          bot.x = spawn.x;
          bot.y = spawn.y;
          bot.vx = 0;
          bot.vy = 0;
          bot.shipId = starterShip.id;
          bot.ownedShips = [starterShip.id];
          bot.hp = starterShip.baseHp;
          bot.maxHp = starterShip.baseHp;
          bot.shield = starterShip.baseShield || 0;
          bot.maxShield = starterShip.baseShield || 0;
          bot.shieldRegenLevel = 0;
          bot.lastShieldHitAt = 0;
          bot.hullLevel = 0;
          bot.magnetLevel = 0;
          bot.repairCount = 0;
          bot.totalSpent = 0;
          bot.money = 0;
          bot.weapon = 'pulse';
          bot.ownedWeapons = ['pulse'];
          bot.weaponLevels = { pulse: 1 };
          bot.lastDamagedAt = 0;
          bot.invulnUntil = now + 1500;
          bot.shieldActiveUntil = 0;
          bot.shieldCooldownUntil = 0;
          bot.abilityCooldowns = { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 };
        }
        continue;
      }

      // Simple bot economy upgrades (weapons + ships!)
      if (bot.magnetLevel === 0 && bot.money >= 150) {
        this.buyMagnetUpgrade(bot.id);
      } else if (bot.money >= 1250 && !bot.ownedShips.includes('falcon')) {
        this.buyShip(bot.id, 'falcon');
      } else if (bot.money >= 700 && !bot.ownedShips.includes('interceptor')) {
        this.buyShip(bot.id, 'interceptor');
      } else if (bot.money >= 650 && !bot.ownedWeapons.includes('scatter')) {
        this.buyWeapon(bot.id, 'scatter');
      } else if (bot.money >= 280 && !bot.ownedWeapons.includes('twin')) {
        this.buyWeapon(bot.id, 'twin');
      } else if (bot.hp < bot.maxHp * 0.45 && bot.money >= this.getRepairStats(bot).cost) {
        this.buyRepair(bot.id);
      }

      // Avoid close asteroids first
      let avoidX = 0;
      let avoidY = 0;
      for (const a of this.asteroids.values()) {
        const dx = bot.x - a.x;
        const dy = bot.y - a.y;
        const dist = Math.hypot(dx, dy);
        const safe = a.radius + 115;
        if (dist < safe && dist > 1) {
          const push = (safe - dist) / safe;
          avoidX += (dx / dist) * push * 2.2;
          avoidY += (dy / dist) * push * 2.2;
        }
      }

      // Look for closest hostile ship to fight
      let nearestEnemy = null;
      let nearestEnemyDist = 460;
      for (const other of this.players.values()) {
        if (other.id === bot.id || !other.alive) continue;
        const d = Math.hypot(other.x - bot.x, other.y - bot.y);
        if (d < nearestEnemyDist) {
          nearestEnemyDist = d;
          nearestEnemy = other;
        }
      }

      // Look for nearest valuable mineral
      let nearestMineral = null;
      let bestMineralScore = -Infinity;
      for (const m of this.minerals.values()) {
        const d = Math.hypot(m.x - bot.x, m.y - bot.y);
        if (d > 680) continue;
        const score = m.value * 4 - d;
        if (score > bestMineralScore) {
          bestMineralScore = score;
          nearestMineral = m;
        }
      }

      let desiredX = 0;
      let desiredY = 0;

      if (nearestMineral) {
        const dx = nearestMineral.x - bot.x;
        const dy = nearestMineral.y - bot.y;
        const d = Math.hypot(dx, dy) || 1;
        desiredX = dx / d;
        desiredY = dy / d;
      } else {
        if (now > bot.botAi.nextDecisionAt) {
          bot.botAi.targetAngle = rand(0, Math.PI * 2);
          bot.botAi.nextDecisionAt = now + rand(1500, 3500);
        }
        desiredX = Math.cos(bot.botAi.targetAngle) * 0.7;
        desiredY = Math.sin(bot.botAi.targetAngle) * 0.7;
      }

      // Keep inside world margins
      const margin = 260;
      if (bot.x < margin) desiredX += 1.4;
      if (bot.x > CONFIG.WORLD.WIDTH - margin) desiredX -= 1.4;
      if (bot.y < margin) desiredY += 1.4;
      if (bot.y > CONFIG.WORLD.HEIGHT - margin) desiredY -= 1.4;

      const fx = desiredX + avoidX;
      const fy = desiredY + avoidY;
      const fm = Math.hypot(fx, fy) || 1;
      bot.input.ax = clamp(fx / fm, -1, 1);
      bot.input.ay = clamp(fy / fm, -1, 1);

      if (nearestEnemy) {
        bot.angle = Math.atan2(nearestEnemy.y - bot.y, nearestEnemy.x - bot.x);
        bot.input.angle = bot.angle;
        bot.input.firing = nearestEnemyDist < 420;
      } else {
        bot.angle = Math.atan2(bot.input.ay, bot.input.ax);
        bot.input.angle = bot.angle;
        bot.input.firing = false;
      }
    }
  }

  updatePlayers(dt, now) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;
    const dragFactor = Math.pow(CONFIG.SHIP.DRAG, dt * 60);
    const leaderInfo = this.getLeaderMoneyInfo();

    for (const p of this.players.values()) {
      if (!p.alive) continue;

      // Auto-revoke Nebula Shield if player crosses 20% of leader's money
      if (now < p.shieldActiveUntil && !this.isShieldEligible(p, leaderInfo)) {
        p.shieldActiveUntil = 0;
        this.pushEvent({
          type: 'shieldLocked',
          playerId: p.id,
          x: Math.round(p.x),
          y: Math.round(p.y)
        });
      }

      let ax = p.input.ax;
      let ay = p.input.ay;
      const mag = Math.hypot(ax, ay);
      if (mag > 1) {
        ax /= mag;
        ay /= mag;
      }

      const ship = this.getShipDef(p.shipId);
      const S = CONFIG.SPRINT || { SPEED_MULT: 1.42, ACCEL_MULT: 1.45, MAX_STAMINA: 100, DRAIN_PER_SEC: 34, REGEN_PER_SEC: 22, REGEN_DELAY_MS: 800 };
      const sprintEligible = this.isSprintEligible(p, leaderInfo);
      const wantsSprint = Boolean(p.input.sprinting) && sprintEligible && mag > 0.1;
      if (wantsSprint && (p.sprintStamina || 0) > 1) {
        p.sprintActive = true;
        p.sprintStamina = Math.max(0, (p.sprintStamina || 0) - S.DRAIN_PER_SEC * dt);
        p.lastSprintAt = now;
      } else {
        p.sprintActive = false;
        if (now - (p.lastSprintAt || 0) >= S.REGEN_DELAY_MS) {
          p.sprintStamina = Math.min(S.MAX_STAMINA, (p.sprintStamina || 0) + S.REGEN_PER_SEC * dt);
        }
      }

      const speedMult = (ship.speedMult || 1) * (p.sprintActive ? S.SPEED_MULT : 1);
      const accel = CONFIG.SHIP.ACCEL * (ship.speedMult || 1) * (p.sprintActive ? S.ACCEL_MULT : 1);
      const maxSpeed = CONFIG.SHIP.MAX_SPEED * speedMult;

      p.vx += ax * accel * dt;
      p.vy += ay * accel * dt;
      p.vx *= dragFactor;
      p.vy *= dragFactor;

      const speed = Math.hypot(p.vx, p.vy);
      const dashBoostCap = (now < p.invulnUntil && p.abilityCooldowns && now < (p.abilityCooldowns.dash || 0) && now - ((p.abilityCooldowns.dash || 0) - ((CONFIG.ABILITIES && CONFIG.ABILITIES.dash && CONFIG.ABILITIES.dash.cooldownMs) || 5500)) < 450)
        ? ((CONFIG.ABILITIES && CONFIG.ABILITIES.dash && CONFIG.ABILITIES.dash.impulse) || 920)
        : maxSpeed;
      if (speed > dashBoostCap) {
        p.vx = (p.vx / speed) * dashBoostCap;
        p.vy = (p.vy / speed) * dashBoostCap;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Soft boundary bounce
      const r = CONFIG.SHIP.RADIUS;
      if (p.x < r) { p.x = r; p.vx = Math.abs(p.vx) * 0.4; }
      if (p.x > W - r) { p.x = W - r; p.vx = -Math.abs(p.vx) * 0.4; }
      if (p.y < r) { p.y = r; p.vy = Math.abs(p.vy) * 0.4; }
      if (p.y > H - r) { p.y = H - r; p.vy = -Math.abs(p.vy) * 0.4; }

      // Passive ship energy shield auto-regeneration (strict out-of-combat delay + reboot penalty on break)
      const shieldCfg = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIELD) || {};
      const regenDelay = p.shieldBroken
        ? (shieldCfg.BREAK_DELAY_MS || 8000)
        : (shieldCfg.REGEN_DELAY_MS || 5500);
      if (p.maxShield > 0 && p.shield < p.maxShield && now - (p.lastShieldHitAt || 0) >= regenDelay) {
        p.shieldBroken = false;
        p.shield = Math.min(p.maxShield, p.shield + this.getShieldRegenPerSec(p) * dt);
      }

      // Weapon firing (disabled while Nebula Farm Shield is active)
      if (p.input.firing && now >= p.shieldActiveUntil) {
        this.tryFireWeapon(p, now);
      }
    }
  }

  tryFireWeapon(player, now) {
    const lv = (player.weaponLevels && player.weaponLevels[player.weapon]) || 1;
    const w = CONFIG.getWeaponStats(player.weapon, lv);
    if (now - player.lastFireAt < w.fireRateMs) return;
    player.lastFireAt = now;

    if (w.isBeam) {
      this.firePiercingBeam(player, {
        range: w.beamRange || 560,
        width: (w.beamWidth || 11) + (lv - 1) * 1.5,
        damage: w.damage,
        knockback: w.knockback || 110,
        colorInt: w.colorInt,
        mega: false,
        weaponId: w.id
      });
      return;
    }

    const pellets = w.pellets || 1;
    const cos = Math.cos(player.angle);
    const sin = Math.sin(player.angle);
    const perpX = -sin;
    const perpY = cos;
    const ship = this.getShipDef(player.shipId);
    const muzzleDist = ship.muzzleOffset || (CONFIG.SHIP.RADIUS + 8);

    for (let i = 0; i < pellets; i++) {
      let spreadOffset = 0;
      if (pellets > 1 && w.spread > 0 && !w.parallelOffset) {
        spreadOffset = ((i / (pellets - 1)) - 0.5) * w.spread + rand(-0.02, 0.02);
      } else if (w.spread > 0) {
        spreadOffset = rand(-w.spread, w.spread);
      }

      let sideOffset = 0;
      if (w.parallelOffset && pellets === 2) {
        sideOffset = i === 0 ? -w.parallelOffset : w.parallelOffset;
      }

      const shotAngle = player.angle + spreadOffset;
      const id = this.nextProjectileId++;
      this.projectiles.set(id, {
        id,
        ownerId: player.id,
        weaponId: w.id,
        x: player.x + cos * muzzleDist + perpX * sideOffset,
        y: player.y + sin * muzzleDist + perpY * sideOffset,
        vx: Math.cos(shotAngle) * w.projectileSpeed + player.vx * 0.2,
        vy: Math.sin(shotAngle) * w.projectileSpeed + player.vy * 0.2,
        angle: shotAngle,
        radius: w.projectileRadius,
        damage: w.damage,
        knockback: w.knockback || 45,
        splashRadius: w.splashRadius || 0,
        splashDamage: w.splashDamage || 0,
        colorInt: w.colorInt,
        expiresAt: now + w.lifetimeMs
      });
    }

    this.pushEvent({
      type: 'shoot',
      weaponId: w.id,
      x: Math.round(player.x + cos * muzzleDist),
      y: Math.round(player.y + sin * muzzleDist),
      colorInt: w.colorInt
    });
  }

  updateMinerals(dt) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;

    for (const [id, m] of this.minerals) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vx *= 0.992;
      m.vy *= 0.992;
      m.angle += m.spin * dt;

      if (m.x < 30 || m.x > W - 30) { m.vx *= -1; m.x = clamp(m.x, 30, W - 30); }
      if (m.y < 30 || m.y > H - 30) { m.vy *= -1; m.y = clamp(m.y, 30, H - 30); }

      // Upgradeable magnet pull & direct contact pickup
      let collectedBy = null;
      let pullShip = null;
      let bestPullDist = Infinity;
      let bestPullSpeed = 0;
      let bestMagnetRange = 0;

      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const dx = p.x - m.x;
        const dy = p.y - m.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= CONFIG.SHIP.PICKUP_RADIUS + m.radius) {
          collectedBy = p;
          break;
        }

        const magSpec = CONFIG.TOOLS.magnet.levels[p.magnetLevel || 0];
        if (magSpec && magSpec.radius > 0) {
          const magnetRange = magSpec.radius + m.radius;
          if (dist < magnetRange && dist > 1 && dist < bestPullDist) {
            bestPullDist = dist;
            pullShip = p;
            bestPullSpeed = magSpec.pullSpeed;
            bestMagnetRange = magnetRange;
          }
        }
      }

      if (!collectedBy && pullShip) {
        const dx = pullShip.x - m.x;
        const dy = pullShip.y - m.y;
        const pull = (0.35 + 0.65 * (1 - bestPullDist / bestMagnetRange)) * bestPullSpeed * dt;
        m.x += (dx / bestPullDist) * pull;
        m.y += (dy / bestPullDist) * pull;
      }

      if (collectedBy) {
        collectedBy.money += m.value;
        collectedBy.score += m.value;
        this.minerals.delete(id);
        this.pushEvent({
          type: 'pickup',
          playerId: collectedBy.id,
          mineralType: m.type,
          value: m.value,
          x: Math.round(m.x),
          y: Math.round(m.y)
        });
      }
    }
  }

  updateAsteroids(dt, now) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;

    for (const a of this.asteroids.values()) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;

      // Wrap around world smoothly so asteroids keep cruising across space
      if (a.x < -a.radius * 2) a.x = W + a.radius;
      if (a.x > W + a.radius * 2) a.x = -a.radius;
      if (a.y < -a.radius * 2) a.y = H + a.radius;
      if (a.y > H + a.radius * 2) a.y = -a.radius;

      const sizeDef = CONFIG.ASTEROID_SIZES[a.size];

      // Ship-Asteroid collision: Nebula Shield bounces safely; otherwise HP vs size -> Kill OR Drain Money!
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const shielded = now < p.shieldActiveUntil;
        if (!shielded && now < p.invulnUntil) continue;

        const dx = p.x - a.x;
        const dy = p.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + CONFIG.SHIP.RADIUS - 3;

        if (dist < minDist) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const ny = dist > 0.01 ? dy / dist : 0;

          if (shielded) {
            // Safe Nebula Shield deflection — zero damage, zero credit drain
            p.x = a.x + nx * (minDist + 10);
            p.y = a.y + ny * (minDist + 10);
            p.vx = nx * 240 + a.vx * 0.5;
            p.vy = ny * 240 + a.vy * 0.5;
            this.pushEvent({
              type: 'shieldDeflect',
              x: Math.round(p.x - nx * CONFIG.SHIP.RADIUS),
              y: Math.round(p.y - ny * CONFIG.SHIP.RADIUS)
            });
            continue;
          }

          const totalEffectiveHp = p.hp + (p.shield || 0);
          if (totalEffectiveHp <= sizeDef.impactDamage) {
            // Lethal collision!
            this.killPlayer(p, null, `Crushed by ${sizeDef.label} Asteroid`);
          } else {
            // Survives impact -> passive shield absorbs first, then hull HP, bounce & credit drain
            let remDmg = sizeDef.impactDamage;
            p.lastShieldHitAt = now;
            if ((p.shield || 0) > 0) {
              const absorbed = Math.min(p.shield, remDmg);
              p.shield = Math.max(0, p.shield - absorbed);
              remDmg -= absorbed;
              this.pushEvent({ type: 'spShieldHit', playerId: p.id, absorbed: Math.round(absorbed), x: Math.round(p.x), y: Math.round(p.y) });
              if (p.shield <= 0) {
                p.shieldBroken = true;
                this.pushEvent({ type: 'spShieldBreak', playerId: p.id, x: Math.round(p.x), y: Math.round(p.y) });
              }
            }
            if (remDmg > 0) {
              p.hp -= remDmg;
              p.lastDamagedAt = now;
            }
            const pctDrain = Math.round(p.money * sizeDef.moneyDrainPct);
            const cappedDrain = Math.min(sizeDef.maxDrain || pctDrain, Math.max(sizeDef.minDrain, pctDrain));
            const drained = Math.min(p.money, cappedDrain);
            p.money -= drained;
            p.invulnUntil = now + CONFIG.SHIP.INVULN_MS;

            // Spill ~50% of drained credits behind the ship as glowing salvageable minerals
            const spillPool = Math.round(drained * 0.5);
            if (spillPool >= 8) {
              this.scatterLootMinerals(p.x - nx * 16, p.y - ny * 16, spillPool, 3);
            }

            // Push ship clear of asteroid
            p.x = a.x + nx * (minDist + 8);
            p.y = a.y + ny * (minDist + 8);
            p.vx = nx * 290 + a.vx * 0.5;
            p.vy = ny * 290 + a.vy * 0.5;

            this.pushEvent({
              type: 'asteroidDrain',
              playerId: p.id,
              x: Math.round(p.x),
              y: Math.round(p.y),
              damage: sizeDef.impactDamage,
              drained,
              asteroidSize: a.size
            });
          }
        }
      }
    }
  }

  updateProjectiles(dt, now) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;

    for (const [id, proj] of this.projectiles) {
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (now >= proj.expiresAt || proj.x < 0 || proj.x > W || proj.y < 0 || proj.y > H) {
        this.projectiles.delete(id);
        continue;
      }

      let hit = false;

      // Check ship hits
      for (const target of this.players.values()) {
        if (!target.alive || target.id === proj.ownerId) continue;
        if (now < target.shieldActiveUntil) {
          const dist = Math.hypot(target.x - proj.x, target.y - proj.y);
          if (dist <= CONFIG.SHIP.RADIUS + 14 + proj.radius) {
            this.pushEvent({
              type: 'shieldDeflect',
              x: Math.round(proj.x),
              y: Math.round(proj.y)
            });
            hit = true;
            break;
          }
          continue;
        }
        if (now < target.invulnUntil) continue;
        const dist = Math.hypot(target.x - proj.x, target.y - proj.y);
        if (dist <= CONFIG.SHIP.RADIUS + proj.radius) {
          this.damagePlayer(target, proj.damage, proj.ownerId, proj.vx, proj.vy, proj.knockback);
          hit = true;
          break;
        }
      }

      // Check asteroid hits
      if (!hit) {
        for (const [aid, a] of this.asteroids) {
          const dist = Math.hypot(a.x - proj.x, a.y - proj.y);
          if (dist <= a.radius + proj.radius) {
            a.hp -= proj.damage;
            a.vx += Math.cos(proj.angle) * 8;
            a.vy += Math.sin(proj.angle) * 8;
            hit = true;

            if (a.hp <= 0) {
              this.shatterAsteroid(aid, a);
            }
            break;
          }
        }
      }

      if (hit) {
        if (proj.splashRadius > 0) {
          this.applySplashDamage(proj, now);
        }
        this.pushEvent({
          type: 'hit',
          x: Math.round(proj.x),
          y: Math.round(proj.y),
          colorInt: proj.colorInt,
          splashRadius: proj.splashRadius
        });
        this.projectiles.delete(id);
      }
    }
  }

  applySplashDamage(proj, now) {
    for (const target of this.players.values()) {
      if (!target.alive || target.id === proj.ownerId || now < target.invulnUntil || now < target.shieldActiveUntil) continue;
      const d = Math.hypot(target.x - proj.x, target.y - proj.y);
      if (d <= proj.splashRadius + CONFIG.SHIP.RADIUS) {
        this.damagePlayer(target, proj.splashDamage, proj.ownerId, target.x - proj.x, target.y - proj.y, 90);
      }
    }
  }

  damagePlayer(target, amount, attackerId, dirX, dirY, knockback) {
    const now = Date.now();
    const len = Math.hypot(dirX, dirY) || 1;
    target.vx += (dirX / len) * knockback;
    target.vy += (dirY / len) * knockback;

    let remaining = Math.round(amount);
    if (remaining > 0) {
      target.lastShieldHitAt = now;
    }
    if ((target.shield || 0) > 0 && remaining > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield = Math.max(0, target.shield - absorbed);
      remaining -= absorbed;
      this.pushEvent({
        type: 'spShieldHit',
        playerId: target.id,
        absorbed: Math.round(absorbed),
        x: Math.round(target.x),
        y: Math.round(target.y)
      });
      if (target.shield <= 0) {
        target.shieldBroken = true;
        this.pushEvent({
          type: 'spShieldBreak',
          playerId: target.id,
          x: Math.round(target.x),
          y: Math.round(target.y)
        });
      }
    }

    if (remaining <= 0) return;

    target.hp -= remaining;
    target.lastDamagedAt = now;

    if (target.hp <= 0) {
      const attacker = this.players.get(attackerId) || null;
      const cause = attacker ? `Eliminated by ${attacker.name}` : 'Destroyed in combat';
      this.killPlayer(target, attacker, cause);
    }
  }

  scatterLootMinerals(x, y, budget, maxChunks = 6) {
    let remaining = Math.max(0, Math.round(budget));
    let count = 0;
    const tiers = [
      { type: 'diamond', val: CONFIG.MINERALS.diamond.baseValue },
      { type: 'titanium', val: CONFIG.MINERALS.titanium.baseValue },
      { type: 'gold', val: CONFIG.MINERALS.gold.baseValue },
      { type: 'copper', val: CONFIG.MINERALS.copper.baseValue }
    ];

    while (remaining >= CONFIG.MINERALS.copper.baseValue && count < maxChunks) {
      const pick = tiers.find((t) => remaining >= t.val) || tiers[tiers.length - 1];
      const ang = rand(0, Math.PI * 2);
      const spd = rand(55, 135);
      this.spawnMineral({
        type: pick.type,
        size: 'small',
        x: x + Math.cos(ang) * 14,
        y: y + Math.sin(ang) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd
      });
      remaining -= pick.val;
      count++;
    }
  }

  shatterAsteroid(aid, asteroid) {
    this.asteroids.delete(aid);
    const dropCount = asteroid.size === 'large' ? 3 : 2;
    const dropTypes = asteroid.size === 'large'
      ? ['gold', 'titanium', 'titanium', 'diamond']
      : asteroid.size === 'medium'
        ? ['copper', 'gold', 'gold']
        : ['copper', 'copper'];

    for (let i = 0; i < dropCount; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(40, 110);
      this.spawnMineral({
        type: dropTypes[Math.floor(Math.random() * dropTypes.length)],
        size: 'small',
        x: asteroid.x + Math.cos(ang) * 14,
        y: asteroid.y + Math.sin(ang) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd
      });
    }

    this.pushEvent({
      type: 'explosion',
      x: Math.round(asteroid.x),
      y: Math.round(asteroid.y),
      radius: asteroid.radius,
      colorInt: 0x9aa4b2
    });
  }

  killPlayer(victim, attacker, cause) {
    victim.alive = false;
    victim.hp = 0;

    // Drop scattered minerals based on victim's wallet + invested gear
    const spent = victim.totalSpent || 0;
    const dropPool = Math.min(700, Math.round(victim.money * 0.25 + spent * 0.08));
    if (dropPool >= 12) {
      this.scatterLootMinerals(victim.x, victim.y, dropPool, 6);
    }

    let bounty = 0;
    if (attacker && attacker.alive && attacker.id !== victim.id) {
      bounty = Math.min(1500, 35 + Math.round(victim.money * 0.20 + spent * 0.10));
      attacker.money += bounty;
      attacker.score += bounty + 100;
      attacker.kills += 1;
    }

    if (victim.isBot) {
      victim.respawnAt = Date.now() + 4000;
    }

    const shipColor = CONFIG.SHIP.COLORS.find((c) => c.id === victim.colorId);
    this.pushEvent({
      type: 'playerKilled',
      victimId: victim.id,
      victimName: victim.name,
      attackerId: attacker ? attacker.id : null,
      attackerName: attacker ? attacker.name : null,
      bounty,
      cause,
      finalScore: victim.score,
      finalKills: victim.kills,
      x: Math.round(victim.x),
      y: Math.round(victim.y),
      colorInt: shipColor ? shipColor.int : 0xff5d47
    });
  }

  getLeaderboard() {
    const list = [];
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      list.push({
        id: p.id,
        name: p.name,
        score: p.score,
        kills: p.kills,
        money: p.money,
        isBot: p.isBot
      });
    }
    list.sort((a, b) => b.score - a.score);
    return list.slice(0, 8);
  }

  getSnapshotFor(viewerId) {
    const now = Date.now();
    const viewer = this.players.get(viewerId);
    const cx = viewer ? viewer.x : CONFIG.WORLD.WIDTH / 2;
    const cy = viewer ? viewer.y : CONFIG.WORLD.HEIGHT / 2;
    const viewRange = 1450;
    const leaderInfo = this.getLeaderMoneyInfo();

    const players = [];
    const minimapShips = [];
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      minimapShips.push({
        id: p.id,
        x: Math.round(p.x),
        y: Math.round(p.y),
        colorId: p.colorId
      });
      if (Math.abs(p.x - cx) <= viewRange && Math.abs(p.y - cy) <= viewRange) {
        const magSpec = CONFIG.TOOLS.magnet.levels[p.magnetLevel || 0];
        const ship = this.getShipDef(p.shipId);
        players.push({
          id: p.id,
          name: p.name,
          colorId: p.colorId,
          shipId: ship.id,
          shipScale: ship.scale,
          shipShieldRadius: ship.shieldRadius || null,
          shipExhaustOffset: ship.exhaustOffset || 19,
          shipExhaustLanes: ship.exhaustLanes || null,
          x: Math.round(p.x),
          y: Math.round(p.y),
          vx: Math.round(p.vx),
          vy: Math.round(p.vy),
          angle: Number(p.angle.toFixed(3)),
          hp: Math.round(p.hp),
          maxHp: p.maxHp,
          shield: Math.round(p.shield || 0),
          maxShield: p.maxShield || 0,
          weapon: p.weapon,
          magnetLevel: p.magnetLevel || 0,
          magnetRadius: magSpec ? magSpec.radius : 0,
          invuln: now < p.invulnUntil,
          shieldActive: now < p.shieldActiveUntil,
          shieldRemainingMs: Math.max(0, p.shieldActiveUntil - now),
          sprintActive: Boolean(p.sprintActive),
          isBot: p.isBot
        });
      }
    }

    const minerals = [];
    for (const m of this.minerals.values()) {
      if (Math.abs(m.x - cx) <= viewRange && Math.abs(m.y - cy) <= viewRange) {
        minerals.push({
          id: m.id,
          type: m.type,
          size: m.size,
          radius: m.radius,
          value: m.value,
          x: Math.round(m.x),
          y: Math.round(m.y),
          angle: Number(m.angle.toFixed(2)),
          variant: m.variant
        });
      }
    }

    const asteroids = [];
    for (const a of this.asteroids.values()) {
      if (Math.abs(a.x - cx) <= viewRange && Math.abs(a.y - cy) <= viewRange) {
        asteroids.push({
          id: a.id,
          size: a.size,
          radius: a.radius,
          hp: Math.round(a.hp),
          maxHp: a.maxHp,
          x: Math.round(a.x),
          y: Math.round(a.y),
          angle: Number(a.angle.toFixed(2)),
          variant: a.variant
        });
      }
    }

    const projectiles = [];
    for (const pr of this.projectiles.values()) {
      if (Math.abs(pr.x - cx) <= viewRange && Math.abs(pr.y - cy) <= viewRange) {
        projectiles.push({
          id: pr.id,
          x: Math.round(pr.x),
          y: Math.round(pr.y),
          angle: Number(pr.angle.toFixed(2)),
          radius: pr.radius,
          colorInt: pr.colorInt,
          weaponId: pr.weaponId
        });
      }
    }

    const regenDelay = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIELD && CONFIG.SINGLEPLAYER.SHIELD.REGEN_DELAY_MS) || 2200;
    const selfState = viewer
      ? {
          id: viewer.id,
          alive: viewer.alive,
          colorId: viewer.colorId,
          shipId: viewer.shipId || 'scout',
          ownedShips: viewer.ownedShips || ['scout'],
          x: Math.round(viewer.x),
          y: Math.round(viewer.y),
          hp: Math.round(viewer.hp),
          maxHp: viewer.maxHp,
          shield: Math.round(viewer.shield || 0),
          maxShield: viewer.maxShield || 0,
          shieldRegenLevel: viewer.shieldRegenLevel || 0,
          shieldRegenPerSec: this.getShieldRegenPerSec(viewer),
          shieldRegenDelayMs: Math.max(0, regenDelay - (now - (viewer.lastShieldHitAt || 0))),
          hullLevel: viewer.hullLevel,
          magnetLevel: viewer.magnetLevel || 0,
          repairCount: viewer.repairCount || 0,
          damageCooldownMs: Math.max(0, CONFIG.SHIP.REPAIR_NO_DAMAGE_MS - (now - (viewer.lastDamagedAt || 0))),
          money: viewer.money,
          netWorth: this.getPlayerNetWorth(viewer),
          score: viewer.score,
          kills: viewer.kills,
          weapon: viewer.weapon,
          ownedWeapons: viewer.ownedWeapons,
          weaponLevels: viewer.weaponLevels,
          shieldEligible: this.isShieldEligible(viewer, leaderInfo),
          shieldActive: now < viewer.shieldActiveUntil,
          shieldRemainingMs: Math.max(0, viewer.shieldActiveUntil - now),
          shieldCooldownMs: Math.max(0, viewer.shieldCooldownUntil - now),
          shieldThreshold: leaderInfo.threshold,
          leaderMoney: leaderInfo.leaderMoney,
          abilityCooldowns: {
            dash: Math.max(0, ((viewer.abilityCooldowns && viewer.abilityCooldowns.dash) || 0) - now),
            mega_beam: Math.max(0, ((viewer.abilityCooldowns && viewer.abilityCooldowns.mega_beam) || 0) - now),
            arc_lightning: Math.max(0, ((viewer.abilityCooldowns && viewer.abilityCooldowns.arc_lightning) || 0) - now),
            nova_pulse: Math.max(0, ((viewer.abilityCooldowns && viewer.abilityCooldowns.nova_pulse) || 0) - now)
          },
          sprintEligible: this.isSprintEligible(viewer, leaderInfo),
          sprintActive: Boolean(viewer.sprintActive),
          sprintStamina: Math.round(viewer.sprintStamina || 0),
          sprintMaxStamina: (CONFIG.SPRINT && CONFIG.SPRINT.MAX_STAMINA) || 100
        }
      : null;

    return {
      t: Date.now(),
      self: selfState,
      players,
      minerals,
      asteroids,
      projectiles,
      minimapShips,
      leaderboard: this.getLeaderboard(),
      events: this.events
    };
  }
}

module.exports = GameWorld;
