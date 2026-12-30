(function (root) {
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function distPointToSegment(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
  }

  const PATTERN_LABELS = {
    intro: 'ENGAGING',
    phase_shift: 'PHASE 2 — OVERDRIVE!',
    twin_laser: 'SOLAR SNIPER',
    fan_volley: 'STAGGERED BARRAGE',
    solar_spiral: 'HELIX SPIRAL',
    meteor_rings: 'ORBITAL ARTILLERY',
    triple_charge: 'CRIMSON RAM',
    blade_rush: 'SAWBLADE PURSUIT',
    shock_slam: 'SEISMIC SLAM',
    cross_sweep: 'PRISM CROSS-SWEEP',
    prism_grid: 'LASER CORRIDORS',
    aegis_bastion: 'AEGIS BASTION',
    ring_salvo: 'RING SALVO',
    gravity_well: 'SINGULARITY WELL'
  };

  class KosmoBossEngine {
    constructor(CONFIG, bossId, opts = {}) {
      this.CONFIG = CONFIG;
      this.SP = CONFIG.SINGLEPLAYER;
      this.def = (this.SP.BOSSES && this.SP.BOSSES[bossId]) || this.SP.BOSSES.boss_1;
      const arena = this.SP.BOSS_ARENA || { width: 1560, height: 1560 };
      this.W = opts.width || arena.width || 1560;
      this.H = opts.height || arena.height || 1560;

      const playerCount = Math.max(1, Number(opts.playerCount) || 1);
      this.coopCount = playerCount;
      const hpMult = this.getCoopHpMult(playerCount);
      const maxHp = Math.round(this.def.baseHp * hpMult);

      this.boss = {
        id: `boss_${this.def.id}_${Date.now().toString(36)}`,
        bossId: this.def.id,
        name: this.def.name,
        role: this.def.role,
        alive: true,
        x: this.W / 2,
        y: Math.max(260, this.H * 0.25),
        vx: 0,
        vy: 0,
        angle: Math.PI / 2,
        radius: this.def.radius,
        hp: maxHp,
        maxHp,
        color: this.def.color,
        colorInt: this.def.colorInt,
        accentColor: this.def.accentColor || '#ffd23f',
        phase: 1,
        phase2Triggered: false,
        phase2Pending: false,
        pattern: 'intro',
        patternIndex: 0,
        state: 'windup', // 'windup' | 'active' | 'recover' | 'phase_shift'
        stateTimer: 1.35,
        subStep: 0,
        subTimer: 0,
        spiralAngle: 0,
        sweepAngle: 0,
        sweepDir: 1,
        sweepReversed: false,
        sweepPauseTimer: 0,
        gridAxis: 0, // 0 = horizontal, 1 = vertical
        chargeDirX: 0,
        chargeDirY: 1,
        wallBounced: false,
        spikeActive: false,
        shieldActive: false,
        gravityActive: false,
        telegraphs: [],
        lastContactByPlayer: new Map(),
        coopCount: playerCount
      };
    }

    getCoopHpMult(n) {
      const cfg = this.SP.BOSS_ARENA || {};
      const per = cfg.coopHpPerExtraPlayer !== undefined ? cfg.coopHpPerExtraPlayer : 0.72;
      return 1 + Math.max(0, n - 1) * per;
    }

    getCoopDmgMult(n) {
      const cfg = this.SP.BOSS_ARENA || {};
      const per = cfg.coopDmgPerExtraPlayer !== undefined ? cfg.coopDmgPerExtraPlayer : 0.08;
      const cap = cfg.coopMaxDmgBonus !== undefined ? cfg.coopMaxDmgBonus : 0.24;
      return 1 + Math.min(cap, Math.max(0, n - 1) * per);
    }

    getCoopRewardMult(n) {
      const cfg = this.SP.BOSS_ARENA || {};
      const per = cfg.coopRewardPerExtraPlayer !== undefined ? cfg.coopRewardPerExtraPlayer : 0.22;
      return 1 + Math.min(0.66, Math.max(0, n - 1) * per);
    }

    rescaleForCoop(playerCount) {
      const n = Math.max(1, Number(playerCount) || 1);
      if (n === this.coopCount || !this.boss.alive) return;
      const ratio = this.boss.hp / Math.max(1, this.boss.maxHp);
      this.coopCount = n;
      this.boss.coopCount = n;
      this.boss.maxHp = Math.round(this.def.baseHp * this.getCoopHpMult(n));
      this.boss.hp = Math.max(1, Math.round(this.boss.maxHp * ratio));
    }

    dmg(base) {
      const phaseMult = this.boss.phase >= 2 ? 1.12 : 1.0;
      return Math.round(base * this.getCoopDmgMult(this.coopCount) * phaseMult);
    }

    pickTarget(players, rotateBias = false) {
      const alive = players.filter((p) => p && p.alive);
      if (!alive.length) return null;
      if (alive.length === 1) return alive[0];
      // Cycle targets in co-op so every pilot gets engaged fairly
      if (rotateBias) {
        return alive[this.boss.patternIndex % alive.length];
      }
      let best = alive[0];
      let bestD = Infinity;
      for (const p of alive) {
        const d = Math.hypot(p.x - this.boss.x, p.y - this.boss.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    }

    damageBoss(amount, knockX = 0, knockY = 0) {
      const b = this.boss;
      if (!b.alive) return false;
      const mult = b.shieldActive ? 0.35 : 1.0;
      const finalDmg = Math.max(1, Math.round(amount * mult));
      b.hp -= finalDmg;
      b.vx += knockX * (b.shieldActive ? 0.04 : 0.14);
      b.vy += knockY * (b.shieldActive ? 0.04 : 0.14);
      if (!b.phase2Triggered && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
        b.phase = 2;
        b.phase2Triggered = true;
        b.phase2Pending = true;
      }
      if (b.hp <= 0) {
        b.hp = 0;
        b.alive = false;
        b.telegraphs = [];
        b.spikeActive = false;
        b.shieldActive = false;
        b.gravityActive = false;
        return true; // killed!
      }
      return false;
    }

    buildSniperTelegraphs(aimAngle, duration, locked = false) {
      const b = this.boss;
      const enraged = b.phase >= 2;
      const spread = enraged ? 0.22 : 0.28;
      // Always include a direct center lance aimed straight at the player so standing still is punished!
      const angles = enraged
        ? [aimAngle - spread, aimAngle, aimAngle + spread]
        : [aimAngle, aimAngle - spread, aimAngle + spread].slice(0, 1);
      // Phase 1 fires a heavy central solar lance; Phase 2 unleashes the full 3-beam fan!
      const len = 1200;
      return angles.map((a, idx) => ({
        kind: 'line',
        x1: b.x,
        y1: b.y,
        x2: b.x + Math.cos(a) * len,
        y2: b.y + Math.sin(a) * len,
        width: (!enraged && idx === 0) ? 32 : 24,
        angle: a,
        locked,
        progress: 0,
        duration,
        colorInt: locked ? 0xff3b4e : 0xffaa33
      }));
    }

    buildPrismGridTelegraphs(axis, duration, anchorCoord = null) {
      const b = this.boss;
      const enraged = b.phase >= 2;
      const spacing = enraged ? 235 : 275;
      const limit = axis === 0 ? this.H : this.W;
      // Anchor one laser lane directly on the target so standing still is always punished, leaving clear safe corridors!
      const basePos = anchorCoord !== null ? clamp(anchorCoord, 120, limit - 120) : limit / 2;
      const coords = [basePos];
      for (let k = 1; k <= 3; k++) {
        if (basePos - k * spacing >= 110) coords.push(basePos - k * spacing);
        if (basePos + k * spacing <= limit - 110) coords.push(basePos + k * spacing);
      }
      const list = [];
      for (const pos of coords) {
        if (axis === 0) {
          list.push({
            kind: 'line',
            x1: 55,
            y1: pos,
            x2: this.W - 55,
            y2: pos,
            width: 32,
            angle: 0,
            locked: true,
            progress: 0,
            duration,
            colorInt: this.def.colorInt
          });
        } else {
          list.push({
            kind: 'line',
            x1: pos,
            y1: 55,
            x2: pos,
            y2: this.H - 55,
            width: 32,
            angle: Math.PI / 2,
            locked: true,
            progress: 0,
            duration,
            colorInt: this.def.colorInt
          });
        }
      }
      return list;
    }

    startNextPattern(players) {
      const b = this.boss;
      const target = this.pickTarget(players, true);
      const list = this.def.patterns || ['twin_laser', 'fan_volley', 'solar_spiral', 'meteor_rings'];
      const pat = list[b.patternIndex % list.length];
      b.patternIndex += 1;
      b.pattern = pat;
      b.state = 'windup';
      b.subStep = 0;
      b.subTimer = 0;
      b.spikeActive = false;
      b.shieldActive = false;
      b.gravityActive = false;
      b.wallBounced = false;
      b.telegraphs = [];

      const enraged = b.phase >= 2;
      const tx = target ? target.x : this.W / 2;
      const ty = target ? target.y : this.H / 2 + 220;
      const ang = Math.atan2(ty - b.y, tx - b.x);
      b.angle = ang;

      if (pat === 'twin_laser') {
        // Tracks player for 55% of windup, then locks solid for 45% (classic Archero-2 dodge!)
        b.stateTimer = enraged ? 1.12 : 1.24;
        b.subTimer = b.stateTimer; // total windup duration
        b.telegraphs = this.buildSniperTelegraphs(ang, b.stateTimer, false);
      } else if (pat === 'fan_volley') {
        b.state = 'active';
        b.subStep = 0; // staggered waves
        b.subTimer = 0.25;
        b.stateTimer = enraged ? 2.15 : 1.75;
      } else if (pat === 'solar_spiral') {
        b.state = 'active';
        b.stateTimer = enraged ? 3.1 : 2.7;
        b.spiralAngle = ang;
        b.subTimer = 0;
      } else if (pat === 'meteor_rings') {
        b.stateTimer = enraged ? 1.0 : 1.15;
        const count = this.def.id === 'boss_4' ? 5 : (enraged ? 4 : 3);
        const rad = 82;
        for (let i = 0; i < count; i++) {
          const mx = i === 0
            ? clamp(tx + (target ? target.vx * 0.36 : 0), 130, this.W - 130)
            : clamp(tx + Math.cos((i / count) * Math.PI * 2 + ang) * (155 + i * 28), 130, this.W - 130);
          const my = i === 0
            ? clamp(ty + (target ? target.vy * 0.36 : 0), 130, this.H - 130)
            : clamp(ty + Math.sin((i / count) * Math.PI * 2 + ang) * (155 + i * 28), 130, this.H - 130);
          b.telegraphs.push({
            kind: 'circle',
            x: mx,
            y: my,
            radius: rad,
            progress: 0,
            duration: b.stateTimer,
            colorInt: this.def.colorInt
          });
        }
      } else if (pat === 'triple_charge') {
        b.subStep = 0;
        this.prepareChargeLane(target);
      } else if (pat === 'blade_rush') {
        b.state = 'active';
        b.stateTimer = enraged ? 2.6 : 2.35;
        b.spikeActive = true;
        b.subTimer = 0.25;
      } else if (pat === 'shock_slam') {
        b.stateTimer = enraged ? 0.92 : 1.05;
        b.telegraphs.push({
          kind: 'circle',
          x: b.x,
          y: b.y,
          radius: 205,
          progress: 0,
          duration: b.stateTimer,
          colorInt: 0xff3b4e
        });
      } else if (pat === 'cross_sweep') {
        b.stateTimer = enraged ? 1.0 : 1.12;
        b.sweepAngle = ang + Math.PI / 4; // offset so player has safe quadrant
        b.sweepDir = (b.patternIndex % 2 === 0) ? 1 : -1;
        b.sweepReversed = false;
        b.sweepPauseTimer = 0;
        for (let k = 0; k < 4; k++) {
          const a = b.sweepAngle + (k * Math.PI) / 2;
          b.telegraphs.push({
            kind: 'line',
            x1: b.x,
            y1: b.y,
            x2: b.x + Math.cos(a) * 1100,
            y2: b.y + Math.sin(a) * 1100,
            width: 24,
            angle: a,
            locked: true,
            progress: 0,
            duration: b.stateTimer,
            colorInt: this.def.colorInt
          });
        }
      } else if (pat === 'prism_grid') {
        b.gridAxis = b.patternIndex % 2;
        b.subStep = 0; // Phase 2 fires both axes sequentially!
        b.stateTimer = enraged ? 0.92 : 1.08;
        b.telegraphs = this.buildPrismGridTelegraphs(b.gridAxis, b.stateTimer, b.gridAxis === 0 ? ty : tx);
      } else if (pat === 'aegis_bastion') {
        b.shieldActive = true;
        b.stateTimer = enraged ? 1.05 : 1.18;
        // Direct strike on player + tactical ring around boss!
        b.telegraphs.push({
          kind: 'circle',
          x: clamp(tx + (target ? target.vx * 0.25 : 0), 130, this.W - 130),
          y: clamp(ty + (target ? target.vy * 0.25 : 0), 130, this.H - 130),
          radius: 94,
          progress: 0,
          duration: b.stateTimer,
          colorInt: 0xff4757
        });
        const count = enraged ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const a = ang + (i * Math.PI * 2) / count + 0.3;
          b.telegraphs.push({
            kind: 'circle',
            x: clamp(b.x + Math.cos(a) * 255, 130, this.W - 130),
            y: clamp(b.y + Math.sin(a) * 255, 130, this.H - 130),
            radius: 86,
            progress: 0,
            duration: b.stateTimer,
            colorInt: this.def.colorInt
          });
        }
      } else if (pat === 'gravity_well') {
        // Iconic Donut Safe-Band! Gently pulls players inward while inner core + target ring + outer ring detonate!
        b.gravityActive = true;
        b.stateTimer = enraged ? 1.30 : 1.44;
        b.telegraphs.push({
          kind: 'circle',
          x: b.x,
          y: b.y,
          radius: 180,
          progress: 0,
          duration: b.stateTimer,
          colorInt: 0xd64cff
        });
        b.telegraphs.push({
          kind: 'circle',
          x: clamp(tx, 130, this.W - 130),
          y: clamp(ty, 130, this.H - 130),
          radius: 98,
          progress: 0,
          duration: b.stateTimer,
          colorInt: 0xff4757
        });
        const outerCount = enraged ? 6 : 5;
        for (let i = 0; i < outerCount; i++) {
          const a = ang + (i * Math.PI * 2) / outerCount;
          b.telegraphs.push({
            kind: 'circle',
            x: clamp(b.x + Math.cos(a) * 395, 130, this.W - 130),
            y: clamp(b.y + Math.sin(a) * 395, 130, this.H - 130),
            radius: 95,
            progress: 0,
            duration: b.stateTimer,
            colorInt: 0x5ef2ff
          });
        }
      }
    }

    prepareChargeLane(target) {
      const b = this.boss;
      const enraged = b.phase >= 2;
      const tx = target ? target.x : this.W / 2;
      const ty = target ? target.y : this.H / 2;
      const ang = Math.atan2(ty - b.y, tx - b.x);
      b.angle = ang;
      b.chargeDirX = Math.cos(ang);
      b.chargeDirY = Math.sin(ang);
      b.wallBounced = false;
      b.state = 'windup';
      b.stateTimer = enraged ? 0.72 : 0.85;
      b.telegraphs = [{
        kind: 'charge',
        x1: b.x,
        y1: b.y,
        x2: clamp(b.x + b.chargeDirX * 620, 75, this.W - 75),
        y2: clamp(b.y + b.chargeDirY * 620, 75, this.H - 75),
        width: b.radius * 2 + 10,
        angle: ang,
        locked: true,
        progress: 0,
        duration: b.stateTimer,
        colorInt: 0xff3b4e
      }];
    }

    update(dt, nowMs, players, callbacks) {
      const b = this.boss;
      if (!b.alive) return;

      // Trigger dramatic Phase 2 Overdrive shift!
      if (b.phase2Pending) {
        b.phase2Pending = false;
        b.pattern = 'phase_shift';
        b.state = 'phase_shift';
        b.stateTimer = 0.88;
        b.telegraphs = [];
        b.spikeActive = false;
        b.shieldActive = false;
        b.gravityActive = false;
        b.vx *= 0.2;
        b.vy *= 0.2;
        if (callbacks.onPhase2) {
          callbacks.onPhase2({ x: Math.round(b.x), y: Math.round(b.y), name: b.name, colorInt: b.colorInt });
        } else if (callbacks.pushEvent) {
          callbacks.pushEvent({
            type: 'spBossPhase2',
            x: Math.round(b.x),
            y: Math.round(b.y),
            name: b.name,
            colorInt: b.colorInt
          });
        }
        // Gentle non-lethal pushback pulse so melee pilots get space to read Phase 2
        if (callbacks.pullPlayer) {
          for (const p of players) {
            if (!p || !p.alive) continue;
            const dx = p.x - b.x;
            const dy = p.y - b.y;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d < 320) {
              callbacks.pullPlayer(p, (dx / d) * 320, (dy / d) * 320);
            }
          }
        }
        return;
      }

      const target = this.pickTarget(players, false);

      // Update telegraph progress bars
      for (const tg of b.telegraphs) {
        tg.progress = clamp(tg.progress + dt / Math.max(0.05, tg.duration), 0, 1);
      }

      // Gravity well pull (Void Emperor signature!)
      if (b.gravityActive && callbacks.pullPlayer) {
        const pullStr = b.phase >= 2 ? 158 : 132;
        for (const p of players) {
          if (!p || !p.alive) continue;
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d > 90 && d < 660) {
            callbacks.pullPlayer(p, (dx / d) * pullStr * dt, (dy / d) * pullStr * dt);
          }
        }
      }

      // Boss movement
      const isCharging = b.pattern === 'triple_charge' && b.state === 'active';
      const isLockedStationary =
        b.state === 'phase_shift' ||
        b.state === 'windup' ||
        b.pattern === 'cross_sweep' ||
        b.pattern === 'gravity_well';

      if (!isCharging && !isLockedStationary && target) {
        const dx = target.x - b.x;
        const dy = target.y - b.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const speedMult = b.pattern === 'blade_rush' ? 1.28 : (b.state === 'recover' ? 0.35 : 1.0);
        const spd = this.def.moveSpeed * speedMult;
        const preferDist = this.def.id === 'boss_1' ? 370 : (b.pattern === 'blade_rush' ? 15 : 220);
        let dirX = dx / dist;
        let dirY = dy / dist;
        if (dist < preferDist * 0.72) {
          dirX = -dirX * 0.45;
          dirY = -dirY * 0.45;
        } else if (dist < preferDist) {
          const px = -dirY;
          const py = dirX;
          dirX = px * 0.65;
          dirY = py * 0.65;
        }
        b.vx += dirX * spd * dt * 4.5;
        b.vy += dirY * spd * dt * 4.5;
        b.angle = Math.atan2(dy, dx);
      } else if (isCharging) {
        const chargeSpd = b.phase >= 2 ? 850 : 770;
        b.vx = b.chargeDirX * chargeSpd;
        b.vy = b.chargeDirY * chargeSpd;
      }

      if (!isCharging) {
        b.vx *= Math.pow(0.86, dt * 60);
        b.vy *= Math.pow(0.86, dt * 60);
      }

      const prevX = b.x;
      const prevY = b.y;
      const minB = b.radius + 52;
      const maxX = this.W - b.radius - 52;
      const maxY = this.H - b.radius - 52;
      b.x = clamp(b.x + b.vx * dt, minB, maxX);
      b.y = clamp(b.y + b.vy * dt, minB, maxY);

      // Wall-bounce spark shockwave during Crimson Charger's ram!
      if (isCharging && !b.wallBounced && (b.x <= minB + 1 || b.x >= maxX - 1 || b.y <= minB + 1 || b.y >= maxY - 1)) {
        b.wallBounced = true;
        if (b.x <= minB + 1 || b.x >= maxX - 1) b.chargeDirX *= -0.75;
        if (b.y <= minB + 1 || b.y >= maxY - 1) b.chargeDirY *= -0.75;
        b.angle = Math.atan2(b.chargeDirY, b.chargeDirX);
        b.stateTimer = Math.min(b.stateTimer, 0.22);
        callbacks.pushEvent({
          type: 'novaPulse',
          x: Math.round(b.x),
          y: Math.round(b.y),
          radius: 130,
          colorInt: this.def.colorInt
        });
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6 + b.angle;
          callbacks.spawnProjectile({
            x: b.x + Math.cos(a) * (b.radius + 4),
            y: b.y + Math.sin(a) * (b.radius + 4),
            angle: a,
            speed: 280,
            radius: 6,
            damage: this.dmg(this.def.orbDamage),
            colorInt: this.def.colorInt,
            sourceName: b.name,
            maxLife: 1.7
          });
        }
      }

      // Keep anchored windup telegraphs synced
      if (b.state === 'windup' && b.pattern === 'shock_slam' && b.telegraphs[0]) {
        b.telegraphs[0].x = b.x;
        b.telegraphs[0].y = b.y;
      }

      // Archero-2 Sniper tracking (tracks for first 55%, then freezes lock for final 45%!)
      if (b.state === 'windup' && b.pattern === 'twin_laser' && b.telegraphs.length > 0) {
        const prog = b.telegraphs[0].progress;
        if (prog < 0.55 && target) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          let diff = desired - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.angle += diff * Math.min(1, dt * 6.5);
          const updated = this.buildSniperTelegraphs(b.angle, b.subTimer || 1.2, false);
          for (let i = 0; i < updated.length; i++) updated[i].progress = prog;
          b.telegraphs = updated;
        } else if (!b.telegraphs[0].locked) {
          for (const tg of b.telegraphs) {
            tg.locked = true;
            tg.colorInt = 0xff3b4e;
          }
        }
      }

      // Balanced collision damage against players (0.75s hit-protection prevents double ticks)
      const hitRad = b.radius + (b.spikeActive ? 26 : 0) + this.CONFIG.SHIP.RADIUS;
      for (const p of players) {
        if (!p || !p.alive) continue;
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d <= hitRad) {
          const lastHit = b.lastContactByPlayer.get(p.id) || -99999;
          if (nowMs - lastHit >= 750) {
            b.lastContactByPlayer.set(p.id, nowMs);
            const nx = (p.x - b.x) / Math.max(1, d);
            const ny = (p.y - b.y) / Math.max(1, d);
            const rawContact = isCharging
              ? (this.def.chargeDamage || Math.round(this.def.contactDamage * 1.25))
              : this.def.contactDamage;
            const cDmg = this.dmg(rawContact);
            callbacks.damagePlayer(
              p,
              cDmg,
              nx * (isCharging ? 390 : 250),
              ny * (isCharging ? 390 : 250),
              `Crushed by ${b.name}`
            );
          }
        }
      }

      // State machine timer
      b.stateTimer -= dt;

      if (b.pattern === 'intro' || b.state === 'phase_shift' || b.state === 'recover') {
        if (b.stateTimer <= 0) this.startNextPattern(players);
        return;
      }

      if (b.pattern === 'twin_laser') {
        if (b.state === 'windup' && b.stateTimer <= 0) {
          for (const tg of b.telegraphs) {
            callbacks.fireBeam({
              x1: tg.x1, y1: tg.y1, x2: tg.x2, y2: tg.y2,
              width: tg.width, damage: this.dmg(this.def.laserDamage),
              colorInt: this.def.colorInt, sourceName: b.name
            });
          }
          b.telegraphs = [];
          b.state = 'recover';
          b.stateTimer = b.phase >= 2 ? 0.78 : 0.98;
        }
        return;
      }

      if (b.pattern === 'fan_volley') {
        b.subTimer -= dt;
        const maxWaves = b.phase >= 2 ? 4 : 3;
        if (b.subTimer <= 0 && b.subStep < maxWaves) {
          b.subTimer = b.phase >= 2 ? 0.38 : 0.44;
          const projSpd = b.phase >= 2 ? 390 : 345;
          // Lead target slightly so pure circle-strafe still requires micro-dodging!
          let aimX = target ? target.x : this.W / 2;
          let aimY = target ? target.y : this.H / 2;
          if (target) {
            const leadT = Math.min(0.45, Math.hypot(target.x - b.x, target.y - b.y) / projSpd);
            aimX += (target.vx || 0) * leadT * 0.65;
            aimY += (target.vy || 0) * leadT * 0.65;
          }
          const aim = Math.atan2(aimY - b.y, aimX - b.x);
          b.angle = aim;
          const isEven = b.subStep % 2 === 0;
          const pellets = isEven ? 5 : 4;
          const spread = isEven ? 0.74 : 0.62;
          for (let i = 0; i < pellets; i++) {
            const frac = pellets > 1 ? (i / (pellets - 1) - 0.5) : 0;
            const a = aim + frac * spread;
            callbacks.spawnProjectile({
              x: b.x + Math.cos(a) * (b.radius + 8),
              y: b.y + Math.sin(a) * (b.radius + 8),
              angle: a,
              speed: projSpd,
              radius: 7,
              damage: this.dmg(this.def.orbDamage),
              colorInt: this.def.colorInt,
              sourceName: b.name,
              maxLife: 2.8
            });
          }
          b.subStep += 1;
        }
        if (b.stateTimer <= 0) {
          b.state = 'recover';
          b.stateTimer = 0.92;
        }
        return;
      }

      if (b.pattern === 'solar_spiral') {
        b.subTimer -= dt;
        const interval = b.phase >= 2 ? 0.24 : 0.30;
        if (b.subTimer <= 0) {
          b.subTimer = interval;
          const arms = b.phase >= 2 ? 6 : 5;
          for (let i = 0; i < arms; i++) {
            const a = b.spiralAngle + (i * Math.PI * 2) / arms;
            callbacks.spawnProjectile({
              x: b.x + Math.cos(a) * (b.radius + 6),
              y: b.y + Math.sin(a) * (b.radius + 6),
              angle: a,
              speed: b.phase >= 2 ? 270 : 238,
              radius: 7,
              damage: this.dmg(this.def.orbDamage),
              colorInt: this.def.colorInt,
              sourceName: b.name,
              maxLife: 3.4
            });
          }
          // Phase 2 counter-rotating inner pulse
          if (b.phase >= 2 && b.subStep % 2 === 0) {
            for (let i = 0; i < 4; i++) {
              const a = -b.spiralAngle * 1.1 + (i * Math.PI) / 2;
              callbacks.spawnProjectile({
                x: b.x + Math.cos(a) * (b.radius + 6),
                y: b.y + Math.sin(a) * (b.radius + 6),
                angle: a,
                speed: 225,
                radius: 6,
                damage: this.dmg(this.def.orbDamage),
                colorInt: 0xffd23f,
                sourceName: b.name,
                maxLife: 3.4
              });
            }
          }
          b.subStep += 1;
          b.spiralAngle += 0.25;
        }
        if (b.stateTimer <= 0) {
          b.state = 'recover';
          b.stateTimer = 1.25;
        }
        return;
      }

      if (b.pattern === 'meteor_rings' || b.pattern === 'aegis_bastion' || b.pattern === 'gravity_well') {
        if (b.state === 'windup' && b.stateTimer <= 0) {
          for (const tg of b.telegraphs) {
            callbacks.detonateCircle({
              x: tg.x, y: tg.y, radius: tg.radius,
              damage: this.dmg(this.def.meteorDamage),
              colorInt: tg.colorInt || this.def.colorInt, sourceName: b.name
            });
          }
          if (b.pattern === 'aegis_bastion') {
            const orbs = b.phase >= 2 ? 12 : 10;
            for (let i = 0; i < orbs; i++) {
              const a = (i * Math.PI * 2) / orbs + b.angle;
              callbacks.spawnProjectile({
                x: b.x + Math.cos(a) * (b.radius + 6),
                y: b.y + Math.sin(a) * (b.radius + 6),
                angle: a,
                speed: 295,
                radius: 6,
                damage: this.dmg(this.def.orbDamage),
                colorInt: this.def.colorInt,
                sourceName: b.name,
                maxLife: 2.6
              });
            }
            b.shieldActive = false;
          }
          if (b.pattern === 'gravity_well') {
            b.gravityActive = false;
          }
          b.telegraphs = [];
          b.state = 'recover';
          b.stateTimer = b.pattern === 'aegis_bastion' ? 1.55 : (b.phase >= 2 ? 1.05 : 1.3);
        }
        return;
      }

      if (b.pattern === 'prism_grid') {
        if (b.state === 'windup' && b.stateTimer <= 0) {
          for (const tg of b.telegraphs) {
            callbacks.fireBeam({
              x1: tg.x1, y1: tg.y1, x2: tg.x2, y2: tg.y2,
              width: tg.width, damage: this.dmg(this.def.laserDamage),
              colorInt: this.def.colorInt, sourceName: b.name
            });
          }
          b.telegraphs = [];
          // Phase 2 fires the perpendicular corridor grid right after!
          if (b.phase >= 2 && b.subStep === 0) {
            b.subStep = 1;
            b.gridAxis = b.gridAxis === 0 ? 1 : 0;
            b.stateTimer = 0.88;
            const anchor = target ? (b.gridAxis === 0 ? target.y : target.x) : null;
            b.telegraphs = this.buildPrismGridTelegraphs(b.gridAxis, b.stateTimer, anchor);
          } else {
            b.state = 'recover';
            b.stateTimer = 1.0;
          }
        }
        return;
      }

      if (b.pattern === 'triple_charge') {
        if (b.state === 'windup' && b.stateTimer <= 0) {
          b.telegraphs = [];
          b.state = 'active';
          b.stateTimer = 0.64;
          callbacks.pushEvent({
            type: 'dashBurst',
            x: Math.round(b.x),
            y: Math.round(b.y),
            dx: b.chargeDirX,
            dy: b.chargeDirY,
            colorInt: this.def.colorInt
          });
        } else if (b.state === 'active' && b.stateTimer <= 0) {
          b.vx *= 0.22;
          b.vy *= 0.22;
          if (!b.wallBounced) {
            const count = 8;
            for (let i = 0; i < count; i++) {
              const a = (i * Math.PI * 2) / count + b.angle;
              callbacks.spawnProjectile({
                x: b.x + Math.cos(a) * (b.radius + 4),
                y: b.y + Math.sin(a) * (b.radius + 4),
                angle: a,
                speed: 285,
                radius: 6,
                damage: this.dmg(this.def.orbDamage),
                colorInt: this.def.colorInt,
                sourceName: b.name,
                maxLife: 1.85
              });
            }
          }
          b.subStep += 1;
          const totalCharges = this.def.id === 'boss_3' ? (b.phase >= 2 ? 2 : 1) : (b.phase >= 2 ? 3 : 2);
          if (b.subStep < totalCharges) {
            this.prepareChargeLane(target);
          } else {
            b.state = 'recover';
            b.stateTimer = 1.5; // Generous overheat punish window!
          }
        }
        return;
      }

      if (b.pattern === 'blade_rush') {
        b.subTimer -= dt;
        if (b.subTimer <= 0) {
          b.subTimer = 0.56;
          for (let i = 0; i < 6; i++) {
            const a = b.angle + (i * Math.PI * 2) / 6;
            callbacks.spawnProjectile({
              x: b.x + Math.cos(a) * (b.radius + 10),
              y: b.y + Math.sin(a) * (b.radius + 10),
              angle: a,
              speed: 245,
              radius: 6,
              damage: this.dmg(this.def.orbDamage),
              colorInt: this.def.colorInt,
              sourceName: b.name,
              maxLife: 1.55
            });
          }
        }
        if (b.stateTimer <= 0) {
          b.spikeActive = false;
          b.state = 'recover';
          b.stateTimer = 1.45;
        }
        return;
      }

      if (b.pattern === 'shock_slam') {
        if (b.state === 'windup' && b.stateTimer <= 0) {
          const tg = b.telegraphs[0];
          callbacks.detonateCircle({
            x: b.x, y: b.y, radius: tg ? tg.radius : 205,
            damage: this.dmg(this.def.meteorDamage),
            colorInt: this.def.colorInt, sourceName: b.name
          });
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI * 2) / 10;
            callbacks.spawnProjectile({
              x: b.x + Math.cos(a) * (b.radius + 8),
              y: b.y + Math.sin(a) * (b.radius + 8),
              angle: a,
              speed: 290,
              radius: 6,
              damage: this.dmg(this.def.orbDamage),
              colorInt: this.def.colorInt,
              sourceName: b.name,
              maxLife: 2.1
            });
          }
          b.telegraphs = [];
          b.state = 'recover';
          b.stateTimer = 1.35;
        }
        return;
      }

      if (b.pattern === 'cross_sweep') {
        if (b.state === 'windup' && b.stateTimer <= 0) {
          b.telegraphs = [];
          b.state = 'active';
          b.stateTimer = b.phase >= 2 ? 2.8 : 2.2;
          b.subTimer = 0;
        } else if (b.state === 'active') {
          // Phase 2 mid-sweep direction reversal (with brief 0.35s fair warning pause!)
          if (b.phase >= 2 && !b.sweepReversed && b.stateTimer <= 1.35) {
            b.sweepReversed = true;
            b.sweepDir *= -1;
            b.sweepPauseTimer = 0.35;
            callbacks.pushEvent({
              type: 'novaPulse',
              x: Math.round(b.x),
              y: Math.round(b.y),
              radius: 120,
              colorInt: 0xffffff
            });
          }
          if (b.sweepPauseTimer > 0) {
            b.sweepPauseTimer -= dt;
          } else {
            const rotSpeed = (b.phase >= 2 ? 0.74 : 0.60) * b.sweepDir;
            b.sweepAngle += rotSpeed * dt;
            b.subTimer -= dt;
            if (b.subTimer <= 0) {
              b.subTimer = 0.22;
              for (let k = 0; k < 4; k++) {
                const a = b.sweepAngle + (k * Math.PI) / 2;
                callbacks.fireBeam({
                  x1: b.x, y1: b.y,
                  x2: b.x + Math.cos(a) * 1100,
                  y2: b.y + Math.sin(a) * 1100,
                  width: 20,
                  damage: Math.round(this.dmg(this.def.laserDamage) * 0.52),
                  colorInt: this.def.colorInt,
                  sourceName: b.name
                });
              }
            }
          }
          if (b.stateTimer <= 0) {
            b.state = 'recover';
            b.stateTimer = 1.4;
          }
        }
      }
    }

    getSnapshot() {
      const b = this.boss;
      const patternLabel = b.state === 'recover'
        ? 'OPENING — STRIKE!'
        : (b.state === 'phase_shift'
          ? 'PHASE 2 OVERDRIVE!'
          : (PATTERN_LABELS[b.pattern] || 'COMBAT'));
      return {
        id: b.id,
        bossId: b.bossId,
        name: b.name,
        role: b.role,
        alive: b.alive,
        x: Math.round(b.x),
        y: Math.round(b.y),
        angle: Number(b.angle.toFixed(3)),
        radius: b.radius,
        hp: Math.round(b.hp),
        maxHp: b.maxHp,
        color: b.color,
        colorInt: b.colorInt,
        accentColor: b.accentColor,
        phase: b.phase,
        pattern: b.pattern,
        patternLabel,
        state: b.state,
        spikeActive: b.spikeActive,
        shieldActive: b.shieldActive,
        gravityActive: b.gravityActive,
        coopCount: this.coopCount,
        telegraphs: b.telegraphs.map((tg) => ({
          kind: tg.kind,
          x: tg.x !== undefined ? Math.round(tg.x) : undefined,
          y: tg.y !== undefined ? Math.round(tg.y) : undefined,
          x1: tg.x1 !== undefined ? Math.round(tg.x1) : undefined,
          y1: tg.y1 !== undefined ? Math.round(tg.y1) : undefined,
          x2: tg.x2 !== undefined ? Math.round(tg.x2) : undefined,
          y2: tg.y2 !== undefined ? Math.round(tg.y2) : undefined,
          radius: tg.radius,
          width: tg.width,
          angle: tg.angle,
          locked: Boolean(tg.locked),
          progress: Number((tg.progress || 0).toFixed(2)),
          colorInt: tg.colorInt
        }))
      };
    }
  }

  KosmoBossEngine.distPointToSegment = distPointToSegment;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KosmoBossEngine;
  } else {
    root.KosmoBossEngine = KosmoBossEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
