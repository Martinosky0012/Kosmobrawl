(function (root) {
  const CRED = '₵';

  // Crisp Galactic Credits emblem: bold stylized C with a vertical strike-through line
  const CREDIT_LOGO_SVG =
    '<svg class="credit-emblem" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">' +
      '<line x1="12" y1="2.2" x2="12" y2="21.8" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/>' +
      '<path d="M17.8 7.4C16.4 5.9 14.4 5.2 12 5.2C7.8 5.2 5 8 5 12C5 16 7.8 18.8 12 18.8C14.4 18.8 16.4 18.1 17.8 16.6" fill="none" stroke="currentColor" stroke-width="3.0" stroke-linecap="square" stroke-linejoin="miter"/>' +
    '</svg>';

  const portraitCache = new Map();

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBg(ctx, w, h, topColor, bottomColor, accent, seed = 1) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle bulkhead stripes
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 2; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }
    // Corner accent lights
    px(ctx, 2, 2, 6, 1, accent);
    px(ctx, 2, 2, 1, 6, accent);
    px(ctx, w - 8, 2, 6, 1, accent);
    px(ctx, w - 3, 2, 1, 6, accent);

    // Tiny retro stars
    for (let i = 0; i < 8; i++) {
      const sx = ((seed * 17 + i * 13) % (w - 6)) + 3;
      const sy = ((seed * 11 + i * 7) % 20) + 3;
      px(ctx, sx, sy, 1, 1, i % 3 === 0 ? accent : 'rgba(255,255,255,0.35)');
    }
  }

  function drawSmoke(ctx, ex, ey, phase) {
    px(ctx, ex + 1, ey - 2 - phase, 2, 2, 'rgba(220,226,238,0.55)');
    px(ctx, ex + 2, ey - 5 - phase, 3, 2, 'rgba(200,210,226,0.40)');
    px(ctx, ex + 1, ey - 8 - phase, 2, 2, 'rgba(185,198,218,0.28)');
    px(ctx, ex + 3, ey - 10, 2, 2, 'rgba(170,185,205,0.18)');
  }

  // Bruno "Ironjaw" Vargas — Tough guy with stubble, scar, cyber-eye & lit cigar
  function drawBruno(ctx) {
    drawBg(ctx, 48, 48, '#23140d', '#0b0706', '#e07a3d', 3);

    // Broad jacket shoulders
    px(ctx, 5, 34, 38, 14, '#2f353b');
    px(ctx, 7, 32, 34, 6, '#3b424a');
    px(ctx, 4, 36, 6, 12, '#4f3524'); // leather pauldron left
    px(ctx, 38, 36, 6, 12, '#4f3524'); // leather pauldron right
    px(ctx, 5, 37, 4, 1, '#e07a3d');
    px(ctx, 39, 37, 4, 1, '#e07a3d');
    // Popped collar & undershirt
    px(ctx, 14, 30, 20, 9, '#24292e');
    px(ctx, 19, 33, 10, 15, '#191412');
    px(ctx, 13, 30, 3, 12, '#5a3a25');
    px(ctx, 32, 30, 3, 12, '#5a3a25');
    // Dog tag glints
    px(ctx, 22, 38, 4, 3, '#c8d2dc');
    px(ctx, 23, 39, 2, 1, '#e07a3d');

    // Thick neck
    px(ctx, 18, 28, 12, 7, '#a87050');
    px(ctx, 18, 30, 12, 2, '#87563a');

    // Square jaw & head
    px(ctx, 14, 12, 20, 18, '#c68863');
    px(ctx, 15, 29, 18, 2, '#b07450');
    // Cheekbone highlights & shadow
    px(ctx, 15, 19, 3, 2, '#d89b76');
    px(ctx, 30, 19, 3, 2, '#d89b76');
    px(ctx, 14, 12, 2, 14, '#a66d4b');

    // Ears
    px(ctx, 12, 17, 2, 6, '#b07450');
    px(ctx, 34, 17, 2, 6, '#b07450');

    // Heavy dark swept hair
    px(ctx, 13, 8, 22, 6, '#231b17');
    px(ctx, 12, 11, 4, 6, '#231b17');
    px(ctx, 32, 11, 4, 6, '#231b17');
    px(ctx, 16, 9, 10, 2, '#3d2f28');

    // Heavy stubble
    for (let y = 24; y <= 29; y++) {
      for (let x = 15; x <= 32; x++) {
        if ((x + y) % 2 === 0 || y >= 28) {
          px(ctx, x, y, 1, 1, 'rgba(38,28,22,0.55)');
        }
      }
    }

    // Thick stern eyebrows
    px(ctx, 16, 15, 6, 2, '#231b17');
    px(ctx, 26, 15, 6, 2, '#231b17');
    px(ctx, 21, 16, 2, 1, '#231b17');

    // Scar across left brow/cheek
    px(ctx, 17, 13, 1, 10, '#8a4c36');
    px(ctx, 18, 16, 1, 1, '#dfaa8b');

    // Left normal eye (gritty squint)
    px(ctx, 17, 18, 4, 2, '#f0e8e0');
    px(ctx, 18, 18, 2, 2, '#3a281d');
    px(ctx, 18, 18, 1, 1, '#0e0a08');

    // Right amber cyber-eye implant
    px(ctx, 25, 17, 7, 4, '#2f3842');
    px(ctx, 26, 18, 5, 2, '#14191f');
    px(ctx, 27, 18, 3, 2, '#ff9a2e');
    px(ctx, 28, 18, 1, 1, '#fff3c4');

    // Broad nose
    px(ctx, 22, 18, 4, 5, '#b67853');
    px(ctx, 21, 22, 6, 2, '#9c6240');
    px(ctx, 22, 22, 1, 1, '#6b3e26');
    px(ctx, 25, 22, 1, 1, '#6b3e26');

    // Grizzled smirk mouth
    px(ctx, 19, 26, 10, 1, '#4f2c1f');
    px(ctx, 27, 25, 3, 2, '#3a1f15');

    // Fat lit cigar sticking out right corner
    px(ctx, 28, 25, 10, 3, '#6b3d1e');
    px(ctx, 28, 25, 9, 1, '#8c552d');
    px(ctx, 30, 25, 2, 3, '#d9b54a'); // gold cigar band
    px(ctx, 37, 25, 2, 3, '#524b47'); // ash tip
    px(ctx, 38, 25, 2, 3, '#ff6d1f'); // glowing ember
    px(ctx, 39, 26, 1, 1, '#fff08a'); // hot core

    drawSmoke(ctx, 38, 23, 0);
  }

  // Scarlett Vex — Glamorous crimson-haired syndicate woman
  function drawScarlett(ctx) {
    drawBg(ctx, 48, 48, '#280b16', '#0d050a', '#ff3b4e', 7);

    // Back sweeping crimson hair silhouette
    px(ctx, 10, 10, 28, 24, '#7d1024');
    px(ctx, 8, 16, 6, 20, '#610b1b');
    px(ctx, 34, 15, 6, 18, '#610b1b');
    px(ctx, 11, 8, 26, 6, '#9e1930');

    // High-collar sleek syndicate suit
    px(ctx, 7, 36, 34, 12, '#1b1019');
    px(ctx, 9, 34, 30, 4, '#291724');
    // Sharp red lapel trim
    px(ctx, 14, 34, 3, 14, '#ff3b4e');
    px(ctx, 31, 34, 3, 14, '#ff3b4e');
    // Elegant V-neckline
    px(ctx, 17, 33, 14, 8, '#f0c6b4');
    px(ctx, 19, 41, 10, 5, '#e2b19d');
    px(ctx, 21, 45, 6, 3, '#1b1019');
    // Shoulder contours
    px(ctx, 10, 35, 6, 2, '#4a2138');
    px(ctx, 32, 35, 6, 2, '#4a2138');

    // Neck + glowing Redstone choker
    px(ctx, 20, 28, 8, 7, '#e4b39f');
    px(ctx, 19, 31, 10, 2, '#1a0c14');
    px(ctx, 22, 31, 4, 3, '#ff3b4e');
    px(ctx, 23, 31, 2, 1, '#ffb0b8');

    // Sculpted face
    px(ctx, 16, 13, 16, 14, '#f2c8b6');
    px(ctx, 18, 27, 12, 2, '#ecc0ad');
    px(ctx, 20, 28, 8, 1, '#e4b39f');
    // Blush accents
    px(ctx, 17, 21, 3, 2, 'rgba(255,75,105,0.28)');
    px(ctx, 28, 21, 3, 2, 'rgba(255,75,105,0.28)');

    // Sweeping glossy bangs
    px(ctx, 12, 8, 24, 5, '#c81e3b');
    px(ctx, 11, 11, 8, 6, '#e02846');
    px(ctx, 14, 15, 4, 7, '#b51833');
    px(ctx, 29, 10, 9, 10, '#c81e3b');
    px(ctx, 32, 16, 5, 11, '#a6142c');
    // Hair specular shine
    px(ctx, 15, 9, 9, 2, '#ff5c77');
    px(ctx, 26, 10, 6, 1, '#ff5c77');
    // Gold hairclip
    px(ctx, 31, 13, 3, 2, '#ffd23f');

    // Arched sultry eyebrows
    px(ctx, 17, 16, 5, 1, '#5e0f1e');
    px(ctx, 26, 16, 5, 1, '#5e0f1e');

    // Winged eyeliner & luminous emerald eyes
    px(ctx, 16, 18, 6, 1, '#1c0c14');
    px(ctx, 17, 19, 5, 2, '#f9f6f8');
    px(ctx, 19, 19, 2, 2, '#1ce68a');
    px(ctx, 19, 19, 1, 1, '#082b1c');
    px(ctx, 20, 19, 1, 1, '#d8ffe9');

    px(ctx, 26, 18, 6, 1, '#1c0c14');
    px(ctx, 26, 19, 5, 2, '#f9f6f8');
    px(ctx, 27, 19, 2, 2, '#1ce68a');
    px(ctx, 28, 19, 1, 1, '#082b1c');
    px(ctx, 27, 19, 1, 1, '#d8ffe9');

    // Delicate nose
    px(ctx, 24, 21, 1, 2, '#d19b86');
    px(ctx, 23, 23, 2, 1, '#c48d78');

    // Glossy ruby lips
    px(ctx, 21, 25, 6, 2, '#d41b3d');
    px(ctx, 22, 25, 4, 1, '#ff4568');
    px(ctx, 23, 25, 2, 1, '#ff9fb1');

    // Drop earring glint
    px(ctx, 14, 23, 1, 4, '#ffd23f');
    px(ctx, 14, 26, 2, 2, '#ff3b4e');
  }

  // Cmdr. Rex Kowalski — Tough titanium veteran with silver buzzcut, visor, scar & fat cigar
  function drawRex(ctx) {
    drawBg(ctx, 48, 48, '#0c1c30', '#060910', '#5eb8ff', 11);

    // Armored titanium pauldrons & tactical chest
    px(ctx, 3, 33, 42, 15, '#3b4c63');
    px(ctx, 5, 31, 38, 4, '#5a6f8a');
    px(ctx, 3, 33, 9, 15, '#6d84a3'); // left pauldron
    px(ctx, 36, 33, 9, 15, '#6d84a3'); // right pauldron
    px(ctx, 4, 34, 7, 2, '#99b6db');
    px(ctx, 37, 34, 7, 2, '#99b6db');
    px(ctx, 5, 39, 5, 1, '#5eb8ff');
    px(ctx, 38, 39, 5, 1, '#5eb8ff');
    // Dark tactical harness
    px(ctx, 15, 33, 18, 15, '#1e2836');
    px(ctx, 19, 36, 10, 4, '#2a384c');
    px(ctx, 20, 37, 8, 1, '#5eb8ff');
    // Officer rank bars
    px(ctx, 13, 36, 2, 2, '#ffd23f');
    px(ctx, 13, 39, 2, 2, '#ffd23f');

    // Thick neck
    px(ctx, 18, 28, 12, 6, '#a06e56');
    px(ctx, 18, 30, 12, 2, '#7d523e');

    // Weathered broad head
    px(ctx, 14, 12, 20, 17, '#bd876c');
    px(ctx, 15, 28, 18, 2, '#a37056');
    px(ctx, 12, 17, 2, 6, '#a37056');
    px(ctx, 34, 17, 2, 6, '#a37056');

    // Silver-grey military buzzcut
    px(ctx, 14, 7, 20, 6, '#8b99aa');
    px(ctx, 13, 10, 22, 3, '#6f7e90');
    px(ctx, 15, 7, 12, 2, '#b6c4d4');

    // Tactical blue visor pushed up on forehead
    px(ctx, 13, 11, 22, 4, '#24303e');
    px(ctx, 15, 12, 18, 2, '#3498ff');
    px(ctx, 17, 12, 6, 1, '#b8e8ff');

    // Heavy jaw scar
    px(ctx, 17, 22, 1, 6, '#804839');
    px(ctx, 18, 24, 1, 2, '#d4a38a');

    // Silver beard/stubble
    for (let y = 24; y <= 29; y++) {
      for (let x = 15; x <= 32; x++) {
        if ((x * 3 + y) % 2 === 0 || y >= 28) {
          px(ctx, x, y, 1, 1, 'rgba(130,145,165,0.45)');
        }
      }
    }

    // Stern brows & steely blue eyes
    px(ctx, 16, 16, 6, 2, '#627082');
    px(ctx, 26, 16, 6, 2, '#627082');
    px(ctx, 17, 18, 4, 2, '#edf5ff');
    px(ctx, 18, 18, 2, 2, '#2472b8');
    px(ctx, 27, 18, 4, 2, '#edf5ff');
    px(ctx, 28, 18, 2, 2, '#2472b8');

    // Nose
    px(ctx, 22, 18, 4, 5, '#ab7459');
    px(ctx, 21, 22, 6, 2, '#915f47');

    // Firm mouth + fat lit cigar on LEFT side for variety
    px(ctx, 19, 26, 10, 1, '#4d2b20');
    px(ctx, 9, 25, 11, 3, '#5c3318');
    px(ctx, 10, 25, 10, 1, '#854e28');
    px(ctx, 16, 25, 2, 3, '#5eb8ff'); // titanium band
    px(ctx, 9, 25, 2, 3, '#4c4947'); // ash
    px(ctx, 8, 25, 2, 3, '#ff681c'); // glowing ember
    px(ctx, 8, 26, 1, 1, '#fff394'); // hot tip

    // Twin curling smoke wisps
    px(ctx, 7, 22, 2, 2, 'rgba(220,235,255,0.58)');
    px(ctx, 5, 19, 3, 2, 'rgba(200,220,250,0.42)');
    px(ctx, 8, 16, 2, 2, 'rgba(180,205,245,0.30)');
    px(ctx, 6, 12, 2, 2, 'rgba(170,195,240,0.20)');
  }

  // Nyx Valentine — Glamorous void corsair queen with neon-violet & silver hair
  function drawNyx(ctx) {
    drawBg(ctx, 48, 48, '#1a0a2e', '#07040e', '#d64cff', 19);

    // Flowing cosmic hair backdrop
    px(ctx, 8, 10, 32, 30, '#3a1259');
    px(ctx, 6, 16, 8, 24, '#2a0b42');
    px(ctx, 34, 14, 8, 26, '#2a0b42');
    px(ctx, 9, 24, 4, 14, '#7d28b5'); // violet streak left
    px(ctx, 35, 22, 4, 14, '#9a3cd6'); // violet streak right

    // Midnight corsair coat with glowing amethyst collar
    px(ctx, 8, 35, 32, 13, '#100c1a');
    px(ctx, 11, 33, 26, 5, '#1c1230');
    px(ctx, 11, 33, 4, 11, '#d64cff'); // glowing left lapel
    px(ctx, 33, 33, 4, 11, '#d64cff'); // glowing right lapel
    px(ctx, 15, 34, 18, 8, '#efd4e8');
    px(ctx, 18, 41, 12, 7, '#100c1a');
    px(ctx, 21, 41, 6, 2, '#5ef2ff'); // diamond clasp
    // High collar tips
    px(ctx, 10, 30, 3, 5, '#2b1947');
    px(ctx, 35, 30, 3, 5, '#2b1947');

    // Neck + diamond pendant
    px(ctx, 20, 28, 8, 7, '#e2c2d8');
    px(ctx, 23, 34, 2, 4, '#5ef2ff');
    px(ctx, 22, 35, 4, 2, '#c8fbff');

    // Porcelain face
    px(ctx, 16, 13, 16, 14, '#f2d6e8');
    px(ctx, 18, 27, 12, 2, '#eac7de');
    px(ctx, 20, 28, 8, 1, '#e2bdd5');
    // Subtle violet blush
    px(ctx, 17, 21, 3, 2, 'rgba(214,76,255,0.24)');
    px(ctx, 28, 21, 3, 2, 'rgba(214,76,255,0.24)');

    // Beauty mark under right eye
    px(ctx, 29, 22, 1, 1, '#2b1433');

    // Flowing bangs + silver highlight streak
    px(ctx, 11, 7, 26, 6, '#5c1a8c');
    px(ctx, 10, 10, 9, 8, '#7a25ba');
    px(ctx, 13, 15, 4, 8, '#9a3be0');
    px(ctx, 28, 9, 10, 11, '#5c1a8c');
    px(ctx, 16, 8, 10, 2, '#e2eef8'); // silver streak
    px(ctx, 18, 10, 5, 3, '#c8d6eb');
    px(ctx, 26, 10, 5, 2, '#d64cff');

    // Sharp arched brows
    px(ctx, 17, 16, 5, 1, '#310d47');
    px(ctx, 26, 16, 5, 1, '#310d47');

    // Luminous cyan corsair eyes
    px(ctx, 16, 18, 6, 1, '#12051c');
    px(ctx, 17, 19, 5, 2, '#f4fcff');
    px(ctx, 19, 19, 2, 2, '#34e8ff');
    px(ctx, 19, 19, 1, 1, '#083a4a');
    px(ctx, 20, 19, 1, 1, '#ffffff');

    px(ctx, 26, 18, 6, 1, '#12051c');
    px(ctx, 26, 19, 5, 2, '#f4fcff');
    px(ctx, 27, 19, 2, 2, '#34e8ff');
    px(ctx, 28, 19, 1, 1, '#083a4a');
    px(ctx, 27, 19, 1, 1, '#ffffff');

    // Nose
    px(ctx, 24, 21, 1, 2, '#c89eb8');
    px(ctx, 23, 23, 2, 1, '#ba8faa');

    // Deep plum-violet glossy lips
    px(ctx, 21, 25, 6, 2, '#a8227a');
    px(ctx, 22, 25, 4, 1, '#e852b5');
    px(ctx, 23, 25, 2, 1, '#ffb8e8');

    // Glowing star earring
    px(ctx, 33, 22, 2, 2, '#5ef2ff');
    px(ctx, 33, 24, 1, 3, '#d64cff');
  }

  const DRAWERS = {
    bruno: drawBruno,
    tough_cigar_1: drawBruno,
    scarlett: drawScarlett,
    glam_woman_1: drawScarlett,
    rex: drawRex,
    tough_cigar_2: drawRex,
    nyx: drawNyx,
    glam_woman_2: drawNyx
  };

  function getPortraitUrl(idOrArchetype) {
    const key = String(idOrArchetype || 'bruno');
    if (portraitCache.has(key)) return portraitCache.get(key);
    const drawFn = DRAWERS[key] || drawBruno;

    // Draw on crisp 48×48 pixel grid, then upscale 2× to 96×96 with nearest-neighbor
    const base = makeCanvas(48, 48);
    drawFn(base.ctx);
    const out = makeCanvas(96, 96);
    out.ctx.drawImage(base.c, 0, 0, 96, 96);

    const url = out.c.toDataURL('image/png');
    portraitCache.set(key, url);
    return url;
  }

  root.KosmoNpcs = {
    CRED,
    CREDIT_LOGO_SVG,
    getPortraitUrl
  };
})(typeof window !== 'undefined' ? window : globalThis);
