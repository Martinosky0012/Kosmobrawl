# KOSMOBRAWL — Patch Notes

All gameplay, balance, UI, and engine updates are logged here.

---

## v0.7.0 — Online Co-op Story Mode, Gatekeeper Bosses (Archero 2 Patterns) & Mobile UX Overhaul
*Date: 2026-12-30*

### Gatekeeper Boss Arenas Between Every Sector (Solo & Co-op)
* Added **`shared/bossEngine.js`** with **4 unique, learnable Archero-2-style bosses** fighting inside tight parallel **Starfield Boss Arenas (`1560×1560`)** with glowing energy containment perimeters, live danger lines, animated chevron charge corridors, expanding AoE detonation rings, visual **Opening / Strike Window** rings (`RECOVER`), and dramatic **Phase 2 Overdrive** transitions at 50% HP:
  * **Boss 1 (`sector_1 → sector_2`): `SOLAR ARCHON`** (`1250 HP`) — slow-moving hexagonal artillery citadel with twin wing cannons (Track-then-Lock Sniper Lasers, Staggered 5/4 Fan Barrage, Counter-Rotating Helix Spiral, Velocity-Leading Meteor Rings).
  * **Boss 2 (`sector_2 → sector_3`): `CRIMSON CHARGER`** (`2300 HP`) — hyper-mobile razor arrowhead predator (Wall-Bounce Triple Charge Corridors with animated chevrons & balanced collision damage, Sawblade Pursuit, Seismic Slam, Fang Fan Volley).
  * **Boss 3 (`sector_3 → sector_4`): `AEGIS SOVEREIGN`** (`3900 HP`) — crystalline diamond sentinel with 4 orbiting prism pylons (90° Cross-Beam Sweep with Phase 2 mid-sweep reversal, Safe-Corridor Prism Laser Grids, Shielded Aegis Bastion `-65% DMG` phase, Tactical Ram).
  * **Boss 4 (`sector_4` Endgame Portal): `VOID EMPEROR`** (`6400 HP`) — event-horizon Singularity overlord (Donut Safe-Band Gravity Well pull + Void Laser Corridors + Reversing Cross-Sweep + Staggered Barrage + Void Charges).
* **Smart Sector Gatekeeping:** Entering the forward portal before defeating a sector's boss takes you into the parallel Starfield Boss Arena. Defeating the boss spawns the **Victory Portal** to the next sector + saves `defeatedBosses` (SQLite `version: 5`). Once defeated, traveling back and forth between sectors skips the boss automatically!
* Rebalanced enemy, boss, and **Energy Shield** curves across Sectors 1–4 via live combat simulation:
  * Fixed a critical bug where hull damage did not reset `lastShieldHitAt`, allowing shields to reboot mid-combat.
  * Increased shield recharge delay to **`5.5s` out-of-combat** (`8.0s` reboot penalty when broken to `0`), capped shield regen inside Boss Arenas to **`50%`**, and nerfed `shieldRegen` upgrades (`MK-V Lv.5` dropped from `104/s` → `23/s` open space / `11.5/s` in boss arenas).
  * Tuned all 4 bosses' HP (`1650 / 3400 / 6800 / 14500`), anchored `twin_laser` / `prism_grid` / `aegis_bastion` / `gravity_well` directly onto stationary targets so face-tanking even in a maxed `MK-V Dreadnought` is lethal, while active dodging wins cleanly.

### Online Co-op Story Mode (`STORY ONLINE`) & Co-op Boss Invites
* Added **`server/coopWorld.js`** (`CoopStoryManager`) so Story Mode can now be played **Online in Co-op** with shared sectors, real-time ally ships, shared enemy/anomaly credit, and automatic **SQLite cloud progress saving** (plus local save sync).
* **Co-op Boss Scaling & Invites:** Starting a Boss Fight in Online Story broadcasts a clickable **`JOIN FIGHT`** invite toast to all online Story pilots — even players who already beat that boss in higher sectors can join to help! Boss HP, damage, and Credit/XP rewards scale dynamically for 1–4+ pilots.

