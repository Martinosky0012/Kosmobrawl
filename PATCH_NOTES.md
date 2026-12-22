# KOSMOBRAWL — Patch Notes

All gameplay, balance, UI, and engine updates are logged here.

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
