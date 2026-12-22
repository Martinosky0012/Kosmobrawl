(async function () {
  const CONFIG = window.KOSMO_CONFIG;

  const ui = {
    gameRoot: document.getElementById('game-root'),
    titleScreen: document.getElementById('title-screen'),
    deathScreen: document.getElementById('death-screen'),
    hud: document.getElementById('hud'),
    pilotName: document.getElementById('pilot-name'),
    colorPicker: document.getElementById('color-picker'),
    mineralLegend: document.getElementById('mineral-legend'),
    btnLaunch: document.getElementById('btn-launch'),
    btnRespawn: document.getElementById('btn-respawn'),

    hudMoney: document.getElementById('hud-money'),
    hudKills: document.getElementById('hud-kills'),
    hudHpText: document.getElementById('hud-hp-text'),
    hudHpFill: document.getElementById('hud-hp-fill'),
    hudWeaponName: document.getElementById('hud-weapon-name'),
    hudOnline: document.getElementById('hud-online'),
    leaderboardList: document.getElementById('leaderboard-list'),
    eventFeed: document.getElementById('event-feed'),

    btnShield: document.getElementById('btn-shield'),
    shieldState: document.getElementById('shield-state'),
    shieldSub: document.getElementById('shield-sub'),
    shieldBarFill: document.getElementById('shield-bar-fill'),

    btnHudHeal: document.getElementById('btn-hud-heal'),
    hudHealCost: document.getElementById('hud-heal-cost'),
    hudHealSub: document.getElementById('hud-heal-sub'),
    hudHealBar: document.getElementById('hud-heal-bar'),

    btnShopToggle: document.getElementById('btn-shop-toggle'),
    btnShopClose: document.getElementById('btn-shop-close'),
    shopDrawer: document.getElementById('shop-drawer'),
    shopMoney: document.getElementById('shop-money'),
    shopDot: document.getElementById('shop-dot'),
    weaponList: document.getElementById('weapon-list'),
    btnBuyRepair: document.getElementById('btn-buy-repair'),
    repairName: document.getElementById('repair-name'),
    repairSub: document.getElementById('repair-sub'),
    repairCost: document.getElementById('repair-cost'),
    btnBuyHull: document.getElementById('btn-buy-hull'),
    hullUpgradeName: document.getElementById('hull-upgrade-name'),
    hullUpgradeCost: document.getElementById('hull-upgrade-cost'),
    magnetLevelBadge: document.getElementById('magnet-level-badge'),
    magnetPips: document.getElementById('magnet-pips'),
    magnetStats: document.getElementById('magnet-stats'),
    btnBuyMagnet: document.getElementById('btn-buy-magnet'),

    tooltip: document.getElementById('scanner-tooltip'),
    scanDot: document.getElementById('scan-dot'),
    scanTitle: document.getElementById('scan-title'),
    scanBadge: document.getElementById('scan-badge'),
    scanSize: document.getElementById('scan-size'),
    scanMetricLabel: document.getElementById('scan-metric-label'),
    scanMetricValue: document.getElementById('scan-metric-value'),

    deathCause: document.getElementById('death-cause'),
    deathScore: document.getElementById('death-score'),
    deathKills: document.getElementById('death-kills'),

    weaponHotbar: document.getElementById('weapon-hotbar'),
    hotbarLabel: document.getElementById('hotbar-label'),
    hotbarUpgradeSlot: document.getElementById('hotbar-upgrade-slot'),

    minimap: document.getElementById('minimap')
  };

  const minimapCtx = ui.minimap.getContext('2d');

  // State
  let selectedColorId = CONFIG.SHIP.COLORS[0].id;
  let latestSnapshot = null;
  let selfId = null;
  let inGame = false;
  let shopOpen = false;
  let lastShopKey = '';
  let lastHotbarKey = '';
  let lastUpgradeSlotKey = '';
  let hotbarLabelTimer = null;
  let lastPressedSlot = -1;
  let lastPressedAt = 0;
  let upgradePreviewWeaponId = null;
  let upgradePreviewTimer = null;

  const WEAPON_ORDER = Object.values(CONFIG.WEAPONS);

  function getWeaponDps(w, level = 1) {
    return CONFIG.getWeaponStats(w.id, level).dps;
  }

  const MAX_WEAPON_DPS = Math.max(
    ...WEAPON_ORDER.map((w) => CONFIG.getWeaponStats(w.id, CONFIG.WEAPON_UPGRADE.MAX_LEVEL).dps),
    1
  );
  const MIN_WEAPON_DPS = Math.min(...WEAPON_ORDER.map((w) => getWeaponDps(w, 1)), 0);

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getWeaponIconSvg(w) {
    const c = w.color;
    if (w.id === 'pulse') {
      return `<svg viewBox="0 0 28 28" fill="none"><rect x="4" y="12" width="16" height="4" fill="${c}"/><rect x="8" y="13" width="14" height="2" fill="#ffffff"/><rect x="21" y="11" width="3" height="6" fill="${c}" opacity="0.7"/></svg>`;
    }
    if (w.id === 'twin') {
      return `<svg viewBox="0 0 28 28" fill="none"><rect x="4" y="8" width="18" height="3.5" fill="${c}"/><rect x="8" y="9" width="12" height="1.5" fill="#ffffff"/><rect x="4" y="16.5" width="18" height="3.5" fill="${c}"/><rect x="8" y="17.5" width="12" height="1.5" fill="#ffffff"/></svg>`;
    }
    if (w.id === 'scatter') {
      return `<svg viewBox="0 0 28 28" fill="none"><rect x="4" y="12" width="6" height="4" fill="${c}"/><rect x="13" y="5" width="5" height="3" fill="${c}"/><rect x="17" y="9" width="6" height="3" fill="#ffffff"/><rect x="19" y="12.5" width="6" height="3" fill="${c}"/><rect x="17" y="16" width="6" height="3" fill="#ffffff"/><rect x="13" y="20" width="5" height="3" fill="${c}"/></svg>`;
    }
    if (w.id === 'railgun') {
      return `<svg viewBox="0 0 28 28" fill="none"><rect x="2" y="10" width="24" height="8" fill="${c}" opacity="0.32"/><rect x="2" y="12" width="24" height="4" fill="${c}"/><rect x="4" y="13" width="20" height="2" fill="#ffffff"/><rect x="21" y="8" width="2" height="12" fill="#ffffff" opacity="0.7"/></svg>`;
    }
    if (w.id === 'uranium') {
      return `<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="9" fill="${c}" opacity="0.35"/><circle cx="14" cy="14" r="6" fill="${c}"/><circle cx="14" cy="14" r="2.8" fill="#ffffff"/><rect x="13" y="2" width="2" height="4" fill="${c}"/><rect x="13" y="22" width="2" height="4" fill="${c}"/><rect x="2" y="13" width="4" height="2" fill="${c}"/><rect x="22" y="13" width="4" height="2" fill="${c}"/></svg>`;
    }
    return `<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="6" fill="${c}"/></svg>`;
  }

  // Init PixiJS renderer
  const renderer = new window.KosmoRenderer(CONFIG);
  await renderer.init(ui.gameRoot);

  // Build title UI color picker & mineral legend
  for (const c of CONFIG.SHIP.COLORS) {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = `color-swatch${c.id === selectedColorId ? ' selected' : ''}`;
    sw.style.background = c.hex;
    sw.title = c.name;
    sw.addEventListener('click', () => {
      selectedColorId = c.id;
      for (const el of ui.colorPicker.children) el.classList.remove('selected');
      sw.classList.add('selected');
    });
    ui.colorPicker.appendChild(sw);
  }

  for (const m of Object.values(CONFIG.MINERALS)) {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `<span class="legend-swatch" style="background:${m.color};box-shadow:0 0 8px ${m.color};"></span><span>${m.name.toUpperCase()}</span>`;
    ui.mineralLegend.appendChild(item);
  }

  // Saved callsign convenience
  const savedName = localStorage.getItem('kosmobrawl_name');
  if (savedName) ui.pilotName.value = savedName;

  // Socket.IO connection (supports future Android Capacitor app via window.KOSMOBRAWL_SERVER_URL)
  const serverUrl = window.KOSMOBRAWL_SERVER_URL || undefined;
  const socket = io(serverUrl);

  socket.on('connect', () => {
    selfId = socket.id;
  });

  socket.on('state', (snapshot) => {
    latestSnapshot = snapshot;
    renderer.handleServerEvents(snapshot.events, selfId);
    processFeedEvents(snapshot.events);
    updateHud(snapshot);
  });

  const THREE_GREEN_ARROWS_SVG = `
    <svg viewBox="0 0 14 18" fill="none">
      <path d="M7 1L12 5.5H9.2L7 3.5L4.8 5.5H2L7 1Z" fill="#7dff9e"/>
      <path d="M7 6.5L12 11H9.2L7 9L4.8 11H2L7 6.5Z" fill="#3de68c"/>
      <path d="M7 12L12 16.5H9.2L7 14.5L4.8 16.5H2L7 12Z" fill="#1fba69"/>
    </svg>
  `;

  function openUpgradePreview(weaponId) {
    upgradePreviewWeaponId = weaponId;
    lastUpgradeSlotKey = '';
    lastHotbarKey = '';
    clearTimeout(upgradePreviewTimer);
    upgradePreviewTimer = setTimeout(() => {
      closeUpgradePreview();
    }, 5500);
    if (latestSnapshot && latestSnapshot.self) {
      renderUpgradeSlot(latestSnapshot.self);
      renderHotbar(latestSnapshot.self);
    }
  }

  function closeUpgradePreview() {
    if (!upgradePreviewWeaponId) return;
    upgradePreviewWeaponId = null;
    clearTimeout(upgradePreviewTimer);
    lastUpgradeSlotKey = '';
    lastHotbarKey = '';
    ui.hotbarUpgradeSlot.classList.add('hidden');
    if (latestSnapshot && latestSnapshot.self) {
      renderHotbar(latestSnapshot.self);
    }
  }

  function confirmPreviewUpgrade() {
    if (!inGame || !upgradePreviewWeaponId || !latestSnapshot || !latestSnapshot.self) return false;
    const weaponId = upgradePreviewWeaponId;
    const w = CONFIG.WEAPONS[weaponId];
    if (!w) {
      closeUpgradePreview();
      return false;
    }
    const self = latestSnapshot.self;
    const lv = (self.weaponLevels && self.weaponLevels[weaponId]) || 1;
    const stats = CONFIG.getWeaponStats(weaponId, lv);
    if (!stats.nextUpgradeCost) {
      pushFeedMessage(`${w.name.toUpperCase()} IS ALREADY MAX LV.${stats.maxLevel}`, 'good');
      closeUpgradePreview();
      return true;
    }

    socket.emit('upgradeWeapon', weaponId, (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`UPGRADE: ${res.reason.toUpperCase()}`, 'danger');
      } else if (res && res.ok) {
        flashHotbarCustom(`${w.name.toUpperCase()} UPGRADED TO LV.${res.level} (${res.dps} DPS)!`, '#3de68c');
        // Keep preview open for chained upgrades unless maxed
        if (res.level >= CONFIG.WEAPON_UPGRADE.MAX_LEVEL) {
          closeUpgradePreview();
        } else {
          openUpgradePreview(weaponId);
        }
      }
    });
    return true;
  }

  function toggleShop(force) {
    if (!inGame) return;
    if (force === false && upgradePreviewWeaponId) {
      closeUpgradePreview();
    }
    shopOpen = typeof force === 'boolean' ? force : !shopOpen;
    ui.shopDrawer.classList.toggle('hidden', !shopOpen);
    if (shopOpen && latestSnapshot && latestSnapshot.self) {
      renderShop(latestSnapshot.self, true);
    }
  }

  function triggerUpgradeKeyE() {
    if (!inGame) return;
    if (upgradePreviewWeaponId) {
      confirmPreviewUpgrade();
    }
  }

  function triggerShield() {
    if (!inGame) return;
    socket.emit('activateShield', (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`SHIELD: ${res.reason.toUpperCase()}`, 'danger');
      }
    });
  }

  function triggerPatchHull() {
    if (!inGame) return;
    socket.emit('buyRepair', (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`PATCH HULL: ${res.reason.toUpperCase()}`, 'danger');
      }
    });
  }

  function selectWeaponByIndex(idx) {
    if (!inGame || !latestSnapshot || !latestSnapshot.self) return;
    const w = WEAPON_ORDER[idx];
    if (!w) return;
    const self = latestSnapshot.self;
    const now = Date.now();

    if (self.ownedWeapons.includes(w.id)) {
      const lv = (self.weaponLevels && self.weaponLevels[w.id]) || 1;
      const stats = CONFIG.getWeaponStats(w.id, lv);
      const isSecondPress = lastPressedSlot === idx && (now - lastPressedAt) <= 1200;
      const alreadyEquipped = self.weapon === w.id;

      // 2nd press/click on this owned weapon -> open separated Upgrade Square on the right!
      if (isSecondPress || (alreadyEquipped && upgradePreviewWeaponId !== w.id && lastPressedSlot === idx && (now - lastPressedAt) <= 2000)) {
        lastPressedSlot = -1;
        lastPressedAt = 0;
        openUpgradePreview(w.id);
        if (stats.nextUpgradeCost) {
          const nextStats = CONFIG.getWeaponStats(w.id, lv + 1);
          flashHotbarCustom(
            `UPGRADE ${w.name.toUpperCase()} LV.${lv} → LV.${lv + 1} (${nextStats.dps} DPS) • PRESS [E]`,
            '#3de68c'
          );
        } else {
          flashHotbarCustom(`${w.name.toUpperCase()} IS MAX LEVEL (${stats.dps} DPS)`, '#ffd23f');
        }
        return;
      }

      // 1st press/click: equip weapon & close any other weapon's upgrade preview
      lastPressedSlot = idx;
      lastPressedAt = now;
      if (upgradePreviewWeaponId && upgradePreviewWeaponId !== w.id) {
        closeUpgradePreview();
      }
      if (!alreadyEquipped) {
        socket.emit('buyWeapon', w.id);
      }
      flashHotbarLabel(w, lv);
    } else if (self.money >= w.price) {
      closeUpgradePreview();
      toggleShop(true);
    }
  }

  function cycleOwnedWeapon(dir) {
    if (!inGame || !latestSnapshot || !latestSnapshot.self) return;
    closeUpgradePreview();
    const self = latestSnapshot.self;
    const ownedOrdered = WEAPON_ORDER.filter((w) => self.ownedWeapons.includes(w.id));
    if (ownedOrdered.length <= 1) return;
    const curIdx = Math.max(0, ownedOrdered.findIndex((w) => w.id === self.weapon));
    const nextIdx = (curIdx + dir + ownedOrdered.length) % ownedOrdered.length;
    const target = ownedOrdered[nextIdx];
    const lv = (self.weaponLevels && self.weaponLevels[target.id]) || 1;
    socket.emit('buyWeapon', target.id);
    flashHotbarLabel(target, lv);
  }

  function flashHotbarCustom(text, color) {
    ui.hotbarLabel.textContent = text;
    ui.hotbarLabel.style.color = color;
    ui.hotbarLabel.style.setProperty('--active-glow', hexToRgba(color, 0.75));
    ui.hotbarLabel.classList.add('pop');
    clearTimeout(hotbarLabelTimer);
    hotbarLabelTimer = setTimeout(() => {
      ui.hotbarLabel.classList.remove('pop');
    }, 1500);
  }

  function flashHotbarLabel(w, level = 1) {
    const dps = getWeaponDps(w, level);
    flashHotbarCustom(`${w.name.toUpperCase()} LV.${level}  •  ${dps} DPS`, w.color);
  }

  const controls = new window.KosmoControls(
    (force) => toggleShop(force),
    () => triggerUpgradeKeyE(),
    () => triggerShield(),
    (idx) => selectWeaponByIndex(idx),
    (dir) => cycleOwnedWeapon(dir),
    () => triggerPatchHull()
  );

  function launchGame() {
    const name = ui.pilotName.value.trim() || 'PILOT';
    localStorage.setItem('kosmobrawl_name', name);

    socket.emit('join', { name, colorId: selectedColorId }, (res) => {
      if (res && res.ok) {
        selfId = res.id;
        inGame = true;
        ui.titleScreen.classList.add('hidden');
        ui.deathScreen.classList.add('hidden');
        ui.hud.classList.remove('hidden');
        toggleShop(false);
      }
    });
  }

  ui.btnLaunch.addEventListener('click', launchGame);
  ui.btnRespawn.addEventListener('click', launchGame);
  ui.pilotName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') launchGame();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !ui.deathScreen.classList.contains('hidden')) {
      launchGame();
    }
  });

  ui.btnShield.addEventListener('click', triggerShield);
  ui.btnHudHeal.addEventListener('click', triggerPatchHull);
  ui.hotbarUpgradeSlot.addEventListener('click', confirmPreviewUpgrade);

  ui.btnShopToggle.addEventListener('click', () => toggleShop());
  ui.btnShopClose.addEventListener('click', () => toggleShop(false));

  ui.btnBuyRepair.addEventListener('click', triggerPatchHull);

  ui.btnBuyHull.addEventListener('click', () => {
    socket.emit('buyHullUpgrade');
  });

  ui.btnBuyMagnet.addEventListener('click', () => {
    socket.emit('buyMagnet', (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`MAGNET: ${res.reason.toUpperCase()}`, 'danger');
      }
    });
  });

  function pushFeedMessage(text, tone = '') {
    const el = document.createElement('div');
    el.className = `feed-msg ${tone}`;
    el.textContent = text;
    ui.eventFeed.prepend(el);
    while (ui.eventFeed.children.length > 4) {
      ui.eventFeed.lastElementChild.remove();
    }
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 4200);
  }

  function processFeedEvents(events) {
    if (!events) return;
    for (const ev of events) {
      if (ev.type === 'playerKilled') {
        if (ev.victimId === selfId) {
          inGame = false;
          closeUpgradePreview();
          toggleShop(false);
          ui.hud.classList.add('hidden');
          ui.deathCause.textContent = ev.cause;
          ui.deathScore.textContent = ev.finalScore;
          ui.deathKills.textContent = ev.finalKills;
          ui.deathScreen.classList.remove('hidden');
        } else if (ev.attackerId === selfId) {
          pushFeedMessage(`ELIMINATED ${ev.victimName} (+$${ev.bounty})`, 'good');
        } else {
          pushFeedMessage(`${ev.victimName}: ${ev.cause.toUpperCase()}`, 'danger');
        }
      } else if (ev.type === 'asteroidDrain' && ev.playerId === selfId) {
        const msg = ev.drained > 0
          ? `ASTEROID IMPACT! LOST $${ev.drained} & ${ev.damage} HP`
          : `ASTEROID IMPACT! -${ev.damage} HP`;
        pushFeedMessage(msg, 'danger');
      }
    }
  }

  function updateHud(snapshot) {
    if (!snapshot) return;

    // Online count & leaderboard
    ui.hudOnline.textContent = `${snapshot.minimapShips.length} SHIPS`;
    ui.leaderboardList.innerHTML = snapshot.leaderboard
      .slice(0, 6)
      .map((entry, idx) => {
        const isMe = entry.id === selfId;
        const tag = entry.isBot ? '[B] ' : '';
        return `<li class="board-row${isMe ? ' me' : ''}">
          <span class="board-name">${idx + 1}. ${tag}${escapeHtml(entry.name)}</span>
          <span class="board-score">${entry.score}</span>
        </li>`;
      })
      .join('');

    const self = snapshot.self;
    if (!self || !self.alive) return;

    ui.hudMoney.textContent = self.money;
    ui.hudKills.textContent = self.kills;
    ui.hudHpText.textContent = `${self.hp} / ${self.maxHp}`;

    const pct = Math.max(0, Math.min(100, (self.hp / self.maxHp) * 100));
    ui.hudHpFill.style.width = `${pct}%`;
    ui.hudHpFill.style.background = pct > 55 ? '#3de68c' : pct > 28 ? '#ffd23f' : '#ff4757';

    const wLv = (self.weaponLevels && self.weaponLevels[self.weapon]) || 1;
    const w = CONFIG.WEAPONS[self.weapon] || CONFIG.WEAPONS.pulse;
    ui.hudWeaponName.textContent = `${w.name.toUpperCase()} LV.${wLv}`;
    ui.hudWeaponName.style.color = w.color;

    // Show gold notification dot on ARMORY when player can afford an unowned weapon or next Magnet level
    const canAffordWeapon = Object.values(CONFIG.WEAPONS).some(
      (item) => !self.ownedWeapons.includes(item.id) && self.money >= item.price
    );
    const magLevels = CONFIG.TOOLS.magnet.levels;
    const nextMag = magLevels[(self.magnetLevel || 0) + 1];
    const canAffordMagnet = Boolean(nextMag && self.money >= nextMag.price);
    ui.shopDot.classList.toggle('hidden', !(canAffordWeapon || canAffordMagnet));

    updateShieldHud(self);
    updateHealHud(self);
    renderHotbar(self);
    renderUpgradeSlot(self);

    if (shopOpen) {
      renderShop(self, false);
    }

    drawMinimap(snapshot);
  }

  function renderUpgradeSlot(self) {
    const el = ui.hotbarUpgradeSlot;
    if (!upgradePreviewWeaponId || !self.ownedWeapons.includes(upgradePreviewWeaponId)) {
      el.classList.add('hidden');
      lastUpgradeSlotKey = '';
      return;
    }

    const w = CONFIG.WEAPONS[upgradePreviewWeaponId];
    if (!w) {
      el.classList.add('hidden');
      return;
    }

    const lv = (self.weaponLevels && self.weaponLevels[w.id]) || 1;
    const stats = CONFIG.getWeaponStats(w.id, lv);
    const isMax = !stats.nextUpgradeCost;
    const canAfford = !isMax && self.money >= stats.nextUpgradeCost;

    const key = `${w.id}|${lv}|${canAfford}|${isMax}`;
    if (key === lastUpgradeSlotKey) return;
    lastUpgradeSlotKey = key;

    el.classList.remove('hidden', 'cant-afford', 'maxed');
    if (isMax) el.classList.add('maxed');
    else if (!canAfford) el.classList.add('cant-afford');
    el.disabled = isMax;

    el.style.setProperty('--slot-color', w.color);
    el.style.setProperty('--icon-glow', '8px');

    const nextDps = !isMax ? CONFIG.getWeaponStats(w.id, lv + 1).dps : stats.dps;
    el.title = isMax
      ? `${w.name} is Max Level (${stats.dps} DPS)`
      : `Press [E] or click to upgrade ${w.name} to Lv.${lv + 1} (${stats.dps} → ${nextDps} DPS) for $${stats.nextUpgradeCost}`;

    el.innerHTML = `
      <span class="up-key">${isMax ? 'MAX' : 'E'}</span>
      <span class="up-next-lv">${isMax ? 'L' + lv : 'L' + (lv + 1)}</span>
      <span class="slot-icon">${getWeaponIconSvg(w)}</span>
      <span class="up-arrows">${THREE_GREEN_ARROWS_SVG}</span>
      <span class="up-cost">${isMax ? 'MAX' : '$' + stats.nextUpgradeCost}</span>
    `;
  }

  function updateHealHud(self) {
    const btn = ui.btnHudHeal;
    btn.classList.remove('ready', 'cooldown', 'full', 'broke');

    const { cost, healAmount, healPct } = CONFIG.getRepairStats(self.hp, self.maxHp);
    const dmgWait = self.damageCooldownMs || 0;

    if (dmgWait > 0) {
      const secs = (dmgWait / 1000).toFixed(1);
      const pct = Math.max(0, Math.min(100, 100 - (dmgWait / CONFIG.SHIP.REPAIR_NO_DAMAGE_MS) * 100));
      btn.classList.add('cooldown');
      btn.disabled = true;
      ui.hudHealCost.textContent = `${secs}s`;
      ui.hudHealSub.textContent = `NO DAMAGE FOR 5s • +${healAmount} HP`;
      ui.hudHealBar.style.width = `${pct}%`;
    } else if (healAmount <= 0) {
      btn.classList.add('full');
      btn.disabled = true;
      ui.hudHealCost.textContent = 'FULL';
      ui.hudHealSub.textContent = `HULL AT 100% • HEALS ${healPct}%`;
      ui.hudHealBar.style.width = '100%';
    } else if (self.money < cost) {
      btn.classList.add('broke');
      btn.disabled = true;
      ui.hudHealCost.textContent = `$${cost}`;
      ui.hudHealSub.textContent = `NEED $${cost} TO HEAL +${healAmount} HP`;
      ui.hudHealBar.style.width = `${Math.min(100, (self.money / cost) * 100)}%`;
    } else {
      btn.classList.add('ready');
      btn.disabled = false;
      ui.hudHealCost.textContent = `$${cost}`;
      ui.hudHealSub.textContent = `HEAL +${healAmount} HP (${healPct}% MAX)`;
      ui.hudHealBar.style.width = '100%';
    }
  }

  function renderHotbar(self) {
    const lvSig = WEAPON_ORDER.map((w) => (self.weaponLevels && self.weaponLevels[w.id]) || 1).join(',');
    const key = `${self.weapon}|${self.ownedWeapons.join(',')}|${lvSig}|${self.money}|${upgradePreviewWeaponId || ''}`;
    if (key === lastHotbarKey) return;
    lastHotbarKey = key;

    const activeWeapon = CONFIG.WEAPONS[self.weapon] || WEAPON_ORDER[0];
    const activeLv = (self.weaponLevels && self.weaponLevels[activeWeapon.id]) || 1;
    if (!upgradePreviewWeaponId) {
      ui.hotbarLabel.textContent = `${activeWeapon.name.toUpperCase()} LV.${activeLv}  •  ${getWeaponDps(activeWeapon, activeLv)} DPS`;
      ui.hotbarLabel.style.color = activeWeapon.color;
      ui.hotbarLabel.style.setProperty('--active-glow', hexToRgba(activeWeapon.color, 0.65));
    }

    ui.weaponHotbar.innerHTML = '';
    const span = Math.max(1, MAX_WEAPON_DPS - MIN_WEAPON_DPS);

    WEAPON_ORDER.forEach((w, idx) => {
      const owned = self.ownedWeapons.includes(w.id);
      const equipped = self.weapon === w.id;
      const affordable = !owned && self.money >= w.price;
      const lv = (self.weaponLevels && self.weaponLevels[w.id]) || 1;
      const stats = CONFIG.getWeaponStats(w.id, lv);
      const dps = stats.dps;
      const isArmed = owned && upgradePreviewWeaponId === w.id;
      const isMax = owned && lv >= stats.maxLevel;
      // 0..1 strength ratio scales with weapon tier AND upgrade level
      const strength = Math.max(0, Math.min(1, (dps - MIN_WEAPON_DPS) / span));

      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `hotbar-slot${owned ? ' owned' : ' locked'}${equipped ? ' equipped' : ''}${affordable ? ' affordable' : ''}${isArmed ? ' upgrade-armed' : ''}`;
      slot.title = owned
        ? `[${idx + 1}] ${w.name} Lv.${lv} (${dps} DPS)${stats.nextUpgradeCost ? ` — Press [${idx + 1}] twice, then [E] to upgrade ($${stats.nextUpgradeCost})` : ' (MAX)'}`
        : `${w.name} — $${w.price} (${dps} DPS)`;

      slot.style.setProperty('--slot-color', w.color);
      slot.style.setProperty('--slot-border', hexToRgba(w.color, 0.35 + strength * 0.55));
      slot.style.setProperty('--slot-glow-bg', hexToRgba(w.color, owned ? 0.1 + strength * 0.28 : 0.03));
      slot.style.setProperty('--slot-glow-soft', hexToRgba(w.color, 0.14 + strength * 0.38));
      slot.style.setProperty('--slot-glow-outer', hexToRgba(w.color, 0.1 + strength * 0.42));
      slot.style.setProperty('--slot-glow-strong', hexToRgba(w.color, 0.38 + strength * 0.52));
      slot.style.setProperty('--slot-inset-blur', `${Math.round(8 + strength * 18)}px`);
      slot.style.setProperty('--slot-outer-blur', `${Math.round(5 + strength * 18)}px`);
      slot.style.setProperty('--slot-active-blur', `${Math.round(14 + strength * 24)}px`);
      slot.style.setProperty('--icon-glow', `${Math.round(3 + strength * 10)}px`);

      slot.innerHTML = `
        <span class="slot-key">${idx + 1}</span>
        ${owned ? `<span class="slot-lv${isMax ? ' max' : ''}">${isMax ? 'MAX' : 'L' + lv}</span>` : ''}
        <span class="slot-icon">${getWeaponIconSvg(w)}</span>
        <span class="slot-dps-tag">${owned ? 'DPS' : '$'}</span>
        <span class="slot-dps">${owned ? dps : w.price}</span>
      `;

      slot.addEventListener('click', () => {
        selectWeaponByIndex(idx);
      });

      ui.weaponHotbar.appendChild(slot);
    });
  }

  function updateShieldHud(self) {
    const btn = ui.btnShield;
    btn.classList.remove('ready', 'active', 'cooldown', 'locked');

    if (self.shieldActive) {
      const secs = (self.shieldRemainingMs / 1000).toFixed(1);
      const pct = Math.max(0, Math.min(100, (self.shieldRemainingMs / CONFIG.NEBULA_SHIELD.DURATION_MS) * 100));
      btn.classList.add('active');
      btn.disabled = true;
      ui.shieldState.textContent = `${secs}s`;
      ui.shieldSub.textContent = 'INVULNERABLE • WEAPONS OFFLINE';
      ui.shieldBarFill.style.width = `${pct}%`;
    } else if (!self.shieldEligible) {
      btn.classList.add('locked');
      btn.disabled = true;
      ui.shieldState.textContent = 'LOCKED';
      ui.shieldSub.textContent = `>20% LEADER WEALTH ($${self.shieldThreshold})`;
      ui.shieldBarFill.style.width = '0%';
    } else if (self.shieldCooldownMs > 0) {
      const secs = (self.shieldCooldownMs / 1000).toFixed(1);
      const pct = Math.max(0, Math.min(100, 100 - (self.shieldCooldownMs / CONFIG.NEBULA_SHIELD.COOLDOWN_MS) * 100));
      btn.classList.add('cooldown');
      btn.disabled = true;
      ui.shieldState.textContent = `${secs}s`;
      ui.shieldSub.textContent = `RECHARGING • WEALTH CAP $${self.shieldThreshold}`;
      ui.shieldBarFill.style.width = `${pct}%`;
    } else {
      btn.classList.add('ready');
      btn.disabled = false;
      ui.shieldState.textContent = 'READY';
      ui.shieldSub.textContent = `SAFE FARM • WEALTH CAP $${self.shieldThreshold}`;
      ui.shieldBarFill.style.width = '100%';
    }
  }

  function renderShop(self, force) {
    ui.shopMoney.textContent = self.money;

    // Patch Hull — fixed % of max HP, cost scales with healing done + 5s no-damage cooldown
    const { cost: repairCost, healAmount: repairAmt, healPct } = CONFIG.getRepairStats(self.hp, self.maxHp);
    const dmgWait = (self.damageCooldownMs || 0) > 0;

    ui.repairName.textContent = repairAmt > 0 ? `PATCH HULL (+${repairAmt} HP / ${healPct}%)` : `PATCH HULL (${healPct}% MAX)`;
    ui.repairCost.textContent = repairAmt > 0 ? `$${repairCost}` : 'FULL';
    if (dmgWait) {
      ui.repairSub.textContent = `TOOK DAMAGE — WAIT ${(self.damageCooldownMs / 1000).toFixed(1)}s`;
      ui.repairSub.classList.add('combat-warn');
    } else if (repairAmt <= 0) {
      ui.repairSub.textContent = 'HULL AT FULL INTEGRITY';
      ui.repairSub.classList.remove('combat-warn');
    } else {
      ui.repairSub.textContent = 'READY • PRESS [Q] OR CLICK';
      ui.repairSub.classList.remove('combat-warn');
    }
    ui.btnBuyRepair.disabled = dmgWait || repairAmt <= 0 || self.money < repairCost;

    // Hull Max HP Upgrade — escalating cost every level
    const maxedHull = self.hullLevel >= CONFIG.SHIP.HP_UPGRADE_MAX_LEVEL;
    const hullCost = CONFIG.getHullUpgradeCost(self.hullLevel);
    ui.hullUpgradeName.textContent = maxedHull
      ? 'HULL REINFORCEMENT (MAX)'
      : `REINFORCE HULL LV.${self.hullLevel + 1} (+${CONFIG.SHIP.HP_UPGRADE_STEP} MAX)`;
    ui.hullUpgradeCost.textContent = maxedHull ? 'MAX' : `$${hullCost}`;
    ui.btnBuyHull.disabled = maxedHull || self.money < hullCost;

    // Tools: Ore Magnet
    const magLevels = CONFIG.TOOLS.magnet.levels;
    const maxMagLv = magLevels.length - 1;
    const magLv = self.magnetLevel || 0;
    const curMag = magLevels[magLv];
    const nextMag = magLevels[magLv + 1];

    ui.magnetLevelBadge.textContent = `LV.${magLv} / ${maxMagLv}`;
    ui.magnetPips.innerHTML = '';
    for (let i = 1; i <= maxMagLv; i++) {
      const pip = document.createElement('span');
      pip.className = `tool-pip${i <= magLv ? ' filled' : ''}`;
      ui.magnetPips.appendChild(pip);
    }

    if (!nextMag) {
      ui.magnetStats.textContent = `RANGE ${curMag.radius}px • PULL ${curMag.pullSpeed} (MAX)`;
      ui.btnBuyMagnet.textContent = 'MAXED';
      ui.btnBuyMagnet.className = 'wc-btn equipped';
      ui.btnBuyMagnet.disabled = true;
    } else {
      ui.magnetStats.textContent = `RANGE ${curMag.radius}px → ${nextMag.radius}px`;
      ui.btnBuyMagnet.textContent = magLv === 0 ? `BUY $${nextMag.price}` : `UPGRADE $${nextMag.price}`;
      ui.btnBuyMagnet.className = 'wc-btn buy';
      ui.btnBuyMagnet.disabled = self.money < nextMag.price;
    }

    const lvSig = WEAPON_ORDER.map((w) => (self.weaponLevels && self.weaponLevels[w.id]) || 1).join(',');
    const key = `${self.money}|${self.weapon}|${self.ownedWeapons.join(',')}|${lvSig}`;
    if (!force && key === lastShopKey) return;
    lastShopKey = key;

    ui.weaponList.innerHTML = '';
    WEAPON_ORDER.forEach((w, idx) => {
      const owned = self.ownedWeapons.includes(w.id);
      const equipped = self.weapon === w.id;
      const affordable = self.money >= w.price;
      const lv = (self.weaponLevels && self.weaponLevels[w.id]) || 1;
      const stats = CONFIG.getWeaponStats(w.id, lv);
      const nextStats = stats.nextUpgradeCost ? CONFIG.getWeaponStats(w.id, lv + 1) : null;

      const card = document.createElement('div');
      card.className = `weapon-card${equipped ? ' equipped' : ''}`;
      card.style.borderLeftColor = w.color;

      const btnLabel = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${w.price}`;
      const btnClass = equipped ? 'equipped' : owned ? '' : 'buy';
      const dpsLine = nextStats
        ? `${stats.dps} → ${nextStats.dps} DPS`
        : `${stats.dps} DPS (MAX)`;

      card.innerHTML = `
        <div class="wc-top">
          <span class="wc-name">[${idx + 1}] ${w.name.toUpperCase()}</span>
          <span class="wc-price">${owned ? `LV.${lv}/${stats.maxLevel}` : '$' + w.price}</span>
        </div>
        <div class="wc-desc">${w.desc}</div>
        <div class="wc-footer">
          <span class="wc-stats">DMG ${stats.damage}${stats.pellets > 1 ? 'x' + stats.pellets : ''} &bull; ${dpsLine}</span>
          <div class="wc-actions">
            ${owned && stats.nextUpgradeCost ? `<button class="wc-btn upgrade" type="button" ${self.money < stats.nextUpgradeCost ? 'disabled' : ''}>UP $${stats.nextUpgradeCost}</button>` : ''}
            <button class="wc-btn ${btnClass} main-btn" type="button" ${(!owned && !affordable) || equipped ? 'disabled' : ''}>${btnLabel}</button>
          </div>
        </div>
      `;

      const mainBtn = card.querySelector('.main-btn');
      mainBtn.addEventListener('click', () => {
        socket.emit('buyWeapon', w.id);
      });

      const upBtn = card.querySelector('.wc-btn.upgrade');
      if (upBtn) {
        upBtn.addEventListener('click', () => {
          socket.emit('upgradeWeapon', w.id);
        });
      }

      ui.weaponList.appendChild(card);
    });
  }

  function drawMinimap(snapshot) {
    const W = ui.minimap.width;
    const H = ui.minimap.height;
    minimapCtx.fillStyle = '#05070e';
    minimapCtx.fillRect(0, 0, W, H);

    // Subtle radar crosshairs
    minimapCtx.strokeStyle = 'rgba(42, 61, 99, 0.45)';
    minimapCtx.lineWidth = 1;
    minimapCtx.beginPath();
    minimapCtx.moveTo(W / 2, 0);
    minimapCtx.lineTo(W / 2, H);
    minimapCtx.moveTo(0, H / 2);
    minimapCtx.lineTo(W, H / 2);
    minimapCtx.stroke();

    const scaleX = W / CONFIG.WORLD.WIDTH;
    const scaleY = H / CONFIG.WORLD.HEIGHT;

    for (const s of snapshot.minimapShips) {
      const mx = s.x * scaleX;
      const my = s.y * scaleY;
      if (s.id === selfId) {
        minimapCtx.fillStyle = '#7dff3a';
        minimapCtx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      } else {
        minimapCtx.fillStyle = '#ff5d6c';
        minimapCtx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      }
    }
  }

  function updateHoverScanner() {
    if (!latestSnapshot || !inGame || shopOpen) {
      ui.tooltip.classList.add('hidden');
      renderer.setHoverTarget(null);
      return;
    }

    const worldPos = renderer.screenToWorld(controls.mouse.x, controls.mouse.y);
    let found = null;

    // Prioritize minerals for hover scanner
    let bestDist = Infinity;
    for (const m of latestSnapshot.minerals) {
      const node = renderer.mineralNodes.get(m.id);
      const mx = node ? node.container.x : m.x;
      const my = node ? node.container.y : m.y;
      const d = Math.hypot(worldPos.x - mx, worldPos.y - my);
      if (d <= m.radius + 14 && d < bestDist) {
        bestDist = d;
        const def = CONFIG.MINERALS[m.type];
        const sizeDef = CONFIG.MINERAL_SIZES.find((s) => s.id === m.size);
        found = {
          kind: 'mineral',
          x: mx,
          y: my,
          radius: m.radius,
          color: def.color,
          colorInt: def.colorInt,
          title: def.name.toUpperCase(),
          badge: def.rarity.toUpperCase(),
          sizeText: `${(sizeDef ? sizeDef.label : m.size).toUpperCase()} (${m.radius * 2}px)`,
          metricLabel: 'VALUE',
          metricValue: `$${m.value}`,
          metricColor: '#ffd23f'
        };
      }
    }

    // Also allow hovering asteroids to inspect collision danger vs your current HP
    if (!found) {
      const myHp = latestSnapshot.self ? latestSnapshot.self.hp : 100;
      for (const a of latestSnapshot.asteroids) {
        const node = renderer.asteroidNodes.get(a.id);
        const ax = node ? node.container.x : a.x;
        const ay = node ? node.container.y : a.y;
        const d = Math.hypot(worldPos.x - ax, worldPos.y - ay);
        if (d <= a.radius + 8) {
          const sizeDef = CONFIG.ASTEROID_SIZES[a.size];
          const lethal = myHp <= sizeDef.impactDamage;
          found = {
            kind: 'asteroid',
            x: ax,
            y: ay,
            radius: a.radius,
            color: lethal ? '#ff4757' : '#ffb84d',
            colorInt: lethal ? 0xff4757 : 0xffb84d,
            title: 'ASTEROID',
            badge: lethal ? 'LETHAL' : 'HAZARD',
            sizeText: sizeDef.label.toUpperCase(),
            metricLabel: 'COLLISION',
            metricValue: lethal
              ? `KILLS YOU (${sizeDef.impactDamage} DMG)`
              : `-${sizeDef.impactDamage} HP / -${Math.round(sizeDef.moneyDrainPct * 100)}% $`,
            metricColor: lethal ? '#ff5d6c' : '#ffb84d'
          };
          break;
        }
      }
    }

    if (!found) {
      ui.tooltip.classList.add('hidden');
      renderer.setHoverTarget(null);
      return;
    }

    renderer.setHoverTarget(found);
    ui.tooltip.classList.remove('hidden');
    ui.tooltip.style.borderLeftColor = found.color;
    ui.scanDot.style.background = found.color;
    ui.scanDot.style.boxShadow = `0 0 8px ${found.color}`;
    ui.scanTitle.textContent = found.title;
    ui.scanTitle.style.color = found.color;
    ui.scanBadge.textContent = found.badge;
    ui.scanSize.textContent = found.sizeText;
    ui.scanMetricLabel.textContent = found.metricLabel;
    ui.scanMetricValue.textContent = found.metricValue;
    ui.scanMetricValue.style.color = found.metricColor;

    // Keep tooltip comfortably on screen near mouse cursor
    const pad = 18;
    let tx = controls.mouse.x + pad;
    let ty = controls.mouse.y + pad;
    const rect = ui.tooltip.getBoundingClientRect();
    if (tx + rect.width > window.innerWidth - 10) tx = controls.mouse.x - rect.width - pad;
    if (ty + rect.height > window.innerHeight - 10) ty = controls.mouse.y - rect.height - pad;
    ui.tooltip.style.left = `${Math.max(8, tx)}px`;
    ui.tooltip.style.top = `${Math.max(8, ty)}px`;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  // Send player inputs to server at 30Hz
  setInterval(() => {
    if (!inGame || !latestSnapshot || !latestSnapshot.self || !latestSnapshot.self.alive) return;
    const selfNode = renderer.shipNodes.get(selfId);
    const selfPos = selfNode
      ? { x: selfNode.container.x, y: selfNode.container.y }
      : { x: latestSnapshot.self.x, y: latestSnapshot.self.y };
    const input = controls.getInput(selfPos, renderer);
    socket.emit('input', input);
  }, 1000 / 30);

  // Main 60+ FPS PixiJS render loop
  renderer.app.ticker.add((ticker) => {
    const dt = Math.min(0.05, ticker.deltaMS / 1000);
    renderer.syncState(latestSnapshot, selfId, dt);
    updateHoverScanner();
  });
})();
