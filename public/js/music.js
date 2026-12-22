(function () {
  const MUTE_KEY = 'kosmobrawl_music_muted';
  const VOL_KEY = 'kosmobrawl_music_vol';

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function makePixelCurve(steps = 22) {
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.round(x * steps) / steps;
    }
    return curve;
  }

  // Original "Starlight Zen" pixel-zen soundtrack (D Major / B Minor, 114 BPM, 8-bar loop)
  const BPM = 114;
  const STEP_SEC = 60 / BPM / 4; // 16th-note duration
  const TOTAL_BARS = 8;

  const CHORDS = [
    // Gmaj9
    { bass: 43, pad: [55, 59, 62, 66, 69], arp: [62, 66, 69, 74, 78, 74, 69, 66] },
    // A6/9
    { bass: 45, pad: [57, 61, 64, 66, 71], arp: [64, 66, 71, 73, 76, 73, 71, 64] },
    // Bm9
    { bass: 47, pad: [59, 62, 66, 69, 73], arp: [62, 66, 69, 73, 74, 73, 69, 66] },
    // F#m7
    { bass: 42, pad: [54, 57, 61, 64, 69], arp: [61, 64, 69, 73, 76, 73, 69, 64] },
    // Gmaj9
    { bass: 43, pad: [55, 59, 62, 66, 69], arp: [66, 69, 74, 78, 81, 78, 74, 69] },
    // Aadd9
    { bass: 45, pad: [57, 61, 64, 71, 76], arp: [64, 69, 71, 73, 76, 73, 71, 69] },
    // Dmaj9
    { bass: 38, pad: [50, 57, 61, 64, 66], arp: [62, 66, 69, 73, 76, 73, 69, 66] },
    // Asus4
    { bass: 45, pad: [57, 62, 64, 69, 74], arp: [62, 64, 69, 74, 76, 74, 69, 64] }
  ];

  // Original uplifting zen-pixel lead motifs for bars 5-8 (barOffset: 0..3 -> bars 4..7)
  const MELODY_NOTES = {
    4: [[0, 78, 3], [4, 76, 2], [6, 74, 3], [10, 73, 2], [12, 74, 4]],
    5: [[0, 76, 3], [4, 78, 2], [6, 81, 4], [12, 76, 3]],
    6: [[0, 74, 4], [6, 78, 3], [10, 76, 2], [12, 73, 4]],
    7: [[0, 71, 3], [4, 73, 2], [6, 74, 4], [12, 69, 4]]
  };

  class KosmoMusic {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.masterFilter = null;
      this.compressor = null;
      this.delayNode = null;
      this.delayWet = null;
      this.pixelShaper = null;
      this.pixelNoiseBuffer = null;

      this.schedulerTimer = null;
      this.nextNoteTime = 0;
      this.currentStep = 0; // 0..127 (8 bars * 16 steps)
      this.running = false;
      this.docked = false;

      let savedMuted = false;
      let savedVol = 0.45;
      try {
        savedMuted = localStorage.getItem(MUTE_KEY) === '1';
        const rawVol = parseFloat(localStorage.getItem(VOL_KEY));
        if (Number.isFinite(rawVol) && rawVol >= 0 && rawVol <= 1) {
          savedVol = rawVol;
        }
      } catch (_) {}

      this.muted = savedMuted;
      this.volume = savedVol;

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!this.ctx) return;
          if (document.hidden) {
            this.ctx.suspend().catch(() => {});
          } else if (!this.muted && this.running) {
            this.ctx.resume().catch(() => {});
          }
        });
      }
    }

    initGraph() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : this.volume;

      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = this.docked ? 1450 : 4800;
      masterFilter.Q.value = 0.7;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.16;

      // Dotted-8th cosmic feedback delay
      const delayNode = ctx.createDelay(1.5);
      delayNode.delayTime.value = STEP_SEC * 3;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2200;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.34;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.24;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(delayWet);
      delayWet.connect(masterGain);

      // Gentle bit-quantized pixel waveshaper
      const pixelShaper = ctx.createWaveShaper();
      pixelShaper.curve = makePixelCurve(22);
      pixelShaper.oversample = 'none';

      // Pre-generated stepped pixel-noise buffer (hold each value 7 samples for soft pixel grain)
      const len = Math.floor(ctx.sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let held = 0;
      for (let i = 0; i < len; i++) {
        if (i % 7 === 0) held = Math.random() * 2 - 1;
        data[i] = held;
      }

      masterGain.connect(masterFilter);
      masterFilter.connect(compressor);
      compressor.connect(ctx.destination);

      this.masterGain = masterGain;
      this.masterFilter = masterFilter;
      this.compressor = compressor;
      this.delayNode = delayNode;
      this.delayWet = delayWet;
      this.pixelShaper = pixelShaper;
      this.pixelNoiseBuffer = buffer;
      return true;
    }

    unlock() {
      if (typeof window === 'undefined') return;
      if (!this.ctx && !this.initGraph()) return;
      if (this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => {});
      }
      if (!this.running) {
        this.running = true;
        this.nextNoteTime = this.ctx.currentTime + 0.08;
        this.currentStep = 0;
        this.schedulerTimer = setInterval(() => this.scheduler(), 25);
      }
      this.applyMasterGain();
    }

    applyMasterGain() {
      if (!this.ctx || !this.masterGain) return;
      const target = this.muted ? 0 : Math.min(0.45, Math.max(0, this.volume));
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(target, now, 0.06);
    }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch (_) {}
      if (!this.muted) {
        this.unlock();
      } else if (this.ctx) {
        this.applyMasterGain();
      }
      return this.getState();
    }

    setVolume(val) {
      const v = Math.max(0, Math.min(1, Number(val)));
      if (!Number.isFinite(v)) return this.getState();
      this.volume = v;
      try { localStorage.setItem(VOL_KEY, String(v)); } catch (_) {}
      if (v > 0 && this.muted) {
        this.muted = false;
        try { localStorage.setItem(MUTE_KEY, '0'); } catch (_) {}
        this.unlock();
      }
      this.applyMasterGain();
      return this.getState();
    }

    setDocked(isDocked) {
      const next = Boolean(isDocked);
      if (this.docked === next) return;
      this.docked = next;
      if (this.ctx && this.masterFilter) {
        const now = this.ctx.currentTime;
        this.masterFilter.frequency.cancelScheduledValues(now);
        this.masterFilter.frequency.setTargetAtTime(next ? 1450 : 4800, now, 0.45);
      }
    }

    getState() {
      return {
        muted: this.muted,
        volume: this.volume,
        docked: this.docked,
        running: this.running
      };
    }

    scheduler() {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const ahead = 0.12;
      while (this.nextNoteTime < this.ctx.currentTime + ahead) {
        this.scheduleStep(this.currentStep, this.nextNoteTime);
        this.nextNoteTime += STEP_SEC;
        this.currentStep = (this.currentStep + 1) % (TOTAL_BARS * 16);
      }
    }

    scheduleStep(stepIndex, time) {
      const bar = Math.floor(stepIndex / 16);
      const step = stepIndex % 16;
      const chord = CHORDS[bar];

      // 1. Warm Zen Pad (every bar start)
      if (step === 0) {
        this.playPadChord(chord.pad, time, STEP_SEC * 16.5);
      }

      // 2. Soft starlight pixel-noise shimmer wash on Bars 1 & 5
      if (step === 0 && (bar === 0 || bar === 4)) {
        this.playShimmerWash(time, STEP_SEC * 14);
      }

      // 3. Soft Sub-Bass on relaxed syncopated off-beats
      if (step === 0 || step === 6 || step === 10 || step === 14) {
        const bassDur = step === 0 ? STEP_SEC * 5.2 : STEP_SEC * 3.4;
        const bassVel = step === 0 ? 0.22 : 0.14;
        this.playSubBass(chord.bass, time, bassDur, bassVel);
      }

      // 4. Meditative pulse kick enters gently on Bars 3-8
      if (bar >= 2 && (step === 0 || step === 6 || step === 10)) {
        this.playSoftKick(time, step === 0 ? 0.26 : 0.17);
      }

      // 5. Delicate stepped pixel-noise hi-hat ticks
      if (bar >= 1 && (step === 2 || step === 4 || step === 8 || step === 12 || step === 14)) {
        const accent = step === 4 || step === 12 ? 0.055 : 0.032;
        this.playPixelHat(time, accent);
      }

      // 6. Crystalline pixel arp (8th-note gentle sparkle)
      if (step % 2 === 0) {
        const arpNote = chord.arp[(step / 2) % chord.arp.length];
        const arpVel = bar >= 4 ? 0.085 : 0.068;
        this.playPixelPluck(arpNote, time, STEP_SEC * 2.4, arpVel, false);
      }

      // 7. Original uplifting pixel-pluck melody (Bars 5-8)
      const barMelody = MELODY_NOTES[bar];
      if (barMelody) {
        for (const [mStep, midi, lenSteps] of barMelody) {
          if (mStep === step) {
            this.playPixelPluck(midi, time, STEP_SEC * lenSteps * 1.15, 0.13, true);
          }
        }
      }
    }

    playPadChord(notes, time, dur) {
      const ctx = this.ctx;
      notes.forEach((midi, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filt = ctx.createBiquadFilter();

        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToFreq(midi), time);
        osc.detune.setValueAtTime((idx % 2 === 0 ? -5 : 5), time);

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(980 + idx * 140, time);

        const peak = 0.038;
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(peak, time + 0.55);
        gain.gain.setValueAtTime(peak * 0.88, time + dur * 0.65);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

        osc.connect(filt);
        filt.connect(gain);
        gain.connect(this.masterGain);
        gain.connect(this.delayNode);

        osc.start(time);
        osc.stop(time + dur + 0.05);
      });
    }

    playPixelPluck(midi, time, dur, peak, isLead) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filt = ctx.createBiquadFilter();

      osc.type = isLead ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);

      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isLead ? 3200 : 1850, time);
      filt.frequency.exponentialRampToValueAtTime(isLead ? 1050 : 620, time + dur);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(this.pixelShaper);
      this.pixelShaper.connect(filt);
      filt.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);

      osc.start(time);
      osc.stop(time + dur + 0.04);
    }

    playSubBass(midi, time, dur, peak) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }

    playSoftKick(time, peak) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(102, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.16);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.28);
    }

    playPixelHat(time, peak) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.pixelNoiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(4400, time);
      hp.Q.setValueAtTime(1.2, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peak, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.masterGain);
      src.start(time, Math.random() * 0.6, 0.08);
    }

    playShimmerWash(time, dur) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.pixelNoiseBuffer;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, time);
      bp.frequency.exponentialRampToValueAtTime(2200, time + dur * 0.5);
      bp.frequency.exponentialRampToValueAtTime(750, time + dur);
      bp.Q.setValueAtTime(2.0, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.022, time + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
      src.stop(time + dur + 0.05);
    }
  }

  window.KosmoMusic = KosmoMusic;
})();
