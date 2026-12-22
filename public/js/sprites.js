(function () {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function textureFromPixelGrid(grid, palette, scale = 1) {
    const h = grid.length;
    const w = grid[0].length;
    const canvas = makeCanvas(w * scale, h * scale);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    const tex = PIXI.Texture.from(canvas);
    if (tex.source) tex.source.scaleMode = 'nearest';
    return tex;
  }

  function createGlowTexture(size = 96) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.58, 'rgba(255,255,255,0.28)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = PIXI.Texture.from(canvas);
    if (tex.source) {
      tex.source.scaleMode = 'linear';
      if (tex.source.style && tex.source.style.update) tex.source.style.update();
    }
    return tex;
  }

  function createRingTexture(size = 64) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.stroke();
    const tex = PIXI.Texture.from(canvas);
    if (tex.source) {
      tex.source.scaleMode = 'linear';
      if (tex.source.style && tex.source.style.update) tex.source.style.update();
    }
    return tex;
  }

  function createNebulaBubbleTexture(size = 128) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const r = size / 2 - 4;

    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.clip();

    // Base deep cosmic translucent sphere
    const base = ctx.createRadialGradient(c, c, r * 0.1, c, c, r);
    base.addColorStop(0, 'rgba(62, 24, 130, 0.14)');
    base.addColorStop(0.65, 'rgba(108, 45, 205, 0.28)');
    base.addColorStop(0.9, 'rgba(94, 242, 255, 0.48)');
    base.addColorStop(1, 'rgba(224, 86, 253, 0.72)');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Swirling nebula clouds inside the bubble
    const clouds = [
      { x: c - r * 0.32, y: c - r * 0.26, rad: r * 0.62, col: 'rgba(224, 86, 253, 0.52)' },
      { x: c + r * 0.34, y: c + r * 0.22, rad: r * 0.66, col: 'rgba(62, 232, 255, 0.48)' },
      { x: c + r * 0.18, y: c - r * 0.36, rad: r * 0.5, col: 'rgba(130, 88, 255, 0.46)' },
      { x: c - r * 0.24, y: c + r * 0.36, rad: r * 0.52, col: 'rgba(255, 118, 214, 0.36)' }
    ];
    for (const cl of clouds) {
      const g = ctx.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.rad);
      g.addColorStop(0, cl.col);
      g.addColorStop(0.6, cl.col.replace(/[\d.]+\)$/, '0.14)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    // Crisp pixel stardust flecks suspended inside the nebula bubble
    const specks = [
      [0.25, 0.32], [0.72, 0.26], [0.64, 0.70], [0.34, 0.68],
      [0.52, 0.22], [0.22, 0.52], [0.78, 0.48], [0.46, 0.78]
    ];
    for (let i = 0; i < specks.length; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(94,242,255,0.85)';
      ctx.fillRect(Math.round(specks[i][0] * size), Math.round(specks[i][1] * size), 2, 2);
    }

    ctx.restore();

    // Iridescent outer membrane rim
    const rim = ctx.createLinearGradient(0, 0, size, size);
    rim.addColorStop(0, 'rgba(94, 242, 255, 0.92)');
    rim.addColorStop(0.5, 'rgba(224, 86, 253, 0.88)');
    rim.addColorStop(1, 'rgba(125, 255, 190, 0.85)');
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(c, c, r - 0.5, 0, Math.PI * 2);
    ctx.stroke();

    const tex = PIXI.Texture.from(canvas);
    if (tex.source) {
      tex.source.scaleMode = 'linear';
      if (tex.source.style && tex.source.style.update) tex.source.style.update();
    }
    return tex;
  }

  function createNebulaSwirlTexture(size = 128) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const r = size / 2 - 6;

    // Two opposing luminous cosmic arcs that counter-rotate around the bubble
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(94, 242, 255, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, r, -0.6, 0.9);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 86, 253, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, r - 3, Math.PI - 0.5, Math.PI + 1.0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c, c, r - 8, 1.5, 2.3);
    ctx.stroke();

    const tex = PIXI.Texture.from(canvas);
    if (tex.source) {
      tex.source.scaleMode = 'linear';
      if (tex.source.style && tex.source.style.update) tex.source.style.update();
    }
    return tex;
  }

  function createPixelTexture(size = 4) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    const tex = PIXI.Texture.from(canvas);
    if (tex.source) tex.source.scaleMode = 'nearest';
    return tex;
  }

  // Ship facing RIGHT (+X)
  const SHIP_GRID = [
    '....AA............',
    '...ACCA...........',
    '..ACCHHA..........',
    '..AHHGGHA.........',
    '.EEHGGGGHAA.......',
    '.EEHHGGGGGHHAA....',
    '..AHHGGGGCCGGHHA..',
    '.BBHHGGGGCCCGGBHA.',
    '.BBHHGGGCCCCCGGHH.',
    '.BBHHGGGGCCCGGBHA.',
    '..AHHGGGGCCGGHHA..',
    '.EEHHGGGGGHHAA....',
    '.EEHGGGGHAA.......',
    '..AHHGGHA.........',
    '..ACCHHA..........',
    '...ACCA...........',
    '....AA............'
  ];

  // Three crisp pixel-art crystal shapes
  const MINERAL_GRIDS = [
    [
      '....OO......',
      '...OSSO.....',
      '..OSBBBO....',
      '.OOBBBBBO...',
      '.OBBBHBBOO..',
      'OOBBHHBBBSO.',
      'OBBHHBBBBBO.',
      'OBBBBBBBBOO.',
      '.OBBBBBBBO..',
      '..OOBBBBO...',
      '...OOBBO....',
      '.....OO.....'
    ],
    [
      '.....OO.....',
      '....OSSO....',
      '...OSHBBO...',
      '..OSHHBBBO..',
      '.OOBHBBBBBO.',
      'OOBBBBBBBBOO',
      'OBBBBHHBBBBO',
      '.OBBBHBBBBO.',
      '..OBBBBBBO..',
      '...OOBBBO...',
      '....OOBO....',
      '.....OO.....'
    ],
    [
      '...OO..OO...',
      '..OSSOOSBO..',
      '.OSHBBOHBBO.',
      '.OBHBBBBBBBO',
      'OOBBBBBBBBBO',
      'OBBBHHBBBBBO',
      'OBBHHBBBBBBO',
      '.OBBBBBBBBO.',
      '..OBBBBBBO..',
      '...OOBBBO...',
      '....OOBO....',
      '.....OO.....'
    ]
  ];

  // Three jagged cratered pixel-art asteroids
  const ASTEROID_GRIDS = [
    [
      '......OOOOOO........',
      '....OORRRRRROO......',
      '...ORRLRRRRRRRO.....',
      '..ORRLLRRDDRRRRO....',
      '.ORRLLRRDDDDRRRRO...',
      '.ORRRRRRDDRRRRRRRO..',
      'ORRRRRRRRRRRRRRDRRO.',
      'ORRDDRRRRRRRRRDDRRO.',
      'ORRDRRRRRRRRRRDRRRO.',
      'ORRRRRRRRRRRRRRRRRO.',
      'ORRRRRRRLRRRRRRRRRO.',
      'ORRRRRRLLRRRRRRDDRO.',
      '.ORRRRRRRRRRRRDDDRO.',
      '.ORRRDDDRRRRRRDDRO..',
      '..ORRDDDRRRRRRRRO...',
      '..ORRRRRRRRRRRRO....',
      '...OORRRRRRRRRO.....',
      '.....OORRRRRRO......',
      '.......OOOOOO.......'
    ],
    [
      '.......OOOOO........',
      '.....OORRRRROO......',
      '...OORRLLRRRRRO.....',
      '..ORRLLLRRRRRRRO....',
      '.ORRRRRRRRRDDDRRO...',
      'ORRRRRRRRRDDDRRRRO..',
      'ORRDDRRRRRRRRRRRRO..',
      'ORRDDRRRRRRRRRRRRRO.',
      'ORRRRRRRLLRRRRRRRRO.',
      'ORRRRRRRLLRRRRRRRRO.',
      'ORRRRRRRRRRRRDDDRRO.',
      '.ORRRRRRRRRRRDDDRRO.',
      '.ORRRDDRRRRRRRRRRO..',
      '..ORRDDRRRRRRRRRO...',
      '...ORRRRRRRRRRRO....',
      '....OORRRRRRROO.....',
      '......OOOOOOO.......'
    ],
    [
      '.....OOOOOOO........',
      '...OORRLRRRROO......',
      '..ORRLLLRRRRRRO.....',
      '.ORRLLRRRRDDDRRO....',
      '.ORRRRRRRDDDRRRRO...',
      'ORRRRRRRRRRRRRRRRO..',
      'ORRRRRRRRRRRRRDRRRO.',
      'ORRDDRRRRRRRRDDRRRO.',
      'ORRDDRRRRRRRRRRRRRO.',
      'ORRRRRRRRRRRRRRRRRO.',
      'ORRRRRRLLRRRRRRRRRO.',
      '.ORRRRRLLRRRRRDDRO..',
      '.ORRRRRRRRRRRDDDRO..',
      '..ORRRDDRRRRRRRRO...',
      '...OORRRRRRRRRRO....',
      '.....OORRRRRROO.....',
      '.......OOOOOO.......'
    ]
  ];

  const STAR_DOT_GRID = [
    'WW',
    'WW'
  ];

  const STAR_CROSS_GRID = [
    '..S..',
    '..W..',
    'SWWWS',
    '..W..',
    '..S..'
  ];

  const STAR_DIAMOND_GRID = [
    '...D...',
    '...S...',
    '..SWS..',
    'DSWWWSD',
    '..SWS..',
    '...S...',
    '...D...'
  ];

  function shadeHex(hex, factor) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function createSpriteAtlas(CONFIG) {
    const atlas = {
      glow: createGlowTexture(96),
      ring: createRingTexture(64),
      nebulaBubble: createNebulaBubbleTexture(128),
      nebulaSwirl: createNebulaSwirlTexture(128),
      pixel: createPixelTexture(4),
      stars: {
        dot: textureFromPixelGrid(STAR_DOT_GRID, { W: '#ffffff' }, 1),
        cross: textureFromPixelGrid(STAR_CROSS_GRID, { W: '#ffffff', S: 'rgba(255,255,255,0.55)' }, 1),
        diamond: textureFromPixelGrid(STAR_DIAMOND_GRID, {
          W: '#ffffff',
          S: 'rgba(255,255,255,0.72)',
          D: 'rgba(255,255,255,0.32)'
        }, 1)
      },
      ships: {},
      minerals: {},
      asteroids: []
    };

    for (const c of CONFIG.SHIP.COLORS) {
      atlas.ships[c.id] = textureFromPixelGrid(SHIP_GRID, {
        A: '#0b0e17',
        G: '#cfd8e8',
        H: c.hex,
        B: shadeHex(c.hex, 0.58),
        C: '#6ef3ff',
        E: '#ffb84d'
      }, 2);
    }

    for (const m of Object.values(CONFIG.MINERALS)) {
      atlas.minerals[m.id] = MINERAL_GRIDS.map((grid) =>
        textureFromPixelGrid(grid, {
          O: shadeHex(m.color, 0.3),
          B: m.color,
          H: m.highlight,
          S: '#ffffff'
        }, 2)
      );
    }

    atlas.asteroids = ASTEROID_GRIDS.map((grid) =>
      textureFromPixelGrid(grid, {
        O: '#151822',
        D: '#2a3040',
        R: '#4a5266',
        L: '#7a849c'
      }, 2)
    );

    return atlas;
  }

  window.KosmoSprites = { createSpriteAtlas };
})();
