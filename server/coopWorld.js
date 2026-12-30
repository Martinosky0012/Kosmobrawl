const CONFIG = require('../shared/config');
const KosmoBossEngine = require('../shared/bossEngine');
const { KosmoSingleplayerWorld } = require('../public/js/singleplayerWorld');

const SP = CONFIG.SINGLEPLAYER;
const distPointToSegment = KosmoBossEngine.distPointToSegment;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function pickWeighted(items) {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

class SharedRoom {
  constructor(roomId, opts = {}) {
    this.id = roomId;
    this.isBossArena = Boolean(opts.isBossArena);
    this.mapDef = opts.mapDef || SP.MAPS[0];
    this.bossId = opts.bossId || null;
    this.bossDef = opts.bossDef || null;
    this.fromMapId = opts.fromMapId || this.mapDef.id;
    this.hostId = opts.hostId || null;
    this.hostName = opts.hostName || 'PILOT';
    this.createdAt = Date.now();
    this.victoryHandled = false;

    const arenaCfg = SP.BOSS_ARENA || { width: 1560, height: 1560 };
    this.W = this.isBossArena ? (arenaCfg.width || 1560) : SP.WORLD_WIDTH;
    this.H = this.isBossArena ? (arenaCfg.height || 1560) : SP.WORLD_HEIGHT;
    this.station = this.isBossArena
      ? null
      : {
          x: this.W / 2,
          y: this.H / 2,
          radius: SP.STATION.radius,
          dockRadius: SP.STATION.dockRadius,
          safeZoneRadius: SP.STATION.safeZoneRadius
        };

    this.players = new Set(); // socketIds
    this.minerals = new Map();
    this.asteroids = new Map();
    this.enemies = new Map();
    this.anomalies = new Map();
    this.drops = new Map();
    this.projectiles = new Map();
    this.portals = this.isBossArena ? [] : this.mapDef.portals.slice();
    this.events = [];

    this.nextId = 1;
    this.enemyRespawnTimer = 0;
    this.anomalyTimer = (SP.ANOMALIES && SP.ANOMALIES.firstSpawnDelay) || 24;
    this.bossEngine = this.isBossArena
      ? new KosmoBossEngine(CONFIG, this.bossId, { width: this.W, height: this.H, playerCount: 1 })
      : null;

    if (!this.isBossArena) {
      for (let i = 0; i < SP.MAX_MINERALS; i++) this.spawnMineral();
      for (let i = 0; i < this.mapDef.asteroidCount; i++) this.spawnAsteroid();
      for (let i = 0; i < this.mapDef.enemyCount; i++) this.spawnEnemy({ isWarden: false });
      this.spawnEnemy({ isWarden: true });
    }
  }

  randomOutsideStation(minDist, pad = 120) {
    for (let i = 0; i < 20; i++) {
      const x = rand(pad, this.W - pad);
      const y = rand(pad, this.H - pad);
      if (!this.station || Math.hypot(x - this.station.x, y - this.station.y) >= minDist) return { x, y };
    }
    return { x: pad, y: pad };
  }

  isInSafeZone(x, y) {
    if (!this.station) return false;
    return Math.hypot(x - this.station.x, y - this.station.y) <= this.station.safeZoneRadius;
  }

  isNearStation(x, y) {
    if (!this.station) return false;
    return Math.hypot(x - this.station.x, y - this.station.y) <= this.station.dockRadius;
  }

  spawnMineral(custom = null) {
    const typeId = custom && custom.type ? custom.type : pickWeighted(this.mapDef.minerals).type;
    const minDef = CONFIG.MINERALS[typeId] || CONFIG.MINERALS.copper;
    const sizeDef = custom && custom.size
      ? CONFIG.MINERAL_SIZES.find((s) => s.id === custom.size) || CONFIG.MINERAL_SIZES[0]
      : pickWeighted(CONFIG.MINERAL_SIZES);
    const pos = custom && custom.x !== undefined ? { x: custom.x, y: custom.y } : this.randomOutsideStation(this.station ? this.station.safeZoneRadius + 40 : 80, 90);
    const qty = sizeDef.id === 'large' ? 3 : sizeDef.id === 'medium' ? 2 : 1;
    const id = this.nextId++;
    const m = {
      id,
      type: typeId,
      size: sizeDef.id,
      radius: sizeDef.radius,
      qty,
      value: (SP.ITEMS[typeId] ? SP.ITEMS[typeId].value : minDef.baseValue) * qty,
      x: clamp(pos.x, 50, this.W - 50),
      y: clamp(pos.y, 50, this.H - 50),
      vx: custom && custom.vx !== undefined ? custom.vx : rand(-8, 8),
      vy: custom && custom.vy !== undefined ? custom.vy : rand(-8, 8),
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.9, 0.9),
      variant: Math.floor(Math.random() * 3)
    };
    this.minerals.set(id, m);
    return m;
  }

  spawnAsteroid() {
    const sizeDef = pickWeighted(Object.values(CONFIG.ASTEROID_SIZES));
    const pos = this.randomOutsideStation(this.station ? this.station.safeZoneRadius + 130 : 120, 120);
    const ang = rand(0, Math.PI * 2);
    const spd = rand(sizeDef.speedMin * 0.75, sizeDef.speedMax * 0.75);
    const id = this.nextId++;
    const ast = {
      id,
      size: sizeDef.id,
      radius: sizeDef.radius,
      hp: sizeDef.hp,
      maxHp: sizeDef.hp,
      x: pos.x,
      y: pos.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.55, 0.55),
      variant: Math.floor(Math.random() * 3)
    };
    this.asteroids.set(id, ast);
    return ast;
  }

  spawnEnemy({ isWarden = false } = {}) {
    const typeId = isWarden ? this.mapDef.wardenType : pickWeighted(this.mapDef.enemies).type;
    const def = SP.ENEMIES[typeId];
    if (!def) return null;
    const [minLv, maxLv] = this.mapDef.enemyLevelRange;
    const level = isWarden ? maxLv + 1 : Math.floor(rand(minLv, maxLv + 1));
    const pos = this.randomOutsideStation(isWarden ? 950 : (this.station ? this.station.safeZoneRadius + 190 : 200), 180);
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
      hitBy: new Set(),
      color: def.color,
      colorInt: def.colorInt
    };
    this.enemies.set(id, enemy);
    return enemy;
  }

  spawnDrop(itemId, qty, x, y) {
    const def = SP.ITEMS[itemId];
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

  spawnAnomaly() {
    if (!SP.ANOMALIES || !SP.ANOMALIES.types) return null;
    const defs = Object.values(SP.ANOMALIES.types);
    const def = defs[Math.floor(Math.random() * defs.length)];
    const idx = this.mapDef.index || 1;
    const maxHp = Math.round(def.baseHp * Math.pow(1.48, idx - 1));
    const pos = this.randomOutsideStation(this.station ? this.station.safeZoneRadius + 380 : 300, 260);
    const ang = rand(0, Math.PI * 2);
    const id = this.nextId++;
    const an = {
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
      colorInt: def.colorInt,
      hitBy: new Set()
    };
    this.anomalies.set(id, an);
    this.pushEvent({ type: 'spAnomalySpawn', name: def.name, color: def.color, colorInt: def.colorInt, x: pos.x, y: pos.y });
    return an;
  }

  pushEvent(ev) {
    if (this.events.length < 150) this.events.push(ev);
  }
}

class CoopStoryManager {
  constructor(db, onBossInvite) {
    this.db = db;
    this.onBossInvite = typeof onBossInvite === 'function' ? onBossInvite : () => {};
    this.sectorRooms = new Map();
    this.bossRooms = new Map();
    this.pilots = new Map(); // socketId -> { id, userId, sp, roomId, returnMapId, saveTimer, syncCallback }
    this.nextArenaSeq = 1;
    this.nowMs = 0;

    for (const mapDef of SP.MAPS) {
      this.sectorRooms.set(mapDef.id, new SharedRoom(mapDef.id, { mapDef, isBossArena: false }));
    }
  }

  getRoom(roomId) {
    return this.sectorRooms.get(roomId) || this.bossRooms.get(roomId) || null;
  }

  getMapDef(mapId) {
    return SP.MAPS.find((m) => m.id === mapId) || SP.MAPS[0];
  }

  addPilot(socketId, { name, colorId, userId = null, savedData = null, onSaveSync = null } = {}) {
    // Load from SQLite if authenticated, else use provided client local save
    let initial = savedData || null;
    if (userId && this.db) {
      const dbSave = this.db.getSave(userId);
      if (dbSave) initial = dbSave;
    }

    const memAdapter = {
      data: initial,
      load() { return this.data; },
      save(payload) { this.data = payload; return true; }
    };

    const sp = new KosmoSingleplayerWorld(CONFIG, {
      name,
      colorId,
      saveAdapter: memAdapter,
      ignoreSave: !initial
    });
    sp.player.id = socketId;
    sp.nowMs = this.nowMs;

    const startMapId = sp.player.currentMapId || 'sector_1';
    const room = this.sectorRooms.get(startMapId) || this.sectorRooms.get('sector_1');
    const pilot = {
      id: socketId,
      userId,
      sp,
      roomId: room.id,
      returnMapId: room.id,
      saveTimer: 0,
      onSaveSync: typeof onSaveSync === 'function' ? onSaveSync : null
    };

    // Spawn safely near sector station
    sp.currentMap = room.mapDef;
    sp.W = room.W;
    sp.H = room.H;
    sp.player.x = room.station.x + rand(-40, 40);
    sp.player.y = room.station.y + room.station.dockRadius - 32;
    sp.player.vx = 0;
    sp.player.vy = 0;
    sp.player.invulnUntil = this.nowMs + 1600;

    room.players.add(socketId);
    this.pilots.set(socketId, pilot);
    this.persistPilot(pilot);
    return pilot;
  }