### Mobile & Desktop UX Overhaul
* Shrunk mobile side drawers (`#shop-drawer`, `#inventory-drawer`) to `min(232px, 52vw)` with compact card typography so the battlefield remains visible while upgrading.
* Slimmed mobile top HUD panels (`122px`), bottom action pills (`98px`), ability buttons (`48px`), and `#base-modal` tabs/padding, and added the top-center **Boss Health Bar** (`#boss-hud`).

---

## v0.6.0 — Prism Beam Laser, Active Ship Abilities & Low-Level Sprint
*Date: 2026-12-29*

### New Piercing Laser Weapon
* **Prism Beam (`prism_laser`, `₵1600`, Online & Solo):** Fires an instant piercing cyan plasma laser (`560px` range) that slices straight through multiple enemies, ships, and asteroids in a line (upgradeable `Lv.1 → Lv.5`).

### 4 Active Ship Abilities (Online & Solo, PC Keys & Touch HUD Buttons)
* **`[SPACE]` Warp Dash (`5.5s` CD):** Explosive directional thruster burst with `0.34s` phase invulnerability and shimmering afterimage particles.
* **`[R]` Solar Mega-Beam (`11s` CD):** Giant `820px × 34px` piercing hyper-laser with recoil, screen shake, and heavy line damage.
* **`[C]` Arc Storm (`9s` CD):** Jagged animated chain-lightning bolt jumping across up to `4` nearby ships, enemies, anomalies, or asteroids.
* **`[V]` Nova Pulse (`12s` CD):** Expanding `255px` plasma shockwave that blasts nearby foes away and vaporizes incoming enemy bullets.

### Low-Level Sprint Boost (`[SHIFT]` / HUD Toggle Button)
* Available automatically for low-level pilots (**Lv. 1–5** in Solo Expedition, or underdog pilots **≤ 20% of leader / ≤ ₵1200 net worth** in Multiplayer).
* Hold **`[SHIFT]`** or tap the **`SPRINT BOOST`** HUD button for **`+42%` speed & acceleration** powered by a rechargeable `100` stamina booster bar + lime-cyan exhaust trail.

---

## v0.5.0 — Online Multiplayer Ships, MK-V Hammerhead Dreadnought & Aegis Probe
*Date: 2026-12-29*

### Online / Multiplayer Ship Classes & Mid-Game Upgrading
* Brought all **6 Singleplayer ship classes** (`MK-I Star Scout`, `MK-II Nova Interceptor`, `Orbital Falcon`, `MK-III Ares Vanguard`, `MK-IV Hercules Cruiser`, and the new **`MK-V Hammerhead Dreadnought`**) into **Online Multiplayer `.io`**.
* Added mid-game **Spaceships (Hangar)** and **Shield Regenerator** upgrades directly inside the Multiplayer **Armory (`B`)**, synced authoritatively over `buyShip` and `buyShieldRegen` Socket.IO events (`server/gameWorld.js` + `server/index.js`).
* Ships in Multiplayer now apply their real **Max HP**, **Speed Multiplier**, **Passive Auto-Regenerating Energy Shield** (displayed in the top-left HUD alongside Nebula Shield `X`), custom sprites, and multi-thruster exhausts visible to all players on LAN/Online.
* Server startup now prints detected local **LAN IPv4 URLs** (`http://<LAN-IP>:3000`) automatically for instant local play.

### New Ship Sprite & Enemy Construct
* **MK-V Hammerhead Dreadnought (`public/assets/ships/mk5_dreadnought.png`):** Upgraded the flagship `singularity` tier using your custom `SpaceShip2.png` sprite with quad thruster exhaust lanes (`[-26, -9, 9, 26]`).
* **Aegis Probe (`public/assets/enemies/aegis_probe_core.png` + `aegis_probe_blade.png`):** Added the custom 3-blade orbiting construct to Sectors 3 & 4 — expands its rotating blades outward to slice close players (`112px` orbit) and pulls them tight into a high-resistance cyan shield (`12%` damage taken) when attacked from long range (`>360px`).

