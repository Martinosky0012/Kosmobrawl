(function () {
  class KosmoControls {
    constructor(onToggleShop, onKeyE, onActivateShield, onSelectWeaponSlot, onCycleWeapon, onPatchHull, onToggleInventory, onInteract, onToggleMusic, onTouchActivated) {
      if (onToggleShop && typeof onToggleShop === 'object') {
        const opts = onToggleShop;
        this.onToggleShop = opts.onToggleShop;
        this.onKeyE = opts.onKeyE;
        this.onActivateShield = opts.onActivateShield;
        this.onSelectWeaponSlot = opts.onSelectWeaponSlot;
        this.onCycleWeapon = opts.onCycleWeapon;
        this.onPatchHull = opts.onPatchHull;
        this.onToggleInventory = opts.onToggleInventory;
        this.onInteract = opts.onInteract;
        this.onToggleMusic = opts.onToggleMusic;
        this.onTouchActivated = opts.onTouchActivated;
        this.onUseAbility = opts.onUseAbility;
      } else {
        this.onToggleShop = onToggleShop;
        this.onKeyE = onKeyE;
        this.onActivateShield = onActivateShield;
        this.onSelectWeaponSlot = onSelectWeaponSlot;
        this.onCycleWeapon = onCycleWeapon;
        this.onPatchHull = onPatchHull;
        this.onToggleInventory = onToggleInventory;
        this.onInteract = onInteract;
        this.onToggleMusic = onToggleMusic;
        this.onTouchActivated = onTouchActivated;
      }
      this.keys = new Set();
      this.sprintHold = false;
      this.sprintToggle = false;
      this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, down: false };
      this.touch = {
        active: false,
        moveId: null,
        fireId: null,
        ax: 0,
        ay: 0,
        aimAngle: -Math.PI / 2,
        aiming: false,
        firing: false
      };
      this.bindEvents();
    }

    bindEvents() {
      window.addEventListener('keydown', (e) => {
        if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
        const code = e.code;
        this.keys.add(code);
        if (code === 'KeyB' && typeof this.onToggleShop === 'function') {
          this.onToggleShop();
        } else if (code === 'Escape') {
          if (typeof this.onToggleShop === 'function') this.onToggleShop(false);
          if (typeof this.onToggleInventory === 'function') this.onToggleInventory(false);
        } else if (code === 'KeyI' || code === 'Tab') {
          if (code === 'Tab') e.preventDefault();
          if (typeof this.onToggleInventory === 'function') this.onToggleInventory();
        } else if (code === 'KeyF' && typeof this.onInteract === 'function') {
          this.onInteract();
        } else if (code === 'KeyM' && typeof this.onToggleMusic === 'function') {
          this.onToggleMusic();
        } else if (code === 'KeyE' && typeof this.onKeyE === 'function') {
          this.onKeyE();
        } else if (code === 'KeyX' && typeof this.onActivateShield === 'function') {
          this.onActivateShield();
        } else if (code === 'Space' && typeof this.onUseAbility === 'function') {
          e.preventDefault();
          this.onUseAbility('dash');
        } else if (code === 'KeyR' && typeof this.onUseAbility === 'function') {
          this.onUseAbility('mega_beam');
        } else if (code === 'KeyC' && typeof this.onUseAbility === 'function') {
          this.onUseAbility('arc_lightning');
        } else if (code === 'KeyV' && typeof this.onUseAbility === 'function') {
          this.onUseAbility('nova_pulse');
        } else if (code === 'KeyQ' && typeof this.onPatchHull === 'function') {
          this.onPatchHull();
        } else if (code.startsWith('Digit') && typeof this.onSelectWeaponSlot === 'function') {
          const idx = parseInt(code.slice(5), 10) - 1;
          if (idx >= 0 && idx <= 8) this.onSelectWeaponSlot(idx);
        }
      });

      window.addEventListener('wheel', (e) => {
        if (e.target.closest('.shop-drawer')) return;
        if (typeof this.onCycleWeapon === 'function' && Math.abs(e.deltaY) > 4) {
          this.onCycleWeapon(e.deltaY > 0 ? 1 : -1);
        }
      }, { passive: true });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.mouse.down = false;
      });

      window.addEventListener('mousemove', (e) => {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
      });

      window.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.target.closest('button, input, form, .music-widget, .shop-drawer, .base-modal, .auth-modal-wrap, .account-strip, .inventory-drawer, .context-action-pill, .sp-sector-panel, .launch-panel, .death-panel')) return;
        this.mouse.down = true;
      });

      window.addEventListener('mouseup', () => {
        this.mouse.down = false;
      });

      // Enable touch mode automatically on touch devices (main.js controls visibility per screen)
      window.addEventListener('touchstart', () => {
        if (!this.touch.active) {
          this.touch.active = true;
          document.body.classList.add('touch-device');
          if (typeof this.onTouchActivated === 'function') {
            this.onTouchActivated();
          }
        }
      }, { once: true, passive: true });

      const moveZone = document.getElementById('touch-move-zone');
      const fireZone = document.getElementById('touch-fire-zone');
      const joyBase = document.getElementById('joy-base');
      const joyKnob = document.getElementById('joy-knob');
      const fireBase = document.getElementById('fire-base') || fireZone;
      const fireKnob = document.getElementById('fire-knob');

      if (moveZone && joyBase && joyKnob) {
        const updateMove = (t) => {
          const rect = joyBase.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const maxR = rect.width * 0.42;
          const dx = t.clientX - cx;
          const dy = t.clientY - cy;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(dist, maxR);
          const ang = Math.atan2(dy, dx);
          const nx = dist > 4 ? (Math.cos(ang) * clamped) / maxR : 0;
          const ny = dist > 4 ? (Math.sin(ang) * clamped) / maxR : 0;
          this.touch.ax = nx;
          this.touch.ay = ny;
          // Naturally point ship nose where you fly unless actively overriding with the right aim stick
          if (!this.touch.aiming && Math.hypot(nx, ny) > 0.14) {
            this.touch.aimAngle = Math.atan2(ny, nx);
          }
          joyKnob.style.transform = `translate(calc(-50% + ${nx * maxR}px), calc(-50% + ${ny * maxR}px))`;
        };

        moveZone.addEventListener('touchstart', (e) => {
          e.preventDefault();
          const t = e.changedTouches[0];
          this.touch.moveId = t.identifier;
          updateMove(t);
        }, { passive: false });

        moveZone.addEventListener('touchmove', (e) => {
          e.preventDefault();
          for (const t of e.changedTouches) {
            if (t.identifier === this.touch.moveId) updateMove(t);
          }
        }, { passive: false });

        const resetMove = (e) => {
          for (const t of e.changedTouches) {
            if (t.identifier === this.touch.moveId) {
              this.touch.moveId = null;
              this.touch.ax = 0;
              this.touch.ay = 0;
              joyKnob.style.transform = 'translate(-50%, -50%)';
            }
          }
        };
        moveZone.addEventListener('touchend', resetMove);
        moveZone.addEventListener('touchcancel', resetMove);
      }

      if (fireZone && fireBase) {
        const updateFire = (t) => {
          const rect = fireBase.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const maxR = rect.width * 0.42;
          const dx = t.clientX - cx;
          const dy = t.clientY - cy;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(dist, maxR);
          const ang = Math.atan2(dy, dx);
          const nx = dist > 4 ? (Math.cos(ang) * clamped) / maxR : 0;
          const ny = dist > 4 ? (Math.sin(ang) * clamped) / maxR : 0;
          if (fireKnob) {
            fireKnob.style.transform = `translate(calc(-50% + ${nx * maxR}px), calc(-50% + ${ny * maxR}px))`;
          }
          // Dragging overrides aim in 360°; tapping/holding center fires straight ahead where nose points
          if (dist > 10) {
            this.touch.aiming = true;
            this.touch.aimAngle = ang;
          } else {
            this.touch.aiming = false;
          }
          this.touch.firing = true;
        };

        fireZone.addEventListener('touchstart', (e) => {
          e.preventDefault();
          const t = e.changedTouches[0];
          this.touch.fireId = t.identifier;
          updateFire(t);
        }, { passive: false });

        fireZone.addEventListener('touchmove', (e) => {
          e.preventDefault();
          for (const t of e.changedTouches) {
            if (t.identifier === this.touch.fireId) updateFire(t);
          }
        }, { passive: false });

        const resetFire = (e) => {
          for (const t of e.changedTouches) {
            if (t.identifier === this.touch.fireId) {
              this.touch.fireId = null;
              this.touch.firing = false;
              this.touch.aiming = false;
              if (fireKnob) fireKnob.style.transform = 'translate(-50%, -50%)';
              if (Math.hypot(this.touch.ax, this.touch.ay) > 0.14) {
                this.touch.aimAngle = Math.atan2(this.touch.ay, this.touch.ax);
              }
            }
          }
        };
        fireZone.addEventListener('touchend', resetFire);
        fireZone.addEventListener('touchcancel', resetFire);
      }
    }

    getInput(selfPos, renderer) {
      let ax = 0;
      let ay = 0;

      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ay -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ay += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ax -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ax += 1;

      if (this.touch.moveId !== null) {
        ax = this.touch.ax;
        ay = this.touch.ay;
      }

      let angle = this.touch.aimAngle;
      if (!this.touch.active) {
        if (selfPos && renderer) {
          const worldMouse = renderer.screenToWorld(this.mouse.x, this.mouse.y);
          angle = Math.atan2(worldMouse.y - selfPos.y, worldMouse.x - selfPos.x);
        }
      }

      const firing = this.mouse.down || this.touch.firing;
      const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.sprintHold || this.sprintToggle;
      return { ax, ay, angle, firing, sprinting };
    }
  }

  window.KosmoControls = KosmoControls;
})();