  persistPilot(pilot) {
    if (!pilot || !pilot.sp) return;
    const payload = pilot.sp.serializeProgress();
    if (pilot.userId && this.db) {
      this.db.upsertSave(pilot.userId, payload);
    }
    if (pilot.onSaveSync) {
      pilot.onSaveSync(payload);
    }
  }

  removePilot(socketId) {
    const pilot = this.pilots.get(socketId);
    if (!pilot) return;
    this.persistPilot(pilot);
    const room = this.getRoom(pilot.roomId);
    if (room) {
      room.players.delete(socketId);
      this.cleanupBossRoomIfEmpty(room);
    }
    this.pilots.delete(socketId);
  }

  cleanupBossRoomIfEmpty(room) {
    if (!room || !room.isBossArena) return;
    if (room.players.size === 0) {
      this.bossRooms.delete(room.id);
    } else if (room.bossEngine && room.bossEngine.boss.alive) {
      room.bossEngine.rescaleForCoop(room.players.size);
    }
  }

  movePilotToRoom(pilot, targetRoom, opts = {}) {
    const oldRoom = this.getRoom(pilot.roomId);
    if (oldRoom) {
      oldRoom.players.delete(pilot.id);
      this.cleanupBossRoomIfEmpty(oldRoom);
    }
    pilot.roomId = targetRoom.id;
    targetRoom.players.add(pilot.id);

    const p = pilot.sp.player;
    pilot.sp.W = targetRoom.W;
    pilot.sp.H = targetRoom.H;
    if (!targetRoom.isBossArena) {
      pilot.sp.currentMap = targetRoom.mapDef;
      p.currentMapId = targetRoom.mapDef.id;
      if (!p.unlockedMaps.includes(targetRoom.mapDef.id)) {
        p.unlockedMaps.push(targetRoom.mapDef.id);
      }
      pilot.sp.ensureMissions(targetRoom.mapDef.id);
      pilot.returnMapId = targetRoom.mapDef.id;
      if (opts.arrivalFromMapId) {
        const pt = targetRoom.mapDef.portals.find((x) => x.targetMapId === opts.arrivalFromMapId);
        if (pt) {
          const cx = targetRoom.W / 2 - pt.x;
          const cy = targetRoom.H / 2 - pt.y;
          const len = Math.max(1, Math.hypot(cx, cy));
          p.x = clamp(pt.x + (cx / len) * 78, 80, targetRoom.W - 80);
          p.y = clamp(pt.y + (cy / len) * 78, 80, targetRoom.H - 80);
          p.angle = Math.atan2(cy, cx);
        } else {
          p.x = targetRoom.station.x;
          p.y = targetRoom.station.y + targetRoom.station.dockRadius - 32;
        }
      } else {
        p.x = targetRoom.station.x + rand(-36, 36);
        p.y = targetRoom.station.y + targetRoom.station.dockRadius - 32;
      }
    } else {
      // Entering parallel Boss Arena!
      const idx = Math.max(0, targetRoom.players.size - 1);
      p.x = targetRoom.W / 2 + ((idx % 2 === 0 ? -1 : 1) * Math.floor((idx + 1) / 2) * 70);
      p.y = Math.min(targetRoom.H - 190, Math.round(targetRoom.H * 0.78));
      p.angle = -Math.PI / 2;
      if (targetRoom.bossEngine && targetRoom.bossEngine.boss.alive) {
        targetRoom.bossEngine.rescaleForCoop(targetRoom.players.size);
      }
    }

    p.vx = 0;
    p.vy = 0;
    p.invulnUntil = this.nowMs + 1600;
    this.persistPilot(pilot);
  }

  createBossArena(pilot, bossId, fromMapId) {
    const bossDef = SP.BOSSES && SP.BOSSES[bossId];
    if (!bossDef) return { ok: false, reason: 'Unknown boss' };
    const arenaId = `boss_arena_${bossId}_${this.nextArenaSeq++}`;
    const mapDef = this.getMapDef(fromMapId);
    const arena = new SharedRoom(arenaId, {
      isBossArena: true,
      mapDef,
      bossId,
      bossDef,
      fromMapId,
      hostId: pilot.id,
      hostName: pilot.sp.player.name
    });
    this.bossRooms.set(arenaId, arena);
    pilot.returnMapId = fromMapId;
    this.movePilotToRoom(pilot, arena);
    arena.pushEvent({
      type: 'spBossStart',
      bossId: bossDef.id,
      bossName: bossDef.name,
      role: bossDef.role,
      colorInt: bossDef.colorInt,
      x: pilot.sp.player.x,
      y: pilot.sp.player.y
    });

    this.broadcastBossInvite(arena, pilot.id);
    return { ok: true, arenaId, bossId, bossName: bossDef.name };
  }

  broadcastBossInvite(arena, senderId) {
    if (!arena || !arena.isBossArena || !arena.bossEngine || !arena.bossEngine.boss.alive) return;
    const payload = {
      arenaId: arena.id,
      bossId: arena.bossId,
      bossName: arena.bossDef.name,
      role: arena.bossDef.role,
      hostName: arena.hostName,
      fromMapId: arena.fromMapId,
      playerCount: arena.players.size,
      color: arena.bossDef.color,
      expiresAt: Date.now() + 26000
    };
    const recipients = [];
    for (const [sid, pl] of this.pilots) {
      if (sid === senderId || pl.roomId === arena.id) continue;
      recipients.push(sid);
    }
    if (recipients.length > 0) {
      this.onBossInvite(recipients, payload);
    }
  }

  joinBossArena(socketId, arenaId) {
    const pilot = this.pilots.get(socketId);
    if (!pilot || !pilot.sp.player.alive) return { ok: false, reason: 'Pilot not ready' };
    const arena = this.bossRooms.get(arenaId);
    if (!arena || !arena.bossEngine || !arena.bossEngine.boss.alive) {
      return { ok: false, reason: 'Boss fight already ended' };
    }
    if (pilot.roomId === arena.id) return { ok: true, arenaId: arena.id };
    const curRoom = this.getRoom(pilot.roomId);
    if (curRoom && !curRoom.isBossArena) {
      pilot.returnMapId = curRoom.mapDef.id;
    }
    this.movePilotToRoom(pilot, arena);
    arena.pushEvent({
      type: 'spBossAllyJoined',
      name: pilot.sp.player.name,
      coopCount: arena.players.size,
      x: pilot.sp.player.x,
      y: pilot.sp.player.y
    });
    return { ok: true, arenaId: arena.id, bossName: arena.bossDef.name };
  }

  setPilotInput(socketId, input) {
    const pilot = this.pilots.get(socketId);
    if (!pilot) return;
    pilot.sp.setInput(input);
  }

