(function () {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function canvasFromPixelGrid(grid, palette, scale = 1) {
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
    return canvas;
  }

  function textureFromPixelGrid(grid, palette, scale = 1) {
    const canvas = canvasFromPixelGrid(grid, palette, scale);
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

  // Ship facing RIGHT (+X) — starter Scout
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

  // Distinct Solo ship class pixel grids (facing RIGHT +X)
  const SHIP_CLASS_GRIDS = {
    scout: SHIP_GRID,
    interceptor: [
      '..AA................',
      '.ABHA...............',
      '..AHHAA.............',
      '...ABHHAA...........',
      '..EEHGGHHAAA........',
      '.EEHHHGGGGGHHAAA....',
      '..AABHGGGGCCGGHHAAA.',
      '.BBHHGGGGCCCCGGHHGHA',
      '.BBHHGGGGCCCCGGHHGHA',
      '..AABHGGGGCCGGHHAAA.',
      '.EEHHHGGGGGHHAAA....',
      '..EEHGGHHAAA........',
      '...ABHHAA...........',
      '..AHHAA.............',
      '.ABHA...............',
      '..AA................'
    ],
    vanguard: [
      '..AAAAAA.....AAA....',
      '.ABHHHHA...AACCA....',
      '.ABHHHHHA.AHHGGA....',
      '..ABBBHHAAHHGGHAA...',
      '.EEHHGGGGGGGGGGHHA..',
      '.EEHHGGGGGGCCCGGHHA.',
      'AABBHGGGGGGCCCCGGHHA',
      'ABBBHGGGGGGCCCCCGGHA',
      'AABBHGGGGGGCCCCGGHHA',
      '.EEHHGGGGGGCCCGGHHA.',
      '.EEHHGGGGGGGGGGHHA..',
      '..ABBBHHAAHHGGHAA...',
      '.ABHHHHHA.AHHGGA....',
      '.ABHHHHA...AACCA....',
      '..AAAAAA.....AAA....'
    ],
    titan_cruiser: [
      '.....AAAAAA.........',
      '...AACCCCCCA........',
      '..AHHGGGGGHHAA......',
      '.ABBHGGGGGGGHHAAA...',
      '.ABBHHGGGGGGGGGHHA..',
      'EEBBHHGGGGGCCCCGGHAA',
      'EEBHHHGGGGCCCCCCGHHA',
      'AABHHHGGGGCCCCCCCGHA',
      'AABHHHGGGGCCCCCCCGHA',
      'EEBHHHGGGGCCCCCCGHHA',
      'EEBBHHGGGGGCCCCGGHAA',
      '.ABBHHGGGGGGGGGHHA..',
      '.ABBHGGGGGGGHHAAA...',
      '..AHHGGGGGHHAA......',
      '...AACCCCCCA........',
      '.....AAAAAA.........'
    ],
    singularity: [
      '..AA......AAAAAA......',
      '.ACCA...AACCCCCCA.....',
      '.AHHHA.AHHGGGGGHHAA...',
      '..ABHHAABBHGGGGGGHHA..',
      '..AABHHBBHHGGCCGGGHHAA',
      '.EEBBHHGGGGBCCCCBGGHHA',
      'EEBHHGGGGGCCCCCCCGGBHA',
      'EEBHHGGGGGCCWWWWCCGGHA',
      'AABHHGGGGGCCWWWWCCGGHA',
      'EEBHHGGGGGCCWWWWCCGGHA',
      'EEBHHGGGGGCCCCCCCGGBHA',
      '.EEBBHHGGGGBCCCCBGGHHA',
      '..AABHHBBHHGGCCGGGHHAA',
      '..ABHHAABBHGGGGGGHHA..',
      '.AHHHA.AHHGGGGGHHAA...',
      '.ACCA...AACCCCCCA.....',
      '..AA......AAAAAA......'
    ]
  };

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

  // ISS-style Space Station (top-down pixel art with solar wings & central docking ring)
  function createStationTexture() {
    const w = 160;
    const h = 112;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, rw, rh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, rw, rh);
    };

    // Main horizontal backbone truss
    px(18, 52, 124, 8, '#3d4c66');
    px(18, 54, 124, 4, '#7d92b3');
    for (let x = 22; x < 138; x += 10) {
      px(x, 51, 2, 10, '#b9cceb');
    }

    // Twin solar array wing pairs (top & bottom, left & right)
    const wingXs = [22, 46, 98, 122];
    for (const wx of wingXs) {
      // Top wing
      px(wx, 10, 16, 40, '#182438');
      px(wx + 1, 11, 14, 38, '#1d568f');
      for (let gy = 14; gy < 48; gy += 6) {
        px(wx + 1, gy, 14, 2, '#3a8ad1');
      }
      px(wx + 7, 11, 2, 38, '#d9a441');
      px(wx + 6, 48, 4, 4, '#6d7e99');

      // Bottom wing
      px(wx, 62, 16, 40, '#182438');
      px(wx + 1, 63, 14, 38, '#1d568f');
      for (let gy = 66; gy < 100; gy += 6) {
        px(wx + 1, gy, 14, 2, '#3a8ad1');
      }
      px(wx + 7, 63, 2, 38, '#d9a441');
      px(wx + 6, 60, 4, 4, '#6d7e99');
    }

    // Radiator fins near center
    px(66, 26, 6, 24, '#cbd6e6');
    px(88, 26, 6, 24, '#cbd6e6');
    px(66, 62, 6, 24, '#cbd6e6');
    px(88, 62, 6, 24, '#cbd6e6');

    // Vertical pressurized habitat spine
    px(70, 32, 20, 48, '#283447');
    px(72, 34, 16, 44, '#aebdd4');
    px(74, 34, 4, 44, '#e3ecfa');
    px(70, 42, 20, 3, '#4c5d78');
    px(70, 67, 20, 3, '#4c5d78');

    // Central docking hub octagon
    px(62, 42, 36, 28, '#1b2436');
    px(64, 44, 32, 24, '#92a5c4');
    px(66, 46, 28, 20, '#d8e3f5');
    px(70, 48, 20, 16, '#23324a');
    // Glowing cyan airlock core
    px(74, 50, 12, 12, '#3de6ff');
    px(77, 53, 6, 6, '#e8ffff');

    // Blinking nav beacons
    px(20, 54, 4, 4, '#ff5268');
    px(136, 54, 4, 4, '#3de68c');
    px(78, 30, 4, 4, '#ffd23f');
    px(78, 78, 4, 4, '#ffd23f');

    const tex = PIXI.Texture.from(canvas);
    if (tex.source) tex.source.scaleMode = 'nearest';
    return tex;
  }

  function createPortalSwirlTexture(size = 128) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const r = size / 2 - 4;

    const grad = ctx.createRadialGradient(c, c, 4, c, c, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.28, 'rgba(205,245,255,0.72)');
    grad.addColorStop(0.62, 'rgba(180,220,255,0.34)');
    grad.addColorStop(1, 'rgba(120,180,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const start = (i * Math.PI) / 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c, c, r * 0.72, start, start + 0.95);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(c, c, r * 0.44, start + 0.5, start + 1.45);
      ctx.stroke();
    }

    const tex = PIXI.Texture.from(canvas);
    if (tex.source) {
      tex.source.scaleMode = 'linear';
      if (tex.source.style && tex.source.style.update) tex.source.style.update();
    }
    return tex;
  }

  // Non-spaceship alien / construct enemy pixel grids (distinct from player ships)
  const ENEMY_GRIDS = {
    harvester_beetle: [
      '....AA....AA....',
      '...ABBA..ABBA...',
      '..ABCCBAABCCBA..',
      '.A.ABBBBBBBBA.A.',
      'A..ABBDHHDDBBA..',
      '...ABBHGGHBBBA..',
      '..AABBBBBBBBAA..',
      '.A.ABBBBBBBBA.A.',
      '...ABBDHHDDBBA..',
      '..AABBBCCBBBAA..',
      '...ABBA..ABBA...',
      '....AA....AA....'
    ],
    patrol_orb: [
      '.....AAAAAA.....',
      '...AABBBBBAAA...',
      '..ABBBCCCCBBBA..',
      '.ABBCCGGGGCCBBA.',
      '.ABBCGWEEWGCBBA.',
      'AABBCGEEEEGCBBAA',
      'AABBCGEEEEGCBBAA',
      '.ABBCGWEEWGCBBA.',
      '.ABBCCGGGGCCBBA.',
      '..ABBBCCCCBBBA..',
      '...AABBBBBAAA...',
      '.....AAAAAA.....'
    ],
    circuit_mite: [
      'A..A..AAAA..A..A',
      '.AA.AABBBBAA.AA.',
      '..AABBCGGCBBA...',
      '..ABBCGGGGCBBA..',
      'AAABBGWWWWGBBAAA',
      '..ABBCGGGGCBBA..',
      '.AABBCGGGGCBBA..',
      'A..AABBBBBAA..A.',
      '....A.AAAA.A....'
    ],
    turret_crawler: [
      '....AAA..AAA....',
      '..AABBBCCBBBAA..',
      '.ABBBCCCCCCBBBA.',
      'AABBCGGGGGGCCBAA',
      'ABBCGWWEEWWGCBBA',
      'ABBCGEEEEEEGCBBA',
      'ABBCGWWEEWWGCBBA',
      'AABBCGGGGGGCCBAA',
      '.ABBBCCCCCCBBBA.',
      '..AABBBCCBBBAA..',
      '....AAA..AAA....'
    ],
    titan_sentinel: [
      '.......AA.......',
      '......AGGA......',
      '.....ACWWCA.....',
      '..AA.ABGGBA.AA..',
      '.AGGABBGGBBAGG..',
      'ACWWBBBBBBBBWWCA',
      'ABGGBBCWWCBBGGBA',
      'ACWWBBBBBBBBWWCA',
      '.AGGABBGGBBAGG..',
      '..AA.ABGGBA.AA..',
      '.....ACWWCA.....',
      '......AGGA......',
      '.......AA.......'
    ],
    void_wraith: [
      '...A...AA...A...',
      '..ABA.AGGA.ABA..',
      '.ABBBAACWWABBA..',
      'AABBBGGWWGGBBBAA',
      '.ABBCGWWWWGCBBA.',
      '..ABBGEEEEGBBA..',
      '...ABCGWWGCBA...',
      '..AB.ABGGBA.BA..',
      '.A...A.AA.A...A.',
      '.......AA.......'
    ]
  };

  const DROP_GRIDS = {
    rust_scrap: [
      '..AAA..AAA..',
      '.ABBBAAABBA.',
      'ABBHBBBBHBBA',
      'ABBBBBBBBBBA',
      '.ABBHHBBBBA.',
      '..AABBBBAA..',
      '...AAAAAA...'
    ],
    circuit_core: [
      '.AA.AA.AA.',
      'AABBBBBAAA',
      '.ABHWWBHA.',
      'ABBWGGWBBA',
      '.ABHWWBHA.',
      'AABBBBBAAA',
      '.AA.AA.AA.'
    ],
    aegis_alloy: [
      '....AAAA....',
      '..AABBBBAA..',
      '.ABBHHBBBBA.',
      'ABBWWWWWWBBA',
      'ABBBBBBBBBBA',
      '.ABBBBBBBBA.',
      '..AABBBBAA..',
      '....AAAA....'
    ],
    void_crystal: [
      '....AAAA....',
      '...ABWWBA...',
      '..ABWGGWBA..',
      '.ABWGWWGWBA.',
      '..ABWGGWBA..',
      '...ABWWBA...',
      '....AAAA....'
    ],
    quantum_cell: [
      '..AAAAAAAA..',
      '.ABGGGGGGBA.',
      'ABGGWWWWGGBA',
      'ABGWWWWWWGBA',
      'ABGGWWWWGGBA',
      '.ABGGGGGGBA.',
      '..AAAAAAAA..'
    ]
  };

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
      shipClasses: {},
      shipPreviewUrls: {},
      minerals: {},
      asteroids: [],
      station: createStationTexture(),
      portalSwirl: createPortalSwirlTexture(128),
      enemies: {},
      enemyBlades: {},
      drops: {},
      anomalies: {}
    };

    const ANOMALY_GRIDS = {
      prismatic_comet: [
        '.....AAAA.....',
        '...AACWWCAA...',
        '..ACWBBBBWCA..',
        '.ACWBBWWBBWCA.',
        'ACWBBBBBBBBWCA',
        'ACWBBGWWGBBWCA',
        '.ACWBBBBBBWCA.',
        '..ACWBBBBWCA..',
        '...AACWWCAA...',
        '.....AAAA.....'
      ],
      supply_cache: [
        '..AAAAAAAAAA..',
        '.ABBBBBBBBBBA.',
        'ABBYYWWWWYYBBA',
        'ABBYWWWWWWYBBA',
        'ABBCCCCCCCCBBA',
        'ABBYWWWWWWYBBA',
        'ABBYYWWWWYYBBA',
        '.ABBBBBBBBBBA.',
        '..AAAAAAAAAA..'
      ],
      loot_raider: [
        '....AAAAAA....',
        '..AAYYYYYYAA..',
        '.AYYWWGGWWYYA.',
        'AAYGGWWWWGGYAA',
        '.AYYWWCCWWYYA.',
        '..AAYYYYYYAA..',
        '...A..AA..A...'
      ]
    };
    const anomalyPalettes = {
      prismatic_comet: { A: '#071b26', B: '#2799c4', C: '#5ef2ff', G: '#d64cff', W: '#ffffff' },
      supply_cache: { A: '#1f1506', B: '#5c6b85', Y: '#ffd23f', C: '#3de68c', W: '#fff8d4' },
      loot_raider: { A: '#241404', Y: '#ffbd2e', G: '#d47c0f', C: '#5ef2ff', W: '#ffffff' }
    };
    for (const [id, grid] of Object.entries(ANOMALY_GRIDS)) {
      atlas.anomalies[id] = textureFromPixelGrid(grid, anomalyPalettes[id], 3);
    }

    const enemyPalettes = {
      harvester_beetle: { A: '#1a0f08', B: '#b8682e', C: '#ffad5e', D: '#6b3614', G: '#ffd23f', H: '#fff0a8' },
      patrol_orb: { A: '#12080d', B: '#5c6b85', C: '#95a7c7', G: '#ff3b5c', E: '#ff96a8', W: '#ffffff' },
      circuit_mite: { A: '#1c0609', B: '#801c28', C: '#ff3b4e', G: '#ff8a96', W: '#ffe8ec' },
      turret_crawler: { A: '#190b08', B: '#6e2a1b', C: '#ff6f42', G: '#ffb07d', E: '#ff2f47', W: '#fff2cc' },
      titan_sentinel: { A: '#071324', B: '#2f6aa8', C: '#5eb8ff', G: '#b8e8ff', W: '#ffffff' },
      void_wraith: { A: '#0f0419', B: '#641c9c', C: '#b83dff', G: '#d64cff', E: '#5ef2ff', W: '#ffffff' }
    };

    for (const [id, grid] of Object.entries(ENEMY_GRIDS)) {
      atlas.enemies[id] = textureFromPixelGrid(grid, enemyPalettes[id], 3);
    }

    const dropPalettes = {
      rust_scrap: { A: '#211209', B: '#d99259', H: '#ffcaa0' },
      circuit_core: { A: '#24070b', B: '#b82534', H: '#ff5268', G: '#ffd23f', W: '#ffffff' },
      aegis_alloy: { A: '#0d1b2b', B: '#4e91cc', H: '#8fd2ff', W: '#ffffff' },
      void_crystal: { A: '#1a0629', B: '#9428c7', G: '#df6bff', W: '#ffffff' },
      quantum_cell: { A: '#071f26', B: '#219ab5', G: '#5ef2ff', W: '#ffffff' }
    };

    for (const [id, grid] of Object.entries(DROP_GRIDS)) {
      atlas.drops[id] = textureFromPixelGrid(grid, dropPalettes[id], 2);
    }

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

    for (const [shipId, grid] of Object.entries(SHIP_CLASS_GRIDS)) {
      atlas.shipClasses[shipId] = {};
      atlas.shipPreviewUrls[shipId] = {};
      for (const c of CONFIG.SHIP.COLORS) {
        const pal = {
          A: '#0b0e17',
          G: '#cfd8e8',
          H: c.hex,
          B: shadeHex(c.hex, 0.58),
          C: shipId === 'singularity' ? '#d64cff' : '#6ef3ff',
          W: '#ffffff',
          E: shipId === 'singularity' ? '#5ef2ff' : '#ffb84d'
        };
        const canvas = canvasFromPixelGrid(grid, pal, 2);
        const tex = PIXI.Texture.from(canvas);
        if (tex.source) tex.source.scaleMode = 'nearest';
        atlas.shipClasses[shipId][c.id] = tex;
        try {
          atlas.shipPreviewUrls[shipId][c.id] = canvas.toDataURL('image/png');
        } catch (_) {
          atlas.shipPreviewUrls[shipId][c.id] = '';
        }
      }
    }

    // Reserve entries & Hangar preview URLs for custom PNG ships (loaded asynchronously via loadCustomSprites)
    const spShips = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS) || {};
    for (const ship of Object.values(spShips)) {
      if (!ship.spriteUrl) continue;
      atlas.shipClasses[ship.id] = {};
      atlas.shipPreviewUrls[ship.id] = {};
      for (const c of CONFIG.SHIP.COLORS) {
        atlas.shipClasses[ship.id][c.id] = atlas.ships[c.id];
        atlas.shipPreviewUrls[ship.id][c.id] = ship.spriteUrl;
      }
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

  async function loadCustomSprites(atlas, CONFIG) {
    const spShips = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.SHIPS) || {};
    const spEnemies = (CONFIG.SINGLEPLAYER && CONFIG.SINGLEPLAYER.ENEMIES) || {};
    const jobs = [];

    const loadPng = (url, onTex) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const tex = PIXI.Texture.from(img);
          if (tex.source) {
            tex.source.scaleMode = 'linear';
            if (tex.source.style && tex.source.style.update) tex.source.style.update();
          }
          onTex(tex);
        } catch (_) {
          // keep fallback texture
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = url;
    });

    for (const ship of Object.values(spShips)) {
      if (!ship.spriteUrl) continue;
      jobs.push(loadPng(ship.spriteUrl, (tex) => {
        if (!atlas.shipClasses[ship.id]) atlas.shipClasses[ship.id] = {};
        for (const c of CONFIG.SHIP.COLORS) {
          atlas.shipClasses[ship.id][c.id] = tex;
        }
      }));
    }

    for (const enemy of Object.values(spEnemies)) {
      if (enemy.spriteUrl) {
        jobs.push(loadPng(enemy.spriteUrl, (tex) => {
          atlas.enemies[enemy.id] = tex;
        }));
      }
      if (enemy.bladeSpriteUrl) {
        jobs.push(loadPng(enemy.bladeSpriteUrl, (tex) => {
          atlas.enemyBlades[enemy.id] = tex;
        }));
      }
    }

    await Promise.all(jobs);
  }

  window.KosmoSprites = { createSpriteAtlas, loadCustomSprites };
})();
