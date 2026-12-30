const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const CONFIG = require('../shared/config');
const GameWorld = require('./gameWorld');
const CoopStoryManager = require('./coopWorld');
const { KosmoDatabase } = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// CORS for /api/* so Android Capacitor APK & cross-origin web clients can sign in and sync saves
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

const db = new KosmoDatabase(CONFIG);

// Simple IP rate limiter on auth endpoints (15 attempts / 60s)
const authBuckets = new Map();
function checkAuthRateLimit(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  let bucket = authBuckets.get(ip);
  if (!bucket || now - bucket.start > 60000) {
    bucket = { start: now, count: 0 };
    authBuckets.set(ip, bucket);
  }
  bucket.count += 1;
  if (bucket.count > 15) {
    return res.status(429).json({ ok: false, error: 'Too many attempts — wait a minute and try again' });
  }
  next();
}

function getBearerToken(req) {
  const hdr = req.headers.authorization || '';
  if (hdr.startsWith('Bearer ')) return hdr.slice(7).trim();
  return null;
}

function requireAuth(req, res, next) {
  const token = getBearerToken(req);
  const user = db.getUserByToken(token);
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  req.authUser = user;
  req.authToken = token;
  next();
}
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const MUSIC_DIR = path.join(__dirname, '..', 'music');
const AUDIO_EXT_RE = /\.(mp3|ogg|wav|m4a)$/i;

