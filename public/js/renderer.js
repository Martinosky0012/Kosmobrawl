(function () {
  const STAR_TINTS = [0xffffff, 0xd8ecff, 0xffe9bd, 0xc3d5ff, 0xffd1c1];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  class KosmoRenderer {
    constructor(CONFIG) {
      this.CONFIG = CONFIG;
      this.app = null;
      this.atlas = null;

      this.camera = {
        x: CONFIG.WORLD.WIDTH / 2,
        y: CONFIG.WORLD.HEIGHT / 2,
        shake: 0
      };

      this.worldWidth = CONFIG.WORLD.WIDTH;
      this.worldHeight = CONFIG.WORLD.HEIGHT;
      this.currentThemeId = null;
      this.sectorBgSprite = null;

      this.layers = {};
      this.starLayers = [];
      this.nebulaSprites = [];

      this.shipNodes = new Map();
      this.mineralNodes = new Map();
      this.asteroidNodes = new Map();
      this.projectileNodes = new Map();
      this.enemyNodes = new Map();
      this.anomalyNodes = new Map();
      this.dropNodes = new Map();
      this.portalNodes = new Map();
      this.stationNode = null;
      this.bossNode = null;

      this.particles = [];
      this.beams = [];
      this.lightnings = [];
      this.novas = [];
      this.floatingTexts = [];
      this.hoveredTarget = null;
      this.hoverGraphic = null;
      this.telegraphGraphic = null;
      this.vfxGraphic = null;
      this.magnetGraphic = null;
      this.compassGraphic = null;
      this.elapsed = 0;
    }

    async init(mountEl) {
      if (PIXI.TextureStyle && PIXI.TextureStyle.defaultOptions) {
        PIXI.TextureStyle.defaultOptions.scaleMode = 'nearest';
      }

      this.app = new PIXI.Application();
      await this.app.init({
        resizeTo: window,
        backgroundColor: 0x040509,
        antialias: false,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true
      });

      mountEl.appendChild(this.app.canvas);
      this.atlas = window.KosmoSprites.createSpriteAtlas(this.CONFIG);
      if (window.KosmoSprites.loadCustomSprites) {
        await window.KosmoSprites.loadCustomSprites(this.atlas, this.CONFIG);
      }

      // Build scene hierarchy
      this.bgContainer = new PIXI.Container();
      this.worldContainer = new PIXI.Container();

      this.layers.grid = new PIXI.Container();
      this.layers.stationPortals = new PIXI.Container();
      this.layers.minerals = new PIXI.Container();
      this.layers.drops = new PIXI.Container();
      this.layers.asteroids = new PIXI.Container();
      this.layers.particlesBack = new PIXI.Container();
      this.layers.projectiles = new PIXI.Container();
      this.layers.enemies = new PIXI.Container();
      this.layers.ships = new PIXI.Container();
      this.layers.particlesFront = new PIXI.Container();
      this.layers.overlay = new PIXI.Container();

      this.worldContainer.addChild(
        this.layers.grid,
        this.layers.stationPortals,
        this.layers.minerals,
        this.layers.drops,
        this.layers.asteroids,
        this.layers.particlesBack,
        this.layers.projectiles,
        this.layers.enemies,
        this.layers.ships,
        this.layers.particlesFront,
        this.layers.overlay
      );

      this.app.stage.addChild(this.bgContainer, this.worldContainer);

      this.sectorBgSprite = new PIXI.Sprite(PIXI.Texture.EMPTY);
      this.sectorBgSprite.anchor.set(0.5);
      this.sectorBgSprite.visible = false;
      this.bgContainer.addChild(this.sectorBgSprite);

      this.buildStarfield();
      this.buildWorldGrid(this.worldWidth, this.worldHeight, 0xff4757);

      this.magnetGraphic = new PIXI.Graphics();
      this.layers.particlesBack.addChild(this.magnetGraphic);

      this.telegraphGraphic = new PIXI.Graphics();
      this.layers.particlesBack.addChild(this.telegraphGraphic);

      this.vfxGraphic = new PIXI.Graphics();
      this.vfxGraphic.blendMode = 'add';
      this.layers.particlesFront.addChild(this.vfxGraphic);

      this.compassGraphic = new PIXI.Graphics();
      this.layers.overlay.addChild(this.compassGraphic);

      this.hoverGraphic = new PIXI.Graphics();
      this.layers.overlay.addChild(this.hoverGraphic);
    }

    buildStarfield() {
      // Very dark subtle cosmic nebula clouds so deep space has atmosphere while staying pitch dark
      const nebulaColors = [0x1c284f, 0x2c1b47, 0x13333d, 0x331c29];
      for (let i = 0; i < 10; i++) {
        const s = new PIXI.Sprite(this.atlas.glow);
        s.anchor.set(0.5);
        s.tint = nebulaColors[i % nebulaColors.length];
        s.alpha = 0.09;
        s.blendMode = 'add';
        const scale = 6 + Math.random() * 9;
        s.scale.set(scale);
        this.bgContainer.addChild(s);
        this.nebulaSprites.push({
          sprite: s,
          wx: Math.random() * 2400,
          wy: Math.random() * 2400,
          parallax: 0.06
        });
      }

      // 3 Parallax layers of crisp pixel-art stars
      const specs = [
        { count: 140, parallax: 0.12, tile: 1800, types: ['dot'], scaleRange: [1, 1.4], alphaRange: [0.35, 0.7] },
        { count: 90, parallax: 0.28, tile: 1800, types: ['dot', 'cross'], scaleRange: [1, 1.6], alphaRange: [0.5, 0.9] },
        { count: 42, parallax: 0.52, tile: 1800, types: ['cross', 'diamond'], scaleRange: [1.1, 1.8], alphaRange: [0.65, 1.0] }
      ];

      for (const spec of specs) {
        const layer = { parallax: spec.parallax, tile: spec.tile, items: [] };
        for (let i = 0; i < spec.count; i++) {
          const typeKey = spec.types[Math.floor(Math.random() * spec.types.length)];
          const sprite = new PIXI.Sprite(this.atlas.stars[typeKey]);
          sprite.anchor.set(0.5);
          sprite.tint = STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)];
          const sc = lerp(spec.scaleRange[0], spec.scaleRange[1], Math.random());
          sprite.scale.set(sc);
          const baseAlpha = lerp(spec.alphaRange[0], spec.alphaRange[1], Math.random());
          sprite.alpha = baseAlpha;
          this.bgContainer.addChild(sprite);

          // Give larger pixel stars a subtle additive glow halo
          let halo = null;
          if (typeKey === 'diamond') {
            halo = new PIXI.Sprite(this.atlas.glow);
            halo.anchor.set(0.5);
            halo.tint = sprite.tint;
            halo.blendMode = 'add';
            halo.scale.set(0.32 * sc);
            halo.alpha = 0.22;
            this.bgContainer.addChild(halo);
          }

          layer.items.push({
            sprite,
            halo,
            ox: Math.random() * spec.tile,
            oy: Math.random() * spec.tile,
            baseAlpha,
            twinkleSpeed: 1.2 + Math.random() * 3.2,
            phase: Math.random() * Math.PI * 2
          });
        }
        this.starLayers.push(layer);
      }
    }

    setSectorTheme(themeId, worldW = this.CONFIG.WORLD.WIDTH, worldH = this.CONFIG.WORLD.HEIGHT, borderColor = 0xff4757) {
      if (this.worldWidth !== worldW || this.worldHeight !== worldH || this.lastBorderColor !== borderColor) {
        this.worldWidth = worldW;
        this.worldHeight = worldH;
        this.buildWorldGrid(worldW, worldH, borderColor);
      }

      if (this.currentThemeId === themeId) return;
      this.currentThemeId = themeId;

      if (!themeId || !window.KosmoBackdrops) {
        this.sectorBgSprite.visible = false;
        for (const n of this.nebulaSprites) n.sprite.visible = true;
        return;
      }

      const tex = window.KosmoBackdrops.getSectorTexture(themeId);
      if (tex) {
        this.sectorBgSprite.texture = tex;
        this.sectorBgSprite.visible = true;
        this.sectorBgSprite.alpha = 0.94;
        // Let the rich sector backdrop shine cleanly behind the pixel stars
        for (const n of this.nebulaSprites) n.sprite.visible = false;
      } else {
        this.sectorBgSprite.visible = false;
        for (const n of this.nebulaSprites) n.sprite.visible = true;
      }
    }

    clearWorldEntities() {
      const clearMap = (map, layer) => {
        for (const node of map.values()) {
          if (node.container && node.container.parent === layer) {
            layer.removeChild(node.container);
          }
          if (node.container) node.container.destroy({ children: true });
        }
        map.clear();
      };
      clearMap(this.shipNodes, this.layers.ships);
      clearMap(this.mineralNodes, this.layers.minerals);
      clearMap(this.asteroidNodes, this.layers.asteroids);
      clearMap(this.projectileNodes, this.layers.projectiles);
      clearMap(this.enemyNodes, this.layers.enemies);
      clearMap(this.anomalyNodes, this.layers.enemies);
      clearMap(this.dropNodes, this.layers.drops);
      clearMap(this.portalNodes, this.layers.stationPortals);

      if (this.stationNode) {
        this.layers.stationPortals.removeChild(this.stationNode.container);
        this.stationNode.container.destroy({ children: true });
        this.stationNode = null;
      }
      if (this.bossNode) {
        this.layers.enemies.removeChild(this.bossNode.container);
        this.bossNode.container.destroy({ children: true });
        this.bossNode = null;
      }
      this.hoveredTarget = null;
      if (this.magnetGraphic) this.magnetGraphic.clear();
      if (this.telegraphGraphic) this.telegraphGraphic.clear();
      if (this.compassGraphic) this.compassGraphic.clear();
      if (this.hoverGraphic) this.hoverGraphic.clear();
    }

    buildWorldGrid(W = this.worldWidth, H = this.worldHeight, borderColor = 0xff4757) {
      this.lastBorderColor = borderColor;
      while (this.layers.grid.children.length > 0) {
        const child = this.layers.grid.removeChildAt(0);
        child.destroy();
      }
      const g = new PIXI.Graphics();

      // Ultra-subtle dark sector grid lines
      const step = 240;
      for (let x = step; x < W; x += step) {
        g.moveTo(x, 0).lineTo(x, H);
      }
      for (let y = step; y < H; y += step) {
        g.moveTo(0, y).lineTo(W, y);
      }
      g.stroke({ width: 1, color: 0x161d31, alpha: 0.36 });

      // Glowing sector border
      g.rect(0, 0, W, H).stroke({ width: 4, color: borderColor, alpha: 0.72 });
      g.rect(-10, -10, W + 20, H + 20).stroke({ width: 2, color: borderColor, alpha: 0.25 });

      this.layers.grid.addChild(g);
    }

    screenToWorld(sx, sy) {
      return {
        x: sx - this.worldContainer.x,
        y: sy - this.worldContainer.y
      };
    }

    addShake(amount) {
      this.camera.shake = Math.min(24, this.camera.shake + amount);
    }

    spawnParticle(opts) {
      const sprite = new PIXI.Sprite(opts.glow ? this.atlas.glow : this.atlas.pixel);
      sprite.anchor.set(0.5);
      sprite.x = opts.x;
      sprite.y = opts.y;
      sprite.tint = opts.color !== undefined ? opts.color : 0xffffff;
      sprite.alpha = opts.alpha !== undefined ? opts.alpha : 1;
      sprite.scale.set(opts.scale || 1);
      if (opts.add !== false) sprite.blendMode = 'add';

      const container = opts.back ? this.layers.particlesBack : this.layers.particlesFront;
      container.addChild(sprite);

      this.particles.push({
        sprite,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        drag: opts.drag || 0.94,
        life: 0,
        maxLife: opts.life || 0.45,
        startScale: opts.scale || 1,
        endScale: opts.endScale !== undefined ? opts.endScale : 0.05,
        startAlpha: sprite.alpha
      });
    }

    spawnRing(x, y, color, maxScale = 2.4, life = 0.38) {
      const sprite = new PIXI.Sprite(this.atlas.ring);
      sprite.anchor.set(0.5);
      sprite.x = x;
      sprite.y = y;
      sprite.tint = color;
      sprite.blendMode = 'add';
      sprite.alpha = 0.85;
      sprite.scale.set(0.15);
      this.layers.particlesFront.addChild(sprite);

      this.particles.push({
        sprite,
        vx: 0,
        vy: 0,
        drag: 1,
        life: 0,
        maxLife: life,
        startScale: 0.15,
        endScale: maxScale,
        startAlpha: 0.85
      });
    }

    spawnFloatingText(x, y, text, color = '#ffffff') {
      const style = new PIXI.TextStyle({
        fontFamily: '"Silkscreen", "Chakra Petch", monospace',
        fontSize: 13,
        fontWeight: 'bold',
        fill: color,
        stroke: { color: '#040509', width: 4 }
      });
      const t = new PIXI.Text({ text, style });
      t.anchor.set(0.5);
      t.x = x;
      t.y = y;
      this.layers.overlay.addChild(t);

      this.floatingTexts.push({
        sprite: t,
        vy: -42,
        life: 0,
        maxLife: 1.05
      });
    }

    handleServerEvents(events, selfId) {
      if (!events || !events.length) return;

      for (const ev of events) {
        if (ev.type === 'pickup') {
          const def = this.CONFIG.MINERALS[ev.mineralType];
          const col = def ? def.colorInt : 0xffd23f;
          for (let i = 0; i < 10; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 40 + Math.random() * 110;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: col,
              scale: 1 + Math.random() * 1.1,
              life: 0.38 + Math.random() * 0.25
            });
          }
          if (ev.playerId === selfId) {
            this.spawnFloatingText(ev.x, ev.y - 16, `+₵${ev.value} ${def ? def.name.toUpperCase() : ''}`, def ? def.color : '#ffd23f');
          }
        } else if (ev.type === 'shoot') {
          this.spawnParticle({
            x: ev.x,
            y: ev.y,
            color: ev.colorInt,
            glow: true,
            scale: 0.48,
            endScale: 0.05,
            life: 0.14
          });
        } else if (ev.type === 'hit') {
          for (let i = 0; i < 7; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 50 + Math.random() * 140;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: ev.colorInt,
              scale: 0.9 + Math.random() * 0.9,
              life: 0.26 + Math.random() * 0.16
            });
          }
          if (ev.splashRadius > 0) {
            this.spawnRing(ev.x, ev.y, ev.colorInt, (ev.splashRadius * 2) / 60, 0.35);
          }
        } else if (ev.type === 'asteroidDrain') {
          for (let i = 0; i < 18; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 180;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 2 === 0 ? 0xff4757 : 0xffd23f,
              scale: 1.2 + Math.random(),
              life: 0.45 + Math.random() * 0.25
            });
          }
          this.spawnRing(ev.x, ev.y, 0xff4757, 1.9, 0.35);
          if (ev.playerId === selfId) {
            this.addShake(14);
            const msg = ev.drained > 0 ? `-₵${ev.drained}  -${ev.damage} HP` : `-${ev.damage} HP IMPACT!`;
            this.spawnFloatingText(ev.x, ev.y - 24, msg, '#ff5d6c');
          }
        } else if (ev.type === 'explosion' || ev.type === 'playerKilled') {
          const count = ev.type === 'playerKilled' ? 28 : 20;
          for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 60 + Math.random() * 240;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? ev.colorInt : 0xff9f43),
              scale: 1.3 + Math.random() * 1.4,
              life: 0.5 + Math.random() * 0.35
            });
          }
          this.spawnParticle({
            x: ev.x,
            y: ev.y,
            color: ev.colorInt || 0xff9f43,
            glow: true,
            scale: 2.2,
            endScale: 0.1,
            life: 0.42
          });
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0xff9f43, 2.8, 0.45);

          const distToCam = Math.hypot(ev.x - this.camera.x, ev.y - this.camera.y);
          if (distToCam < 750) {
            this.addShake(ev.victimId === selfId ? 20 : 8);
          }
          if (ev.type === 'playerKilled' && ev.attackerId === selfId && ev.bounty > 0) {
            this.spawnFloatingText(ev.x, ev.y - 26, `+₵${ev.bounty} BOUNTY!`, '#7dff3a');
          }
        } else if (ev.type === 'heal' && ev.playerId === selfId) {
          this.spawnRing(ev.x, ev.y, 0x3de68c, 1.6, 0.35);
          this.spawnFloatingText(ev.x, ev.y - 22, `+${ev.amount} HP`, '#3de68c');
        } else if (ev.type === 'hullUpgrade' && ev.playerId === selfId) {
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.1, 0.4);
          this.spawnFloatingText(ev.x, ev.y - 24, `HULL ${ev.maxHp} HP`, '#5ef2ff');
        } else if (ev.type === 'shopBuy' && ev.playerId === selfId) {
          this.spawnRing(ev.x, ev.y, 0xffd23f, 1.9, 0.38);
          this.spawnFloatingText(ev.x, ev.y - 24, `${ev.label} EQUIPPED`, '#ffd23f');
        } else if (ev.type === 'weaponUpgrade' && ev.playerId === selfId) {
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0xffd23f, 2.3, 0.44);
          this.spawnFloatingText(ev.x, ev.y - 26, `${ev.label} LV.${ev.level} (${ev.dps} DPS)`, '#ffd23f');
        } else if (ev.type === 'magnetUpgrade' && ev.playerId === selfId) {
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.2, 0.42);
          this.spawnFloatingText(ev.x, ev.y - 24, `MAGNET LV.${ev.level}!`, '#5ef2ff');
        } else if (ev.type === 'shieldOn') {
          this.spawnRing(ev.x, ev.y, 0xe056fd, 2.4, 0.45);
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 1.8, 0.35);
          if (ev.playerId === selfId) {
            this.spawnFloatingText(ev.x, ev.y - 28, 'NEBULA SHIELD ON', '#e89bff');
          }
        } else if (ev.type === 'shieldLocked' && ev.playerId === selfId) {
          this.spawnRing(ev.x, ev.y, 0xff9f43, 2.0, 0.38);
          this.spawnFloatingText(ev.x, ev.y - 28, 'SHIELD LOCKED (>20% LEADER)', '#ffb84d');
        } else if (ev.type === 'shieldDeflect') {
          for (let i = 0; i < 6; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 45 + Math.random() * 110;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 2 === 0 ? 0xe056fd : 0x5ef2ff,
              scale: 0.9,
              life: 0.25
            });
          }
        } else if (ev.type === 'spPickup') {
          for (let i = 0; i < 9; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 35 + Math.random() * 95;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: ev.colorInt || 0xffd23f,
              scale: 0.95 + Math.random() * 0.85,
              life: 0.34 + Math.random() * 0.2
            });
          }
          this.spawnFloatingText(ev.x, ev.y - 16, `+${ev.qty} ${ev.name.toUpperCase()}`, ev.color || '#ffd23f');
        } else if (ev.type === 'spCargoFull') {
          this.spawnFloatingText(ev.x, ev.y - 24, 'CARGO FULL! RETURN TO BASE', '#ff9f43');
        } else if (ev.type === 'spXp') {
          this.spawnFloatingText(ev.x, ev.y - 12, `+${ev.amount} XP`, '#5ef2ff');
        } else if (ev.type === 'spLevelUp') {
          this.spawnRing(ev.x, ev.y, 0x7dff3a, 3.0, 0.55);
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.2, 0.42);
          this.spawnFloatingText(ev.x, ev.y - 36, `LEVEL UP! LV.${ev.level}`, '#7dff3a');
        } else if (ev.type === 'spSell') {
          this.spawnRing(ev.x, ev.y, 0xffd23f, 2.2, 0.4);
          this.spawnFloatingText(ev.x, ev.y - 26, `SOLD +₵${ev.amount}`, '#ffd23f');
        } else if (ev.type === 'spWarp') {
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0x5ef2ff, 3.4, 0.6);
          this.spawnFloatingText(ev.x, ev.y - 34, `SECTOR ${ev.index}: ${ev.mapName.toUpperCase()}`, '#e8f5ff');
        } else if (ev.type === 'spUpgrade') {
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.2, 0.42);
          this.spawnFloatingText(ev.x, ev.y - 24, `${ev.label} LV.${ev.level}!`, '#5ef2ff');
        } else if (ev.type === 'enemyKilled' && ev.isWarden) {
          this.addShake(16);
          this.spawnFloatingText(ev.x, ev.y - 38, `WARDEN DEFEATED!`, '#ffd23f');
        } else if (ev.type === 'spShieldHit') {
          for (let i = 0; i < 6; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 45 + Math.random() * 110;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: 0x5ef2ff,
              scale: 0.9,
              life: 0.26
            });
          }
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 1.45, 0.22);
        } else if (ev.type === 'spShieldBreak') {
          for (let i = 0; i < 14; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 65 + Math.random() * 170;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 2 === 0 ? 0xffffff : 0x5ef2ff,
              scale: 1.15,
              life: 0.36
            });
          }
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.3, 0.38);
          this.spawnFloatingText(ev.x, ev.y - 30, 'SHIELD DOWN!', '#5ef2ff');
        } else if (ev.type === 'spShipEquip') {
          this.spawnRing(ev.x, ev.y, 0xffd23f, 2.4, 0.44);
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 1.9, 0.36);
          this.spawnFloatingText(ev.x, ev.y - 28, `${ev.label} EQUIPPED`, '#ffd23f');
        } else if (ev.type === 'spLuckyVein') {
          this.spawnRing(ev.x, ev.y, 0xffd23f, 2.0, 0.38);
          this.spawnFloatingText(ev.x, ev.y - 34, `★ LUCKY VEIN x2!`, '#ffd23f');
        } else if (ev.type === 'spFullHaul') {
          this.spawnRing(ev.x, ev.y, 0x7dff3a, 2.8, 0.52);
          this.spawnRing(ev.x, ev.y, 0xffd23f, 2.2, 0.4);
          this.spawnFloatingText(ev.x, ev.y - 36, `★ FULL HAUL +₵${ev.amount} (+₵${ev.bonusAmount}!)`, '#7dff3a');
        } else if (ev.type === 'spContractDone') {
          this.spawnRing(ev.x, ev.y, 0x7dff3a, 2.6, 0.48);
          this.spawnFloatingText(ev.x, ev.y - 42, `✓ ${ev.title} +₵${ev.rewardMoney}`, '#7dff3a');
          if (Array.isArray(ev.deliveredItems) && ev.deliveredItems.length > 0) {
            const summary = ev.deliveredItems.map((d) => `-${d.qty} ${d.name.toUpperCase()}`).join(', ');
            this.spawnFloatingText(ev.x, ev.y - 22, `DELIVERED ${summary}`, '#ffd23f');
          }
        } else if (ev.type === 'spMissionReady') {
          this.spawnRing(ev.x, ev.y, 0x7dff3a, 2.4, 0.45);
          this.spawnFloatingText(ev.x, ev.y - 38, `✓ MISSION READY: RETURN TO STATION!`, '#7dff3a');
        } else if (ev.type === 'spMilestone') {
          this.spawnRing(ev.x, ev.y, 0xffd23f, 3.2, 0.62);
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.5, 0.48);
          this.spawnFloatingText(ev.x, ev.y - 52, `★ PERK: ${ev.perkText}`, '#ffd23f');
        } else if (ev.type === 'spAnomalySpawn') {
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0x5ef2ff, 3.2, 0.55);
        } else if (ev.type === 'spAnomalyCleared') {
          this.addShake(14);
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0xffd23f, 3.0, 0.52);
          this.spawnFloatingText(ev.x, ev.y - 38, `★ ANOMALY +₵${ev.bonus}`, '#ffd23f');
        } else if (ev.type === 'laserBeam') {
          const isMega = Boolean(ev.mega);
          this.beams.push({
            x1: ev.x1,
            y1: ev.y1,
            x2: ev.x2,
            y2: ev.y2,
            width: ev.width || (isMega ? 34 : 11),
            colorInt: ev.colorInt || (isMega ? 0xffd23f : 0x00f5d4),
            mega: isMega,
            life: 0,
            maxLife: isMega ? 0.55 : 0.22
          });
          // Muzzle blast + sparks along beam line
          this.spawnParticle({
            x: ev.x1,
            y: ev.y1,
            color: ev.colorInt || 0x00f5d4,
            glow: true,
            scale: isMega ? 2.4 : 0.9,
            endScale: 0.1,
            life: isMega ? 0.42 : 0.18
          });
          const sparkCount = isMega ? 20 : 8;
          for (let i = 0; i < sparkCount; i++) {
            const t = Math.random();
            const bx = ev.x1 + (ev.x2 - ev.x1) * t;
            const by = ev.y1 + (ev.y2 - ev.y1) * t;
            const ang = Math.random() * Math.PI * 2;
            const spd = (isMega ? 75 : 40) + Math.random() * (isMega ? 160 : 80);
            this.spawnParticle({
              x: bx,
              y: by,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 3 === 0 ? 0xffffff : (ev.colorInt || 0x00f5d4),
              scale: isMega ? 1.2 : 0.75,
              life: 0.25 + Math.random() * 0.2
            });
          }
          if (isMega) {
            const dCam = Math.hypot(ev.x1 - this.camera.x, ev.y1 - this.camera.y);
            if (dCam < 950) this.addShake(ev.playerId === selfId ? 16 : 7);
          }
        } else if (ev.type === 'chainLightning') {
          this.lightnings.push({
            segments: Array.isArray(ev.segments) ? ev.segments : [],
            colorInt: ev.colorInt || 0xb968ff,
            life: 0,
            maxLife: 0.38
          });
          for (const seg of ev.segments || []) {
            this.spawnRing(seg.x2, seg.y2, ev.colorInt || 0xb968ff, 1.8, 0.28);
            for (let i = 0; i < 6; i++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 45 + Math.random() * 115;
              this.spawnParticle({
                x: seg.x2,
                y: seg.y2,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                color: i % 2 === 0 ? 0xffffff : 0x5ef2ff,
                scale: 0.85,
                life: 0.26
              });
            }
          }
          if (ev.playerId === selfId) this.addShake(6);
        } else if (ev.type === 'dashBurst') {
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0x5ef2ff, 2.2, 0.34);
          for (let i = 0; i < 16; i++) {
            const spread = (Math.random() - 0.5) * 1.1;
            const ang = Math.atan2(-(ev.dy || 0), -(ev.dx || 1)) + spread;
            const spd = 80 + Math.random() * 210;
            this.spawnParticle({
              x: ev.x + (Math.random() - 0.5) * 12,
              y: ev.y + (Math.random() - 0.5) * 12,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? 0x5ef2ff : 0xffd23f),
              scale: 1.05,
              life: 0.34 + Math.random() * 0.16,
              back: true
            });
          }
          if (ev.playerId === selfId) this.addShake(5);
        } else if (ev.type === 'spBossStart') {
          this.addShake(10);
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0xff4757, 3.0, 0.55);
          this.spawnFloatingText(ev.x, ev.y - 44, `⚔ BOSS: ${ev.bossName}`, '#ffd23f');
        } else if (ev.type === 'spBossPhase2') {
          this.addShake(18);
          this.novas.push({
            x: ev.x,
            y: ev.y,
            maxRadius: 340,
            colorInt: ev.colorInt || 0xff3b4e,
            life: 0,
            maxLife: 0.62
          });
          this.spawnRing(ev.x, ev.y, 0xffd23f, 4.2, 0.68);
          for (let i = 0; i < 30; i++) {
            const ang = (i / 30) * Math.PI * 2;
            const spd = 180 + Math.random() * 210;
            this.spawnParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 2 === 0 ? (ev.colorInt || 0xff3b4e) : 0xffd23f,
              scale: 1.3,
              life: 0.52
            });
          }
          this.spawnFloatingText(ev.x, ev.y - 54, `⚡ PHASE 2 — OVERDRIVE!`, '#ff4757');
        } else if (ev.type === 'spBossDefeated') {
          this.addShake(22);
          this.spawnRing(ev.x, ev.y, ev.colorInt || 0xffd23f, 4.4, 0.72);
          this.spawnRing(ev.x, ev.y, 0x7dff3a, 3.2, 0.6);
          this.spawnFloatingText(ev.x, ev.y - 48, `★ ${ev.bossName} DEFEATED! +₵${ev.rewardMoney}`, '#7dff3a');
        } else if (ev.type === 'spBossAllyJoined') {
          this.spawnRing(ev.x, ev.y, 0x5ef2ff, 2.4, 0.45);
          this.spawnFloatingText(ev.x, ev.y - 32, `★ ${ev.name} JOINED CO-OP!`, '#5ef2ff');
        } else if (ev.type === 'novaPulse') {
          this.novas.push({
            x: ev.x,
            y: ev.y,
            maxRadius: ev.radius || 255,
            colorInt: ev.colorInt || 0xff4d94,
            life: 0,
            maxLife: 0.45
          });
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2;
            const spd = 190 + Math.random() * 140;
            this.spawnParticle({
              x: ev.x + Math.cos(ang) * 16,
              y: ev.y + Math.sin(ang) * 16,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? (ev.colorInt || 0xff4d94) : 0x5ef2ff),
              scale: 1.2,
              life: 0.38
            });
          }
          const dCam = Math.hypot(ev.x - this.camera.x, ev.y - this.camera.y);
          if (dCam < 950) this.addShake(ev.playerId === selfId ? 13 : 6);
        }
      }
    }

    syncState(snapshot, selfId, dt) {
      this.elapsed += dt;
      const smooth = Math.min(1, dt * 16);

      // Update camera target
      let targetX = this.worldWidth / 2 + Math.cos(this.elapsed * 0.12) * 320;
      let targetY = this.worldHeight / 2 + Math.sin(this.elapsed * 0.09) * 260;

      if (snapshot && snapshot.self && snapshot.self.alive) {
        const selfNode = this.shipNodes.get(selfId);
        targetX = selfNode ? selfNode.container.x : snapshot.self.x;
        targetY = selfNode ? selfNode.container.y : snapshot.self.y;
      }

      this.camera.x = lerp(this.camera.x, targetX, Math.min(1, dt * 9));
      this.camera.y = lerp(this.camera.y, targetY, Math.min(1, dt * 9));

      let shakeX = 0;
      let shakeY = 0;
      if (this.camera.shake > 0.2) {
        shakeX = (Math.random() - 0.5) * this.camera.shake * 2;
        shakeY = (Math.random() - 0.5) * this.camera.shake * 2;
        this.camera.shake *= Math.pow(0.08, dt);
      } else {
        this.camera.shake = 0;
      }

      const sw = this.app.screen.width;
      const sh = this.app.screen.height;
      this.worldContainer.x = Math.round(sw / 2 - this.camera.x + shakeX);
      this.worldContainer.y = Math.round(sh / 2 - this.camera.y + shakeY);

      this.updateStarfield(sw, sh);

      if (snapshot) {
        const sp = snapshot.singleplayer || null;
        this.syncStation(snapshot.station || null, Boolean(sp && sp.nearStation));
        this.syncPortals(snapshot.portals || [], sp ? sp.level : 1);
        this.syncMinerals(snapshot.minerals, smooth);
        this.syncDrops(snapshot.drops || [], smooth);
        this.syncAsteroids(snapshot.asteroids, smooth);
        this.syncProjectiles(snapshot.projectiles, smooth);
        this.syncEnemies(snapshot.enemies || [], smooth);
        this.syncBoss(snapshot.boss || null, smooth, Boolean(sp && sp.inBossArena));
        this.syncAnomalies(snapshot.anomalies || [], smooth);
        this.syncShips(snapshot.players, selfId, smooth);
        this.drawMagnetEffects(snapshot, selfId);
        this.drawCompassHints(snapshot, selfId);
      }

      this.updateParticles(dt);
      this.updateBeamVfx(dt);
      this.updateFloatingTexts(dt);
      this.drawHoverReticle();
    }

    updateBeamVfx(dt) {
      if (!this.vfxGraphic) return;
      const g = this.vfxGraphic;
      g.clear();

      // Piercing laser beams (Prism Beam & Solar Mega-Beam)
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          this.beams.splice(i, 1);
          continue;
        }
        const t = 1 - b.life / b.maxLife;
        const w = Math.max(1.5, b.width * (0.35 + t * 0.85));
        // Outer glow
        g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({ width: w * 2.1, color: b.colorInt, alpha: t * 0.24, cap: 'round' });
        // Main plasma beam
        g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({ width: w, color: b.colorInt, alpha: t * 0.78, cap: 'round' });
        // White-hot core
        g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({ width: Math.max(2, w * 0.38), color: 0xffffff, alpha: Math.min(1, t * 1.1), cap: 'round' });
        // Bright origin & end-cap discs
        g.circle(b.x1, b.y1, w * 0.75).fill({ color: 0xffffff, alpha: t * 0.85 });
      }

      // Jagged multi-hop Chain Lightning arcs
      for (let i = this.lightnings.length - 1; i >= 0; i--) {
        const lt = this.lightnings[i];
        lt.life += dt;
        if (lt.life >= lt.maxLife) {
          this.lightnings.splice(i, 1);
          continue;
        }
        const t = 1 - lt.life / lt.maxLife;
        for (const seg of lt.segments) {
          const dx = seg.x2 - seg.x1;
          const dy = seg.y2 - seg.y1;
          const len = Math.max(1, Math.hypot(dx, dy));
          const steps = Math.max(4, Math.min(10, Math.round(len / 34)));
          const nx = -dy / len;
          const ny = dx / len;
          const pts = [{ x: seg.x1, y: seg.y1 }];
          for (let s = 1; s < steps; s++) {
            const frac = s / steps;
            const jitter = (Math.random() - 0.5) * 26;
            pts.push({
              x: seg.x1 + dx * frac + nx * jitter,
              y: seg.y1 + dy * frac + ny * jitter
            });
          }
          pts.push({ x: seg.x2, y: seg.y2 });

          // Outer electric violet/cyan glow
          g.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
          g.stroke({ width: 9 * t + 2, color: lt.colorInt, alpha: t * 0.45, join: 'round', cap: 'round' });

          // Crisp cyan-white bolt
          g.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
          g.stroke({ width: 3 * t + 1, color: 0xffffff, alpha: Math.min(1, t * 1.1), join: 'round', cap: 'round' });
        }
      }

      // Expanding Nova Pulse shockwave rings
      for (let i = this.novas.length - 1; i >= 0; i--) {
        const nv = this.novas[i];
        nv.life += dt;
        if (nv.life >= nv.maxLife) {
          this.novas.splice(i, 1);
          continue;
        }
        const p = nv.life / nv.maxLife;
        const ease = 1 - Math.pow(1 - p, 2.4);
        const rad = Math.max(8, nv.maxRadius * ease);
        const alpha = 1 - p;
        g.circle(nv.x, nv.y, rad).fill({ color: nv.colorInt, alpha: alpha * 0.14 });
        g.circle(nv.x, nv.y, rad).stroke({ width: 10 * alpha + 2, color: nv.colorInt, alpha: alpha * 0.85 });
        g.circle(nv.x, nv.y, Math.max(4, rad * 0.84)).stroke({ width: 3 * alpha + 1, color: 0xffffff, alpha: alpha * 0.7 });
      }
    }

    updateStarfield(sw, sh) {
      if (this.sectorBgSprite && this.sectorBgSprite.visible) {
        const pad = 420;
        const size = Math.max(sw + pad, sh + pad, 1650);
        this.sectorBgSprite.width = size;
        this.sectorBgSprite.height = size;
        const maxShiftX = Math.max(0, (size - sw) * 0.5);
        const maxShiftY = Math.max(0, (size - sh) * 0.5);
        const nx = Math.max(0, Math.min(1, this.camera.x / Math.max(1, this.worldWidth)));
        const ny = Math.max(0, Math.min(1, this.camera.y / Math.max(1, this.worldHeight)));
        this.sectorBgSprite.x = sw / 2 - (nx - 0.5) * 2 * maxShiftX;
        this.sectorBgSprite.y = sh / 2 - (ny - 0.5) * 2 * maxShiftY;
      }

      for (const n of this.nebulaSprites) {
        const wrapW = sw + 800;
        const wrapH = sh + 800;
        const x = (((n.wx - this.camera.x * n.parallax) % wrapW) + wrapW) % wrapW - 400;
        const y = (((n.wy - this.camera.y * n.parallax) % wrapH) + wrapH) % wrapH - 400;
        n.sprite.x = x;
        n.sprite.y = y;
      }

      for (const layer of this.starLayers) {
        const tileW = Math.max(layer.tile, sw + 160);
        const tileH = Math.max(layer.tile, sh + 160);
        const offX = this.camera.x * layer.parallax;
        const offY = this.camera.y * layer.parallax;

        for (const item of layer.items) {
          const x = (((item.ox - offX) % tileW) + tileW) % tileW - 80;
          const y = (((item.oy - offY) % tileH) + tileH) % tileH - 80;
          item.sprite.x = Math.round(x);
          item.sprite.y = Math.round(y);
          const twinkle = 0.72 + 0.28 * Math.sin(this.elapsed * item.twinkleSpeed + item.phase);
          item.sprite.alpha = item.baseAlpha * twinkle;
          if (item.halo) {
            item.halo.x = item.sprite.x;
            item.halo.y = item.sprite.y;
            item.halo.alpha = 0.14 + 0.14 * twinkle;
          }
        }
      }
    }

    syncStation(station, nearStation) {
      if (!station) {
        if (this.stationNode) {
          this.layers.stationPortals.removeChild(this.stationNode.container);
          this.stationNode.container.destroy({ children: true });
          this.stationNode = null;
        }
        return;
      }

      if (!this.stationNode) {
        const container = new PIXI.Container();
        container.x = station.x;
        container.y = station.y;

        const safeRing = new PIXI.Graphics();
        safeRing.circle(0, 0, station.safeZoneRadius).stroke({ width: 2, color: 0x3de68c, alpha: 0.16 });
        safeRing.circle(0, 0, station.safeZoneRadius).fill({ color: 0x3de68c, alpha: 0.02 });

        const dockRing = new PIXI.Graphics();
        dockRing.circle(0, 0, station.dockRadius).stroke({ width: 2.5, color: 0x5ef2ff, alpha: 0.35 });

        const coreGlow = new PIXI.Sprite(this.atlas.glow);
        coreGlow.anchor.set(0.5);
        coreGlow.tint = 0x5ef2ff;
        coreGlow.blendMode = 'add';
        coreGlow.alpha = 0.28;
        coreGlow.scale.set(2.8);

        const sprite = new PIXI.Sprite(this.atlas.station);
        sprite.anchor.set(0.5);
        sprite.scale.set(1.65);

        const labelStyle = new PIXI.TextStyle({
          fontFamily: '"Silkscreen", "Chakra Petch", "Segoe UI", "Roboto", monospace',
          fontSize: 12,
          fill: '#8bf7ff',
          stroke: { color: '#040509', width: 4 }
        });
        const label = new PIXI.Text({ text: 'ISS BASE // SAFE ZONE', style: labelStyle });
        label.anchor.set(0.5);
        label.y = -112;

        container.addChild(safeRing, dockRing, coreGlow, sprite, label);
        this.layers.stationPortals.addChild(container);
        this.stationNode = { container, safeRing, dockRing, coreGlow, sprite, label };
      }

      this.stationNode.sprite.rotation = Math.sin(this.elapsed * 0.15) * 0.08;
      this.stationNode.dockRing.alpha = nearStation ? 0.9 + Math.sin(this.elapsed * 6) * 0.1 : 0.45 + Math.sin(this.elapsed * 2) * 0.15;
      this.stationNode.coreGlow.alpha = nearStation ? 0.42 : 0.24;
    }

    syncPortals(portals, playerLevel) {
      const seen = new Set();
      for (const pt of portals) {
        seen.add(pt.id);
        let node = this.portalNodes.get(pt.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = pt.x;
          container.y = pt.y;

          const halo = new PIXI.Sprite(this.atlas.glow);
          halo.anchor.set(0.5);
          halo.tint = pt.colorInt;
          halo.blendMode = 'add';
          halo.alpha = 0.52;
          halo.scale.set(2.35);

          const swirl = new PIXI.Sprite(this.atlas.portalSwirl);
          swirl.anchor.set(0.5);
          swirl.tint = pt.colorInt;
          swirl.blendMode = 'add';
          swirl.scale.set(1.1);

          const ring = new PIXI.Graphics();
          ring.circle(0, 0, 62).stroke({ width: 3, color: pt.colorInt, alpha: 0.78 });
          ring.circle(0, 0, 74).stroke({ width: 1.5, color: 0xffffff, alpha: 0.35 });

          const titleStyle = new PIXI.TextStyle({
            fontFamily: '"Silkscreen", "Chakra Petch", "Segoe UI", "Roboto", monospace',
            fontSize: 12,
            fill: pt.color,
            stroke: { color: '#040509', width: 4 }
          });
          const title = new PIXI.Text({ text: `→ ${pt.label}`, style: titleStyle });
          title.anchor.set(0.5);
          title.y = -88;

          const subStyle = new PIXI.TextStyle({
            fontFamily: '"Silkscreen", "Chakra Petch", "Segoe UI", "Roboto", monospace',
            fontSize: 10,
            fill: '#ffd23f',
            stroke: { color: '#040509', width: 3 }
          });
          const sub = new PIXI.Text({ text: `REC. LV.${pt.recommendedLevel}`, style: subStyle });
          sub.anchor.set(0.5);
          sub.y = 82;

          container.addChild(halo, swirl, ring, title, sub);
          this.layers.stationPortals.addChild(container);
          node = { container, halo, swirl, sub, pt };
          this.portalNodes.set(pt.id, node);
        }

        const ready = playerLevel >= pt.recommendedLevel;
        node.swirl.rotation = this.elapsed * 1.45;
        node.halo.scale.set(2.25 + Math.sin(this.elapsed * 3) * 0.16);
        node.sub.style.fill = ready ? '#7dff3a' : '#ffd23f';
        node.sub.text = ready ? `READY • LV.${pt.recommendedLevel}+` : `REC. LV.${pt.recommendedLevel}`;

        if (Math.random() < 0.18) {
          const ang = Math.random() * Math.PI * 2;
          const r = 46 + Math.random() * 24;
          this.spawnParticle({
            x: pt.x + Math.cos(ang) * r,
            y: pt.y + Math.sin(ang) * r,
            vx: -Math.cos(ang) * 28,
            vy: -Math.sin(ang) * 28,
            color: pt.colorInt,
            scale: 0.9,
            life: 0.55,
            back: true
          });
        }
      }

      for (const [id, node] of this.portalNodes) {
        if (!seen.has(id)) {
          this.layers.stationPortals.removeChild(node.container);
          node.container.destroy({ children: true });
          this.portalNodes.delete(id);
        }
      }
    }

    syncDrops(drops, smooth) {
      const seen = new Set();
      for (const dr of drops) {
        seen.add(dr.id);
        let node = this.dropNodes.get(dr.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = dr.x;
          container.y = dr.y;

          const glow = new PIXI.Sprite(this.atlas.glow);
          glow.anchor.set(0.5);
          glow.tint = dr.colorInt;
          glow.blendMode = 'add';
          glow.alpha = 0.65;
          glow.scale.set(0.8);

          const tex = this.atlas.drops[dr.itemId] || this.atlas.pixel;
          const sprite = new PIXI.Sprite(tex);
          sprite.anchor.set(0.5);
          sprite.scale.set(1.1);

          container.addChild(glow, sprite);
          this.layers.drops.addChild(container);
          node = { container, glow, sprite, phase: Math.random() * 6.28 };
          this.dropNodes.set(dr.id, node);
        }

        node.container.x = lerp(node.container.x, dr.x, smooth);
        node.container.y = lerp(node.container.y, dr.y, smooth);
        const bob = Math.sin(this.elapsed * 4.2 + node.phase);
        node.sprite.y = bob * 3;
        node.glow.alpha = 0.5 + bob * 0.2;
      }

      for (const [id, node] of this.dropNodes) {
        if (!seen.has(id)) {
          this.layers.drops.removeChild(node.container);
          node.container.destroy({ children: true });
          this.dropNodes.delete(id);
        }
      }
    }

    syncEnemies(enemies, smooth) {
      const seen = new Set();
      for (const e of enemies) {
        seen.add(e.id);
        let node = this.enemyNodes.get(e.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = e.x;
          container.y = e.y;

          const aura = new PIXI.Sprite(this.atlas.glow);
          aura.anchor.set(0.5);
          aura.tint = e.isWarden ? 0xffd23f : e.colorInt;
          aura.blendMode = 'add';
          aura.alpha = e.isWarden ? 0.55 : 0.26;
          aura.scale.set(e.isWarden ? 1.8 : 1.05);

          const statusRing = new PIXI.Graphics();

          const tex = this.atlas.enemies[e.type] || this.atlas.asteroids[0];
          const sprite = new PIXI.Sprite(tex);
          sprite.anchor.set(0.5);
          sprite.scale.set((e.radius * 2.15) / Math.max(1, tex.width));

          const tagStyle = new PIXI.TextStyle({
            fontFamily: '"Silkscreen", "Chakra Petch", "Segoe UI", "Roboto", monospace',
            fontSize: e.isWarden ? 11 : 10,
            fill: e.isWarden ? '#ffd23f' : (e.behavior === 'passive' ? '#7defff' : '#ff9ca8'),
            stroke: { color: '#040509', width: 3 }
          });
          const label = new PIXI.Text({
            text: e.isWarden ? `★ LV.${e.level} WARDEN` : `LV.${e.level} ${e.name}`,
            style: tagStyle
          });
          label.anchor.set(0.5);
          label.y = -(e.radius + 16);

          const hpBar = new PIXI.Graphics();
          const shieldDome = new PIXI.Graphics();
          shieldDome.visible = false;

          const bladesGroup = new PIXI.Container();
          const bladeSprites = [];
          const eDef = this.CONFIG.SINGLEPLAYER && this.CONFIG.SINGLEPLAYER.ENEMIES && this.CONFIG.SINGLEPLAYER.ENEMIES[e.type];
          if (eDef && eDef.blades) {
            const bladeTex = (this.atlas.enemyBlades && this.atlas.enemyBlades[e.type]) || this.atlas.pixel;
            const count = eDef.blades.count || 3;
            for (let i = 0; i < count; i++) {
              const bs = new PIXI.Sprite(bladeTex);
              bs.anchor.set(0.5);
              const bScale = (e.isWarden ? 0.56 : 0.42);
              bs.scale.set(bScale);
              bladesGroup.addChild(bs);
              bladeSprites.push(bs);
            }
          }

          container.addChild(aura, statusRing, sprite, bladesGroup, shieldDome, hpBar, label);
          this.layers.enemies.addChild(container);
          node = { container, aura, statusRing, sprite, bladesGroup, bladeSprites, shieldDome, hpBar, label, lastHp: -1, lastHostile: null, lastBladeMode: null };
          this.enemyNodes.set(e.id, node);
        }

        node.container.x = lerp(node.container.x, e.x, smooth);
        node.container.y = lerp(node.container.y, e.y, smooth);
        node.sprite.rotation = Math.sin(this.elapsed * 2 + e.id) * 0.14;

        // Animate orbiting blades & defensive shield ring for Aegis Probe
        if (node.bladeSprites && node.bladeSprites.length > 0) {
          const count = node.bladeSprites.length;
          const bAngle = e.bladeAngle || 0;
          const bRad = e.bladeRadius || 40;
          for (let i = 0; i < count; i++) {
            const ang = bAngle + (i * Math.PI * 2) / count;
            const bs = node.bladeSprites[i];
            bs.x = Math.cos(ang) * bRad;
            bs.y = Math.sin(ang) * bRad;
            bs.rotation = ang + Math.PI;
          }
          const isShielded = e.bladeMode === 'shield';
          node.shieldDome.visible = isShielded;
          if (node.lastBladeMode !== e.bladeMode) {
            node.lastBladeMode = e.bladeMode;
            node.shieldDome.clear();
            if (isShielded) {
              node.shieldDome.circle(0, 0, e.radius + 14).fill({ color: 0x5ef2ff, alpha: 0.16 });
              node.shieldDome.circle(0, 0, e.radius + 14).stroke({ width: 2.5, color: 0x5ef2ff, alpha: 0.85 });
            }
          }
          if (isShielded) {
            node.shieldDome.alpha = 0.78 + Math.sin(this.elapsed * 18) * 0.2;
          }
        }

        const isHostile = e.behavior === 'hostile' || e.provoked;
        if (node.lastHostile !== isHostile) {
          node.lastHostile = isHostile;
          node.statusRing.clear();
          const ringColor = e.isWarden ? 0xffd23f : (isHostile ? 0xff4757 : 0x5ef2ff);
          node.statusRing.circle(0, 0, e.radius + 7).stroke({
            width: e.isWarden ? 2.5 : 1.5,
            color: ringColor,
            alpha: e.isWarden ? 0.72 : (isHostile ? 0.42 : 0.28)
          });
          node.label.style.fill = e.isWarden ? '#ffd23f' : (isHostile ? '#ff8b99' : '#7defff');
        }

        if (node.lastHp !== e.hp) {
          node.lastHp = e.hp;
          node.hpBar.clear();
          const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
          const barW = Math.max(36, e.radius * 1.45);
          const col = e.isWarden ? 0xffd23f : (isHostile ? 0xff4757 : 0x5ef2ff);
          node.hpBar.rect(-barW / 2 - 1, e.radius + 7, barW + 2, 5).fill(0x090c14);
          node.hpBar.rect(-barW / 2, e.radius + 8, barW * ratio, 3).fill(col);
        }
      }

      for (const [id, node] of this.enemyNodes) {
        if (!seen.has(id)) {
          this.layers.enemies.removeChild(node.container);
          node.container.destroy({ children: true });
          this.enemyNodes.delete(id);
        }
      }
    }

    syncBoss(boss, smooth, inBossArena = false) {
      if (this.telegraphGraphic) {
        const tg = this.telegraphGraphic;
        tg.clear();

        // Draw crisp glowing Arena Energy Perimeter during Boss Fights
        if (inBossArena) {
          const pad = 44;
          const bw = Math.max(400, this.worldWidth - pad * 2);
          const bh = Math.max(400, this.worldHeight - pad * 2);
          const borderCol = (boss && boss.colorInt) ? boss.colorInt : 0x5ef2ff;
          const bPulse = 0.42 + Math.sin(this.elapsed * 3.2) * 0.14;
          tg.rect(pad, pad, bw, bh).stroke({ width: 5, color: borderCol, alpha: bPulse * 0.45 });
          tg.rect(pad, pad, bw, bh).stroke({ width: 2, color: 0xffffff, alpha: bPulse * 0.65 });
          // Corner containment beacons
          const corners = [
            [pad, pad],
            [pad + bw, pad],
            [pad + bw, pad + bh],
            [pad, pad + bh]
          ];
          for (const [cx, cy] of corners) {
            tg.circle(cx, cy, 14).fill({ color: borderCol, alpha: 0.35 });
            tg.circle(cx, cy, 6).fill({ color: 0xffffff, alpha: 0.8 });
          }
        }

        if (boss && boss.alive && Array.isArray(boss.telegraphs)) {
          // Gravity Well inward suction rings
          if (boss.gravityActive) {
            for (let k = 0; k < 3; k++) {
              const phase = ((this.elapsed * 1.4 + k / 3) % 1);
              const gr = 540 * (1 - phase) + 60;
              tg.circle(boss.x, boss.y, gr).stroke({ width: 2.5, color: 0xd64cff, alpha: phase * 0.42 });
            }
          }

          for (const t of boss.telegraphs) {
            const p = Math.max(0, Math.min(1, t.progress || 0));
            const col = t.colorInt || 0xff3b4e;
            const pulse = 0.72 + Math.sin(this.elapsed * 28) * 0.26;
            if (t.kind === 'charge') {
              const w = Math.max(24, t.width || 88);
              const dx = t.x2 - t.x1;
              const dy = t.y2 - t.y1;
              const len = Math.max(1, Math.hypot(dx, dy));
              const ux = dx / len;
              const uy = dy / len;
              const px = -uy;
              const py = ux;
              // Outer charge corridor
              tg.moveTo(t.x1, t.y1).lineTo(t.x2, t.y2).stroke({ width: w, color: col, alpha: 0.14 + p * 0.22, cap: 'butt' });
              // Edge guide rails
              const hw = w * 0.5;
              tg.moveTo(t.x1 + px * hw, t.y1 + py * hw).lineTo(t.x2 + px * hw, t.y2 + py * hw).stroke({ width: 2.5, color: 0xff4757, alpha: (0.55 + p * 0.45) * pulse });
              tg.moveTo(t.x1 - px * hw, t.y1 - py * hw).lineTo(t.x2 - px * hw, t.y2 - py * hw).stroke({ width: 2.5, color: 0xff4757, alpha: (0.55 + p * 0.45) * pulse });
              // Animated forward ramming chevrons >>>
              const step = 64;
              const offset = (this.elapsed * 240) % step;
              for (let d = offset; d < len - 24; d += step) {
                const cx = t.x1 + ux * d;
                const cy = t.y1 + uy * d;
                const cw = hw * 0.52;
                tg.moveTo(cx - ux * 12 + px * cw, cy - uy * 12 + py * cw)
                  .lineTo(cx + ux * 12, cy + uy * 12)
                  .lineTo(cx - ux * 12 - px * cw, cy - uy * 12 - py * cw)
                  .stroke({ width: 3, color: 0xffffff, alpha: (0.45 + p * 0.55) * pulse });
              }
            } else if (t.kind === 'line') {
              const w = Math.max(10, t.width || 24);
              const isLocked = Boolean(t.locked);
              const lineCol = isLocked ? 0xff3b4e : 0xffaa33;
              tg.moveTo(t.x1, t.y1).lineTo(t.x2, t.y2).stroke({ width: w, color: lineCol, alpha: isLocked ? (0.18 + p * 0.26) : 0.11, cap: 'butt' });
              tg.moveTo(t.x1, t.y1).lineTo(t.x2, t.y2).stroke({ width: Math.max(3, w * p * (isLocked ? 0.8 : 0.45)), color: lineCol, alpha: isLocked ? (0.45 + p * 0.48) : 0.35, cap: 'butt' });
              tg.moveTo(t.x1, t.y1).lineTo(t.x2, t.y2).stroke({ width: isLocked ? 3 : 1.8, color: 0xffffff, alpha: (isLocked ? 0.65 + p * 0.35 : 0.45) * pulse, cap: 'butt' });
            } else if (t.kind === 'circle') {
              const r = t.radius || 80;
              tg.circle(t.x, t.y, r).fill({ color: col, alpha: 0.10 + p * 0.14 });
              tg.circle(t.x, t.y, Math.max(4, r * p)).fill({ color: 0xff4757, alpha: 0.20 + p * 0.28 });
              tg.circle(t.x, t.y, r).stroke({ width: 3, color: 0xff4757, alpha: (0.6 + p * 0.4) * pulse });
              tg.circle(t.x, t.y, Math.max(4, r * p)).stroke({ width: 2, color: 0xffffff, alpha: 0.55 + p * 0.4 });
            }
          }
        }
      }

      if (!boss || !boss.alive) {
        if (this.bossNode) {
          this.layers.enemies.removeChild(this.bossNode.container);
          this.bossNode.container.destroy({ children: true });
          this.bossNode = null;
        }
        return;
      }

      if (!this.bossNode || this.bossNode.bossId !== boss.bossId) {
        if (this.bossNode) {
          this.layers.enemies.removeChild(this.bossNode.container);
          this.bossNode.container.destroy({ children: true });
        }
        const container = new PIXI.Container();
        container.x = boss.x;
        container.y = boss.y;
        const r = boss.radius || 46;
        const mainCol = boss.colorInt || 0xff9f43;

        const aura = new PIXI.Sprite(this.atlas.glow);
        aura.anchor.set(0.5);
        aura.tint = mainCol;
        aura.blendMode = 'add';
        aura.alpha = 0.62;
        aura.scale.set(2.9);

        const ring = new PIXI.Graphics();
        if (boss.bossId === 'boss_3') {
          // 4 Orbiting Aegis Prism Pylons!
          ring.circle(0, 0, r + 22).stroke({ width: 2, color: mainCol, alpha: 0.45 });
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            const px = Math.cos(a) * (r + 22);
            const py = Math.sin(a) * (r + 22);
            ring.poly([px + 9, py, px, py - 9, px - 9, py, px, py + 9]).fill(0x5ef2ff).stroke({ width: 2, color: 0xffffff });
          }
        } else if (boss.bossId === 'boss_4') {
          // Void Emperor accretion vortex + 3 floating void obelisks
          ring.circle(0, 0, r + 24).stroke({ width: 3.5, color: 0xd64cff, alpha: 0.65 });
          ring.circle(0, 0, r + 14).stroke({ width: 2, color: 0x5ef2ff, alpha: 0.5 });
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3;
            const px = Math.cos(a) * (r + 24);
            const py = Math.sin(a) * (r + 24);
            ring.poly([px + Math.cos(a) * 14, py + Math.sin(a) * 14, px + Math.cos(a + 2.2) * 9, py + Math.sin(a + 2.2) * 9, px + Math.cos(a - 2.2) * 9, py + Math.sin(a - 2.2) * 9])
                .fill(0x160a24).stroke({ width: 2, color: 0x5ef2ff });
          }
        } else {
          ring.circle(0, 0, r + 14).stroke({ width: 3, color: mainCol, alpha: 0.68 });
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            ring.moveTo(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8))
                .lineTo(Math.cos(a) * (r + 20), Math.sin(a) * (r + 20))
                .stroke({ width: 3, color: 0xffffff, alpha: 0.55 });
          }
        }

        const body = new PIXI.Graphics();
        if (boss.bossId === 'boss_1') {
          // SOLAR ARCHON: Heavy hexagonal fortress + twin wing artillery cannons
          body.poly([
            r * 0.95, -r * 0.35, r * 0.95, r * 0.35,
            r * 0.35, r * 0.98, -r * 0.55, r * 0.98,
            -r * 1.0, r * 0.45, -r * 1.0, -r * 0.45,
            -r * 0.55, -r * 0.98, r * 0.35, -r * 0.98
          ]).fill(0x1a1510).stroke({ width: 3.5, color: mainCol });
          // Twin heavy wing cannons
          body.rect(r * 0.1, -r * 0.92, r * 1.05, r * 0.28).fill(0x2b2014).stroke({ width: 2, color: 0xffd23f });
          body.rect(r * 0.1, r * 0.64, r * 1.05, r * 0.28).fill(0x2b2014).stroke({ width: 2, color: 0xffd23f });
          body.circle(0, 0, r * 0.54).fill({ color: mainCol, alpha: 0.88 }).stroke({ width: 3, color: 0xffffff });
          body.circle(r * 0.12, 0, r * 0.24).fill(0xffffff);
        } else if (boss.bossId === 'boss_2') {
          // CRIMSON CHARGER: Razor arrowhead ramming predator with plasma horns
          body.poly([
            r * 1.35, 0,
            r * 0.25, -r * 0.98,
            -r * 0.85, -r * 1.05,
            -r * 0.45, -r * 0.32,
            -r * 1.05, 0,
            -r * 0.45, r * 0.32,
            -r * 0.85, r * 1.05,
            r * 0.25, r * 0.98
          ]).fill(0x1f0d14).stroke({ width: 3.5, color: mainCol });
          // Forward plasma battering horns
          body.poly([r * 0.5, -r * 0.62, r * 1.48, -r * 0.28, r * 0.72, -r * 0.22]).fill(0xff8a5b);
          body.poly([r * 0.5, r * 0.62, r * 1.48, r * 0.28, r * 0.72, r * 0.22]).fill(0xff8a5b);
          body.circle(r * 0.1, 0, r * 0.42).fill({ color: mainCol, alpha: 0.9 }).stroke({ width: 2.5, color: 0xffd23f });
        } else if (boss.bossId === 'boss_3') {
          // AEGIS SOVEREIGN: Crystalline diamond monolith
          body.poly([
            r * 1.2, 0,
            0, -r * 1.08,
            -r * 1.12, 0,
            0, r * 1.08
          ]).fill(0x0d1a2e).stroke({ width: 3.5, color: mainCol });
          body.poly([
            r * 0.68, 0, 0, -r * 0.62, -r * 0.64, 0, 0, r * 0.62
          ]).fill({ color: 0x5ef2ff, alpha: 0.75 }).stroke({ width: 2, color: 0xffffff });
          body.circle(0, 0, r * 0.26).fill(0xffffff);
        } else {
          // VOID EMPEROR: Dark-matter event horizon crown
          body.circle(0, 0, r * 0.96).fill(0x090412).stroke({ width: 4, color: mainCol });
          body.circle(0, 0, r * 0.68).fill(0x020106).stroke({ width: 3, color: 0x5ef2ff });
          body.circle(0, 0, r * 0.34).fill({ color: 0xd64cff, alpha: 0.92 }).stroke({ width: 2, color: 0xffffff });
        }

        const spikes = new PIXI.Graphics();
        spikes.visible = false;
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          spikes.poly([
            Math.cos(a - 0.16) * (r + 2), Math.sin(a - 0.16) * (r + 2),
            Math.cos(a) * (r + 32), Math.sin(a) * (r + 32),
            Math.cos(a + 0.16) * (r + 2), Math.sin(a + 0.16) * (r + 2)
          ]).fill({ color: 0xff3b4e, alpha: 0.9 }).stroke({ width: 1.5, color: 0xffd23f });
        }

        // Hexagonal Aegis Shield dome (Boss 3 Bastion)
        const shieldDome = new PIXI.Graphics();
        shieldDome.visible = false;
        const hexPts = [];
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          hexPts.push(Math.cos(a) * (r + 28), Math.sin(a) * (r + 28));
        }
        shieldDome.poly(hexPts).fill({ color: 0x5ef2ff, alpha: 0.20 }).stroke({ width: 4, color: 0x5ef2ff, alpha: 0.92 });

        // Punish/Opening indicator ring when boss is recovering!
        const openingRing = new PIXI.Graphics();
        openingRing.visible = false;
        openingRing.circle(0, 0, r + 20).stroke({ width: 3, color: 0x7dff3a, alpha: 0.78 });

        container.addChild(aura, ring, spikes, body, shieldDome, openingRing);
        this.layers.enemies.addChild(container);
        this.bossNode = { bossId: boss.bossId, container, aura, ring, spikes, body, shieldDome, openingRing };
      }

      const bn = this.bossNode;
      bn.container.x = lerp(bn.container.x, boss.x, smooth);
      bn.container.y = lerp(bn.container.y, boss.y, smooth);
      bn.body.rotation = lerpAngle(bn.body.rotation, boss.angle, Math.min(1, smooth * 1.4));
      bn.ring.rotation = this.elapsed * (boss.phase >= 2 ? 2.4 : 1.15);
      bn.spikes.visible = Boolean(boss.spikeActive);
      bn.spikes.rotation = -this.elapsed * 5.6;
      bn.shieldDome.visible = Boolean(boss.shieldActive);
      bn.shieldDome.rotation = this.elapsed * 1.4;
      bn.openingRing.visible = boss.state === 'recover';
      bn.openingRing.alpha = 0.45 + Math.sin(this.elapsed * 14) * 0.35;
      bn.aura.scale.set((boss.phase >= 2 ? 3.3 : 2.8) + Math.sin(this.elapsed * 6) * 0.25);
    }

    syncAnomalies(anomalies, smooth) {
      const seen = new Set();
      for (const an of anomalies) {
        seen.add(an.id);
        let node = this.anomalyNodes.get(an.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = an.x;
          container.y = an.y;

          const halo = new PIXI.Sprite(this.atlas.glow);
          halo.anchor.set(0.5);
          halo.tint = an.colorInt;
          halo.blendMode = 'add';
          halo.alpha = 0.65;
          halo.scale.set(1.9);

          const ring = new PIXI.Graphics();
          ring.circle(0, 0, an.radius + 10).stroke({ width: 2.5, color: an.colorInt, alpha: 0.78 });

          const tex = (this.atlas.anomalies && this.atlas.anomalies[an.type]) || this.atlas.pixel;
          const sprite = new PIXI.Sprite(tex);
          sprite.anchor.set(0.5);
          sprite.scale.set((an.radius * 2.2) / Math.max(1, tex.width));

          const tagStyle = new PIXI.TextStyle({
            fontFamily: '"Silkscreen", "Chakra Petch", "Segoe UI", "Roboto", monospace',
            fontSize: 10,
            fill: an.color,
            stroke: { color: '#040509', width: 3 }
          });
          const label = new PIXI.Text({ text: `★ ${an.name.toUpperCase()}`, style: tagStyle });
          label.anchor.set(0.5);
          label.y = -(an.radius + 20);

          const hpBar = new PIXI.Graphics();
          container.addChild(halo, ring, sprite, hpBar, label);
          this.layers.enemies.addChild(container);
          node = { container, halo, ring, sprite, hpBar, lastHp: -1 };
          this.anomalyNodes.set(an.id, node);
        }

        node.container.x = lerp(node.container.x, an.x, smooth);
        node.container.y = lerp(node.container.y, an.y, smooth);
        node.sprite.rotation += 0.018;
        node.halo.scale.set(1.8 + Math.sin(this.elapsed * 4.5) * 0.22);

        if (Math.random() < 0.28) {
          this.spawnParticle({
            x: node.container.x + (Math.random() - 0.5) * an.radius,
            y: node.container.y + (Math.random() - 0.5) * an.radius,
            color: an.colorInt,
            scale: 1.0,
            life: 0.45,
            back: true
          });
        }

        if (node.lastHp !== an.hp) {
          node.lastHp = an.hp;
          const ratio = Math.max(0, Math.min(1, an.hp / an.maxHp));
          const barW = 54;
          node.hpBar.clear();
          node.hpBar.rect(-barW / 2 - 1, an.radius + 9, barW + 2, 5).fill(0x090c14);
          node.hpBar.rect(-barW / 2, an.radius + 10, barW * ratio, 3).fill(an.colorInt);
        }
      }

      for (const [id, node] of this.anomalyNodes) {
        if (!seen.has(id)) {
          this.layers.enemies.removeChild(node.container);
          node.container.destroy({ children: true });
          this.anomalyNodes.delete(id);
        }
      }
    }

    drawCompassHints(snapshot, selfId) {
      const g = this.compassGraphic;
      if (!g) return;
      g.clear();
      if (!snapshot || !snapshot.singleplayer || !snapshot.self || !snapshot.self.alive) return;

      const shipNode = this.shipNodes.get(selfId);
      const sx = shipNode ? shipNode.container.x : snapshot.self.x;
      const sy = shipNode ? shipNode.container.y : snapshot.self.y;
      const sp = snapshot.singleplayer;

      const drawChevron = (tx, ty, color, distThreshold) => {
        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.hypot(dx, dy);
        if (dist < distThreshold) return;
        const ang = Math.atan2(dy, dx);
        const r = 68;
        const cx = sx + Math.cos(ang) * r;
        const cy = sy + Math.sin(ang) * r;
        g.moveTo(cx + Math.cos(ang) * 9, cy + Math.sin(ang) * 9)
          .lineTo(cx + Math.cos(ang + 2.4) * 7, cy + Math.sin(ang + 2.4) * 7)
          .lineTo(cx + Math.cos(ang - 2.4) * 7, cy + Math.sin(ang - 2.4) * 7)
          .closePath()
          .fill({ color, alpha: 0.78 });
      };

      // Always guide back to ISS Base when cargo is filling up or player is far
      if (snapshot.station) {
        const cargoPct = sp.cargoMax > 0 ? sp.cargoUsed / sp.cargoMax : 0;
        drawChevron(snapshot.station.x, snapshot.station.y, cargoPct >= 0.75 ? 0xffd23f : 0x5ef2ff, cargoPct >= 0.75 ? 280 : 620);
      }

      // Guide toward forward Warp Portal when player reaches recommended level
      if (snapshot.portals) {
        for (const pt of snapshot.portals) {
          if (pt.recommendedLevel > sp.map.recommendedLevel && sp.level >= pt.recommendedLevel) {
            drawChevron(pt.x, pt.y, pt.colorInt, 320);
          }
        }
      }

      // Guide toward active Cosmic Anomaly
      if (snapshot.anomalies) {
        for (const an of snapshot.anomalies) {
          drawChevron(an.x, an.y, an.colorInt, 220);
        }
      }
    }

    syncMinerals(minerals, smooth) {
      const seen = new Set();
      const glowTexSize = this.atlas.glow.width || 96;

      for (const m of minerals) {
        seen.add(m.id);
        let node = this.mineralNodes.get(m.id);
        if (!node) {
          const def = this.CONFIG.MINERALS[m.type];
          const container = new PIXI.Container();
          container.x = m.x;
          container.y = m.y;

          // Scale outer & inner glow directly by mineral value (type + size)
          // More value => wider, brighter, more vibrant aura
          const valFactor = Math.max(0, Math.min(1, Math.log10(Math.max(6, m.value) / 7) / Math.log10(650 / 7)));

          // Wide atmospheric outer aura
          const outerGlow = new PIXI.Sprite(this.atlas.glow);
          outerGlow.anchor.set(0.5);
          outerGlow.tint = def.glow;
          outerGlow.blendMode = 'add';
          const outerAlpha = 0.24 + valFactor * 0.66;
          outerGlow.alpha = outerAlpha;
          const baseOuterScale = (m.radius * (4.4 + valFactor * 8.2)) / glowTexSize;
          outerGlow.scale.set(baseOuterScale);

          // Intense inner rim bloom right around the crystal
          const innerGlow = new PIXI.Sprite(this.atlas.glow);
          innerGlow.anchor.set(0.5);
          innerGlow.tint = def.glow;
          innerGlow.blendMode = 'add';
          const innerAlpha = 0.34 + valFactor * 0.64;
          innerGlow.alpha = innerAlpha;
          const baseInnerScale = (m.radius * (2.9 + valFactor * 3.0)) / glowTexSize;
          innerGlow.scale.set(baseInnerScale);

          const texList = this.atlas.minerals[m.type];
          const sprite = new PIXI.Sprite(texList[m.variant % texList.length]);
          sprite.anchor.set(0.5);
          const targetDiam = m.radius * 2.15;
          sprite.scale.set(targetDiam / sprite.texture.width);

          container.addChild(outerGlow, innerGlow, sprite);
          this.layers.minerals.addChild(container);
          node = {
            container,
            outerGlow,
            innerGlow,
            sprite,
            baseOuterScale,
            baseInnerScale,
            outerAlpha,
            innerAlpha,
            valFactor,
            type: m.type,
            colorInt: def.colorInt,
            radius: m.radius,
            phase: Math.random() * 6.28
          };
          this.mineralNodes.set(m.id, node);
        }

        node.container.x = lerp(node.container.x, m.x, smooth);
        node.container.y = lerp(node.container.y, m.y, smooth);
        node.sprite.rotation = lerpAngle(node.sprite.rotation, m.angle, smooth);

        const speed = 1.8 + node.valFactor * 3.4;
        const amp = 0.08 + node.valFactor * 0.14;
        const wave = Math.sin(this.elapsed * speed + node.phase);
        node.outerGlow.scale.set(node.baseOuterScale * (1 + wave * amp));
        node.outerGlow.alpha = node.outerAlpha * (0.86 + wave * 0.14);
        node.innerGlow.scale.set(node.baseInnerScale * (1 - wave * (amp * 0.6)));
        node.innerGlow.alpha = node.innerAlpha * (0.9 + wave * 0.1);

        // Ambient glowing dust motes scale with mineral value
        if (node.valFactor > 0.32 && Math.random() < (node.valFactor - 0.3) * 0.085) {
          const ang = Math.random() * Math.PI * 2;
          const dist = node.radius * (0.7 + Math.random() * 0.7);
          this.spawnParticle({
            x: node.container.x + Math.cos(ang) * dist,
            y: node.container.y + Math.sin(ang) * dist,
            vx: Math.cos(ang) * (14 + node.valFactor * 16),
            vy: Math.sin(ang) * (14 + node.valFactor * 16),
            color: node.colorInt,
            scale: 0.65 + node.valFactor * 0.45,
            life: 0.45 + node.valFactor * 0.35,
            back: true
          });
        }
      }

      for (const [id, node] of this.mineralNodes) {
        if (!seen.has(id)) {
          this.layers.minerals.removeChild(node.container);
          node.container.destroy({ children: true });
          this.mineralNodes.delete(id);
        }
      }
    }

    syncAsteroids(asteroids, smooth) {
      const seen = new Set();
      for (const a of asteroids) {
        seen.add(a.id);
        let node = this.asteroidNodes.get(a.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = a.x;
          container.y = a.y;

          const tex = this.atlas.asteroids[a.variant % this.atlas.asteroids.length];
          const sprite = new PIXI.Sprite(tex);
          sprite.anchor.set(0.5);
          sprite.scale.set((a.radius * 2.12) / tex.width);

          const hpBar = new PIXI.Graphics();
          container.addChild(sprite, hpBar);
          this.layers.asteroids.addChild(container);
          node = { container, sprite, hpBar, lastHp: a.hp };
          this.asteroidNodes.set(a.id, node);
        }

        // If wrapped across world, snap instead of lerping across the map
        if (Math.hypot(a.x - node.container.x, a.y - node.container.y) > 400) {
          node.container.x = a.x;
          node.container.y = a.y;
        } else {
          node.container.x = lerp(node.container.x, a.x, smooth);
          node.container.y = lerp(node.container.y, a.y, smooth);
        }
        node.sprite.rotation = lerpAngle(node.sprite.rotation, a.angle, smooth);

        if (node.lastHp !== a.hp) {
          node.lastHp = a.hp;
          node.hpBar.clear();
          if (a.hp < a.maxHp) {
            const ratio = Math.max(0, a.hp / a.maxHp);
            const barW = Math.min(72, a.radius * 1.3);
            node.hpBar.rect(-barW / 2, a.radius + 8, barW, 4).fill(0x161b29);
            node.hpBar.rect(-barW / 2, a.radius + 8, barW * ratio, 4).fill(0xff9f43);
          }
        }
      }

      for (const [id, node] of this.asteroidNodes) {
        if (!seen.has(id)) {
          this.layers.asteroids.removeChild(node.container);
          node.container.destroy({ children: true });
          this.asteroidNodes.delete(id);
        }
      }
    }

    syncProjectiles(projectiles, smooth) {
      const seen = new Set();
      for (const pr of projectiles) {
        seen.add(pr.id);
        let node = this.projectileNodes.get(pr.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = pr.x;
          container.y = pr.y;

          const glow = new PIXI.Sprite(this.atlas.glow);
          glow.anchor.set(0.5);
          glow.tint = pr.colorInt;
          glow.blendMode = 'add';
          glow.alpha = 0.72;
          glow.scale.set(pr.weaponId === 'uranium' ? 0.65 : pr.weaponId === 'railgun' ? 0.58 : 0.36);

          const body = new PIXI.Graphics();
          if (pr.weaponId === 'railgun') {
            body.rect(-14, -2.5, 28, 5).fill(0xffffff);
            body.rect(-18, -4, 36, 8).fill({ color: pr.colorInt, alpha: 0.55 });
          } else if (pr.weaponId === 'uranium') {
            body.circle(0, 0, pr.radius).fill(pr.colorInt);
            body.circle(0, 0, pr.radius * 0.5).fill(0xffffff);
          } else {
            body.rect(-7, -2, 14, 4).fill(pr.colorInt);
            body.rect(-4, -1, 8, 2).fill(0xffffff);
          }
          body.rotation = pr.angle;

          container.addChild(glow, body);
          this.layers.projectiles.addChild(container);
          node = { container, body };
          this.projectileNodes.set(pr.id, node);
        }

        node.container.x = lerp(node.container.x, pr.x, Math.min(1, smooth * 1.4));
        node.container.y = lerp(node.container.y, pr.y, Math.min(1, smooth * 1.4));
        node.body.rotation = pr.angle;
      }

      for (const [id, node] of this.projectileNodes) {
        if (!seen.has(id)) {
          this.layers.projectiles.removeChild(node.container);
          node.container.destroy({ children: true });
          this.projectileNodes.delete(id);
        }
      }
    }

    syncShips(players, selfId, smooth) {
      const seen = new Set();
      for (const p of players) {
        seen.add(p.id);
        let node = this.shipNodes.get(p.id);
        if (!node) {
          const container = new PIXI.Container();
          container.x = p.x;
          container.y = p.y;

          const colorDef = this.CONFIG.SHIP.COLORS.find((c) => c.id === p.colorId) || this.CONFIG.SHIP.COLORS[0];

          const aura = new PIXI.Sprite(this.atlas.glow);
          aura.anchor.set(0.5);
          aura.tint = colorDef.int;
          aura.blendMode = 'add';
          aura.alpha = 0.25;
          aura.scale.set(0.95);

          const shipTex = (p.shipId && this.atlas.shipClasses && this.atlas.shipClasses[p.shipId])
            ? (this.atlas.shipClasses[p.shipId][p.colorId] || this.atlas.ships[p.colorId] || this.atlas.ships.ember)
            : (this.atlas.ships[p.colorId] || this.atlas.ships.ember);
          const sprite = new PIXI.Sprite(shipTex);
          sprite.anchor.set(0.5);
          sprite.scale.set(p.shipScale || 1.18);

          const nameStyle = new PIXI.TextStyle({
            fontFamily: '"Silkscreen", "Chakra Petch", monospace',
            fontSize: 11,
            fill: p.id === selfId ? '#7dff3a' : (p.isBot ? '#9aa9c4' : '#e6edf7'),
            stroke: { color: '#040509', width: 3 }
          });
          const label = new PIXI.Text({ text: p.isBot ? `[BOT] ${p.name}` : p.name, style: nameStyle });
          label.anchor.set(0.5);
          label.y = -34;

          const energyShieldRing = new PIXI.Graphics();
          const hpBar = new PIXI.Graphics();

          // Nebula Bubble Shield layers (hidden unless shieldActive)
          const shieldGroup = new PIXI.Container();
          shieldGroup.visible = false;

          const shieldAura = new PIXI.Sprite(this.atlas.glow);
          shieldAura.anchor.set(0.5);
          shieldAura.tint = 0xb968ff;
          shieldAura.blendMode = 'add';
          shieldAura.alpha = 0.55;
          shieldAura.scale.set(1.15);

          const shieldBubble = new PIXI.Sprite(this.atlas.nebulaBubble);
          shieldBubble.anchor.set(0.5);
          shieldBubble.blendMode = 'add';
          shieldBubble.scale.set(0.62);

          const shieldSwirl = new PIXI.Sprite(this.atlas.nebulaSwirl);
          shieldSwirl.anchor.set(0.5);
          shieldSwirl.blendMode = 'add';
          shieldSwirl.scale.set(0.65);

          shieldGroup.addChild(shieldAura, shieldBubble, shieldSwirl);

          container.addChild(aura, energyShieldRing, sprite, shieldGroup, hpBar, label);
          this.layers.ships.addChild(container);
          node = {
            container,
            aura,
            energyShieldRing,
            sprite,
            shieldGroup,
            shieldAura,
            shieldBubble,
            shieldSwirl,
            hpBar,
            label,
            colorInt: colorDef.int,
            lastShipId: p.shipId || null,
            lastColorId: p.colorId,
            lastHp: -1,
            lastMaxHp: -1,
            lastShield: -1,
            lastMaxShield: -1
          };
          this.shipNodes.set(p.id, node);
        }

        if (node.lastShipId !== (p.shipId || null) || node.lastColorId !== p.colorId) {
          node.lastShipId = p.shipId || null;
          node.lastColorId = p.colorId;
          const nextTex = (p.shipId && this.atlas.shipClasses && this.atlas.shipClasses[p.shipId])
            ? (this.atlas.shipClasses[p.shipId][p.colorId] || this.atlas.ships[p.colorId] || this.atlas.ships.ember)
            : (this.atlas.ships[p.colorId] || this.atlas.ships.ember);
          node.sprite.texture = nextTex;
          node.sprite.scale.set(p.shipScale || 1.18);
        }

        node.container.x = lerp(node.container.x, p.x, smooth);
        node.container.y = lerp(node.container.y, p.y, smooth);
        node.sprite.rotation = lerpAngle(node.sprite.rotation, p.angle, Math.min(1, smooth * 1.3));
        if (p.shipId === 'falcon') node.energyShieldRing.rotation = node.sprite.rotation;

        // Invulnerability blink (skip blink when Nebula Bubble is clearly visible)
        node.sprite.alpha = (!p.shieldActive && p.invuln) ? (Math.sin(this.elapsed * 28) > 0 ? 0.95 : 0.35) : 1;

        // Swirling Nebula Bubble Shield animation
        if (p.shieldActive) {
          node.shieldGroup.visible = true;
          const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.05;
          node.shieldGroup.scale.set(pulse);
          node.shieldBubble.rotation = this.elapsed * 0.65;
          node.shieldSwirl.rotation = -this.elapsed * 1.35;
          const expiring = p.shieldRemainingMs > 0 && p.shieldRemainingMs < 1100;
          node.shieldGroup.alpha = expiring ? (Math.sin(this.elapsed * 30) > 0 ? 0.95 : 0.35) : 0.95;

          if (Math.random() < 0.32) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 34 + Math.random() * 6;
            this.spawnParticle({
              x: node.container.x + Math.cos(ang) * rad,
              y: node.container.y + Math.sin(ang) * rad,
              vx: Math.cos(ang + 1.2) * 26,
              vy: Math.sin(ang + 1.2) * 26,
              color: Math.random() > 0.5 ? 0xe056fd : 0x5ef2ff,
              scale: 0.75,
              life: 0.38,
              back: true
            });
          }
        } else {
          node.shieldGroup.visible = false;
        }

        // Thruster exhaust sparks when moving fast (extra lime-cyan jet when Sprinting!)
        const speed = Math.hypot(p.vx, p.vy);
        const hasMultiThrusters = p.shipId === 'falcon' || (Array.isArray(p.shipExhaustLanes) && p.shipExhaustLanes.length > 0);
        if (speed > 65 && Math.random() < (p.sprintActive ? 0.96 : (hasMultiThrusters ? 0.88 : 0.55))) {
          const backDist = p.shipExhaustOffset || 19;
          const rot = node.sprite.rotation;
          const backX = node.container.x - Math.cos(rot) * backDist;
          const backY = node.container.y - Math.sin(rot) * backDist;
          if (hasMultiThrusters) {
            const perpX = -Math.sin(rot);
            const perpY = Math.cos(rot);
            const lanes = Array.isArray(p.shipExhaustLanes) && p.shipExhaustLanes.length > 0
              ? p.shipExhaustLanes
              : [-5.5, 0, 5.5];
            const lane = lanes[Math.floor(Math.random() * lanes.length)];
            const sparkCol = p.sprintActive
              ? (Math.random() > 0.4 ? 0x7dff3a : 0x5ef2ff)
              : (Math.abs(lane) < 10 ? 0xff9f43 : (Math.random() > 0.35 ? 0x5ef2ff : 0xffd23f));
            this.spawnParticle({
              x: backX + perpX * lane,
              y: backY + perpY * lane,
              vx: -Math.cos(rot) * (95 + Math.random() * 75),
              vy: -Math.sin(rot) * (95 + Math.random() * 75),
              color: sparkCol,
              scale: p.sprintActive ? 1.2 : (Math.abs(lane) < 10 ? 1.08 : 0.86),
              life: 0.25,
              back: true
            });
          } else {
            this.spawnParticle({
              x: backX + (Math.random() - 0.5) * 6,
              y: backY + (Math.random() - 0.5) * 6,
              vx: -Math.cos(rot) * ((p.sprintActive ? 120 : 60) + Math.random() * 60),
              vy: -Math.sin(rot) * ((p.sprintActive ? 120 : 60) + Math.random() * 60),
              color: p.sprintActive ? (Math.random() > 0.4 ? 0x7dff3a : 0x5ef2ff) : (Math.random() > 0.4 ? 0xffb84d : 0x5ef2ff),
              scale: p.sprintActive ? 1.15 : 0.9,
              life: p.sprintActive ? 0.28 : 0.22,
              back: true
            });
          }
        }

        // Subtle passive energy shield aura (Solo Expedition ship classes)
        const sVal = p.shield || 0;
        const sMax = p.maxShield || 0;
        if (node.lastShield !== sVal || node.lastMaxShield !== sMax || node.lastHp !== p.hp || node.lastMaxHp !== p.maxHp) {
          node.lastHp = p.hp;
          node.lastMaxHp = p.maxHp;
          node.lastShield = sVal;
          node.lastMaxShield = sMax;

          node.energyShieldRing.clear();
          if (sMax > 0 && sVal > 0) {
            const sRatio = Math.max(0, Math.min(1, sVal / sMax));
            const r = p.shipShieldRadius || Math.round(24 * ((p.shipScale || 1.18) / 1.18));
            if (p.shipId === 'falcon') {
              node.energyShieldRing.ellipse(0, 0, r + 8, r - 8).stroke({ width: 2, color: 0x5ef2ff, alpha: 0.16 + sRatio * 0.29 });
              node.energyShieldRing.ellipse(0, 0, r + 8, r - 8).fill({ color: 0x5ef2ff, alpha: 0.03 + sRatio * 0.04 });
            } else {
              node.energyShieldRing.circle(0, 0, r).stroke({ width: 2, color: 0x5ef2ff, alpha: 0.16 + sRatio * 0.29 });
              node.energyShieldRing.circle(0, 0, r).fill({ color: 0x5ef2ff, alpha: 0.03 + sRatio * 0.04 });
            }
          }

          node.energyShieldRing.rotation = node.sprite.rotation;
          const ratio = Math.max(0, Math.min(1, p.hp / p.maxHp));
          const barW = 42;
          const hpColor = ratio > 0.55 ? 0x3de68c : ratio > 0.28 ? 0xffd23f : 0xff4757;
          node.hpBar.clear();
          if (sMax > 0) {
            const sRatio = Math.max(0, Math.min(1, sVal / sMax));
            node.hpBar.rect(-barW / 2 - 1, 21, barW + 2, 5).fill(0x090c14);
            node.hpBar.rect(-barW / 2, 22, barW * sRatio, 3).fill(0x5ef2ff);
            node.hpBar.rect(-barW / 2 - 1, 26, barW + 2, 6).fill(0x090c14);
            node.hpBar.rect(-barW / 2, 27, barW * ratio, 4).fill(hpColor);
          } else {
            node.hpBar.rect(-barW / 2 - 1, 25, barW + 2, 6).fill(0x090c14);
            node.hpBar.rect(-barW / 2, 26, barW * ratio, 4).fill(hpColor);
          }
        }
      }

      for (const [id, node] of this.shipNodes) {
        if (!seen.has(id)) {
          this.layers.ships.removeChild(node.container);
          node.container.destroy({ children: true });
          this.shipNodes.delete(id);
        }
      }
    }

    drawMagnetEffects(snapshot, selfId) {
      const g = this.magnetGraphic;
      g.clear();
      if (!snapshot || !snapshot.players || !snapshot.minerals) return;

      for (const p of snapshot.players) {
        if (!p.magnetRadius || p.magnetRadius <= 0) continue;
        const shipNode = this.shipNodes.get(p.id);
        const sx = shipNode ? shipNode.container.x : p.x;
        const sy = shipNode ? shipNode.container.y : p.y;

        // Subtle pulsing field ring for the player's own equipped magnet
        if (p.id === selfId) {
          const pulseAlpha = 0.08 + 0.04 * Math.sin(this.elapsed * 3.5);
          g.circle(sx, sy, p.magnetRadius).stroke({ width: 1.5, color: 0x5ef2ff, alpha: pulseAlpha });
        }

        // Faint magnetic tractor beams pulling nearby ores & alien drops
        for (const m of snapshot.minerals) {
          const mNode = this.mineralNodes.get(m.id);
          const mx = mNode ? mNode.container.x : m.x;
          const my = mNode ? mNode.container.y : m.y;
          const dist = Math.hypot(mx - sx, my - sy);
          if (dist < p.magnetRadius + m.radius && dist > 16) {
            const strength = 1 - dist / (p.magnetRadius + m.radius);
            const def = this.CONFIG.MINERALS[m.type];
            g.moveTo(sx, sy).lineTo(mx, my).stroke({
              width: 1.5,
              color: def ? def.colorInt : 0x5ef2ff,
              alpha: 0.14 + strength * 0.34
            });
          }
        }
        if (snapshot.drops) {
          for (const dr of snapshot.drops) {
            const dNode = this.dropNodes.get(dr.id);
            const dx = dNode ? dNode.container.x : dr.x;
            const dy = dNode ? dNode.container.y : dr.y;
            const dist = Math.hypot(dx - sx, dy - sy);
            if (dist < p.magnetRadius + dr.radius + 14 && dist > 16) {
              g.moveTo(sx, sy).lineTo(dx, dy).stroke({
                width: 1.5,
                color: dr.colorInt || 0xffd23f,
                alpha: 0.35
              });
            }
          }
        }
      }
    }

    setHoverTarget(target) {
      this.hoveredTarget = target;
    }

    drawHoverReticle() {
      const g = this.hoverGraphic;
      g.clear();
      if (!this.hoveredTarget) return;

      const t = this.hoveredTarget;
      const pad = 7 + Math.sin(this.elapsed * 8) * 2;
      const r = t.radius + pad;
      const arm = Math.max(6, Math.min(14, r * 0.35));
      const x = t.x;
      const y = t.y;
      const col = t.colorInt || 0xffffff;

      // Four crisp pixel scanner corners
      // Top-left
      g.moveTo(x - r, y - r + arm).lineTo(x - r, y - r).lineTo(x - r + arm, y - r);
      // Top-right
      g.moveTo(x + r - arm, y - r).lineTo(x + r, y - r).lineTo(x + r, y - r + arm);
      // Bottom-right
      g.moveTo(x + r, y + r - arm).lineTo(x + r, y + r).lineTo(x + r - arm, y + r);
      // Bottom-left
      g.moveTo(x - r + arm, y + r).lineTo(x - r, y + r).lineTo(x - r, y + r - arm);

      g.stroke({ width: 2, color: col, alpha: 0.92 });
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          if (pt.sprite.parent) pt.sprite.parent.removeChild(pt.sprite);
          pt.sprite.destroy();
          this.particles.splice(i, 1);
          continue;
        }
        const k = pt.life / pt.maxLife;
        pt.sprite.x += pt.vx * dt;
        pt.sprite.y += pt.vy * dt;
        pt.vx *= Math.pow(pt.drag, dt * 60);
        pt.vy *= Math.pow(pt.drag, dt * 60);
        pt.sprite.alpha = pt.startAlpha * (1 - k);
        pt.sprite.scale.set(lerp(pt.startScale, pt.endScale, k));
      }
    }

    updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life += dt;
        if (ft.life >= ft.maxLife) {
          this.layers.overlay.removeChild(ft.sprite);
          ft.sprite.destroy();
          this.floatingTexts.splice(i, 1);
          continue;
        }
        ft.sprite.y += ft.vy * dt;
        ft.sprite.alpha = 1 - Math.pow(ft.life / ft.maxLife, 2);
      }
    }
  }

  window.KosmoRenderer = KosmoRenderer;
})();
