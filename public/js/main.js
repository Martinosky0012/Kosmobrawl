(async function () {
  const CONFIG = window.KOSMO_CONFIG;

  const ui = {
    gameRoot: document.getElementById('game-root'),
    titleScreen: document.getElementById('title-screen'),
    deathScreen: document.getElementById('death-screen'),
    hud: document.getElementById('hud'),
    sectorTagText: document.getElementById('sector-tag-text'),
    gameTagline: document.getElementById('game-tagline'),
    modeMp: document.getElementById('mode-mp'),
    modeCoop: document.getElementById('mode-coop'),
    modeSp: document.getElementById('mode-sp'),
    spSaveStrip: document.getElementById('sp-save-strip'),
    spSaveText: document.getElementById('sp-save-text'),
    btnResetSave: document.getElementById('btn-reset-save'),
    accountDot: document.getElementById('account-dot'),
    accountText: document.getElementById('account-text'),
    btnAuthOpen: document.getElementById('btn-auth-open'),
    btnAuthLogout: document.getElementById('btn-auth-logout'),
    authModal: document.getElementById('auth-modal'),
    authTabSignup: document.getElementById('auth-tab-signup'),
    authTabLogin: document.getElementById('auth-tab-login'),
    authForm: document.getElementById('auth-form'),
    authServerRow: document.getElementById('auth-server-row'),
    authServerInput: document.getElementById('auth-server-input'),
    authUsername: document.getElementById('auth-username'),
    authPassword: document.getElementById('auth-password'),
    authHint: document.getElementById('auth-hint'),
    authMsg: document.getElementById('auth-msg'),
    btnAuthClose: document.getElementById('btn-auth-close'),
    btnAuthSubmitText: document.getElementById('btn-auth-submit-text'),
    serverUrlRow: document.getElementById('server-url-row'),
    serverUrlInput: document.getElementById('server-url-input'),
    controlsStrip: document.getElementById('controls-strip'),
    pilotName: document.getElementById('pilot-name'),
    colorPicker: document.getElementById('color-picker'),
    mineralLegend: document.getElementById('mineral-legend'),
    btnLaunch: document.getElementById('btn-launch'),
    btnLaunchText: document.getElementById('btn-launch-text'),
    btnRespawn: document.getElementById('btn-respawn'),
    btnRespawnText: document.getElementById('btn-respawn-text'),
    btnDeathMenu: document.getElementById('btn-death-menu'),

    hudMoney: document.getElementById('hud-money'),
    hudKills: document.getElementById('hud-kills'),
    hudHpText: document.getElementById('hud-hp-text'),
    hudHpFill: document.getElementById('hud-hp-fill'),
    spShieldWrap: document.getElementById('sp-shield-wrap'),
    hudShieldText: document.getElementById('hud-shield-text'),
    hudShieldFill: document.getElementById('hud-shield-fill'),
    hudWeaponName: document.getElementById('hud-weapon-name'),
    hudOnline: document.getElementById('hud-online'),
    hudBoard: document.getElementById('hud-board'),
    leaderboardList: document.getElementById('leaderboard-list'),
    eventFeed: document.getElementById('event-feed'),
    bossHud: document.getElementById('boss-hud'),
    bossHudName: document.getElementById('boss-hud-name'),
    bossHudRole: document.getElementById('boss-hud-role'),
    bossHudPhase: document.getElementById('boss-hud-phase'),
    bossHudCoop: document.getElementById('boss-hud-coop'),
    btnBossInvite: document.getElementById('btn-boss-invite'),
    bossHpFill: document.getElementById('boss-hp-fill'),
    bossHpText: document.getElementById('boss-hp-text'),
    coopInviteToast: document.getElementById('coop-invite-toast'),
    coopInviteTitle: document.getElementById('coop-invite-title'),
    coopInviteSub: document.getElementById('coop-invite-sub'),
    btnCoopAccept: document.getElementById('btn-coop-accept'),
    btnCoopDismiss: document.getElementById('btn-coop-dismiss'),

    spStatusBars: document.getElementById('sp-status-bars'),
    spLvText: document.getElementById('sp-lv-text'),
    spXpText: document.getElementById('sp-xp-text'),
    spXpFill: document.getElementById('sp-xp-fill'),
    spCargoText: document.getElementById('sp-cargo-text'),
    spCargoFill: document.getElementById('sp-cargo-fill'),

    spSectorPanel: document.getElementById('sp-sector-panel'),
    spSectorName: document.getElementById('sp-sector-name'),
    spSectorPips: document.getElementById('sp-sector-pips'),
    spSectorOres: document.getElementById('sp-sector-ores'),
    btnSpInv: document.getElementById('btn-sp-inv'),
    btnSpMenu: document.getElementById('btn-sp-menu'),
    spComboPill: document.getElementById('sp-combo-pill'),
    spComboLabel: document.getElementById('sp-combo-label'),
    spComboCount: document.getElementById('sp-combo-count'),
    spComboFill: document.getElementById('sp-combo-fill'),
    spContractsMini: document.getElementById('sp-contracts-mini'),
    contextActionPill: document.getElementById('context-action-pill'),

    btnShield: document.getElementById('btn-shield'),
    shieldState: document.getElementById('shield-state'),
    shieldSub: document.getElementById('shield-sub'),
    shieldBarFill: document.getElementById('shield-bar-fill'),

    btnHudHeal: document.getElementById('btn-hud-heal'),
    hudHealCost: document.getElementById('hud-heal-cost'),
    hudHealSub: document.getElementById('hud-heal-sub'),
    hudHealBar: document.getElementById('hud-heal-bar'),

    btnSprint: document.getElementById('btn-sprint'),
    sprintState: document.getElementById('sprint-state'),
    sprintSub: document.getElementById('sprint-sub'),
    sprintBar: document.getElementById('sprint-bar'),
    abilityBar: document.getElementById('ability-bar'),

    btnShopToggle: document.getElementById('btn-shop-toggle'),
    btnShopLabel: document.getElementById('btn-shop-label'),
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
    shieldRegenBadge: document.getElementById('shield-regen-badge'),
    shieldRegenPips: document.getElementById('shield-regen-pips'),
    shieldRegenStats: document.getElementById('shield-regen-stats'),
    btnBuyShieldRegen: document.getElementById('btn-buy-shield-regen'),
    shopShipList: document.getElementById('shop-ship-list'),

    inventoryDrawer: document.getElementById('inventory-drawer'),
    btnInvClose: document.getElementById('btn-inv-close'),
    invSub: document.getElementById('inv-sub'),
    invCargoFill: document.getElementById('inv-cargo-fill'),
    invList: document.getElementById('inv-list'),
    invQuantumTitle: document.getElementById('inv-quantum-title'),
    invQuantumList: document.getElementById('inv-quantum-list'),
    invStats: document.getElementById('inv-stats'),

    baseModal: document.getElementById('base-modal'),
    baseMoney: document.getElementById('base-money'),
    missionsTabDot: document.getElementById('missions-tab-dot'),
    btnBaseClose: document.getElementById('btn-base-close'),
    baseContent: document.getElementById('base-content'),

    tooltip: document.getElementById('scanner-tooltip'),
    scanDot: document.getElementById('scan-dot'),
    scanTitle: document.getElementById('scan-title'),
    scanBadge: document.getElementById('scan-badge'),
    scanSize: document.getElementById('scan-size'),
    scanMetricLabel: document.getElementById('scan-metric-label'),
    scanMetricValue: document.getElementById('scan-metric-value'),

    deathCause: document.getElementById('death-cause'),
    deathStat1Label: document.getElementById('death-stat-1-label'),
    deathStat2Label: document.getElementById('death-stat-2-label'),
    deathScore: document.getElementById('death-score'),
    deathKills: document.getElementById('death-kills'),

    weaponHotbar: document.getElementById('weapon-hotbar'),
    hotbarLabel: document.getElementById('hotbar-label'),
    hotbarUpgradeSlot: document.getElementById('hotbar-upgrade-slot'),

    btnMusicToggle: document.getElementById('btn-music-toggle'),
    musicVolume: document.getElementById('music-volume'),
    musicVolPct: document.getElementById('music-vol-pct'),
    btnSfxToggle: document.getElementById('btn-sfx-toggle'),

    minimap: document.getElementById('minimap')
  };

  const minimapCtx = ui.minimap.getContext('2d');

  // Custom per-map music playlist (music/*.mp3) + Web Audio combat/UI SFX
  const music = window.KosmoMusic ? new window.KosmoMusic() : null;
  const sfx = window.KosmoSfx ? new window.KosmoSfx() : null;

  function renderMusicUi() {
    if (music && ui.btnMusicToggle && ui.musicVolume) {
      const st = music.getState();
      const pct = Math.round(st.volume * 100);
      ui.btnMusicToggle.textContent = st.muted ? '♪ MUTE' : '♪ MUSIC';
      ui.btnMusicToggle.classList.toggle('muted', st.muted);
      ui.btnMusicToggle.title = st.track
        ? `Playing: ${st.trackLabel} — click or press [M] to mute`
        : 'Toggle music [M]';
      ui.musicVolume.value = String(pct);
      if (ui.musicVolPct) ui.musicVolPct.textContent = st.muted ? '0%' : `${pct}%`;
    }
    if (sfx && ui.btnSfxToggle) {
      const sst = sfx.getState();
      ui.btnSfxToggle.textContent = sst.muted ? 'FX OFF' : 'FX ON';
      ui.btnSfxToggle.classList.toggle('muted', sst.muted);
    }
  }

  function handleToggleMusic() {
    if (!music) return;
    music.toggleMute();
    renderMusicUi();
  }

  function handleToggleSfx() {
    if (!sfx) return;
    sfx.toggleMute();
    renderMusicUi();
  }

  if (music) {
    music.onChange = renderMusicUi;
    music.playRandomForContext('menu', { fadeMs: 0 });
  }
  renderMusicUi();

  if (ui.btnMusicToggle) ui.btnMusicToggle.addEventListener('click', handleToggleMusic);
  if (ui.btnSfxToggle) ui.btnSfxToggle.addEventListener('click', handleToggleSfx);
  if (ui.musicVolume) {
    ui.musicVolume.addEventListener('input', (e) => {
      if (music) music.setVolume(Number(e.target.value) / 100);
      renderMusicUi();
    });
  }

  const unlockAudioOnce = () => {
    if (music) music.unlock();
    if (sfx) sfx.unlock();
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
    window.removeEventListener('touchstart', unlockAudioOnce);
  };
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });
  window.addEventListener('touchstart', unlockAudioOnce, { passive: true });

  // Crisp click SFX on every enabled UI button / tab / swatch
  document.addEventListener('click', (e) => {
    if (!sfx) return;
    const btn = e.target.closest('button, .color-swatch');
    if (!btn || btn.disabled) return;
    if (btn.id === 'btn-sfx-toggle' || btn.id === 'btn-music-toggle') return;
    if (btn.classList.contains('mode-tab') || btn.classList.contains('base-tab') || btn.classList.contains('hotbar-slot')) {
      sfx.playTab();
    } else {
      sfx.playClick();
    }
  });

  // State
  const isNativeMobile = Boolean(
    window.KOSMOBRAWL_NATIVE_MOBILE ||
    (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
  );
  let gameMode = 'mp'; // 'mp' | 'sp'
  let spWorld = null;
  let invOpen = false;
  let baseModalOpen = false;
  let baseTab = 'market';
  let lastNpcFeedback = { mapId: null, text: '' };
  const CRED = (window.KosmoNpcs && window.KosmoNpcs.CRED) || '₵';
  let resetSaveArmed = false;
  let resetSaveTimer = null;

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

  const isStoryMode = () => gameMode === 'sp' || gameMode === 'coop';
  const isOnlineStory = () => gameMode === 'coop';
  const MP_WEAPON_ORDER = Object.values(CONFIG.WEAPONS);
  const SP_WEAPON_ORDER = [...MP_WEAPON_ORDER, ...Object.values(CONFIG.SINGLEPLAYER.EXTRA_WEAPONS)];
  const getWeaponOrder = () => (isStoryMode() ? SP_WEAPON_ORDER : MP_WEAPON_ORDER);
  let lastRenderedMapKey = '';
  let lastBaseRenderKey = '';
  let activeBossInvite = null;
  let bossInviteTimer = null;

  function storyAction(action, payload = {}, onDone = null) {
    if (gameMode === 'sp' && spWorld) {
      let res = { ok: false };
      if (action === 'sellItem') res = spWorld.sellItem(payload.itemId, payload.qty ?? null);
      else if (action === 'sellAllCargo') res = spWorld.sellAllCargo();
      else if (action === 'sellSurplusCargo') res = spWorld.sellSurplusCargo();
      else if (action === 'stationRepair') res = spWorld.stationRepair();
      else if (action === 'buyRepair') res = spWorld.buyRepair();
      else if (action === 'buyHullUpgrade') res = spWorld.buyHullUpgrade();
      else if (action === 'buyMagnetUpgrade') res = spWorld.buyMagnetUpgrade();
      else if (action === 'buySpeedUpgrade') res = spWorld.buySpeedUpgrade();
      else if (action === 'buyCargoUpgrade') res = spWorld.buyCargoUpgrade();
      else if (action === 'buyExtractorUpgrade') res = spWorld.buyExtractorUpgrade();
      else if (action === 'buyShieldRegenUpgrade') res = spWorld.buyShieldRegenUpgrade();
      else if (action === 'buyShip') res = spWorld.buyShip(payload.shipId);
      else if (action === 'buyWeapon') res = spWorld.buyWeapon(payload.weaponId);
      else if (action === 'upgradeWeapon') res = spWorld.upgradeWeapon(payload.weaponId);
      else if (action === 'deliverMission') res = spWorld.deliverMission(payload.missionId || null);
      else if (action === 'rerollMission') res = spWorld.rerollMission(payload.missionId || null);
      else if (action === 'depositToQuantumBag') res = spWorld.depositToQuantumBag(payload.itemId, payload.qty ?? null);
      else if (action === 'depositAllToQuantumBag') res = spWorld.depositAllToQuantumBag({ keepMissionItems: Boolean(payload.keepMissionItems) });
      else if (action === 'withdrawFromQuantumBag') res = spWorld.withdrawFromQuantumBag(payload.itemId, payload.qty ?? null);
      else if (action === 'warpThroughPortal') res = spWorld.warpThroughPortal(payload.portalId || null);
      else if (action === 'respawnAtBase') { spWorld.respawnAtBase(); res = { ok: true }; }
      else if (action === 'useAbility') res = spWorld.useAbility(payload.abilityId);
      if (typeof onDone === 'function') onDone(res);
      if (baseModalOpen) renderBaseModal();
      return;
    }
    if (gameMode === 'coop' && socket && socket.connected) {
      socket.emit('coopAction', { action, ...payload }, (res) => {
        if (typeof onDone === 'function') onDone(res);
        if (baseModalOpen) setTimeout(() => renderBaseModal(), 40);
      });
    }
  }

  function showBossInviteToast(invite) {
    if (!ui.coopInviteToast || !invite) return;
    activeBossInvite = invite;
    ui.coopInviteTitle.textContent = `⚔ CO-OP BOSS: ${invite.bossName}`;
    ui.coopInviteSub.textContent = `${invite.hostName} needs backup (${invite.playerCount} pilot${invite.playerCount > 1 ? 's' : ''})`;
    ui.coopInviteToast.classList.remove('hidden');
    clearTimeout(bossInviteTimer);
    const ms = Math.max(4000, (invite.expiresAt || Date.now() + 25000) - Date.now());
    bossInviteTimer = setTimeout(() => {
      activeBossInvite = null;
      ui.coopInviteToast.classList.add('hidden');
    }, ms);
  }

  if (ui.btnCoopDismiss) {
    ui.btnCoopDismiss.addEventListener('click', () => {
      activeBossInvite = null;
      clearTimeout(bossInviteTimer);
      ui.coopInviteToast.classList.add('hidden');
    });
  }

  if (ui.btnCoopAccept) {
    ui.btnCoopAccept.addEventListener('click', () => {
      if (!activeBossInvite || !socket || !socket.connected) return;
      const arenaId = activeBossInvite.arenaId;
      ui.coopInviteToast.classList.add('hidden');
      activeBossInvite = null;
      openBaseModal(false);
      toggleInventory(false);
      socket.emit('coopJoinBoss', arenaId, (res) => {
        if (res && res.ok) {
          pushFeedMessage(`JOINED CO-OP BOSS FIGHT: ${res.bossName}!`, 'good');
        } else if (res && res.reason) {
          pushFeedMessage(res.reason.toUpperCase(), 'danger');
        }
      });
    });
  }

  if (ui.btnBossInvite) {
    ui.btnBossInvite.addEventListener('click', () => {
      storyAction('inviteBoss', {}, (res) => {
        if (res && res.ok) pushFeedMessage('SENT CO-OP BOSS INVITE TO ONLINE PILOTS!', 'good');
      });
    });
  }
  const getWeaponDef = (id) => CONFIG.WEAPONS[id] || CONFIG.SINGLEPLAYER.EXTRA_WEAPONS[id] || CONFIG.WEAPONS.pulse;

  function getWeaponDps(w, level = 1) {
    return CONFIG.getWeaponStats(w.id, level).dps;
  }

  const MAX_WEAPON_DPS = Math.max(
    ...SP_WEAPON_ORDER.map((w) => CONFIG.getWeaponStats(w.id, CONFIG.WEAPON_UPGRADE.MAX_LEVEL).dps),
    1
  );
  const MIN_WEAPON_DPS = Math.min(...SP_WEAPON_ORDER.map((w) => getWeaponDps(w, 1)), 0);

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
    if (w.id === 'prism_laser') {
      return `<svg viewBox="0 0 28 28" fill="none"><polygon points="4,14 10,8 10,20" fill="${c}"/><rect x="9" y="10" width="17" height="8" fill="${c}" opacity="0.35"/><rect x="9" y="12" width="17" height="4" fill="${c}"/><rect x="10" y="13" width="16" height="2" fill="#ffffff"/></svg>`;
    }
    if (w.id === 'uranium') {
      return `<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="9" fill="${c}" opacity="0.35"/><circle cx="14" cy="14" r="6" fill="${c}"/><circle cx="14" cy="14" r="2.8" fill="#ffffff"/><rect x="13" y="2" width="2" height="4" fill="${c}"/><rect x="13" y="22" width="2" height="4" fill="${c}"/><rect x="2" y="13" width="4" height="2" fill="${c}"/><rect x="22" y="13" width="4" height="2" fill="${c}"/></svg>`;
    }
    if (w.id === 'antimatter') {
      return `<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="10" stroke="${c}" stroke-width="2" opacity="0.8"/><circle cx="14" cy="14" r="5" fill="${c}"/><circle cx="14" cy="14" r="2.4" fill="#07020c"/><path d="M5 14L10 11M23 14L18 17" stroke="#5ef2ff" stroke-width="2"/></svg>`;
    }
    return `<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="6" fill="${c}"/></svg>`;
  }

  function getAbilityIconSvg(ab) {
    const c = ab.color;
    if (ab.id === 'dash') {
      return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M4 12h12M12 6l7 6-7 6" stroke="${c}" stroke-width="2.4" stroke-linecap="square"/><path d="M2 8h6M2 16h6" stroke="#ffffff" stroke-width="1.6" opacity="0.8"/></svg>`;
    }
    if (ab.id === 'mega_beam') {
      return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="2" y="7" width="20" height="10" fill="${c}" opacity="0.32"/><rect x="2" y="9.5" width="20" height="5" fill="${c}"/><rect x="2" y="11" width="20" height="2" fill="#ffffff"/><circle cx="6" cy="12" r="4" fill="#ffffff"/></svg>`;
    }
    if (ab.id === 'arc_lightning') {
      return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M14 2L5 13h6l-2 9 10-12h-6l1-8z" fill="${c}" stroke="#ffffff" stroke-width="1.2"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><circle cx="12" cy="12" r="9" stroke="${c}" stroke-width="2.2"/><circle cx="12" cy="12" r="5" stroke="#ffffff" stroke-width="1.5" opacity="0.85"/><circle cx="12" cy="12" r="2.5" fill="${c}"/></svg>`;
  }

  const ABILITY_ORDER = Object.values(CONFIG.ABILITIES || {});
  const abilityBtnEls = new Map();
  if (ui.abilityBar && ABILITY_ORDER.length > 0) {
    ui.abilityBar.innerHTML = '';
    for (const ab of ABILITY_ORDER) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ability-btn';
      btn.style.setProperty('--ab-color', ab.color);
      btn.title = `[${ab.keyLabel}] ${ab.name} — ${ab.desc} (${(ab.cooldownMs / 1000).toFixed(1)}s CD)`;
      btn.innerHTML = `
        <div class="ability-top">
          <span class="ability-key">${ab.keyLabel}</span>
          <span class="ability-cd-text">RDY</span>
        </div>
        <span class="ability-icon">${getAbilityIconSvg(ab)}</span>
        <span class="ability-name">${ab.name.toUpperCase()}</span>
        <span class="ability-cd-fill" style="width:100%;"></span>
      `;
      btn.addEventListener('click', () => triggerAbility(ab.id));
      ui.abilityBar.appendChild(btn);
      abilityBtnEls.set(ab.id, {
        btn,
        cdText: btn.querySelector('.ability-cd-text'),
        cdFill: btn.querySelector('.ability-cd-fill'),
        ab
      });
    }
  }

  function triggerAbility(abilityId) {
    if (!inGame || shopOpen || baseModalOpen || invOpen) return;
    if (!latestSnapshot || !latestSnapshot.self || !latestSnapshot.self.alive) return;
    if (isStoryMode()) {
      storyAction('useAbility', { abilityId }, (res) => {
        if (res && !res.ok && res.reason) {
          pushFeedMessage(`${abilityId.toUpperCase()}: ${res.reason.toUpperCase()}`, 'danger');
        }
      });
      return;
    }
    if (socket) {
      socket.emit('useAbility', abilityId, (res) => {
        if (res && !res.ok && res.reason) {
          pushFeedMessage(`${abilityId.toUpperCase()}: ${res.reason.toUpperCase()}`, 'danger');
        }
      });
    }
  }

  function updateAbilityHud(self) {
    const cds = (self && self.abilityCooldowns) || {};
    for (const [id, entry] of abilityBtnEls) {
      const rem = Math.max(0, Number(cds[id]) || 0);
      const onCd = rem > 0;
      entry.btn.classList.toggle('on-cd', onCd);
      entry.cdText.textContent = onCd ? `${(rem / 1000).toFixed(1)}s` : 'RDY';
      const pct = onCd ? Math.max(0, Math.min(100, 100 - (rem / Math.max(1, entry.ab.cooldownMs)) * 100)) : 100;
      entry.cdFill.style.width = `${pct}%`;
    }
  }

  function updateSprintHud(self) {
    if (!ui.btnSprint) return;
    const eligible = Boolean(self && self.sprintEligible);
    ui.btnSprint.classList.toggle('hidden', !eligible);
    if (!eligible) {
      controls.sprintHold = false;
      controls.sprintToggle = false;
      return;
    }
    const maxStam = self.sprintMaxStamina || 100;
    const stam = Math.max(0, Math.min(maxStam, self.sprintStamina || 0));
    const pct = Math.round((stam / Math.max(1, maxStam)) * 100);
    const active = Boolean(self.sprintActive || controls.sprintToggle);
    ui.btnSprint.classList.toggle('active', active);
    ui.btnSprint.classList.toggle('depleted', stam <= 5);
    ui.sprintState.textContent = self.sprintActive ? 'BOOST!' : (controls.sprintToggle ? 'ARMED' : `${pct}%`);
    ui.sprintSub.textContent = isStoryMode()
      ? `ROOKIE BOOST (LV.1-${(CONFIG.SPRINT && CONFIG.SPRINT.SOLO_MAX_LEVEL) || 5}) • +42% SPD`
      : 'UNDERDOG BOOST • +42% SPEED';
    ui.sprintBar.style.width = `${pct}%`;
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

  function renderTitleLegend() {
    ui.mineralLegend.innerHTML = '';
    const list = isStoryMode()
      ? Object.values(CONFIG.SINGLEPLAYER.ITEMS).filter((i) => i.category === 'mineral')
      : Object.values(CONFIG.MINERALS).filter((m) => m.weight > 0);
    for (const m of list) {
      const item = document.createElement('div');
      item.className = 'legend-item';
      item.innerHTML = `<span class="legend-swatch" style="background:${m.color};box-shadow:0 0 8px ${m.color};"></span><span>${m.name.toUpperCase()}</span>`;
      ui.mineralLegend.appendChild(item);
    }
  }

  let authMode = 'signup';
  let cachedLeaderboard = [];
  const auth = window.KosmoAuth || null;
  const localSaveAdapter = window.KosmoSingleplayerWorld.SaveAdapter;
  const activeSaveAdapter = auth ? auth.createSaveAdapter(localSaveAdapter) : localSaveAdapter;

  function getApiBaseUrl() {
    if (!isNativeMobile) return '';
    return (
      (ui.authServerInput && ui.authServerInput.value.trim()) ||
      (ui.serverUrlInput && ui.serverUrlInput.value.trim()) ||
      localStorage.getItem('kosmobrawl_server_url') ||
      window.KOSMOBRAWL_DEFAULT_SERVER_URL ||
      'http://kosmobrawl.duckdns.org:3000'
    );
  }

  function renderAccountStrip() {
    if (!ui.accountText || !auth) return;
    if (auth.isLoggedIn()) {
      const stateLabel = auth.syncState === 'syncing' ? 'SYNCING...' : auth.syncState === 'offline' ? 'OFFLINE QUEUED' : 'CLOUD SYNCED';
      ui.accountDot.className = `account-dot ${auth.syncState}`;
      ui.accountText.textContent = `@${auth.user.username.toUpperCase()} • ${stateLabel}`;
      ui.btnAuthOpen.classList.add('hidden');
      ui.btnAuthLogout.classList.remove('hidden');
    } else {
      ui.accountDot.className = 'account-dot local';
      ui.accountText.textContent = 'GUEST • LOCAL SAVE';
      ui.btnAuthOpen.classList.remove('hidden');
      ui.btnAuthLogout.classList.add('hidden');
    }
  }

  function setAuthMode(mode) {
    authMode = mode === 'login' ? 'login' : 'signup';
    ui.authTabSignup.classList.toggle('active', authMode === 'signup');
    ui.authTabLogin.classList.toggle('active', authMode === 'login');
    ui.btnAuthSubmitText.textContent = authMode === 'signup' ? '[ CREATE ACCOUNT ]' : '[ LOG IN ]';
    ui.authHint.textContent = authMode === 'signup'
      ? 'Signing up uploads your current local Solo save to your account automatically.'
      : 'Logging in loads your cloud save from the server onto this device.';
    ui.authMsg.classList.add('hidden');
    ui.authPassword.setAttribute('autocomplete', authMode === 'signup' ? 'new-password' : 'current-password');
  }

  function openAuthModal(force, mode) {
    if (!ui.authModal) return;
    const show = typeof force === 'boolean' ? force : ui.authModal.classList.contains('hidden');
    ui.authModal.classList.toggle('hidden', !show);
    if (show) {
      if (mode) setAuthMode(mode);
      if (ui.authServerRow) ui.authServerRow.classList.toggle('hidden', !isNativeMobile);
      if (ui.authServerInput && !ui.authServerInput.value) {
        ui.authServerInput.value = getApiBaseUrl();
      }
      setTimeout(() => ui.authUsername.focus(), 40);
    }
  }

  function showAuthMsg(text, isError = true) {
    ui.authMsg.textContent = text;
    ui.authMsg.className = `auth-msg${isError ? ' error' : ' ok'}`;
  }

  if (auth) {
    auth.configure({
      getBaseUrl: getApiBaseUrl,
      onChange: () => {
        renderAccountStrip();
        refreshSaveStrip();
      }
    });
    renderAccountStrip();
    auth.restoreSession().then((res) => {
      if (res && res.ok && res.save) {
        localSaveAdapter.save(res.save);
        refreshSaveStrip();
      }
    });
  }

  if (ui.btnAuthOpen) ui.btnAuthOpen.addEventListener('click', () => openAuthModal(true, 'signup'));
  if (ui.btnAuthClose) ui.btnAuthClose.addEventListener('click', () => openAuthModal(false));
  if (ui.authTabSignup) ui.authTabSignup.addEventListener('click', () => setAuthMode('signup'));
  if (ui.authTabLogin) ui.authTabLogin.addEventListener('click', () => setAuthMode('login'));
  if (ui.btnAuthLogout) {
    ui.btnAuthLogout.addEventListener('click', async () => {
      if (!auth) return;
      await auth.logout();
      pushFeedMessage('LOGGED OUT — LOCAL SAVE ACTIVE', '');
      renderAccountStrip();
      refreshSaveStrip();
    });
  }
  if (ui.authForm) {
    ui.authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!auth) return;
      if (isNativeMobile && ui.authServerInput && ui.authServerInput.value.trim()) {
        localStorage.setItem('kosmobrawl_server_url', ui.authServerInput.value.trim());
        if (ui.serverUrlInput) ui.serverUrlInput.value = ui.authServerInput.value.trim();
      }
      const username = ui.authUsername.value.trim();
      const password = ui.authPassword.value;
      ui.btnAuthSubmitText.textContent = authMode === 'signup' ? '[ CREATING... ]' : '[ LOGGING IN... ]';
      let res;
      if (authMode === 'signup') {
        const localGuest = localSaveAdapter.load();
        res = await auth.signup(username, password, localGuest);
      } else {
        res = await auth.login(username, password);
      }
      setAuthMode(authMode);
      if (!res || !res.ok) {
        showAuthMsg((res && res.error) || 'Request failed', true);
        return;
      }
      if (res.save) {
        localSaveAdapter.save(res.save);
      }
      if (res.user && res.user.username) {
        ui.pilotName.value = res.user.username;
        localStorage.setItem('kosmobrawl_name', res.user.username);
      }
      ui.authPassword.value = '';
      showAuthMsg(authMode === 'signup' ? 'Account created & cloud save linked!' : 'Logged in! Cloud save loaded.', false);
      refreshSaveStrip();
      setTimeout(() => openAuthModal(false), 650);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.authModal && !ui.authModal.classList.contains('hidden')) {
      openAuthModal(false);
    }
  });
  window.addEventListener('beforeunload', () => {
    if (auth && auth.isLoggedIn() && spWorld) {
      auth.pushSaveNow(spWorld.serializeProgress());
    }
  });

  function refreshSaveStrip() {
    const summary = localSaveAdapter ? localSaveAdapter.getSummary() : null;
    if (!isStoryMode()) {
      ui.spSaveStrip.classList.add('hidden');
      return;
    }
    ui.spSaveStrip.classList.remove('hidden');
    if (summary) {
      const mapDef = CONFIG.SINGLEPLAYER.MAPS.find((m) => m.id === summary.mapId) || CONFIG.SINGLEPLAYER.MAPS[0];
      const tag = gameMode === 'coop' ? (auth && auth.isLoggedIn() ? 'CO-OP CLOUD' : 'CO-OP SAVE') : (auth && auth.isLoggedIn() ? 'CLOUD' : 'SAVED');
      ui.spSaveText.textContent = `${tag}: LV.${summary.level} • ${CRED}${summary.money} • ${mapDef.name.toUpperCase()}`;
      ui.btnResetSave.classList.remove('hidden');
      ui.btnLaunchText.textContent = gameMode === 'coop' ? '[ JOIN ONLINE STORY ]' : '[ CONTINUE OFFLINE ]';
    } else {
      ui.spSaveText.textContent = gameMode === 'coop'
        ? 'ONLINE CO-OP STORY • SAVED PROGRESS & CO-OP BOSSES'
        : (auth && auth.isLoggedIn() ? 'CLOUD ACCOUNT READY (NEW RUN)' : 'LOCAL AUTO-SAVE READY (NO SAVE YET)');
      ui.btnResetSave.classList.add('hidden');
      ui.btnLaunchText.textContent = gameMode === 'coop' ? '[ LAUNCH CO-OP STORY ]' : '[ START OFFLINE ]';
    }
  }

  function setTitleMode(mode) {
    gameMode = (mode === 'sp' || mode === 'coop') ? mode : 'mp';
    ui.modeMp.classList.toggle('active', gameMode === 'mp');
    ui.modeMp.setAttribute('aria-selected', String(gameMode === 'mp'));
    if (ui.modeCoop) {
      ui.modeCoop.classList.toggle('active', gameMode === 'coop');
      ui.modeCoop.setAttribute('aria-selected', String(gameMode === 'coop'));
    }
    ui.modeSp.classList.toggle('active', gameMode === 'sp');
    ui.modeSp.setAttribute('aria-selected', String(gameMode === 'sp'));

    if (gameMode === 'coop') {
      ui.sectorTagText.textContent = 'ONLINE CO-OP STORY // SAVED PROGRESS & BOSS RAIDS';
      ui.gameTagline.textContent = 'PLAY STORY ONLINE • FIGHT SECTOR BOSSES CO-OP • CLOUD SAVED';
      ui.controlsStrip.innerHTML = `
        <span><b>WASD</b> MOVE</span>
        <span><b>SPC/R/C/V</b> ABILITIES</span>
        <span><b>I</b> CARGO</span>
        <span><b>F</b> DOCK / BOSS PORTAL</span>
        <span><b>SHIFT</b> ROOKIE SPRINT</span>
      `;
      renderer.setSectorTheme('copper_jupiter', CONFIG.SINGLEPLAYER.WORLD_WIDTH, CONFIG.SINGLEPLAYER.WORLD_HEIGHT, 0xe07a3d);
    } else if (gameMode === 'sp') {
      ui.sectorTagText.textContent = 'OFFLINE STORY // 4 SECTORS & GATEKEEPER BOSSES';
      ui.gameTagline.textContent = 'MINE ORES • DEFEAT SECTOR BOSSES • UPGRADE SHIPS';
      ui.controlsStrip.innerHTML = `
        <span><b>WASD</b> MOVE</span>
        <span><b>SPC/R/C/V</b> ABILITIES</span>
        <span><b>I</b> CARGO</span>
        <span><b>F</b> DOCK / BOSS PORTAL</span>
        <span><b>SHIFT</b> ROOKIE SPRINT</span>
      `;
      renderer.setSectorTheme('copper_jupiter', CONFIG.SINGLEPLAYER.WORLD_WIDTH, CONFIG.SINGLEPLAYER.WORLD_HEIGHT, 0xe07a3d);
    } else {
      ui.sectorTagText.textContent = 'DEEP SECTOR 09 // LIVE MULTIPLAYER';
      ui.gameTagline.textContent = 'MINE RARE ORES • UPGRADE SHIPS MID-GAME • OUTGUN PILOTS';
      ui.controlsStrip.innerHTML = `
        <span><b>WASD</b> MOVE</span>
        <span><b>SPC/R/C/V</b> ABILITIES</span>
        <span><b>Q</b> PATCH HULL</span>
        <span><b>X</b> NEBULA SHIELD</span>
        <span><b>B</b> ARMORY</span>
      `;
      ui.btnLaunchText.textContent = '[ LAUNCH SHIP ]';
      renderer.setSectorTheme(null, CONFIG.WORLD.WIDTH, CONFIG.WORLD.HEIGHT, 0xff4757);
    }
    if (ui.serverUrlRow) {
      ui.serverUrlRow.classList.toggle('hidden', !(isNativeMobile && (gameMode === 'mp' || gameMode === 'coop')));
    }
    refreshSaveStrip();
    renderTitleLegend();
  }

  ui.modeMp.addEventListener('click', () => setTitleMode('mp'));
  if (ui.modeCoop) ui.modeCoop.addEventListener('click', () => setTitleMode('coop'));
  ui.modeSp.addEventListener('click', () => setTitleMode('sp'));
  ui.btnResetSave.addEventListener('click', () => {
    if (!resetSaveArmed) {
      resetSaveArmed = true;
      ui.btnResetSave.classList.add('armed');
      ui.btnResetSave.textContent = 'CONFIRM?';
      clearTimeout(resetSaveTimer);
      resetSaveTimer = setTimeout(() => {
        resetSaveArmed = false;
        ui.btnResetSave.classList.remove('armed');
        ui.btnResetSave.textContent = 'RESET SAVE';
      }, 3200);
      return;
    }
    clearTimeout(resetSaveTimer);
    resetSaveArmed = false;
    ui.btnResetSave.classList.remove('armed');
    ui.btnResetSave.textContent = 'RESET SAVE';
    localSaveAdapter.reset();
    if (auth && auth.isLoggedIn()) auth.resetCloudSave();
    refreshSaveStrip();
  });

  renderTitleLegend();

  // Saved callsign & mobile server URL convenience
  const savedName = localStorage.getItem('kosmobrawl_name');
  if (savedName) ui.pilotName.value = savedName;
  const defaultServerUrl = window.KOSMOBRAWL_DEFAULT_SERVER_URL || 'http://kosmobrawl.duckdns.org:3000';
  if (ui.serverUrlInput) {
    ui.serverUrlInput.value = localStorage.getItem('kosmobrawl_server_url') || defaultServerUrl;
  }

  // Socket.IO connection (offline-safe on Android; connects immediately on Web for live background)
  let socket = null;
  let activeSocketUrl = null;

  function ensureSocket(targetUrl) {
    if (typeof io !== 'function') return null;
    const normalized = targetUrl ? String(targetUrl).trim().replace(/\/+$/, '') : undefined;
    if (socket && activeSocketUrl === normalized) {
      if (!socket.connected) socket.connect();
      return socket;
    }
    if (socket) {
      try { socket.disconnect(); } catch (_) {}
      socket = null;
    }
    activeSocketUrl = normalized;
    socket = io(normalized, { autoConnect: true, timeout: 6000 });

    socket.on('connect', () => {
      if (gameMode === 'mp' || gameMode === 'coop') selfId = socket.id;
    });

    socket.on('state', (snapshot) => {
      if (isStoryMode()) return;
      latestSnapshot = snapshot;
      renderer.handleServerEvents(snapshot.events, selfId);
      if (sfx) sfx.handleEvents(snapshot.events, selfId, renderer.camera);
      processFeedEvents(snapshot.events);
      updateHud(snapshot);
    });

    socket.on('coopState', (snapshot) => {
      if (gameMode !== 'coop') return;
      latestSnapshot = snapshot;
      const sp = snapshot.singleplayer;
      if (sp && sp.map) {
        const mapKey = `${sp.map.id}|${snapshot.worldWidth}|${snapshot.worldHeight}`;
        if (lastRenderedMapKey !== mapKey) {
          lastRenderedMapKey = mapKey;
          renderer.clearWorldEntities();
          renderer.setSectorTheme(sp.inBossArena ? null : sp.map.bgTheme, snapshot.worldWidth, snapshot.worldHeight, sp.map.accentInt);
          if (snapshot.self) {
            renderer.camera.x = snapshot.self.x;
            renderer.camera.y = snapshot.self.y;
          }
          if (music) music.playRandomForContext(sp.inBossArena ? 'mp' : sp.map.id);
        }
      }
      renderer.handleServerEvents(snapshot.events, selfId);
      if (sfx) sfx.handleEvents(snapshot.events, selfId, renderer.camera);
      processFeedEvents(snapshot.events);
      updateHud(snapshot);
      if (baseModalOpen && snapshot.self && sp) {
        const bKey = `${baseTab}|${snapshot.self.money}|${sp.cargoUsed}|${sp.quantumBagUsed}|${snapshot.self.shipId}|${snapshot.self.weapon}|${sp.activeMission ? sp.activeMission.id + ':' + sp.activeMission.canDeliver : ''}`;
        if (bKey !== lastBaseRenderKey) {
          lastBaseRenderKey = bKey;
          renderBaseModal();
        }
      }
    });

    socket.on('coopSaveSync', (savePayload) => {
      if (localSaveAdapter && savePayload) {
        localSaveAdapter.save(savePayload);
      }
    });

    socket.on('coopBossInvite', (invite) => {
      if (gameMode === 'coop' && inGame) {
        showBossInviteToast(invite);
      }
    });

    return socket;
  }

  if (!isNativeMobile) {
    ensureSocket(window.KOSMOBRAWL_SERVER_URL || undefined);
  }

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
    const w = getWeaponDef(weaponId);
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

    const handleRes = (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`UPGRADE: ${res.reason.toUpperCase()}`, 'danger');
      } else if (res && res.ok) {
        flashHotbarCustom(`${w.name.toUpperCase()} UPGRADED TO LV.${res.level} (${res.dps} DPS)!`, '#3de68c');
        if (res.level >= CONFIG.WEAPON_UPGRADE.MAX_LEVEL) {
          closeUpgradePreview();
        } else {
          openUpgradePreview(weaponId);
        }
      }
    };

    if (isStoryMode()) {
      storyAction('upgradeWeapon', { weaponId }, handleRes);
    } else {
      socket.emit('upgradeWeapon', weaponId, handleRes);
    }
    return true;
  }

  function syncTouchControlsVisibility() {
    const el = document.getElementById('touch-controls');
    if (!el || !controls) return;
    const show = Boolean(controls.touch.active && inGame && !shopOpen && !invOpen && !baseModalOpen);
    el.classList.toggle('hidden', !show);
  }

  function toggleInventory(force) {
    if (!inGame || !isStoryMode()) return;
    invOpen = typeof force === 'boolean' ? force : !invOpen;
    if (invOpen) {
      baseModalOpen = false;
      ui.baseModal.classList.add('hidden');
    }
    ui.inventoryDrawer.classList.toggle('hidden', !invOpen);
    if (invOpen && latestSnapshot) renderInventoryDrawer(latestSnapshot);
    syncTouchControlsVisibility();
  }

  function openBaseModal(force, tabName) {
    if (!inGame || !isStoryMode()) return;
    const nearStation = spWorld ? spWorld.isNearStation() : Boolean(latestSnapshot && latestSnapshot.singleplayer && latestSnapshot.singleplayer.nearStation);
    if (force !== false && !nearStation) {
      pushFeedMessage('FLY TO THE ISS BASE (CENTER) TO DOCK', 'danger');
      return;
    }
    baseModalOpen = typeof force === 'boolean' ? force : !baseModalOpen;
    if (baseModalOpen) {
      invOpen = false;
      ui.inventoryDrawer.classList.add('hidden');
      if (tabName) baseTab = tabName;
      for (const b of ui.baseModal.querySelectorAll('.base-tab')) {
        b.classList.toggle('active', b.dataset.tab === baseTab);
      }
      lastBaseRenderKey = '';
    }
    ui.baseModal.classList.toggle('hidden', !baseModalOpen);
    if (baseModalOpen) renderBaseModal();
    syncTouchControlsVisibility();
  }

  function toggleShop(force) {
    if (!inGame) return;
    if (force === false && upgradePreviewWeaponId) {
      closeUpgradePreview();
    }
    if (isStoryMode()) {
      if (force === false) {
        openBaseModal(false);
        return;
      }
      openBaseModal();
      return;
    }
    shopOpen = typeof force === 'boolean' ? force : !shopOpen;
    ui.shopDrawer.classList.toggle('hidden', !shopOpen);
    if (shopOpen && latestSnapshot && latestSnapshot.self) {
      renderShop(latestSnapshot.self, true);
    }
    syncTouchControlsVisibility();
  }

  function triggerInteract() {
    if (!inGame || !isStoryMode()) return;
    const sp = latestSnapshot && latestSnapshot.singleplayer;
    const nearPortal = spWorld ? spWorld.getNearestPortal() : (sp && sp.nearPortal);
    if (nearPortal) {
      storyAction('warpThroughPortal', { portalId: nearPortal.id }, (res) => {
        if (res && res.ok) {
          if (spWorld) {
            const snap = spWorld.getSnapshot();
            renderer.clearWorldEntities();
            renderer.setSectorTheme(snap.singleplayer.inBossArena ? null : snap.singleplayer.map.bgTheme, spWorld.W, spWorld.H, snap.singleplayer.map.accentInt);
            renderer.camera.x = spWorld.player.x;
            renderer.camera.y = spWorld.player.y;
            lastHotbarKey = '';
            if (music) music.playRandomForContext(snap.singleplayer.inBossArena ? 'mp' : snap.singleplayer.map.id);
            if (snap.singleplayer.inBossArena && snap.boss) {
              pushFeedMessage(`⚔ BOSS ARENA: ${snap.boss.name} (${snap.boss.role})`, 'danger');
            } else {
              pushFeedMessage(`WARPED TO SECTOR ${snap.singleplayer.map.index}: ${snap.singleplayer.map.name.toUpperCase()}`, 'good');
            }
          }
        } else if (res && res.reason) {
          pushFeedMessage(res.reason.toUpperCase(), 'danger');
        }
      });
      return;
    }
    const nearStation = spWorld ? spWorld.isNearStation() : Boolean(sp && sp.nearStation);
    if (nearStation) {
      openBaseModal(true);
    }
  }

  function triggerUpgradeKeyE() {
    if (!inGame) return;
    if (upgradePreviewWeaponId) {
      confirmPreviewUpgrade();
    }
  }

  function triggerShield() {
    if (!inGame || isStoryMode()) return;
    socket.emit('activateShield', (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`SHIELD: ${res.reason.toUpperCase()}`, 'danger');
      }
    });
  }

  function triggerPatchHull() {
    if (!inGame) return;
    if (isStoryMode()) {
      storyAction('buyRepair', {}, (res) => {
        if (res && !res.ok && res.reason) pushFeedMessage(`PATCH HULL: ${res.reason.toUpperCase()}`, 'danger');
      });
      return;
    }
    socket.emit('buyRepair', (res) => {
      if (res && !res.ok && res.reason) {
        pushFeedMessage(`PATCH HULL: ${res.reason.toUpperCase()}`, 'danger');
      }
    });
  }

  function selectWeaponByIndex(idx) {
    if (!inGame || !latestSnapshot || !latestSnapshot.self) return;
    const w = getWeaponOrder()[idx];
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
        if (isStoryMode()) storyAction('buyWeapon', { weaponId: w.id });
        else socket.emit('buyWeapon', w.id);
      }
      flashHotbarLabel(w, lv);
    } else if (self.money >= w.price) {
      closeUpgradePreview();
      if (isStoryMode()) openBaseModal(true, 'weapons');
      else toggleShop(true);
    }
  }

  function cycleOwnedWeapon(dir) {
    if (!inGame || !latestSnapshot || !latestSnapshot.self) return;
    closeUpgradePreview();
    const self = latestSnapshot.self;
    const ownedOrdered = getWeaponOrder().filter((w) => self.ownedWeapons.includes(w.id));
    if (ownedOrdered.length <= 1) return;
    const curIdx = Math.max(0, ownedOrdered.findIndex((w) => w.id === self.weapon));
    const nextIdx = (curIdx + dir + ownedOrdered.length) % ownedOrdered.length;
    const target = ownedOrdered[nextIdx];
    const lv = (self.weaponLevels && self.weaponLevels[target.id]) || 1;
    if (isStoryMode()) storyAction('buyWeapon', { weaponId: target.id });
    else socket.emit('buyWeapon', target.id);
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

  const controls = new window.KosmoControls({
    onToggleShop: (force) => toggleShop(force),
    onKeyE: () => triggerUpgradeKeyE(),
    onActivateShield: () => triggerShield(),
    onSelectWeaponSlot: (idx) => selectWeaponByIndex(idx),
    onCycleWeapon: (dir) => cycleOwnedWeapon(dir),
    onPatchHull: () => triggerPatchHull(),
    onToggleInventory: (force) => toggleInventory(force),
    onInteract: () => triggerInteract(),
    onToggleMusic: () => handleToggleMusic(),
    onTouchActivated: () => syncTouchControlsVisibility(),
    onUseAbility: (id) => triggerAbility(id)
  });

  function applyModeHudChrome() {
    const isStory = isStoryMode();
    ui.spStatusBars.classList.toggle('hidden', !isStory);
    ui.spShieldWrap.classList.remove('hidden');
    ui.spSectorPanel.classList.toggle('hidden', !isStory);
    ui.hudBoard.classList.toggle('hidden', isStory);
    ui.btnShield.classList.toggle('hidden', isStory);
    ui.btnShopLabel.textContent = isStory ? 'ISS BASE' : 'ARMORY';
    ui.contextActionPill.classList.add('hidden');
    if (ui.bossHud) ui.bossHud.classList.add('hidden');
    if (ui.coopInviteToast) ui.coopInviteToast.classList.add('hidden');
  }

  function returnToMainMenu() {
    if (spWorld) {
      spWorld.save();
      if (auth && auth.isLoggedIn()) auth.pushSaveNow(spWorld.serializeProgress());
    }
    if (gameMode === 'coop' && socket && socket.connected) {
      socket.emit('coopLeave');
    }
    inGame = false;
    shopOpen = false;
    invOpen = false;
    baseModalOpen = false;
    lastRenderedMapKey = '';
    closeUpgradePreview();
    ui.hud.classList.add('hidden');
    ui.deathScreen.classList.add('hidden');
    ui.shopDrawer.classList.add('hidden');
    ui.inventoryDrawer.classList.add('hidden');
    ui.baseModal.classList.add('hidden');
    if (ui.bossHud) ui.bossHud.classList.add('hidden');
    if (ui.coopInviteToast) ui.coopInviteToast.classList.add('hidden');
    ui.titleScreen.classList.remove('hidden');
    renderer.clearWorldEntities();
    lastHotbarKey = '';
    lastShopKey = '';
    document.body.classList.remove('in-game');
    if (music) {
      music.setDocked(false);
      music.playRandomForContext('menu');
    }
    syncTouchControlsVisibility();
    setTitleMode(gameMode);
  }

  function launchGame() {
    const name = ui.pilotName.value.trim() || 'PILOT';
    localStorage.setItem('kosmobrawl_name', name);

    if (gameMode === 'sp') {
      if (!spWorld || !inGame) {
        spWorld = new window.KosmoSingleplayerWorld.KosmoSingleplayerWorld(CONFIG, {
          name,
          colorId: selectedColorId,
          saveAdapter: activeSaveAdapter
        });
      }
      selfId = spWorld.player.id;
      inGame = true;
      lastHotbarKey = '';
      lastShopKey = '';
      renderer.clearWorldEntities();
      renderer.setSectorTheme(spWorld.currentMap.bgTheme, spWorld.W, spWorld.H, spWorld.currentMap.accentInt);
      if (music) music.playRandomForContext(spWorld.currentMap.id);
      applyModeHudChrome();
      ui.titleScreen.classList.add('hidden');
      ui.deathScreen.classList.add('hidden');
      ui.hud.classList.remove('hidden');
      document.body.classList.add('in-game');
      latestSnapshot = spWorld.getSnapshot();
      updateHud(latestSnapshot);
      syncTouchControlsVisibility();
      pushFeedMessage(`SECTOR ${spWorld.currentMap.index}: ${spWorld.currentMap.name.toUpperCase()}`, 'good');
      return;
    }

    spWorld = null;
    lastRenderedMapKey = '';
    renderer.clearWorldEntities();
    renderer.setSectorTheme(null, CONFIG.WORLD.WIDTH, CONFIG.WORLD.HEIGHT, 0xff4757);
    applyModeHudChrome();

    const chosenUrl = isNativeMobile && ui.serverUrlInput
      ? (ui.serverUrlInput.value.trim() || defaultServerUrl)
      : (window.KOSMOBRAWL_SERVER_URL || undefined);
    if (isNativeMobile && chosenUrl) {
      localStorage.setItem('kosmobrawl_server_url', chosenUrl);
    }
    const mpSocket = ensureSocket(chosenUrl);
    if (!mpSocket) {
      pushFeedMessage('ONLINE SERVER UNAVAILABLE — TRY STORY OFFLINE', 'danger');
      return;
    }

    const doJoin = () => {
      if (gameMode === 'coop') {
        const localSave = localSaveAdapter ? localSaveAdapter.load() : null;
        mpSocket.emit('coopJoin', {
          name,
          colorId: selectedColorId,
          token: auth && auth.token ? auth.token : null,
          localSave
        }, (res) => {
          if (res && res.ok) {
            selfId = res.id;
            inGame = true;
            lastHotbarKey = '';
            lastShopKey = '';
            ui.titleScreen.classList.add('hidden');
            ui.deathScreen.classList.add('hidden');
            ui.hud.classList.remove('hidden');
            document.body.classList.add('in-game');
            toggleShop(false);
            syncTouchControlsVisibility();
            pushFeedMessage(res.cloudLinked ? 'ONLINE CO-OP STORY • CLOUD SAVE ACTIVE' : 'ONLINE CO-OP STORY • CONNECTED', 'good');
          }
        });
        return;
      }

      mpSocket.emit('join', { name, colorId: selectedColorId }, (res) => {
        if (res && res.ok) {
          selfId = res.id;
          inGame = true;
          lastHotbarKey = '';
          lastShopKey = '';
          ui.titleScreen.classList.add('hidden');
          ui.deathScreen.classList.add('hidden');
          ui.hud.classList.remove('hidden');
          document.body.classList.add('in-game');
          if (music) {
            music.setDocked(false);
            music.playRandomForContext('mp');
          }
          toggleShop(false);
          syncTouchControlsVisibility();
        }
      });
    };

    if (mpSocket.connected) {
      doJoin();
    } else {
      ui.btnLaunchText.textContent = '[ CONNECTING... ]';
      const onConn = () => {
        cleanup();
        ui.btnLaunchText.textContent = '[ LAUNCH SHIP ]';
        doJoin();
      };
      const onErr = () => {
        cleanup();
        ui.btnLaunchText.textContent = '[ LAUNCH SHIP ]';
        pushFeedMessage('CANNOT REACH SERVER URL', 'danger');
      };
      const timer = setTimeout(onErr, 6500);
      const cleanup = () => {
        clearTimeout(timer);
        mpSocket.off('connect', onConn);
        mpSocket.off('connect_error', onErr);
      };
      mpSocket.once('connect', onConn);
      mpSocket.once('connect_error', onErr);
    }
  }

  function respawnSolo() {
    if (!isStoryMode()) return;
    storyAction('respawnAtBase', {}, () => {
      inGame = true;
      ui.deathScreen.classList.add('hidden');
      ui.hud.classList.remove('hidden');
      document.body.classList.add('in-game');
      if (spWorld) {
        const snap = spWorld.getSnapshot();
        renderer.clearWorldEntities();
        renderer.setSectorTheme(snap.singleplayer.map.bgTheme, spWorld.W, spWorld.H, snap.singleplayer.map.accentInt);
        renderer.camera.x = spWorld.player.x;
        renderer.camera.y = spWorld.player.y;
        latestSnapshot = snap;
        updateHud(latestSnapshot);
      }
      syncTouchControlsVisibility();
      pushFeedMessage('RESPAWNED AT ISS BASE', 'good');
    });
  }

  ui.btnLaunch.addEventListener('click', launchGame);
  ui.btnRespawn.addEventListener('click', () => {
    if (isStoryMode()) respawnSolo();
    else launchGame();
  });
  ui.btnDeathMenu.addEventListener('click', returnToMainMenu);
  ui.btnSpMenu.addEventListener('click', returnToMainMenu);
  ui.btnSpInv.addEventListener('click', () => toggleInventory());
  ui.btnInvClose.addEventListener('click', () => toggleInventory(false));
  ui.btnBaseClose.addEventListener('click', () => openBaseModal(false));
  ui.contextActionPill.addEventListener('click', triggerInteract);

  for (const tabBtn of ui.baseModal.querySelectorAll('.base-tab')) {
    tabBtn.addEventListener('click', () => {
      baseTab = tabBtn.dataset.tab;
      for (const b of ui.baseModal.querySelectorAll('.base-tab')) {
        b.classList.toggle('active', b === tabBtn);
      }
      renderBaseModal();
    });
  }

  ui.pilotName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') launchGame();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !ui.deathScreen.classList.contains('hidden')) {
      if (isStoryMode()) respawnSolo();
      else launchGame();
    }
  });

  ui.btnShield.addEventListener('click', triggerShield);
  ui.btnHudHeal.addEventListener('click', triggerPatchHull);
  ui.hotbarUpgradeSlot.addEventListener('click', confirmPreviewUpgrade);

  if (ui.btnSprint) {
    ui.btnSprint.addEventListener('click', () => {
      controls.sprintToggle = !controls.sprintToggle;
    });
  }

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

  if (ui.btnBuyShieldRegen) {
    ui.btnBuyShieldRegen.addEventListener('click', () => {
      socket.emit('buyShieldRegen', (res) => {
        if (res && !res.ok && res.reason) {
          pushFeedMessage(`SHIELD REGEN: ${res.reason.toUpperCase()}`, 'danger');
        }
      });
    });
  }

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
          invOpen = false;
          baseModalOpen = false;
          ui.inventoryDrawer.classList.add('hidden');
          ui.baseModal.classList.add('hidden');
          ui.hud.classList.add('hidden');
          document.body.classList.remove('in-game');
          if (music) music.setDocked(false);
          ui.deathCause.textContent = ev.cause;
          if (isStoryMode()) {
            ui.deathStat1Label.textContent = 'UNSOLD CARGO LOST';
            ui.deathStat2Label.textContent = 'CREDITS & LEVEL KEPT';
            ui.deathScore.textContent = `${ev.lostCargo || 0} ITEMS`;
            ui.deathKills.textContent = `${CRED}${ev.finalScore} / LV.${ev.level || 1}`;
            ui.btnRespawnText.textContent = '[ RELAUNCH AT ISS BASE ]';
            ui.btnDeathMenu.classList.remove('hidden');
          } else {
            ui.deathStat1Label.textContent = 'FINAL SCORE';
            ui.deathStat2Label.textContent = 'PILOTS ELIMINATED';
            ui.deathScore.textContent = ev.finalScore;
            ui.deathKills.textContent = ev.finalKills;
            ui.btnRespawnText.textContent = '[ RELAUNCH ]';
            ui.btnDeathMenu.classList.add('hidden');
          }
          ui.deathScreen.classList.remove('hidden');
          syncTouchControlsVisibility();
        } else if (ev.attackerId === selfId) {
          pushFeedMessage(`ELIMINATED ${ev.victimName} (+${CRED}${ev.bounty})`, 'good');
        } else {
          pushFeedMessage(`${ev.victimName}: ${ev.cause.toUpperCase()}`, 'danger');
        }
      } else if (ev.type === 'spLevelUp') {
        pushFeedMessage(`LEVEL UP! NOW LV.${ev.level} (+HP & +DMG)`, 'good');
      } else if (ev.type === 'spMissionReady') {
        pushFeedMessage(`✓ MISSION READY: ${ev.title} — RETURN TO ${ev.npcName.toUpperCase()}!`, 'good');
      } else if (ev.type === 'spContractDone') {
        const taken = Array.isArray(ev.deliveredItems) && ev.deliveredItems.length
          ? ` (-${ev.deliveredItems.map((d) => `${d.qty} ${d.name}`).join(', ')})`
          : '';
        pushFeedMessage(`✓ ${ev.npcName ? ev.npcName.toUpperCase() + ': ' : ''}${ev.title}${taken} → +${CRED}${ev.rewardMoney} / +${ev.rewardXp} XP`, 'good');
      } else if (ev.type === 'spMilestone') {
        pushFeedMessage(`★ MILESTONE: ${ev.name.toUpperCase()} (${ev.perkText})`, 'good');
      } else if (ev.type === 'spFullHaul') {
        pushFeedMessage(`★ FULL HAUL +20% BONUS! (+${CRED}${ev.bonusAmount})`, 'good');
      } else if (ev.type === 'spAnomalySpawn') {
        pushFeedMessage(`★ ANOMALY DETECTED: ${ev.name.toUpperCase()}!`, 'good');
      } else if (ev.type === 'spBossPhase2') {
        pushFeedMessage(`⚡ ${ev.name} ENTERED PHASE 2 OVERDRIVE!`, 'danger');
      } else if (ev.type === 'spBossDefeated') {
        pushFeedMessage(`★ BOSS DEFEATED: ${ev.bossName} (+${CRED}${ev.rewardMoney} / +${ev.rewardXp} XP) — PORTAL OPEN!`, 'good');
      } else if (ev.type === 'spBossAllyJoined') {
        pushFeedMessage(`⚔ ${ev.name} JOINED YOUR CO-OP BOSS FIGHT (${ev.coopCount} PILOTS)!`, 'good');
      } else if (ev.type === 'spAnomalyCleared') {
        pushFeedMessage(`★ CLEARED ${ev.name.toUpperCase()} (+${CRED}${ev.bonus})`, 'good');
      } else if (ev.type === 'enemyKilled' && ev.isWarden) {
        pushFeedMessage(`DEFEATED ${ev.name}! (+${ev.xp} XP)`, 'good');
      } else if (ev.type === 'asteroidDrain' && ev.playerId === selfId) {
        const msg = ev.drained > 0
          ? `ASTEROID IMPACT! LOST ${CRED}${ev.drained} & ${ev.damage} HP`
          : `ASTEROID IMPACT! -${ev.damage} HP`;
        pushFeedMessage(msg, 'danger');
      }
    }
  }

  function updateHud(snapshot) {
    if (!snapshot) return;

    // Online count & leaderboard (MP only)
    if (gameMode === 'mp') {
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
    }

    const self = snapshot.self;
    if (!self || !self.alive) return;

    ui.hudMoney.textContent = self.money;
    ui.hudKills.textContent = self.kills;
    ui.hudHpText.textContent = `${self.hp} / ${self.maxHp}`;

    const pct = Math.max(0, Math.min(100, (self.hp / self.maxHp) * 100));
    ui.hudHpFill.style.width = `${pct}%`;
    ui.hudHpFill.style.background = pct > 55 ? '#3de68c' : pct > 28 ? '#ffd23f' : '#ff4757';

    const wLv = (self.weaponLevels && self.weaponLevels[self.weapon]) || 1;
    const w = getWeaponDef(self.weapon);
    ui.hudWeaponName.textContent = `${w.name.toUpperCase()} LV.${wLv}`;
    ui.hudWeaponName.style.color = w.color;

    // Show gold notification dot on ARMORY / ISS BASE button
    const canAffordWeapon = getWeaponOrder().some(
      (item) => !self.ownedWeapons.includes(item.id) && self.money >= item.price
    );
    const magLevels = CONFIG.TOOLS.magnet.levels;
    const nextMag = magLevels[(self.magnetLevel || 0) + 1];
    const canAffordMagnet = Boolean(nextMag && self.money >= nextMag.price);
    const srLevels = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.UPGRADES && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen.levels) || [];
    const nextSr = srLevels[(self.shieldRegenLevel || 0) + 1];
    const canAffordShieldRegen = Boolean(nextSr && self.money >= nextSr.price);
    const ownedShips = self.ownedShips || ['scout'];
    const canAffordShip = Object.values((CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS) || {}).some(
      (s) => !ownedShips.includes(s.id) && self.money >= s.price
    );
    const sp = snapshot.singleplayer;
    const hasCargoToSell = Boolean(sp && sp.cargoUsed > 0);
    ui.shopDot.classList.toggle('hidden', !(canAffordWeapon || canAffordMagnet || canAffordShieldRegen || canAffordShip || (sp && sp.nearStation && hasCargoToSell)));

    if (sp) {
      updateSoloHud(snapshot);
      if (invOpen) renderInventoryDrawer(snapshot);
      if (baseModalOpen && !sp.nearStation) {
        openBaseModal(false);
      }
    } else {
      updateShieldHud(self);
      if (ui.spShieldWrap && self.maxShield > 0) {
        ui.spShieldWrap.classList.remove('hidden');
        const shPct = Math.max(0, Math.min(100, ((self.shield || 0) / Math.max(1, self.maxShield)) * 100));
        const waitTxt = self.shieldRegenDelayMs > 0 && self.shield < self.maxShield
          ? `${(self.shieldRegenDelayMs / 1000).toFixed(1)}s`
          : `+${self.shieldRegenPerSec || 0}/s`;
        ui.hudShieldText.textContent = `${self.shield || 0} / ${self.maxShield} • ${waitTxt}`;
        ui.hudShieldFill.style.width = `${shPct}%`;
        ui.hudShieldFill.classList.toggle('recharging', (self.shield || 0) < self.maxShield && (self.shieldRegenDelayMs || 0) <= 0);
        ui.hudShieldFill.classList.toggle('broken', (self.shield || 0) <= 0);
      }
    }

    updateHealHud(self);
    updateSprintHud(self);
    updateAbilityHud(self);
    renderHotbar(self);
    renderUpgradeSlot(self);

    if (shopOpen && gameMode === 'mp') {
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

    const w = getWeaponDef(upgradePreviewWeaponId);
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
      : `Press [E] or click to upgrade ${w.name} to Lv.${lv + 1} (${stats.dps} → ${nextDps} DPS) for ${CRED}${stats.nextUpgradeCost}`;

    el.innerHTML = `
      <span class="up-key">${isMax ? 'MAX' : 'E'}</span>
      <span class="up-next-lv">${isMax ? 'L' + lv : 'L' + (lv + 1)}</span>
      <span class="slot-icon">${getWeaponIconSvg(w)}</span>
      <span class="up-arrows">${THREE_GREEN_ARROWS_SVG}</span>
      <span class="up-cost">${isMax ? 'MAX' : CRED + stats.nextUpgradeCost}</span>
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
      ui.hudHealCost.textContent = `${CRED}${cost}`;
      ui.hudHealSub.textContent = `NEED ${CRED}${cost} TO HEAL +${healAmount} HP`;
      ui.hudHealBar.style.width = `${Math.min(100, (self.money / cost) * 100)}%`;
    } else {
      btn.classList.add('ready');
      btn.disabled = false;
      ui.hudHealCost.textContent = `${CRED}${cost}`;
      ui.hudHealSub.textContent = `HEAL +${healAmount} HP (${healPct}% MAX)`;
      ui.hudHealBar.style.width = '100%';
    }
  }

  function renderHotbar(self) {
    const order = getWeaponOrder();
    const lvSig = order.map((w) => (self.weaponLevels && self.weaponLevels[w.id]) || 1).join(',');
    const key = `${gameMode}|${self.weapon}|${self.ownedWeapons.join(',')}|${lvSig}|${self.money}|${upgradePreviewWeaponId || ''}`;
    if (key === lastHotbarKey) return;
    lastHotbarKey = key;

    const activeWeapon = getWeaponDef(self.weapon);
    const activeLv = (self.weaponLevels && self.weaponLevels[activeWeapon.id]) || 1;
    if (!upgradePreviewWeaponId) {
      ui.hotbarLabel.textContent = `${activeWeapon.name.toUpperCase()} LV.${activeLv}  •  ${getWeaponDps(activeWeapon, activeLv)} DPS`;
      ui.hotbarLabel.style.color = activeWeapon.color;
      ui.hotbarLabel.style.setProperty('--active-glow', hexToRgba(activeWeapon.color, 0.65));
    }

    ui.weaponHotbar.innerHTML = '';
    const span = Math.max(1, MAX_WEAPON_DPS - MIN_WEAPON_DPS);

    order.forEach((w, idx) => {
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
        ? `[${idx + 1}] ${w.name} Lv.${lv} (${dps} DPS)${stats.nextUpgradeCost ? ` — Press [${idx + 1}] twice, then [E] to upgrade (${CRED}${stats.nextUpgradeCost})` : ' (MAX)'}`
        : `${w.name} — ${CRED}${w.price} (${dps} DPS)`;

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
        <span class="slot-dps-tag">${owned ? 'DPS' : CRED}</span>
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
      ui.shieldSub.textContent = `>20% LEADER WEALTH (${CRED}${self.shieldThreshold})`;
      ui.shieldBarFill.style.width = '0%';
    } else if (self.shieldCooldownMs > 0) {
      const secs = (self.shieldCooldownMs / 1000).toFixed(1);
      const pct = Math.max(0, Math.min(100, 100 - (self.shieldCooldownMs / CONFIG.NEBULA_SHIELD.COOLDOWN_MS) * 100));
      btn.classList.add('cooldown');
      btn.disabled = true;
      ui.shieldState.textContent = `${secs}s`;
      ui.shieldSub.textContent = `RECHARGING • WEALTH CAP ${CRED}${self.shieldThreshold}`;
      ui.shieldBarFill.style.width = `${pct}%`;
    } else {
      btn.classList.add('ready');
      btn.disabled = false;
      ui.shieldState.textContent = 'READY';
      ui.shieldSub.textContent = `SAFE FARM • WEALTH CAP ${CRED}${self.shieldThreshold}`;
      ui.shieldBarFill.style.width = '100%';
    }
  }

  function renderShop(self, force) {
    ui.shopMoney.textContent = self.money;

    // Patch Hull — fixed % of max HP, cost scales with healing done + 5s no-damage cooldown
    const { cost: repairCost, healAmount: repairAmt, healPct } = CONFIG.getRepairStats(self.hp, self.maxHp);
    const dmgWait = (self.damageCooldownMs || 0) > 0;

    ui.repairName.textContent = repairAmt > 0 ? `PATCH HULL (+${repairAmt} HP / ${healPct}%)` : `PATCH HULL (${healPct}% MAX)`;
    ui.repairCost.textContent = repairAmt > 0 ? `${CRED}${repairCost}` : 'FULL';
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
    ui.hullUpgradeCost.textContent = maxedHull ? 'MAX' : `${CRED}${hullCost}`;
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
      ui.btnBuyMagnet.textContent = magLv === 0 ? `BUY ${CRED}${nextMag.price}` : `UPGRADE ${CRED}${nextMag.price}`;
      ui.btnBuyMagnet.className = 'wc-btn buy';
      ui.btnBuyMagnet.disabled = self.money < nextMag.price;
    }

    // Tools: Shield Regenerator (Online Ships)
    if (ui.shieldRegenBadge && ui.btnBuyShieldRegen) {
      const srLevels = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.UPGRADES && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen && CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen.levels) || [];
      const maxSrLv = Math.max(0, srLevels.length - 1);
      const srLv = self.shieldRegenLevel || 0;
      const curShip = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS && CONFIG.SINGLEPLAYER.SHIPS[self.shipId || 'scout']) || { baseShieldRegen: 3 };
      const curLvlObj = srLevels[srLv] || { mult: 1, flatBonus: 0 };
      const nextSr = srLevels[srLv + 1];
      const curRate = Math.round((curShip.baseShieldRegen || 0) * curLvlObj.mult + curLvlObj.flatBonus);

      ui.shieldRegenBadge.textContent = `LV.${srLv} / ${maxSrLv}`;
      ui.shieldRegenPips.innerHTML = '';
      for (let i = 1; i <= maxSrLv; i++) {
        const pip = document.createElement('span');
        pip.className = `tool-pip${i <= srLv ? ' filled' : ''}`;
        ui.shieldRegenPips.appendChild(pip);
      }

      if (!nextSr) {
        ui.shieldRegenStats.textContent = `+${curRate}/s (MAX)`;
        ui.btnBuyShieldRegen.textContent = 'MAXED';
        ui.btnBuyShieldRegen.className = 'wc-btn equipped';
        ui.btnBuyShieldRegen.disabled = true;
      } else {
        const nextRate = Math.round((curShip.baseShieldRegen || 0) * nextSr.mult + nextSr.flatBonus);
        ui.shieldRegenStats.textContent = `+${curRate}/s → +${nextRate}/s`;
        ui.btnBuyShieldRegen.textContent = srLv === 0 ? `BUY ${CRED}${nextSr.price}` : `UPGRADE ${CRED}${nextSr.price}`;
        ui.btnBuyShieldRegen.className = 'wc-btn buy';
        ui.btnBuyShieldRegen.disabled = self.money < nextSr.price;
      }
    }

    const order = getWeaponOrder();
    const lvSig = order.map((w) => (self.weaponLevels && self.weaponLevels[w.id]) || 1).join(',');
    const ownedShips = self.ownedShips || ['scout'];
    const key = `${self.money}|${self.weapon}|${self.ownedWeapons.join(',')}|${lvSig}|${self.shipId || 'scout'}|${ownedShips.join(',')}`;
    if (!force && key === lastShopKey) return;
    lastShopKey = key;

    // Spaceships (Hangar) — buy & upgrade ships mid-game!
    if (ui.shopShipList && CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS) {
      ui.shopShipList.innerHTML = '';
      const ships = Object.values(CONFIG.SINGLEPLAYER.SHIPS);
      const previews = (renderer.atlas && renderer.atlas.shipPreviewUrls) || {};
      const colorId = self.colorId || selectedColorId || 'ember';
      for (const s of ships) {
        const owned = ownedShips.includes(s.id);
        const equipped = (self.shipId || 'scout') === s.id;
        const previewUrl = (previews[s.id] && previews[s.id][colorId]) || s.spriteUrl || '';
        const card = document.createElement('div');
        card.className = `hangar-card${equipped ? ' equipped' : ''}`;
        card.innerHTML = `
          <div class="hangar-top">
            <div class="hangar-preview">${previewUrl ? `<img src="${previewUrl}" alt="${escapeHtml(s.name)}" />` : ''}</div>
            <div class="hangar-meta">
              <div class="wc-top">
                <span class="wc-name">${escapeHtml(s.name.toUpperCase())}</span>
                <span class="wc-price">${owned ? (equipped ? 'ACTIVE' : 'OWNED') : CRED + s.price}</span>
              </div>
              <div class="wc-desc">${escapeHtml(s.desc)}</div>
            </div>
          </div>
          <div class="hangar-stats">
            <div class="hangar-stat"><span>HP</span><strong>${s.baseHp}</strong></div>
            <div class="hangar-stat"><span>SPD</span><strong>${Math.round(s.speedMult * 100)}%</strong></div>
            <div class="hangar-stat"><span>SHD</span><strong>${s.baseShield}</strong></div>
            <div class="hangar-stat"><span>REG</span><strong>+${s.baseShieldRegen}/s</strong></div>
          </div>
          <div class="wc-footer">
            <span class="wc-stats">${equipped ? 'CURRENTLY PILOTING' : (owned ? 'SWITCH MID-GAME' : `COST: ${CRED}${s.price}`)}</span>
            <button class="wc-btn ${equipped ? 'equipped' : owned ? '' : 'buy'}" type="button" ${(!owned && self.money < s.price) || equipped ? 'disabled' : ''}>${equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY ${CRED}${s.price}`}</button>
          </div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          socket.emit('buyShip', s.id, (res) => {
            if (res && !res.ok && res.reason) {
              pushFeedMessage(`SHIP: ${res.reason.toUpperCase()}`, 'danger');
            }
          });
        });
        ui.shopShipList.appendChild(card);
      }
    }

    ui.weaponList.innerHTML = '';
    order.forEach((w, idx) => {
      const owned = self.ownedWeapons.includes(w.id);
      const equipped = self.weapon === w.id;
      const affordable = self.money >= w.price;
      const lv = (self.weaponLevels && self.weaponLevels[w.id]) || 1;
      const stats = CONFIG.getWeaponStats(w.id, lv);
      const nextStats = stats.nextUpgradeCost ? CONFIG.getWeaponStats(w.id, lv + 1) : null;

      const card = document.createElement('div');
      card.className = `weapon-card${equipped ? ' equipped' : ''}`;
      card.style.borderLeftColor = w.color;

      const btnLabel = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY ${CRED}${w.price}`;
      const btnClass = equipped ? 'equipped' : owned ? '' : 'buy';
      const dpsLine = nextStats
        ? `${stats.dps} → ${nextStats.dps} DPS`
        : `${stats.dps} DPS (MAX)`;

      card.innerHTML = `
        <div class="wc-top">
          <span class="wc-name">[${idx + 1}] ${w.name.toUpperCase()}</span>
          <span class="wc-price">${owned ? `LV.${lv}/${stats.maxLevel}` : CRED + w.price}</span>
        </div>
        <div class="wc-desc">${w.desc}</div>
        <div class="wc-footer">
          <span class="wc-stats">DMG ${stats.damage}${stats.pellets > 1 ? 'x' + stats.pellets : ''} &bull; ${dpsLine}</span>
          <div class="wc-actions">
            ${owned && stats.nextUpgradeCost ? `<button class="wc-btn upgrade" type="button" ${self.money < stats.nextUpgradeCost ? 'disabled' : ''}>UP ${CRED}${stats.nextUpgradeCost}</button>` : ''}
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

  function updateSoloHud(snapshot) {
    const sp = snapshot.singleplayer;
    if (!sp) return;

    ui.spLvText.textContent = `LV.${sp.level} PILOT (+${sp.dmgBonusPct}% DMG)`;
    ui.spXpText.textContent = `${sp.xp} / ${sp.xpToNext} XP`;
    ui.spXpFill.style.width = `${Math.min(100, (sp.xp / Math.max(1, sp.xpToNext)) * 100)}%`;

    const shPct = Math.max(0, Math.min(100, (sp.shield / Math.max(1, sp.maxShield)) * 100));
    const waitTxt = sp.shieldRegenDelayMs > 0 && sp.shield < sp.maxShield
      ? `${(sp.shieldRegenDelayMs / 1000).toFixed(1)}s`
      : `+${sp.shieldRegenPerSec}/s`;
    ui.hudShieldText.textContent = `${sp.shield} / ${sp.maxShield} • ${waitTxt}`;
    ui.hudShieldFill.style.width = `${shPct}%`;
    ui.hudShieldFill.classList.toggle('recharging', sp.shield < sp.maxShield && sp.shieldRegenDelayMs <= 0);
    ui.hudShieldFill.classList.toggle('broken', sp.shield <= 0);

    const cargoPct = Math.min(100, (sp.cargoUsed / Math.max(1, sp.cargoMax)) * 100);
    ui.spCargoText.textContent = `${sp.cargoUsed} / ${sp.cargoMax}`;
    ui.spCargoFill.style.width = `${cargoPct}%`;
    ui.spCargoFill.classList.toggle('full', cargoPct >= 100);

    const onlineTag = sp.isOnlineCoop ? ` • ${sp.roomPlayerCount || 1} CO-OP` : '';
    ui.spSectorName.textContent = sp.inBossArena
      ? `⚔ ${sp.map.name.toUpperCase()}${onlineTag}`
      : `S${sp.map.index}: ${sp.map.name.toUpperCase()}${onlineTag}`;
    ui.spSectorName.style.color = sp.map.accentColor;

    // Boss Health Bar HUD
    if (ui.bossHud) {
      const boss = snapshot.boss;
      const showBoss = Boolean(sp.inBossArena && boss && boss.alive);
      ui.bossHud.classList.toggle('hidden', !showBoss);
      if (showBoss) {
        ui.bossHudName.textContent = boss.name;
        ui.bossHudName.style.color = boss.color || '#ffd23f';
        const liveCallout = boss.shieldActive
          ? '🛡 AEGIS SHIELD (-65% DMG)'
          : (boss.patternLabel || boss.role || 'SECTOR GATEKEEPER');
        ui.bossHudRole.textContent = `${boss.role || 'GATEKEEPER'} • ${liveCallout}`;
        ui.bossHudRole.style.color = boss.state === 'recover'
          ? '#7dff3a'
          : (boss.shieldActive ? '#5ef2ff' : (boss.state === 'phase_shift' ? '#ff4757' : ''));
        ui.bossHudPhase.textContent = boss.phase >= 2 ? 'PHASE 2 • ENRAGED' : 'PHASE 1';
        ui.bossHudPhase.classList.toggle('enraged', boss.phase >= 2);
        ui.bossHudCoop.textContent = boss.coopCount > 1 ? `CO-OP ×${boss.coopCount}` : 'SOLO';
        if (ui.btnBossInvite) ui.btnBossInvite.classList.toggle('hidden', !sp.isOnlineCoop);
        const bpct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
        ui.bossHpFill.style.width = `${bpct}%`;
        ui.bossHpFill.style.background = boss.phase >= 2
          ? 'linear-gradient(90deg, #ff3b4e, #ffd23f)'
          : `linear-gradient(90deg, ${boss.color || '#ff9f43'}, #ffd23f)`;
        ui.bossHpText.textContent = `${boss.hp} / ${boss.maxHp}`;
      }
    }

    ui.spSectorPips.innerHTML = CONFIG.SINGLEPLAYER.MAPS.map((m) => {
      const unlocked = sp.unlockedMaps.includes(m.id);
      const active = sp.map.id === m.id;
      return `<span class="sp-sector-pip${unlocked ? ' unlocked' : ''}${active ? ' active' : ''}" title="Sector ${m.index}: ${m.name}"></span>`;
    }).join('');

    ui.spSectorOres.innerHTML = sp.map.minerals.map((entry) => {
      const def = CONFIG.SINGLEPLAYER.ITEMS[entry.type];
      if (!def) return '';
      return `<span class="sp-ore-chip"><i style="background:${def.color};box-shadow:0 0 6px ${def.color};"></i>${def.name.toUpperCase()}</span>`;
    }).join('');

    if (sp.nearPortal) {
      ui.contextActionPill.classList.remove('hidden');
      ui.contextActionPill.classList.add('portal');
      ui.contextActionPill.textContent = sp.nearPortal.needsBoss
        ? `[F] CHALLENGE BOSS: ${sp.nearPortal.bossName} • REC. LV.${sp.nearPortal.recommendedLevel}`
        : `[F] WARP TO ${sp.nearPortal.label} • REC. LV.${sp.nearPortal.recommendedLevel}`;
    } else if (sp.nearStation) {
      ui.contextActionPill.classList.remove('hidden', 'portal');
      if (sp.readyMissionCount > 0) {
        ui.contextActionPill.textContent = '[F] DOCK AT ISS • MISSION READY!';
      } else {
        ui.contextActionPill.textContent = sp.cargoUsed > 0
          ? `[F] DOCK AT ISS BASE • SELL ${CRED}${sp.cargoValue}`
          : '[F] DOCK AT ISS BASE';
      }
    } else {
      ui.contextActionPill.classList.add('hidden');
    }
    if (ui.missionsTabDot) {
      ui.missionsTabDot.classList.toggle('hidden', !(sp.readyMissionCount > 0));
    }
    if (music) music.setDocked(Boolean(sp.nearStation));

    // Overdrive Combo Streak pill
    if (ui.spComboPill && sp.combo) {
      const showCombo = sp.combo.count >= 2 && sp.combo.timerRatio > 0;
      ui.spComboPill.classList.toggle('hidden', !showCombo);
      if (showCombo) {
        ui.spComboLabel.textContent = sp.combo.label || `STREAK x1.0`;
        ui.spComboCount.textContent = `${sp.combo.count} HIT`;
        ui.spComboFill.style.width = `${Math.round(sp.combo.timerRatio * 100)}%`;
      }
    }

    // Compact live NPC mission objectives (hidden on narrow mobile via CSS)
    if (ui.spContractsMini && sp.missions) {
      ui.spContractsMini.classList.remove('hidden');
      const key = sp.missions.map((m) => {
        const kSig = m.killsReq ? `${m.killsReq.progress}/${m.killsReq.goal}` : '-';
        const iSig = (m.itemsReq || []).map((r) => `${r.haveQty}/${r.qty}`).join(',');
        return `${m.id}:${m.accepted ? 1 : 0}:${kSig}:${iSig}:${m.canDeliver ? 1 : 0}`;
      }).join('|');
      if (ui.spContractsMini.dataset.key !== key) {
        ui.spContractsMini.dataset.key = key;
        ui.spContractsMini.innerHTML = sp.missions.map((m) => {
          if (m.accepted === false) {
            return `<div class="mini-contract">
              <div class="mini-contract-top"><span>FLY TO ISS BASE • ${(sp.npc && sp.npc.name ? escapeHtml(sp.npc.name.split(' ')[0].toUpperCase()) : 'BROKER')}</span><b>LOCKED</b></div>
              <div class="sp-bar-track"><div class="sp-bar-fill contract" style="width:0%"></div></div>
            </div>`;
          }
          let doneSteps = 0;
          let totalSteps = 0;
          if (m.killsReq) {
            doneSteps += Math.min(m.killsReq.progress, m.killsReq.goal);
            totalSteps += m.killsReq.goal;
          }
          for (const r of m.itemsReq || []) {
            doneSteps += Math.min(r.haveQty, r.qty);
            totalSteps += r.qty;
          }
          const pct = Math.min(100, Math.round((doneSteps / Math.max(1, totalSteps)) * 100));
          const rightTxt = m.canDeliver ? 'READY!' : `${doneSteps}/${totalSteps}`;
          return `<div class="mini-contract${m.canDeliver ? ' ready' : ''}">
            <div class="mini-contract-top"><span>#${m.orderNum || 1} ${escapeHtml(m.title)}</span><b>${rightTxt}</b></div>
            <div class="sp-bar-track"><div class="sp-bar-fill contract" style="width:${pct}%"></div></div>
          </div>`;
        }).join('');
      }
    }
  }

  function renderInventoryDrawer(snapshot) {
    const sp = snapshot.singleplayer;
    const self = snapshot.self;
    if (!sp || !self) return;

    ui.invSub.textContent = `${sp.cargoUsed} / ${sp.cargoMax} UNITS • EST. ${CRED}${sp.cargoValue}`;
    const pct = Math.min(100, (sp.cargoUsed / Math.max(1, sp.cargoMax)) * 100);
    ui.invCargoFill.style.width = `${pct}%`;
    ui.invCargoFill.classList.toggle('full', pct >= 100);

    const reserved = sp.reservedCargo || {};
    const entries = Object.entries(sp.inventory).filter(([, q]) => q > 0);
    if (!entries.length) {
      ui.invList.innerHTML = '<div class="inv-empty">Cargo hold is empty. Mine crystals or defeat patrolling enemies.</div>';
    } else {
      const mult = 1 + sp.sellBonusPct / 100;
      ui.invList.innerHTML = entries.map(([id, qty]) => {
        const def = CONFIG.SINGLEPLAYER.ITEMS[id];
        if (!def) return '';
        const unit = Math.round(def.value * mult);
        const needQty = reserved[id] || 0;
        const badge = needQty > 0 ? `<span class="inv-reserve-tag">MISSION ${Math.min(qty, needQty)}/${needQty}</span>` : '';
        return `<div class="inv-row">
          <div class="inv-row-left">
            <span class="inv-dot" style="background:${def.color};box-shadow:0 0 8px ${def.color};"></span>
            <div>
              <div class="inv-name">${def.name.toUpperCase()}${badge}</div>
              <div class="inv-cat">${def.category === 'mineral' ? 'ORE' : 'SALVAGE'} • ${CRED}${unit}/ea</div>
            </div>
          </div>
          <div class="inv-right">
            <div class="inv-qty">x${qty}</div>
            <div class="inv-val">${CRED}${unit * qty}</div>
          </div>
        </div>`;
      }).join('');
    }

    if (ui.invQuantumTitle && ui.invQuantumList) {
      const qUsed = sp.quantumBagUsed || 0;
      const qMax = sp.quantumBagMax || 500;
      ui.invQuantumTitle.textContent = `QUANTUM BAG (${qUsed} / ${qMax})`;
      const qEntries = Object.entries(sp.quantumBag || {}).filter(([, q]) => q > 0);
      if (!qEntries.length) {
        ui.invQuantumList.innerHTML = '<div class="inv-empty">Empty — deposit minerals &amp; scrap at any ISS Base.</div>';
      } else {
        ui.invQuantumList.innerHTML = qEntries.map(([id, qty]) => {
          const def = CONFIG.SINGLEPLAYER.ITEMS[id];
          if (!def) return '';
          return `<div class="inv-row">
            <div class="inv-row-left">
              <span class="inv-dot" style="background:${def.color};box-shadow:0 0 8px ${def.color};"></span>
              <div>
                <div class="inv-name">${def.name.toUpperCase()}</div>
                <div class="inv-cat">${def.category === 'mineral' ? 'ORE' : 'SALVAGE'} • SAFE VAULT</div>
              </div>
            </div>
            <div class="inv-right">
              <div class="inv-qty">x${qty}</div>
            </div>
          </div>`;
        }).join('');
      }
    }

    const magRad = CONFIG.TOOLS.magnet.levels[self.magnetLevel].radius;
    ui.invStats.innerHTML = `
      <div class="inv-stat-box"><span>SHIP CLASS</span><strong>${escapeHtml((sp.shipName || 'MK-I Star Scout').toUpperCase())}</strong></div>
      <div class="inv-stat-box"><span>PILOT LEVEL</span><strong>LV.${sp.level} (+${sp.dmgBonusPct}%)</strong></div>
      <div class="inv-stat-box"><span>MAX HULL</span><strong>${self.maxHp} HP</strong></div>
      <div class="inv-stat-box"><span>SHIELD</span><strong>${sp.shield} / ${sp.maxShield} (+${sp.shieldRegenPerSec}/s)</strong></div>
      <div class="inv-stat-box"><span>SPEED</span><strong>${sp.effectiveSpeedPct || 100}%</strong></div>
      <div class="inv-stat-box"><span>ORE MAGNET</span><strong>${magRad}px</strong></div>
    `;
  }

  function renderBaseModal() {
    const snap = spWorld ? spWorld.getSnapshot() : latestSnapshot;
    if (!snap || !snap.singleplayer || !snap.self) return;
    const self = snap.self;
    const sp = snap.singleplayer;
    ui.baseMoney.textContent = self.money;
    ui.baseContent.innerHTML = '';

    if (ui.missionsTabDot) {
      ui.missionsTabDot.classList.toggle('hidden', !(sp.readyMissionCount > 0));
    }

    if (baseTab === 'market') {
      if (sp.readyMissionCount > 0) {
        const alert = document.createElement('div');
        alert.className = 'market-mission-alert';
        alert.innerHTML = `
          <span>✓ MISSION #${(sp.activeMission && sp.activeMission.orderNum) || 1} READY FOR ${escapeHtml((sp.npc && sp.npc.name || 'BROKER').toUpperCase())}!</span>
          <button type="button">OPEN MISSIONS</button>
        `;
        alert.querySelector('button').addEventListener('click', () => {
          baseTab = 'missions';
          for (const b of ui.baseModal.querySelectorAll('.base-tab')) {
            b.classList.toggle('active', b.dataset.tab === 'missions');
          }
          renderBaseModal();
        });
        ui.baseContent.appendChild(alert);
      }

      const banner = document.createElement('div');
      banner.className = 'market-banner';
      const fullTag = sp.isFullHaulReady
        ? ' <span class="full-haul-badge">FULL HAUL +20%!</span>'
        : ' &bull; Fill 90%+ for +20% bonus';
      banner.innerHTML = `
        <div class="market-banner-info">
          <strong>${sp.cargoUsed} / ${sp.cargoMax} CARGO UNITS${fullTag}</strong>
          <span>Extractor bonus: +${sp.sellBonusPct}% &bull; Base payout: ${CRED}${sp.cargoValue}</span>
        </div>
        <div class="market-actions-group">
          <button class="btn-sell-surplus" type="button" ${!sp.hasSurplusCargo ? 'disabled' : ''}>SELL SURPLUS</button>
          <button class="btn-sell-all" type="button" ${sp.cargoUsed === 0 ? 'disabled' : ''}>SELL ALL (+${CRED}${sp.isFullHaulReady ? Math.round(sp.cargoValue * 1.2) : sp.cargoValue})</button>
        </div>
      `;
      banner.querySelector('.btn-sell-surplus').addEventListener('click', () => {
        storyAction('sellSurplusCargo');
      });
      banner.querySelector('.btn-sell-all').addEventListener('click', () => {
        storyAction('sellAllCargo');
      });
      ui.baseContent.appendChild(banner);

      const reserved = sp.reservedCargo || {};
      const entries = Object.entries(sp.inventory).filter(([, q]) => q > 0);
      if (!entries.length) {
        const empty = document.createElement('div');
        empty.className = 'inv-empty';
        empty.textContent = 'No cargo to sell. Explore the sector to mine ores and salvage alien drops.';
        ui.baseContent.appendChild(empty);
      } else {
        const mult = 1 + sp.sellBonusPct / 100;
        for (const [itemId, qty] of entries) {
          const def = CONFIG.SINGLEPLAYER.ITEMS[itemId];
          if (!def) continue;
          const unit = Math.round(def.value * mult);
          const needQty = reserved[itemId] || 0;
          const resTag = needQty > 0 ? `<span class="inv-reserve-tag">MISSION ${Math.min(qty, needQty)}/${needQty}</span>` : '';
          const row = document.createElement('div');
          row.className = 'sell-row';
          row.innerHTML = `
            <div class="inv-row-left">
              <span class="inv-dot" style="background:${def.color};box-shadow:0 0 8px ${def.color};"></span>
              <div>
                <div class="inv-name">${def.name.toUpperCase()} &times;${qty}${resTag}</div>
                <div class="inv-cat">${CRED}${unit} each &bull; Stack ${CRED}${unit * qty}</div>
              </div>
            </div>
            <div class="sell-row-actions">
              <button class="wc-btn buy sell-one" type="button">SELL 1</button>
              <button class="wc-btn upgrade sell-stack" type="button">ALL ${CRED}${unit * qty}</button>
            </div>
          `;
          row.querySelector('.sell-one').addEventListener('click', () => {
            storyAction('sellItem', { itemId, qty: 1 });
          });
          row.querySelector('.sell-stack').addEventListener('click', () => {
            storyAction('sellItem', { itemId, qty: null });
          });
          ui.baseContent.appendChild(row);
        }
      }
      return;
    }

    if (baseTab === 'quantum') {
      const qUsed = sp.quantumBagUsed || 0;
      const qMax = sp.quantumBagMax || 500;
      const reserved = sp.reservedCargo || {};
      const invEntries = Object.entries(sp.inventory || {}).filter(([, q]) => q > 0);
      const bagEntries = Object.entries(sp.quantumBag || {}).filter(([, q]) => q > 0);
      const hasSurplus = invEntries.some(([id, q]) => q > (reserved[id] || 0));

      const qBanner = document.createElement('div');
      qBanner.className = 'quantum-banner';
      qBanner.innerHTML = `
        <div class="quantum-banner-info">
          <strong>QUANTUM BAG: ${qUsed} / ${qMax} UNITS</strong>
          <span>Shared cross-sector vault accessible at every ISS Station. Saved items are NEVER lost on death.</span>
        </div>
        <div class="market-actions-group">
          <button class="btn-sell-surplus btn-q-surplus" type="button" ${!hasSurplus || qUsed >= qMax ? 'disabled' : ''}>STORE SURPLUS</button>
          <button class="btn-sell-all btn-q-all" type="button" ${sp.cargoUsed === 0 || qUsed >= qMax ? 'disabled' : ''}>STORE ALL</button>
        </div>
      `;
      qBanner.querySelector('.btn-q-surplus').addEventListener('click', () => {
        storyAction('depositAllToQuantumBag', { keepMissionItems: true }, (res) => {
          if (res && !res.ok) pushFeedMessage(res.reason.toUpperCase(), 'danger');
          else if (res && res.ok) pushFeedMessage(`STORED ${res.count} SURPLUS ITEMS IN QUANTUM BAG`, 'good');
        });
      });
      qBanner.querySelector('.btn-q-all').addEventListener('click', () => {
        storyAction('depositAllToQuantumBag', { keepMissionItems: false }, (res) => {
          if (res && !res.ok) pushFeedMessage(res.reason.toUpperCase(), 'danger');
          else if (res && res.ok) pushFeedMessage(`STORED ${res.count} ITEMS IN QUANTUM BAG`, 'good');
        });
      });
      ui.baseContent.appendChild(qBanner);

      const cols = document.createElement('div');
      cols.className = 'quantum-columns';

      // Left: Ship Cargo -> Quantum Bag
      const leftCol = document.createElement('div');
      leftCol.className = 'quantum-col';
      leftCol.innerHTML = `<div class="quantum-col-head"><span>SHIP CARGO → BAG</span><span>${sp.cargoUsed}/${sp.cargoMax}</span></div>`;
      if (!invEntries.length) {
        const empty = document.createElement('div');
        empty.className = 'inv-empty';
        empty.textContent = 'Ship cargo hold is empty.';
        leftCol.appendChild(empty);
      } else {
        for (const [itemId, qty] of invEntries) {
          const def = CONFIG.SINGLEPLAYER.ITEMS[itemId];
          if (!def) continue;
          const needQty = reserved[itemId] || 0;
          const resTag = needQty > 0 ? `<span class="inv-reserve-tag">MISSION ${Math.min(qty, needQty)}/${needQty}</span>` : '';
          const row = document.createElement('div');
          row.className = 'sell-row';
          row.innerHTML = `
            <div class="inv-row-left">
              <span class="inv-dot" style="background:${def.color};box-shadow:0 0 8px ${def.color};"></span>
              <div>
                <div class="inv-name">${def.name.toUpperCase()} &times;${qty}${resTag}</div>
                <div class="inv-cat">${def.category === 'mineral' ? 'ORE' : 'SALVAGE'}</div>
              </div>
            </div>
            <div class="sell-row-actions">
              <button class="wc-btn buy q-dep-1" type="button" ${qUsed >= qMax ? 'disabled' : ''}>+1</button>
              ${qty >= 5 ? `<button class="wc-btn buy q-dep-5" type="button" ${qUsed >= qMax ? 'disabled' : ''}>+5</button>` : ''}
              <button class="wc-btn upgrade q-dep-all" type="button" ${qUsed >= qMax ? 'disabled' : ''}>ALL</button>
            </div>
          `;
          const doDep = (n) => {
            storyAction('depositToQuantumBag', { itemId, qty: n }, (res) => {
              if (res && !res.ok) pushFeedMessage(res.reason.toUpperCase(), 'danger');
            });
          };
          row.querySelector('.q-dep-1').addEventListener('click', () => doDep(1));
          const b5 = row.querySelector('.q-dep-5');
          if (b5) b5.addEventListener('click', () => doDep(5));
          row.querySelector('.q-dep-all').addEventListener('click', () => doDep(null));
          leftCol.appendChild(row);
        }
      }

      // Right: Quantum Bag -> Ship Cargo
      const rightCol = document.createElement('div');
      rightCol.className = 'quantum-col vault';
      rightCol.innerHTML = `<div class="quantum-col-head"><span>QUANTUM BAG → SHIP</span><span>${qUsed}/${qMax}</span></div>`;
      if (!bagEntries.length) {
        const empty = document.createElement('div');
        empty.className = 'inv-empty';
        empty.textContent = 'Quantum Bag is empty. Store ores or scrap here to share across every sector.';
        rightCol.appendChild(empty);
      } else {
        for (const [itemId, qty] of bagEntries) {
          const def = CONFIG.SINGLEPLAYER.ITEMS[itemId];
          if (!def) continue;
          const needQty = reserved[itemId] || 0;
          const mTag = needQty > 0 ? `<span class="quantum-tag">MISSION</span>` : '';
          const row = document.createElement('div');
          row.className = 'sell-row';
          row.innerHTML = `
            <div class="inv-row-left">
              <span class="inv-dot" style="background:${def.color};box-shadow:0 0 8px ${def.color};"></span>
              <div>
                <div class="inv-name">${def.name.toUpperCase()} &times;${qty}${mTag}</div>
                <div class="inv-cat">${def.category === 'mineral' ? 'ORE' : 'SALVAGE'} • SAFE</div>
              </div>
            </div>
            <div class="sell-row-actions">
              <button class="wc-btn buy q-take-1" type="button" ${sp.cargoUsed >= sp.cargoMax ? 'disabled' : ''}>-1</button>
              ${qty >= 5 ? `<button class="wc-btn buy q-take-5" type="button" ${sp.cargoUsed >= sp.cargoMax ? 'disabled' : ''}>-5</button>` : ''}
              <button class="wc-btn upgrade q-take-all" type="button" ${sp.cargoUsed >= sp.cargoMax ? 'disabled' : ''}>TAKE</button>
            </div>
          `;
          const doTake = (n) => {
            storyAction('withdrawFromQuantumBag', { itemId, qty: n }, (res) => {
              if (res && !res.ok) pushFeedMessage(res.reason.toUpperCase(), 'danger');
            });
          };
          row.querySelector('.q-take-1').addEventListener('click', () => doTake(1));
          const t5 = row.querySelector('.q-take-5');
          if (t5) t5.addEventListener('click', () => doTake(5));
          row.querySelector('.q-take-all').addEventListener('click', () => doTake(null));
          rightCol.appendChild(row);
        }
      }

      cols.appendChild(leftCol);
      cols.appendChild(rightCol);
      ui.baseContent.appendChild(cols);
      return;
    }

    if (baseTab === 'hangar') {
      const grid = document.createElement('div');
      grid.className = 'base-grid';
      const ships = Object.values(CONFIG.SINGLEPLAYER.SHIPS);
      const previews = (renderer.atlas && renderer.atlas.shipPreviewUrls) || {};
      for (const s of ships) {
        const owned = (self.ownedShips || ['scout']).includes(s.id);
        const equipped = self.shipId === s.id;
        const previewUrl = (previews[s.id] && previews[s.id][self.colorId]) || '';
        const card = document.createElement('div');
        card.className = `hangar-card${equipped ? ' equipped' : ''}`;
        card.innerHTML = `
          <div class="hangar-top">
            <div class="hangar-preview">${previewUrl ? `<img src="${previewUrl}" alt="${escapeHtml(s.name)}" />` : ''}</div>
            <div class="hangar-meta">
              <div class="wc-top">
                <span class="wc-name">${escapeHtml(s.name.toUpperCase())}</span>
                <span class="wc-price">${owned ? (equipped ? 'ACTIVE' : 'OWNED') : CRED + s.price}</span>
              </div>
              <div class="wc-desc">${escapeHtml(s.desc)}</div>
            </div>
          </div>
          <div class="hangar-stats">
            <div class="hangar-stat"><span>BASE HP</span><strong>${s.baseHp}</strong></div>
            <div class="hangar-stat"><span>SPEED</span><strong>${Math.round(s.speedMult * 100)}%</strong></div>
            <div class="hangar-stat"><span>SHIELD</span><strong>${s.baseShield}</strong></div>
            <div class="hangar-stat"><span>REGEN</span><strong>+${s.baseShieldRegen}/s</strong></div>
          </div>
          <div class="wc-footer">
            <span class="wc-stats">${equipped ? 'CURRENTLY PILOTING' : (owned ? 'READY TO LAUNCH' : `COST: ${CRED}${s.price}`)}</span>
            <button class="wc-btn ${equipped ? 'equipped' : owned ? '' : 'buy'}" type="button" ${(!owned && self.money < s.price) || equipped ? 'disabled' : ''}>${equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY ${CRED}${s.price}`}</button>
          </div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          storyAction('buyShip', { shipId: s.id });
        });
        grid.appendChild(card);
      }
      ui.baseContent.appendChild(grid);
      return;
    }

    if (baseTab === 'ship') {
      const grid = document.createElement('div');
      grid.className = 'base-grid';

      const repairCard = document.createElement('div');
      repairCard.className = 'sp-upgrade-card';
      const missing = self.maxHp - self.hp;
      repairCard.innerHTML = `
        <div class="wc-top"><span class="wc-name">STATION REPAIR</span><span class="tool-badge">FREE</span></div>
        <div class="wc-desc">Instant full hull restoration inside the ISS safe docking bay.</div>
        <div class="wc-footer">
          <span class="wc-stats">HULL ${self.hp} / ${self.maxHp}</span>
          <button class="wc-btn buy" type="button" ${missing <= 0 ? 'disabled' : ''}>${missing <= 0 ? 'FULL' : 'REPAIR NOW'}</button>
        </div>
      `;
      repairCard.querySelector('button').addEventListener('click', () => {
        storyAction('stationRepair');
      });
      grid.appendChild(repairCard);

      const addCard = ({ title, desc, lv, maxLv, statText, price, onBuy }) => {
        const card = document.createElement('div');
        card.className = 'sp-upgrade-card';
        const pips = Array.from({ length: maxLv }, (_, i) => `<span class="tool-pip${i + 1 <= lv ? ' filled' : ''}"></span>`).join('');
        card.innerHTML = `
          <div class="wc-top"><span class="wc-name">${title}</span><span class="tool-badge">LV.${lv}/${maxLv}</span></div>
          <div class="wc-desc">${desc}</div>
          <div class="tool-pips">${pips}</div>
          <div class="wc-footer">
            <span class="wc-stats">${statText}</span>
            <button class="wc-btn ${price === null ? 'equipped' : 'buy'}" type="button" ${(price === null || self.money < price) ? 'disabled' : ''}>${price === null ? 'MAXED' : `BUY ${CRED}${price}`}</button>
          </div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          onBuy();
        });
        grid.appendChild(card);
      };

      const maxHull = CONFIG.SHIP.HP_UPGRADE_MAX_LEVEL;
      const hullPrice = self.hullLevel < maxHull ? CONFIG.getHullUpgradeCost(self.hullLevel) : null;
      addCard({
        title: 'REINFORCE HULL',
        desc: 'Permanently increases maximum ship hull integrity (+30 HP/lv).',
        lv: self.hullLevel,
        maxLv: maxHull,
        statText: `MAX HP: ${self.maxHp}`,
        price: hullPrice,
        onBuy: () => storyAction('buyHullUpgrade')
      });

      const spdLvs = CONFIG.SINGLEPLAYER.UPGRADES.speed.levels;
      const nextSpd = spdLvs[self.speedLevel + 1];
      addCard({
        title: 'THRUSTER DRIVE',
        desc: 'Increases ship acceleration and top cruising speed across sectors.',
        lv: self.speedLevel,
        maxLv: spdLvs.length - 1,
        statText: nextSpd ? `${Math.round(spdLvs[self.speedLevel].mult * 100)}% → ${Math.round(nextSpd.mult * 100)}%` : `${Math.round(spdLvs[self.speedLevel].mult * 100)}% MAX`,
        price: nextSpd ? nextSpd.price : null,
        onBuy: () => storyAction('buySpeedUpgrade')
      });

      const cgLvs = CONFIG.SINGLEPLAYER.UPGRADES.cargo.levels;
      const nextCg = cgLvs[self.cargoLevel + 1];
      addCard({
        title: 'CARGO HOLD',
        desc: 'Expands total ores and alien salvage you can haul before returning.',
        lv: self.cargoLevel,
        maxLv: cgLvs.length - 1,
        statText: nextCg ? `${cgLvs[self.cargoLevel].capacity} → ${nextCg.capacity} UNITS` : `${cgLvs[self.cargoLevel].capacity} MAX`,
        price: nextCg ? nextCg.price : null,
        onBuy: () => storyAction('buyCargoUpgrade')
      });

      const magLvs = CONFIG.TOOLS.magnet.levels;
      const nextMag = magLvs[self.magnetLevel + 1];
      addCard({
        title: 'ORE MAGNET',
        desc: 'Pulls nearby crystals and alien salvage drops directly into cargo.',
        lv: self.magnetLevel,
        maxLv: magLvs.length - 1,
        statText: nextMag ? `${magLvs[self.magnetLevel].radius}px → ${nextMag.radius}px` : `${magLvs[self.magnetLevel].radius}px MAX`,
        price: nextMag ? nextMag.price : null,
        onBuy: () => storyAction('buyMagnetUpgrade')
      });

      const exLvs = CONFIG.SINGLEPLAYER.UPGRADES.extractor.levels;
      const nextEx = exLvs[self.extractorLevel + 1];
      addCard({
        title: 'MINING EXTRACTOR',
        desc: 'Boosts market sell payout % and damage dealt to asteroids.',
        lv: self.extractorLevel,
        maxLv: exLvs.length - 1,
        statText: nextEx ? `+${Math.round(exLvs[self.extractorLevel].sellBonusPct * 100)}% → +${Math.round(nextEx.sellBonusPct * 100)}% ${CRED}` : `+${Math.round(exLvs[self.extractorLevel].sellBonusPct * 100)}% MAX`,
        price: nextEx ? nextEx.price : null,
        onBuy: () => storyAction('buyExtractorUpgrade')
      });

      const srLvs = CONFIG.SINGLEPLAYER.UPGRADES.shieldRegen.levels;
      const curSr = sp.shieldRegenPerSec || 3;
      const nextSr = srLvs[self.shieldRegenLevel + 1];
      const shipDef = CONFIG.SINGLEPLAYER.SHIPS[self.shipId] || CONFIG.SINGLEPLAYER.SHIPS.scout;
      const nextSrVal = nextSr ? Math.round((shipDef.baseShieldRegen || 3) * nextSr.mult + nextSr.flatBonus) : curSr;
      addCard({
        title: 'SHIELD REGENERATOR',
        desc: 'Boosts automatic shield energy regeneration per second.',
        lv: self.shieldRegenLevel || 0,
        maxLv: srLvs.length - 1,
        statText: nextSr ? `+${curSr}/s → +${nextSrVal}/s` : `+${curSr}/s MAX`,
        price: nextSr ? nextSr.price : null,
        onBuy: () => storyAction('buyShieldRegenUpgrade')
      });

      ui.baseContent.appendChild(grid);
      return;
    }

    if (baseTab === 'missions') {
      const npc = sp.npc || CONFIG.SINGLEPLAYER.STATION_NPCS[sp.map.id];
      const portraitUrl = window.KosmoNpcs && npc ? window.KosmoNpcs.getPortraitUrl(npc.id) : '';
      const showingThanks = lastNpcFeedback.mapId === sp.map.id && lastNpcFeedback.text;
      const quoteText = showingThanks ? lastNpcFeedback.text : (npc ? npc.greeting : '');

      const npcBanner = document.createElement('div');
      npcBanner.className = 'npc-banner';
      npcBanner.style.borderLeftColor = npc ? npc.accent : '#e07a3d';
      const streak = sp.contractStreak || 0;
      const streakPct = Math.min(50, Math.max(0, (streak - 1) * 10));
      npcBanner.innerHTML = `
        <div class="npc-portrait-frame" style="border-color:${npc ? npc.accent : '#415987'}">
          ${portraitUrl ? `<img class="npc-portrait" src="${portraitUrl}" alt="${escapeHtml(npc.name)}" />` : ''}
        </div>
        <div class="npc-meta">
          <div class="npc-top-row">
            <div>
              <div class="npc-name">${escapeHtml(npc ? npc.name : 'STATION BROKER')}</div>
              <div class="npc-role" style="color:${npc ? npc.accent : '#5ef2ff'}">${escapeHtml(npc ? npc.role : 'MISSION CONTACT')} &bull; SECTOR ${sp.map.index}</div>
            </div>
            ${streak > 0 ? `<span class="npc-streak-badge">STREAK ${streak}${streakPct > 0 ? ` (+${streakPct}%)` : ''}</span>` : ''}
          </div>
          <div class="npc-quote${showingThanks ? ' thanks' : ''}">“${escapeHtml(quoteText)}”</div>
        </div>
      `;
      ui.baseContent.appendChild(npcBanner);

      const activeMission = sp.activeMission || (sp.missions && sp.missions[0]) || null;
      const missionNum = (activeMission && activeMission.orderNum) || sp.missionNumber || 1;

      const cHeader = document.createElement('div');
      cHeader.className = 'shop-section-title';
      cHeader.textContent = `${(npc ? npc.name : 'BROKER').toUpperCase()} — CURRENT MISSION (#${missionNum})`;
      ui.baseContent.appendChild(cHeader);

      const cargoStrip = document.createElement('div');
      cargoStrip.className = 'mission-cargo-strip';
      cargoStrip.innerHTML = `
        <span>SHIP INVENTORY: ${sp.cargoUsed} / ${sp.cargoMax} UNITS</span>
        <span>QUANTUM BAG: ${sp.quantumBagUsed || 0} / ${sp.quantumBagMax || 500} UNITS</span>
      `;
      ui.baseContent.appendChild(cargoStrip);

      const cWrap = document.createElement('div');
      cWrap.className = 'npc-mission-single';
      if (activeMission) {
        const m = activeMission;
        const card = document.createElement('div');
        card.className = `sp-upgrade-card mission-card${m.canDeliver ? ' ready' : ''}`;

        let checklistHtml = '';
        if (m.killsReq) {
          const kr = m.killsReq;
          checklistHtml += `
            <div class="mission-req-row${kr.done ? ' done' : ''}">
              <span class="mission-req-left">
                <span class="mission-check">${kr.done ? '[✓]' : '[ ]'}</span>
                <span class="mission-swatch" style="background:${kr.isWarden ? '#ffd23f' : '#ff5268'}"></span>
                <span>Eliminate ${escapeHtml(kr.enemyName)}</span>
              </span>
              <span class="mission-req-qty">${kr.progress}/${kr.goal}</span>
            </div>
          `;
        }
        for (const req of (m.itemsReq || [])) {
          const itemDef = CONFIG.SINGLEPLAYER.ITEMS[req.itemId];
          const swatch = itemDef ? itemDef.color : '#ffd23f';
          const needMore = Math.max(0, req.qty - req.haveQty);
          const pullAmt = Math.min(needMore, req.inBagQty || 0);
          checklistHtml += `
            <div class="mission-req-row${req.done ? ' done' : ''}">
              <span class="mission-req-left">
                <span class="mission-check">${req.done ? '[✓]' : '[ ]'}</span>
                <span class="mission-swatch" style="background:${swatch};box-shadow:0 0 5px ${swatch};"></span>
                <span>Deliver ${escapeHtml(req.name)} <small style="color:#8da4c8;">(from cargo)</small></span>
              </span>
              <span class="mission-req-right">
                ${pullAmt > 0 ? `<button class="btn-pull-bag" data-pull-item="${escapeHtml(req.itemId)}" data-pull-qty="${pullAmt}" type="button">PULL ${pullAmt} FROM BAG</button>` : ''}
                <span class="mission-req-qty">${Math.min(req.haveQty, req.qty)}/${req.qty}</span>
              </span>
            </div>
          `;
        }

        card.innerHTML = `
          <div class="wc-top">
            <span class="wc-name">#${m.orderNum || missionNum} &bull; ${escapeHtml(m.title)}</span>
            <span class="tool-badge">${m.canDeliver ? 'READY!' : 'ACTIVE'}</span>
          </div>
          <div class="wc-desc">${escapeHtml(m.desc)}</div>
          <div class="mission-checklist">${checklistHtml}</div>
          <div class="wc-footer">
            <span class="wc-stats">+${CRED}${m.rewardMoney} &bull; +${m.rewardXp} XP</span>
            <div class="mission-actions">
              <button class="wc-btn reroll" type="button" title="Swap for a new mission (resets streak)">↻</button>
              <button class="wc-btn ${m.canDeliver ? 'buy' : ''} deliver-btn" type="button" ${!m.canDeliver ? 'disabled' : ''}>${m.canDeliver ? 'DELIVER & CLAIM' : 'IN PROGRESS'}</button>
            </div>
          </div>
          <div class="mission-next-hint">Required minerals/scrap are taken from Ship Inventory on turn-in. Next mission starts after claiming reward.</div>
        `;
        for (const pullBtn of card.querySelectorAll('.btn-pull-bag')) {
          pullBtn.addEventListener('click', () => {
            storyAction('withdrawFromQuantumBag', { itemId: pullBtn.dataset.pullItem, qty: Number(pullBtn.dataset.pullQty) }, (res) => {
              if (res && !res.ok) pushFeedMessage(res.reason.toUpperCase(), 'danger');
            });
          });
        }
        card.querySelector('.deliver-btn').addEventListener('click', () => {
          storyAction('deliverMission', { missionId: m.id }, (res) => {
            if (res && res.ok) {
              const takenStr = Array.isArray(res.deliveredItems) && res.deliveredItems.length
                ? ` (Took ${res.deliveredItems.map((d) => `${d.qty} ${d.name}`).join(', ')} from cargo.)`
                : '';
              lastNpcFeedback = {
                mapId: sp.map.id,
                text: `${res.thanksQuote || 'Pleasure doing business with you.'}${takenStr} Next up: ${res.nextMission ? res.nextMission.title : 'new order ready'}.`
              };
              if (sfx) sfx.playBuy && sfx.playBuy();
            }
          });
        });
        card.querySelector('.reroll').addEventListener('click', () => {
          storyAction('rerollMission', { missionId: m.id }, () => {
            lastNpcFeedback = { mapId: sp.map.id, text: 'Alright, I’ve got another job on the board. Streak reset.' };
          });
        });
        cWrap.appendChild(card);
      }
      ui.baseContent.appendChild(cWrap);

      const mHeader = document.createElement('div');
      mHeader.className = 'shop-section-title';
      mHeader.textContent = 'PERMANENT PILOT MILESTONES & PERKS';
      ui.baseContent.appendChild(mHeader);

      const mGrid = document.createElement('div');
      mGrid.className = 'base-grid';
      for (const m of (sp.milestones || [])) {
        const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
        const card = document.createElement('div');
        card.className = `sp-upgrade-card milestone-card${m.unlocked ? ' unlocked' : ''}`;
        card.innerHTML = `
          <div class="wc-top"><span class="wc-name">${m.unlocked ? '★ ' : ''}${escapeHtml(m.name.toUpperCase())}</span><span class="tool-badge">${m.unlocked ? 'UNLOCKED' : `${Math.min(m.current, m.target)}/${m.target}`}</span></div>
          <div class="wc-desc">${escapeHtml(m.desc)}</div>
          <div class="sp-bar-track"><div class="sp-bar-fill xp" style="width:${pct}%"></div></div>
          <div class="wc-footer"><span class="wc-stats">PERK: ${escapeHtml(m.perkText)}</span></div>
        `;
        mGrid.appendChild(card);
      }
      ui.baseContent.appendChild(mGrid);

      const lHeader = document.createElement('div');
      lHeader.className = 'shop-section-title';
      lHeader.textContent = 'CLOUD PILOT HALL OF FAME';
      ui.baseContent.appendChild(lHeader);

      const lbWrap = document.createElement('div');
      lbWrap.className = 'cloud-lb';
      const renderRows = (rows) => {
        if (!rows || !rows.length) {
          lbWrap.innerHTML = '<div class="inv-empty">Sign up and sync a run to appear on the Hall of Fame!</div>';
          return;
        }
        lbWrap.innerHTML = rows.map((r, i) => `
          <div class="cloud-lb-row${auth && auth.user && auth.user.username === r.username ? ' me' : ''}">
            <span>#${i + 1} ${escapeHtml(r.username)}</span>
            <span>LV.${r.level} &bull; ${CRED}${r.money} &bull; ${r.kills} KILLS</span>
          </div>
        `).join('');
      };
      renderRows(cachedLeaderboard);
      ui.baseContent.appendChild(lbWrap);

      if (auth) {
        auth.fetchLeaderboard().then((res) => {
          if (res && res.ok && Array.isArray(res.leaders)) {
            cachedLeaderboard = res.leaders;
            if (baseModalOpen && baseTab === 'missions') renderRows(cachedLeaderboard);
          }
        });
      }
      return;
    }

    // Weapons tab (includes Antimatter Cannon!)
    const grid = document.createElement('div');
    grid.className = 'base-grid';
    SP_WEAPON_ORDER.forEach((w, idx) => {
      const owned = self.ownedWeapons.includes(w.id);
      const equipped = self.weapon === w.id;
      const lv = (self.weaponLevels && self.weaponLevels[w.id]) || 1;
      const stats = CONFIG.getWeaponStats(w.id, lv);
      const nextStats = stats.nextUpgradeCost ? CONFIG.getWeaponStats(w.id, lv + 1) : null;

      const card = document.createElement('div');
      card.className = `weapon-card${equipped ? ' equipped' : ''}`;
      card.style.borderLeftColor = w.color;
      card.innerHTML = `
        <div class="wc-top">
          <span class="wc-name">[${idx + 1}] ${w.name.toUpperCase()}</span>
          <span class="wc-price">${owned ? `LV.${lv}/${stats.maxLevel}` : CRED + w.price}</span>
        </div>
        <div class="wc-desc">${w.desc}</div>
        <div class="wc-footer">
          <span class="wc-stats">${nextStats ? `${stats.dps} → ${nextStats.dps} DPS` : `${stats.dps} DPS (MAX)`}</span>
          <div class="wc-actions">
            ${owned && stats.nextUpgradeCost ? `<button class="wc-btn upgrade" type="button" ${self.money < stats.nextUpgradeCost ? 'disabled' : ''}>UP ${CRED}${stats.nextUpgradeCost}</button>` : ''}
            <button class="wc-btn ${equipped ? 'equipped' : owned ? '' : 'buy'} main-btn" type="button" ${(!owned && self.money < w.price) || equipped ? 'disabled' : ''}>${equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY ${CRED}${w.price}`}</button>
          </div>
        </div>
      `;
      card.querySelector('.main-btn').addEventListener('click', () => {
        storyAction('buyWeapon', { weaponId: w.id });
      });
      const upBtn = card.querySelector('.wc-btn.upgrade');
      if (upBtn) {
        upBtn.addEventListener('click', () => {
          storyAction('upgradeWeapon', { weaponId: w.id });
        });
      }
      grid.appendChild(card);
    });
    ui.baseContent.appendChild(grid);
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

    const worldW = snapshot.worldWidth || CONFIG.WORLD.WIDTH;
    const worldH = snapshot.worldHeight || CONFIG.WORLD.HEIGHT;
    const scaleX = W / worldW;
    const scaleY = H / worldH;

    if (snapshot.singleplayer) {
      if (snapshot.station) {
        const sx = snapshot.station.x * scaleX;
        const sy = snapshot.station.y * scaleY;
        minimapCtx.fillStyle = '#5ef2ff';
        minimapCtx.fillRect(sx - 4, sy - 1.5, 8, 3);
        minimapCtx.fillRect(sx - 1.5, sy - 4, 3, 8);
      }
      if (snapshot.portals) {
        for (const pt of snapshot.portals) {
          const px = pt.x * scaleX;
          const py = pt.y * scaleY;
          minimapCtx.fillStyle = pt.color;
          minimapCtx.beginPath();
          minimapCtx.moveTo(px, py - 4);
          minimapCtx.lineTo(px + 4, py);
          minimapCtx.lineTo(px, py + 4);
          minimapCtx.lineTo(px - 4, py);
          minimapCtx.closePath();
          minimapCtx.fill();
        }
      }
      if (snapshot.enemies) {
        for (const e of snapshot.enemies) {
          const ex = e.x * scaleX;
          const ey = e.y * scaleY;
          minimapCtx.fillStyle = e.isWarden ? '#ffd23f' : (e.behavior === 'passive' && !e.provoked ? '#5ef2ff' : '#ff5268');
          const s = e.isWarden ? 4 : 2.5;
          minimapCtx.fillRect(ex - s / 2, ey - s / 2, s, s);
        }
      }
      if (snapshot.anomalies) {
        for (const an of snapshot.anomalies) {
          const ax = an.x * scaleX;
          const ay = an.y * scaleY;
          minimapCtx.fillStyle = an.color;
          minimapCtx.beginPath();
          minimapCtx.arc(ax, ay, 4, 0, Math.PI * 2);
          minimapCtx.fill();
        }
      }
      if (snapshot.boss && snapshot.boss.alive) {
        const bx = snapshot.boss.x * scaleX;
        const by = snapshot.boss.y * scaleY;
        minimapCtx.fillStyle = snapshot.boss.color || '#ff4757';
        minimapCtx.beginPath();
        minimapCtx.arc(bx, by, 5.5, 0, Math.PI * 2);
        minimapCtx.fill();
      }
      if (snapshot.players) {
        for (const pl of snapshot.players) {
          if (pl.id === selfId || !pl.alive) continue;
          minimapCtx.fillStyle = '#5ef2ff';
          minimapCtx.fillRect(pl.x * scaleX - 2, pl.y * scaleY - 2, 4, 4);
        }
      }
      if (snapshot.self && snapshot.self.alive) {
        const mx = snapshot.self.x * scaleX;
        const my = snapshot.self.y * scaleY;
        minimapCtx.fillStyle = '#7dff3a';
        minimapCtx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      }
      return;
    }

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
    if (!latestSnapshot || !inGame || shopOpen || baseModalOpen || invOpen) {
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
        const qtyLabel = latestSnapshot.singleplayer ? ` (+${m.qty || 1} ORE)` : '';
        found = {
          kind: 'mineral',
          x: mx,
          y: my,
          radius: m.radius,
          color: def.color,
          colorInt: def.colorInt,
          title: def.name.toUpperCase(),
          badge: def.rarity.toUpperCase(),
          sizeText: `${(sizeDef ? sizeDef.label : m.size).toUpperCase()}${qtyLabel}`,
          metricLabel: 'VALUE',
          metricValue: `${CRED}${m.value}`,
          metricColor: '#ffd23f'
        };
      }
    }

    // Hover scrap/material drops (Solo)
    if (!found && latestSnapshot.drops) {
      for (const dr of latestSnapshot.drops) {
        const d = Math.hypot(worldPos.x - dr.x, worldPos.y - dr.y);
        if (d <= dr.radius + 14) {
          const itemDef = CONFIG.SINGLEPLAYER.ITEMS[dr.itemId];
          found = {
            kind: 'drop',
            x: dr.x,
            y: dr.y,
            radius: dr.radius,
            color: dr.color,
            colorInt: dr.colorInt,
            title: dr.name.toUpperCase(),
            badge: 'SALVAGE',
            sizeText: `STACK x${dr.qty}`,
            metricLabel: 'SELL VALUE',
            metricValue: `${CRED}${(itemDef ? itemDef.value : 0) * dr.qty}`,
            metricColor: '#ffd23f'
          };
          break;
        }
      }
    }

    // Hover Cosmic Anomalies (Solo)
    if (!found && latestSnapshot.anomalies) {
      for (const an of latestSnapshot.anomalies) {
        const node = renderer.anomalyNodes.get(an.id);
        const ax = node ? node.container.x : an.x;
        const ay = node ? node.container.y : an.y;
        if (Math.hypot(worldPos.x - ax, worldPos.y - ay) <= an.radius + 14) {
          found = {
            kind: 'anomaly',
            x: ax,
            y: ay,
            radius: an.radius,
            color: an.color,
            colorInt: an.colorInt,
            title: an.name.toUpperCase(),
            badge: an.badge || 'ANOMALY',
            sizeText: 'LIMITED EVENT LOOT',
            metricLabel: 'INTEGRITY',
            metricValue: `${an.hp} / ${an.maxHp}`,
            metricColor: '#ffd23f'
          };
          break;
        }
      }
    }

    // Hover patrolling enemies (Solo)
    if (!found && latestSnapshot.enemies) {
      for (const e of latestSnapshot.enemies) {
        const node = renderer.enemyNodes.get(e.id);
        const ex = node ? node.container.x : e.x;
        const ey = node ? node.container.y : e.y;
        const d = Math.hypot(worldPos.x - ex, worldPos.y - ey);
        if (d <= e.radius + 12) {
          const hostile = e.behavior === 'hostile' || e.provoked;
          found = {
            kind: 'enemy',
            x: ex,
            y: ey,
            radius: e.radius,
            color: e.isWarden ? '#ffd23f' : (hostile ? '#ff5268' : '#5ef2ff'),
            colorInt: e.isWarden ? 0xffd23f : (hostile ? 0xff5268 : 0x5ef2ff),
            title: e.name,
            badge: e.isWarden ? 'WARDEN' : (hostile ? 'HOSTILE' : 'PASSIVE'),
            sizeText: `LEVEL ${e.level}`,
            metricLabel: 'HULL HP',
            metricValue: `${e.hp} / ${e.maxHp}`,
            metricColor: hostile ? '#ff8e98' : '#7defff'
          };
          break;
        }
      }
    }

    // Hover ISS Base or Warp Portals (Solo)
    if (!found && latestSnapshot.station) {
      const st = latestSnapshot.station;
      if (Math.hypot(worldPos.x - st.x, worldPos.y - st.y) <= st.radius) {
        found = {
          kind: 'station',
          x: st.x,
          y: st.y,
          radius: st.radius,
          color: '#5ef2ff',
          colorInt: 0x5ef2ff,
          title: 'ISS ORBITAL BASE',
          badge: 'SAFE ZONE',
          sizeText: 'SELL / UPGRADE / REPAIR',
          metricLabel: 'ACTION',
          metricValue: 'PRESS [F] WHEN DOCKED',
          metricColor: '#3de68c'
        };
      }
    }
    if (!found && latestSnapshot.portals) {
      for (const pt of latestSnapshot.portals) {
        if (Math.hypot(worldPos.x - pt.x, worldPos.y - pt.y) <= 72) {
          found = {
            kind: 'portal',
            x: pt.x,
            y: pt.y,
            radius: 68,
            color: pt.color,
            colorInt: pt.colorInt,
            title: `PORTAL → ${pt.label}`,
            badge: `REC. LV.${pt.recommendedLevel}`,
            sizeText: pt.targetName.toUpperCase(),
            metricLabel: 'ACTION',
            metricValue: 'PRESS [F] TO WARP',
            metricColor: '#ffd23f'
          };
          break;
        }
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
              : `-${sizeDef.impactDamage} HP / -${Math.round(sizeDef.moneyDrainPct * 100)}% ${CRED}`,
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

  // Send player inputs to server at 30Hz (Online MP & Online Co-op Story)
  setInterval(() => {
    if (!socket || !socket.connected || !inGame || !latestSnapshot || !latestSnapshot.self || !latestSnapshot.self.alive) return;
    if (gameMode !== 'mp' && gameMode !== 'coop') return;
    const selfNode = renderer.shipNodes.get(selfId);
    const selfPos = selfNode
      ? { x: selfNode.container.x, y: selfNode.container.y }
      : { x: latestSnapshot.self.x, y: latestSnapshot.self.y };
    const blocked = baseModalOpen || invOpen || shopOpen;
    const input = blocked
      ? { ax: 0, ay: 0, angle: latestSnapshot.self.angle || 0, firing: false, sprinting: false }
      : controls.getInput(selfPos, renderer);
    socket.emit(gameMode === 'coop' ? 'coopInput' : 'input', input);
  }, 1000 / 30);

  // On native Android app, default to offline-ready Solo Expedition & enable touch UI immediately
  if (isNativeMobile) {
    document.body.classList.add('touch-device');
    controls.touch.active = true;
    setTitleMode('sp');
    syncTouchControlsVisibility();
  }

  // Main 60+ FPS PixiJS render loop
  renderer.app.ticker.add((ticker) => {
    const dt = Math.min(0.05, ticker.deltaMS / 1000);
    if (gameMode === 'sp' && inGame && spWorld) {
      const selfNode = renderer.shipNodes.get(selfId);
      const selfPos = selfNode
        ? { x: selfNode.container.x, y: selfNode.container.y }
        : { x: spWorld.player.x, y: spWorld.player.y };
      const blocked = baseModalOpen || invOpen;
      const input = blocked
        ? { ax: 0, ay: 0, angle: spWorld.player.angle, firing: false }
        : controls.getInput(selfPos, renderer);
      spWorld.setInput(input);
      spWorld.update(dt);
      const snap = spWorld.getSnapshot();
      latestSnapshot = snap;
      renderer.handleServerEvents(snap.events, selfId);
      if (sfx) sfx.handleEvents(snap.events, selfId, renderer.camera);
      processFeedEvents(snap.events);
      updateHud(snap);
    }
    renderer.syncState(latestSnapshot, selfId, dt);
    updateHoverScanner();
  });
})();
