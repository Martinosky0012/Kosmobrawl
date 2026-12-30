(function (root) {
  const SAVE_KEY = 'kosmobrawl_sp_save_v1';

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
      this.anomalies = new Map();
      this.bossArena = null;

      this.nextId = 1;
      this.enemyRespawnTimer = 0;
      this.cargoFullWarnTimer = 0;
      this.autoSaveTimer = 0;
      this.healEmitAccum = 0;
      this.anomalyTimer = (this.SP.ANOMALIES && this.SP.ANOMALIES.firstSpawnDelay) || 22;
      this.comboCount = 0;
      this.comboTimer = 0;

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

    getMilestoneBonuses() {
      const bonus = { sellPct: 0, asteroidDmgPct: 0, dmgPct: 0, flatShield: 0, speedPct: 0, flatCargo: 0, xpPct: 0, flatShieldRegen: 0 };
      const defs = (this.SP && this.SP.MILESTONES) || {};
      const unlocked = (this.player && this.player.unlockedMilestones) || [];
      for (const id of unlocked) {
        const m = defs[id];
        if (!m || !m.bonus) continue;
        for (const [k, v] of Object.entries(m.bonus)) {
          bonus[k] = (bonus[k] || 0) + v;
        }
      }
      return bonus;
    }

    getComboTier() {
      const tiers = (this.SP.COMBO && this.SP.COMBO.tiers) || [{ hits: 0, mult: 1.0, label: '' }];
      let active = tiers[0];
      for (const t of tiers) {
        if (this.comboCount >= t.hits) active = t;
      }
      return active;
    }

    bumpCombo() {
      const windowSec = (this.SP.COMBO && this.SP.COMBO.windowSec) || 9;
      this.comboCount += 1;
      this.comboTimer = windowSec;
    }

    getMilestoneStatValue(statKey) {
      const p = this.player;
      if (statKey === 'kills') return p.kills || 0;
      if (statKey === 'sectorsUnlocked') return (p.unlockedMaps && p.unlockedMaps.length) || 1;
      return (p.stats && p.stats[statKey]) || 0;
    }

    checkMilestones() {
      const defs = (this.SP && this.SP.MILESTONES) || {};
      const p = this.player;
      if (!Array.isArray(p.unlockedMilestones)) p.unlockedMilestones = [];
      let unlockedAny = false;
      for (const [id, m] of Object.entries(defs)) {
        if (p.unlockedMilestones.includes(id)) continue;
        if (this.getMilestoneStatValue(m.stat) >= m.target) {
          p.unlockedMilestones.push(id);
          unlockedAny = true;
          this.events.push({
            type: 'spMilestone',
            id,
            name: m.name,
            perkText: m.perkText,
            x: p.x,
            y: p.y
          });
        }
      }
      if (unlockedAny) {
        const prevMaxSh = p.maxShield;
        p.maxShield = this.getMaxShield(p.shipId);
        if (p.maxShield > prevMaxSh) p.shield = Math.min(p.maxShield, p.shield + (p.maxShield - prevMaxSh));
        this.save();
      }
    }

    getQuantumBagMax() {
      return (this.SP.QUANTUM_BAG && this.SP.QUANTUM_BAG.capacity) || 500;
    }

    getQuantumBagUsed() {
      const bag = (this.player && this.player.quantumBag) || {};
      return Object.values(bag).reduce((s, n) => s + (Number(n) || 0), 0);
    }

    getStationNpc(mapId = this.currentMap ? this.currentMap.id : 'sector_1') {
      const npcs = (this.SP && this.SP.STATION_NPCS) || {};
      return npcs[mapId] || npcs.sector_1 || {
        id: 'bruno',
        archetype: 'tough_cigar_1',
        name: 'Bruno "Ironjaw" Vargas',
        role: 'STATION BROKER',
        accent: '#e07a3d',
        greeting: 'Bring me salvage and ore — I pay in Credits.',
        thanks: 'Clean haul, pilot.'
      };
    }

    buildStationMission(mapDef, seqIndex = 0, forcedKind = null) {
      const idx = mapDef.index || 1;
      const npc = this.getStationNpc(mapDef.id);
      const scale = Math.pow(1.62, idx - 1);
      const seq = Math.max(0, Math.floor(Number(seqIndex) || 0));
      const kindIndex = forcedKind !== null ? ((forcedKind % 3) + 3) % 3 : (seq % 3);
      const tierBump = Math.min(2, Math.floor(seq / 3));
      const maxCargoItems = Math.max(18, this.getCargoMax() - 2);

      const primaryOre = mapDef.minerals[0].type;
      const secondaryOre = mapDef.minerals[mapDef.minerals.length - 1].type;
      const itemName = (id) => (this.SP.ITEMS[id] && this.SP.ITEMS[id].name) || id;
      const itemVal = (id) => (this.SP.ITEMS[id] && this.SP.ITEMS[id].value) || 10;

      const enemyPool = (mapDef.enemies || []).map((e) => e.type).filter((id) => Boolean(this.SP.ENEMIES[id]));
      const pickEnemy = (offset = 0) => {
        if (enemyPool.length === 0) return 'patrol_orb';
        return enemyPool[Math.floor(Math.random() * enemyPool.length) % enemyPool.length] || enemyPool[offset % enemyPool.length];
      };

      const clampItemsToCargo = (reqs) => {
        let total = reqs.reduce((s, r) => s + r.qty, 0);
        while (total > maxCargoItems) {
          // Trim largest item stack first, keeping every requirement >= 1
          let largest = null;
          for (const r of reqs) {
            if (r.qty > 1 && (!largest || r.qty > largest.qty)) largest = r;
          }
          if (!largest) break;
          largest.qty -= 1;
          total -= 1;
        }
        return reqs;
      };

      let title = '';
      let desc = '';
      let killsReq = null;
      let itemsReq = [];
      let killBounty = 0;

      if (kindIndex === 0) {
        // Sequential type 0: Specific enemy hunt + scrap turn-in
        const eType = pickEnemy(0);
        const eDef = this.SP.ENEMIES[eType];
        const scrapId = (eDef && eDef.drops && eDef.drops[0]) || 'rust_scrap';
        const killGoal = 3 + idx + tierBump;
        const scrapQty = 2 + Math.floor(idx / 2) + Math.min(1, tierBump);
        itemsReq = clampItemsToCargo([{ itemId: scrapId, name: itemName(scrapId), qty: scrapQty }]);
        title = `${eDef.name.toUpperCase()} HUNT`;
        desc = `Destroy ${killGoal} ${eDef.name}${killGoal > 1 ? 's' : ''} & deliver ${itemsReq[0].qty} ${itemName(scrapId)}.`;
        killsReq = { enemyType: eType, enemyName: eDef.name, isWarden: false, progress: 0, goal: killGoal };
        killBounty = killGoal * Math.round(28 * scale);
      } else if (kindIndex === 1) {
        // Sequential type 1: Dual ore requisition
        const pQty = 8 + idx * 2 + tierBump * 2;
        const sQty = 3 + idx + tierBump;
        itemsReq = clampItemsToCargo([
          { itemId: primaryOre, name: itemName(primaryOre), qty: pQty },
          { itemId: secondaryOre, name: itemName(secondaryOre), qty: sQty }
        ]);
        title = `${itemName(primaryOre).toUpperCase()} ORDER`;
        desc = `Deliver ${itemsReq[0].qty} ${itemName(primaryOre)} & ${itemsReq[1].qty} ${itemName(secondaryOre)}.`;
      } else {
        // Sequential type 2: High-value combo bounty OR Sector Warden contract (when seq >= 2)
        const useWarden = seq >= 2 && (idx >= 2 ? Math.random() < 0.45 : Math.random() < 0.35);
        if (useWarden) {
          const wardenDef = this.SP.ENEMIES[mapDef.wardenType] || this.SP.ENEMIES.patrol_orb;
          itemsReq = clampItemsToCargo([{ itemId: 'quantum_cell', name: itemName('quantum_cell'), qty: 1 }]);
          title = 'WARDEN BOUNTY';
          desc = `Defeat 1 ${wardenDef.name} Warden & deliver 1 ${itemName('quantum_cell')}.`;
          killsReq = { enemyType: wardenDef.id, enemyName: `${wardenDef.name} Warden`, isWarden: true, progress: 0, goal: 1 };
          killBounty = Math.round(145 * Math.pow(1.68, idx - 1));
        } else {
          const eType = pickEnemy(1);
          const eDef = this.SP.ENEMIES[eType];
          const scrapId = (eDef && eDef.drops && eDef.drops[0]) || 'rust_scrap';
          const killGoal = 2 + idx + tierBump;
          const scrapQty = 1 + Math.floor(idx / 2) + Math.min(1, tierBump);
          const oreQty = 3 + idx + tierBump;
          itemsReq = clampItemsToCargo([
            { itemId: scrapId, name: itemName(scrapId), qty: scrapQty },
            { itemId: secondaryOre, name: itemName(secondaryOre), qty: oreQty }
          ]);
          title = 'SYNDICATE CONTRACT';
          desc = `Eliminate ${killGoal} ${eDef.name}s, bring ${itemsReq[0].qty} ${itemName(scrapId)} & ${itemsReq[1].qty} ${itemName(secondaryOre)}.`;
          killsReq = { enemyType: eType, enemyName: eDef.name, isWarden: false, progress: 0, goal: killGoal };
          killBounty = killGoal * Math.round(32 * scale);
        }
      }

      const rawItemVal = itemsReq.reduce((sum, req) => sum + itemVal(req.itemId) * req.qty, 0);
      const rewardMoney = Math.max(
        Math.round(125 * Math.pow(1.55, idx - 1)),
        Math.round(rawItemVal * 2.05 + killBounty)
      );
      const xpBase = kindIndex === 2 ? 110 : kindIndex === 0 ? 85 : 70;
      const rewardXp = Math.round(xpBase * Math.pow(1.52, idx - 1));

      return {
        id: `m_${mapDef.id}_${seq}_${this.nextId++}_${Date.now().toString(36)}`,
        mapId: mapDef.id,
        slot: 0,
        orderNum: seq + 1,
        kindIndex,
        accepted: Boolean(this.player && this.isNearStation()),
        npcId: npc.id,
        npcName: npc.name,
        title,
        desc,
        killsReq,
        itemsReq,
        rewardMoney,
        rewardXp,
        readyNotified: false
      };
    }

    ensureMissions(mapId = null) {
      const p = this.player;
      if (!p.missionsByMap || typeof p.missionsByMap !== 'object') p.missionsByMap = {};
      if (!p.missionSeqByMap || typeof p.missionSeqByMap !== 'object') p.missionSeqByMap = {};
      const targetMaps = mapId ? [this.getMapDef(mapId)] : this.SP.MAPS;
      for (const mapDef of targetMaps) {
        if (!Array.isArray(p.missionsByMap[mapDef.id])) {
          p.missionsByMap[mapDef.id] = [];
        }
        const seq = Math.max(0, Math.floor(Number(p.missionSeqByMap[mapDef.id]) || 0));
        p.missionSeqByMap[mapDef.id] = seq;
        const list = p.missionsByMap[mapDef.id];
        if (!list[0] || typeof list[0] !== 'object' || !Array.isArray(list[0].itemsReq)) {
          list[0] = this.buildStationMission(mapDef, seq);
        } else {
          list[0].slot = 0;
          if (!list[0].orderNum) list[0].orderNum = seq + 1;
          if (typeof list[0].kindIndex !== 'number') list[0].kindIndex = seq % 3;
          if (typeof list[0].accepted !== 'boolean') {
            list[0].accepted = (
              list[0].orderNum > 1 ||
              mapDef.id === 'sector_1' ||
              Boolean(list[0].killsReq && list[0].killsReq.progress > 0) ||
              (this.currentMap && this.currentMap.id === mapDef.id && this.isNearStation())
            );
          }
        }
        if (list.length > 1) list.length = 1;
      }
    }

    activateMissionAtStation() {
      if (!this.isNearStation() || !this.currentMap) return false;
      const mapId = this.currentMap.id;
      this.ensureMissions(mapId);
      const m = this.player.missionsByMap[mapId] && this.player.missionsByMap[mapId][0];
      if (!m || m.accepted) return false;
      m.accepted = true;
      this.checkMissionReadyNotifications();
      this.save();
      return true;
    }

    getCurrentMissions() {
      const mapId = this.currentMap ? this.currentMap.id : this.player.currentMapId;
      this.ensureMissions(mapId);
      if (this.currentMap && this.currentMap.id === mapId && this.isNearStation()) {
        this.activateMissionAtStation();
      }
      return this.player.missionsByMap[mapId] || [];
    }

    isMissionReady(mission) {
      if (!mission || mission.accepted === false) return false;
      const killsOk = !mission.killsReq || mission.killsReq.progress >= mission.killsReq.goal;
      if (!killsOk) return false;
      const inv = this.player.inventory || {};
      return (mission.itemsReq || []).every((req) => (inv[req.itemId] || 0) >= req.qty);
    }

    getReservedItemMap(mapId = this.currentMap ? this.currentMap.id : this.player.currentMapId) {
      this.ensureMissions(mapId);
      const reserved = {};
      const list = this.player.missionsByMap[mapId] || [];
      for (const m of list) {
        if (!m || m.accepted === false) continue;
        for (const req of m.itemsReq || []) {
          reserved[req.itemId] = (reserved[req.itemId] || 0) + req.qty;
        }
      }
      return reserved;
    }

    checkMissionReadyNotifications() {
      const p = this.player;
      const mapId = this.currentMap ? this.currentMap.id : p.currentMapId;
      const list = this.getCurrentMissions();
      const npc = this.getStationNpc(mapId);
      for (const m of list) {
        if (!m || m.accepted === false) continue;
        const ready = this.isMissionReady(m);
        if (ready && !m.readyNotified) {
          m.readyNotified = true;
          this.events.push({
            type: 'spMissionReady',
            missionId: m.id,
            title: m.title,
            npcName: npc.name,
            x: p.x,
            y: p.y
          });
        } else if (!ready && m.readyNotified) {
          m.readyNotified = false;
        }
      }
    }

    progressMissionKills(enemy) {
      const list = this.getCurrentMissions();
      let changed = false;
      for (const m of list) {
        if (!m || m.accepted === false) continue;
        const kr = m.killsReq;
        if (!kr || kr.progress >= kr.goal) continue;
        const matches = kr.isWarden ? Boolean(enemy.isWarden) : (!enemy.isWarden && kr.enemyType === enemy.type) || (kr.enemyType === enemy.type && !kr.isWarden);
        if (matches) {
          kr.progress = Math.min(kr.goal, kr.progress + 1);
          changed = true;
        }
      }
      if (changed) {
        this.checkMissionReadyNotifications();
      }
    }

    deliverMission(missionId = null) {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to deliver' };
      const p = this.player;
      const mapId = this.currentMap.id;
      const list = this.getCurrentMissions();
      const targetId = missionId || (list[0] && list[0].id);
      const idx = list.findIndex((m) => m.id === targetId);
      if (idx === -1) return { ok: false, reason: 'Mission not found' };
      const m = list[idx];
      m.accepted = true;

      if (m.killsReq && m.killsReq.progress < m.killsReq.goal) {
        return { ok: false, reason: `Eliminate ${m.killsReq.goal - m.killsReq.progress} more ${m.killsReq.enemyName}` };
      }
      for (const req of m.itemsReq || []) {
        const have = p.inventory[req.itemId] || 0;
        if (have < req.qty) {
          return { ok: false, reason: `Need ${req.qty - have} more ${req.name}` };
        }
      }

      // Record & deduct exact required cargo items from Ship Inventory
      const deliveredItems = (m.itemsReq || []).map((r) => ({ itemId: r.itemId, name: r.name, qty: r.qty }));
      for (const req of m.itemsReq || []) {
        p.inventory[req.itemId] = (p.inventory[req.itemId] || 0) - req.qty;
        if (p.inventory[req.itemId] <= 0) delete p.inventory[req.itemId];
      }

      p.contractStreak = (p.contractStreak || 0) + 1;
      const streakMult = 1 + Math.min(0.5, (p.contractStreak - 1) * 0.10);
      const rewardMoney = Math.round(m.rewardMoney * streakMult);
      const rewardXp = Math.round(m.rewardXp * streakMult);
      p.money += rewardMoney;
      p.stats.contractsCompleted = (p.stats.contractsCompleted || 0) + 1;

      const npc = this.getStationNpc(mapId);
      // Advance sequentially to the next mission for this station (starts fresh at 0 kills while docked)
      p.missionSeqByMap[mapId] = Math.max(0, Math.floor(Number(p.missionSeqByMap[mapId]) || 0)) + 1;
      const nextMission = this.buildStationMission(this.currentMap, p.missionSeqByMap[mapId]);
      nextMission.accepted = true;
      if (nextMission.killsReq) nextMission.killsReq.progress = 0;
      list[0] = nextMission;
      if (list.length > 1) list.length = 1;

      this.events.push({
        type: 'spContractDone',
        missionId: m.id,
        title: m.title,
        nextTitle: nextMission.title,
        deliveredItems,
        rewardMoney,
        rewardXp,
        streak: p.contractStreak,
        npcId: npc.id,
        npcName: npc.name,
        thanksQuote: npc.thanks,
        x: p.x,
        y: p.y
      });
      this.grantXp(rewardXp, p.x, p.y);
      this.checkMissionReadyNotifications();
      this.checkMilestones();
      this.save();
      return { ok: true, rewardMoney, rewardXp, streak: p.contractStreak, npcName: npc.name, thanksQuote: npc.thanks, deliveredItems, nextMission };
    }

    rerollMission(missionId = null) {
      const p = this.player;
      const mapId = this.currentMap.id;
      const list = this.getCurrentMissions();
      const targetId = missionId || (list[0] && list[0].id);
      const idx = list.findIndex((m) => m.id === targetId);
      if (idx === -1) return { ok: false, reason: 'Mission not found' };
      const cur = list[idx];
      const seq = Math.max(0, Math.floor(Number(p.missionSeqByMap[mapId]) || 0));
      const curKind = typeof cur.kindIndex === 'number' ? cur.kindIndex : (seq % 3);
      const nextKind = (curKind + 1 + Math.floor(Math.random() * 2)) % 3;
      p.contractStreak = 0;
      list[0] = this.buildStationMission(this.currentMap, seq, nextKind);
      list[0].accepted = this.isNearStation();
      if (list.length > 1) list.length = 1;
      this.checkMissionReadyNotifications();
      this.save();
      return { ok: true, mission: list[0] };
    }

    spawnAnomaly(forcedTypeId = null) {
      if (!this.SP.ANOMALIES || !this.SP.ANOMALIES.types) return null;
      const defs = Object.values(this.SP.ANOMALIES.types);
      const def = forcedTypeId && this.SP.ANOMALIES.types[forcedTypeId]
        ? this.SP.ANOMALIES.types[forcedTypeId]
        : defs[Math.floor(Math.random() * defs.length)];
      const idx = this.currentMap.index || 1;
      const maxHp = Math.round(def.baseHp * Math.pow(1.48, idx - 1));
      const pos = this.randomOutsideStation(this.station.safeZoneRadius + 380, 260);
      const ang = rand(0, Math.PI * 2);
      const id = this.nextId++;
      const anomaly = {
        id,
        type: def.id,
        name: def.name,
        badge: def.badge,
        radius: def.radius,
        hp: maxHp,
        maxHp,
        x: pos.x,
        y: pos.y,
        vx: Math.cos(ang) * def.speed,
        vy: Math.sin(ang) * def.speed,
        life: 0,
        maxLife: def.lifetimeSec,
        color: def.color,
        colorInt: def.colorInt
      };
      this.anomalies.set(id, anomaly);
      if (def.id === 'supply_cache') {
        for (let i = 0; i < 2; i++) {
          const escort = this.spawnEnemy({ isWarden: false, minPlayerDist: 0 });
          escort.x = clamp(pos.x + (i === 0 ? -55 : 55), 80, this.W - 80);
          escort.y = clamp(pos.y + (i === 0 ? -45 : 45), 80, this.H - 80);
          escort.homeX = escort.x;
          escort.homeY = escort.y;
        }
      }
      this.events.push({
        type: 'spAnomalySpawn',
        name: def.name,
        color: def.color,
        colorInt: def.colorInt,
        x: pos.x,
        y: pos.y
      });
      return anomaly;
    }

    damageAnomaly(anomaly, amount) {
      anomaly.hp -= amount;
      if (anomaly.hp <= 0) {
        this.anomalies.delete(anomaly.id);
        this.player.stats.anomaliesCleared = (this.player.stats.anomaliesCleared || 0) + 1;
        this.bumpCombo();

        const idx = this.currentMap.index || 1;
        const cashBonus = Math.round(140 * Math.pow(1.65, idx - 1));
        this.player.money += cashBonus;
        this.grantXp(Math.round(85 * Math.pow(1.45, idx - 1)), anomaly.x, anomaly.y);

        // Rich burst of rare ores + guaranteed Quantum Cell
        const rareOre = this.currentMap.minerals[this.currentMap.minerals.length - 1].type;
        for (let i = 0; i < 4; i++) {
          this.spawnMineral({
            type: i < 2 ? rareOre : pickWeighted(this.currentMap.minerals).type,
            size: i === 0 ? 'large' : 'medium',
            x: anomaly.x + rand(-28, 28),
            y: anomaly.y + rand(-28, 28),
            vx: rand(-90, 90),
            vy: rand(-90, 90)
          });
        }
        this.spawnDrop('quantum_cell', idx >= 3 ? 2 : 1, anomaly.x + 12, anomaly.y - 10);

        this.events.push({
          type: 'spAnomalyCleared',
          name: anomaly.name,
          bonus: cashBonus,
          color: anomaly.color,
          colorInt: anomaly.colorInt,
          x: anomaly.x,
          y: anomaly.y
        });
        this.events.push({ type: 'explosion', x: anomaly.x, y: anomaly.y, colorInt: anomaly.colorInt });
        this.checkMilestones();
        this.save();
      }
    }

    getEffectiveSpeedMult(shipId = this.player ? this.player.shipId : 'scout', speedLevel = this.player ? this.player.speedLevel : 0) {
      const ship = this.getShipDef(shipId);
      const up = this.SP.UPGRADES.speed.levels[speedLevel] || this.SP.UPGRADES.speed.levels[0];
      const mBonus = this.getMilestoneBonuses();
      return (ship ? ship.speedMult : 1) * up.mult * (1 + mBonus.speedPct);
    }

    getMaxShield(shipId = this.player ? this.player.shipId : 'scout') {
      const ship = this.getShipDef(shipId);
      const mBonus = this.getMilestoneBonuses();
      return (ship ? ship.baseShield : 0) + mBonus.flatShield;
    }

    getShieldRegenPerSec(shipId = this.player ? this.player.shipId : 'scout', regenLevel = this.player ? this.player.shieldRegenLevel : 0) {
      const ship = this.getShipDef(shipId);
      const lvl = this.SP.UPGRADES.shieldRegen.levels[regenLevel] || this.SP.UPGRADES.shieldRegen.levels[0];
      const mBonus = this.getMilestoneBonuses();
      return Math.round((ship ? ship.baseShieldRegen : 0) * lvl.mult + lvl.flatBonus) + mBonus.flatShieldRegen;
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

      const validBosses = new Set(Object.keys((this.SP && this.SP.BOSSES) || {}));
      const defeatedBosses = Array.isArray(s.defeatedBosses)
        ? Array.from(new Set(s.defeatedBosses.filter((id) => validBosses.has(id))))
        : [];

      const startMap = unlocked.includes(s.currentMapId) ? s.currentMapId : 'sector_1';

      const statsIn = s.stats && typeof s.stats === 'object' ? s.stats : {};
      const unlockedMilestones = Array.isArray(s.unlockedMilestones) ? s.unlockedMilestones.slice() : [];

      const maxBag = this.getQuantumBagMax();
      const quantumBag = {};
      let bagTotal = 0;
      if (s.quantumBag && typeof s.quantumBag === 'object') {
        for (const [k, v] of Object.entries(s.quantumBag)) {
          if (!this.SP.ITEMS[k]) continue;
          const remain = maxBag - bagTotal;
          if (remain <= 0) break;
          const qty = Math.max(0, Math.min(remain, Math.floor(Number(v) || 0)));
          if (qty > 0) {
            quantumBag[k] = qty;
            bagTotal += qty;
          }
        }
      }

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
        quantumBag,
        unlockedMaps: unlocked,
        defeatedBosses,
        currentMapId: startMap,
        stats: {
          itemsSold: Math.max(0, Number(statsIn.itemsSold) || 0),
          asteroidsBroken: Math.max(0, Number(statsIn.asteroidsBroken) || 0),
          wardensKilled: Math.max(0, Number(statsIn.wardensKilled) || 0),
          anomaliesCleared: Math.max(0, Number(statsIn.anomaliesCleared) || 0),
          fullHauls: Math.max(0, Number(statsIn.fullHauls) || 0),
          contractsCompleted: Math.max(0, Number(statsIn.contractsCompleted) || 0)
        },
        unlockedMilestones,
        missionsByMap: s.missionsByMap && typeof s.missionsByMap === 'object' ? JSON.parse(JSON.stringify(s.missionsByMap)) : {},
        missionSeqByMap: s.missionSeqByMap && typeof s.missionSeqByMap === 'object' ? { ...s.missionSeqByMap } : {},
        contractStreak: Math.max(0, Number(s.contractStreak) || 0),
        lastFireAt: 0,
        lastDamageAt: 0,
        invulnUntil: 0,
        abilityCooldowns: { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 },
        sprintStamina: (this.CONFIG.SPRINT && this.CONFIG.SPRINT.MAX_STAMINA) || 100,
        sprintActive: false,
        lastSprintAt: -99999,
        input: { ax: 0, ay: 0, angle: -Math.PI / 2, firing: false, sprinting: false }
      };
      // Recompute maxShield including unlocked milestone perks
      this.player.maxShield = this.getMaxShield(shipId);
      this.player.shield = this.player.maxShield;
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
        quantumBag: { ...(p.quantumBag || {}) },
        unlockedMaps: p.unlockedMaps.slice(),
        defeatedBosses: (p.defeatedBosses || []).slice(),
        currentMapId: p.currentMapId,
        stats: { ...p.stats },
        unlockedMilestones: p.unlockedMilestones.slice(),
        missionsByMap: JSON.parse(JSON.stringify(p.missionsByMap || {})),
        missionSeqByMap: { ...(p.missionSeqByMap || {}) },
        contractStreak: p.contractStreak || 0
      };
    }

    save() {
      if (this.saveAdapter) {
        this.saveAdapter.save(this.serializeProgress());
      }
    }

    loadMap(mapId, opts = {}) {
      this.bossArena = null;
      this.W = this.SP.WORLD_WIDTH;
      this.H = this.SP.WORLD_HEIGHT;
      this.station.x = this.W / 2;
      this.station.y = this.H / 2;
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
      this.anomalies.clear();
      this.anomalyTimer = (this.SP.ANOMALIES && this.SP.ANOMALIES.firstSpawnDelay) || 22;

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
      this.ensureMissions(this.currentMap.id);
      this.checkMissionReadyNotifications();
      this.checkMilestones();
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
        bladeAngle: rand(0, Math.PI * 2),
        bladeRadius: def.blades ? def.blades.idleRadius : 0,
        bladeMode: 'idle',
        shieldUntil: 0,
        lastBladeHitAt: -99999,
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
      const mBonus = this.getMilestoneBonuses();
      return this.SP.UPGRADES.cargo.levels[this.player.cargoLevel].capacity + mBonus.flatCargo;
    }

    getSellBonusMult() {
      const mBonus = this.getMilestoneBonuses();
      return 1 + this.SP.UPGRADES.extractor.levels[this.player.extractorLevel].sellBonusPct + mBonus.sellPct;
    }

    getPlayerDmgMult() {
      const mBonus = this.getMilestoneBonuses();
      return 1 + Math.max(0, this.player.level - 1) * this.SP.LEVELING.dmgPctPerLevel + mBonus.dmgPct;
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

    enterBossArena(bossId, fromMapId = this.currentMap.id) {
      const BossEngine = (typeof module !== 'undefined' && module.exports)
        ? require('../../shared/bossEngine')
        : root.KosmoBossEngine;
      const def = this.SP.BOSSES && this.SP.BOSSES[bossId];
      if (!BossEngine || !def) return { ok: false, reason: 'Unknown boss' };

      const arenaCfg = this.SP.BOSS_ARENA || { width: 1560, height: 1560 };
      this.W = arenaCfg.width || 1560;
      this.H = arenaCfg.height || 1560;
      const engine = new BossEngine(this.CONFIG, bossId, { width: this.W, height: this.H, playerCount: 1 });

      this.minerals.clear();
      this.asteroids.clear();
      this.enemies.clear();
      this.drops.clear();
      this.projectiles.clear();
      this.anomalies.clear();

      this.player.x = this.W / 2;
      this.player.y = Math.min(this.H - 190, Math.round(this.H * 0.78));
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.angle = -Math.PI / 2;
      this.player.invulnUntil = this.nowMs + 1500;

      this.bossArena = {
        bossId: def.id,
        fromMapId,
        def,
        engine,
        victoryHandled: false,
        portals: []
      };

      this.events.push({
        type: 'spBossStart',
        bossId: def.id,
        bossName: def.name,
        role: def.role,
        colorInt: def.colorInt,
        x: this.player.x,
        y: this.player.y
      });
      return { ok: true, bossId: def.id, boss: def };
    }

    damageBoss(amount, knockX = 0, knockY = 0) {
      if (!this.bossArena || !this.bossArena.engine || !this.bossArena.engine.boss.alive) return false;
      const killed = this.bossArena.engine.damageBoss(amount, knockX, knockY);
      if (killed && !this.bossArena.victoryHandled) {
        this.bossArena.victoryHandled = true;
        const b = this.bossArena.engine.boss;
        const def = this.bossArena.def;
        const p = this.player;

        if (!p.defeatedBosses.includes(def.id)) p.defeatedBosses.push(def.id);
        if (def.unlocksMapId && !p.unlockedMaps.includes(def.unlocksMapId)) {
          p.unlockedMaps.push(def.unlocksMapId);
        }
        p.money += def.rewardMoney;
        p.kills += 1;
        p.stats.wardensKilled = (p.stats.wardensKilled || 0) + 1;
        this.grantXp(def.rewardXp, b.x, b.y);

        // Rich boss loot drops
        for (const dropId of def.drops || []) {
          this.spawnDrop(dropId, dropId === 'quantum_cell' ? 2 : 5, b.x + rand(-36, 36), b.y + rand(-36, 36));
        }

        // Spawn Victory Advance Portal + Return Portal inside the arena
        const portals = [];
        if (def.unlocksMapId) {
          const nextMap = this.getMapDef(def.unlocksMapId);
          portals.push({
            id: 'boss_advance',
            targetMapId: nextMap.id,
            x: this.W / 2,
            y: this.H / 2 - 140,
            label: `SECTOR ${nextMap.index}: ${nextMap.name.toUpperCase()}`,
            color: nextMap.accentColor,
            colorInt: nextMap.accentInt,
            isVictoryPortal: true
          });
        }
        const fromMap = this.getMapDef(this.bossArena.fromMapId);
        portals.push({
          id: 'boss_return',
          targetMapId: fromMap.id,
          x: this.W / 2,
          y: this.H / 2 + 260,
          label: `RETURN TO SECTOR ${fromMap.index}`,
          color: fromMap.accentColor,
          colorInt: fromMap.accentInt,
          isReturnPortal: true
        });
        this.bossArena.portals = portals;

        this.events.push({
          type: 'explosion',
          x: b.x,
          y: b.y,
          colorInt: def.colorInt
        });
        this.events.push({
          type: 'spBossDefeated',
          bossId: def.id,
          bossName: def.name,
          rewardMoney: def.rewardMoney,
          rewardXp: def.rewardXp,
          unlocksMapId: def.unlocksMapId,
          x: b.x,
          y: b.y,
          colorInt: def.colorInt
        });
        this.checkMilestones();
        this.save();
      }
      return killed;
    }

    isNearStation() {
      if (this.bossArena) return false;
      return Math.hypot(this.player.x - this.station.x, this.player.y - this.station.y) <= this.station.dockRadius;
    }

    isInSafeZone(x, y) {
      if (this.bossArena) return false;
      return Math.hypot(x - this.station.x, y - this.station.y) <= this.station.safeZoneRadius;
    }

    getActivePortals() {
      return this.bossArena ? this.bossArena.portals : this.currentMap.portals;
    }

    getNearestPortal() {
      let best = null;
      let bestDist = this.SP.PORTAL.interactRadius;
      for (const portal of this.getActivePortals()) {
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
      this.player.input.sprinting = Boolean(input.sprinting);
    }

    isSprintEligible() {
      const S = this.CONFIG.SPRINT || { SOLO_MAX_LEVEL: 5 };
      return Boolean(this.player && this.player.alive && this.player.level <= (S.SOLO_MAX_LEVEL || 5));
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
      // Lucky Vein bonus roll on mined minerals (chance rises with Overdrive combo!)
      let finalQty = qty;
      let isLucky = false;
      if (source === 'mineral' && this.SP.COMBO) {
        const luckyChance = Math.min(
          this.SP.COMBO.maxLuckyChance,
          this.SP.COMBO.baseLuckyChance + this.comboCount * 0.011
        );
        if (Math.random() < luckyChance) {
          finalQty = qty * 2;
          isLucky = true;
        }
      }

      const added = Math.min(finalQty, space);
      this.player.inventory[itemId] = (this.player.inventory[itemId] || 0) + added;
      const def = this.SP.ITEMS[itemId];
      this.bumpCombo();

      if (isLucky) {
        this.events.push({
          type: 'spLuckyVein',
          name: def ? def.name : itemId,
          qty: added,
          color: def ? def.color : '#ffd23f',
          colorInt: def ? def.colorInt : 0xffd23f,
          x,
          y
        });
      }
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
      this.checkMissionReadyNotifications();
      return added;
    }

    grantXp(amount, x, y) {
      const p = this.player;
      const maxLv = this.SP.LEVELING.maxLevel;
      if (p.level >= maxLv) return;
      const comboMult = this.getComboTier().mult;
      const xpMult = comboMult * (1 + this.getMilestoneBonuses().xpPct);
      const finalAmount = Math.max(1, Math.round(amount * xpMult));
      p.xp += finalAmount;
      this.events.push({ type: 'spXp', amount: finalAmount, x, y });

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

    damageAsteroid(a, rawDamage) {
      const extractorMult = this.SP.UPGRADES.extractor.levels[this.player.extractorLevel].asteroidDmgMult * (1 + this.getMilestoneBonuses().asteroidDmgPct);
      a.hp -= Math.round(rawDamage * extractorMult);
      if (a.hp <= 0) {
        this.asteroids.delete(a.id);
        this.player.stats.asteroidsBroken = (this.player.stats.asteroidsBroken || 0) + 1;
        this.bumpCombo();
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
        this.checkMilestones();
      }
    }

    firePiercingBeam({ range, width, damage, knockback = 110, colorInt = 0x00f5d4, mega = false, weaponId = 'prism_laser' }) {
      const p = this.player;
      const cos = Math.cos(p.angle);
      const sin = Math.sin(p.angle);
      const muzzleDist = this.getShipDef(p.shipId).muzzleOffset || 22;
      const x1 = p.x + cos * muzzleDist;
      const y1 = p.y + sin * muzzleDist;
      const x2 = clamp(x1 + cos * range, 0, this.W);
      const y2 = clamp(y1 + sin * range, 0, this.H);
      const halfW = Math.max(6, width * 0.5);

      this.events.push({
        type: 'laserBeam',
        playerId: p.id,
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
      for (const e of Array.from(this.enemies.values())) {
        if (distPointToSegment(e.x, e.y, x1, y1, x2, y2) > e.radius + halfW) continue;
        const eDef = this.SP.ENEMIES[e.type];
        let dmg = damage;
        let kb = knockback;
        if (eDef && eDef.blades) {
          const distFromPlayer = Math.hypot(p.x - e.x, p.y - e.y);
          const isFar = distFromPlayer > eDef.blades.shieldRange;
          if (isFar || this.nowMs < (e.shieldUntil || 0)) {
            if (isFar) {
              e.shieldUntil = this.nowMs + eDef.blades.shieldDurationMs;
              e.bladeMode = 'shield';
            }
            dmg = Math.max(1, Math.round(damage * eDef.blades.shieldDamageMult));
            kb *= 0.2;
            this.events.push({ type: 'shieldDeflect', x: e.x, y: e.y });
          }
        }
        this.damageEnemy(e, dmg, cos * kb * 0.4, sin * kb * 0.4);
        this.events.push({ type: 'hit', x: e.x, y: e.y, colorInt, splashRadius: 0 });
        hits += 1;
      }

      for (const an of Array.from(this.anomalies.values())) {
        if (distPointToSegment(an.x, an.y, x1, y1, x2, y2) > an.radius + halfW) continue;
        this.damageAnomaly(an, damage);
        this.events.push({ type: 'hit', x: an.x, y: an.y, colorInt, splashRadius: 0 });
        hits += 1;
      }

      if (this.bossArena && this.bossArena.engine && this.bossArena.engine.boss.alive) {
        const b = this.bossArena.engine.boss;
        if (distPointToSegment(b.x, b.y, x1, y1, x2, y2) <= b.radius + halfW) {
          this.damageBoss(damage, cos * knockback * 0.3, sin * knockback * 0.3);
          this.events.push({ type: 'hit', x: b.x, y: b.y, colorInt, splashRadius: 0 });
          hits += 1;
        }
      }

      for (const a of Array.from(this.asteroids.values())) {
        if (distPointToSegment(a.x, a.y, x1, y1, x2, y2) > a.radius + halfW) continue;
        this.damageAsteroid(a, damage);
        this.events.push({ type: 'hit', x: a.x, y: a.y, colorInt, splashRadius: 0 });
        hits += 1;
      }
      return hits;
    }

    useAbility(abilityId) {
      const p = this.player;
      const ab = this.CONFIG.ABILITIES && this.CONFIG.ABILITIES[abilityId];
      if (!p || !p.alive || !ab) return { ok: false, reason: 'Invalid ability' };
      if (!p.abilityCooldowns) p.abilityCooldowns = { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 };
      const readyAt = p.abilityCooldowns[abilityId] || 0;
      if (this.nowMs < readyAt) {
        return { ok: false, reason: `Recharging (${((readyAt - this.nowMs) / 1000).toFixed(1)}s)` };
      }

      const dmgMult = this.getPlayerDmgMult();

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
        const sx = Math.round(p.x);
        const sy = Math.round(p.y);
        p.vx = dx * ab.impulse;
        p.vy = dy * ab.impulse;
        p.invulnUntil = Math.max(p.invulnUntil || 0, this.nowMs + ab.invulnMs);
        p.abilityCooldowns.dash = this.nowMs + ab.cooldownMs;
        this.events.push({
          type: 'dashBurst',
          playerId: p.id,
          x: sx,
          y: sy,
          dx: Number(dx.toFixed(3)),
          dy: Number(dy.toFixed(3)),
          colorInt: ab.colorInt
        });
        return { ok: true, abilityId, cooldownMs: ab.cooldownMs };
      }

      if (abilityId === 'mega_beam') {
        p.vx -= Math.cos(p.angle) * ab.recoil;
        p.vy -= Math.sin(p.angle) * ab.recoil;
        p.abilityCooldowns.mega_beam = this.nowMs + ab.cooldownMs;
        const hits = this.firePiercingBeam({
          range: ab.range,
          width: ab.width,
          damage: Math.round(ab.damage * dmgMult),
          knockback: 260,
          colorInt: ab.colorInt,
          mega: true,
          weaponId: 'mega_beam'
        });
        return { ok: true, abilityId, hits, cooldownMs: ab.cooldownMs };
      }

      if (abilityId === 'arc_lightning') {
        const candidates = [];
        if (this.bossArena && this.bossArena.engine && this.bossArena.engine.boss.alive) {
          const b = this.bossArena.engine.boss;
          candidates.push({ kind: 'boss', ref: b, x: b.x, y: b.y });
        }
        for (const e of this.enemies.values()) candidates.push({ kind: 'enemy', ref: e, x: e.x, y: e.y });
        for (const an of this.anomalies.values()) candidates.push({ kind: 'anomaly', ref: an, x: an.x, y: an.y });
        for (const a of this.asteroids.values()) candidates.push({ kind: 'asteroid', ref: a, x: a.x, y: a.y });

        const hitSet = new Set();
        const segments = [];
        let curX = p.x;
        let curY = p.y;
        let curRange = ab.range;
        let curDmg = ab.damage * dmgMult;

        for (let hop = 0; hop < ab.maxTargets; hop++) {
          let best = null;
          let bestDist = curRange;
          for (const c of candidates) {
            if (hitSet.has(c)) continue;
            const d = Math.hypot(c.x - curX, c.y - curY);
            const scoreDist = c.kind === 'asteroid' ? d : d * 0.72;
            if (d <= curRange && scoreDist < bestDist) {
              bestDist = scoreDist;
              best = c;
            }
          }
          if (!best) break;
          hitSet.add(best);
          segments.push({ x1: Math.round(curX), y1: Math.round(curY), x2: Math.round(best.x), y2: Math.round(best.y) });
          if (best.kind === 'boss') {
            this.damageBoss(Math.round(curDmg), (best.x - curX) * 0.15, (best.y - curY) * 0.15);
          } else if (best.kind === 'enemy') {
            this.damageEnemy(best.ref, Math.round(curDmg), (best.x - curX) * 0.25, (best.y - curY) * 0.25);
          } else if (best.kind === 'anomaly') {
            this.damageAnomaly(best.ref, Math.round(curDmg));
          } else {
            this.damageAsteroid(best.ref, Math.round(curDmg));
          }
          this.events.push({ type: 'hit', x: Math.round(best.x), y: Math.round(best.y), colorInt: ab.colorInt, splashRadius: 0 });
          curX = best.x;
          curY = best.y;
          curRange = ab.hopRange;
          curDmg *= ab.decay;
        }

        if (segments.length === 0) return { ok: false, reason: 'No target in range' };
        p.abilityCooldowns.arc_lightning = this.nowMs + ab.cooldownMs;
        this.events.push({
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
        p.abilityCooldowns.nova_pulse = this.nowMs + ab.cooldownMs;
        const dmg = Math.round(ab.damage * dmgMult);
        let hits = 0;
        if (this.bossArena && this.bossArena.engine && this.bossArena.engine.boss.alive) {
          const b = this.bossArena.engine.boss;
          if (Math.hypot(b.x - p.x, b.y - p.y) <= ab.radius + b.radius) {
            this.damageBoss(dmg, 0, 0);
            hits += 1;
          }
        }
        for (const e of Array.from(this.enemies.values())) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > ab.radius + e.radius) continue;
          const nx = (e.x - p.x) / Math.max(1, d);
          const ny = (e.y - p.y) / Math.max(1, d);
          this.damageEnemy(e, dmg, nx * ab.knockback, ny * ab.knockback);
          hits += 1;
        }
        for (const an of Array.from(this.anomalies.values())) {
          if (Math.hypot(an.x - p.x, an.y - p.y) <= ab.radius + an.radius) {
            this.damageAnomaly(an, dmg);
            hits += 1;
          }
        }
        for (const a of Array.from(this.asteroids.values())) {
          const d = Math.hypot(a.x - p.x, a.y - p.y);
          if (d > ab.radius + a.radius) continue;
          const nx = (a.x - p.x) / Math.max(1, d);
          const ny = (a.y - p.y) / Math.max(1, d);
          a.vx += nx * 170;
          a.vy += ny * 170;
          this.damageAsteroid(a, dmg);
          hits += 1;
        }
        let erased = 0;
        for (const [pid, pr] of Array.from(this.projectiles.entries())) {
          if (pr.owner !== 'enemy') continue;
          if (Math.hypot(pr.x - p.x, pr.y - p.y) <= ab.radius) {
            this.projectiles.delete(pid);
            erased += 1;
          }
        }
        this.events.push({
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

    firePlayerWeapon() {
      const p = this.player;
      const lv = p.weaponLevels[p.weapon] || 1;
      const stats = this.CONFIG.getWeaponStats(p.weapon, lv);
      if (this.nowMs - p.lastFireAt < stats.fireRateMs) return;
      p.lastFireAt = this.nowMs;

      const dmgMult = this.getPlayerDmgMult();
      if (stats.isBeam) {
        this.firePiercingBeam({
          range: stats.beamRange || 560,
          width: (stats.beamWidth || 11) + (lv - 1) * 1.5,
          damage: Math.round(stats.damage * dmgMult),
          knockback: stats.knockback || 110,
          colorInt: stats.colorInt,
          mega: false,
          weaponId: stats.id
        });
        return;
      }
      const muzzleDist = this.getShipDef(p.shipId).muzzleOffset || 22;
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
        const sx = p.x + Math.cos(p.angle) * muzzleDist + perpX * sideOffset;
        const sy = p.y + Math.sin(p.angle) * muzzleDist + perpY * sideOffset;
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
        weaponId: stats.id,
        x: p.x + Math.cos(p.angle) * muzzleDist,
        y: p.y + Math.sin(p.angle) * muzzleDist,
        colorInt: stats.colorInt
      });
    }

    damagePlayer(amount, cause) {
      const p = this.player;
      if (!p.alive) return;
      if (this.nowMs < p.invulnUntil) return;
      if (this.isNearStation()) return; // Docking bay is completely safe

      let remaining = Math.round(amount);
      if (remaining > 0) {
        // ANY incoming damage resets the shield recharge timer!
        p.lastShieldHitAt = this.nowMs;
      }
      if (p.shield > 0 && remaining > 0) {
        const absorbed = Math.min(p.shield, remaining);
        p.shield = Math.max(0, p.shield - absorbed);
        remaining -= absorbed;
        this.events.push({
          type: 'spShieldHit',
          playerId: p.id,
          absorbed: Math.round(absorbed),
          x: p.x,
          y: p.y
        });
        if (p.shield <= 0) {
          p.shieldBroken = true;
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
        this.bumpCombo();
        if (enemy.isWarden) {
          this.player.stats.wardensKilled = (this.player.stats.wardensKilled || 0) + 1;
        }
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
        this.progressMissionKills(enemy);
        this.checkMilestones();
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
        let ax = p.input.ax;
        let ay = p.input.ay;
        const mag = Math.hypot(ax, ay);
        if (mag > 1) {
          ax /= mag;
          ay /= mag;
        }

        const S = this.CONFIG.SPRINT || { SPEED_MULT: 1.42, ACCEL_MULT: 1.45, MAX_STAMINA: 100, DRAIN_PER_SEC: 34, REGEN_PER_SEC: 22, REGEN_DELAY_MS: 800 };
        const sprintEligible = this.isSprintEligible();
        const wantsSprint = Boolean(p.input.sprinting) && sprintEligible && mag > 0.1;
        if (wantsSprint && (p.sprintStamina || 0) > 1) {
          p.sprintActive = true;
          p.sprintStamina = Math.max(0, (p.sprintStamina || 0) - S.DRAIN_PER_SEC * dt);
          p.lastSprintAt = this.nowMs;
        } else {
          p.sprintActive = false;
          if (this.nowMs - (p.lastSprintAt || -99999) >= S.REGEN_DELAY_MS) {
            p.sprintStamina = Math.min(S.MAX_STAMINA, (p.sprintStamina || 0) + S.REGEN_PER_SEC * dt);
          }
        }

        const baseSpeedMult = this.getEffectiveSpeedMult();
        const accel = this.CONFIG.SHIP.ACCEL * baseSpeedMult * (p.sprintActive ? S.ACCEL_MULT : 1);
        const maxSpeed = this.CONFIG.SHIP.MAX_SPEED * baseSpeedMult * (p.sprintActive ? S.SPEED_MULT : 1);

        p.vx += ax * accel * dt;
        p.vy += ay * accel * dt;
        p.vx *= Math.pow(this.CONFIG.SHIP.DRAG, dt * 60);
        p.vy *= Math.pow(this.CONFIG.SHIP.DRAG, dt * 60);

        const spd = Math.hypot(p.vx, p.vy);
        const dashCd = (this.CONFIG.ABILITIES && this.CONFIG.ABILITIES.dash && this.CONFIG.ABILITIES.dash.cooldownMs) || 5500;
        const dashImpulse = (this.CONFIG.ABILITIES && this.CONFIG.ABILITIES.dash && this.CONFIG.ABILITIES.dash.impulse) || 920;
        const dashing = p.abilityCooldowns && this.nowMs < (p.abilityCooldowns.dash || 0) && (this.nowMs - ((p.abilityCooldowns.dash || 0) - dashCd)) < 450;
        const speedCap = dashing ? dashImpulse : maxSpeed;
        if (spd > speedCap) {
          p.vx = (p.vx / spd) * speedCap;
          p.vy = (p.vy / spd) * speedCap;
        }

        p.x = clamp(p.x + p.vx * dt, 30, this.W - 30);
        p.y = clamp(p.y + p.vy * dt, 30, this.H - 30);
        p.angle = p.input.angle;

        // Docking bay gentle auto-repair & mission check-in
        const nearStation = this.isNearStation();
        if (nearStation) {
          this.activateMissionAtStation();
        }
        if (nearStation && p.hp < p.maxHp) {
          this.healEmitAccum += this.SP.STATION.healPerSec * dt;
          if (this.healEmitAccum >= 1) {
            const gain = Math.floor(this.healEmitAccum);
            this.healEmitAccum -= gain;
            p.hp = Math.min(p.maxHp, p.hp + gain);
          }
        }

        // Automatic per-second shield regeneration (strict out-of-combat delay + reboot penalty on break!)
        if (p.shield < p.maxShield) {
          const regenPerSec = this.getShieldRegenPerSec();
          const regenDelay = p.shieldBroken
            ? (this.SP.SHIELD.BREAK_DELAY_MS || 8000)
            : (this.SP.SHIELD.REGEN_DELAY_MS || 5500);
          if (nearStation) {
            p.shieldBroken = false;
            p.shield = Math.min(p.maxShield, p.shield + regenPerSec * this.SP.SHIELD.STATION_REGEN_MULT * dt);
          } else if (this.nowMs - p.lastShieldHitAt >= regenDelay) {
            p.shieldBroken = false;
            const arenaMult = this.bossArena ? (this.SP.SHIELD.BOSS_REGEN_MULT || 0.5) : 1.0;
            p.shield = Math.min(p.maxShield, p.shield + regenPerSec * arenaMult * dt);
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
          if (def.melee && def.blades) {
            // Close in so orbiting blades sweep through the player
            const desiredDist = Math.max(48, def.blades.attackRadius - 14);
            if (distToPlayer > desiredDist) {
              targetX = p.x;
              targetY = p.y;
            } else {
              targetX = p.x + Math.cos(angToPlayer + Math.PI * 0.5) * desiredDist;
              targetY = p.y + Math.sin(angToPlayer + Math.PI * 0.5) * desiredDist;
            }
          } else {
            if (distToPlayer > def.attackRange * 0.72) {
              targetX = p.x;
              targetY = p.y;
            } else {
              // Orbit smoothly at firing range
              targetX = p.x + Math.cos(angToPlayer + Math.PI * 0.55) * def.attackRange * 0.65;
              targetY = p.y + Math.sin(angToPlayer + Math.PI * 0.55) * def.attackRange * 0.65;
            }
            if (def.fireRateMs > 0 && distToPlayer <= def.attackRange) shouldFire = true;
          }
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

        // Orbiting blades state & collision attack (Aegis Probe)
        if (def.blades) {
          const b = def.blades;
          const scaleFactor = e.isWarden ? 1.3 : 1;
          const shieldActive = this.nowMs < (e.shieldUntil || 0);
          let targetBladeRad = b.idleRadius * scaleFactor;
          let spinRate = b.spinIdle;
          if (shieldActive) {
            e.bladeMode = 'shield';
            targetBladeRad = b.shieldRadius * scaleFactor;
            spinRate = b.spinShield;
          } else if (isHostile && !playerSafe && distToPlayer <= b.engageRange * scaleFactor) {
            e.bladeMode = 'attack';
            targetBladeRad = b.attackRadius * scaleFactor;
            spinRate = b.spinAttack;
          } else {
            e.bladeMode = 'idle';
          }
          e.bladeRadius += (targetBladeRad - e.bladeRadius) * Math.min(1, dt * 6.5);
          e.bladeAngle = (e.bladeAngle || 0) + spinRate * dt;

          // Check blade collision damage against player when attacking/orbiting
          if (p.alive && !playerSafe && !shieldActive && this.nowMs - (e.lastBladeHitAt || 0) >= b.hitCooldownMs) {
            const count = b.count || 3;
            const hitDist = this.CONFIG.SHIP.RADIUS + (b.hitRadius || 15) * scaleFactor;
            for (let i = 0; i < count; i++) {
              const ang = e.bladeAngle + (i * Math.PI * 2) / count;
              const bx = e.x + Math.cos(ang) * e.bladeRadius;
              const by = e.y + Math.sin(ang) * e.bladeRadius;
              if (Math.hypot(p.x - bx, p.y - by) <= hitDist) {
                e.lastBladeHitAt = this.nowMs;
                const nx = (p.x - e.x) / Math.max(1, distToPlayer);
                const ny = (p.y - e.y) / Math.max(1, distToPlayer);
                p.vx += nx * 210;
                p.vy += ny * 210;
                this.events.push({ type: 'hit', x: bx, y: by, colorInt: def.projColorInt || 0x5ef2ff, splashRadius: 0 });
                this.damagePlayer(e.damage, `Sliced by ${e.name} Blades`);
                break;
              }
            }
          }
        }

        if (shouldFire && def.fireRateMs > 0 && this.nowMs - e.lastFireAt >= def.fireRateMs) {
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
          this.events.push({
            type: 'enemyShoot',
            x: e.x,
            y: e.y,
            colorInt: def.projColorInt
          });
        }
      }

      // Overdrive Combo decay timer
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.comboTimer = 0;
          this.comboCount = 0;
        }
      }

      // Boss Arena update (if fighting a Gatekeeper Boss)
      if (this.bossArena && this.bossArena.engine && this.bossArena.engine.boss.alive) {
        this.bossArena.engine.update(dt, this.nowMs, [p], {
          spawnProjectile: (opts) => {
            const id = this.nextId++;
            this.projectiles.set(id, {
              id,
              owner: 'enemy',
              weaponId: 'enemy',
              x: opts.x,
              y: opts.y,
              vx: Math.cos(opts.angle) * opts.speed,
              vy: Math.sin(opts.angle) * opts.speed,
              angle: opts.angle,
              radius: opts.radius || 6,
              damage: opts.damage,
              colorInt: opts.colorInt,
              sourceName: opts.sourceName,
              life: 0,
              maxLife: opts.maxLife || 2.6
            });
            this.events.push({ type: 'enemyShoot', x: opts.x, y: opts.y, colorInt: opts.colorInt });
          },
          fireBeam: (opts) => {
            this.events.push({
              type: 'laserBeam',
              mega: true,
              x1: Math.round(opts.x1),
              y1: Math.round(opts.y1),
              x2: Math.round(opts.x2),
              y2: Math.round(opts.y2),
              width: opts.width || 24,
              colorInt: opts.colorInt || 0xff4757
            });
            if (p.alive && distPointToSegment(p.x, p.y, opts.x1, opts.y1, opts.x2, opts.y2) <= this.CONFIG.SHIP.RADIUS + (opts.width || 24) * 0.5) {
              this.damagePlayer(opts.damage, `Vaporized by ${opts.sourceName}`);
            }
          },
          detonateCircle: (opts) => {
            this.events.push({
              type: 'novaPulse',
              x: Math.round(opts.x),
              y: Math.round(opts.y),
              radius: opts.radius,
              colorInt: opts.colorInt || 0xff4757
            });
            if (p.alive && Math.hypot(p.x - opts.x, p.y - opts.y) <= opts.radius + this.CONFIG.SHIP.RADIUS) {
              this.damagePlayer(opts.damage, `Blasted by ${opts.sourceName}`);
            }
          },
          damagePlayer: (pl, amount, kx, ky, cause) => {
            pl.vx += kx;
            pl.vy += ky;
            this.damagePlayer(amount, cause);
          },
          pullPlayer: (pl, fx, fy) => {
            pl.vx += fx;
            pl.vy += fy;
          },
          onPhase2: (info) => {
            this.events.push({
              type: 'spBossPhase2',
              x: info.x,
              y: info.y,
              name: info.name,
              colorInt: info.colorInt
            });
          },
          pushEvent: (ev) => this.events.push(ev)
        });
      }

      // Dynamic Cosmic Anomalies drift, expire & spawn (normal sectors only)
      for (const an of this.anomalies.values()) {
        an.life += dt;
        an.x += an.vx * dt;
        an.y += an.vy * dt;
        if (an.x < 120 || an.x > this.W - 120) an.vx *= -1;
        if (an.y < 120 || an.y > this.H - 120) an.vy *= -1;
        if (an.life >= an.maxLife) this.anomalies.delete(an.id);
      }
      if (!this.bossArena && this.anomalies.size === 0 && this.SP.ANOMALIES) {
        this.anomalyTimer -= dt;
        if (this.anomalyTimer <= 0) {
          const [minI, maxI] = this.SP.ANOMALIES.spawnIntervalRange || [48, 68];
          this.anomalyTimer = rand(minI, maxI);
          this.spawnAnomaly();
        }
      }

      // Projectiles update & collisions
      const extractorMult = this.SP.UPGRADES.extractor.levels[p.extractorLevel].asteroidDmgMult * (1 + this.getMilestoneBonuses().asteroidDmgPct);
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
          if (this.bossArena && this.bossArena.engine && this.bossArena.engine.boss.alive) {
            const b = this.bossArena.engine.boss;
            if (Math.hypot(pr.x - b.x, pr.y - b.y) <= b.radius + pr.radius) {
              const kb = pr.knockback || 0;
              this.damageBoss(pr.damage, Math.cos(pr.angle) * kb * 0.2, Math.sin(pr.angle) * kb * 0.2);
              this.events.push({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
              consumed = true;
            }
          }
          if (!consumed) for (const e of this.enemies.values()) {
            if (Math.hypot(pr.x - e.x, pr.y - e.y) <= e.radius + pr.radius) {
              const eDef = this.SP.ENEMIES[e.type];
              let dmg = pr.damage;
              let kb = pr.knockback || 0;
              if (eDef && eDef.blades) {
                const distFromPlayer = Math.hypot(p.x - e.x, p.y - e.y);
                const isFar = distFromPlayer > eDef.blades.shieldRange;
                if (isFar || this.nowMs < (e.shieldUntil || 0)) {
                  if (isFar) {
                    e.shieldUntil = this.nowMs + eDef.blades.shieldDurationMs;
                    e.bladeMode = 'shield';
                  }
                  dmg = Math.max(1, Math.round(pr.damage * eDef.blades.shieldDamageMult));
                  kb *= 0.2;
                  this.events.push({ type: 'shieldDeflect', x: pr.x, y: pr.y });
                }
              }
              this.damageEnemy(e, dmg, Math.cos(pr.angle) * kb * 0.4, Math.sin(pr.angle) * kb * 0.4);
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
            for (const an of this.anomalies.values()) {
              if (Math.hypot(pr.x - an.x, pr.y - an.y) <= an.radius + pr.radius) {
                this.damageAnomaly(an, pr.damage);
                this.events.push({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
                consumed = true;
                break;
              }
            }
          }
          if (!consumed) {
            for (const a of this.asteroids.values()) {
              if (Math.hypot(pr.x - a.x, pr.y - a.y) <= a.radius + pr.radius) {
                a.hp -= Math.round(pr.damage * extractorMult);
                this.events.push({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
                if (a.hp <= 0) {
                  this.asteroids.delete(a.id);
                  this.player.stats.asteroidsBroken = (this.player.stats.asteroidsBroken || 0) + 1;
                  this.bumpCombo();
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
                  this.checkMilestones();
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

      // Respawn minerals, asteroids, and patrolling enemies smoothly (normal sectors only)
      if (!this.bossArena) {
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
      this.player.stats.itemsSold = (this.player.stats.itemsSold || 0) + count;
      this.checkMissionReadyNotifications();
      this.checkMilestones();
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

      const cargoMax = this.getCargoMax();
      const threshold = (this.SP.COMBO && this.SP.COMBO.fullHaulThreshold) || 0.90;
      const isFullHaul = totalCount >= Math.ceil(cargoMax * threshold);
      let bonusAmount = 0;
      if (isFullHaul) {
        const bonusPct = (this.SP.COMBO && this.SP.COMBO.fullHaulBonusPct) || 0.20;
        bonusAmount = Math.round(totalEarned * bonusPct);
        totalEarned += bonusAmount;
        this.player.stats.fullHauls = (this.player.stats.fullHauls || 0) + 1;
      }

      this.player.inventory = {};
      this.player.money += totalEarned;
      this.player.stats.itemsSold = (this.player.stats.itemsSold || 0) + totalCount;
      this.checkMissionReadyNotifications();
      this.checkMilestones();
      this.save();

      if (isFullHaul) {
        this.events.push({ type: 'spFullHaul', amount: totalEarned, bonusAmount, x: this.player.x, y: this.player.y });
      } else {
        this.events.push({ type: 'spSell', amount: totalEarned, count: totalCount, label: 'CARGO', x: this.player.x, y: this.player.y });
      }
      return { ok: true, earned: totalEarned, count: totalCount, isFullHaul, bonusAmount };
    }

    sellSurplusCargo() {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to sell' };
      const reserved = this.getReservedItemMap(this.currentMap.id);
      let totalCount = 0;
      let totalEarned = 0;
      const mult = this.getSellBonusMult();
      for (const [itemId, qty] of Object.entries(this.player.inventory)) {
        const def = this.SP.ITEMS[itemId];
        if (!def || qty <= 0) continue;
        const surplus = qty - (reserved[itemId] || 0);
        if (surplus <= 0) continue;
        totalCount += surplus;
        totalEarned += Math.round(def.value * mult) * surplus;
        this.player.inventory[itemId] = qty - surplus;
        if (this.player.inventory[itemId] <= 0) delete this.player.inventory[itemId];
      }
      if (totalCount === 0) return { ok: false, reason: 'All cargo is reserved for active missions' };

      this.player.money += totalEarned;
      this.player.stats.itemsSold = (this.player.stats.itemsSold || 0) + totalCount;
      this.checkMissionReadyNotifications();
      this.checkMilestones();
      this.save();
      this.events.push({ type: 'spSell', amount: totalEarned, count: totalCount, label: 'SURPLUS', x: this.player.x, y: this.player.y });
      return { ok: true, earned: totalEarned, count: totalCount };
    }

    depositToQuantumBag(itemId, qty = null) {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to use Quantum Bag' };
      const p = this.player;
      const def = this.SP.ITEMS[itemId];
      if (!def) return { ok: false, reason: 'Unknown item' };
      const have = p.inventory[itemId] || 0;
      if (have <= 0) return { ok: false, reason: 'None in ship cargo' };
      const space = this.getQuantumBagMax() - this.getQuantumBagUsed();
      if (space <= 0) return { ok: false, reason: 'Quantum Bag is full' };
      const requested = qty === null ? have : Math.min(have, Math.max(1, Math.floor(qty)));
      const moved = Math.min(requested, space);
      if (moved <= 0) return { ok: false, reason: 'Quantum Bag is full' };
      if (!p.quantumBag || typeof p.quantumBag !== 'object') p.quantumBag = {};
      p.inventory[itemId] = have - moved;
      if (p.inventory[itemId] <= 0) delete p.inventory[itemId];
      p.quantumBag[itemId] = (p.quantumBag[itemId] || 0) + moved;
      this.checkMissionReadyNotifications();
      this.save();
      return { ok: true, itemId, count: moved };
    }

    depositAllToQuantumBag(opts = {}) {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to use Quantum Bag' };
      const p = this.player;
      if (!p.quantumBag || typeof p.quantumBag !== 'object') p.quantumBag = {};
      const reserved = opts.keepMissionItems ? this.getReservedItemMap(this.currentMap.id) : {};
      let space = this.getQuantumBagMax() - this.getQuantumBagUsed();
      if (space <= 0) return { ok: false, reason: 'Quantum Bag is full' };
      let totalMoved = 0;
      for (const [itemId, qty] of Object.entries({ ...p.inventory })) {
        if (space <= 0) break;
        if (!this.SP.ITEMS[itemId] || qty <= 0) continue;
        const available = qty - (reserved[itemId] || 0);
        if (available <= 0) continue;
        const moved = Math.min(available, space);
        p.inventory[itemId] = qty - moved;
        if (p.inventory[itemId] <= 0) delete p.inventory[itemId];
        p.quantumBag[itemId] = (p.quantumBag[itemId] || 0) + moved;
        space -= moved;
        totalMoved += moved;
      }
      if (totalMoved === 0) {
        return {
          ok: false,
          reason: opts.keepMissionItems ? 'No surplus items to store' : 'Ship cargo is empty'
        };
      }
      this.checkMissionReadyNotifications();
      this.save();
      return { ok: true, count: totalMoved };
    }

    withdrawFromQuantumBag(itemId, qty = null) {
      if (!this.isNearStation()) return { ok: false, reason: 'Dock at ISS Base to use Quantum Bag' };
      const p = this.player;
      const def = this.SP.ITEMS[itemId];
      if (!def) return { ok: false, reason: 'Unknown item' };
      const bag = p.quantumBag || {};
      const have = bag[itemId] || 0;
      if (have <= 0) return { ok: false, reason: 'None in Quantum Bag' };
      const space = this.getCargoMax() - this.getCargoUsed();
      if (space <= 0) return { ok: false, reason: 'Ship Cargo Hold is full' };
      const requested = qty === null ? have : Math.min(have, Math.max(1, Math.floor(qty)));
      const moved = Math.min(requested, space);
      if (moved <= 0) return { ok: false, reason: 'Ship Cargo Hold is full' };
      bag[itemId] = have - moved;
      if (bag[itemId] <= 0) delete bag[itemId];
      p.inventory[itemId] = (p.inventory[itemId] || 0) + moved;
      this.checkMissionReadyNotifications();
      this.save();
      return { ok: true, itemId, count: moved };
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
      if (p.money < stats.cost) return { ok: false, reason: `Need ₵${stats.cost}` };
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
      if (p.money < cost) return { ok: false, reason: `Need ₵${cost}` };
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
      if (p.money < next.price) return { ok: false, reason: `Need ₵${next.price}` };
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
      if (p.money < ship.price) return { ok: false, reason: `Need ₵${ship.price}` };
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
      if (p.money < w.price) return { ok: false, reason: `Need ₵${w.price}` };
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
      if (p.money < stats.nextUpgradeCost) return { ok: false, reason: `Need ₵${stats.nextUpgradeCost}` };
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
      const portals = this.getActivePortals();
      const portal = portalId
        ? portals.find((pt) => pt.id === portalId)
        : this.getNearestPortal();
      if (!portal) return { ok: false, reason: 'Move closer to a warp portal' };
      if (Math.hypot(this.player.x - portal.x, this.player.y - portal.y) > this.SP.PORTAL.interactRadius) {
        return { ok: false, reason: 'Too far from warp portal' };
      }

      // Leaving a cleared Boss Arena via Victory or Return portal
      if (this.bossArena) {
        const fromMapId = this.bossArena.fromMapId;
        const targetMap = this.getMapDef(portal.targetMapId);
        const isReturn = Boolean(portal.isReturnPortal);
        this.loadMap(targetMap.id, isReturn ? { spawnNearStation: true } : { arrivalFromMapId: fromMapId, spawnNearStation: false });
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

      // Gatekeeper Boss check: if boss not yet defeated (or bossOnly portal), enter parallel Boss Arena!
      if (portal.bossId && (portal.bossOnly || !(this.player.defeatedBosses || []).includes(portal.bossId))) {
        return this.enterBossArena(portal.bossId, this.currentMap.id);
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
      if (this.bossArena) {
        const returnMap = this.bossArena.fromMapId || p.currentMapId || 'sector_1';
        this.loadMap(returnMap, { spawnNearStation: true });
      }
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
      p.abilityCooldowns = { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 };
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
      const activeShieldDelay = p.shieldBroken
        ? (this.SP.SHIELD.BREAK_DELAY_MS || 8000)
        : (this.SP.SHIELD.REGEN_DELAY_MS || 5500);
      const shieldRegenDelayMs = Math.max(0, activeShieldDelay - (this.nowMs - p.lastShieldHitAt));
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
        shipShieldRadius: ship.shieldRadius || null,
        shipExhaustOffset: ship.exhaustOffset || 19,
        shipExhaustLanes: ship.exhaustLanes || null,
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
        shieldThreshold: 0,
        abilityCooldowns: {
          dash: Math.max(0, ((p.abilityCooldowns && p.abilityCooldowns.dash) || 0) - this.nowMs),
          mega_beam: Math.max(0, ((p.abilityCooldowns && p.abilityCooldowns.mega_beam) || 0) - this.nowMs),
          arc_lightning: Math.max(0, ((p.abilityCooldowns && p.abilityCooldowns.arc_lightning) || 0) - this.nowMs),
          nova_pulse: Math.max(0, ((p.abilityCooldowns && p.abilityCooldowns.nova_pulse) || 0) - this.nowMs)
        },
        sprintEligible: this.isSprintEligible(),
        sprintActive: Boolean(p.sprintActive),
        sprintStamina: Math.round(p.sprintStamina || 0),
        sprintMaxStamina: (this.CONFIG.SPRINT && this.CONFIG.SPRINT.MAX_STAMINA) || 100
      };

      const npc = this.getStationNpc(this.currentMap.id);
      const reservedCargo = this.getReservedItemMap(this.currentMap.id);
      const hasSurplusCargo = Object.entries(p.inventory).some(([id, qty]) => qty > (reservedCargo[id] || 0));
      const bag = p.quantumBag || {};
      const enrichedMissions = this.getCurrentMissions().map((m) => {
        const itemsReq = (m.itemsReq || []).map((req) => {
          const haveQty = p.inventory[req.itemId] || 0;
          const inBagQty = bag[req.itemId] || 0;
          return { ...req, haveQty, inBagQty, done: haveQty >= req.qty };
        });
        const killsReq = m.killsReq ? { ...m.killsReq, done: m.killsReq.progress >= m.killsReq.goal } : null;
        const accepted = m.accepted !== false;
        const canDeliver = accepted && (!killsReq || killsReq.done) && itemsReq.every((r) => r.done);
        return {
          ...m,
          accepted,
          killsReq,
          itemsReq,
          canDeliver
        };
      });
      const readyMissionCount = enrichedMissions.filter((m) => m.canDeliver).length;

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
        anomalies: Array.from(this.anomalies.values()),
        drops: Array.from(this.drops.values()),
        station: this.bossArena ? null : this.station,
        portals: this.getActivePortals().map((pt) => {
          const bossDef = pt.bossId && this.SP.BOSSES ? this.SP.BOSSES[pt.bossId] : null;
          const needsBoss = Boolean(bossDef && (pt.bossOnly || !(p.defeatedBosses || []).includes(pt.bossId)));
          return {
            ...pt,
            recommendedLevel: bossDef && needsBoss ? bossDef.recommendedLevel : this.getMapDef(pt.targetMapId).recommendedLevel,
            targetName: bossDef && needsBoss ? `BOSS: ${bossDef.name}` : this.getMapDef(pt.targetMapId).name,
            needsBoss,
            bossName: bossDef ? bossDef.name : null
          };
        }),
        boss: this.bossArena && this.bossArena.engine ? this.bossArena.engine.getSnapshot() : null,
        events: this.events,
        singleplayer: {
          map: this.bossArena
            ? {
                ...this.currentMap,
                id: `boss_arena_${this.bossArena.bossId}`,
                name: `BOSS ARENA: ${this.bossArena.def.name}`,
                bgTheme: null,
                accentColor: this.bossArena.def.color,
                accentInt: this.bossArena.def.colorInt
              }
            : this.currentMap,
          inBossArena: Boolean(this.bossArena),
          defeatedBosses: (p.defeatedBosses || []).slice(),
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
          isFullHaulReady: this.getCargoUsed() >= Math.ceil(this.getCargoMax() * ((this.SP.COMBO && this.SP.COMBO.fullHaulThreshold) || 0.90)),
          inventory: { ...p.inventory },
          quantumBag: { ...(p.quantumBag || {}) },
          quantumBagUsed: this.getQuantumBagUsed(),
          quantumBagMax: this.getQuantumBagMax(),
          nearStation,
          nearPortal: nearPortal ? (() => {
            const bossDef = nearPortal.bossId && this.SP.BOSSES ? this.SP.BOSSES[nearPortal.bossId] : null;
            const needsBoss = Boolean(!this.bossArena && bossDef && (nearPortal.bossOnly || !(p.defeatedBosses || []).includes(nearPortal.bossId)));
            return {
              ...nearPortal,
              recommendedLevel: bossDef && needsBoss ? bossDef.recommendedLevel : this.getMapDef(nearPortal.targetMapId).recommendedLevel,
              targetName: bossDef && needsBoss ? `BOSS: ${bossDef.name}` : this.getMapDef(nearPortal.targetMapId).name,
              needsBoss,
              bossName: bossDef ? bossDef.name : null
            };
          })() : null,
          unlockedMaps: p.unlockedMaps.slice(),
          combo: {
            count: this.comboCount,
            mult: this.getComboTier().mult,
            label: this.getComboTier().label,
            timerRatio: this.SP.COMBO ? Math.max(0, Math.min(1, this.comboTimer / this.SP.COMBO.windowSec)) : 0
          },
          npc,
          missions: enrichedMissions,
          activeMission: enrichedMissions[0] || null,
          missionNumber: (enrichedMissions[0] && enrichedMissions[0].orderNum) || ((p.missionSeqByMap && p.missionSeqByMap[this.currentMap.id] || 0) + 1),
          readyMissionCount,
          reservedCargo,
          hasSurplusCargo,
          contracts: enrichedMissions,
          contractStreak: p.contractStreak || 0,
          milestones: Object.values(this.SP.MILESTONES || {}).map((m) => ({
            ...m,
            current: this.getMilestoneStatValue(m.stat),
            unlocked: (p.unlockedMilestones || []).includes(m.id)
          })),
          stats: { ...p.stats },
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