---

## v0.4.2 — Orbital Quantum Bag, Station-Gated Missions & Cache Busting
*Date: 2026-12-23*

### Orbital Quantum Bag (Shared Cross-Sector Vault)
* Added **`QUANTUM_BAG`** (`500` capacity) in `shared/config.js`, persisted locally and in SQLite (`server/db.js`, `version: 4`), and **never lost on ship death**.
* Added a new **`QUANTUM BAG`** tab inside the ISS Base terminal on every map (`sector_1`..`sector_4`) to store and withdraw minerals & scrap (`+1`, `+5`, `ALL`, `STORE SURPLUS`, `STORE ALL`).
* Added a read-only **Quantum Bag** preview inside the in-flight **Inventory Drawer (`I`)** so you can inspect your stored stash anywhere in space.

### Strict Station-Gated Mission Flow & Explicit Mineral Deduction
* Newly entered sectors now keep their first mission locked (`accepted: false`) until you actually fly to that sector's **ISS Base** — killing enemies near the outer portal will **never** count early.
* Delivering a mission explicitly deducts every required mineral/scrap from Ship Inventory, emits **`DELIVERED -X ORE`** floating combat text & feed summary, and starts the next mission fresh at `0` kills upon reward claim.
* Added a **`PULL X FROM BAG`** button right inside each mission requirement row so you can grab saved minerals/scrap from your Quantum Bag into Ship Inventory while docked.
* Added `Cache-Control: no-cache, must-revalidate` headers in `server/index.js` and `?v=0.4.2` asset cache-busting query strings in `public/index.html` so browsers always run the latest mission/bag logic.

---

## v0.4.1 — Station Mission-Giver NPCs & Galactic Credits (₵)
*Date: 2026-12-23*

### Unique Station Mission-Giver NPCs (Per Sector)
* Added 4 alternating **Station Mission-Giver NPCs** in `shared/config.js` (`STATION_NPCS`) with custom retro pixel-art `96×96` portraits generated & cached in **`public/js/npcs.js`**:
  * **Sector 1 (`Jovian Copper Belt`):** **Bruno "Ironjaw" Vargas** — tough salvage broker with cyber-eye, jaw scar, and lit cigar + smoke wisps.
  * **Sector 2 (`Ares Circuit Expanse`):** **Scarlett Vex** — glamorous crimson-haired syndicate fixer with Redstone choker.
  * **Sector 3 (`Hercules Titanium Reach`):** **Cmdr. Rex Kowalski** — veteran bounty chief with silver buzzcut, pushed-up visor, and lit cigar.
  * **Sector 4 (`Antimatter Rift`):** **Nyx Valentine** — alluring void corsair queen with neon-violet & silver hair.
