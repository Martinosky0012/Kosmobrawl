(function () {
  const SFX_MUTE_KEY = 'kosmobrawl_sfx_muted';
  const SFX_VOL_KEY = 'kosmobrawl_sfx_vol';

  class KosmoSfx {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;

      this.lastHitAt = 0;
      this.lastExplosionAt = 0;
      this.lastShootAt = 0;
      this.lastEnemyShootAt = 0;

      let savedMuted = false;
      let savedVol = 0.55;
      try {
        savedMuted = localStorage.getItem(SFX_MUTE_KEY) === '1';
        const raw = parseFloat(localStorage.getItem(SFX_VOL_KEY));
        if (Number.isFinite(raw) && raw >= 0 && raw <= 1) savedVol = raw;
      } catch (_) {}

      this.muted = savedMuted;
      this.volume = savedVol;
    }

    init() {
      if (this.ctx) return true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 5;
      comp.attack.value = 0.003;
      comp.release.value = 0.08;

      master.connect(comp);
      comp.connect(ctx.destination);

      // Shared white-noise buffer for explosions, scatter cannon, and impacts
      const len = Math.floor(ctx.sampleRate * 0.6);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.noiseBuffer = buf;
      return true;
    }

    unlock() {
      if (!this.init()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.masterGain) {
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem(SFX_MUTE_KEY, this.muted ? '1' : '0'); } catch (_) {}
      if (!this.muted) this.unlock();
      else if (this.masterGain) this.masterGain.gain.value = 0;
      return this.getState();
    }

    setVolume(val) {
      const v = Math.max(0, Math.min(1, Number(val)));
      if (!Number.isFinite(v)) return this.getState();
      this.volume = v;
      try { localStorage.setItem(SFX_VOL_KEY, String(v)); } catch (_) {}
      if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : v;
      return this.getState();
    }

    getState() {
      return { muted: this.muted, volume: this.volume };
    }

    ready() {
      if (this.muted) return false;
      if (!this.ctx) return false;
      return this.ctx.state === 'running';
    }

    tone(freqStart, freqEnd, dur, type = 'triangle', gainPeak = 0.16, delay = 0) {
      if (!this.ready()) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freqStart), t);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    noise(filterFreq, filterType, dur, gainPeak = 0.16, endFreq = null) {
      if (!this.ready() || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filt = ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(filterFreq, t);
      if (endFreq) filt.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainPeak, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.masterGain);
      src.start(t, Math.random() * 0.25, dur + 0.02);
    }

    playClick() {
      this.unlock();
      this.tone(980, 540, 0.04, 'triangle', 0.11);
    }

    playTab() {
      this.unlock();
      this.tone(720, 960, 0.045, 'sine', 0.09);
    }

    playCash() {
      this.tone(660, 660, 0.07, 'triangle', 0.12, 0);
      this.tone(990, 1180, 0.11, 'triangle', 0.12, 0.055);
    }

    playError() {
      this.tone(180, 130, 0.09, 'sawtooth', 0.08);
    }

    playShoot(weaponId = 'pulse', distFactor = 1) {
      const now = performance.now();
      if (weaponId === 'enemy') {
        if (now - this.lastEnemyShootAt < 75) return;
        this.lastEnemyShootAt = now;
        this.tone(500, 210, 0.09, 'sawtooth', 0.08 * distFactor);
        return;
      }
      if (now - this.lastShootAt < 40) return;
      this.lastShootAt = now;
      const g = Math.max(0.05, Math.min(1, distFactor));

      if (weaponId === 'twin') {
        this.tone(960, 380, 0.075, 'triangle', 0.12 * g);
        this.tone(860, 340, 0.07, 'square', 0.05 * g, 0.015);
      } else if (weaponId === 'scatter') {
        this.noise(1600, 'lowpass', 0.12, 0.16 * g, 320);
        this.tone(190, 65, 0.11, 'triangle', 0.16 * g);
      } else if (weaponId === 'railgun') {
        this.tone(1480, 180, 0.18, 'sawtooth', 0.16 * g);
        this.noise(3400, 'bandpass', 0.09, 0.1 * g, 700);
      } else if (weaponId === 'prism_laser') {
        this.tone(1280, 740, 0.16, 'sine', 0.15 * g);
        this.tone(1920, 1120, 0.13, 'triangle', 0.08 * g);
      } else if (weaponId === 'uranium') {
        this.tone(360, 135, 0.2, 'sawtooth', 0.14 * g);
        this.tone(540, 210, 0.14, 'sine', 0.1 * g);
      } else if (weaponId === 'antimatter') {
        this.tone(260, 72, 0.24, 'sawtooth', 0.18 * g);
        this.tone(520, 140, 0.2, 'triangle', 0.12 * g);
        this.noise(1100, 'bandpass', 0.14, 0.1 * g, 240);
      } else {
        // pulse laser
        this.tone(760, 260, 0.085, 'triangle', 0.13 * g);
      }
    }

    playHit(distFactor = 1) {
      const now = performance.now();
      if (now - this.lastHitAt < 45) return;
      this.lastHitAt = now;
      this.noise(2100, 'bandpass', 0.045, 0.08 * distFactor, 650);
    }

    playShieldHit() {
      this.tone(1120, 680, 0.11, 'sine', 0.13);
      this.tone(1480, 920, 0.09, 'triangle', 0.06);
    }

    playShieldBreak() {
      this.tone(820, 160, 0.26, 'sawtooth', 0.14);
      this.noise(2600, 'highpass', 0.2, 0.11, 500);
    }

    playExplosion(big = false, distFactor = 1) {
      const now = performance.now();
      if (now - this.lastExplosionAt < 65) return;
      this.lastExplosionAt = now;
      const g = Math.max(0.05, Math.min(1, distFactor));
      const dur = big ? 0.42 : 0.26;
      this.noise(big ? 950 : 1200, 'lowpass', dur, (big ? 0.24 : 0.16) * g, 120);
      this.tone(big ? 130 : 170, 38, dur * 0.9, 'sine', (big ? 0.26 : 0.18) * g);
    }

    playPickup() {
      this.tone(740, 1080, 0.075, 'sine', 0.1);
    }

    playLevelUp() {
      this.tone(523, 523, 0.1, 'triangle', 0.13, 0);
      this.tone(659, 659, 0.1, 'triangle', 0.13, 0.085);
      this.tone(784, 784, 0.12, 'triangle', 0.14, 0.17);
      this.tone(1046, 1046, 0.22, 'triangle', 0.15, 0.26);
    }

    playWarp() {
      this.tone(180, 880, 0.32, 'sine', 0.14);
      this.noise(600, 'bandpass', 0.36, 0.12, 2400);
    }

    playMegaBeam(distFactor = 1) {
      const g = Math.max(0.1, Math.min(1, distFactor));
      this.tone(120, 560, 0.12, 'sawtooth', 0.18 * g, 0);
      this.tone(860, 190, 0.48, 'sawtooth', 0.22 * g, 0.05);
      this.tone(1320, 420, 0.42, 'sine', 0.14 * g, 0.05);
      this.noise(2400, 'bandpass', 0.45, 0.14 * g, 520);
    }

    playLightning(distFactor = 1) {
      const g = Math.max(0.1, Math.min(1, distFactor));
      this.noise(4200, 'highpass', 0.16, 0.18 * g, 1400);
      this.tone(1850, 420, 0.14, 'square', 0.12 * g);
      this.tone(1320, 290, 0.18, 'sawtooth', 0.11 * g, 0.06);
    }

    playDash(distFactor = 1) {
      const g = Math.max(0.1, Math.min(1, distFactor));
      this.tone(240, 780, 0.18, 'sine', 0.15 * g);
      this.noise(1400, 'bandpass', 0.2, 0.13 * g, 3200);
    }

    playNova(distFactor = 1) {
      const g = Math.max(0.1, Math.min(1, distFactor));
      this.tone(210, 42, 0.44, 'sine', 0.26 * g);
      this.tone(620, 180, 0.34, 'triangle', 0.14 * g);
      this.noise(1600, 'lowpass', 0.38, 0.2 * g, 180);
    }

    handleEvents(events, selfId, camera) {
      if (!events || !events.length || !this.ready()) return;
      const camX = camera ? camera.x : 0;
      const camY = camera ? camera.y : 0;
      const distAtten = (x, y) => {
        if (!camera || x === undefined || y === undefined) return 1;
        const d = Math.hypot(x - camX, y - camY);
        if (d > 1100) return 0;
        return Math.max(0.12, 1 - d / 1100);
      };

      for (const ev of events) {
        if (ev.type === 'shoot') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playShoot(ev.weaponId || 'pulse', att);
        } else if (ev.type === 'laserBeam') {
          const att = distAtten(ev.x1, ev.y1);
          if (att > 0) {
            if (ev.mega) this.playMegaBeam(att);
            else this.playShoot('prism_laser', att);
          }
        } else if (ev.type === 'chainLightning') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playLightning(att);
        } else if (ev.type === 'dashBurst') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playDash(att);
        } else if (ev.type === 'novaPulse') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playNova(att);
        } else if (ev.type === 'enemyShoot') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playShoot('enemy', att * 0.75);
        } else if (ev.type === 'hit') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playHit(att);
        } else if (ev.type === 'explosion' || ev.type === 'playerKilled') {
          const att = distAtten(ev.x, ev.y);
          if (att > 0) this.playExplosion(ev.type === 'playerKilled', att);
        } else if (ev.type === 'spShieldHit' || ev.type === 'shieldDeflect') {
          if (!selfId || ev.playerId === selfId || ev.type === 'spShieldHit') {
            this.playShieldHit();
          }
        } else if (ev.type === 'spShieldBreak') {
          this.playShieldBreak();
        } else if ((ev.type === 'pickup' && ev.playerId === selfId) || ev.type === 'spPickup') {
          this.playPickup();
        } else if (ev.type === 'spSell' || ev.type === 'shopBuy' || ev.type === 'weaponUpgrade' || ev.type === 'magnetUpgrade' || ev.type === 'hullUpgrade' || ev.type === 'spUpgrade' || ev.type === 'spShipEquip') {
          if (!ev.playerId || ev.playerId === selfId) this.playCash();
        } else if (ev.type === 'spLevelUp') {
          this.playLevelUp();
        } else if (ev.type === 'spWarp') {
          this.playWarp();
        } else if (ev.type === 'asteroidDrain' && ev.playerId === selfId) {
          this.playExplosion(false, 1);
        } else if (ev.type === 'heal' && ev.playerId === selfId) {
          this.tone(440, 660, 0.14, 'sine', 0.12);
        }
      }
    }
  }

  window.KosmoSfx = KosmoSfx;
})();
