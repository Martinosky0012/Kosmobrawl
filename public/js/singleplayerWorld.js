(function (root) {
  const SAVE_KEY = 'kosmobrawl_sp_save_v1';

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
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

  // Clean storage adapter ready to swap or sync with account login/sign-in later
  class SaveAdapter {
    static hasLocalStorage() {
      try {
        return typeof window !== 'undefined' && Boolean(window.localStorage);
      } catch (_) {
        return false;
      }
    }

    static load() {
      if (!this.hasLocalStorage()) return null;
      try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        return parsed;
      } catch (_) {
        return null;
      }
    }

    static save(payload) {
      if (!this.hasLocalStorage()) return false;
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify({
          ...payload,
          version: 1,
          updatedAt: Date.now()
        }));
        return true;
      } catch (_) {
        return false;
      }
    }

    static hasSave() {
      return Boolean(this.load());
    }

    static getSummary() {
      const data = this.load();
      if (!data) return null;
      const cargoCount = Object.values(data.inventory || {}).reduce((s, n) => s + (Number(n) || 0), 0);
      return {
        name: data.name || 'PILOT',
        level: data.level || 1,
        money: data.money || 0,
        mapId: data.currentMapId || 'sector_1',
        cargoCount,
        kills: data.kills || 0,
        updatedAt: data.updatedAt || 0
      };
    }

    static reset() {
      if (!this.hasLocalStorage()) return;
      try {
        window.localStorage.removeItem(SAVE_KEY);
      } catch (_) {
        // ignore
      }
    }
  }

  class KosmoSingleplayerWorld {
    constructor(CONFIG, opts = {}) {
      this.CONFIG = CONFIG;
      this.SP = CONFIG.SINGLEPLAYER;
      this.W = this.SP.WORLD_WIDTH;
      this.H = this.SP.WORLD_HEIGHT;
      this.station = {
        x: this.W / 2,
        y: this.H / 2,
        radius: this.SP.STATION.radius,
        dockRadius: this.SP.STATION.dockRadius,
        safeZoneRadius: this.SP.STATION.safeZoneRadius
      };

      this.saveAdapter = opts.saveAdapter !== undefined ? opts.saveAdapter : SaveAdapter;
      this.events = [];
      this.minerals = new Map();
      this.asteroids = new Map();
      this.enemies = new Map();
      this.drops = new Map();
      this.projectiles = new Map();

      this.nextId = 1;
      this.enemyRespawnTimer = 0;
      this.cargoFullWarnTimer = 0;
      this.autoSaveTimer = 0;
      this.healEmitAccum = 0;

      this.allWeapons = { ...this.CONFIG.WEAPONS, ...this.SP.EXTRA_WEAPONS };

      const saved = this.saveAdapter && !opts.ignoreSave ? this.saveAdapter.load() : null;
      this.initPlayer(saved, opts);
      this.loadMap(this.player.currentMapId, { spawnNearStation: true });
    }

    getMapDef(mapId) {
      return this.SP.MAPS.find((m) => m.id === mapId) || this.SP.MAPS[0];
    }

    getShipDef(shipId = this.player ? this.player.shipId : 'scout') {
      return (this.SP.SHIPS && this.SP.SHIPS[shipId]) || this.SP.SHIPS.scout;
    }

    getLevelMaxHp(level, hullLevel, shipId = this.player ? this.player.shipId : 'scout') {
      const ship = this.getShipDef(shipId);
      const base = ship ? ship.baseHp : this.CONFIG.SHIP.BASE_MAX_HP;
      const lvlBonus = Math.max(0, (level || 1) - 1) * this.SP.LEVELING.hpPerLevel;
      const hullBonus = (hullLevel || 0) * this.CONFIG.SHIP.HP_UPGRADE_STEP;
      return base + lvlBonus + hullBonus;
    }

    getEffectiveSpeedMult(shipId = this.player ? this.player.shipId : 'scout', speedLevel = this.player ? this.player.speedLevel : 0) {
      const ship = this.getShipDef(shipId);
      const up = this.SP.UPGRADES.speed.levels[speedLevel] || this.SP.UPGRADES.speed.levels[0];
      return (ship ? ship.speedMult : 1) * up.mult;
    }

    getMaxShield(shipId = this.player ? this.player.shipId : 'scout') {
      const ship = this.getShipDef(shipId);
      return ship ? ship.baseShield : 0;
    }

    getShieldRegenPerSec(shipId = this.player ? this.player.shipId : 'scout', regenLevel = this.player ? this.player.shieldRegenLevel : 0) {
      const ship = this.getShipDef(shipId);
      const lvl = this.SP.UPGRADES.shieldRegen.levels[regenLevel] || this.SP.UPGRADES.shieldRegen.levels[0];
      return Math.round((ship ? ship.baseShieldRegen : 0) * lvl.mult + lvl.flatBonus);
    }

    initPlayer(saved, opts = {}) {
      const s = saved || {};
      const level = Math.max(1, Number(s.level) || 1);
      const hullLevel = Math.max(0, Math.min(this.CONFIG.SHIP.HP_UPGRADE_MAX_LEVEL, Number(s.hullLevel) || 0));
      const ownedShips = Array.isArray(s.ownedShips) && s.ownedShips.length > 0
        ? Array.from(new Set(['scout', ...s.ownedShips.filter((id) => Boolean(this.SP.SHIPS[id]))]))
        : ['scout'];
      const shipId = ownedShips.includes(s.shipId) ? s.shipId : 'scout';
      const maxHp = this.getLevelMaxHp(level, hullLevel, shipId);
      const maxShield = this.getMaxShield(shipId);
      const owned = Array.isArray(s.ownedWeapons) && s.ownedWeapons.length > 0 ? s.ownedWeapons.slice() : ['pulse'];
      if (!owned.includes('pulse')) owned.unshift('pulse');

      const weaponLevels = {};
      for (const id of Object.keys(this.allWeapons)) {
        weaponLevels[id] = Math.max(1, Number(s.weaponLevels && s.weaponLevels[id]) || 1);
      }

      const cleanName = String(opts.name || s.name || 'PILOT')
        .replace(/[^\w\s\-]/g, '')
        .trim()
        .slice(0, 16) || 'PILOT';

      const validColor = this.CONFIG.SHIP.COLORS.some((c) => c.id === (opts.colorId || s.colorId))
        ? (opts.colorId || s.colorId)
        : this.CONFIG.SHIP.COLORS[0].id;

      const unlocked = Array.isArray(s.unlockedMaps) && s.unlockedMaps.length > 0
        ? Array.from(new Set(['sector_1', ...s.unlockedMaps]))
        : ['sector_1'];

      const startMap = unlocked.includes(s.currentMapId) ? s.currentMapId : 'sector_1';

      this.player = {
        id: 'sp_player',
        name: cleanName,
        colorId: validColor,
        shipId,
        ownedShips,
        isBot: false,
        alive: true,
        x: this.station.x,
        y: this.station.y + this.station.dockRadius - 35,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        money: Math.max(0, Number(s.money) || 0),
        kills: Math.max(0, Number(s.kills) || 0),
        level,
        xp: Math.max(0, Number(s.xp) || 0),
        hp: maxHp,
        maxHp,
        shield: maxShield,
        maxShield,
        lastShieldHitAt: -99999,
        hullLevel,
        magnetLevel: Math.max(0, Math.min(this.CONFIG.TOOLS.magnet.levels.length - 1, Number(s.magnetLevel) || 0)),
        speedLevel: Math.max(0, Math.min(this.SP.UPGRADES.speed.levels.length - 1, Number(s.speedLevel) || 0)),
        cargoLevel: Math.max(0, Math.min(this.SP.UPGRADES.cargo.levels.length - 1, Number(s.cargoLevel) || 0)),
        extractorLevel: Math.max(0, Math.min(this.SP.UPGRADES.extractor.levels.length - 1, Number(s.extractorLevel) || 0)),
        shieldRegenLevel: Math.max(0, Math.min(this.SP.UPGRADES.shieldRegen.levels.length - 1, Number(s.shieldRegenLevel) || 0)),
        weapon: owned.includes(s.weapon) ? s.weapon : 'pulse',
        ownedWeapons: owned,
        weaponLevels,
        inventory: s.inventory && typeof s.inventory === 'object' ? { ...s.inventory } : {},
        unlockedMaps: unlocked,
        currentMapId: startMap,
        lastFireAt: 0,
        lastDamageAt: 0,
        invulnUntil: 0,
        input: { ax: 0, ay: 0, angle: -Math.PI / 2, firing: false }
      };
      this.deathStats = null;
      this.nowMs = 0;
    }

    serializeProgress() {
      const p = this.player;
      return {
        name: p.name,
        colorId: p.colorId,
        shipId: p.shipId,
        ownedShips: p.ownedShips.slice(),
        money: p.money,
        kills: p.kills,
        level: p.level,
        xp: p.xp,
        hullLevel: p.hullLevel,
        magnetLevel: p.magnetLevel,
        speedLevel: p.speedLevel,
        cargoLevel: p.cargoLevel,
        extractorLevel: p.extractorLevel,
        shieldRegenLevel: p.shieldRegenLevel,
        weapon: p.weapon,
        ownedWeapons: p.ownedWeapons.slice(),
        weaponLevels: { ...p.weaponLevels },
        inventory: { ...p.inventory },
        unlockedMaps: p.unlockedMaps.slice(),
        currentMapId: p.currentMapId
      };
    }

    save() {
      if (this.saveAdapter) {
        this.saveAdapter.save(this.serializeProgress());
      }
    }

    loadMap(mapId, opts = {}) {
      this.currentMap = this.getMapDef(mapId);
      this.player.currentMapId = this.currentMap.id;
      if (!this.player.unlockedMaps.includes(this.currentMap.id)) {
        this.player.unlockedMaps.push(this.currentMap.id);
      }

      // Position player BEFORE spawning asteroids/enemies so arrival area stays safe & clear
      if (opts.arrivalFromMapId) {
        const arrivalPortal = this.currentMap.portals.find((pt) => pt.targetMapId === opts.arrivalFromMapId);
        if (arrivalPortal) {
          const toCenterX = this.W / 2 - arrivalPortal.x;
          const toCenterY = this.H / 2 - arrivalPortal.y;
          const len = Math.max(1, Math.hypot(toCenterX, toCenterY));
          const offset = 78;
          this.player.x = clamp(arrivalPortal.x + (toCenterX / len) * offset, 80, this.W - 80);
          this.player.y = clamp(arrivalPortal.y + (toCenterY / len) * offset, 80, this.H - 80);
          this.player.angle = Math.atan2(toCenterY, toCenterX);
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.invulnUntil = this.nowMs + 1600;
        } else {
          this.player.x = this.station.x;
          this.player.y = this.station.y + this.station.dockRadius - 32;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.invulnUntil = this.nowMs + 1400;
        }
      } else if (opts.spawnNearStation !== false) {
        this.player.x = this.station.x;
        this.player.y = this.station.y + this.station.dockRadius - 32;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.invulnUntil = this.nowMs + 1400;
      }

      this.minerals.clear();
      this.asteroids.clear();
      this.enemies.clear();
      this.drops.clear();
      this.projectiles.clear();

      for (let i = 0; i < this.SP.MAX_MINERALS; i++) {
        this.spawnMineral();
      }
      for (let i = 0; i < this.currentMap.asteroidCount; i++) {
        this.spawnAsteroid();
      }
      for (let i = 0; i < this.currentMap.enemyCount; i++) {
        this.spawnEnemy({ isWarden: false });
      }
      // Always spawn 1 crowned Sector Warden patrolling an outer sector quadrant
      this.spawnEnemy({ isWarden: true });
    }

    randomOutsideStation(minDist, pad = 160) {
      for (let i = 0; i < 30; i++) {
        const x = rand(pad, this.W - pad);
        const y = rand(pad, this.H - pad);
        if (Math.hypot(x - this.station.x, y - this.station.y) >= minDist) {
          return { x, y };
        }
      }
      return { x: this.station.x + minDist, y: this.station.y };
    }

    spawnMineral(custom = null) {
      const mPick = custom && custom.type
        ? { type: custom.type }
        : pickWeighted(this.currentMap.minerals);
      const typeDef = this.CONFIG.MINERALS[mPick.type];
      const sizeDef = custom && custom.size
        ? this.CONFIG.MINERAL_SIZES.find((s) => s.id === custom.size) || this.CONFIG.MINERAL_SIZES[0]
        : pickWeighted(this.CONFIG.MINERAL_SIZES);
      const qty = sizeDef.id === 'large' ? 3 : sizeDef.id === 'medium' ? 2 : 1;
      const itemDef = this.SP.ITEMS[typeDef.id];
      const unitValue = itemDef ? itemDef.value : typeDef.baseValue;
      const pos = custom
        ? { x: clamp(custom.x, 80, this.W - 80), y: clamp(custom.y, 80, this.H - 80) }
        : this.randomOutsideStation(this.station.dockRadius + 90, 120);

      const id = this.nextId++;
      const mineral = {
        id,
        type: typeDef.id,
        size: sizeDef.id,
        radius: sizeDef.radius,
        qty,
        value: unitValue * qty,
        x: pos.x,
        y: pos.y,
        vx: custom && custom.vx !== undefined ? custom.vx : rand(-8, 8),
        vy: custom && custom.vy !== undefined ? custom.vy : rand(-8, 8),
        angle: rand(0, Math.PI * 2),
        spin: rand(-0.7, 0.7),
        variant: Math.floor(Math.random() * 3)
      };
      this.minerals.set(id, mineral);
      return mineral;
    }

    spawnAsteroid() {
      const sizeDef = pickWeighted(Object.values(this.CONFIG.ASTEROID_SIZES));
      let pos = this.randomOutsideStation(this.station.safeZoneRadius + 160, 140);
      for (let i = 0; i < 16; i++) {
        if (Math.hypot(pos.x - this.player.x, pos.y - this.player.y) >= 320) break;
        pos = this.randomOutsideStation(this.station.safeZoneRadius + 160, 140);
      }
      const angle = rand(0, Math.PI * 2);
      const speed = rand(sizeDef.speedMin * 0.75, sizeDef.speedMax * 0.75);
      const id = this.nextId++;
      const ast = {
        id,
        size: sizeDef.id,
        radius: sizeDef.radius,
        hp: sizeDef.hp,
        maxHp: sizeDef.hp,
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        angle: rand(0, Math.PI * 2),
        spin: rand(-0.55, 0.55),
        variant: Math.floor(Math.random() * 3)
      };
      this.asteroids.set(id, ast);
      return ast;
    }

    spawnEnemy({ isWarden = false, minPlayerDist = 420 } = {}) {
      const typeId = isWarden ? this.currentMap.wardenType : pickWeighted(this.currentMap.enemies).type;
      const def = this.SP.ENEMIES[typeId];
      const [minLv, maxLv] = this.currentMap.enemyLevelRange;
      const level = isWarden
        ? maxLv + 1
        : Math.floor(rand(minLv, maxLv + 1));

      let pos = this.randomOutsideStation(isWarden ? 950 : this.station.safeZoneRadius + 190, 180);
      for (let i = 0; i < 16; i++) {
        if (Math.hypot(pos.x - this.player.x, pos.y - this.player.y) >= minPlayerDist) break;
        pos = this.randomOutsideStation(isWarden ? 950 : this.station.safeZoneRadius + 190, 180);
      }

      const maxHp = Math.round((def.baseHp + (level - 1) * def.hpPerLv) * (isWarden ? 3.2 : 1));
      const damage = Math.round((def.baseDamage + (level - 1) * def.dmgPerLv) * (isWarden ? 1.45 : 1));
      const xpReward = Math.round((def.xpBase + (level - 1) * def.xpPerLv) * (isWarden ? 3.8 : 1));
      const id = this.nextId++;

      const enemy = {
        id,
        type: def.id,
        name: isWarden ? `${def.name.toUpperCase()} WARDEN` : def.name.toUpperCase(),
        isWarden,
        behavior: isWarden ? 'hostile' : def.behavior,
        provoked: false,
        level,
        radius: isWarden ? Math.round(def.radius * 1.45) : def.radius,
        hp: maxHp,
        maxHp,
        damage,
        xpReward,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        angle: rand(0, Math.PI * 2),
        homeX: pos.x,
        homeY: pos.y,
        patrolAngle: rand(0, Math.PI * 2),
        patrolRadius: rand(120, 290),
        lastFireAt: 0,
        color: def.color,
        colorInt: def.colorInt
      };
      this.enemies.set(id, enemy);
      return enemy;
    }

    spawnDrop(itemId, qty, x, y) {
      const def = this.SP.ITEMS[itemId];
      if (!def) return null;
      const id = this.nextId++;
      const ang = rand(0, Math.PI * 2);
      const spd = rand(45, 110);
      const drop = {
        id,
        itemId,
        qty: Math.max(1, qty || 1),
        name: def.name,
        color: def.color,
        colorInt: def.colorInt,
        radius: 13,
        x: clamp(x, 60, this.W - 60),
        y: clamp(y, 60, this.H - 60),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 90
      };
      this.drops.set(id, drop);
      return drop;
    }

    getCargoUsed() {
      return Object.values(this.player.inventory).reduce((sum, n) => sum + (Number(n) || 0), 0);
    }

    getCargoMax() {
      return this.SP.UPGRADES.cargo.levels[this.player.cargoLevel].capacity;
    }

    getSellBonusMult() {
      return 1 + this.SP.UPGRADES.extractor.levels[this.player.extractorLevel].sellBonusPct;
    }

    getPlayerDmgMult() {
      return 1 + Math.max(0, this.player.level - 1) * this.SP.LEVELING.dmgPctPerLevel;
    }

    getCargoValue() {
      const mult = this.getSellBonusMult();
      let total = 0;
      for (const [itemId, qty] of Object.entries(this.player.inventory)) {
        const def = this.SP.ITEMS[itemId];
        if (def && qty > 0) {
          total += Math.round(def.value * mult) * qty;
        }
      }
      return total;
    }

    isNearStation() {
      return Math.hypot(this.player.x - this.station.x, this.player.y - this.station.y) <= this.station.dockRadius;
    }

    isInSafeZone(x, y) {
      return Math.hypot(x - this.station.x, y - this.station.y) <= this.station.safeZoneRadius;
    }

    getNearestPortal() {
      let best = null;
      let bestDist = this.SP.PORTAL.interactRadius;
      for (const portal of this.currentMap.portals) {
        const d = Math.hypot(this.player.x - portal.x, this.player.y - portal.y);
        if (d <= bestDist) {
          bestDist = d;
          best = portal;
        }
      }
      return best;
    }

    setInput(input) {
      if (!input || typeof input !== 'object') return;
      this.player.input.ax = clamp(Number(input.ax) || 0, -1, 1);
      this.player.input.ay = clamp(Number(input.ay) || 0, -1, 1);
      this.player.input.angle = Number(input.angle) || 0;
      this.player.input.firing = Boolean(input.firing);
    }

    addInventoryItem(itemId, qty, x, y, source) {
      const used = this.getCargoUsed();
      const max = this.getCargoMax();
      const space = Math.max(0, max - used);
      if (space <= 0) {
        if (this.cargoFullWarnTimer <= 0) {
          this.cargoFullWarnTimer = 2.2;
          this.events.push({ type: 'spCargoFull', x, y });
        }
        return 0;
      }
      const added = Math.min(qty, space);
      this.player.inventory[itemId] = (this.player.inventory[itemId] || 0) + added;
      const def = this.SP.ITEMS[itemId];
      this.events.push({
        type: 'spPickup',
        itemId,
        name: def ? def.name : itemId,
        color: def ? def.color : '#ffd23f',
        colorInt: def ? def.colorInt : 0xffd23f,
        qty: added,
        source,
        x,
        y
      });
      return added;
    }

    grantXp(amount, x, y) {
      const p = this.player;
      const maxLv = this.SP.LEVELING.maxLevel;
      if (p.level >= maxLv) return;
      p.xp += amount;
      this.events.push({ type: 'spXp', amount, x, y });

      let leveled = false;
      while (p.level < maxLv) {
        const needed = this.CONFIG.getXpForLevel(p.level);
        if (p.xp >= needed) {
          p.xp -= needed;
          p.level += 1;
          const oldMax = p.maxHp;
          p.maxHp = this.getLevelMaxHp(p.level, p.hullLevel);
          p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - oldMax) + 25);
          leveled = true;
          this.events.push({
            type: 'spLevelUp',
            level: p.level,
            maxHp: p.maxHp,
            x: p.x,
            y: p.y
          });
        } else {
          break;
        }
      }
      if (leveled) this.save();
    }

    firePlayerWeapon() {
      const p = this.player;
      const lv = p.weaponLevels[p.weapon] || 1;
      const stats = this.CONFIG.getWeaponStats(p.weapon, lv);
      if (this.nowMs - p.lastFireAt < stats.fireRateMs) return;
      p.lastFireAt = this.nowMs;

      const dmgMult = this.getPlayerDmgMult();
      const pellets = stats.pellets || 1;
      const perpX = -Math.sin(p.angle);
      const perpY = Math.cos(p.angle);

      for (let i = 0; i < pellets; i++) {
        const spreadOffset = pellets > 1
          ? ((i / (pellets - 1)) - 0.5) * stats.spread * 2
          : (Math.random() - 0.5) * stats.spread;
        const shotAngle = p.angle + spreadOffset;
        const sideOffset = stats.parallelOffset
          ? ((i === 0 ? -1 : 1) * stats.parallelOffset)
          : 0;
        const sx = p.x + Math.cos(p.angle) * 22 + perpX * sideOffset;
        const sy = p.y + Math.sin(p.angle) * 22 + perpY * sideOffset;
        const id = this.nextId++;

        this.projectiles.set(id, {
          id,
          owner: 'player',
          weaponId: stats.id,
          x: sx,
          y: sy,
          vx: Math.cos(shotAngle) * stats.projectileSpeed,
          vy: Math.sin(shotAngle) * stats.projectileSpeed,
          angle: shotAngle,
          radius: stats.projectileRadius,
          damage: Math.round(stats.damage * dmgMult),
          splashRadius: stats.splashRadius || 0,
          splashDamage: Math.round((stats.splashDamage || 0) * dmgMult),
          knockback: stats.knockback || 0,
          colorInt: stats.colorInt,
          life: 0,
          maxLife: stats.lifetimeMs / 1000
        });
      }

      this.events.push({
        type: 'shoot',
        x: p.x + Math.cos(p.angle) * 22,
        y: p.y + Math.sin(p.angle) * 22,
        colorInt: stats.colorInt
      });
    }

    damagePlayer(amount, cause) {
      const p = this.player;
      if (!p.alive) return;
      if (this.nowMs < p.invulnUntil) return;
      if (this.isNearStation()) return; // Docking bay is completely safe

      let remaining = Math.round(amount);
      if (p.shield > 0 && remaining > 0) {
        const absorbed = Math.min(p.shield, remaining);
        p.shield = Math.max(0, p.shield - absorbed);
        p.lastShieldHitAt = this.nowMs;
        remaining -= absorbed;
        this.events.push({
          type: 'spShieldHit',
          playerId: p.id,
          absorbed: Math.round(absorbed),
          x: p.x,
          y: p.y
        });
        if (p.shield <= 0) {
          this.events.push({
            type: 'spShieldBreak',
            playerId: p.id,
            x: p.x,
            y: p.y
          });
        }
      }

      if (remaining <= 0) return;

      p.hp = Math.max(0, p.hp - remaining);
      p.lastDamageAt = this.nowMs;

      if (p.hp <= 0) {
        const lostCargo = this.getCargoUsed();
        p.alive = false;
        p.inventory = {};
        this.deathStats = {
          cause,
          lostCargo,
          level: p.level,
          moneyKept: p.money,
          kills: p.kills
        };
        this.save();
        this.events.push({
          type: 'playerKilled',
          victimId: p.id,
          victimName: p.name,
          cause,
          finalScore: p.money,
          finalKills: p.kills,
          lostCargo,
          level: p.level,
          x: p.x,
          y: p.y,
          colorInt: 0xff5268
        });
      }
    }

    damageEnemy(enemy, amount, knockX = 0, knockY = 0) {
      enemy.hp -= amount;
      enemy.vx += knockX;
      enemy.vy += knockY;
      if (enemy.behavior === 'passive' && !enemy.provoked) {
        enemy.provoked = true;
      }

      if (enemy.hp <= 0) {
        this.enemies.delete(enemy.id);
        this.player.kills += 1;
        this.grantXp(enemy.xpReward, enemy.x, enemy.y);

        const def = this.SP.ENEMIES[enemy.type];
        if (def && def.drops.length > 0) {
          const primaryDrop = def.drops[Math.floor(Math.random() * def.drops.length)];
          this.spawnDrop(primaryDrop, enemy.isWarden ? 3 : (Math.random() < 0.35 ? 2 : 1), enemy.x, enemy.y);
        }
        // Sector Wardens also drop a rare Quantum Cell and bonus local ore
        if (enemy.isWarden) {
          this.spawnDrop('quantum_cell', 1, enemy.x + 18, enemy.y - 12);
          const bonusMineral = this.currentMap.minerals[this.currentMap.minerals.length - 1].type;
          this.spawnMineral({ type: bonusMineral, size: 'large', x: enemy.x - 20, y: enemy.y + 14 });
        }

        this.events.push({
          type: 'enemyKilled',
          name: enemy.name,
          isWarden: enemy.isWarden,
          xp: enemy.xpReward,
          x: enemy.x,
          y: enemy.y,
          colorInt: enemy.colorInt
        });
        this.events.push({
          type: 'explosion',
          x: enemy.x,
          y: enemy.y,
          colorInt: enemy.colorInt
        });
      }
    }

    update(dt) {
      this.events = [];
      this.nowMs += dt * 1000;
      if (this.cargoFullWarnTimer > 0) this.cargoFullWarnTimer -= dt;
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 12) {
        this.autoSaveTimer = 0;
        this.save();
      }

      const p = this.player;
      if (p.alive) {
        const speedMult = this.getEffectiveSpeedMult();
        const accel = this.CONFIG.SHIP.ACCEL * speedMult;
        const maxSpeed = this.CONFIG.SHIP.MAX_SPEED * speedMult;

        let ax = p.input.ax;
        let ay = p.input.ay;
        const mag = Math.hypot(ax, ay);
        if (mag > 1) {
          ax /= mag;
          ay /= mag;
        }

        p.vx += ax * accel * dt;
        p.vy += ay * accel * dt;
        p.vx *= Math.pow(this.CONFIG.SHIP.DRAG, dt * 60);
        p.vy *= Math.pow(this.CONFIG.SHIP.DRAG, dt * 60);

        const spd = Math.hypot(p.vx, p.vy);
        if (spd > maxSpeed) {
          p.vx = (p.vx / spd) * maxSpeed;
          p.vy = (p.vy / spd) * maxSpeed;
        }

        p.x = clamp(p.x + p.vx * dt, 30, this.W - 30);
        p.y = clamp(p.y + p.vy * dt, 30, this.H - 30);
        p.angle = p.input.angle;

        // Docking bay gentle auto-repair
        const nearStation = this.isNearStation();
        if (nearStation && p.hp < p.maxHp) {
          this.healEmitAccum += this.SP.STATION.healPerSec * dt;
          if (this.healEmitAccum >= 1) {
            const gain = Math.floor(this.healEmitAccum);
            this.healEmitAccum -= gain;
            p.hp = Math.min(p.maxHp, p.hp + gain);
          }
        }

        // Automatic per-second shield regeneration (faster while docked!)
        if (p.shield < p.maxShield) {
          const regenPerSec = this.getShieldRegenPerSec();
          if (nearStation) {
            p.shield = Math.min(p.maxShield, p.shield + regenPerSec * this.SP.SHIELD.STATION_REGEN_MULT * dt);
          } else if (this.nowMs - p.lastShieldHitAt >= this.SP.SHIELD.REGEN_DELAY_MS) {
            p.shield = Math.min(p.maxShield, p.shield + regenPerSec * dt);
          }
        }

        if (p.input.firing) {
          this.firePlayerWeapon();
        }
      }

      // Magnet & Mineral drift/pickup
      const magCfg = this.CONFIG.TOOLS.magnet.levels[p.magnetLevel] || { radius: 0, pullSpeed: 0 };
      const cargoFree = this.getCargoUsed() < this.getCargoMax();

      for (const m of this.minerals.values()) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.angle += m.spin * dt;
        m.vx *= Math.pow(0.985, dt * 60);
        m.vy *= Math.pow(0.985, dt * 60);
        if (m.x < 50 || m.x > this.W - 50) m.vx *= -1;
        if (m.y < 50 || m.y > this.H - 50) m.vy *= -1;

        if (p.alive) {
          const dx = p.x - m.x;
          const dy = p.y - m.y;
          const d = Math.hypot(dx, dy);
          if (cargoFree && magCfg.radius > 0 && d > 1 && d < magCfg.radius + m.radius) {
            const pull = magCfg.pullSpeed * (1 - d / (magCfg.radius + m.radius) * 0.45);
            m.vx += (dx / d) * pull * dt * 5;
            m.vy += (dy / d) * pull * dt * 5;
          }
          if (d <= this.CONFIG.SHIP.PICKUP_RADIUS + m.radius) {
            const added = this.addInventoryItem(m.type, m.qty, m.x, m.y, 'mineral');
            if (added > 0) {
              this.minerals.delete(m.id);
            }
          }
        }
      }

      // Drops drift, expire & magnet pickup
      for (const dr of this.drops.values()) {
        dr.life += dt;
        if (dr.life >= dr.maxLife) {
          this.drops.delete(dr.id);
          continue;
        }
        dr.x = clamp(dr.x + dr.vx * dt, 40, this.W - 40);
        dr.y = clamp(dr.y + dr.vy * dt, 40, this.H - 40);
        dr.vx *= Math.pow(0.94, dt * 60);
        dr.vy *= Math.pow(0.94, dt * 60);

        if (p.alive) {
          const dx = p.x - dr.x;
          const dy = p.y - dr.y;
          const d = Math.hypot(dx, dy);
          if (cargoFree && magCfg.radius > 0 && d > 1 && d < magCfg.radius + dr.radius + 14) {
            const pull = magCfg.pullSpeed * 1.1;
            dr.vx += (dx / d) * pull * dt * 5;
            dr.vy += (dy / d) * pull * dt * 5;
          }
          if (d <= this.CONFIG.SHIP.PICKUP_RADIUS + dr.radius) {
            const added = this.addInventoryItem(dr.itemId, dr.qty, dr.x, dr.y, 'drop');
            if (added > 0) {
              this.drops.delete(dr.id);
            }
          }
        }
      }

      // Asteroids drift & bounce outside safe zone
      for (const a of this.asteroids.values()) {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.angle += a.spin * dt;
        if (a.x < -a.radius) a.x = this.W + a.radius;
        else if (a.x > this.W + a.radius) a.x = -a.radius;
        if (a.y < -a.radius) a.y = this.H + a.radius;
        else if (a.y > this.H + a.radius) a.y = -a.radius;

        const sd = Math.hypot(a.x - this.station.x, a.y - this.station.y);
        if (sd < this.station.safeZoneRadius + a.radius && sd > 0.1) {
          const nx = (a.x - this.station.x) / sd;
          const ny = (a.y - this.station.y) / sd;
          a.x = this.station.x + nx * (this.station.safeZoneRadius + a.radius + 2);
          a.y = this.station.y + ny * (this.station.safeZoneRadius + a.radius + 2);
          const dot = a.vx * nx + a.vy * ny;
          if (dot < 0) {
            a.vx -= 2 * dot * nx;
            a.vy -= 2 * dot * ny;
          }
        }

        if (p.alive) {
          const dx = p.x - a.x;
          const dy = p.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d < this.CONFIG.SHIP.RADIUS + a.radius) {
            const sizeDef = this.CONFIG.ASTEROID_SIZES[a.size];
            const nx = d > 0.1 ? dx / d : 1;
            const ny = d > 0.1 ? dy / d : 0;
            p.x = a.x + nx * (this.CONFIG.SHIP.RADIUS + a.radius + 4);
            p.y = a.y + ny * (this.CONFIG.SHIP.RADIUS + a.radius + 4);
            p.vx += nx * 240;
            p.vy += ny * 240;
            this.events.push({
              type: 'asteroidDrain',
              playerId: p.id,
              drained: 0,
              damage: sizeDef.impactDamage,
              x: p.x,
              y: p.y
            });
            this.damagePlayer(sizeDef.impactDamage, `Crushed by ${sizeDef.label} Asteroid`);
            p.invulnUntil = this.nowMs + 750;
          }
        }
      }

      // Enemies patrol / aggro / fire (never enter station safe zone)
      for (const e of this.enemies.values()) {
        const def = this.SP.ENEMIES[e.type];
        const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
        const playerSafe = !p.alive || this.isInSafeZone(p.x, p.y);
        const isHostile = e.behavior === 'hostile' || e.provoked;

        let targetX = e.homeX + Math.cos(e.patrolAngle) * e.patrolRadius;
        let targetY = e.homeY + Math.sin(e.patrolAngle) * e.patrolRadius;
        let moveSpeed = def.baseSpeed;
        let shouldFire = false;

        if (isHostile && !playerSafe && distToPlayer <= def.aggroRadius + (e.provoked ? 220 : 0)) {
          moveSpeed = def.chaseSpeed;
          const angToPlayer = Math.atan2(p.y - e.y, p.x - e.x);
          e.angle = angToPlayer;
          if (distToPlayer > def.attackRange * 0.72) {
            targetX = p.x;
            targetY = p.y;
          } else {
            // Orbit smoothly at firing range
            targetX = p.x + Math.cos(angToPlayer + Math.PI * 0.55) * def.attackRange * 0.65;
            targetY = p.y + Math.sin(angToPlayer + Math.PI * 0.55) * def.attackRange * 0.65;
          }
          if (distToPlayer <= def.attackRange) shouldFire = true;
        } else {
          e.patrolAngle += dt * 0.35;
          if (e.provoked && playerSafe) {
            e.provoked = false; // Calms down if pilot escapes to base
          }
          e.angle = Math.atan2(targetY - e.y, targetX - e.x);
        }

        const dx = targetX - e.x;
        const dy = targetY - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          e.vx += (dx / dist) * moveSpeed * dt * 3.5;
          e.vy += (dy / dist) * moveSpeed * dt * 3.5;
        }
        e.vx *= Math.pow(0.9, dt * 60);
        e.vy *= Math.pow(0.9, dt * 60);
        const es = Math.hypot(e.vx, e.vy);
        if (es > moveSpeed) {
          e.vx = (e.vx / es) * moveSpeed;
          e.vy = (e.vy / es) * moveSpeed;
        }
        e.x = clamp(e.x + e.vx * dt, 60, this.W - 60);
        e.y = clamp(e.y + e.vy * dt, 60, this.H - 60);

        // Keep enemies strictly out of the ISS Base safe zone
        const sd = Math.hypot(e.x - this.station.x, e.y - this.station.y);
        if (sd < this.station.safeZoneRadius + e.radius && sd > 0.1) {
          const nx = (e.x - this.station.x) / sd;
          const ny = (e.y - this.station.y) / sd;
          e.x = this.station.x + nx * (this.station.safeZoneRadius + e.radius + 2);
          e.y = this.station.y + ny * (this.station.safeZoneRadius + e.radius + 2);
        }

        if (shouldFire && this.nowMs - e.lastFireAt >= def.fireRateMs) {
          e.lastFireAt = this.nowMs;
          const pellets = def.pellets || 1;
          const spread = def.spread || 0;
          for (let i = 0; i < pellets; i++) {
            const angOff = pellets > 1 ? ((i / (pellets - 1)) - 0.5) * spread * 2 : 0;
            const shotAng = Math.atan2(p.y - e.y, p.x - e.x) + angOff;
            const id = this.nextId++;
            this.projectiles.set(id, {
              id,
              owner: 'enemy',
              weaponId: 'enemy',
              x: e.x + Math.cos(shotAng) * (e.radius + 4),
              y: e.y + Math.sin(shotAng) * (e.radius + 4),
              vx: Math.cos(shotAng) * def.projSpeed,
              vy: Math.sin(shotAng) * def.projSpeed,
              angle: shotAng,
              radius: e.isWarden ? 6 : 4,
              damage: e.damage,
              colorInt: def.projColorInt,
              sourceName: e.name,
              life: 0,
              maxLife: 1.5
            });
          }
        }
      }

      // Projectiles update & collisions
      const extractorMult = this.SP.UPGRADES.extractor.levels[p.extractorLevel].asteroidDmgMult;
      for (const pr of this.projectiles.values()) {
        pr.life += dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.life >= pr.maxLife || pr.x < 0 || pr.x > this.W || pr.y < 0 || pr.y > this.H) {
          this.projectiles.delete(pr.id);
          continue;
        }

        // Enemy projectiles vanish if they enter the station docking shield
        if (pr.owner === 'enemy' && this.isInSafeZone(pr.x, pr.y)) {
          this.projectiles.delete(pr.id);
          continue;
        }

        let consumed = false;
        if (pr.owner === 'player') {
          for (const e of this.enemies.values()) {
            if (Math.hypot(pr.x - e.x, pr.y - e.y) <= e.radius + pr.radius) {
              const kb = pr.knockback || 0;
              this.damageEnemy(e, pr.damage, Math.cos(pr.angle) * kb * 0.4, Math.sin(pr.angle) * kb * 0.4);
              this.events.push({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
              if (pr.splashRadius > 0) {
                for (const oe of this.enemies.values()) {
                  if (oe.id !== e.id && Math.hypot(pr.x - oe.x, pr.y - oe.y) <= pr.splashRadius + oe.radius) {
                    this.damageEnemy(oe, pr.splashDamage || Math.round(pr.damage * 0.4));
                  }
                }
              }
              consumed = true;
              break;
            }
          }
          if (!consumed) {
            for (const a of this.asteroids.values()) {
              if (Math.hypot(pr.x - a.x, pr.y - a.y) <= a.radius + pr.radius) {
                a.hp -= Math.round(pr.damage * extractorMult);
                this.events.push({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
                if (a.hp <= 0) {
                  this.asteroids.delete(a.id);
                  this.events.push({ type: 'explosion', x: a.x, y: a.y, colorInt: 0xffb84d });
                  const drops = a.size === 'large' ? 4 : a.size === 'medium' ? 3 : 2;
                  for (let i = 0; i < drops; i++) {
                    const pick = pickWeighted(this.currentMap.minerals).type;
                    this.spawnMineral({
                      type: pick,
                      size: a.size === 'large' && i === 0 ? 'large' : 'medium',
                      x: a.x + rand(-24, 24),
                      y: a.y + rand(-24, 24),
                      vx: rand(-75, 75),
                      vy: rand(-75, 75)
                    });
                  }
                  this.grantXp(a.size === 'large' ? 28 : a.size === 'medium' ? 16 : 9, a.x, a.y);
                }
                consumed = true;
                break;
              }
            }
          }
        } else if (pr.owner === 'enemy' && p.alive) {
          if (Math.hypot(pr.x - p.x, pr.y - p.y) <= this.CONFIG.SHIP.RADIUS + pr.radius) {
            this.events.push({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: 0 });
            this.damagePlayer(pr.damage, `Destroyed by ${pr.sourceName || 'Alien Construct'}`);
            consumed = true;
          }
        }

        if (consumed) this.projectiles.delete(pr.id);
      }

      // Respawn minerals, asteroids, and patrolling enemies smoothly
      while (this.minerals.size < this.SP.MAX_MINERALS) this.spawnMineral();
      while (this.asteroids.size < this.currentMap.asteroidCount) this.spawnAsteroid();
      this.enemyRespawnTimer += dt;
      if (this.enemyRespawnTimer >= 4.5) {
        this.enemyRespawnTimer = 0;
        if (this.enemies.size < this.currentMap.enemyCount + 1) {
          const hasWarden = Array.from(this.enemies.values()).some((e) => e.isWarden);
          this.spawnEnemy({ isWarden: !hasWarden });
        }
      }
    }

    // ==================== PLAYER ACTIONS ====================

    sellItem(itemId, qty = null) {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to sell' };
      const have = this.player.inventory[itemId] || 0;
      if (have <= 0) return { ok: false, reason: 'None in cargo' };
      const def = this.SP.ITEMS[itemId];
      if (!def) return { ok: false, reason: 'Unknown item' };
      const count = qty === null ? have : Math.min(have, Math.max(1, Math.floor(qty)));
      const unitPrice = Math.round(def.value * this.getSellBonusMult());
      const earned = unitPrice * count;

      this.player.inventory[itemId] = have - count;
      if (this.player.inventory[itemId] <= 0) delete this.player.inventory[itemId];
      this.player.money += earned;
      this.save();
      this.events.push({ type: 'spSell', amount: earned, count, label: def.name, x: this.player.x, y: this.player.y });
      return { ok: true, earned, count };
    }

    sellAllCargo() {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to sell' };
      let totalCount = 0;
      let totalEarned = 0;
      const mult = this.getSellBonusMult();
      for (const [itemId, qty] of Object.entries(this.player.inventory)) {
        const def = this.SP.ITEMS[itemId];
        if (!def || qty <= 0) continue;
        totalCount += qty;
        totalEarned += Math.round(def.value * mult) * qty;
      }
      if (totalCount === 0) return { ok: false, reason: 'Cargo hold is empty' };
      this.player.inventory = {};
      this.player.money += totalEarned;
      this.save();
      this.events.push({ type: 'spSell', amount: totalEarned, count: totalCount, label: 'CARGO', x: this.player.x, y: this.player.y });
      return { ok: true, earned: totalEarned, count: totalCount };
    }

    stationRepair() {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base first' };
      const needHp = this.player.hp < this.player.maxHp;
      const needShield = this.player.shield < this.player.maxShield;
      if (!needHp && !needShield) return { ok: false, reason: 'Hull & shield already at 100%' };
      const amount = this.player.maxHp - this.player.hp;
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.events.push({ type: 'heal', playerId: this.player.id, amount, x: this.player.x, y: this.player.y });
      return { ok: true, amount };
    }

    buyRepair() {
      const p = this.player;
      const wait = Math.max(0, this.CONFIG.SHIP.REPAIR_NO_DAMAGE_MS - (this.nowMs - p.lastDamageAt));
      if (wait > 0 && p.lastDamageAt > 0) return { ok: false, reason: `Wait ${(wait / 1000).toFixed(1)}s out of combat` };
      const stats = this.CONFIG.getRepairStats(p.hp, p.maxHp);
      if (stats.healAmount <= 0) return { ok: false, reason: 'Hull already at 100%' };
      if (p.money < stats.cost) return { ok: false, reason: `Need $${stats.cost}` };
      p.money -= stats.cost;
      p.hp = Math.min(p.maxHp, p.hp + stats.healAmount);
      this.save();
      this.events.push({ type: 'heal', playerId: p.id, amount: stats.healAmount, x: p.x, y: p.y });
      return { ok: true, amount: stats.healAmount, cost: stats.cost };
    }

    buyHullUpgrade() {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base' };
      const p = this.player;
      if (p.hullLevel >= this.CONFIG.SHIP.HP_UPGRADE_MAX_LEVEL) return { ok: false, reason: 'Max hull level' };
      const cost = this.CONFIG.getHullUpgradeCost(p.hullLevel);
      if (p.money < cost) return { ok: false, reason: `Need $${cost}` };
      p.money -= cost;
      p.hullLevel += 1;
      p.maxHp = this.getLevelMaxHp(p.level, p.hullLevel);
      p.hp = Math.min(p.maxHp, p.hp + this.CONFIG.SHIP.HP_UPGRADE_STEP);
      this.save();
      this.events.push({ type: 'hullUpgrade', playerId: p.id, maxHp: p.maxHp, x: p.x, y: p.y });
      return { ok: true, maxHp: p.maxHp };
    }

    buyToolUpgrade(toolKey, playerField, eventLabel) {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base' };
      const p = this.player;
      const levels = toolKey === 'magnet'
        ? this.CONFIG.TOOLS.magnet.levels
        : this.SP.UPGRADES[toolKey].levels;
      const next = levels[p[playerField] + 1];
      if (!next) return { ok: false, reason: 'Already maxed' };
      if (p.money < next.price) return { ok: false, reason: `Need $${next.price}` };
      p.money -= next.price;
      p[playerField] += 1;
      this.save();
      this.events.push({
        type: toolKey === 'magnet' ? 'magnetUpgrade' : 'spUpgrade',
        playerId: p.id,
        label: eventLabel,
        level: p[playerField],
        x: p.x,
        y: p.y
      });
      return { ok: true, level: p[playerField] };
    }

    buyMagnetUpgrade() { return this.buyToolUpgrade('magnet', 'magnetLevel', 'ORE MAGNET'); }
    buySpeedUpgrade() { return this.buyToolUpgrade('speed', 'speedLevel', 'THRUSTERS'); }
    buyCargoUpgrade() { return this.buyToolUpgrade('cargo', 'cargoLevel', 'CARGO HOLD'); }
    buyExtractorUpgrade() { return this.buyToolUpgrade('extractor', 'extractorLevel', 'EXTRACTOR'); }
    buyShieldRegenUpgrade() { return this.buyToolUpgrade('shieldRegen', 'shieldRegenLevel', 'SHIELD REGEN'); }

    buyShip(shipId) {
      const p = this.player;
      const ship = this.SP.SHIPS[shipId];
      if (!ship) return { ok: false, reason: 'Unknown ship class' };
      if (p.ownedShips.includes(shipId)) {
        const oldMax = p.maxHp || 1;
        const hpRatio = Math.min(1, p.hp / oldMax);
        p.shipId = shipId;
        p.maxHp = this.getLevelMaxHp(p.level, p.hullLevel, shipId);
        p.hp = Math.min(p.maxHp, Math.max(1, Math.round(p.maxHp * hpRatio)));
        p.maxShield = this.getMaxShield(shipId);
        p.shield = p.maxShield;
        this.save();
        this.events.push({ type: 'spShipEquip', playerId: p.id, label: ship.name.toUpperCase(), x: p.x, y: p.y });
        return { ok: true, equipped: shipId };
      }
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to buy ships' };
      if (p.money < ship.price) return { ok: false, reason: `Need $${ship.price}` };
      p.money -= ship.price;
      p.ownedShips.push(shipId);
      p.shipId = shipId;
      p.maxHp = this.getLevelMaxHp(p.level, p.hullLevel, shipId);
      p.hp = p.maxHp;
      p.maxShield = this.getMaxShield(shipId);
      p.shield = p.maxShield;
      this.save();
      this.events.push({ type: 'spShipEquip', playerId: p.id, label: ship.name.toUpperCase(), x: p.x, y: p.y });
      return { ok: true, equipped: shipId };
    }

    buyWeapon(weaponId) {
      const p = this.player;
      const w = this.allWeapons[weaponId];
      if (!w) return { ok: false, reason: 'Unknown weapon' };
      if (p.ownedWeapons.includes(weaponId)) {
        p.weapon = weaponId;
        this.save();
        return { ok: true, equipped: weaponId };
      }
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to buy' };
      if (p.money < w.price) return { ok: false, reason: `Need $${w.price}` };
      p.money -= w.price;
      p.ownedWeapons.push(weaponId);
      p.weaponLevels[weaponId] = 1;
      p.weapon = weaponId;
      this.save();
      this.events.push({ type: 'shopBuy', playerId: p.id, label: w.name.toUpperCase(), x: p.x, y: p.y });
      return { ok: true, equipped: weaponId };
    }

    upgradeWeapon(weaponId) {
      const p = this.player;
      const w = this.allWeapons[weaponId];
      if (!w || !p.ownedWeapons.includes(weaponId)) return { ok: false, reason: 'Weapon not owned' };
      const curLv = p.weaponLevels[weaponId] || 1;
      const stats = this.CONFIG.getWeaponStats(weaponId, curLv);
      if (!stats.nextUpgradeCost) return { ok: false, reason: 'Already MAX level' };
      if (p.money < stats.nextUpgradeCost) return { ok: false, reason: `Need $${stats.nextUpgradeCost}` };
      p.money -= stats.nextUpgradeCost;
      const newLv = curLv + 1;
      p.weaponLevels[weaponId] = newLv;
      const newStats = this.CONFIG.getWeaponStats(weaponId, newLv);
      this.save();
      this.events.push({
        type: 'weaponUpgrade',
        playerId: p.id,
        label: w.name.toUpperCase(),
        level: newLv,
        dps: newStats.dps,
        colorInt: w.colorInt,
        x: p.x,
        y: p.y
      });
      return { ok: true, level: newLv, dps: newStats.dps };
    }

    warpThroughPortal(portalId = null) {
      const portal = portalId
        ? this.currentMap.portals.find((pt) => pt.id === portalId)
        : this.getNearestPortal();
      if (!portal) return { ok: false, reason: 'Move closer to a warp portal' };
      if (Math.hypot(this.player.x - portal.x, this.player.y - portal.y) > this.SP.PORTAL.interactRadius) {
        return { ok: false, reason: 'Too far from warp portal' };
      }

      const fromMapId = this.currentMap.id;
      const targetMap = this.getMapDef(portal.targetMapId);
      this.loadMap(targetMap.id, { arrivalFromMapId: fromMapId, spawnNearStation: false });
      this.save();
      this.events.push({
        type: 'spWarp',
        mapId: targetMap.id,
        mapName: targetMap.name,
        index: targetMap.index,
        colorInt: targetMap.accentInt,
        x: this.player.x,
        y: this.player.y
      });
      return { ok: true, mapId: targetMap.id, map: targetMap };
    }

    respawnAtBase() {
      const p = this.player;
      p.alive = true;
      p.maxHp = this.getLevelMaxHp(p.level, p.hullLevel, p.shipId);
      p.hp = p.maxHp;
      p.maxShield = this.getMaxShield(p.shipId);
      p.shield = p.maxShield;
      p.x = this.station.x;
      p.y = this.station.y + this.station.dockRadius - 32;
      p.vx = 0;
      p.vy = 0;
      p.invulnUntil = this.nowMs + 1800;
      this.deathStats = null;
      this.save();
    }

    getSnapshot() {
      const p = this.player;
      const ship = this.getShipDef(p.shipId);
      const magCfg = this.CONFIG.TOOLS.magnet.levels[p.magnetLevel] || { radius: 0 };
      const damageWait = p.lastDamageAt > 0
        ? Math.max(0, this.CONFIG.SHIP.REPAIR_NO_DAMAGE_MS - (this.nowMs - p.lastDamageAt))
        : 0;
      const shieldRegenDelayMs = Math.max(0, this.SP.SHIELD.REGEN_DELAY_MS - (this.nowMs - p.lastShieldHitAt));
      const shieldRegenPerSec = this.getShieldRegenPerSec();
      const nearStation = this.isNearStation();
      const nearPortal = this.getNearestPortal();
      const xpToNext = this.CONFIG.getXpForLevel(p.level);

      const selfSnap = {
        id: p.id,
        name: p.name,
        colorId: p.colorId,
        shipId: p.shipId,
        shipScale: ship.scale,
        ownedShips: p.ownedShips.slice(),
        isBot: false,
        alive: p.alive,
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        angle: p.angle,
        hp: p.hp,
        maxHp: p.maxHp,
        shield: Math.round(p.shield),
        maxShield: p.maxShield,
        shieldRegenPerSec,
        shieldRegenLevel: p.shieldRegenLevel,
        shieldRegenDelayMs,
        money: p.money,
        kills: p.kills,
        hullLevel: p.hullLevel,
        magnetLevel: p.magnetLevel,
        magnetRadius: magCfg.radius,
        speedLevel: p.speedLevel,
        cargoLevel: p.cargoLevel,
        extractorLevel: p.extractorLevel,
        weapon: p.weapon,
        ownedWeapons: p.ownedWeapons.slice(),
        weaponLevels: { ...p.weaponLevels },
        damageCooldownMs: damageWait,
        invuln: this.nowMs < p.invulnUntil,
        shieldActive: false,
        shieldEligible: false,
        shieldCooldownMs: 0,
        shieldThreshold: 0
      };

      return {
        mode: 'singleplayer',
        worldWidth: this.W,
        worldHeight: this.H,
        self: selfSnap,
        players: p.alive ? [selfSnap] : [],
        minimapShips: [],
        leaderboard: [],
        minerals: Array.from(this.minerals.values()),
        asteroids: Array.from(this.asteroids.values()),
        projectiles: Array.from(this.projectiles.values()),
        enemies: Array.from(this.enemies.values()),
        drops: Array.from(this.drops.values()),
        station: this.station,
        portals: this.currentMap.portals.map((pt) => ({
          ...pt,
          recommendedLevel: this.getMapDef(pt.targetMapId).recommendedLevel,
          targetName: this.getMapDef(pt.targetMapId).name
        })),
        events: this.events,
        singleplayer: {
          map: this.currentMap,
          shipName: ship.name,
          effectiveSpeedPct: Math.round(this.getEffectiveSpeedMult() * 100),
          shield: Math.round(p.shield),
          maxShield: p.maxShield,
          shieldRegenPerSec,
          shieldRegenDelayMs,
          level: p.level,
          xp: p.xp,
          xpToNext,
          dmgBonusPct: Math.round((this.getPlayerDmgMult() - 1) * 100),
          cargoUsed: this.getCargoUsed(),
          cargoMax: this.getCargoMax(),
          cargoValue: this.getCargoValue(),
          sellBonusPct: Math.round((this.getSellBonusMult() - 1) * 100),
          inventory: { ...p.inventory },
          nearStation,
          nearPortal: nearPortal ? {
            ...nearPortal,
            recommendedLevel: this.getMapDef(nearPortal.targetMapId).recommendedLevel,
            targetName: this.getMapDef(nearPortal.targetMapId).name
          } : null,
          unlockedMaps: p.unlockedMaps.slice(),
          deathStats: this.deathStats
        }
      };
    }
  }

  const exported = { KosmoSingleplayerWorld, SaveAdapter };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.KosmoSingleplayerWorld = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