// Serve static game assets, shared config, music tracks, and local PixiJS bundle (works offline & in Capacitor)
const noCacheStaticHeaders = (res, filePath) => {
  if (/\.(html|js|css)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
};
app.use(express.static(path.join(__dirname, '..', 'public'), { setHeaders: noCacheStaticHeaders }));
app.use('/shared', express.static(path.join(__dirname, '..', 'shared'), { setHeaders: noCacheStaticHeaders }));
app.use('/music', express.static(MUSIC_DIR));
app.use('/vendor/pixi', express.static(path.join(__dirname, '..', 'node_modules', 'pixi.js', 'dist')));

app.get('/api/music-tracks', (req, res) => {
  try {
    if (!fs.existsSync(MUSIC_DIR)) return res.json({ tracks: [] });
    const tracks = fs.readdirSync(MUSIC_DIR)
      .filter((name) => AUDIO_EXT_RE.test(name))
      .sort((a, b) => a.localeCompare(b));
    return res.json({ tracks });
  } catch (err) {
    return res.status(500).json({ tracks: [], error: err.message });
  }
});

// ==================== AUTH & CLOUD SAVE API ====================
app.post('/api/auth/signup', checkAuthRateLimit, (req, res) => {
  const { username, password, initialSave } = req.body || {};
  const result = db.signup(username, password, initialSave);
  if (!result.ok) {
    return res.status(result.status || 400).json({ ok: false, error: result.error });
  }
  return res.json({
    ok: true,
    token: result.token,
    user: result.user,
    save: result.save
  });
});

app.post('/api/auth/login', checkAuthRateLimit, (req, res) => {
  const { username, password } = req.body || {};
  const result = db.login(username, password);
  if (!result.ok) {
    return res.status(result.status || 401).json({ ok: false, error: result.error });
  }
  return res.json({
    ok: true,
    token: result.token,
    user: result.user,
    save: result.save
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = getBearerToken(req);
  if (token) db.revokeToken(token);
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const save = db.getSave(req.authUser.id);
  return res.json({ ok: true, user: req.authUser, save });
});

app.get('/api/sp/save', requireAuth, (req, res) => {
  const save = db.getSave(req.authUser.id);
  return res.json({ ok: true, save });
});

app.post('/api/sp/save', requireAuth, (req, res) => {
  const payload = (req.body && req.body.save) ? req.body.save : req.body;
  const result = db.upsertSave(req.authUser.id, payload);
  if (!result.ok) return res.status(400).json({ ok: false, error: result.error });
  return res.json({ ok: true, updatedAt: result.updatedAt, save: result.save });
});

app.delete('/api/sp/save', requireAuth, (req, res) => {
  db.deleteSave(req.authUser.id);
  return res.json({ ok: true });
});

app.get('/api/sp/leaderboard', (req, res) => {
  const rows = db.getLeaderboard(15);
  return res.json({ ok: true, leaders: rows });
});

const world = new GameWorld();
const coopStory = new CoopStoryManager(db, (recipientIds, invitePayload) => {
  for (const sid of recipientIds) {
    const sock = io.sockets.sockets.get(sid);
    if (sock) sock.emit('coopBossInvite', invitePayload);
  }
});

io.on('connection', (socket) => {
  console.log(`[KOSMOBRAWL] Socket connected: ${socket.id}`);

  // Send immediate spectator snapshot so the live dark-space canvas animates behind the title screen
  socket.emit('state', world.getSnapshotFor(socket.id));

  socket.on('join', (payload = {}, ack) => {
    coopStory.removePilot(socket.id);
    const existing = world.players.get(socket.id);
    if (existing) {
      world.removePlayer(socket.id);
    }
    const player = world.addPlayer(socket.id, {
      name: payload.name,
      colorId: payload.colorId,
      isBot: false
    });
    if (typeof ack === 'function') {
      ack({ ok: true, id: player.id });
    }
    socket.emit('state', world.getSnapshotFor(socket.id));
  });

  // ==================== ONLINE CO-OP STORY MODE ====================
  socket.on('coopJoin', (payload = {}, ack) => {
    world.removePlayer(socket.id);
    let userId = null;
    if (payload.token) {
      const user = db.getUserByToken(String(payload.token));
      if (user) userId = user.id;
    }
    const pilot = coopStory.addPilot(socket.id, {
      name: payload.name,
      colorId: payload.colorId,
      userId,
      savedData: payload.localSave || null,
      onSaveSync: (savePayload) => {
        socket.emit('coopSaveSync', savePayload);
      }
    });
    if (typeof ack === 'function') {
      ack({
        ok: true,
        id: pilot.id,
        cloudLinked: Boolean(userId),
        save: pilot.sp.serializeProgress()
      });
    }
    socket.emit('coopState', coopStory.getSnapshotFor(socket.id));
  });

  socket.on('coopInput', (input) => {
    coopStory.setPilotInput(socket.id, input);
  });

  socket.on('coopAction', (payload, ack) => {
    const res = coopStory.handleAction(socket.id, payload || {});
    if (typeof ack === 'function') ack(res);
  });

  socket.on('coopJoinBoss', (arenaId, ack) => {
    const res = coopStory.joinBossArena(socket.id, String(arenaId || ''));
    if (typeof ack === 'function') ack(res);
  });

  socket.on('coopLeave', (ack) => {
    coopStory.removePilot(socket.id);
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('input', (input) => {
    if (!input || typeof input !== 'object') return;
    world.setPlayerInput(socket.id, input);
  });

  socket.on('buyWeapon', (weaponId, ack) => {
    const res = world.buyWeapon(socket.id, weaponId);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('upgradeWeapon', (weaponId, ack) => {
    const res = world.upgradeWeapon(socket.id, weaponId);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('buyRepair', (ack) => {
    const res = world.buyRepair(socket.id);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('buyHullUpgrade', (ack) => {
    const res = world.buyHullUpgrade(socket.id);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('buyMagnet', (ack) => {
    const res = world.buyMagnetUpgrade(socket.id);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('buyShip', (shipId, ack) => {
    const res = world.buyShip(socket.id, shipId);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('buyShieldRegen', (ack) => {
    const res = world.buyShieldRegenUpgrade(socket.id);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('activateShield', (ack) => {
    const res = world.activateShield(socket.id);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('useAbility', (abilityId, ack) => {
    const res = world.useAbility(socket.id, abilityId);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('disconnect', () => {
    world.removePlayer(socket.id);
    coopStory.removePilot(socket.id);
    console.log(`[KOSMOBRAWL] Socket disconnected: ${socket.id}`);
  });
});

// Authoritative game loop
const tickMs = 1000 / CONFIG.WORLD.TICK_RATE;
let lastTime = Date.now();
let tickCount = 0;

setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  world.update(dt);
  coopStory.update(dt);
  tickCount++;

  // Emit state every tick (30Hz) when events occur, or at 20Hz smooth cadence
  const shouldBroadcast = world.events.length > 0 || tickCount % 1 === 0;
  if (shouldBroadcast) {
    for (const [socketId, socket] of io.sockets.sockets) {
      if (coopStory.pilots.has(socketId)) {
        const cSnap = coopStory.getSnapshotFor(socketId);
        if (cSnap) socket.emit('coopState', cSnap);
      } else if (world.players.has(socketId)) {
        socket.emit('state', world.getSnapshotFor(socketId));
      } else {
        // Spectator on title screen
        socket.emit('state', world.getSnapshotFor(socketId));
      }
    }
  }
}, tickMs);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ★ KOSMOBRAWL server online!`);
  console.log(`  ➜ Local:   http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  let printedLan = false;
  for (const ifaces of Object.values(nets)) {
    for (const addr of ifaces || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        console.log(`  ➜ LAN:     http://${addr.address}:${PORT}`);
        printedLan = true;
      }
    }
  }
  if (!printedLan) console.log(`  ➜ Network: http://0.0.0.0:${PORT}`);
  console.log('');
});
