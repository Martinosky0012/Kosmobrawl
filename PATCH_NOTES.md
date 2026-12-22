# KOSMOBRAWL — Patch Notes

All gameplay, balance, UI, and engine updates are logged here.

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
