const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const CONFIG = require('../shared/config');
const GameWorld = require('./gameWorld');

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Serve static game assets, shared config, and local PixiJS bundle (works offline & in Capacitor)
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/shared', express.static(path.join(__dirname, '..', 'shared')));
app.use('/vendor/pixi', express.static(path.join(__dirname, '..', 'node_modules', 'pixi.js', 'dist')));

const world = new GameWorld();

io.on('connection', (socket) => {
  console.log(`[KOSMOBRAWL] Socket connected: ${socket.id}`);

  // Send immediate spectator snapshot so the live dark-space canvas animates behind the title screen
  socket.emit('state', world.getSnapshotFor(socket.id));

  socket.on('join', (payload = {}, ack) => {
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

  socket.on('activateShield', (ack) => {
    const res = world.activateShield(socket.id);
    if (typeof ack === 'function') ack(res);
  });

  socket.on('disconnect', () => {
    world.removePlayer(socket.id);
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
  tickCount++;

  // Emit state every tick (30Hz) when events occur, or at 20Hz smooth cadence
  const shouldBroadcast = world.events.length > 0 || tickCount % 1 === 0;
  if (shouldBroadcast) {
    for (const [socketId, socket] of io.sockets.sockets) {
      socket.emit('state', world.getSnapshotFor(socketId));
    }
  }
}, tickMs);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ★ KOSMOBRAWL server online!`);
  console.log(`  ➜ Local:   http://localhost:${PORT}`);
  console.log(`  ➜ Network: http://0.0.0.0:${PORT}\n`);
});
