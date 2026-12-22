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

  KOSMO_CONFIG.getWeaponStats = function (weaponId, level = 1) {
    const w = KOSMO_CONFIG.WEAPONS[weaponId] || KOSMO_CONFIG.WEAPONS.pulse;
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
