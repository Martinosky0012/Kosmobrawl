const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SHARED_DIR = path.join(ROOT, 'shared');
const MUSIC_DIR = path.join(ROOT, 'music');
const WWW_DIR = path.join(ROOT, 'www');
const PIXI_SRC = path.join(ROOT, 'node_modules', 'pixi.js', 'dist', 'pixi.min.js');
const SOCKET_SRC = path.join(ROOT, 'node_modules', 'socket.io', 'client-dist', 'socket.io.min.js');
const AUDIO_EXT_RE = /\.(mp3|ogg|wav|m4a)$/i;

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function countFiles(dir) {
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) count += countFiles(full);
    else count += 1;
  }
  return count;
}

if (fs.existsSync(WWW_DIR)) {
  fs.rmSync(WWW_DIR, { recursive: true, force: true });
}
fs.mkdirSync(WWW_DIR, { recursive: true });

copyDir(PUBLIC_DIR, WWW_DIR);
copyDir(SHARED_DIR, path.join(WWW_DIR, 'shared'));

// Copy custom music tracks so Android APK plays them 100% offline
const bundledTracks = [];
if (fs.existsSync(MUSIC_DIR)) {
  const musicDestDir = path.join(WWW_DIR, 'music');
  fs.mkdirSync(musicDestDir, { recursive: true });
  const files = fs.readdirSync(MUSIC_DIR)
    .filter((name) => AUDIO_EXT_RE.test(name))
    .sort((a, b) => a.localeCompare(b));
  for (const file of files) {
    fs.copyFileSync(path.join(MUSIC_DIR, file), path.join(musicDestDir, file));
    bundledTracks.push(file);
  }
}

const pixiDest = path.join(WWW_DIR, 'vendor', 'pixi', 'pixi.min.js');
fs.mkdirSync(path.dirname(pixiDest), { recursive: true });
if (!fs.existsSync(PIXI_SRC)) {
  throw new Error(`Missing PixiJS bundle: ${PIXI_SRC}`);
}
fs.copyFileSync(PIXI_SRC, pixiDest);

const socketDest = path.join(WWW_DIR, 'socket.io', 'socket.io.js');
fs.mkdirSync(path.dirname(socketDest), { recursive: true });
if (!fs.existsSync(SOCKET_SRC)) {
  throw new Error(`Missing Socket.IO client bundle: ${SOCKET_SRC}`);
}
fs.copyFileSync(SOCKET_SRC, socketDest);

const mobileEnvPath = path.join(WWW_DIR, 'js', 'mobile-env.js');
fs.mkdirSync(path.dirname(mobileEnvPath), { recursive: true });
fs.writeFileSync(
  mobileEnvPath,
  [
    'window.KOSMOBRAWL_NATIVE_MOBILE = true;',
    "window.KOSMOBRAWL_DEFAULT_SERVER_URL = 'http://kosmobrawl.duckdns.org:3000';",
    `window.KOSMOBRAWL_MUSIC_TRACKS = ${JSON.stringify(bundledTracks)};`,
    ''
  ].join('\n'),
  'utf8'
);

// Verify critical files
const required = [
  'index.html',
  'style.css',
  'shared/config.js',
  'shared/bossEngine.js',
  'vendor/pixi/pixi.min.js',
  'socket.io/socket.io.js',
  'js/mobile-env.js',
  'js/backdrops.js',
  'js/singleplayerWorld.js',
  'js/sprites.js',
  'js/npcs.js',
  'js/renderer.js',
  'js/controls.js',
  'js/music.js',
  'js/sfx.js',
  'js/auth.js',
  'js/main.js',
  'assets/ships/orbital_falcon.png',
  'assets/ships/mk5_dreadnought.png',
  'assets/enemies/aegis_probe_core.png',
  'assets/enemies/aegis_probe_blade.png'
];
for (const rel of required) {
  const full = path.join(WWW_DIR, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Mobile bundle verification failed — missing ${rel}`);
  }
}
for (const track of bundledTracks) {
  if (!fs.existsSync(path.join(WWW_DIR, 'music', track))) {
    throw new Error(`Mobile bundle verification failed — missing music/${track}`);
  }
}

console.log(`[KOSMOBRAWL] Built mobile web bundle at www/ (${countFiles(WWW_DIR)} files, ${bundledTracks.length} music tracks)`);
