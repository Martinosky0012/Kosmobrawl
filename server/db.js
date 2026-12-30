const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const USERNAME_RE = /^[A-Za-z0-9_-]{3,16}$/;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch (_) {
    return false;
  }
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

function validateCredentials(username, password) {
  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '');
  if (!USERNAME_RE.test(cleanUser)) {
    return { ok: false, error: 'Username must be 3-16 chars (letters, numbers, _ or -)' };
  }
  if (cleanPass.length < 4 || cleanPass.length > 72) {
    return { ok: false, error: 'Password must be 4-72 characters' };
  }
  return { ok: true, username: cleanUser, password: cleanPass };
}

function clampInt(val, min, max, fallback = min) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeSavePayload(raw, CONFIG) {
  if (!raw || typeof raw !== 'object') return null;
  const SP = CONFIG.SINGLEPLAYER;
  const allWeapons = { ...CONFIG.WEAPONS, ...(SP.EXTRA_WEAPONS || {}) };
  const validShips = new Set(Object.keys(SP.SHIPS || { scout: {} }));
  const validMaps = new Set((SP.MAPS || []).map((m) => m.id));
  const validColors = new Set((CONFIG.SHIP.COLORS || []).map((c) => c.id));
  const validItems = new Set(Object.keys(SP.ITEMS || {}));
  const validMilestones = new Set(Object.keys(SP.MILESTONES || {}));
  const validBosses = new Set(Object.keys(SP.BOSSES || {}));

  const ownedWeapons = Array.isArray(raw.ownedWeapons)
    ? Array.from(new Set(['pulse', ...raw.ownedWeapons.filter((id) => Boolean(allWeapons[id]))]))
    : ['pulse'];
  const weaponLevels = {};
  for (const id of Object.keys(allWeapons)) {
    weaponLevels[id] = clampInt(raw.weaponLevels && raw.weaponLevels[id], 1, CONFIG.WEAPON_UPGRADE.MAX_LEVEL, 1);
  }

  const ownedShips = Array.isArray(raw.ownedShips)
    ? Array.from(new Set(['scout', ...raw.ownedShips.filter((id) => validShips.has(id))]))
    : ['scout'];
  const shipId = ownedShips.includes(raw.shipId) ? raw.shipId : 'scout';

  const unlockedMaps = Array.isArray(raw.unlockedMaps)
    ? Array.from(new Set(['sector_1', ...raw.unlockedMaps.filter((id) => validMaps.has(id))]))
    : ['sector_1'];
  const currentMapId = unlockedMaps.includes(raw.currentMapId) ? raw.currentMapId : 'sector_1';

  const inventory = {};
  if (raw.inventory && typeof raw.inventory === 'object') {
    for (const [k, v] of Object.entries(raw.inventory)) {
      if (!validItems.has(k)) continue;
      const qty = clampInt(v, 0, 9999, 0);
      if (qty > 0) inventory[k] = qty;
    }
  }

  const statsIn = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const stats = {
    itemsSold: clampInt(statsIn.itemsSold, 0, 100000000, 0),
    asteroidsBroken: clampInt(statsIn.asteroidsBroken, 0, 100000000, 0),
    wardensKilled: clampInt(statsIn.wardensKilled, 0, 100000000, 0),
    anomaliesCleared: clampInt(statsIn.anomaliesCleared, 0, 100000000, 0),
    fullHauls: clampInt(statsIn.fullHauls, 0, 100000000, 0),
    contractsCompleted: clampInt(statsIn.contractsCompleted, 0, 100000000, 0)
  };

  const unlockedMilestones = Array.isArray(raw.unlockedMilestones)
    ? Array.from(new Set(raw.unlockedMilestones.filter((id) => validMilestones.has(id))))
    : [];

  const missionsByMap = {};
  const rawMissions = raw.missionsByMap && typeof raw.missionsByMap === 'object' ? raw.missionsByMap : {};
  const validEnemies = new Set(Object.keys(SP.ENEMIES || {}));
  for (const mapId of Object.keys(rawMissions)) {
    if (!validMaps.has(mapId)) continue;
    const arr = rawMissions[mapId];
    if (!Array.isArray(arr)) continue;
    const cleaned = [];
    for (let slot = 0; slot < Math.min(1, arr.length); slot++) {
      const m = arr[slot];
      if (!m || typeof m !== 'object' || !Array.isArray(m.itemsReq)) continue;
      const itemsReq = [];
      for (const req of m.itemsReq.slice(0, 4)) {
        if (!req || typeof req !== 'object' || !validItems.has(req.itemId)) continue;
        itemsReq.push({
          itemId: String(req.itemId),
          name: String(req.name || SP.ITEMS[req.itemId].name).slice(0, 40),
          qty: clampInt(req.qty, 1, 999, 1)
        });
      }
      if (itemsReq.length === 0) continue;
      let killsReq = null;
      if (m.killsReq && typeof m.killsReq === 'object' && validEnemies.has(m.killsReq.enemyType)) {
        const goal = clampInt(m.killsReq.goal, 1, 999, 1);
        killsReq = {
          enemyType: String(m.killsReq.enemyType),
          enemyName: String(m.killsReq.enemyName || SP.ENEMIES[m.killsReq.enemyType].name).slice(0, 48),
          isWarden: Boolean(m.killsReq.isWarden),
          progress: clampInt(m.killsReq.progress, 0, goal, 0),
          goal
        };
      }
      cleaned.push({
        id: String(m.id || `m_${mapId}_${slot}`).slice(0, 64),
        mapId,
        slot: 0,
        orderNum: clampInt(m.orderNum, 1, 1000000, 1),
        kindIndex: clampInt(m.kindIndex, 0, 2, 0),
        accepted: m.accepted !== false,
        npcId: String(m.npcId || '').slice(0, 32),
        npcName: String(m.npcName || '').slice(0, 48),
        title: String(m.title || 'STATION MISSION').slice(0, 64),
        desc: String(m.desc || '').slice(0, 160),
        killsReq,
        itemsReq,
        rewardMoney: clampInt(m.rewardMoney, 0, 5000000, 0),
        rewardXp: clampInt(m.rewardXp, 0, 5000000, 0),
        readyNotified: Boolean(m.readyNotified)
      });
    }
    if (cleaned.length > 0) missionsByMap[mapId] = cleaned;
  }

  const missionSeqByMap = {};
  if (raw.missionSeqByMap && typeof raw.missionSeqByMap === 'object') {
    for (const [mapId, seq] of Object.entries(raw.missionSeqByMap)) {
      if (validMaps.has(mapId)) {
        missionSeqByMap[mapId] = clampInt(seq, 0, 1000000, 0);
      }
    }
  }

  const maxBag = (SP.QUANTUM_BAG && SP.QUANTUM_BAG.capacity) || 500;
  const quantumBag = {};
  let bagTotal = 0;
  if (raw.quantumBag && typeof raw.quantumBag === 'object') {
    for (const [k, v] of Object.entries(raw.quantumBag)) {
      if (!validItems.has(k)) continue;
      const remain = maxBag - bagTotal;
      if (remain <= 0) break;
      const qty = clampInt(v, 0, remain, 0);
      if (qty > 0) {
        quantumBag[k] = qty;
        bagTotal += qty;
      }
    }
  }

  const defeatedBosses = Array.isArray(raw.defeatedBosses)
    ? Array.from(new Set(raw.defeatedBosses.filter((id) => validBosses.has(id))))
    : [];

  return {
    name: String(raw.name || 'PILOT').replace(/[^\w\s\-]/g, '').trim().slice(0, 16) || 'PILOT',
    colorId: validColors.has(raw.colorId) ? raw.colorId : 'ember',
    shipId,
    ownedShips,
    money: clampInt(raw.money, 0, 999999999, 0),
    kills: clampInt(raw.kills, 0, 100000000, 0),
    level: clampInt(raw.level, 1, SP.LEVELING.maxLevel || 30, 1),
    xp: clampInt(raw.xp, 0, 100000000, 0),
    hullLevel: clampInt(raw.hullLevel, 0, CONFIG.SHIP.HP_UPGRADE_MAX_LEVEL, 0),
    magnetLevel: clampInt(raw.magnetLevel, 0, CONFIG.TOOLS.magnet.levels.length - 1, 0),
    speedLevel: clampInt(raw.speedLevel, 0, SP.UPGRADES.speed.levels.length - 1, 0),
    cargoLevel: clampInt(raw.cargoLevel, 0, SP.UPGRADES.cargo.levels.length - 1, 0),
    extractorLevel: clampInt(raw.extractorLevel, 0, SP.UPGRADES.extractor.levels.length - 1, 0),
    shieldRegenLevel: clampInt(raw.shieldRegenLevel, 0, SP.UPGRADES.shieldRegen.levels.length - 1, 0),
    weapon: ownedWeapons.includes(raw.weapon) ? raw.weapon : 'pulse',
    ownedWeapons,
    weaponLevels,
    inventory,
    quantumBag,
    unlockedMaps,
    defeatedBosses,
    currentMapId,
    stats,
    unlockedMilestones,
    missionsByMap,
    missionSeqByMap,
    contractStreak: clampInt(raw.contractStreak, 0, 9999, 0),
    version: 5,
    updatedAt: Date.now()
  };
}

