(function (root) {
  const KOSMO_CONFIG = {
    WORLD: {
      WIDTH: 3600,
      HEIGHT: 3600,
      TICK_RATE: 30,
      MAX_MINERALS: 120,
      MAX_ASTEROIDS: 34,
      BOT_TARGET_POPULATION: 5
    },

    TEST_MODE: {
      ENABLED: false,
      STARTING_MONEY: 9999999,
      ALLOW_SHIELD_ALWAYS: true
    },

    SHIP: {
      RADIUS: 18,
      BASE_MAX_HP: 100,
      HP_UPGRADE_STEP: 30,
      HP_UPGRADE_BASE_COST: 180,
      HP_UPGRADE_COST_MULT: 1.88,
      HP_UPGRADE_MAX_LEVEL: 5,
      REPAIR_NO_DAMAGE_MS: 5000,
      REPAIR_HEAL_PCT: 0.40,
      REPAIR_COST_PER_HP: 1.25,
      REPAIR_MIN_COST: 20,
      ACCEL: 720,
      MAX_SPEED: 340,
      DRAG: 0.94,
      PICKUP_RADIUS: 26,
      INVULN_MS: 900,
      COLORS: [
        { id: 'ember', name: 'Ember', hex: '#ff5d47', int: 0xff5d47 },
        { id: 'cobalt', name: 'Cobalt', hex: '#3fa9ff', int: 0x3fa9ff },
        { id: 'volt', name: 'Volt', hex: '#ffd23f', int: 0xffd23f },
        { id: 'jade', name: 'Jade', hex: '#3de68c', int: 0x3de68c },
        { id: 'plasma', name: 'Plasma', hex: '#e056fd', int: 0xe056fd }
      ]
    },

    TOOLS: {
      magnet: {
        id: 'magnet',
        name: 'Ore Magnet',
        desc: 'Pulls nearby minerals toward your ship. Upgrade for wider range & stronger pull.',
        levels: [
          { level: 0, label: 'None', price: 0, radius: 0, pullSpeed: 0 },
          { level: 1, label: 'Lv.1 Weak', price: 100, radius: 56, pullSpeed: 210 },
          { level: 2, label: 'Lv.2 Mild', price: 260, radius: 85, pullSpeed: 310 },
          { level: 3, label: 'Lv.3 Strong', price: 580, radius: 118, pullSpeed: 430 },
          { level: 4, label: 'Lv.4 Heavy', price: 1200, radius: 153, pullSpeed: 560 },
          { level: 5, label: 'Lv.5 Singularity', price: 2200, radius: 192, pullSpeed: 720 }
        ]
      }
    },

    NEBULA_SHIELD: {
      DURATION_MS: 4500,
      COOLDOWN_MS: 14000,
      LEADER_WEALTH_PCT: 0.20,
      MIN_THRESHOLD: 200
    },

    MINERAL_SIZES: [
      { id: 'small', label: 'Small', radius: 10, valueMult: 1.0, weight: 54 },
      { id: 'medium', label: 'Medium', radius: 15, valueMult: 1.8, weight: 33 },
      { id: 'large', label: 'Large', radius: 21, valueMult: 3.1, weight: 13 }
    ],

    MINERALS: {
      copper: {
        id: 'copper',
        name: 'Copper',
        baseValue: 8,
        weight: 44,
        color: '#e07a3d',
        colorInt: 0xe07a3d,
        highlight: '#ffb780',
        glow: 0xe07a3d,
        rarity: 'Common'
      },
      redstone: {
        id: 'redstone',
        name: 'Redstone',
        baseValue: 28,
        weight: 0,
        color: '#ff3b4e',
        colorInt: 0xff3b4e,
        highlight: '#ff9ea7',
        glow: 0xff2842,
        rarity: 'Conductive'
      },
      gold: {
        id: 'gold',
        name: 'Gold',
        baseValue: 22,
        weight: 26,
        color: '#ffd23f',
        colorInt: 0xffd23f,
        highlight: '#fff3a8',
        glow: 0xffc824,
        rarity: 'Uncommon'
      },
      titanium: {
        id: 'titanium',
        name: 'Titanium',
        baseValue: 50,
        weight: 16,
        color: '#b8d0e8',
        colorInt: 0xb8d0e8,
        highlight: '#ffffff',
        glow: 0x8ec5ff,
        rarity: 'Rare'
      },
      diamond: {
        id: 'diamond',
        name: 'Diamond',
        baseValue: 105,
        weight: 9.5,
        color: '#5ef2ff',
        colorInt: 0x5ef2ff,
        highlight: '#e6ffff',
        glow: 0x3ee8ff,
        rarity: 'Epic'
      },
      uranium: {
        id: 'uranium',
        name: 'Uranium',
        baseValue: 210,
        weight: 4.5,
        color: '#7dff3a',
        colorInt: 0x7dff3a,
        highlight: '#e3ffba',
        glow: 0x6bff2b,
        rarity: 'Radioactive'
      },
      antimatter: {
        id: 'antimatter',
        name: 'Antimatter',
        baseValue: 360,
        weight: 0,
        color: '#d64cff',
        colorInt: 0xd64cff,
        highlight: '#f7d4ff',
        glow: 0xc22bff,
        rarity: 'Singularity'
      }
    },

    ASTEROID_SIZES: {
      small: {
        id: 'small',
        label: 'Small',
        radius: 26,
        hp: 70,
        impactDamage: 32,
        moneyDrainPct: 0.08,
        minDrain: 12,
        maxDrain: 75,
        speedMin: 35,
        speedMax: 78,
        weight: 48
      },
      medium: {
        id: 'medium',
        label: 'Medium',
        radius: 44,
        hp: 175,
        impactDamage: 62,
        moneyDrainPct: 0.15,
        minDrain: 30,
        maxDrain: 200,
        speedMin: 22,
        speedMax: 52,
        weight: 34
      },
      large: {
        id: 'large',
        label: 'Large',
        radius: 66,
        hp: 380,
        impactDamage: 108,
        moneyDrainPct: 0.24,
        minDrain: 65,
        maxDrain: 450,
        speedMin: 12,
        speedMax: 30,
        weight: 18
      }
    },

    WEAPON_UPGRADE: {
      MAX_LEVEL: 5,
      DAMAGE_PCT_PER_LEVEL: 0.22,
      FIRE_RATE_MULT_PER_LEVEL: 0.94,
      COST_MULT_PER_LEVEL: 1.65,
      MIN_BASE_COST: 100,
      PRICE_RATIO: 0.48
    },

    WEAPONS: {
      pulse: {
        id: 'pulse',
        name: 'Pulse Laser',
        price: 0,
        damage: 14,
        fireRateMs: 250,
        projectileSpeed: 760,
        projectileRadius: 4,
        lifetimeMs: 1100,
        pellets: 1,
        spread: 0.02,
        parallelOffset: 0,
        color: '#ff9f43',
        colorInt: 0xff9f43,
        desc: 'Reliable starter laser bolt.'
      },
      twin: {
        id: 'twin',
        name: 'Twin Blasters',
        price: 240,
        damage: 11,
        fireRateMs: 230,
        projectileSpeed: 820,
        projectileRadius: 4,
        lifetimeMs: 1150,
        pellets: 2,
        spread: 0.015,
        parallelOffset: 9,
        color: '#4cd3ff',
        colorInt: 0x4cd3ff,
        desc: 'Dual parallel rapid-fire barrels.'
      },
      scatter: {
        id: 'scatter',
        name: 'Scatter Cannon',
        price: 550,
        damage: 13,
        fireRateMs: 500,
        projectileSpeed: 680,
        projectileRadius: 4,
        lifetimeMs: 720,
        pellets: 5,
        spread: 0.28,
        parallelOffset: 0,
        color: '#ff5277',
        colorInt: 0xff5277,
        desc: '5-pellet cosmic burst for close fights.'
      },
      railgun: {
        id: 'railgun',
        name: 'Hyper Railgun',
        price: 1100,
        damage: 78,
        fireRateMs: 540,
        projectileSpeed: 1320,
        projectileRadius: 6,
        lifetimeMs: 1350,
        pellets: 1,
        spread: 0,
        parallelOffset: 0,
        knockback: 240,
        color: '#5ef2ff',
        colorInt: 0x5ef2ff,
        desc: 'High-velocity slug with heavy impact.'
      },
      prism_laser: {
        id: 'prism_laser',
        name: 'Prism Beam',
        price: 1600,
        isBeam: true,
        beamRange: 560,
        beamWidth: 11,
        damage: 58,
        fireRateMs: 360,
        projectileSpeed: 2000,
        projectileRadius: 6,
        lifetimeMs: 220,
        pellets: 1,
        spread: 0,
        parallelOffset: 0,
        knockback: 110,
        color: '#00f5d4',
        colorInt: 0x00f5d4,
        desc: 'Instant piercing plasma beam that slices through multiple targets.'
      },
      uranium: {
        id: 'uranium',
        name: 'Uranium Plasma',
        price: 2100,
        damage: 74,
        splashRadius: 68,
        splashDamage: 26,
        fireRateMs: 420,
        projectileSpeed: 760,
        projectileRadius: 8,
        lifetimeMs: 1450,
        pellets: 1,
        spread: 0.03,
        parallelOffset: 0,
        color: '#7dff3a',
        colorInt: 0x7dff3a,
        desc: 'Radioactive orbs that burst on impact.'
      }
    },

    ABILITIES: {
      dash: {
        id: 'dash',
        keyLabel: 'SPC',
        name: 'Warp Dash',
        cooldownMs: 5500,
        impulse: 920,
        invulnMs: 340,
        color: '#5ef2ff',
        colorInt: 0x5ef2ff,
        desc: 'Explosive phase-dash burst with brief invulnerability.'
      },
      mega_beam: {
        id: 'mega_beam',
        keyLabel: 'R',
        name: 'Solar Beam',
        cooldownMs: 11000,
        range: 820,
        width: 34,
        damage: 135,
        recoil: 260,
        color: '#ffd23f',
        colorInt: 0xffd23f,
        desc: 'Giant piercing hyper-laser that vaporizes everything in line.'
      },
      arc_lightning: {
        id: 'arc_lightning',
        keyLabel: 'C',
        name: 'Arc Storm',
        cooldownMs: 9000,
        range: 440,
        hopRange: 250,
        maxTargets: 4,
        damage: 68,
        decay: 0.84,
        color: '#b968ff',
        colorInt: 0xb968ff,
        desc: 'Chain lightning bolt jumping across up to 4 nearby targets.'
      },
      nova_pulse: {
        id: 'nova_pulse',
        keyLabel: 'V',
        name: 'Nova Pulse',
        cooldownMs: 12000,
        radius: 255,
        damage: 85,
        knockback: 460,
        color: '#ff4d94',
        colorInt: 0xff4d94,
        desc: 'Shockwave ring that blasts foes away and erases enemy bullets.'
      }
    },

    SPRINT: {
      SOLO_MAX_LEVEL: 5,
      MP_MAX_WORTH: 1200,
      SPEED_MULT: 1.42,
      ACCEL_MULT: 1.45,
      MAX_STAMINA: 100,
      DRAIN_PER_SEC: 34,
      REGEN_PER_SEC: 22,
      REGEN_DELAY_MS: 800
    },

    SINGLEPLAYER: {
      WORLD_WIDTH: 4200,
      WORLD_HEIGHT: 4200,
      MAX_MINERALS: 115,
      STATION: {
        radius: 135,
        dockRadius: 230,
        safeZoneRadius: 340,
        healPerSec: 8,
        repairCostFlat: 0
      },
      QUANTUM_BAG: {
        capacity: 500
      },
      PORTAL: {
        radius: 64,
        interactRadius: 125
      },
      LEVELING: {
        maxLevel: 30,
        xpBase: 80,
        xpGrowth: 1.42,
        hpPerLevel: 15,
        dmgPctPerLevel: 0.06
      },
      SHIELD: {
        REGEN_DELAY_MS: 5500,
        BREAK_DELAY_MS: 8000,
        BOSS_REGEN_MULT: 0.50,
        STATION_REGEN_MULT: 3.5
      },
      SHIPS: {
        scout: {
          id: 'scout',
          name: 'MK-I Star Scout',
          price: 0,
          baseHp: 100,
          speedMult: 1.00,
          baseShield: 30,
          baseShieldRegen: 2,
          scale: 1.18,
          desc: 'Balanced starter starfighter with a light energy deflector.'
        },
        interceptor: {
          id: 'interceptor',
          name: 'MK-II Nova Interceptor',
          price: 650,
          baseHp: 145,
          speedMult: 1.14,
          baseShield: 65,
          baseShieldRegen: 3,
          scale: 1.24,
          desc: 'Swept-wing dart built for rapid ore runs and fast flanking.'
        },
        falcon: {
          id: 'falcon',
          name: 'Orbital Falcon',
          price: 1200,
          baseHp: 190,
          speedMult: 1.32,
          baseShield: 105,
          baseShieldRegen: 4,
          scale: 0.62,
          shieldRadius: 40,
          muzzleOffset: 44,
          exhaustOffset: 44,
          spriteUrl: '/assets/ships/orbital_falcon.png',
          desc: 'Upgraded heavy orbital booster with swept combat wings, cyan canopy, and triple plasma thrusters.'
        },
        vanguard: {
          id: 'vanguard',
          name: 'MK-III Ares Vanguard',
          price: 1900,
          baseHp: 215,
          speedMult: 1.22,
          baseShield: 120,
          baseShieldRegen: 5,
          scale: 1.32,
          desc: 'Twin-prong assault hull with reinforced plating and mid-tier shields.'
        },
        titan_cruiser: {
          id: 'titan_cruiser',
          name: 'MK-IV Hercules Cruiser',
          price: 4600,
          baseHp: 320,
          speedMult: 1.30,
          baseShield: 200,
          baseShieldRegen: 7,
          scale: 1.40,
          desc: 'Heavy armored corvette equipped with dual shield emitters.'
        },
        singularity: {
          id: 'singularity',
          name: 'MK-V Hammerhead Dreadnought',
          price: 10500,
          baseHp: 460,
          speedMult: 1.42,
          baseShield: 300,
          baseShieldRegen: 10,
          scale: 0.62,
          shieldRadius: 54,
          muzzleOffset: 56,
          exhaustOffset: 52,
          exhaustLanes: [-26, -9, 9, 26],
          spriteUrl: '/assets/ships/mk5_dreadnought.png',
          desc: 'Apex battleship: hammerhead command bridge, broadside turret batteries, and quad heavy thrusters.'
        }
      },
      UPGRADES: {
        speed: {
          id: 'speed',
          name: 'Thruster Drive',
          desc: 'Boosts ship acceleration and top cruising speed.',
          levels: [
            { level: 0, label: 'Stock', price: 0, mult: 1.00 },
            { level: 1, label: 'Lv.1 Ion', price: 160, mult: 1.14 },
            { level: 2, label: 'Lv.2 Pulse', price: 400, mult: 1.28 },
            { level: 3, label: 'Lv.3 Nova', price: 900, mult: 1.42 },
            { level: 4, label: 'Lv.4 Warp', price: 1850, mult: 1.56 },
            { level: 5, label: 'Lv.5 Slipstream', price: 3400, mult: 1.72 }
          ]
        },
        cargo: {
          id: 'cargo',
          name: 'Cargo Hold',
          desc: 'Expands total ore & salvage units you can carry back to base.',
          levels: [
            { level: 0, label: 'Stock', price: 0, capacity: 24 },
            { level: 1, label: 'Lv.1 Bay', price: 140, capacity: 42 },
            { level: 2, label: 'Lv.2 Hauler', price: 360, capacity: 66 },
            { level: 3, label: 'Lv.3 Freighter', price: 820, capacity: 98 },
            { level: 4, label: 'Lv.4 Vault', price: 1700, capacity: 140 },
            { level: 5, label: 'Lv.5 Leviathan', price: 3200, capacity: 200 }
          ]
        },
        extractor: {
          id: 'extractor',
          name: 'Mining Extractor',
          desc: 'Increases market sell payout and damage dealt to asteroids.',
          levels: [
            { level: 0, label: 'Stock', price: 0, sellBonusPct: 0, asteroidDmgMult: 1.0 },
            { level: 1, label: 'Lv.1 Refinery', price: 180, sellBonusPct: 0.15, asteroidDmgMult: 1.3 },
            { level: 2, label: 'Lv.2 Smelter', price: 440, sellBonusPct: 0.30, asteroidDmgMult: 1.65 },
            { level: 3, label: 'Lv.3 Resonance', price: 980, sellBonusPct: 0.48, asteroidDmgMult: 2.05 },
            { level: 4, label: 'Lv.4 Singularity', price: 2000, sellBonusPct: 0.68, asteroidDmgMult: 2.5 },
            { level: 5, label: 'Lv.5 Quantum', price: 3600, sellBonusPct: 0.90, asteroidDmgMult: 3.0 }
          ]
        },
        shieldRegen: {
          id: 'shieldRegen',
          name: 'Shield Regenerator',
          desc: 'Increases automatic out-of-combat shield regeneration per second.',
          levels: [
            { level: 0, label: 'Stock', price: 0, flatBonus: 0, mult: 1.00 },
            { level: 1, label: 'Capacitor', price: 220, flatBonus: 1, mult: 1.12 },
            { level: 2, label: 'Dynamo', price: 540, flatBonus: 2, mult: 1.24 },
            { level: 3, label: 'Flux Core', price: 1180, flatBonus: 3, mult: 1.38 },
            { level: 4, label: 'Aegis Grid', price: 2400, flatBonus: 4, mult: 1.52 },
            { level: 5, label: 'Singularity Matrix', price: 4600, flatBonus: 6, mult: 1.70 }
          ]
        }
      },
      EXTRA_WEAPONS: {
        antimatter: {
          id: 'antimatter',
          name: 'Antimatter Cannon',
          price: 4800,
          damage: 118,
          splashRadius: 92,
          splashDamage: 48,
          fireRateMs: 460,
          projectileSpeed: 840,
          projectileRadius: 9,
          lifetimeMs: 1500,
          pellets: 2,
          spread: 0.09,
          parallelOffset: 8,
          color: '#d64cff',
          colorInt: 0xd64cff,
          desc: 'Twin void-matter charges that detonate in violent rifts.'
        }
      },
      ITEMS: {
        copper: { id: 'copper', category: 'mineral', name: 'Copper', color: '#e07a3d', colorInt: 0xe07a3d, value: 10 },
        redstone: { id: 'redstone', category: 'mineral', name: 'Redstone', color: '#ff3b4e', colorInt: 0xff3b4e, value: 28 },
        titanium: { id: 'titanium', category: 'mineral', name: 'Titanium', color: '#b8d0e8', colorInt: 0xb8d0e8, value: 68 },
        diamond: { id: 'diamond', category: 'mineral', name: 'Diamond', color: '#5ef2ff', colorInt: 0x5ef2ff, value: 155 },
        antimatter: { id: 'antimatter', category: 'mineral', name: 'Antimatter', color: '#d64cff', colorInt: 0xd64cff, value: 360 },
        rust_scrap: { id: 'rust_scrap', category: 'scrap', name: 'Drone Scrap', color: '#d99259', colorInt: 0xd99259, value: 18 },
        circuit_core: { id: 'circuit_core', category: 'scrap', name: 'Redstone Circuit', color: '#ff4d5e', colorInt: 0xff4d5e, value: 48 },
        aegis_alloy: { id: 'aegis_alloy', category: 'scrap', name: 'Titan Alloy', color: '#7dc4ff', colorInt: 0x7dc4ff, value: 115 },
        void_crystal: { id: 'void_crystal', category: 'scrap', name: 'Singularity Core', color: '#d64cff', colorInt: 0xd64cff, value: 275 },
        quantum_cell: { id: 'quantum_cell', category: 'scrap', name: 'Quantum Cell', color: '#5ef2ff', colorInt: 0x5ef2ff, value: 180 }
      },
      ENEMIES: {
        harvester_beetle: {
          id: 'harvester_beetle',
          name: 'Ore Beetle',
          behavior: 'passive',
          radius: 20,
          baseHp: 58,
          hpPerLv: 22,
          baseSpeed: 96,
          chaseSpeed: 155,
          aggroRadius: 320,
          attackRange: 250,
          baseDamage: 8,
          dmgPerLv: 3,
          fireRateMs: 1350,
          projSpeed: 390,
          projColor: '#ffad5e',
          projColorInt: 0xffad5e,
          xpBase: 28,
          xpPerLv: 12,
          drops: ['rust_scrap'],
          color: '#e09a52',
          colorInt: 0xe09a52
        },
        patrol_orb: {
          id: 'patrol_orb',
          name: 'Patrol Orb',
          behavior: 'hostile',
          radius: 21,
          baseHp: 64,
          hpPerLv: 26,
          baseSpeed: 115,
          chaseSpeed: 185,
          aggroRadius: 360,
          attackRange: 310,
          baseDamage: 9,
          dmgPerLv: 3,
          fireRateMs: 1180,
          projSpeed: 440,
          projColor: '#ff5268',
          projColorInt: 0xff5268,
          xpBase: 36,
          xpPerLv: 15,
          drops: ['rust_scrap'],
          color: '#ff6470',
          colorInt: 0xff6470
        },
        circuit_mite: {
          id: 'circuit_mite',
          name: 'Circuit Mite',
          behavior: 'passive',
          radius: 22,
          baseHp: 108,
          hpPerLv: 32,
          baseSpeed: 105,
          chaseSpeed: 172,
          aggroRadius: 340,
          attackRange: 280,
          baseDamage: 11,
          dmgPerLv: 3,
          fireRateMs: 1120,
          projSpeed: 455,
          projColor: '#ff4257',
          projColorInt: 0xff4257,
          xpBase: 52,
          xpPerLv: 18,
          drops: ['circuit_core'],
          color: '#ff4d63',
          colorInt: 0xff4d63
        },
        turret_crawler: {
          id: 'turret_crawler',
          name: 'Hex Crawler',
          behavior: 'hostile',
          radius: 26,
          baseHp: 140,
          hpPerLv: 42,
          baseSpeed: 88,
          chaseSpeed: 142,
          aggroRadius: 400,
          attackRange: 350,
          baseDamage: 10,
          dmgPerLv: 3,
          pellets: 3,
          spread: 0.24,
          fireRateMs: 1450,
          projSpeed: 430,
          projColor: '#ff7043',
          projColorInt: 0xff7043,
          xpBase: 68,
          xpPerLv: 22,
          drops: ['circuit_core', 'aegis_alloy'],
          color: '#ff7e52',
          colorInt: 0xff7e52
        },
        titan_sentinel: {
          id: 'titan_sentinel',
          name: 'Titan Sentinel',
          behavior: 'hostile',
          radius: 29,
          baseHp: 210,
          hpPerLv: 56,
          baseSpeed: 102,
          chaseSpeed: 162,
          aggroRadius: 430,
          attackRange: 390,
          baseDamage: 16,
          dmgPerLv: 4,
          pellets: 2,
          spread: 0.12,
          fireRateMs: 1100,
          projSpeed: 520,
          projColor: '#5eb8ff',
          projColorInt: 0x5eb8ff,
          xpBase: 105,
          xpPerLv: 30,
          drops: ['aegis_alloy'],
          color: '#6ec5ff',
          colorInt: 0x6ec5ff
        },
        void_wraith: {
          id: 'void_wraith',
          name: 'Void Wraith',
          behavior: 'hostile',
          radius: 30,
          baseHp: 270,
          hpPerLv: 74,
          baseSpeed: 120,
          chaseSpeed: 198,
          aggroRadius: 460,
          attackRange: 420,
          baseDamage: 19,
          dmgPerLv: 5,
          pellets: 3,
          spread: 0.2,
          fireRateMs: 1020,
          projSpeed: 550,
          projColor: '#d64cff',
          projColorInt: 0xd64cff,
          xpBase: 155,
          xpPerLv: 42,
          drops: ['void_crystal'],
          color: '#df6bff',
          colorInt: 0xdf6bff
        },
        aegis_probe: {
          id: 'aegis_probe',
          name: 'Aegis Probe',
          behavior: 'hostile',
          melee: true,
          radius: 24,
          baseHp: 165,
          hpPerLv: 44,
          baseSpeed: 92,
          chaseSpeed: 164,
          aggroRadius: 440,
          attackRange: 0,
          baseDamage: 14,
          dmgPerLv: 4,
          fireRateMs: 0,
          projSpeed: 0,
          projColor: '#5ef2ff',
          projColorInt: 0x5ef2ff,
          xpBase: 95,
          xpPerLv: 28,
          drops: ['aegis_alloy'],
          color: '#ffc35e',
          colorInt: 0xffc35e,
          spriteUrl: '/assets/enemies/aegis_probe_core.png',
          bladeSpriteUrl: '/assets/enemies/aegis_probe_blade.png',
          blades: {
            count: 3,
            idleRadius: 40,
            attackRadius: 112,
            shieldRadius: 28,
            engageRange: 210,
            spinIdle: 1.6,
            spinAttack: 4.2,
            spinShield: 6.5,
            hitRadius: 15,
            hitCooldownMs: 650,
            shieldRange: 360,
            shieldDurationMs: 2200,
            shieldDamageMult: 0.12
          }
        }
      },
      BOSS_ARENA: {
        width: 1560,
        height: 1560,
        coopHpPerExtraPlayer: 0.72,
        coopDmgPerExtraPlayer: 0.08,
        coopMaxDmgBonus: 0.24,
        coopRewardPerExtraPlayer: 0.22
      },
      BOSSES: {
        boss_1: {
          id: 'boss_1',
          name: 'SOLAR ARCHON',
          role: 'RANGED SIEGE ARTILLERY',
          fromMapId: 'sector_1',
          unlocksMapId: 'sector_2',
          recommendedLevel: 2,
          baseHp: 1650,
          radius: 46,
          moveSpeed: 38,
          contactDamage: 34,
          laserDamage: 56,
          orbDamage: 18,
          meteorDamage: 48,
          patterns: ['twin_laser', 'fan_volley', 'solar_spiral', 'meteor_rings'],
          rewardMoney: 620,
          rewardXp: 260,
          drops: ['redstone', 'quantum_cell'],
          color: '#ff9f43',
          colorInt: 0xff9f43,
          accentColor: '#ffd23f'
        },
        boss_2: {
          id: 'boss_2',
          name: 'CRIMSON CHARGER',
          role: 'HIGH-SPEED RAMMING STRIKER',
          fromMapId: 'sector_2',
          unlocksMapId: 'sector_3',
          recommendedLevel: 5,
          baseHp: 3400,
          radius: 42,
          moveSpeed: 195,
          contactDamage: 50,
          chargeDamage: 76,
          laserDamage: 54,
          orbDamage: 27,
          meteorDamage: 60,
          patterns: ['triple_charge', 'blade_rush', 'shock_slam', 'fan_volley'],
          rewardMoney: 1250,
          rewardXp: 490,
          drops: ['titanium', 'quantum_cell'],
          color: '#ff3b4e',
          colorInt: 0xff3b4e,
          accentColor: '#ff8a5b'
        },
        boss_3: {
          id: 'boss_3',
          name: 'AEGIS SOVEREIGN',
          role: 'TACTICAL BEAM SENTINEL',
          fromMapId: 'sector_3',
          unlocksMapId: 'sector_4',
          recommendedLevel: 8,
          baseHp: 6800,
          radius: 48,
          moveSpeed: 102,
          contactDamage: 60,
          chargeDamage: 82,
          laserDamage: 74,
          orbDamage: 32,
          meteorDamage: 74,
          patterns: ['cross_sweep', 'prism_grid', 'aegis_bastion', 'triple_charge'],
          rewardMoney: 2350,
          rewardXp: 820,
          drops: ['diamond', 'quantum_cell'],
          color: '#5eb8ff',
          colorInt: 0x5eb8ff,
          accentColor: '#b8e8ff'
        },
        boss_4: {
          id: 'boss_4',
          name: 'VOID EMPEROR',
          role: 'APEX SINGULARITY OVERLORD',
          fromMapId: 'sector_4',
          unlocksMapId: null,
          recommendedLevel: 11,
          baseHp: 14500,
          radius: 52,
          moveSpeed: 138,
          contactDamage: 76,
          chargeDamage: 104,
          laserDamage: 94,
          orbDamage: 38,
          meteorDamage: 96,
          patterns: ['gravity_well', 'prism_grid', 'cross_sweep', 'fan_volley', 'triple_charge'],
          rewardMoney: 4400,
          rewardXp: 1550,
          drops: ['antimatter', 'quantum_cell'],
          color: '#d64cff',
          colorInt: 0xd64cff,
          accentColor: '#5ef2ff'
        }
      },
      STATION_NPCS: {
        sector_1: {
          id: 'bruno',
          archetype: 'tough_cigar_1',
          name: 'Bruno "Ironjaw" Vargas',
          role: 'JOVIAN SALVAGE BROKER',
          accent: '#e07a3d',
          greeting: 'You got the iron? Bring me dead drones and raw copper — I pay in hard Credits.',
          thanks: 'Clean haul, rookie. Don’t spend it all on bad thrusters.'
        },
        sector_2: {
          id: 'scarlett',
          archetype: 'glam_woman_1',
          name: 'Scarlett Vex',
          role: 'SYNDICATE FIXER',
          accent: '#ff3b4e',
          greeting: 'Smart pilots run my Redstone orders, darling. Deliver the goods and watch those Credits roll in.',
          thanks: 'Impressive work, ace. I knew I liked your style.'
        },
        sector_3: {
          id: 'rex',
          archetype: 'tough_cigar_2',
          name: 'Cmdr. Rex Kowalski',
          role: 'VETERAN BOUNTY CHIEF',
          accent: '#5eb8ff',
          greeting: 'Sector 3 chews up rookies. Clear those constructs, haul back their alloy, and earn your stripes.',
          thanks: 'Now that’s how a pro flies. Here’s your cut.'
        },
        sector_4: {
          id: 'nyx',
          archetype: 'glam_woman_2',
          name: 'Nyx Valentine',
          role: 'VOID CORSAIR QUEEN',
          accent: '#d64cff',
          greeting: 'Welcome to the edge of the Rift, handsome. Bring me antimatter and Void Wraith cores — I pay top Credits.',
          thanks: 'Dangerous and punctual. My favorite combination.'
        }
      },
      MAPS: [
        {
          id: 'sector_1',
          index: 1,
          name: 'Jovian Copper Belt',
          recommendedLevel: 1,
          bgTheme: 'copper_jupiter',
          accentColor: '#e07a3d',
          accentInt: 0xe07a3d,
          minerals: [
            { type: 'copper', weight: 76 },
            { type: 'redstone', weight: 24 }
          ],
          enemies: [
            { type: 'harvester_beetle', weight: 58 },
            { type: 'patrol_orb', weight: 42 }
          ],
          enemyLevelRange: [1, 2],
          wardenType: 'patrol_orb',
          enemyCount: 14,
          asteroidCount: 16,
          portals: [
            { id: 'to_sector_2', targetMapId: 'sector_2', bossId: 'boss_1', x: 3620, y: 580, label: 'SECTOR 2', color: '#ff3b4e', colorInt: 0xff3b4e }
          ]
        },
        {
          id: 'sector_2',
          index: 2,
          name: 'Ares Circuit Expanse',
          recommendedLevel: 3,
          bgTheme: 'mars_circuit',
          accentColor: '#ff3b4e',
          accentInt: 0xff3b4e,
          minerals: [
            { type: 'redstone', weight: 76 },
            { type: 'titanium', weight: 24 }
          ],
          enemies: [
            { type: 'circuit_mite', weight: 46 },
            { type: 'patrol_orb', weight: 24 },
            { type: 'turret_crawler', weight: 30 }
          ],
          enemyLevelRange: [3, 5],
          wardenType: 'turret_crawler',
          enemyCount: 16,
          asteroidCount: 18,
          portals: [
            { id: 'to_sector_1', targetMapId: 'sector_1', x: 580, y: 3620, label: 'SECTOR 1', color: '#e07a3d', colorInt: 0xe07a3d },
            { id: 'to_sector_3', targetMapId: 'sector_3', bossId: 'boss_2', x: 3620, y: 580, label: 'SECTOR 3', color: '#5eb8ff', colorInt: 0x5eb8ff }
          ]
        },
        {
          id: 'sector_3',
          index: 3,
          name: 'Hercules Titanium Reach',
          recommendedLevel: 6,
          bgTheme: 'hercules_constellation',
          accentColor: '#5eb8ff',
          accentInt: 0x5eb8ff,
          minerals: [
            { type: 'titanium', weight: 76 },
            { type: 'diamond', weight: 24 }
          ],
          enemies: [
            { type: 'circuit_mite', weight: 20 },
            { type: 'turret_crawler', weight: 26 },
            { type: 'titan_sentinel', weight: 32 },
            { type: 'aegis_probe', weight: 22 }
          ],
          enemyLevelRange: [6, 8],
          wardenType: 'titan_sentinel',
          enemyCount: 18,
          asteroidCount: 20,
          portals: [
            { id: 'to_sector_2', targetMapId: 'sector_2', x: 580, y: 3620, label: 'SECTOR 2', color: '#ff3b4e', colorInt: 0xff3b4e },
            { id: 'to_sector_4', targetMapId: 'sector_4', bossId: 'boss_3', x: 3620, y: 580, label: 'SECTOR 4', color: '#d64cff', colorInt: 0xd64cff }
          ]
        },
        {
          id: 'sector_4',
          index: 4,
          name: 'Antimatter Rift',
          recommendedLevel: 9,
          bgTheme: 'shattered_galaxy',
          accentColor: '#d64cff',
          accentInt: 0xd64cff,
          minerals: [
            { type: 'diamond', weight: 74 },
            { type: 'antimatter', weight: 26 }
          ],
          enemies: [
            { type: 'harvester_beetle', weight: 16 },
            { type: 'titan_sentinel', weight: 28 },
            { type: 'void_wraith', weight: 38 },
            { type: 'aegis_probe', weight: 18 }
          ],
          enemyLevelRange: [9, 12],
          wardenType: 'void_wraith',
          enemyCount: 20,
          asteroidCount: 22,
          portals: [
            { id: 'to_sector_3', targetMapId: 'sector_3', x: 580, y: 3620, label: 'SECTOR 3', color: '#5eb8ff', colorInt: 0x5eb8ff },
            { id: 'to_boss_4', targetMapId: 'sector_4', bossId: 'boss_4', bossOnly: true, x: 3620, y: 580, label: 'VOID EMPEROR', color: '#ffd23f', colorInt: 0xffd23f }
          ]
        }
      ],
      COMBO: {
        windowSec: 9.0,
        baseLuckyChance: 0.08,
        maxLuckyChance: 0.30,
        fullHaulThreshold: 0.90,
        fullHaulBonusPct: 0.20,
        tiers: [
          { hits: 0, mult: 1.0, label: '' },
          { hits: 3, mult: 1.2, label: 'STREAK x1.2' },
          { hits: 7, mult: 1.5, label: 'HOT x1.5' },
          { hits: 13, mult: 2.0, label: 'FRENZY x2.0' },
          { hits: 20, mult: 2.5, label: 'OVERDRIVE x2.5' }
        ]
      },
      ANOMALIES: {
        firstSpawnDelay: 22,
        spawnIntervalRange: [48, 68],
        types: {
          prismatic_comet: {
            id: 'prismatic_comet',
            name: 'Prismatic Comet',
            badge: 'ANOMALY',
            baseHp: 170,
            speed: 58,
            radius: 30,
            lifetimeSec: 50,
            color: '#5ef2ff',
            colorInt: 0x5ef2ff
          },
          supply_cache: {
            id: 'supply_cache',
            name: 'Quantum Supply Pod',
            badge: 'CACHE',
            baseHp: 140,
            speed: 12,
            radius: 26,
            lifetimeSec: 60,
            color: '#ffd23f',
            colorInt: 0xffd23f
          },
          loot_raider: {
            id: 'loot_raider',
            name: 'Golden Loot Drone',
            badge: 'RAIDER',
            baseHp: 150,
            speed: 118,
            radius: 24,
            lifetimeSec: 48,
            color: '#ffbd2e',
            colorInt: 0xffbd2e
          }
        }
      },
      MILESTONES: {
        first_haul: {
          id: 'first_haul',
          name: 'First Freighter',
          desc: 'Sell 25 cargo items at the ISS Base',
          stat: 'itemsSold',
          target: 25,
          perkText: '+8% Sell Value',
          bonus: { sellPct: 0.08 }
        },
        rockbreaker: {
          id: 'rockbreaker',
          name: 'Rockbreaker',
          desc: 'Shatter 12 asteroids',
          stat: 'asteroidsBroken',
          target: 12,
          perkText: '+20% Asteroid DMG',
          bonus: { asteroidDmgPct: 0.20 }
        },
        exterminator: {
          id: 'exterminator',
          name: 'Exterminator',
          desc: 'Eliminate 20 alien constructs',
          stat: 'kills',
          target: 20,
          perkText: '+8% Weapon DMG',
          bonus: { dmgPct: 0.08 }
        },
        warden_slayer: {
          id: 'warden_slayer',
          name: 'Warden Slayer',
          desc: 'Defeat 2 Sector Wardens',
          stat: 'wardensKilled',
          target: 2,
          perkText: '+25 Max Shield',
          bonus: { flatShield: 25 }
        },
        anomaly_hunter: {
          id: 'anomaly_hunter',
          name: 'Anomaly Hunter',
          desc: 'Clear 2 Cosmic Anomalies',
          stat: 'anomaliesCleared',
          target: 2,
          perkText: '+6% Ship Speed',
          bonus: { speedPct: 0.06 }
        },
        high_roller: {
          id: 'high_roller',
          name: 'High Roller',
          desc: 'Sell 3 Full-Cargo Hauls (90%+)',
          stat: 'fullHauls',
          target: 3,
          perkText: '+8 Cargo Capacity',
          bonus: { flatCargo: 8 }
        },
        contract_ace: {
          id: 'contract_ace',
          name: 'Contract Ace',
          desc: 'Complete 6 ISS Contracts',
          stat: 'contractsCompleted',
          target: 6,
          perkText: '+15% XP Gain',
          bonus: { xpPct: 0.15 }
        },
        void_explorer: {
          id: 'void_explorer',
          name: 'Void Explorer',
          desc: 'Unlock Sector 4: Antimatter Rift',
          stat: 'sectorsUnlocked',
          target: 4,
          perkText: '+4/s Shield Regen',
          bonus: { flatShieldRegen: 4 }
        }
      }
    }
  };

  KOSMO_CONFIG.getHullUpgradeCost = function (hullLevel = 0) {
    const S = KOSMO_CONFIG.SHIP;
    return Math.round(S.HP_UPGRADE_BASE_COST * Math.pow(S.HP_UPGRADE_COST_MULT, hullLevel));
  };

  KOSMO_CONFIG.getRepairStats = function (hp, maxHp) {
    const S = KOSMO_CONFIG.SHIP;
    const capHp = Math.max(S.BASE_MAX_HP, Number(maxHp) || S.BASE_MAX_HP);
    const curHp = Math.max(0, Math.min(capHp, Number(hp) || 0));
    const missingHp = Math.max(0, capHp - curHp);
    const targetHeal = Math.round(capHp * S.REPAIR_HEAL_PCT);
    const healAmount = Math.min(targetHeal, missingHp);
    // Cost scales directly with healing done (plus slightly steeper per HP on heavier heals)
    const heavyMult = 1 + (healAmount / 180);
    const cost = healAmount > 0
      ? Math.max(S.REPAIR_MIN_COST, Math.round(healAmount * S.REPAIR_COST_PER_HP * heavyMult))
      : 0;
    return {
      cost,
      healAmount,
      targetHeal,
      healPct: Math.round(S.REPAIR_HEAL_PCT * 100)
    };
  };

  KOSMO_CONFIG.getXpForLevel = function (level = 1) {
    const L = KOSMO_CONFIG.SINGLEPLAYER.LEVELING;
    const lv = Math.max(1, Number(level) || 1);
    return Math.round(L.xpBase * Math.pow(L.xpGrowth, lv - 1));
  };

  KOSMO_CONFIG.getWeaponStats = function (weaponId, level = 1) {
    const spExtra = (KOSMO_CONFIG.SINGLEPLAYER && KOSMO_CONFIG.SINGLEPLAYER.EXTRA_WEAPONS) || {};
    const w = KOSMO_CONFIG.WEAPONS[weaponId] || spExtra[weaponId] || KOSMO_CONFIG.WEAPONS.pulse;
    const U = KOSMO_CONFIG.WEAPON_UPGRADE;
    const lv = Math.max(1, Math.min(U.MAX_LEVEL, Number(level) || 1));
    const dmgMult = 1 + (lv - 1) * U.DAMAGE_PCT_PER_LEVEL;
    const damage = Math.round(w.damage * dmgMult);
    const fireRateMs = Math.max(95, Math.round(w.fireRateMs * Math.pow(U.FIRE_RATE_MULT_PER_LEVEL, lv - 1)));
    const splashDamage = w.splashDamage ? Math.round(w.splashDamage * dmgMult) : 0;
    const pellets = w.pellets || 1;
    const dps = Math.round(((damage * pellets) / fireRateMs) * 1000);
    const baseCost = Math.max(U.MIN_BASE_COST, Math.round(w.price * U.PRICE_RATIO));
    const nextUpgradeCost = lv < U.MAX_LEVEL
      ? Math.round(baseCost * Math.pow(U.COST_MULT_PER_LEVEL, lv - 1))
      : null;

    return {
      ...w,
      level: lv,
      maxLevel: U.MAX_LEVEL,
      damage,
      fireRateMs,
      splashDamage,
      dps,
      nextUpgradeCost
    };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KOSMO_CONFIG;
  } else {
    root.KOSMO_CONFIG = KOSMO_CONFIG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