  handleAction(socketId, payload = {}) {
    const pilot = this.pilots.get(socketId);
    if (!pilot) return { ok: false, reason: 'Not in Co-op Story' };
    const room = this.getRoom(pilot.roomId);
    if (!room) return { ok: false, reason: 'Room not found' };
    const sp = pilot.sp;
    const p = sp.player;
    sp.nowMs = this.nowMs;
    sp.events = [];

    const action = payload.action;
    let res = { ok: false, reason: 'Unknown action' };

    if (action === 'useAbility') {
      res = this.usePilotAbility(pilot, room, payload.abilityId);
      return res;
    }

    if (action === 'inviteBoss') {
      if (!room.isBossArena || !room.bossEngine || !room.bossEngine.boss.alive) {
        return { ok: false, reason: 'Not in an active boss fight' };
      }
      this.broadcastBossInvite(room, pilot.id);
      return { ok: true };
    }

    if (action === 'respawnAtBase') {
      const targetSector = this.sectorRooms.get(pilot.returnMapId || p.currentMapId || 'sector_1') || this.sectorRooms.get('sector_1');
      p.alive = true;
      p.maxHp = sp.getLevelMaxHp(p.level, p.hullLevel, p.shipId);
      p.hp = p.maxHp;
      p.maxShield = sp.getMaxShield(p.shipId);
      p.shield = p.maxShield;
      p.abilityCooldowns = { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 };
      sp.deathStats = null;
      this.movePilotToRoom(pilot, targetSector);
      return { ok: true };
    }

    if (action === 'warpThroughPortal') {
      const portals = room.portals || [];
      let portal = payload.portalId ? portals.find((pt) => pt.id === payload.portalId) : null;
      if (!portal) {
        let bestD = SP.PORTAL.interactRadius;
        for (const pt of portals) {
          const d = Math.hypot(p.x - pt.x, p.y - pt.y);
          if (d <= bestD) { bestD = d; portal = pt; }
        }
      }
      if (!portal) return { ok: false, reason: 'Move closer to a warp portal' };
      if (Math.hypot(p.x - portal.x, p.y - portal.y) > SP.PORTAL.interactRadius) {
        return { ok: false, reason: 'Too far from warp portal' };
      }

      if (room.isBossArena) {
        const isReturn = Boolean(portal.isReturnPortal);
        const destId = isReturn ? (pilot.returnMapId || room.fromMapId) : portal.targetMapId;
        const destRoom = this.sectorRooms.get(destId) || this.sectorRooms.get('sector_1');
        this.movePilotToRoom(pilot, destRoom, isReturn ? {} : { arrivalFromMapId: room.fromMapId });
        destRoom.pushEvent({
          type: 'spWarp',
          playerId: pilot.id,
          mapId: destRoom.mapDef.id,
          mapName: destRoom.mapDef.name,
          index: destRoom.mapDef.index,
          colorInt: destRoom.mapDef.accentInt,
          x: p.x,
          y: p.y
        });
        return { ok: true, mapId: destRoom.mapDef.id };
      }

      // Gatekeeper Boss check!
      if (portal.bossId && (portal.bossOnly || !(p.defeatedBosses || []).includes(portal.bossId))) {
        return this.createBossArena(pilot, portal.bossId, room.mapDef.id);
      }

      const destRoom = this.sectorRooms.get(portal.targetMapId) || this.sectorRooms.get('sector_1');
      this.movePilotToRoom(pilot, destRoom, { arrivalFromMapId: room.mapDef.id });
      destRoom.pushEvent({
        type: 'spWarp',
        playerId: pilot.id,
        mapId: destRoom.mapDef.id,
        mapName: destRoom.mapDef.name,
        index: destRoom.mapDef.index,
        colorInt: destRoom.mapDef.accentInt,
        x: p.x,
        y: p.y
      });
      return { ok: true, mapId: destRoom.mapDef.id };
    }

    // Station & Ship Economy / Mission / Quantum Bag actions delegated cleanly to sp
    sp.station = room.station || { x: -99999, y: -99999, radius: 0, dockRadius: 0, safeZoneRadius: 0 };
    sp.bossArena = room.isBossArena ? { bossId: room.bossId } : null;

    if (action === 'sellItem') res = sp.sellItem(payload.itemId, payload.qty ?? null);
    else if (action === 'sellAllCargo') res = sp.sellAllCargo();
    else if (action === 'sellSurplusCargo') res = sp.sellSurplusCargo();
    else if (action === 'stationRepair') res = sp.stationRepair();
    else if (action === 'buyRepair') res = sp.buyRepair();
    else if (action === 'buyHullUpgrade') res = sp.buyHullUpgrade();
    else if (action === 'buyMagnetUpgrade') res = sp.buyMagnetUpgrade();
    else if (action === 'buySpeedUpgrade') res = sp.buySpeedUpgrade();
    else if (action === 'buyCargoUpgrade') res = sp.buyCargoUpgrade();
    else if (action === 'buyExtractorUpgrade') res = sp.buyExtractorUpgrade();
    else if (action === 'buyShieldRegenUpgrade') res = sp.buyShieldRegenUpgrade();
    else if (action === 'buyShip') res = sp.buyShip(payload.shipId);
    else if (action === 'buyWeapon') res = sp.buyWeapon(payload.weaponId);
    else if (action === 'upgradeWeapon') res = sp.upgradeWeapon(payload.weaponId);
    else if (action === 'deliverMission') res = sp.deliverMission(payload.missionId || null);
    else if (action === 'rerollMission') res = sp.rerollMission(payload.missionId || null);
    else if (action === 'depositToQuantumBag') res = sp.depositToQuantumBag(payload.itemId, payload.qty ?? null);
    else if (action === 'depositAllToQuantumBag') res = sp.depositAllToQuantumBag({ keepMissionItems: Boolean(payload.keepMissionItems) });
    else if (action === 'withdrawFromQuantumBag') res = sp.withdrawFromQuantumBag(payload.itemId, payload.qty ?? null);

    for (const ev of sp.events) room.pushEvent(ev);
    sp.events = [];
    if (res && res.ok) this.persistPilot(pilot);
    return res;
  }

  damagePilot(pilot, room, amount, cause) {
    const sp = pilot.sp;
    const p = sp.player;
    sp.nowMs = this.nowMs;
    sp.station = room.station || { x: -99999, y: -99999, radius: 0, dockRadius: 0, safeZoneRadius: 0 };
    sp.bossArena = room.isBossArena ? { bossId: room.bossId } : null;
    sp.events = [];
    sp.damagePlayer(amount, cause);
    for (const ev of sp.events) room.pushEvent(ev);
    sp.events = [];
    if (!p.alive) this.persistPilot(pilot);
  }

  damageRoomEnemy(room, enemy, amount, kx, ky, attackerPilot) {
    enemy.hp -= amount;
    enemy.vx += kx;
    enemy.vy += ky;
    if (enemy.behavior === 'passive' && !enemy.provoked) enemy.provoked = true;
    if (attackerPilot) enemy.hitBy.add(attackerPilot.id);

    if (enemy.hp <= 0) {
      room.enemies.delete(enemy.id);
      const def = SP.ENEMIES[enemy.type];
      if (def && def.drops.length > 0) {
        const dropId = def.drops[Math.floor(Math.random() * def.drops.length)];
        room.spawnDrop(dropId, enemy.isWarden ? 3 : (Math.random() < 0.35 ? 2 : 1), enemy.x, enemy.y);
      }
      if (enemy.isWarden) {
        room.spawnDrop('quantum_cell', 1, enemy.x + 18, enemy.y - 12);
        const bonusOre = room.mapDef.minerals[room.mapDef.minerals.length - 1].type;
        room.spawnMineral({ type: bonusOre, size: 'large', x: enemy.x - 20, y: enemy.y + 14 });
      }

      // Grant kills, XP, and mission credit to every participant who hit the enemy!
      const participants = enemy.hitBy.size > 0 ? Array.from(enemy.hitBy) : (attackerPilot ? [attackerPilot.id] : []);
      for (const sid of participants) {
        const pl = this.pilots.get(sid);
        if (!pl || pl.roomId !== room.id) continue;
        pl.sp.player.kills += 1;
        pl.sp.bumpCombo();
        if (enemy.isWarden) pl.sp.player.stats.wardensKilled = (pl.sp.player.stats.wardensKilled || 0) + 1;
        pl.sp.events = [];
        pl.sp.grantXp(enemy.xpReward, enemy.x, enemy.y);
        pl.sp.progressMissionKills(enemy);
        pl.sp.checkMilestones();
        for (const ev of pl.sp.events) room.pushEvent({ ...ev, playerId: sid });
        pl.sp.events = [];
      }
      room.pushEvent({ type: 'enemyKilled', name: enemy.name, isWarden: enemy.isWarden, xp: enemy.xpReward, x: enemy.x, y: enemy.y, colorInt: enemy.colorInt });
      room.pushEvent({ type: 'explosion', x: enemy.x, y: enemy.y, colorInt: enemy.colorInt });
    }
  }

  damageRoomAsteroid(room, ast, rawDamage, attackerPilot) {
    const extMult = attackerPilot
      ? (SP.UPGRADES.extractor.levels[attackerPilot.sp.player.extractorLevel].asteroidDmgMult * (1 + attackerPilot.sp.getMilestoneBonuses().asteroidDmgPct))
      : 1;
    ast.hp -= Math.round(rawDamage * extMult);
    if (ast.hp <= 0) {
      room.asteroids.delete(ast.id);
      room.pushEvent({ type: 'explosion', x: ast.x, y: ast.y, colorInt: 0xffb84d });
      const drops = ast.size === 'large' ? 4 : ast.size === 'medium' ? 3 : 2;
      for (let i = 0; i < drops; i++) {
        room.spawnMineral({
          type: pickWeighted(room.mapDef.minerals).type,
          size: ast.size === 'large' && i === 0 ? 'large' : 'medium',
          x: ast.x + rand(-24, 24),
          y: ast.y + rand(-24, 24),
          vx: rand(-75, 75),
          vy: rand(-75, 75)
        });
      }
      if (attackerPilot) {
        attackerPilot.sp.player.stats.asteroidsBroken = (attackerPilot.sp.player.stats.asteroidsBroken || 0) + 1;
        attackerPilot.sp.bumpCombo();
        attackerPilot.sp.events = [];
        attackerPilot.sp.grantXp(ast.size === 'large' ? 28 : ast.size === 'medium' ? 16 : 9, ast.x, ast.y);
        attackerPilot.sp.checkMilestones();
        for (const ev of attackerPilot.sp.events) room.pushEvent({ ...ev, playerId: attackerPilot.id });
        attackerPilot.sp.events = [];
      }
    }
  }