* Replaced passive auto-completing contracts with **sequential per-station turn-in missions (`missionsByMap` + `missionSeqByMap`)** stored in both local saves and SQLite (`server/db.js` `sanitizeSavePayload` v3): each NPC assigns **one mission at a time** (`MISSION #1 → #2 → #3...`), unlocking the next order immediately after delivery:
  * Rotating Type 0: Specific enemy-type hunt + scrap delivery.
  * Rotating Type 1: Dual mineral requisition (primary & rare sector ores).
  * Rotating Type 2: Combo syndicate bounty (enemy kills + scrap + rare ore) or Sector Warden + Quantum Cell bounty (from mission #3+).
* Added **`deliverMission()`** (requires docking, verifies kills & cargo, deducts exact required items, pays **~2× market value + kill bounty** scaled by streak up to `+50%` plus XP, emits NPC `thanks` dialogue + hands off the next job), **`rerollMission()`** (swaps to a different mission type on the same number & resets streak), and **`sellSurplusCargo()`** (keeps active mission items protected).
* Cargo requirements are automatically clamped to fit the player's current Cargo Hold capacity.
* Moved **MISSIONS** tab right next to **MARKET** with a glowing green ready dot, added **Station NPC Portrait Banner & live dialogue bubble**, live `[✓]`/`[ ]` requirement checklists, ready-mission shortcut banner inside `MARKET`, `MISSION` reservation tags in Inventory, and upgraded the `#sp-contracts-mini` HUD widget.

### Currency Rebrand: Galactic Credits (`₵`)
* Rebranded in-game money to **Credits** with a bold custom **C-with-vertical-line SVG emblem** (`.credit-emblem`) in hero HUD, Armory, and ISS Base credit headers.
* Replaced all user-facing `$` currency prefixes across HTML, main HUD/UI, hover scanner, tooltips, error reasons, and PixiJS floating combat/pickup text with **`₵`**.
* Updated `--font-pixel` (`public/style.css`) and PixiJS `PIXI.TextStyle` (`public/js/renderer.js`) font stacks to include `'Chakra Petch', 'Segoe UI', 'Roboto', monospace` so `₵` renders sharply across desktop and Android.
* Added `js/npcs.js` to `scripts/build-mobile-web.js` for offline Android APK bundling.

---

## v0.4.0 — Pilot Accounts, SQLite Cloud Saves & Engagement Overhaul
*Date: 2026-12-23*

### Pilot Sign Up / Log In & SQLite Database
* Added **`server/db.js`** using built-in `node:sqlite` (`data/kosmobrawl.sqlite`, gitignored, WAL mode, JSON fallback if unavailable) with `users`, `sessions`, and `sp_saves` tables.
* Passwords hashed with `crypto.scrypt` + per-user salt and `timingSafeEqual`; sessions use SHA-256 hashed 30-day Bearer tokens.
* Added CORS-enabled REST API (`/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/sp/save`, `/api/sp/leaderboard`) with IP rate limiting and full save sanitization.
* Added **`public/js/auth.js`** (`CloudSaveAdapter`) + main-menu **Account Strip & Auth Modal**: signing up automatically transfers your existing local Solo save to the cloud; guests still play 100% offline seamlessly.

### Solo Expedition Engagement Overhaul
* **Live Sector Contracts:** 3 rotating contracts per sector (mine ore, clear patrols, shatter asteroids, ISS supply runs) with escalating **Contract Streak** bonuses (`+10%` per chained completion up to `+50%`).
* **Overdrive Combo & Lucky Veins:** Chaining pickups, kills, and asteroids builds **STREAK → HOT → FRENZY → OVERDRIVE (`x2.5` XP)** and raises **Lucky Vein** double-ore odds up to `30%`.
* **Full-Haul Market Bonus:** Selling at **`90%+` cargo capacity** awards a **`+20%` Full-Haul Bonus**.
* **Dynamic Cosmic Anomalies:** Rotating timed events (**Prismatic Comet**, **Quantum Supply Pod** w/ escorts, **Golden Loot Drone**) with compass chevrons, radar blips, rare ore bursts, and **Quantum Cell** drops.
* **8 Permanent Pilot Milestones & Perks:** Unlock lasting bonuses (`+8%` Sell, `+20%` Asteroid DMG, `+8%` Weapon DMG, `+25` Max Shield, `+6%` Speed, `+8` Cargo, `+15%` XP, `+4/s` Shield Regen).
* **MISSIONS Tab & Cloud Pilot Hall of Fame:** New 5th tab in the ISS Base terminal combining Active Contracts, Milestones, and the live SQLite leaderboard.

---

## v0.3.6 — Custom Buyable Spaceship: Orbital Falcon
*Date: 2026-12-23*

### Custom PNG Ship Loader & Orbital Falcon
* Remixed and upgraded your custom rocket sprite from `sprites/` into a combat-ready winged spacecraft (`public/assets/ships/orbital_falcon.png`, `144×73`, `11 KB`, leaving the original untouched): stockier spliced fuselage, twin swept armored delta wings with white trim & cyan wingtip pods, glowing cyan cockpit canopy, and triple orange-blue plasma thrusters.
* Added **Orbital Falcon** (`$1,200`) to the Solo Expedition **ISS Base Hangar** (`190 HP`, `132%` Speed, `110` Shield, `+8/s` Regen), nosecone-aligned muzzle fire (`44px`), elliptical shield aura, and triple-nozzle blue/orange exhaust sparks.
* Enlarged Hangar ship preview frames (`82×58`) and added a reusable `loadCustomSprites()` loader in `public/js/sprites.js` so any future ship with `spriteUrl` in `shared/config.js` loads automatically on both Web and Android APK.

---

## v0.3.5 — Mobile Compact HUD & Hybrid Twin-Stick Movement Aim
*Date: 2026-12-22*

### Hybrid Touchscreen Aiming
* On touchscreen / Android, your **ship nose now automatically points where you fly** with the left joystick — tapping or holding the right **FIRE** pad shoots straight ahead.
* Dragging the right **FIRE** pad (now with a visible glowing red aim knob) overrides aim in **360° twin-stick mode** so you can still kite and dodge while firing.
* Fixed joysticks appearing on the Title Screen on first touch and ensured touch mode never falls back to mouse/last-tap coordinates.

### Compact Mobile HUD & Modal Scrolling
* Shrunk top-left ship telemetry (`142px`), top-right sector panel (`142px`), bottom action pills (`108px`), hotbar slots (`38×38px`), and dual joysticks (`88px` bases) on phones/landscape screens to maximize open space gameplay visibility.
* Hid redundant mobile clutter (weapon readout, ore chips, keyboard `.keycap` badges, repair/shield subtitles, music volume slider on narrow screens, and static hotbar label until tapped).
* Enabled smooth finger scrolling (`touch-action: pan-y`) inside the ISS Base modal, Inventory, Armory, and Title overlay.

---

## v0.3.4 — Custom Map Music Playlist & Combat/UI SFX
*Date: 2026-12-22*

### Random Per-Map Soundtrack (`music/`)
* Served and auto-discovered all custom tracks from `music/` (`GET /api/music-tracks` + `/music/*` on server, and bundled into `www/music/` for offline Android APK playback):
  * `Orbiting Quietly`
  * `Orion’s Quiet Wake`
  * `Weightless Meridian`
* Entering **Multiplayer**, launching **Solo Expedition**, or **warping to a new Sector** smoothly crossfades into a **random track** (avoiding repeating the current song).
* Upgraded top audio bar with **♪ MUSIC / MUTE** (`M`), live **volume slider + `%`**, and current track name tooltip; gently softens volume when docked at the ISS Base.

### Projectile, Combat & Button Click SFX
* Added **`public/js/sfx.js`** (`KosmoSfx`) — crisp Web Audio API sound effects (zero extra files) with an **FX ON / FX OFF** toggle:
  * Distinct firing sounds for **Pulse Laser**, **Twin Blasters**, **Scatter Cannon**, **Hyper Railgun**, **Uranium Plasma**, **Antimatter Cannon**, and enemy bolts (distance-attenuated from camera).
  * Impacts, shield hits/breaks, explosions, mineral pickups, cash-out/upgrade chimes, level-up fanfare, warp whoosh, and futuristic UI button clicks.

---

## v0.3.3 — Original Pixel-Zen Soundtrack ("Starlight Zen")
*Date: 2026-12-22*

### Procedural Web Audio Music Engine
* Added **`public/js/music.js`** (`KosmoMusic`) playing an original 8-bar pixel-zen space-electronic instrumental (`114 BPM`, `D Major / B Minor`, zero vocals, zero external audio files — works 100% offline in both Web and Android APK).
* Layers warm detuned zen pads, a crystalline bit-quantized pixel arpeggio & melody, soft syncopated sub-bass, a meditative kick, delicate stepped pixel-noise hi-hat ticks/shimmer, and dotted-8th cosmic delay.
* **ISS Base Acoustics:** Automatically softens through a cozy low-pass filter (`4800 Hz → 1450 Hz`) while docked inside the ISS safe zone.
* Added a compact top-bar **♪ ZEN / MUTE** toggle + volume slider (hotkey **`M`**) saved to `localStorage`.

---

## v0.3.2 — Android APK Support & GitHub Auto-Build
*Date: 2026-12-22*

### Capacitor Android Packaging
* Configured **Capacitor** (`capacitor.config.json`, `scripts/build-mobile-web.js`, `scripts/patch-android-project.js`) to bundle `public/`, `shared/`, PixiJS, and Socket.IO into a landscape-locked Android APK (`org.kosmobrawl.app`) with cleartext HTTP/WS enabled.
* Added offline-safe mobile bootstrap (`public/js/mobile-env.js`): the Android app opens directly into **Solo Expedition** (100% offline playable) while adding a **MULTIPLAYER SERVER URL** input on the launch panel when switching to Multiplayer `.io`.
* Added landscape-phone responsive CSS rules and smart touch-joystick hiding on menus/modals.

### Automated GitHub Actions APK Releases
* Added `.github/workflows/android-apk.yml` so every push to `master`/`main` builds a fresh signed APK (cached persistent debug keystore so updates install **in-place without wiping Solo saves**) and publishes it to GitHub Releases (`Kosmobrawl-latest.apk`).
* Added [ANDROID.md](ANDROID.md) with phone installation and **Obtainium** 1-tap auto-update instructions.

---

## v0.3.1 — Portal Arrival, Ship Classes & Auto-Regenerating Shields
*Date: 2026-12-22*

### Portal Arrival Positioning
* Warping between sectors now spawns you right next to the **return portal** in the destination sector (offset inward toward the map center with brief arrival invulnerability), while the forward portal to the next sector remains on the opposite side.
* Asteroids and patrolling enemies spawn strictly away from the arrival portal, and the camera snaps directly to the portal on warp.

### 5 Unlockable Spaceship Classes (ISS Base Hangar)
* Added a **HANGAR** tab inside the ISS Base Terminal featuring 5 distinct pixel-art hulls (rendered in your chosen Hull Paint color), each boosting **Base Health**, **Speed**, **Base Shield**, and **Shield Regen/s**:
  1. **MK-I Star Scout** *(Starter)* — `100 HP`, `100%` Speed, `30` Shield (`+3/s`)
  2. **MK-II Nova Interceptor** (`$650`) — `145 HP`, `114%` Speed, `65` Shield (`+5/s`)
  3. **MK-III Ares Vanguard** (`$1,900`) — `215 HP`, `122%` Speed, `125` Shield (`+9/s`)
  4. **MK-IV Hercules Cruiser** (`$4,600`) — `320 HP`, `130%` Speed, `220` Shield (`+15/s`)
  5. **MK-V Void Dreadnought** (`$10,500`) — `460 HP`, `142%` Speed, `360` Shield (`+24/s`)

### Auto-Regenerating Energy Shield & Regen Upgrade
* Shields absorb incoming damage before Hull HP, show a glowing cyan aura + stacked bar above Hull HP, and regenerate automatically per second after a `2.2s` hit delay (`3×` faster inside the ISS Base docking bay).
* Added **Shield Regenerator** (`Lv.0–5`) inside **SHIP & TOOLS** to upgrade regeneration per second (`+flat` and multiplier scaling with your ship's base regen).

---

## v0.3.0 — Single-Player "Solo Expedition" Mode
*Date: 2026-12-22*

### Mode Selector & Local Auto-Save
* Added **MULTIPLAYER .IO** / **SOLO EXPEDITION** tab selector on the main menu screen.
* Solo Expedition runs **100% locally in the browser** with automatic saving via `SaveAdapter` (`localStorage`, structured for future account login/sign-in sync).
* Death in Solo Expedition respawns you at the current sector's **ISS Base** losing **only unsold cargo** (credits, level, XP, unlocked sectors, and upgrades are preserved).

### 4 Themed Sectors & Giant Slow-Parallax Backdrops
* Each sector features a `2048×2048` procedural backdrop that pans slowly with camera movement across the `4200×4200` map:
  1. **Jovian Copper Belt** (Rec. Lv.1) — Copper (`76%`) & **Redstone** (`24%`), **Coppery Jupiter** gas giant & moons.
  2. **Ares Circuit Expanse** (Rec. Lv.3) — **Redstone** (`76%`) & Titanium (`24%`), Mars planet with glowing red processor circuit traces.
  3. **Hercules Titanium Reach** (Rec. Lv.6) — Titanium (`76%`) & Diamond (`24%`), Star Walk 2-style **Hercules** constellation with articulation stars on every joint and body-contour lines.
  4. **Antimatter Rift** (Rec. Lv.9) — Diamond (`74%`) & **Antimatter** (`26%`), shattered purple/cyan spiral galaxy torn by dark-void energy rifts.
* Multiplayer `.io` mineral pools remain strictly isolated (`Redstone` and `Antimatter` have `weight: 0` in MP).

### Central ISS Space Base, Cargo Hold & Inventory
* Each sector centers on a pixel-art **ISS Orbital Station** with a safe docking ring (gentle auto-repair, immune to enemy fire & asteroids).
* Mined ores & alien salvage fill your **Cargo Hold** — press **`I`** or **`Tab`** to inspect items and ship specs.
* Press **`F`** (or click the action pill / `ISS BASE` button) when docked to open the 3-tab terminal: **MARKET** (sell stacks or all cargo with Extractor bonus), **SHIP & TOOLS** (free instant repair, Reinforce Hull, **Thruster Drive**, **Cargo Hold**, **Ore Magnet**, **Mining Extractor**), and **WEAPONS** (6 weapons including the new **Antimatter Cannon**).

### Non-Spaceship Enemies, Sector Wardens & Warp Portals
* Added 6 non-spaceship alien/construct archetypes: **Ore Beetle** *(passive)*, **Circuit Mite** *(passive)*, **Patrol Orb** *(hostile)*, **Hex Crawler** *(hostile)*, **Titan Sentinel** *(hostile)*, and **Void Wraith** *(hostile)*.
* Passive enemies ignore you until damaged; hostile enemies patrol and engage outside the safe zone.
* Each sector spawns a crowned **Sector Warden** mini-boss that drops bonus ore and rare **Quantum Cells**.
* Defeating enemies grants **XP** — leveling up boosts Max HP and weapon damage, and readies you for **Warp Portals** (`[F]` to travel between sectors).

---

## v0.2.0 — `.io` Economy & Progression Balance Pass
*Date: 2026-12-22*

### Mineral Income Rebalance
* Tightened mineral values & spawn weights for a smooth 5–6 minute `.io` progression curve (weighted average pickup `~$37` instead of `~$103`):
  * **Copper** (`44%` weight): `$8` base (`$8 / $14 / $25` by size)
  * **Gold** (`26%` weight): `$22` base (`$22 / $40 / $68`)
  * **Titanium** (`16%` weight): `$50` base (`$50 / $90 / $155`)
  * **Diamond** (`9.5%` weight): `$105` base (`$105 / $189 / $326`)
  * **Uranium** (`4.5%` weight): `$210` base (`$210 / $378 / $651`)
* Rescaled mineral outer glow normalization to match the new `$8–$651` value range so Large Uranium still hits peak brightness.

### Asteroids (Risk vs. Reward)
* Increased asteroid durability so cracking big asteroids takes sustained fire instead of acting like an instant ATM:
  * **Small:** `70 HP` (was `45`) — drops `2` small copper
  * **Medium:** `175 HP` (was `105`) — drops `2` small copper/gold
  * **Large:** `380 HP` (was `210`) — drops `3` small gold/titanium/diamond
* Rebalanced asteroid collision credit drain with fair maximum caps:
  * **Small:** `8%` drain (min `$12`, max `$75`)
  * **Medium:** `15%` drain (min `$30`, max `$200`)
  * **Large:** `24%` drain (min `$65`, max `$450`)
* **Cargo Spill:** Half of the credits drained during an asteroid collision now scatter behind your ship as collectible minerals.

### PvP Bounties & Net Worth Tracking
* Ships now track `totalSpent` (permanent gear investments: weapons, weapon upgrades, Ore Magnet, Hull Reinforcement) and **`netWorth = money + totalSpent`**.
* **Kill Bounty:** `$35 + 20% of victim's wallet + 10% of victim's gear value` (capped at `$1,500`) — hunting high-tier geared pilots is now rewarding even if they just shopped.
* **Kill Loot Drops:** Scatters minerals worth `25% of victim's wallet + 8% of victim's gear value` (capped at `$700`).

### Nebula Shield Anti-Exploit
* The **20% leader cap** (`$200` starter floor) now compares **`netWorth`** (`wallet + permanent gear`) instead of raw unspent cash—preventing maxed-out players from spending down to `$0` to re-unlock the newbie invulnerable shield.

### Upgrade & Repair Sink Curves
* **Ore Magnet:** `$100 → $260 → $580 → $1,200 → $2,200` (with 30% tighter ranges: `56px → 192px`)
* **Reinforce Hull (`+30 Max HP`):** `$180 → $338 → $636 → $1,196 → $2,249`
* **Weapons:** Pulse `$0`, Twin `$240`, Scatter `$550`, Railgun `$1,100`, Uranium Plasma `$2,100`
* **Weapon Upgrades (Lv.1–Lv.5):** Smoothed escalation (`1.65×` per level, `48%` base weapon price ratio, `$100` minimum base)
* **Patch Hull (`Q`, 40% Max HP, 5s no-damage):** Adjusted cost factor to `1.25/HP` (`~$58` for a 40 HP starter heal up to `~$195` for a 100 HP max-hull tank heal)
* **Test Mode:** Switched `TEST_MODE.ENABLED` to `false` in `shared/config.js` so normal `$0` progression is active by default.

---

## v0.1.1 — Visual Glow, Tools, Nebula Shield, Hotbar & Upgrades
*Date: 2026-12-22*

* **Mineral Outer Glow:** Added dual-layer additive aura + rim bloom scaled logarithmically by each mineral's credit value (type + size), plus ambient sparkle motes on high-value ores.
* **Ore Magnet Tool:** Added 5-level upgradeable Ore Magnet in the Armory with magnetic field ring and tractor-beam visuals.
* **Nebula Shield (`X` / `Shift`):** Added activable 4.5s invulnerable swirling cosmic nebula bubble (14s cooldown, weapons offline while shielded) for low-wealth catch-up players.
* **Space-Tech Weapon Hotbar:** Added bottom-center Minecraft-style sci-fi weapon rack (`1`–`5` / scroll wheel / click) with custom weapon icons, live DPS numbers, level badges, and strength-scaled glow.
* **Weapon Upgrades (Lv.1–Lv.5):** Added DPS-boosting weapon upgrades (`+22%` damage, `-6%` fire delay per level) accessible via **double-pressing `1`–`5`** to pop open the separated Upgrade Square on the right (with 3 animated green upward arrows) and confirming with **`E`**, or from the Armory.
* **Patch Hull (`Q`):** Added dedicated bottom-left `[Q] PATCH HULL` HUD module healing 40% of Max HP after 5 seconds without taking damage, with cost scaling by actual healing done.

---

## v0.1.0 — Initial Prototype
*Date: 2026-12-22*

* Created Node.js + Express + Socket.IO authoritative multiplayer server (`server/index.js`, `server/gameWorld.js`) and PixiJS v8 frontend (`public/`).
* Added dark pixel-art parallax starfield, procedural pixel sprites (ships, 5 mineral types across 3 sizes, 3 asteroid sizes), hover scanner tooltips, 5 weapons, radar minimap, kill feed, AI bots for solo playtesting, and mobile touch controls.
