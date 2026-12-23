(function () {
  const MUTE_KEY = 'kosmobrawl_music_muted';
  const VOL_KEY = 'kosmobrawl_music_vol';
  const FALLBACK_TRACKS = [
    'Orbiting_Quietly.mp3',
    'Orion\u2019s_Quiet_Wake.mp3',
    'Weightless_Meridian.mp3'
  ];

  function formatTrackLabel(filename) {
    if (!filename) return 'MUSIC';
    return String(filename)
      .replace(/\.(mp3|ogg|wav|m4a)$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();
  }

  class KosmoMusic {
    constructor() {
      this.tracks = Array.isArray(window.KOSMOBRAWL_MUSIC_TRACKS) && window.KOSMOBRAWL_MUSIC_TRACKS.length
        ? window.KOSMOBRAWL_MUSIC_TRACKS.slice()
        : FALLBACK_TRACKS.slice();

      this.currentContext = null;
      this.currentTrack = null;
      this.unlocked = false;
      this.docked = false;
      this.fadeTimer = null;
      this.onChange = null;

      let savedMuted = false;
      let savedVol = 0.5;
      try {
        savedMuted = localStorage.getItem(MUTE_KEY) === '1';
        const rawVol = parseFloat(localStorage.getItem(VOL_KEY));
        if (Number.isFinite(rawVol) && rawVol >= 0 && rawVol <= 1) {
          savedVol = rawVol;
        }
      } catch (_) {}

      this.muted = savedMuted;
      this.volume = savedVol;

      // Dual <audio> decks for smooth random crossfades between maps/tracks
      this.decks = [this.makeDeck(), this.makeDeck()];
      this.activeDeckIdx = 0;

      // Discover latest tracks from server on web (non-blocking)
      if (!window.KOSMOBRAWL_NATIVE_MOBILE && typeof fetch === 'function') {
        fetch('/api/music-tracks')
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.tracks) && data.tracks.length > 0) {
              this.tracks = data.tracks.slice();
            }
          })
          .catch(() => {});
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          const active = this.decks[this.activeDeckIdx];
          if (document.hidden) {
            for (const d of this.decks) d.pause();
          } else if (this.unlocked && !this.muted && active && active.src) {
            active.volume = this.getEffectiveVolume();
            active.play().catch(() => {});
          }
        });
      }
    }

    makeDeck() {
      const a = new Audio();
      a.preload = 'auto';
      a.loop = false;
      a.volume = 0;
      a.addEventListener('ended', () => {
        if (a !== this.decks[this.activeDeckIdx]) return;
        this.playNextRandom();
      });
      return a;
    }

    getEffectiveVolume() {
      if (this.muted) return 0;
      return Math.max(0, Math.min(1, this.volume * (this.docked ? 0.72 : 1)));
    }

    pickRandomTrack(excludeTrack) {
      if (!this.tracks.length) return null;
      if (this.tracks.length === 1) return this.tracks[0];
      const pool = this.tracks.filter((t) => t !== excludeTrack);
      const list = pool.length > 0 ? pool : this.tracks;
      return list[Math.floor(Math.random() * list.length)];
    }

    trackUrl(filename) {
      return `/music/${encodeURIComponent(filename)}`;
    }

    unlock() {
      this.unlocked = true;
      const active = this.decks[this.activeDeckIdx];
      if (!this.currentTrack) {
        this.playRandomForContext(this.currentContext || 'menu', { force: true });
        return;
      }
      if (!this.muted && active.paused) {
        active.volume = this.getEffectiveVolume();
        active.play().catch(() => {});
      }
    }

    playRandomForContext(contextKey, opts = {}) {
      const nextCtx = contextKey || 'menu';
      if (!opts.force && this.currentContext === nextCtx && this.currentTrack) {
        return;
      }
      this.currentContext = nextCtx;
      const nextTrack = this.pickRandomTrack(this.currentTrack);
      if (nextTrack) {
        this.startTrack(nextTrack, opts.fadeMs !== undefined ? opts.fadeMs : 1500);
      }
    }

    playNextRandom() {
      const nextTrack = this.pickRandomTrack(this.currentTrack);
      if (nextTrack) {
        this.startTrack(nextTrack, 1200);
      }
    }

    startTrack(filename, fadeMs = 1500) {
      const prevIdx = this.activeDeckIdx;
      const nextIdx = (prevIdx + 1) % 2;
      const prevDeck = this.decks[prevIdx];
      const nextDeck = this.decks[nextIdx];

      this.currentTrack = filename;
      this.activeDeckIdx = nextIdx;

      if (this.fadeTimer) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }

      nextDeck.src = this.trackUrl(filename);
      nextDeck.currentTime = 0;
      nextDeck.volume = 0;

      const targetVol = this.getEffectiveVolume();
      if (this.unlocked && !this.muted) {
        nextDeck.play().catch(() => {});
      }

      if (fadeMs <= 0 || (!prevDeck.src || prevDeck.paused)) {
        prevDeck.pause();
        prevDeck.volume = 0;
        nextDeck.volume = targetVol;
        this.notify();
        return;
      }

      const startPrevVol = prevDeck.volume;
      const stepMs = 50;
      const steps = Math.max(1, Math.round(fadeMs / stepMs));
      let tick = 0;

      this.fadeTimer = setInterval(() => {
        tick++;
        const t = Math.min(1, tick / steps);
        const curTarget = this.getEffectiveVolume();
        nextDeck.volume = curTarget * t;
        prevDeck.volume = Math.max(0, startPrevVol * (1 - t));
        if (t >= 1) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
          prevDeck.pause();
          prevDeck.volume = 0;
        }
      }, stepMs);

      this.notify();
    }

    applyVolumeImmediate() {
      const active = this.decks[this.activeDeckIdx];
      if (!active) return;
      const target = this.getEffectiveVolume();
      if (!this.fadeTimer) {
        active.volume = target;
      }
      if (this.muted) {
        for (const d of this.decks) d.volume = 0;
      } else if (this.unlocked && active.src && active.paused) {
        active.play().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch (_) {}
      if (!this.muted) {
        this.unlocked = true;
        if (!this.currentTrack) {
          this.playRandomForContext(this.currentContext || 'menu', { force: true, fadeMs: 400 });
        }
      }
      this.applyVolumeImmediate();
      this.notify();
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
      }
      if (!this.muted) {
        this.unlocked = true;
      }
      this.applyVolumeImmediate();
      this.notify();
      return this.getState();
    }

    setDocked(isDocked) {
      const next = Boolean(isDocked);
      if (this.docked === next) return;
      this.docked = next;
      this.applyVolumeImmediate();
    }

    notify() {
      if (typeof this.onChange === 'function') {
        this.onChange(this.getState());
      }
    }

    getState() {
      return {
        muted: this.muted,
        volume: this.volume,
        docked: this.docked,
        track: this.currentTrack,
        trackLabel: formatTrackLabel(this.currentTrack),
        tracksCount: this.tracks.length
      };
    }
  }

  window.KosmoMusic = KosmoMusic;
})();