  damageRoomAnomaly(room, an, amount, attackerPilot) {
    an.hp -= amount;
    if (attackerPilot) an.hitBy.add(attackerPilot.id);
    if (an.hp <= 0) {
      room.anomalies.delete(an.id);
      const idx = room.mapDef.index || 1;
      const cashBonus = Math.round(140 * Math.pow(1.65, idx - 1));
      const xpBonus = Math.round(85 * Math.pow(1.45, idx - 1));
      const rareOre = room.mapDef.minerals[room.mapDef.minerals.length - 1].type;
      for (let i = 0; i < 4; i++) {
        room.spawnMineral({
          type: i < 2 ? rareOre : pickWeighted(room.mapDef.minerals).type,
          size: i === 0 ? 'large' : 'medium',
          x: an.x + rand(-34, 34),
          y: an.y + rand(-34, 34),
          vx: rand(-110, 110),
          vy: rand(-110, 110)
        });
      }
      room.spawnDrop('quantum_cell', 1, an.x, an.y);

      for (const sid of an.hitBy) {
        const pl = this.pilots.get(sid);
        if (!pl || pl.roomId !== room.id) continue;
        pl.sp.player.stats.anomaliesCleared = (pl.sp.player.stats.anomaliesCleared || 0) + 1;
        pl.sp.player.money += cashBonus;
        pl.sp.bumpCombo();
        pl.sp.events = [];
        pl.sp.grantXp(xpBonus, an.x, an.y);
        pl.sp.checkMilestones();
        for (const ev of pl.sp.events) room.pushEvent({ ...ev, playerId: sid });
        pl.sp.events = [];
        this.persistPilot(pl);
      }
      room.pushEvent({ type: 'spAnomalyCleared', name: an.name, bonus: cashBonus, colorInt: an.colorInt, x: an.x, y: an.y });
      room.pushEvent({ type: 'explosion', x: an.x, y: an.y, colorInt: an.colorInt });
    }
  }

  damageRoomBoss(room, amount, kx, ky) {
    if (!room.isBossArena || !room.bossEngine || !room.bossEngine.boss.alive) return false;
    const killed = room.bossEngine.damageBoss(amount, kx, ky);
    if (killed && !room.victoryHandled) {
      room.victoryHandled = true;
      const b = room.bossEngine.boss;
      const def = room.bossDef;
      const rewardMult = room.bossEngine.getCoopRewardMult(room.players.size);
      const rewardMoney = Math.round(def.rewardMoney * rewardMult);
      const rewardXp = Math.round(def.rewardXp * rewardMult);

      // Reward EVERY pilot in the Co-op Boss Arena!
      for (const sid of room.players) {
        const pl = this.pilots.get(sid);
        if (!pl) continue;
        const p = pl.sp.player;
        if (!p.defeatedBosses.includes(def.id)) p.defeatedBosses.push(def.id);
        if (def.unlocksMapId && !p.unlockedMaps.includes(def.unlocksMapId)) {
          p.unlockedMaps.push(def.unlocksMapId);
        }
        p.money += rewardMoney;
        p.kills += 1;
        p.stats.wardensKilled = (p.stats.wardensKilled || 0) + 1;
        pl.sp.events = [];
        pl.sp.grantXp(rewardXp, b.x, b.y);
        pl.sp.checkMilestones();
        for (const ev of pl.sp.events) room.pushEvent({ ...ev, playerId: sid });
        pl.sp.events = [];
        this.persistPilot(pl);
      }

      for (const dropId of def.drops || []) {
        room.spawnDrop(dropId, dropId === 'quantum_cell' ? 2 : 5, b.x + rand(-36, 36), b.y + rand(-36, 36));
      }

      // Spawn Victory Advance Portal + Return Portal
      const portals = [];
      if (def.unlocksMapId) {
        const nextMap = this.getMapDef(def.unlocksMapId);
        portals.push({
          id: 'boss_advance',
          targetMapId: nextMap.id,
          x: room.W / 2,
          y: room.H / 2 - 140,
          label: `SECTOR ${nextMap.index}: ${nextMap.name.toUpperCase()}`,
          color: nextMap.accentColor,
          colorInt: nextMap.accentInt,
          isVictoryPortal: true
        });
      }
      const fromMap = this.getMapDef(room.fromMapId);
      portals.push({
        id: 'boss_return',
        targetMapId: fromMap.id,
        x: room.W / 2,
        y: room.H / 2 + 260,
        label: 'RETURN TO MY SECTOR',
        color: fromMap.accentColor,
        colorInt: fromMap.accentInt,
        isReturnPortal: true
      });
      room.portals = portals;

      room.pushEvent({ type: 'explosion', x: b.x, y: b.y, colorInt: def.colorInt });
      room.pushEvent({
        type: 'spBossDefeated',
        bossId: def.id,
        bossName: def.name,
        rewardMoney,
        rewardXp,
        unlocksMapId: def.unlocksMapId,
        x: b.x,
        y: b.y,
        colorInt: def.colorInt
      });
    }
    return killed;
  }

  firePilotBeam(pilot, room, { range, width, damage, knockback = 110, colorInt = 0x00f5d4, mega = false, weaponId = 'prism_laser' }) {
    const p = pilot.sp.player;
    const cos = Math.cos(p.angle);
    const sin = Math.sin(p.angle);
    const muzzleDist = pilot.sp.getShipDef(p.shipId).muzzleOffset || 22;
    const x1 = p.x + cos * muzzleDist;
    const y1 = p.y + sin * muzzleDist;
    const x2 = clamp(x1 + cos * range, 0, room.W);
    const y2 = clamp(y1 + sin * range, 0, room.H);
    const halfW = Math.max(6, width * 0.5);

    room.pushEvent({ type: 'laserBeam', playerId: pilot.id, weaponId, mega: Boolean(mega), x1: Math.round(x1), y1: Math.round(y1), x2: Math.round(x2), y2: Math.round(y2), width, colorInt });

    let hits = 0;
    if (room.isBossArena && room.bossEngine && room.bossEngine.boss.alive) {
      const b = room.bossEngine.boss;
      if (distPointToSegment(b.x, b.y, x1, y1, x2, y2) <= b.radius + halfW) {
        this.damageRoomBoss(room, damage, cos * knockback * 0.25, sin * knockback * 0.25);
        room.pushEvent({ type: 'hit', x: b.x, y: b.y, colorInt, splashRadius: 0 });
        hits += 1;
      }
    }
    for (const e of Array.from(room.enemies.values())) {
      if (distPointToSegment(e.x, e.y, x1, y1, x2, y2) > e.radius + halfW) continue;
      const eDef = SP.ENEMIES[e.type];
      let dmg = damage;
      let kb = knockback;
      if (eDef && eDef.blades) {
        const isFar = Math.hypot(p.x - e.x, p.y - e.y) > eDef.blades.shieldRange;
        if (isFar || this.nowMs < (e.shieldUntil || 0)) {
          if (isFar) { e.shieldUntil = this.nowMs + eDef.blades.shieldDurationMs; e.bladeMode = 'shield'; }
          dmg = Math.max(1, Math.round(damage * eDef.blades.shieldDamageMult));
          kb *= 0.2;
          room.pushEvent({ type: 'shieldDeflect', x: e.x, y: e.y });
        }
      }
      this.damageRoomEnemy(room, e, dmg, cos * kb * 0.4, sin * kb * 0.4, pilot);
      room.pushEvent({ type: 'hit', x: e.x, y: e.y, colorInt, splashRadius: 0 });
      hits += 1;
    }
    for (const an of Array.from(room.anomalies.values())) {
      if (distPointToSegment(an.x, an.y, x1, y1, x2, y2) <= an.radius + halfW) {
        this.damageRoomAnomaly(room, an, damage, pilot);
        room.pushEvent({ type: 'hit', x: an.x, y: an.y, colorInt, splashRadius: 0 });
        hits += 1;
      }
    }
    for (const ast of Array.from(room.asteroids.values())) {
      if (distPointToSegment(ast.x, ast.y, x1, y1, x2, y2) <= ast.radius + halfW) {
        this.damageRoomAsteroid(room, ast, damage, pilot);
        room.pushEvent({ type: 'hit', x: ast.x, y: ast.y, colorInt, splashRadius: 0 });
        hits += 1;
      }
    }
    return hits;
  }