class KosmoDatabase {
  constructor(CONFIG) {
    this.CONFIG = CONFIG;
    this.mode = 'sqlite';
    this.db = null;
    this.fallbackPath = null;
    this.fallbackData = null;

    const defaultDbPath = path.join(__dirname, '..', 'data', 'kosmobrawl.sqlite');
    this.dbPath = process.env.KOSMOBRAWL_DB_PATH
      ? path.resolve(process.env.KOSMOBRAWL_DB_PATH)
      : defaultDbPath;

    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });

    try {
      const { DatabaseSync } = require('node:sqlite');
      this.db = new DatabaseSync(this.dbPath);
      this.db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          last_login_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sp_saves (
          user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          save_json TEXT NOT NULL,
          level INTEGER NOT NULL DEFAULT 1,
          money INTEGER NOT NULL DEFAULT 0,
          sector_id TEXT NOT NULL DEFAULT 'sector_1',
          kills INTEGER NOT NULL DEFAULT 0,
          contracts_done INTEGER NOT NULL DEFAULT 0,
          updated_at INTEGER NOT NULL
        );
      `);
      this.pruneExpiredSessions();
      console.log(`[KOSMOBRAWL DB] SQLite ready at ${this.dbPath}`);
    } catch (err) {
      console.warn(`[KOSMOBRAWL DB] node:sqlite unavailable (${err.message}); falling back to JSON store.`);
      this.mode = 'json';
      this.fallbackPath = this.dbPath.replace(/\.sqlite$/i, '') + '-fallback.json';
      this.loadFallback();
    }
  }

  loadFallback() {
    try {
      if (fs.existsSync(this.fallbackPath)) {
        this.fallbackData = JSON.parse(fs.readFileSync(this.fallbackPath, 'utf8'));
        return;
      }
    } catch (_) {
      // recreate below
    }
    this.fallbackData = { nextUserId: 1, users: [], sessions: [], saves: {} };
    this.writeFallback();
  }

  writeFallback() {
    const tmp = `${this.fallbackPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.fallbackData, null, 2), 'utf8');
    fs.renameSync(tmp, this.fallbackPath);
  }

  pruneExpiredSessions() {
    const now = Date.now();
    if (this.mode === 'sqlite') {
      this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
    } else {
      this.fallbackData.sessions = this.fallbackData.sessions.filter((s) => s.expires_at > now);
      this.writeFallback();
    }
  }

  createSession(userId) {
    const token = generateToken();
    const tokenHash = hashToken(token);
    const now = Date.now();
    const expiresAt = now + SESSION_TTL_MS;
    if (this.mode === 'sqlite') {
      this.db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
        .run(tokenHash, userId, expiresAt, now);
    } else {
      this.fallbackData.sessions.push({ token_hash: tokenHash, user_id: userId, expires_at: expiresAt, created_at: now });
      this.writeFallback();
    }
    return token;
  }

  signup(username, password, initialSave = null) {
    const check = validateCredentials(username, password);
    if (!check.ok) return check;

    const now = Date.now();
    const passHash = hashPassword(check.password);
    let userId = null;

    if (this.mode === 'sqlite') {
      const existing = this.db.prepare('SELECT id FROM users WHERE username = ?').get(check.username);
      if (existing) return { ok: false, status: 409, error: 'Username is already taken' };
      const res = this.db.prepare(
        'INSERT INTO users (username, password_hash, created_at, last_login_at) VALUES (?, ?, ?, ?)'
      ).run(check.username, passHash, now, now);
      userId = Number(res.lastInsertRowid);
    } else {
      const exists = this.fallbackData.users.some((u) => u.username.toLowerCase() === check.username.toLowerCase());
      if (exists) return { ok: false, status: 409, error: 'Username is already taken' };
      userId = this.fallbackData.nextUserId++;
      this.fallbackData.users.push({
        id: userId,
        username: check.username,
        password_hash: passHash,
        created_at: now,
        last_login_at: now
      });
      this.writeFallback();
    }

    let saved = null;
    if (initialSave) {
      saved = this.upsertSave(userId, initialSave).save;
    }
    const token = this.createSession(userId);
    return {
      ok: true,
      token,
      user: { id: userId, username: check.username, createdAt: now },
      save: saved
    };
  }

  login(username, password) {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');
    if (!cleanUser || !cleanPass) {
      return { ok: false, status: 400, error: 'Enter both username and password' };
    }

    let row = null;
    if (this.mode === 'sqlite') {
      row = this.db.prepare('SELECT id, username, password_hash, created_at FROM users WHERE username = ?').get(cleanUser);
    } else {
      row = this.fallbackData.users.find((u) => u.username.toLowerCase() === cleanUser.toLowerCase()) || null;
    }

    if (!row || !verifyPassword(cleanPass, row.password_hash)) {
      return { ok: false, status: 401, error: 'Invalid username or password' };
    }

    const now = Date.now();
    if (this.mode === 'sqlite') {
      this.db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, row.id);
    } else {
      row.last_login_at = now;
      this.writeFallback();
    }

    const token = this.createSession(row.id);
    const save = this.getSave(row.id);
    return {
      ok: true,
      token,
      user: { id: row.id, username: row.username, createdAt: row.created_at },
      save
    };
  }

  getUserByToken(token) {
    if (!token || typeof token !== 'string') return null;
    const tokenHash = hashToken(token);
    const now = Date.now();
    if (this.mode === 'sqlite') {
      const row = this.db.prepare(`
        SELECT u.id, u.username, u.created_at, s.expires_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ?
      `).get(tokenHash);
      if (!row || row.expires_at <= now) {
        if (row) this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
        return null;
      }
      // Rolling session renewal if older than 25 days left
      if (row.expires_at - now < SESSION_TTL_MS - 1000 * 60 * 60 * 24) {
        this.db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(now + SESSION_TTL_MS, tokenHash);
      }
      return { id: row.id, username: row.username, createdAt: row.created_at };
    }

    const sess = this.fallbackData.sessions.find((s) => s.token_hash === tokenHash);
    if (!sess || sess.expires_at <= now) return null;
    const u = this.fallbackData.users.find((x) => x.id === sess.user_id);
    if (!u) return null;
    return { id: u.id, username: u.username, createdAt: u.created_at };
  }

  revokeToken(token) {
    if (!token) return;
    const tokenHash = hashToken(token);
    if (this.mode === 'sqlite') {
      this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    } else {
      this.fallbackData.sessions = this.fallbackData.sessions.filter((s) => s.token_hash !== tokenHash);
      this.writeFallback();
    }
  }

  getSave(userId) {
    if (this.mode === 'sqlite') {
      const row = this.db.prepare('SELECT save_json FROM sp_saves WHERE user_id = ?').get(userId);
      if (!row) return null;
      try {
        return JSON.parse(row.save_json);
      } catch (_) {
        return null;
      }
    }
    const entry = this.fallbackData.saves[String(userId)];
    return entry ? entry.save : null;
  }

  upsertSave(userId, rawSave) {
    const clean = sanitizeSavePayload(rawSave, this.CONFIG);
    if (!clean) return { ok: false, error: 'Invalid save payload' };
    const now = Date.now();
    clean.updatedAt = now;
    const contractsDone = clean.stats ? clean.stats.contractsCompleted : 0;

    if (this.mode === 'sqlite') {
      this.db.prepare(`
        INSERT INTO sp_saves (user_id, save_json, level, money, sector_id, kills, contracts_done, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          save_json = excluded.save_json,
          level = excluded.level,
          money = excluded.money,
          sector_id = excluded.sector_id,
          kills = excluded.kills,
          contracts_done = excluded.contracts_done,
          updated_at = excluded.updated_at
      `).run(userId, JSON.stringify(clean), clean.level, clean.money, clean.currentMapId, clean.kills, contractsDone, now);
    } else {
      this.fallbackData.saves[String(userId)] = {
        user_id: userId,
        save: clean,
        level: clean.level,
        money: clean.money,
        sector_id: clean.currentMapId,
        kills: clean.kills,
        contracts_done: contractsDone,
        updated_at: now
      };
      this.writeFallback();
    }
    return { ok: true, save: clean, updatedAt: now };
  }

  deleteSave(userId) {
    if (this.mode === 'sqlite') {
      this.db.prepare('DELETE FROM sp_saves WHERE user_id = ?').run(userId);
    } else {
      delete this.fallbackData.saves[String(userId)];
      this.writeFallback();
    }
    return { ok: true };
  }

  getLeaderboard(limit = 15) {
    const cap = clampInt(limit, 1, 50, 15);
    if (this.mode === 'sqlite') {
      const rows = this.db.prepare(`
        SELECT u.username, s.level, s.money, s.sector_id AS sectorId, s.kills, s.contracts_done AS contractsDone, s.updated_at AS updatedAt
        FROM sp_saves s
        JOIN users u ON u.id = s.user_id
        ORDER BY s.level DESC, s.money DESC, s.kills DESC
        LIMIT ?
      `).all(cap);
      return rows;
    }

    return Object.values(this.fallbackData.saves)
      .map((s) => {
        const u = this.fallbackData.users.find((x) => x.id === s.user_id);
        return {
          username: u ? u.username : 'PILOT',
          level: s.level,
          money: s.money,
          sectorId: s.sector_id,
          kills: s.kills,
          contractsDone: s.contracts_done,
          updatedAt: s.updated_at
        };
      })
      .sort((a, b) => (b.level - a.level) || (b.money - a.money) || (b.kills - a.kills))
      .slice(0, cap);
  }
}

module.exports = { KosmoDatabase, sanitizeSavePayload, validateCredentials };
