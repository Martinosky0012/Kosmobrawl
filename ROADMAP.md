# KOSMOBRAWL — Development Roadmap

Planned features and improvements across **Solo Expedition**, **Multiplayer `.io` Arena**, and **Shared / Accounts & Android Release**.

---

## 1. Solo Expedition (Single-Player)
- [x] **ISS Base Missions / Bounties:** Per-sector objectives (*"Mine 15 Redstone"*, *"Destroy 5 Hex Crawlers"*, *"Defeat the Sector Warden"*) with bonus credits & XP. *(Added in v0.4.0)*
- [ ] **Unique Sector Bosses:** Replace the scaled Warden with a multi-pattern boss per sector (sweeping beams, drone spawns, top-of-screen boss HP bar) dropping rare materials.
- [ ] **Star Map & Fast-Travel:** View all 4 sectors at the ISS Base and warp between discovered bases without flying back through every portal.
- [ ] **Mobile Mini-Radar Button:** Tiny tappable **MAP** button on phones (where the permanent radar is hidden) showing the ISS Base, portals, and nearby enemies.
- [ ] **Space Points of Interest:** Derelict wrecks to salvage, dense mineral clusters, and timed meteor storms.

---

## 2. Multiplayer `.io` Arena
- [ ] **Arena Events (PvP Drivers):** Timed announcements like *"Uranium Comet Inbound"* or *"Gold Belt Surge"* spawning high-value loot in one hotspot to spark fights.
- [ ] **Boost / Dash Thruster:** Short-cooldown speed burst to dodge Hyper Railgun shots and asteroids.
- [ ] **Bring Solo Content to MP (Optional):** Rotating sector backdrops, unlockable ship hulls, or the Antimatter Cannon as an endgame `.io` tier.
- [ ] **Server Hardening (Before Public Launch):** Rate-limiting socket events, smarter bot AI, ping indicator, and HTTPS/WSS via a tunnel (Cloudflare Tunnel / playit.gg) so the host IP stays hidden.

---

## 3. Shared, Accounts & Android Release
- [x] **Login / Sign-In + Cloud Saves:** Sync Solo Expedition progress between PC and Android, plus persistent MP profiles/stats. *(SQLite accounts & Solo cloud saves added in v0.4.0)*
- [ ] **Custom Android App Icon & Splash Screen:** Replace the default Capacitor icon with a pixel-art **Kosmobrawl** logo/ship icon before sharing or Google Play release.
- [ ] **Combat Visual Polish:** White hit-flash frames on damaged enemies/ships, damage numbers toggle, and optional custom PNG pixel art (see [ART_GUIDE.md](ART_GUIDE.md)).
- [ ] **In-App Update Banner (Android):** Check GitHub Releases from the title screen and notify when a newer APK is ready.

---

## Related Concept Prototype
* **Space Kingdom** (`../SpaceKingdom/`) — Standalone *Kingdom: Classic*-inspired circular orbital solar system defense prototype built from `../Space_Kingdom_Idea.md`.
