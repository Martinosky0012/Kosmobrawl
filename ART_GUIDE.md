# KOSMOBRAWL — Pixel Art & Sprite Guide

This guide documents where the current starter sprites come from, the exact pixel sizes to use for a **Kingdom: Classic (2× detail)** look, and a checklist for creating and exporting custom art.

---

## 1. Where the Current Art Comes From
All current visuals in Kosmobrawl are **100% original procedural pixel art generated in code** inside `public/js/sprites.js` — nothing was downloaded or copied from external packs:
- Ships, minerals, asteroids, and stars are drawn from tiny character pixel grids (`SHIP_GRID`, `MINERAL_GRIDS`, `ASTEROID_GRIDS`, `STAR_*_GRID`) onto offscreen canvases at runtime.
- Glow halos, rings, and space dust particles are generated with radial canvas gradients and rendered with PixiJS additive blending (`blendMode: 'add'`).
- There are **zero copyright/licensing issues**, and every sprite can be swapped to real `.png` files or sprite sheets whenever you're ready.

---

## 2. Visual Style Rules (Kingdom: Classic @ 2× Detail)
*Kingdom: Classic* looks striking because it pairs **crisp, consistent pixel art** with **smooth modern glow & lighting** against a dark mood.

- **Locked Pixel Scale (No "Mixels"):** Pick **one** global pixel scale — **2×** (1 art pixel = 2×2 screen pixels on 1080p, ~960×540 feel) — and keep **every** sprite (stars, ships, ores, asteroids, bullets) at that exact same pixel density.
- **Dark-Space Readability:** Space background is near-black (`#040509`). Avoid pure black outer outlines on dark rocks—use dark slate/indigo rim tones (`#1a2033`–`#2d3650`) so silhouettes stay readable without blending into the void.
- **Let PixiJS Handle the Glow:** Draw crisp, opaque pixel sprites with **no blurry outer glow baked into the PNG**. PixiJS will add dynamic, value-scaled additive glow halos and particles on top cleanly.
- **Consistent Shading & Orientation:**
  - **Ships & directional projectiles must face RIGHT (`+X` / 3 o'clock)** — PixiJS rotates them from angle `0 = right`.
  - Keep highlights consistent (e.g., bright specular edge on crystal facets, warm/cool rim lighting on asteroids).

---

## 3. Recommended Sprite Sizes (Art Pixels @ 2× Display Scale)

| Category | Asset | Canvas Size (px) | On-Screen @ 2× | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Ships** | Standard Fighter | `32 × 32` | `64 × 64` | Facing **right**. Leave center at `(16, 16)`. |
| **Ships** | Heavy / Upgraded Ship | `48 × 48` | `96 × 96` | Optional tier-2 / tier-3 ship hulls. |
| **Ships** | Thruster Flame (anim) | `12 × 12` | `24 × 24` | 3–4 frame horizontal strip behind engines. |
| **Minerals** | Small Ore | `12 × 12` or `16 × 16` | `24–32 px` | 2–3 crystal cluster variants. |
| **Minerals** | Medium Ore | `20 × 20` or `24 × 24` | `40–48 px` | Distinct faceted silhouette. |
| **Minerals** | Large Ore | `32 × 32` | `64 × 64` | Chunky centerpiece crystal cluster. |
| **Asteroids** | Small Asteroid | `32 × 32` | `64 × 64` | 3 jagged variants + optional cracked state. |
| **Asteroids** | Medium Asteroid | `48 × 48` | `96 × 96` | Craters + rim lighting. |
| **Asteroids** | Large Asteroid | `64 × 64` (or `80 × 80`) | `128–160 px` | Heavy rocky mass; easy to recognize as lethal! |
| **Weapons** | Laser / Plasma Bolts | `8 × 8` to `16 × 8` | `16–32 px` | Facing **right** (Pulse, Twin, Scatter, Railgun, Uranium Orb). |
| **Weapons** | Mounted Ship Turrets | `16 × 16` | `32 × 32` | Optional visible weapon swap on your ship hull. |
| **Effects** | Explosion Strip | `32 × 32` / `48 × 48` | `64–96 px` | 5–7 frame pixel explosion animation. |
| **Background** | Pixel Stars | `1×1`, `3×3`, `5×5`, `7×7` | `2–14 px` | White/grayscale so PixiJS can tint them freely. |
| **Background** | Distant Planets / Moons | `64 × 64` to `128 × 128` | `128–256 px` | Low-contrast / dark atmospheric parallax props. |
| **UI Icons** | Shop & HUD Icons | `16 × 16` | `32 × 32` | Weapons, Magnet tool, Nebula Shield, Hull Repair, Credits. |

---

## 4. Current Mineral Color Palette Reference
Keep each ore instantly recognizable by color even before hovering:

| Mineral | Base Hex | Highlight Hex | Visual Feel |
| :--- | :--- | :--- | :--- |
| **Copper** | `#e07a3d` | `#ffb780` | Warm rustic bronze/orange chunks |
| **Gold** | `#ffd23f` | `#fff3a8` | Bright metallic gold nuggets/bars |
| **Titanium** | `#b8d0e8` | `#ffffff` | Cold sharp silver-blue metallic shards |
| **Diamond** | `#5ef2ff` | `#e6ffff` | Clean faceted electric-cyan gemstone |
| **Uranium** | `#7dff3a` | `#e3ffba` | Jagged glowing radioactive neon-green rods/crystals |

---

## 5. Pixel Art Programs That Pair Well With Kosmobrawl
- **LibreSprite** *(Free, open-source)* — Great classic pixel-art editor & animator (fork of Aseprite).
- **Pixelorama** *(Free, open-source)* — Modern UI, great animation timeline & sprite-sheet export.
- **Piskel** *(Free web/desktop)* — Fastest for quick `16×16`–`64×64` sprites.
- **Aseprite** *(Paid ~$20)* — Industry standard; supports CLI batch export (`aseprite -b`) straight into PixiJS JSON sprite sheets.

---

## 6. Pre-Export Art Checklist
Before dropping any sprite into Kosmobrawl, double-check:
- [ ] **Format:** `.png` with **transparent background** (PNG-32 / RGBA).
- [ ] **Native 1× Resolution:** Export at actual pixel size (e.g., `32×32`, NOT pre-scaled to `320×320`—PixiJS scales cleanly at nearest-neighbor).
- [ ] **No Anti-Aliasing / Soft Brushes:** Pencil tool only (`1px` hard edges) so sprites stay razor sharp.
- [ ] **Centered Pivot:** Ship/ore/asteroid sits centered in its canvas so rotation doesn't wobble.
- [ ] **Right-Facing Alignment:** Ships and bolts point straight right (`+X`).
- [ ] **Consistent Pixel Scale:** All sprites match the 2× pixel grid (no mixed resolutions).
- [ ] **Animations as Horizontal Strips:** If animated (e.g., 4 frames of `32×32`), export as a single `128×32` horizontal strip PNG (or PNG + JSON atlas).

---

## 7. Planned Asset Folder Structure
When we switch from procedural grids to real PNGs, we'll place them under `public/assets/`:

```text
public/assets/
├── ships/          # ship_base.png, ship_heavy.png, thruster_strip.png
├── weapons/        # turret_pulse.png, bolt_railgun.png, orb_uranium.png
├── minerals/       # copper_s.png, copper_m.png, copper_l.png, ...
├── asteroids/      # asteroid_s_1.png, asteroid_m_1.png, asteroid_l_1.png, ...
├── fx/             # explosion_strip.png, shield_nebula.png
├── bg/             # stars, distant pixel planets / nebulae
└── ui/             # 16x16 shop & HUD icons
```

---

## 8. Custom Sprite Wishlist (Add Yours!)
Tell me which extra sprites you want to design or have me generate templates for:
- [ ] More ship hulls / unlockable ship classes?
- [ ] Visible mounted weapons changing on your ship?
- [ ] New mineral types & shapes?
- [ ] Damaged/cracked asteroid frames?
- [ ] Space stations, black holes, wormholes, or distant pixel planets?
- [ ] Custom explosions, hit sparks, or boss enemies?
