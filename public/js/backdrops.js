(function () {
  const SIZE = 2048;
  const cache = new Map();

  function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeCanvas(w = SIZE, h = SIZE) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function addBgStars(ctx, rand, count, palette, sizeRange = [1, 2.6], alphaRange = [0.22, 0.85]) {
    for (let i = 0; i < count; i++) {
      const x = rand() * SIZE;
      const y = rand() * SIZE;
      const r = sizeRange[0] + rand() * (sizeRange[1] - sizeRange[0]);
      ctx.globalAlpha = alphaRange[0] + rand() * (alphaRange[1] - alphaRange[0]);
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawNebulaCloud(ctx, x, y, rad, rgbaInner, rgbaMid) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, rgbaInner);
    g.addColorStop(0.45, rgbaMid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCopperJupiter() {
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(1019);

    ctx.fillStyle = '#060408';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Warm copper / amber nebulae
    drawNebulaCloud(ctx, 560, 620, 760, 'rgba(224,122,61,0.22)', 'rgba(130,54,20,0.08)');
    drawNebulaCloud(ctx, 1520, 1480, 700, 'rgba(180,82,42,0.18)', 'rgba(72,28,16,0.06)');
    drawNebulaCloud(ctx, 1420, 460, 520, 'rgba(255,172,96,0.12)', 'rgba(120,48,20,0.04)');

    addBgStars(ctx, rand, 460, ['#fff4e6', '#ffcfb0', '#ffe2c2', '#d4a682', '#ffffff']);

    // Subtle diagonal planetary dust ring (back half)
    const px = 1140;
    const py = 1040;
    const pr = 520;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.26);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * (1.42 + i * 0.085), pr * (0.24 + i * 0.015), 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(228,148,92,0.18)' : 'rgba(170,88,42,0.14)';
      ctx.lineWidth = 10 - i;
      ctx.stroke();
    }
    ctx.restore();

    // Coppery Jupiter atmospheric outer halo
    drawNebulaCloud(ctx, px - 60, py - 50, pr * 1.48, 'rgba(255,150,82,0.26)', 'rgba(145,62,28,0.08)');

    // Planet sphere clipped
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.clip();

    const baseGrad = ctx.createLinearGradient(px, py - pr, px, py + pr);
    baseGrad.addColorStop(0, '#4f2414');
    baseGrad.addColorStop(0.2, '#a8522b');
    baseGrad.addColorStop(0.42, '#e2884b');
    baseGrad.addColorStop(0.62, '#c86836');
    baseGrad.addColorStop(0.84, '#7d3a1f');
    baseGrad.addColorStop(1, '#3b180e');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

    // Turbulent horizontal gas bands
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.18);
    const bandColors = [
      'rgba(255,204,150,0.42)',
      'rgba(182,78,38,0.52)',
      'rgba(235,142,84,0.46)',
      'rgba(98,38,18,0.54)',
      'rgba(255,178,118,0.34)',
      'rgba(146,56,28,0.48)'
    ];
    for (let y = -pr - 40; y < pr + 40; y += 22) {
      const h = 14 + rand() * 32;
      ctx.fillStyle = bandColors[Math.floor(rand() * bandColors.length)];
      ctx.beginPath();
      ctx.moveTo(-pr * 1.4, y);
      for (let x = -pr * 1.4; x <= pr * 1.4; x += 90) {
        const wave = Math.sin(x * 0.008 + y * 0.07) * (8 + rand() * 12);
        ctx.lineTo(x, y + wave);
      }
      ctx.lineTo(pr * 1.4, y + h);
      for (let x = pr * 1.4; x >= -pr * 1.4; x -= 90) {
        const wave = Math.cos(x * 0.007 - y * 0.05) * (8 + rand() * 12);
        ctx.lineTo(x, y + h + wave);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Fine streaks
    for (let i = 0; i < 65; i++) {
      const sy = -pr + rand() * pr * 2;
      const sx = -pr + rand() * pr * 1.6;
      const sw = 80 + rand() * 260;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(255,222,184,0.16)' : 'rgba(60,20,10,0.22)';
      ctx.fillRect(sx, sy, sw, 2 + rand() * 4);
    }

    // Great Copper Storm Eye
    const ex = -125;
    const ey = 115;
    const eyeGrad = ctx.createRadialGradient(ex, ey, 8, ex, ey, 118);
    eyeGrad.addColorStop(0, '#ffd4a6');
    eyeGrad.addColorStop(0.28, '#e36434');
    eyeGrad.addColorStop(0.62, '#9e3319');
    eyeGrad.addColorStop(0.86, 'rgba(255,180,122,0.5)');
    eyeGrad.addColorStop(1, 'rgba(110,36,16,0)');
    ctx.fillStyle = eyeGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 128, 72, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Inner swirl arcs inside the storm
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(ex, ey, 24 * i, 13 * i, 0.05, i * 0.7, i * 0.7 + 4.3);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,228,196,0.4)' : 'rgba(92,24,10,0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();

    // Dramatic crescent terminator shadow & copper sunlit rim
    const shadow = ctx.createRadialGradient(px - 220, py - 210, pr * 0.28, px + 140, py + 160, pr * 1.32);
    shadow.addColorStop(0, 'rgba(255,212,168,0.22)');
    shadow.addColorStop(0.45, 'rgba(0,0,0,0.08)');
    shadow.addColorStop(0.76, 'rgba(10,4,4,0.68)');
    shadow.addColorStop(1, 'rgba(4,2,4,0.92)');
    ctx.fillStyle = shadow;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    ctx.restore();

    // Front half of dust ring
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.26);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * (1.42 + i * 0.085), pr * (0.24 + i * 0.015), 0, 0, Math.PI);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(244,166,104,0.24)' : 'rgba(190,98,48,0.16)';
      ctx.lineWidth = 10 - i;
      ctx.stroke();
    }
    ctx.restore();

    // Two tiny copper-lit moons
    const moons = [
      { x: 420, y: 1380, r: 44, col: '#b8724b' },
      { x: 1710, y: 540, r: 28, col: '#d49a6a' }
    ];
    for (const m of moons) {
      drawNebulaCloud(ctx, m.x, m.y, m.r * 2.1, 'rgba(255,156,92,0.18)', 'rgba(120,48,20,0.05)');
      const mg = ctx.createRadialGradient(m.x - m.r * 0.4, m.y - m.r * 0.4, 2, m.x, m.y, m.r);
      mg.addColorStop(0, m.col);
      mg.addColorStop(0.7, '#381e16');
      mg.addColorStop(1, '#090506');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  function drawMarsCircuit() {
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(2047);

    ctx.fillStyle = '#080407';
    ctx.fillRect(0, 0, SIZE, SIZE);

    drawNebulaCloud(ctx, 500, 1460, 760, 'rgba(255,54,74,0.19)', 'rgba(120,14,28,0.07)');
    drawNebulaCloud(ctx, 1460, 560, 700, 'rgba(210,48,62,0.16)', 'rgba(92,16,24,0.06)');

    addBgStars(ctx, rand, 360, ['#ffd6dc', '#ff9ca8', '#ffffff', '#ffbfc7']);

    // Processor / PCB circuit wire network in deep background
    ctx.save();
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    const step = 64;
    for (let i = 0; i < 95; i++) {
      let cx = Math.floor(rand() * (SIZE / step)) * step;
      let cy = Math.floor(rand() * (SIZE / step)) * step;
      const segs = 3 + Math.floor(rand() * 6);
      const bright = rand() > 0.72;
      ctx.strokeStyle = bright ? 'rgba(255,59,78,0.34)' : 'rgba(180,28,46,0.18)';
      ctx.lineWidth = bright ? 2.5 : 1.5;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < segs; s++) {
        const dir = Math.floor(rand() * 4);
        const len = (1 + Math.floor(rand() * 4)) * step;
        if (dir === 0) cx += len;
        else if (dir === 1) cy += len;
        else if (dir === 2) { cx += len * 0.5; cy -= len * 0.5; }
        else { cx -= len * 0.5; cy += len * 0.5; }
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Processor via node pad
      ctx.fillStyle = bright ? 'rgba(255,112,126,0.5)' : 'rgba(210,44,62,0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, bright ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (bright) {
        drawNebulaCloud(ctx, cx, cy, 28, 'rgba(255,59,78,0.3)', 'rgba(255,30,50,0.08)');
      }
    }

    // Subtle IC chip frames in corners of the deep grid
    const chips = [
      { x: 260, y: 300, s: 128 },
      { x: 1620, y: 1520, s: 160 },
      { x: 340, y: 1560, s: 96 }
    ];
    for (const ch of chips) {
      ctx.strokeStyle = 'rgba(255,59,78,0.26)';
      ctx.lineWidth = 2;
      ctx.strokeRect(ch.x, ch.y, ch.s, ch.s);
      ctx.strokeStyle = 'rgba(255,90,108,0.16)';
      ctx.strokeRect(ch.x + 12, ch.y + 12, ch.s - 24, ch.s - 24);
      for (let p = 18; p < ch.s - 10; p += 20) {
        ctx.beginPath();
        ctx.moveTo(ch.x - 16, ch.y + p); ctx.lineTo(ch.x, ch.y + p);
        ctx.moveTo(ch.x + ch.s, ch.y + p); ctx.lineTo(ch.x + ch.s + 16, ch.y + p);
        ctx.moveTo(ch.x + p, ch.y - 16); ctx.lineTo(ch.x + p, ch.y);
        ctx.moveTo(ch.x + p, ch.y + ch.s); ctx.lineTo(ch.x + p, ch.y + ch.s + 16);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Large Mars-like Red Planet
    const px = 1120;
    const py = 1020;
    const pr = 460;

    drawNebulaCloud(ctx, px - 50, py - 40, pr * 1.46, 'rgba(255,64,74,0.28)', 'rgba(130,22,28,0.08)');

    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.clip();

    const mg = ctx.createRadialGradient(px - 170, py - 160, 40, px, py, pr * 1.15);
    mg.addColorStop(0, '#e36452');
    mg.addColorStop(0.45, '#b83530');
    mg.addColorStop(0.82, '#69181d');
    mg.addColorStop(1, '#26080b');
    ctx.fillStyle = mg;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

    // Dusty Martian maria patches
    for (let i = 0; i < 28; i++) {
      const mx = px + (rand() - 0.5) * pr * 1.7;
      const my = py + (rand() - 0.5) * pr * 1.7;
      const mr = 45 + rand() * 140;
      drawNebulaCloud(ctx, mx, my, mr, rand() > 0.5 ? 'rgba(72,14,18,0.34)' : 'rgba(245,112,86,0.2)', 'rgba(0,0,0,0)');
    }

    // Craters
    for (let i = 0; i < 24; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = rand() * pr * 0.85;
      const cx = px + Math.cos(ang) * dist;
      const cy = py + Math.sin(ang) * dist;
      const cr = 12 + rand() * 44;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(54,10,14,0.38)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,146,122,0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, Math.PI * 0.85, Math.PI * 1.85);
      ctx.stroke();
    }

    // Glowing redstone circuit fissures etched across Mars's night side
    ctx.strokeStyle = 'rgba(255,66,84,0.52)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      let fx = px + 40 + rand() * (pr * 0.72);
      let fy = py - pr * 0.65 + rand() * (pr * 1.3);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      for (let s = 0; s < 5; s++) {
        fx += (rand() > 0.5 ? 1 : -1) * (24 + rand() * 38);
        fy += (rand() > 0.5 ? 1 : -1) * (24 + rand() * 38);
        ctx.lineTo(fx, fy);
      }
      ctx.stroke();
      ctx.fillStyle = '#ff808e';
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Terminator shadow
    const sh = ctx.createRadialGradient(px - 210, py - 190, pr * 0.3, px + 140, py + 150, pr * 1.28);
    sh.addColorStop(0, 'rgba(255,152,132,0.18)');
    sh.addColorStop(0.5, 'rgba(0,0,0,0.06)');
    sh.addColorStop(0.8, 'rgba(8,2,5,0.74)');
    sh.addColorStop(1, 'rgba(4,1,3,0.95)');
    ctx.fillStyle = sh;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    ctx.restore();

    return canvas;
  }

  function drawHerculesConstellation() {
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(3197);

    ctx.fillStyle = '#040814';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Luminous sapphire / ice-blue celestial nebulae
    drawNebulaCloud(ctx, 1024, 1024, 920, 'rgba(54,132,255,0.22)', 'rgba(18,46,120,0.09)');
    drawNebulaCloud(ctx, 540, 620, 620, 'rgba(94,210,255,0.15)', 'rgba(20,58,128,0.06)');
    drawNebulaCloud(ctx, 1520, 1420, 640, 'rgba(120,170,255,0.14)', 'rgba(24,44,110,0.05)');

    addBgStars(ctx, rand, 580, ['#ffffff', '#cce8ff', '#9ec9ff', '#e8f5ff', '#7bb3ff']);

    // Subtle Star Walk 2 celestial coordinate grid arcs
    ctx.save();
    ctx.strokeStyle = 'rgba(120,185,255,0.11)';
    ctx.lineWidth = 1.5;
    for (let r = 340; r <= 1220; r += 220) {
      ctx.beginPath();
      ctx.arc(1024, 1040, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
      ctx.beginPath();
      ctx.moveTo(1024 + Math.cos(a) * 200, 1040 + Math.sin(a) * 200);
      ctx.lineTo(1024 + Math.cos(a) * 1240, 1040 + Math.sin(a) * 1240);
      ctx.stroke();
    }
    ctx.restore();

    // Articulation star joints for HERCULES (heroic striding gladiator/titan silhouette)
    const J = {
      clubTip:      [1290, 290],
      clubGrip:     [1215, 510],
      rWrist:       [1205, 545],
      rElbow:       [1295, 705],
      rShoulder:    [1140, 745],
      headCrown:    [1015, 560],
      headCenter:   [1025, 625],
      neck:         [1025, 700],
      chest:        [1025, 815],
      lShoulder:    [905, 755],
      lElbow:       [780, 845],
      lWrist:       [665, 765],
      shieldCenter: [615, 745],
      waist:        [1015, 995],
      rHip:         [1110, 1065],
      lHip:         [920, 1075],
      rKnee:        [1245, 1300],
      rAnkle:       [1315, 1595],
      rFoot:        [1405, 1625],
      lKnee:        [795, 1335],
      lAnkle:       [665, 1560],
      lFoot:        [565, 1585]
    };

    // Translucent Star Walk 2 mythic gladiator/titan artwork painted beneath the stars
    ctx.save();
    // Flowing mythic cape
    const capeGrad = ctx.createLinearGradient(880, 720, 520, 1360);
    capeGrad.addColorStop(0, 'rgba(94,195,255,0.22)');
    capeGrad.addColorStop(0.6, 'rgba(42,102,215,0.12)');
    capeGrad.addColorStop(1, 'rgba(10,30,90,0)');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(905, 755);
    ctx.quadraticCurveTo(640, 910, 520, 1280);
    ctx.quadraticCurveTo(680, 1230, 810, 1310);
    ctx.quadraticCurveTo(850, 1080, 945, 980);
    ctx.closePath();
    ctx.fill();

    // Soft glowing heroic body silhouette
    ctx.fillStyle = 'rgba(110,192,255,0.13)';
    ctx.strokeStyle = 'rgba(148,218,255,0.34)';
    ctx.lineWidth = 3;

    // Torso / cuirass
    ctx.beginPath();
    ctx.moveTo(895, 745);
    ctx.quadraticCurveTo(1025, 695, 1155, 735);
    ctx.lineTo(1118, 1068);
    ctx.quadraticCurveTo(1015, 1095, 910, 1076);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gladiator skirt / pteruges
    ctx.beginPath();
    ctx.moveTo(912, 1068);
    ctx.lineTo(1118, 1064);
    ctx.lineTo(1165, 1210);
    ctx.quadraticCurveTo(1018, 1165, 868, 1220);
    ctx.closePath();
    ctx.fillStyle = 'rgba(94,172,255,0.11)';
    ctx.fill();
    ctx.stroke();

    // Crested gladiator helmet
    ctx.beginPath();
    ctx.arc(1025, 625, 58, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(128,204,255,0.16)';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(975, 595);
    ctx.quadraticCurveTo(1015, 485, 1110, 520);
    ctx.quadraticCurveTo(1065, 558, 1045, 595);
    ctx.closePath();
    ctx.fillStyle = 'rgba(156,222,255,0.22)';
    ctx.fill();
    ctx.stroke();

    // Shield (lion-skin / bronze aegis aura on left arm)
    ctx.save();
    ctx.translate(615, 745);
    ctx.rotate(-0.22);
    const shGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 125);
    shGrad.addColorStop(0, 'rgba(152,226,255,0.26)');
    shGrad.addColorStop(0.75, 'rgba(64,142,255,0.16)');
    shGrad.addColorStop(1, 'rgba(40,96,210,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 92, 138, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(165,226,255,0.42)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Raised titan war-club / blade
    ctx.save();
    ctx.translate(1252, 400);
    ctx.rotate(0.32);
    ctx.fillStyle = 'rgba(168,226,255,0.2)';
    ctx.strokeStyle = 'rgba(182,232,255,0.44)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -155, 48, 285, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Muscular limb contours
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(130,204,255,0.2)';
    ctx.lineWidth = 46;
    const limbs = [
      [J.rShoulder, J.rElbow, J.rWrist],
      [J.lShoulder, J.lElbow, J.lWrist],
      [J.rHip, J.rKnee, J.rAnkle],
      [J.lHip, J.lKnee, J.lAnkle]
    ];
    for (const limb of limbs) {
      ctx.beginPath();
      ctx.moveTo(limb[0][0], limb[0][1]);
      ctx.lineTo(limb[1][0], limb[1][1]);
      ctx.lineTo(limb[2][0], limb[2][1]);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp constellation skeleton lines joining EVERY body articulation
    const edges = [
      ['headCrown', 'headCenter'],
      ['headCenter', 'neck'],
      ['neck', 'chest'],
      ['neck', 'rShoulder'],
      ['neck', 'lShoulder'],
      ['rShoulder', 'lShoulder'],
      ['rShoulder', 'chest'],
      ['lShoulder', 'chest'],
      ['rShoulder', 'rElbow'],
      ['rElbow', 'rWrist'],
      ['rWrist', 'clubGrip'],
      ['clubGrip', 'clubTip'],
      ['lShoulder', 'lElbow'],
      ['lElbow', 'lWrist'],
      ['lWrist', 'shieldCenter'],
      ['chest', 'waist'],
      ['rShoulder', 'rHip'],
      ['lShoulder', 'lHip'],
      ['waist', 'rHip'],
      ['waist', 'lHip'],
      ['rHip', 'lHip'],
      ['rHip', 'rKnee'],
      ['rKnee', 'rAnkle'],
      ['rAnkle', 'rFoot'],
      ['lHip', 'lKnee'],
      ['lKnee', 'lAnkle'],
      ['lAnkle', 'lFoot']
    ];

    // Outer ice-blue blended glow lines
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(94,184,255,0.42)';
    ctx.lineWidth = 7;
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(J[a][0], J[a][1]);
      ctx.lineTo(J[b][0], J[b][1]);
      ctx.stroke();
    }

    // Crisp luminous white-cyan inner lines
    ctx.strokeStyle = 'rgba(228,246,255,0.88)';
    ctx.lineWidth = 2.2;
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(J[a][0], J[a][1]);
      ctx.lineTo(J[b][0], J[b][1]);
      ctx.stroke();
    }
    ctx.restore();

    // Gleaming constellation stars pinned onto EVERY articulation/joint
    const majorJoints = new Set(['headCenter', 'chest', 'rShoulder', 'lShoulder', 'waist', 'rHip', 'lHip', 'clubTip', 'shieldCenter']);
    for (const [name, [sx, sy]] of Object.entries(J)) {
      const major = majorJoints.has(name);
      const glowR = major ? 42 : 28;
      drawNebulaCloud(ctx, sx, sy, glowR, 'rgba(220,245,255,0.85)', 'rgba(94,184,255,0.28)');

      // Diffraction spikes
      const arm = major ? 24 : 15;
      ctx.strokeStyle = 'rgba(235,248,255,0.92)';
      ctx.lineWidth = major ? 2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(sx - arm, sy); ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm); ctx.lineTo(sx, sy + arm);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, major ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faint Star Walk 2 constellation typography
    ctx.save();
    ctx.font = '600 22px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(162,218,255,0.48)';
    ctx.textAlign = 'center';
    ctx.fillText('HERCULES', 1024, 1735);
    ctx.font = '500 13px "Silkscreen", monospace';
    ctx.fillStyle = 'rgba(148,208,255,0.38)';
    ctx.fillText('RASALGETHI', 1025, 520);
    ctx.fillText('KORNEPHOROS', 1245, 752);
    ctx.fillText('SARIN', 835, 742);
    ctx.restore();

    return canvas;
  }

  function drawShatteredGalaxy() {
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');
    const rand = seededRandom(4099);

    ctx.fillStyle = '#06030d';
    ctx.fillRect(0, 0, SIZE, SIZE);

    drawNebulaCloud(ctx, 1024, 1024, 980, 'rgba(150,42,255,0.22)', 'rgba(54,18,120,0.08)');
    drawNebulaCloud(ctx, 640, 720, 620, 'rgba(66,220,255,0.16)', 'rgba(20,58,128,0.06)');
    drawNebulaCloud(ctx, 1460, 1340, 640, 'rgba(220,66,255,0.18)', 'rgba(84,18,118,0.07)');

    addBgStars(ctx, rand, 560, ['#ffffff', '#e8baff', '#9ef5ff', '#d08eff', '#c8f8ff']);

    // Colossal tilted purple & electric-cyan spiral galaxy
    const gx = 1024;
    const gy = 1024;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(-0.34);
    ctx.scale(1.18, 0.72);

    const arms = 4;
    for (let a = 0; a < arms; a++) {
      const baseAngle = (a / arms) * Math.PI * 2;
      const isCyan = a % 2 === 1;
      for (let i = 0; i < 210; i++) {
        const t = i / 210;
        const r = 36 + t * 880;
        const twist = t * 4.4 + (rand() - 0.5) * (0.28 + t * 0.45);
        const ang = baseAngle + twist;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        const rad = 28 + rand() * (95 + t * 60);
        if (isCyan) {
          drawNebulaCloud(ctx, px, py, rad, 'rgba(94,242,255,0.13)', 'rgba(96,52,220,0.04)');
        } else {
          drawNebulaCloud(ctx, px, py, rad, 'rgba(214,76,255,0.16)', 'rgba(110,20,180,0.05)');
        }
        // Embedded star clusters in spiral arms
        if (i % 2 === 0) {
          ctx.fillStyle = isCyan ? 'rgba(182,250,255,0.75)' : 'rgba(246,192,255,0.78)';
          ctx.beginPath();
          ctx.arc(px + (rand() - 0.5) * 42, py + (rand() - 0.5) * 42, 1.2 + rand() * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Luminous galaxy core
    drawNebulaCloud(ctx, 0, 0, 290, 'rgba(255,244,255,0.82)', 'rgba(198,84,255,0.38)');
    drawNebulaCloud(ctx, 0, 0, 140, 'rgba(165,250,255,0.75)', 'rgba(214,76,255,0.35)');
    ctx.restore();

    // Dramatic jagged dark-void energy rifts tearing through the spiral galaxy
    const rifts = [
      [[340, 1340], [580, 1180], [790, 1210], [1024, 980], [1260, 880], [1480, 690], [1740, 560]],
      [[610, 420], [740, 670], [920, 840], [1024, 980]],
      [[1024, 980], [1160, 1220], [1390, 1390], [1560, 1650]]
    ];

    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';
    for (const pts of rifts) {
      // Wide violet/cyan outer fracture glow
      ctx.strokeStyle = 'rgba(214,76,255,0.42)';
      ctx.lineWidth = 44;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();

      // Secondary electric-cyan arc edge
      ctx.strokeStyle = 'rgba(94,242,255,0.72)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] + 4, pts[0][1] - 3);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + (i % 2 ? 4 : -4), pts[i][1] - 2);
      ctx.stroke();

      // Pitch-black shattered void interior
      ctx.strokeStyle = '#030107';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();

      // Hairline lightning crackle along rift edge
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0] + (rand() - 0.5) * 18, pts[i][1] + (rand() - 0.5) * 18);
      }
      ctx.stroke();
    }
    ctx.restore();

    return canvas;
  }

  function getSectorTexture(themeId) {
    if (cache.has(themeId)) return cache.get(themeId);

    let canvas;
    if (themeId === 'copper_jupiter') canvas = drawCopperJupiter();
    else if (themeId === 'mars_circuit') canvas = drawMarsCircuit();
    else if (themeId === 'hercules_constellation') canvas = drawHerculesConstellation();
    else if (themeId === 'shattered_galaxy') canvas = drawShatteredGalaxy();
    else return null;

    const tex = PIXI.Texture.from(canvas);
    if (tex.source) {
      tex.source.scaleMode = 'linear';
      if (tex.source.style && tex.source.style.update) tex.source.style.update();
    }
    cache.set(themeId, tex);
    return tex;
  }

  window.KosmoBackdrops = { getSectorTexture };
})();