  usePilotAbility(pilot, room, abilityId) {
    const sp = pilot.sp;
    const p = sp.player;
    const ab = CONFIG.ABILITIES && CONFIG.ABILITIES[abilityId];
    if (!p || !p.alive || !ab) return { ok: false, reason: 'Invalid ability' };
    if (!p.abilityCooldowns) p.abilityCooldowns = { dash: 0, mega_beam: 0, arc_lightning: 0, nova_pulse: 0 };
    const readyAt = p.abilityCooldowns[abilityId] || 0;
    if (this.nowMs < readyAt) return { ok: false, reason: `Recharging (${((readyAt - this.nowMs) / 1000).toFixed(1)}s)` };

    const dmgMult = sp.getPlayerDmgMult();
    if (abilityId === 'dash') {
      let dx = p.input.ax;
      let dy = p.input.ay;
      const mag = Math.hypot(dx, dy);
      if (mag > 0.15) { dx /= mag; dy /= mag; } else { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
      const sx = Math.round(p.x), sy = Math.round(p.y);
      p.vx = dx * ab.impulse;
      p.vy = dy * ab.impulse;
      p.invulnUntil = Math.max(p.invulnUntil || 0, this.nowMs + ab.invulnMs);
      p.abilityCooldowns.dash = this.nowMs + ab.cooldownMs;
      room.pushEvent({ type: 'dashBurst', playerId: pilot.id, x: sx, y: sy, dx: Number(dx.toFixed(3)), dy: Number(dy.toFixed(3)), colorInt: ab.colorInt });
      return { ok: true, abilityId, cooldownMs: ab.cooldownMs };
    }
    if (abilityId === 'mega_beam') {
      p.vx -= Math.cos(p.angle) * ab.recoil;
      p.vy -= Math.sin(p.angle) * ab.recoil;
      p.abilityCooldowns.mega_beam = this.nowMs + ab.cooldownMs;
      const hits = this.firePilotBeam(pilot, room, {
        range: ab.range, width: ab.width, damage: Math.round(ab.damage * dmgMult),
        knockback: 260, colorInt: ab.colorInt, mega: true, weaponId: 'mega_beam'
      });
      return { ok: true, abilityId, hits, cooldownMs: ab.cooldownMs };
    }
    if (abilityId === 'arc_lightning') {
      const candidates = [];
      if (room.isBossArena && room.bossEngine && room.bossEngine.boss.alive) {
        const b = room.bossEngine.boss;
        candidates.push({ kind: 'boss', ref: b, x: b.x, y: b.y });
      }
      for (const e of room.enemies.values()) candidates.push({ kind: 'enemy', ref: e, x: e.x, y: e.y });
      for (const an of room.anomalies.values()) candidates.push({ kind: 'anomaly', ref: an, x: an.x, y: an.y });
      for (const a of room.asteroids.values()) candidates.push({ kind: 'asteroid', ref: a, x: a.x, y: a.y });
      const hitSet = new Set();
      const segments = [];
      let curX = p.x, curY = p.y, curRange = ab.range, curDmg = ab.damage * dmgMult;
      for (let hop = 0; hop < ab.maxTargets; hop++) {
        let best = null, bestDist = curRange;
        for (const c of candidates) {
          if (hitSet.has(c)) continue;
          const d = Math.hypot(c.x - curX, c.y - curY);
          const sc = c.kind === 'asteroid' ? d : d * 0.72;
          if (d <= curRange && sc < bestDist) { bestDist = sc; best = c; }
        }
        if (!best) break;
        hitSet.add(best);
        segments.push({ x1: Math.round(curX), y1: Math.round(curY), x2: Math.round(best.x), y2: Math.round(best.y) });
        if (best.kind === 'boss') this.damageRoomBoss(room, Math.round(curDmg), 0, 0);
        else if (best.kind === 'enemy') this.damageRoomEnemy(room, best.ref, Math.round(curDmg), (best.x - curX) * 0.25, (best.y - curY) * 0.25, pilot);
        else if (best.kind === 'anomaly') this.damageRoomAnomaly(room, best.ref, Math.round(curDmg), pilot);
        else this.damageRoomAsteroid(room, best.ref, Math.round(curDmg), pilot);
        room.pushEvent({ type: 'hit', x: Math.round(best.x), y: Math.round(best.y), colorInt: ab.colorInt, splashRadius: 0 });
        curX = best.x; curY = best.y; curRange = ab.hopRange; curDmg *= ab.decay;
      }
      if (!segments.length) return { ok: false, reason: 'No target in range' };
      p.abilityCooldowns.arc_lightning = this.nowMs + ab.cooldownMs;
      room.pushEvent({ type: 'chainLightning', playerId: pilot.id, x: Math.round(p.x), y: Math.round(p.y), segments, colorInt: ab.colorInt });
      return { ok: true, abilityId, hits: segments.length, cooldownMs: ab.cooldownMs };
    }
    if (abilityId === 'nova_pulse') {
      p.abilityCooldowns.nova_pulse = this.nowMs + ab.cooldownMs;
      const dmg = Math.round(ab.damage * dmgMult);
      let hits = 0;
      if (room.isBossArena && room.bossEngine && room.bossEngine.boss.alive) {
        const b = room.bossEngine.boss;
        if (Math.hypot(b.x - p.x, b.y - p.y) <= ab.radius + b.radius) { this.damageRoomBoss(room, dmg, 0, 0); hits++; }
      }
      for (const e of Array.from(room.enemies.values())) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= ab.radius + e.radius) {
          this.damageRoomEnemy(room, e, dmg, ((e.x - p.x) / Math.max(1, d)) * ab.knockback, ((e.y - p.y) / Math.max(1, d)) * ab.knockback, pilot);
          hits++;
        }
      }
      for (const an of Array.from(room.anomalies.values())) {
        if (Math.hypot(an.x - p.x, an.y - p.y) <= ab.radius + an.radius) { this.damageRoomAnomaly(room, an, dmg, pilot); hits++; }
      }
      for (const a of Array.from(room.asteroids.values())) {
        const d = Math.hypot(a.x - p.x, a.y - p.y);
        if (d <= ab.radius + a.radius) {
          a.vx += ((a.x - p.x) / Math.max(1, d)) * 170;
          a.vy += ((a.y - p.y) / Math.max(1, d)) * 170;
          this.damageRoomAsteroid(room, a, dmg, pilot);
          hits++;
        }
      }
      let erased = 0;
      for (const [pid, pr] of Array.from(room.projectiles.entries())) {
        if (pr.owner !== 'enemy') continue;
        if (Math.hypot(pr.x - p.x, pr.y - p.y) <= ab.radius) { room.projectiles.delete(pid); erased++; }
      }
      room.pushEvent({ type: 'novaPulse', playerId: pilot.id, x: Math.round(p.x), y: Math.round(p.y), radius: ab.radius, colorInt: ab.colorInt });
      return { ok: true, abilityId, hits, erased, cooldownMs: ab.cooldownMs };
    }
    return { ok: false, reason: 'Unknown ability' };
  }

  firePilotWeapon(pilot, room) {
    const sp = pilot.sp;
    const p = sp.player;
    const lv = p.weaponLevels[p.weapon] || 1;
    const stats = CONFIG.getWeaponStats(p.weapon, lv);
    if (this.nowMs - p.lastFireAt < stats.fireRateMs) return;
    p.lastFireAt = this.nowMs;

    const dmgMult = sp.getPlayerDmgMult();
    if (stats.isBeam) {
      this.firePilotBeam(pilot, room, {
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

    const muzzleDist = sp.getShipDef(p.shipId).muzzleOffset || 22;
    const pellets = stats.pellets || 1;
    const perpX = -Math.sin(p.angle);
    const perpY = Math.cos(p.angle);
    for (let i = 0; i < pellets; i++) {
      const spreadOff = pellets > 1 ? ((i / (pellets - 1)) - 0.5) * stats.spread * 2 : (Math.random() - 0.5) * stats.spread;
      const shotAng = p.angle + spreadOff;
      const sideOff = stats.parallelOffset ? ((i === 0 ? -1 : 1) * stats.parallelOffset) : 0;
      const id = room.nextId++;
      room.projectiles.set(id, {
        id,
        owner: 'player',
        ownerId: pilot.id,
        weaponId: stats.id,
        x: p.x + Math.cos(p.angle) * muzzleDist + perpX * sideOff,
        y: p.y + Math.sin(p.angle) * muzzleDist + perpY * sideOff,
        vx: Math.cos(shotAng) * stats.projectileSpeed,
        vy: Math.sin(shotAng) * stats.projectileSpeed,
        angle: shotAng,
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
    room.pushEvent({ type: 'shoot', weaponId: stats.id, x: Math.round(p.x + Math.cos(p.angle) * muzzleDist), y: Math.round(p.y + Math.sin(p.angle) * muzzleDist), colorInt: stats.colorInt });
  }

  update(dt) {
    this.nowMs += dt * 1000;
    const allRooms = [...this.sectorRooms.values(), ...this.bossRooms.values()];
    for (const room of allRooms) {
      room.events = [];
      if (room.players.size === 0) continue;
      this.updateRoom(room, dt);
    }
  }

  updateRoom(room, dt) {
    const roomPilots = [];
    for (const sid of room.players) {
      const pl = this.pilots.get(sid);
      if (pl) roomPilots.push(pl);
    }

    const S = CONFIG.SPRINT || { SPEED_MULT: 1.42, ACCEL_MULT: 1.45, MAX_STAMINA: 100, DRAIN_PER_SEC: 34, REGEN_PER_SEC: 22, REGEN_DELAY_MS: 800 };
    const dashCd = (CONFIG.ABILITIES && CONFIG.ABILITIES.dash && CONFIG.ABILITIES.dash.cooldownMs) || 5500;
    const dashImpulse = (CONFIG.ABILITIES && CONFIG.ABILITIES.dash && CONFIG.ABILITIES.dash.impulse) || 920;

    // 1. Update all pilots in room
    for (const pilot of roomPilots) {
      const sp = pilot.sp;
      const p = sp.player;
      sp.nowMs = this.nowMs;
      if (sp.cargoFullWarnTimer > 0) sp.cargoFullWarnTimer -= dt;
      if (sp.comboTimer > 0) {
        sp.comboTimer -= dt;
        if (sp.comboTimer <= 0) { sp.comboTimer = 0; sp.comboCount = 0; }
      }
      pilot.saveTimer += dt;
      if (pilot.saveTimer >= 12) {
        pilot.saveTimer = 0;
        this.persistPilot(pilot);
      }

      if (!p.alive) continue;
      let ax = p.input.ax, ay = p.input.ay;
      const mag = Math.hypot(ax, ay);
      if (mag > 1) { ax /= mag; ay /= mag; }

      const sprintEligible = sp.isSprintEligible();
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

      const baseSpeedMult = sp.getEffectiveSpeedMult();
      const accel = CONFIG.SHIP.ACCEL * baseSpeedMult * (p.sprintActive ? S.ACCEL_MULT : 1);
      const maxSpeed = CONFIG.SHIP.MAX_SPEED * baseSpeedMult * (p.sprintActive ? S.SPEED_MULT : 1);
      p.vx += ax * accel * dt;
      p.vy += ay * accel * dt;
      p.vx *= Math.pow(CONFIG.SHIP.DRAG, dt * 60);
      p.vy *= Math.pow(CONFIG.SHIP.DRAG, dt * 60);

      const spd = Math.hypot(p.vx, p.vy);
      const dashing = p.abilityCooldowns && this.nowMs < (p.abilityCooldowns.dash || 0) && (this.nowMs - ((p.abilityCooldowns.dash || 0) - dashCd)) < 450;
      const speedCap = dashing ? dashImpulse : maxSpeed;
      if (spd > speedCap) { p.vx = (p.vx / spd) * speedCap; p.vy = (p.vy / spd) * speedCap; }

      p.x = clamp(p.x + p.vx * dt, 30, room.W - 30);
      p.y = clamp(p.y + p.vy * dt, 30, room.H - 30);
      p.angle = p.input.angle;

      const nearStation = room.isNearStation(p.x, p.y);
      if (nearStation) {
        sp.station = room.station;
        sp.bossArena = null;
        sp.activateMissionAtStation();
        if (p.hp < p.maxHp) {
          sp.healEmitAccum += SP.STATION.healPerSec * dt;
          if (sp.healEmitAccum >= 1) {
            const gain = Math.floor(sp.healEmitAccum);
            sp.healEmitAccum -= gain;
            p.hp = Math.min(p.maxHp, p.hp + gain);
          }
        }
      }
      if (p.shield < p.maxShield) {
        const regen = sp.getShieldRegenPerSec();
        const delayMs = p.shieldBroken
          ? (SP.SHIELD.BREAK_DELAY_MS || 8000)
          : (SP.SHIELD.REGEN_DELAY_MS || 5500);
        if (nearStation) {
          p.shieldBroken = false;
          p.shield = Math.min(p.maxShield, p.shield + regen * SP.SHIELD.STATION_REGEN_MULT * dt);
        } else if (this.nowMs - p.lastShieldHitAt >= delayMs) {
          p.shieldBroken = false;
          const arenaMult = room.isBossArena ? (SP.SHIELD.BOSS_REGEN_MULT || 0.5) : 1.0;
          p.shield = Math.min(p.maxShield, p.shield + regen * arenaMult * dt);
        }
      }

      if (p.input.firing) this.firePilotWeapon(pilot, room);
    }

    // 2. Minerals & Drops magnet/pickup
    for (const [mid, m] of Array.from(room.minerals.entries())) {
      m.x += m.vx * dt; m.y += m.vy * dt; m.angle += m.spin * dt;
      m.vx *= Math.pow(0.985, dt * 60); m.vy *= Math.pow(0.985, dt * 60);
      if (m.x < 50 || m.x > room.W - 50) m.vx *= -1;
      if (m.y < 50 || m.y > room.H - 50) m.vy *= -1;

      for (const pilot of roomPilots) {
        const p = pilot.sp.player;
        if (!p.alive) continue;
        const magCfg = CONFIG.TOOLS.magnet.levels[p.magnetLevel] || { radius: 0, pullSpeed: 0 };
        const cargoFree = pilot.sp.getCargoUsed() < pilot.sp.getCargoMax();
        const dx = p.x - m.x, dy = p.y - m.y;
        const d = Math.hypot(dx, dy);
        if (cargoFree && magCfg.radius > 0 && d > 1 && d < magCfg.radius + m.radius) {
          const pull = magCfg.pullSpeed * (1 - (d / (magCfg.radius + m.radius)) * 0.45);
          m.vx += (dx / d) * pull * dt * 5;
          m.vy += (dy / d) * pull * dt * 5;
        }
        if (d <= CONFIG.SHIP.PICKUP_RADIUS + m.radius) {
          pilot.sp.events = [];
          const added = pilot.sp.addInventoryItem(m.type, m.qty, m.x, m.y, 'mineral');
          for (const ev of pilot.sp.events) room.pushEvent({ ...ev, playerId: pilot.id });
          pilot.sp.events = [];
          if (added > 0) { room.minerals.delete(mid); break; }
        }
      }
    }

    for (const [did, dr] of Array.from(room.drops.entries())) {
      dr.life += dt;
      if (dr.life >= dr.maxLife) { room.drops.delete(did); continue; }
      dr.x = clamp(dr.x + dr.vx * dt, 40, room.W - 40);
      dr.y = clamp(dr.y + dr.vy * dt, 40, room.H - 40);
      dr.vx *= Math.pow(0.94, dt * 60); dr.vy *= Math.pow(0.94, dt * 60);

      for (const pilot of roomPilots) {
        const p = pilot.sp.player;
        if (!p.alive) continue;
        const magCfg = CONFIG.TOOLS.magnet.levels[p.magnetLevel] || { radius: 0, pullSpeed: 0 };
        const cargoFree = pilot.sp.getCargoUsed() < pilot.sp.getCargoMax();
        const dx = p.x - dr.x, dy = p.y - dr.y;
        const d = Math.hypot(dx, dy);
        if (cargoFree && magCfg.radius > 0 && d > 1 && d < magCfg.radius + dr.radius + 14) {
          dr.vx += (dx / d) * magCfg.pullSpeed * 1.1 * dt * 5;
          dr.vy += (dy / d) * magCfg.pullSpeed * 1.1 * dt * 5;
        }
        if (d <= CONFIG.SHIP.PICKUP_RADIUS + dr.radius) {
          pilot.sp.events = [];
          const added = pilot.sp.addInventoryItem(dr.itemId, dr.qty, dr.x, dr.y, 'drop');
          for (const ev of pilot.sp.events) room.pushEvent({ ...ev, playerId: pilot.id });
          pilot.sp.events = [];
          if (added > 0) { room.drops.delete(did); break; }
        }
      }
    }

    // 3. Asteroids
    for (const a of room.asteroids.values()) {
      a.x += a.vx * dt; a.y += a.vy * dt; a.angle += a.spin * dt;
      if (a.x < -a.radius) a.x = room.W + a.radius; else if (a.x > room.W + a.radius) a.x = -a.radius;
      if (a.y < -a.radius) a.y = room.H + a.radius; else if (a.y > room.H + a.radius) a.y = -a.radius;
      if (room.station) {
        const sd = Math.hypot(a.x - room.station.x, a.y - room.station.y);
        if (sd < room.station.safeZoneRadius + a.radius && sd > 0.1) {
          const nx = (a.x - room.station.x) / sd, ny = (a.y - room.station.y) / sd;
          a.x = room.station.x + nx * (room.station.safeZoneRadius + a.radius + 2);
          a.y = room.station.y + ny * (room.station.safeZoneRadius + a.radius + 2);
          const dot = a.vx * nx + a.vy * ny;
          if (dot < 0) { a.vx -= 2 * dot * nx; a.vy -= 2 * dot * ny; }
        }
      }
      for (const pilot of roomPilots) {
        const p = pilot.sp.player;
        if (!p.alive || this.nowMs < p.invulnUntil) continue;
        const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy);
        if (d < CONFIG.SHIP.RADIUS + a.radius) {
          const sizeDef = CONFIG.ASTEROID_SIZES[a.size];
          const nx = d > 0.1 ? dx / d : 1, ny = d > 0.1 ? dy / d : 0;
          p.x = a.x + nx * (CONFIG.SHIP.RADIUS + a.radius + 4);
          p.y = a.y + ny * (CONFIG.SHIP.RADIUS + a.radius + 4);
          p.vx += nx * 240; p.vy += ny * 240;
          room.pushEvent({ type: 'asteroidDrain', playerId: pilot.id, drained: 0, damage: sizeDef.impactDamage, x: p.x, y: p.y });
          this.damagePilot(pilot, room, sizeDef.impactDamage, `Crushed by ${sizeDef.label} Asteroid`);
          p.invulnUntil = this.nowMs + 750;
        }
      }
    }

    // 4. Shared Sector Enemies AI
    for (const e of room.enemies.values()) {
      const def = SP.ENEMIES[e.type];
      let targetPilot = null;
      let distToTarget = Infinity;
      for (const pl of roomPilots) {
        const pp = pl.sp.player;
        if (!pp.alive || room.isInSafeZone(pp.x, pp.y)) continue;
        const d = Math.hypot(pp.x - e.x, pp.y - e.y);
        if (d < distToTarget) { distToTarget = d; targetPilot = pl; }
      }
      const isHostile = e.behavior === 'hostile' || e.provoked;
      let targetX = e.homeX + Math.cos(e.patrolAngle) * e.patrolRadius;
      let targetY = e.homeY + Math.sin(e.patrolAngle) * e.patrolRadius;
      let moveSpeed = def.baseSpeed;
      let shouldFire = false;

      if (isHostile && targetPilot && distToTarget <= def.aggroRadius + (e.provoked ? 220 : 0)) {
        const tp = targetPilot.sp.player;
        moveSpeed = def.chaseSpeed;
        const angToP = Math.atan2(tp.y - e.y, tp.x - e.x);
        e.angle = angToP;
        if (def.melee && def.blades) {
          const desired = Math.max(48, def.blades.attackRadius - 14);
          if (distToTarget > desired) { targetX = tp.x; targetY = tp.y; }
          else { targetX = tp.x + Math.cos(angToP + Math.PI * 0.5) * desired; targetY = tp.y + Math.sin(angToP + Math.PI * 0.5) * desired; }
        } else {
          if (distToTarget > def.attackRange * 0.72) { targetX = tp.x; targetY = tp.y; }
          else { targetX = tp.x + Math.cos(angToP + Math.PI * 0.55) * def.attackRange * 0.65; targetY = tp.y + Math.sin(angToP + Math.PI * 0.55) * def.attackRange * 0.65; }
          if (def.fireRateMs > 0 && distToTarget <= def.attackRange) shouldFire = true;
        }
      } else {
        e.patrolAngle += dt * 0.35;
        if (e.provoked && !targetPilot) e.provoked = false;
        e.angle = Math.atan2(targetY - e.y, targetX - e.x);
      }

      const dx = targetX - e.x, dy = targetY - e.y, dist = Math.hypot(dx, dy);
      if (dist > 6) { e.vx += (dx / dist) * moveSpeed * dt * 3.5; e.vy += (dy / dist) * moveSpeed * dt * 3.5; }
      e.vx *= Math.pow(0.9, dt * 60); e.vy *= Math.pow(0.9, dt * 60);
      const es = Math.hypot(e.vx, e.vy);
      if (es > moveSpeed) { e.vx = (e.vx / es) * moveSpeed; e.vy = (e.vy / es) * moveSpeed; }
      e.x = clamp(e.x + e.vx * dt, 60, room.W - 60);
      e.y = clamp(e.y + e.vy * dt, 60, room.H - 60);
      if (room.station) {
        const sd = Math.hypot(e.x - room.station.x, e.y - room.station.y);
        if (sd < room.station.safeZoneRadius + e.radius && sd > 0.1) {
          const nx = (e.x - room.station.x) / sd, ny = (e.y - room.station.y) / sd;
          e.x = room.station.x + nx * (room.station.safeZoneRadius + e.radius + 2);
          e.y = room.station.y + ny * (room.station.safeZoneRadius + e.radius + 2);
        }
      }

      if (def.blades) {
        const b = def.blades;
        const sf = e.isWarden ? 1.3 : 1;
        const shieldActive = this.nowMs < (e.shieldUntil || 0);
        let tRad = b.idleRadius * sf, spin = b.spinIdle;
        if (shieldActive) { e.bladeMode = 'shield'; tRad = b.shieldRadius * sf; spin = b.spinShield; }
        else if (isHostile && targetPilot && distToTarget <= b.engageRange * sf) { e.bladeMode = 'attack'; tRad = b.attackRadius * sf; spin = b.spinAttack; }
        else { e.bladeMode = 'idle'; }
        e.bladeRadius += (tRad - e.bladeRadius) * Math.min(1, dt * 6.5);
        e.bladeAngle = (e.bladeAngle || 0) + spin * dt;

        if (!shieldActive && this.nowMs - (e.lastBladeHitAt || -99999) >= b.hitCooldownMs) {
          const count = b.count || 3;
          const hitDist = CONFIG.SHIP.RADIUS + (b.hitRadius || 15) * sf;
          for (const pl of roomPilots) {
            const pp = pl.sp.player;
            if (!pp.alive || room.isInSafeZone(pp.x, pp.y)) continue;
            let hit = false;
            for (let i = 0; i < count; i++) {
              const ang = e.bladeAngle + (i * Math.PI * 2) / count;
              const bx = e.x + Math.cos(ang) * e.bladeRadius;
              const by = e.y + Math.sin(ang) * e.bladeRadius;
              if (Math.hypot(pp.x - bx, pp.y - by) <= hitDist) {
                e.lastBladeHitAt = this.nowMs;
                const d = Math.max(1, Math.hypot(pp.x - e.x, pp.y - e.y));
                pp.vx += ((pp.x - e.x) / d) * 210;
                pp.vy += ((pp.y - e.y) / d) * 210;
                room.pushEvent({ type: 'hit', x: bx, y: by, colorInt: def.projColorInt || 0x5ef2ff, splashRadius: 0 });
                this.damagePilot(pl, room, e.damage, `Sliced by ${e.name} Blades`);
                hit = true;
                break;
              }
            }
            if (hit) break;
          }
        }
      }

      if (shouldFire && targetPilot && def.fireRateMs > 0 && this.nowMs - e.lastFireAt >= def.fireRateMs) {
        e.lastFireAt = this.nowMs;
        const tp = targetPilot.sp.player;
        const pellets = def.pellets || 1;
        const spread = def.spread || 0;
        for (let i = 0; i < pellets; i++) {
          const angOff = pellets > 1 ? ((i / (pellets - 1)) - 0.5) * spread * 2 : 0;
          const shotAng = Math.atan2(tp.y - e.y, tp.x - e.x) + angOff;
          const id = room.nextId++;
          room.projectiles.set(id, {
            id, owner: 'enemy', weaponId: 'enemy',
            x: e.x + Math.cos(shotAng) * (e.radius + 4),
            y: e.y + Math.sin(shotAng) * (e.radius + 4),
            vx: Math.cos(shotAng) * def.projSpeed,
            vy: Math.sin(shotAng) * def.projSpeed,
            angle: shotAng, radius: e.isWarden ? 6 : 4, damage: e.damage,
            colorInt: def.projColorInt, sourceName: e.name, life: 0, maxLife: 1.5
          });
        }
        room.pushEvent({ type: 'enemyShoot', x: e.x, y: e.y, colorInt: def.projColorInt });
      }
    }

    // 5. Boss Arena Engine update
    if (room.isBossArena && room.bossEngine && room.bossEngine.boss.alive) {
      const playerObjs = roomPilots.map((pl) => pl.sp.player);
      const pilotById = new Map(roomPilots.map((pl) => [pl.id, pl]));
      room.bossEngine.update(dt, this.nowMs, playerObjs, {
        spawnProjectile: (opts) => {
          const id = room.nextId++;
          room.projectiles.set(id, {
            id, owner: 'enemy', weaponId: 'enemy',
            x: opts.x, y: opts.y,
            vx: Math.cos(opts.angle) * opts.speed, vy: Math.sin(opts.angle) * opts.speed,
            angle: opts.angle, radius: opts.radius || 6, damage: opts.damage,
            colorInt: opts.colorInt, sourceName: opts.sourceName, life: 0, maxLife: opts.maxLife || 2.6
          });
          room.pushEvent({ type: 'enemyShoot', x: opts.x, y: opts.y, colorInt: opts.colorInt });
        },
        fireBeam: (opts) => {
          room.pushEvent({
            type: 'laserBeam', mega: true,
            x1: Math.round(opts.x1), y1: Math.round(opts.y1),
            x2: Math.round(opts.x2), y2: Math.round(opts.y2),
            width: opts.width || 24, colorInt: opts.colorInt || 0xff4757
          });
          for (const pl of roomPilots) {
            const pp = pl.sp.player;
            if (pp.alive && distPointToSegment(pp.x, pp.y, opts.x1, opts.y1, opts.x2, opts.y2) <= CONFIG.SHIP.RADIUS + (opts.width || 24) * 0.5) {
              this.damagePilot(pl, room, opts.damage, `Vaporized by ${opts.sourceName}`);
            }
          }
        },
        detonateCircle: (opts) => {
          room.pushEvent({ type: 'novaPulse', x: Math.round(opts.x), y: Math.round(opts.y), radius: opts.radius, colorInt: opts.colorInt || 0xff4757 });
          for (const pl of roomPilots) {
            const pp = pl.sp.player;
            if (pp.alive && Math.hypot(pp.x - opts.x, pp.y - opts.y) <= opts.radius + CONFIG.SHIP.RADIUS) {
              this.damagePilot(pl, room, opts.damage, `Blasted by ${opts.sourceName}`);
            }
          }
        },
        damagePlayer: (pObj, amount, kx, ky, cause) => {
          pObj.vx += kx;
          pObj.vy += ky;
          const pl = pilotById.get(pObj.id);
          if (pl) this.damagePilot(pl, room, amount, cause);
        },
        pullPlayer: (pObj, fx, fy) => {
          pObj.vx += fx;
          pObj.vy += fy;
        },
        onPhase2: (info) => {
          room.pushEvent({
            type: 'spBossPhase2',
            x: info.x,
            y: info.y,
            name: info.name,
            colorInt: info.colorInt
          });
        },
        pushEvent: (ev) => room.pushEvent(ev)
      });
    }

    // 6. Anomalies (normal sectors only)
    for (const [aid, an] of Array.from(room.anomalies.entries())) {
      an.life += dt; an.x += an.vx * dt; an.y += an.vy * dt;
      if (an.x < 120 || an.x > room.W - 120) an.vx *= -1;
      if (an.y < 120 || an.y > room.H - 120) an.vy *= -1;
      if (an.life >= an.maxLife) room.anomalies.delete(aid);
    }
    if (!room.isBossArena && room.anomalies.size === 0 && SP.ANOMALIES) {
      room.anomalyTimer -= dt;
      if (room.anomalyTimer <= 0) {
        const [minI, maxI] = SP.ANOMALIES.spawnIntervalRange || [48, 68];
        room.anomalyTimer = rand(minI, maxI);
        room.spawnAnomaly();
      }
    }

    // 7. Projectiles
    for (const [pid, pr] of Array.from(room.projectiles.entries())) {
      pr.life += dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.life >= pr.maxLife || pr.x < 0 || pr.x > room.W || pr.y < 0 || pr.y > room.H) {
        room.projectiles.delete(pid);
        continue;
      }
      if (pr.owner === 'enemy' && room.isInSafeZone(pr.x, pr.y)) {
        room.projectiles.delete(pid);
        continue;
      }

      let consumed = false;
      if (pr.owner === 'player') {
        const attacker = this.pilots.get(pr.ownerId) || null;
        if (room.isBossArena && room.bossEngine && room.bossEngine.boss.alive) {
          const b = room.bossEngine.boss;
          if (Math.hypot(pr.x - b.x, pr.y - b.y) <= b.radius + pr.radius) {
            this.damageRoomBoss(room, pr.damage, Math.cos(pr.angle) * (pr.knockback || 0) * 0.2, Math.sin(pr.angle) * (pr.knockback || 0) * 0.2);
            room.pushEvent({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
            consumed = true;
          }
        }
        if (!consumed) {
          for (const e of Array.from(room.enemies.values())) {
            if (Math.hypot(pr.x - e.x, pr.y - e.y) <= e.radius + pr.radius) {
              const eDef = SP.ENEMIES[e.type];
              let dmg = pr.damage, kb = pr.knockback || 0;
              if (eDef && eDef.blades && attacker) {
                const isFar = Math.hypot(attacker.sp.player.x - e.x, attacker.sp.player.y - e.y) > eDef.blades.shieldRange;
                if (isFar || this.nowMs < (e.shieldUntil || 0)) {
                  if (isFar) { e.shieldUntil = this.nowMs + eDef.blades.shieldDurationMs; e.bladeMode = 'shield'; }
                  dmg = Math.max(1, Math.round(pr.damage * eDef.blades.shieldDamageMult));
                  kb *= 0.2;
                  room.pushEvent({ type: 'shieldDeflect', x: pr.x, y: pr.y });
                }
              }
              this.damageRoomEnemy(room, e, dmg, Math.cos(pr.angle) * kb * 0.4, Math.sin(pr.angle) * kb * 0.4, attacker);
              room.pushEvent({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
              if (pr.splashRadius > 0) {
                for (const oe of Array.from(room.enemies.values())) {
                  if (oe.id !== e.id && Math.hypot(pr.x - oe.x, pr.y - oe.y) <= pr.splashRadius + oe.radius) {
                    this.damageRoomEnemy(room, oe, pr.splashDamage || Math.round(pr.damage * 0.4), 0, 0, attacker);
                  }
                }
              }
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) {
          for (const an of Array.from(room.anomalies.values())) {
            if (Math.hypot(pr.x - an.x, pr.y - an.y) <= an.radius + pr.radius) {
              this.damageRoomAnomaly(room, an, pr.damage, attacker);
              room.pushEvent({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) {
          for (const ast of Array.from(room.asteroids.values())) {
            if (Math.hypot(pr.x - ast.x, pr.y - ast.y) <= ast.radius + pr.radius) {
              this.damageRoomAsteroid(room, ast, pr.damage, attacker);
              room.pushEvent({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: pr.splashRadius || 0 });
              consumed = true;
              break;
            }
          }
        }
      } else if (pr.owner === 'enemy') {
        for (const pl of roomPilots) {
          const pp = pl.sp.player;
          if (!pp.alive) continue;
          if (Math.hypot(pr.x - pp.x, pr.y - pp.y) <= CONFIG.SHIP.RADIUS + pr.radius) {
            room.pushEvent({ type: 'hit', x: pr.x, y: pr.y, colorInt: pr.colorInt, splashRadius: 0 });
            this.damagePilot(pl, room, pr.damage, `Destroyed by ${pr.sourceName || 'Alien Construct'}`);
            consumed = true;
            break;
          }
        }
      }
      if (consumed) room.projectiles.delete(pid);
    }

    // 8. Respawn sector entities
    if (!room.isBossArena) {
      while (room.minerals.size < SP.MAX_MINERALS) room.spawnMineral();
      while (room.asteroids.size < room.mapDef.asteroidCount) room.spawnAsteroid();
      room.enemyRespawnTimer += dt;
      if (room.enemyRespawnTimer >= 4.5) {
        room.enemyRespawnTimer = 0;
        if (room.enemies.size < room.mapDef.enemyCount + 1) {
          const hasWarden = Array.from(room.enemies.values()).some((e) => e.isWarden);
          room.spawnEnemy({ isWarden: !hasWarden });
        }
      }
    }
  }

  getSnapshotFor(socketId) {
    const pilot = this.pilots.get(socketId);
    if (!pilot) return null;
    const room = this.getRoom(pilot.roomId);
    if (!room) return null;

    const sp = pilot.sp;
    sp.nowMs = this.nowMs;
    sp.station = room.station || { x: -99999, y: -99999, radius: 0, dockRadius: 0, safeZoneRadius: 0 };
    sp.bossArena = room.isBossArena ? { bossId: room.bossId, def: room.bossDef, fromMapId: room.fromMapId, portals: room.portals, engine: room.bossEngine } : null;
    sp.W = room.W;
    sp.H = room.H;

    const baseSnap = sp.getSnapshot();
    const players = [];
    for (const sid of room.players) {
      const pl = this.pilots.get(sid);
      if (!pl || !pl.sp.player.alive) continue;
      const pp = pl.sp.player;
      const ship = pl.sp.getShipDef(pp.shipId);
      const magCfg = CONFIG.TOOLS.magnet.levels[pp.magnetLevel] || { radius: 0 };
      players.push({
        id: sid,
        name: pp.name,
        colorId: pp.colorId,
        shipId: pp.shipId,
        shipScale: ship.scale,
        shipShieldRadius: ship.shieldRadius || null,
        shipExhaustOffset: ship.exhaustOffset || 19,
        shipExhaustLanes: ship.exhaustLanes || null,
        isBot: false,
        alive: true,
        x: Math.round(pp.x),
        y: Math.round(pp.y),
        vx: Math.round(pp.vx),
        vy: Math.round(pp.vy),
        angle: Number(pp.angle.toFixed(3)),
        hp: Math.round(pp.hp),
        maxHp: pp.maxHp,
        shield: Math.round(pp.shield),
        maxShield: pp.maxShield,
        weapon: pp.weapon,
        magnetLevel: pp.magnetLevel,
        magnetRadius: magCfg.radius,
        invuln: this.nowMs < pp.invulnUntil,
        shieldActive: false,
        sprintActive: Boolean(pp.sprintActive)
      });
    }

    const p = sp.player;
    const viewRange = 1600;
    const inView = (obj) => Math.abs(obj.x - p.x) <= viewRange && Math.abs(obj.y - p.y) <= viewRange;

    baseSnap.mode = 'coop_story';
    baseSnap.worldWidth = room.W;
    baseSnap.worldHeight = room.H;
    baseSnap.players = players;
    baseSnap.minerals = Array.from(room.minerals.values()).filter(inView);
    baseSnap.asteroids = Array.from(room.asteroids.values()).filter(inView);
    baseSnap.projectiles = Array.from(room.projectiles.values()).filter(inView);
    baseSnap.enemies = Array.from(room.enemies.values()).filter(inView);
    baseSnap.anomalies = Array.from(room.anomalies.values()).filter(inView);
    baseSnap.drops = Array.from(room.drops.values()).filter(inView);
    baseSnap.station = room.station;
    baseSnap.boss = room.bossEngine ? room.bossEngine.getSnapshot() : null;
    baseSnap.events = room.events;
    baseSnap.singleplayer.isOnlineCoop = true;
    baseSnap.singleplayer.roomPlayerCount = room.players.size;
    baseSnap.singleplayer.onlineStoryCount = this.pilots.size;
    baseSnap.singleplayer.arenaId = room.isBossArena ? room.id : null;
    return baseSnap;
  }
}

module.exports = CoopStoryManager;
