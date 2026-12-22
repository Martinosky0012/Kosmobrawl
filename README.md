# KOSMOBRAWL

A 2D multiplayer dark-space `.io` game built with **Node.js**, **Socket.IO**, and **PixiJS v8**.
Mine glowing minerals, dodge (or shatter) dangerous asteroids, and buy stronger weapons to battle other pilots across a dark pixel-star cosmos.

## Quick Start

1. Install **Node.js (LTS)** from [https://nodejs.org](https://nodejs.org) if you don't have it installed yet.
2. Open a terminal in `C:\Users\Martinosky0012\Desktop\Projects\Kosmobrawl` (or IntelliJ's built-in Terminal):
   ```powershell
   npm install
   npm start
   ```
3. Open your browser to **http://localhost:3000** (open a second tab to test multiplayer!).

## Controls
- **WASD / Arrow Keys**: Thrust & move ship
- **Mouse**: Aim turret & hover over minerals/asteroids to scan them
- **Left Click / Space**: Fire equipped weapon
- **B**: Toggle Weapon Armory / Shop
- **Mobile / Touch**: Left thumbstick moves, right pad aims & fires

## Project Layout
- `shared/config.js` — All minerals, weapons, asteroid tiers, and balance settings (shared by server & client)
- `server/index.js` — Express web server + Socket.IO multiplayer loop
- `server/gameWorld.js` — Authoritative game simulation (physics, bots, collisions, economy)
- `public/` — PixiJS v8 frontend, procedural pixel-art sprites, HUD, shop, and mobile controls (Capacitor-ready for Android)

## Hosting From Home (Free)
- Run `npm start` on your PC (default port `3000`, configurable via `PORT` env var).
- Share safely online without exposing your home IP using **Cloudflare Tunnel** (`cloudflared tunnel --url http://localhost:3000`) or **playit.gg**.
- For Android Play Store later, wrap `public/` with **Capacitor** and point `window.KOSMOBRAWL_SERVER_URL` to your live server URL.

---

## Planned Game Modes & Roadmap Ideas

### Mode Selector (Title Screen)
Before clicking `[ LAUNCH SHIP ]`, players pick a mode:
1. **Multiplayer Arena (Classic `.io` PvP)** — Current live dark-space server: mine ores, dodge asteroids, battle players & bots, climb the live leaderboard.
2. **Solo Endless Waves (Individual Highscore vs. AI)** — Single-player escalating survival mode focused on beating your personal best & climbing a Top-10 Highscore board (tracks **Highest Wave**, **Final Score**, and **Kills**).
3. **Future Bonus Modes**
   - **Co-op Wave Defense:** 2–4 players teaming up in one sector against scaled waves & mega-bosses.
   - **Mineral Rush (Timed):** 5-minute high-yield ore storm where highest net worth wins.

---

### Solo Endless Waves — Design Notes

#### Round Flow & Difficulty Scaling
- **Wave Loop:** Survive incoming rounds (`Wave 1, 2, 3...`), with a brief **6–10 second intermission** between waves where mineral clusters spawn—giving time to trigger **`Q` Patch Hull** (5s no-damage window), scoop ores with the **Ore Magnet**, and upgrade weapons (`1`–`5` twice → `E`) or Hull.
- **Escalating Difficulty Over Time:**
  - Each wave increases enemy count, HP, speed, and mixes tougher enemy types together.
  - Later waves add **environmental hazards** (asteroid storms, denser debris belts, or pulsing radiation/nebula zones).
  - **Every 5th Wave = Boss Wave**, dropping a huge Diamond/Uranium jackpot when defeated.
- **Highscore System:**
  - Saves local personal best (`localStorage`) plus an optional server-side Top 10 Solo Leaderboard (`Pilot`, `Wave`, `Score`, `Kills`).
  - Bonus points for wave clears, fast clears, and no-damage waves.

#### Non-Spaceship Enemy Types (Variety Beyond Rival Ships)
Different enemy archetypes reward switching weapons on the hotbar mid-wave (`Scatter` for swarms, `Railgun` for snipers/bosses, `Uranium Plasma` for clusters):

- **Void Swarm Drones** — Tiny, fast autonomous hunter-drones that attack in packs and rush your flanks; low HP individually, dangerous in numbers.
- **Mimic Asteroids (Geo-Lurkers)** — Look like normal drifting asteroids until you fly close or shoot them; glowing cracks split open and they lunge or spit rock shards.
- **Nebula Drifters (Space Jellyfish)** — Bioluminescent cosmic fauna that glide slowly, emit expanding plasma/EMP pulse rings, and leave brief damaging trails.
- **Orbital Sentry Turrets** — Stationary or slow-orbiting derelict defense satellites that paint a visible red laser telegraph before firing a high-speed beam (forcing cover behind asteroids).
- **Seeker Space Mines** — Spiky glowing proximity mines that lock onto nearby ships and detonate in an AoE shockwave; shooting them from afar can chain-detonate nearby enemies.
- **Ore Parasites (Scavenger Bugs)** — Metallic space creatures that actively **eat high-value minerals** off the map, growing larger and dropping extra loot if hunted down before escaping.
- **Sector Bosses (Every 5 Waves)** — E.g., a multi-segment **Void Leviathan** (cosmic serpent with destructible glowing segments) or an **Armored Dreadnought Core** with rotating shield plates, minion spawns, and a phase-2 enrage.

