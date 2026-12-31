// Manaf factory — architectural site model for the 3D tab.
// Sources: ARCH shop drawing (main + east elevations, mosque, boiler room, generator room, tank rooms)
// and the new safety drawing (site plan positions). Site coords in metres, origin = GF map top-left,
// x east, y south. Heights are relative to the factory finished floor (+0.90 above grade).
export function buildSite(THREE) {
  const GR = -0.9;                       // external grade
  const X = x => x - 62, Z = y => y - 108.5;
  const out = { ground: new THREE.Group(), site: new THREE.Group(), shell: new THREE.Group(), roof: new THREE.Group(), labels: new THREE.Group(), occ: [], xw: [], ceil: [] };

  /* ---------- procedural textures (grayscale, tinted by material colour) ---------- */
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TX = {};
  const tex = (key, w, h, draw) => {
    if (TX[key]) return TX[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (TX[key] = t);
  };
  const blot = (g, w, h, a, n) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = (0.05 + rnd() * 0.18) * w, gr = g.createRadialGradient(x, y, 0, x, y, r), dk = rnd() < 0.55;
    gr.addColorStop(0, dk ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]].forEach(o => { g.save(); g.translate(o[0], o[1]); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }); } };
  const speck = (g, w, h, amp, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (rnd() - .5) * amp; g.fillStyle = v > 0 ? 'rgba(255,255,255,' + (v / 255) + ')' : 'rgba(0,0,0,' + (-v / 255) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  const TEX = {
    plaster: () => tex('plaster', 256, 256, (g, w, h) => { speck(g, w, h, 18, 9000); blot(g, w, h, 0.012, 14); }),
    ribs: () => tex('ribs', 64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9bfc8'; g.fillRect(0, 0, 5, h); g.fillStyle = '#e4e7eb'; g.fillRect(5, 0, 5, h); g.fillStyle = '#d3d7dd'; g.fillRect(31, 0, 2, h); }),
    groove: () => tex('groove', 64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc4b2'; g.fillRect(0, 0, 3, h); g.fillStyle = '#fbf8f2'; g.fillRect(3, 0, 2, h); }),
    seam: () => tex('seam', 8, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b4bbc4'; g.fillRect(0, 0, w, 4); g.fillStyle = '#f2f4f6'; g.fillRect(0, 4, w, 3); }),
    paver: () => tex('paver', 128, 128, (g, w, h) => { speck(g, w, h, 28, 700); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(w, r * 32); g.stroke(); for (let i = 0; i <= 2; i++) { const x = i * 64 + (r % 2) * 32; g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); } } }),
    asphalt: () => tex('asphalt', 512, 512, (g, w, h) => { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60000; i++) { const v = rnd(), s = 0.7 + rnd() * 1.3; g.fillStyle = v < 0.5 ? 'rgba(70,70,72,' + (0.06 + rnd() * 0.2) + ')' : v < 0.95 ? 'rgba(255,255,255,' + (0.06 + rnd() * 0.24) + ')' : 'rgba(255,240,205,.35)'; g.fillRect(rnd() * w, rnd() * h, s, s); } blot(g, w, h, 0.035, 12); }),
    grass: () => tex('grass', 128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 150 + rnd() * 105 | 0; g.fillStyle = 'rgb(' + (v - 25) + ',' + v + ',' + (v - 45) + ')'; g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 2); } }),
    tile: () => tex('tile', 64, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,20,10,.5)'; g.lineWidth = 2; for (let r = 0; r < 2; r++) for (let i = -1; i < 5; i++) { g.beginPath(); g.arc(i * 16 + (r ? 8 : 0), r * 16 + 16, 8, Math.PI, 2 * Math.PI); g.stroke(); } }),
    louvre: () => tex('louvre', 8, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d838c'; g.fillRect(0, 0, w, 7); g.fillStyle = '#c9cdd3'; g.fillRect(0, 7, w, 2); }),
    shutter: () => tex('shutter', 8, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#aab1ba'; g.fillRect(0, 0, w, 3); }),
    sand: () => tex('sand', 256, 256, (g, w, h) => { speck(g, w, h, 34, 11000); blot(g, w, h, 0.06, 26); }),
    lattice: () => tex('lattice', 32, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8b27a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 16); g.lineTo(16, 0); g.lineTo(32, 16); g.lineTo(16, 32); g.closePath(); g.stroke(); }),
    // yellow / black painted kerb (1 m = one yellow + one black block)
    curb: () => tex('curb', 512, 64, (g, w, h) => { g.fillStyle = '#C09145'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#2C2F34'; g.fillRect(w / 2, 0, w / 2, h);
      for (let i = 0; i < 900; i++) { const x = rnd() * w, y = rnd() * h, k = x < w / 2; g.fillStyle = k ? (rnd() < 0.6 ? 'rgba(70,52,28,' + rnd() * 0.22 + ')' : 'rgba(240,205,130,' + rnd() * 0.25 + ')') : (rnd() < 0.6 ? 'rgba(150,146,138,' + rnd() * 0.3 + ')' : 'rgba(0,0,0,' + rnd() * 0.25 + ')'); g.fillRect(x, y, 1 + rnd() * 5, 1 + rnd() * 2.5); }
      for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(150,143,130,' + (0.12 + rnd() * 0.3) + ')'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 13, 1 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(96,90,80,.85)'; g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h); }),
    // precast boundary-wall panels: 3 m bays, horizontal joints every 0.75 m
    precast: () => tex('precast', 96, 96, (g, w, h) => { speck(g, w, h, 22, 900); g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(0, 0, 2, h); g.fillStyle = 'rgba(0,0,0,.10)'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 24, w, 1); g.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 24 + 1, w, 1); }),
    // polished marble floor tiles with soft veins
    marble: () => tex('marble', 128, 128, (g, w, h) => { speck(g, w, h, 14, 900); g.strokeStyle = 'rgba(120,120,125,.28)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .3) * 40; y += (rnd() - .5) * 26; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(90,90,95,.35)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); }),
    // chiller coil bays: V-shaped coil panels between dark frames
    vcoil: () => tex('vcoil', 64, 32, (g, w, h) => { g.fillStyle = '#9aa1a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9ced3'; g.beginPath(); g.moveTo(4, 2); g.lineTo(32, 30); g.lineTo(60, 2); g.closePath(); g.fill(); g.fillStyle = '#7d848c'; g.beginPath(); g.moveTo(12, 2); g.lineTo(32, 22); g.lineTo(52, 2); g.closePath(); g.fill(); g.fillStyle = '#41474e'; g.fillRect(0, 0, 3, h); g.fillRect(61, 0, 3, h); g.fillRect(0, 0, w, 2); g.fillRect(0, 30, w, 2); }),
    // Warren truss side panel (transparent background)
    truss: () => tex('truss', 128, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(0, h - 2); g.lineTo(w, h - 2); for (let k = 0; k < 4; k++) { g.moveTo(k * 32, h - 2); g.lineTo(k * 32 + 16, 2); g.lineTo(k * 32 + 32, h - 2); } g.stroke(); }),
    // steel mesh for gates and fences (transparent background)
    mesh: () => tex('mesh', 16, 16, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }),
    // horizontal sandwich-panel joints (1 m courses) for the cladding and the façade
    hexT: () => tex('hexT', 128, 128, (g, w, h) => { g.fillStyle = '#B4967E'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255,.10' : '60,20,0,.10') + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      const hx = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); g.stroke(); };
      g.strokeStyle = '#8E5B4A'; g.lineWidth = 5; [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]].forEach(c => hx(c[0], c[1], 26)); g.fillStyle = '#8A5545'; [[64, 0], [64, 128], [0, 64], [128, 64]].forEach(c => { g.beginPath(); g.arc(c[0], c[1], 6, 0, 7); g.fill(); }); }),
    hpanel: () => tex('hpanel', 8, 64, (g, w, h) => { speck(g, w, h, 10, 40); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, w, 2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 2, w, 1); }),
    giallo: () => tex('giallo', 256, 256, (g, w, h) => { g.fillStyle = '#cbb48c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = rnd(), x = rnd() * w, y = rnd() * h, r = 1.5 + rnd() * rnd() * 11; g.fillStyle = v < 0.5 ? 'rgba(112,82,50,' + (0.10 + rnd() * 0.26) + ')' : v < 0.85 ? 'rgba(240,226,192,' + (0.12 + rnd() * 0.3) + ')' : 'rgba(70,52,36,.22)'; g.beginPath(); g.ellipse(x, y, r * (0.7 + rnd()), r * 0.7, rnd() * 3, 0, 7); g.fill(); } for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(60,42,26,.20)' : 'rgba(255,246,222,.24)'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); } }),
    slabG: () => tex('slabG', 256, 256, (g, w, h) => { g.fillStyle = '#e9e2d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const v = rnd(); g.fillStyle = v < 0.45 ? 'rgba(120,98,74,' + rnd() * 0.24 + ')' : 'rgba(255,252,244,' + rnd() * 0.3 + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } blot(g, w, h, 0.05, 10); g.fillStyle = 'rgba(70,58,46,.32)'; g.fillRect(0, 0, w, 1.5); g.fillRect(0, h / 2, w, 1.5); g.fillRect(0, 0, 1.5, h / 2); g.fillRect(w / 2, h / 2, 1.5, h / 2); }),
    fpanel: () => tex('fpanel', 256, 8, (g, w, h) => { speck(g, w, h, 5, 60); g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(3, 0, 2, h); }),
    vpanel: () => tex('vpanel', 64, 8, (g, w, h) => { speck(g, w, h, 10, 40); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(2, 0, 1, h); }),
    // concertina razor wire (transparent background)
    coil: () => tex('coil', 64, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = -1; k < 5; k++) { g.beginPath(); g.ellipse(k * 16 + 8, 16, 11, 14, 0.5, 0, Math.PI * 2); g.stroke(); } }),
    // large-square steel gate grid (transparent background)
    grid: () => tex('grid', 32, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }),
    // panel joints for the chiller-yard and utility walls
    // 600 x 600 mm suspended-ceiling tiles in a light T-bar grid
    ceil60: () => tex('ceil60', 64, 64, (g, w, h) => { speck(g, w, h, 12, 260); g.fillStyle = '#B4BAC1'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }),
    hexP: () => tex('hexP', 120, 104, (g, w, h) => { speck(g, w, h, 26, 900); g.strokeStyle = 'rgba(40,20,10,.38)'; g.lineWidth = 2.2; const r = 20, hx = (cx, cy) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); g.stroke(); };
      for (let i = -1; i < 5; i++) for (let j = -1; j < 4; j++) hx(i * 30, j * 34.64 + (i % 2 ? 17.32 : 0)); }),
    pallet: () => tex('pallet', 32, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 6, 2, h - 6); }),
    rock: () => tex('rock', 512, 512, (g, w, h) => { g.fillStyle = '#d2d0cd'; g.fillRect(0, 0, w, h); blot(g, w, h, 0.20, 60); for (let i = 0; i < 5200; i++) { const x = rnd() * w, y = rnd() * h, r = 0.8 + Math.pow(rnd(), 4) * 17, q = rnd() * 3, a = 0.14 + rnd() * 0.3; g.fillStyle = 'rgba(26,20,17,' + a + ')'; g.beginPath(); g.ellipse(x + r * 0.3, y + r * 0.4, r * 1.1, r * 0.8, q, 0, 7); g.fill(); g.fillStyle = 'rgba(255,248,238,' + a * 0.9 + ')'; g.beginPath(); g.ellipse(x - r * 0.1, y - r * 0.1, r * 0.9, r * 0.62, q, 0, 7); g.fill(); } g.strokeStyle = 'rgba(30,24,20,.16)'; for (let i = 0; i < 40; i++) { let x = rnd() * w, y = rnd() * h; g.lineWidth = 0.8 + rnd() * 2.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 26; y += rnd() * 26; g.lineTo(x, y); } g.stroke(); } }),
    // interlocking hexagon pavers laid in flowers (mauve heart, yellow ring, mauve between), rectified from the site photos: 0.50 m between flowers
    flow: () => tex('flow', 512, 591, (g, w, h) => { const hw = 0.144338, S = w / 1.5, SY = h / (12 * hw), R = hw / Math.sqrt(3), key = {}, cen = (i, j) => ((j - i) % 6 === 0) && (i % 2 === 0);
      const YC = [196, 163, 104], MC2 = [150, 117, 109]; g.fillStyle = '#6f6054'; g.fillRect(0, 0, w, h);
      for (let j = -2; j < 15; j++) for (let i = -10; i < 16; i++) { const px = j * hw * Math.sqrt(3) / 2, py = i * hw + j * hw / 2; if (px < -0.2 || px > 1.7 || py < -0.2 || py > 12 * hw + 0.2) continue;
        const c0 = cen(i, j), ring = !c0 && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].some(d => cen(i + d[0], j + d[1]));
        const kx = ((Math.round(px * 1000) % 1500) + 1500) % 1500, per = Math.round(12 * hw * 1000), ky = ((Math.round(py * 1000) % per) + per) % per, k = Math.round(kx / 60) + '_' + (Math.round(ky / 36) % Math.round(per / 36));
        if (key[k] == null) key[k] = 0.86 + rnd() * 0.26; const f = key[k], q = ring ? YC : MC2; g.fillStyle = 'rgb(' + q.map(v => Math.min(255, v * f) | 0).join(',') + ')';
        const V = []; for (let a = 0; a < 6; a++) V.push([px + R * Math.cos(a * Math.PI / 3), py + R * Math.sin(a * Math.PI / 3)]);
        g.beginPath(); g.moveTo(V[0][0] * S, V[0][1] * SY); for (let a = 0; a < 6; a++) { const p = V[a], q2 = V[(a + 1) % 6], mx = (p[0] + q2[0]) / 2, my = (p[1] + q2[1]) / 2, nx = (q2[1] - p[1]) * 0.24, ny = -(q2[0] - p[0]) * 0.24;
          g.quadraticCurveTo(((p[0] + mx) / 2 + nx) * S, ((p[1] + my) / 2 + ny) * SY, mx * S, my * SY); g.quadraticCurveTo(((q2[0] + mx) / 2 - nx) * S, ((q2[1] + my) / 2 - ny) * SY, q2[0] * S, q2[1] * SY); }
        g.closePath(); g.fill(); g.strokeStyle = 'rgba(58,44,34,.62)'; g.lineWidth = 2.2; g.stroke(); }
      for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,245,225,.10)' : 'rgba(40,25,15,.12)'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } blot(g, w, h, 0.05, 14); }),
    // speckled grey granite cladding
    gran: () => tex('gran', 256, 256, (g, w, h) => { g.fillStyle = '#e4e1dc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { const v = rnd(); g.fillStyle = v < 0.45 ? 'rgba(40,38,38,' + (0.18 + rnd() * 0.4) + ')' : v < 0.8 ? 'rgba(255,255,255,.5)' : 'rgba(120,100,85,.4)'; const s = 0.8 + rnd() * 1.9; g.fillRect(rnd() * w, rnd() * h, s, s); } }),
    // one 0.1 m louvre blade: shadow under the blade above, sloping face, bright lip
    lvr: () => tex('lvr', 8, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2c3036'); q.addColorStop(0.2, '#4a5058'); q.addColorStop(0.3, '#a9aeb6'); q.addColorStop(0.82, '#f4f6f8'); q.addColorStop(0.9, '#ffffff'); q.addColorStop(0.96, '#8b9199'); q.addColorStop(1, '#2c3036'); g.fillStyle = q; g.fillRect(0, 0, w, h); }),
    // the same blades in blue paint with the grey dust that settles on them (site photos)
    lvB: () => tex('lvB', 32, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#101a2c'); q.addColorStop(0.12, '#1a2a45'); q.addColorStop(0.17, '#7f8fa5'); q.addColorStop(0.36, '#657d9c'); q.addColorStop(0.5, '#486a94'); q.addColorStop(0.84, '#3d5e88'); q.addColorStop(0.9, '#5a79a0'); q.addColorStop(0.95, '#2b4a78'); q.addColorStop(1, '#101a2c'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(200,196,180,' + rnd() * 0.12 + ')'; g.fillRect(rnd() * w, h * (0.16 + rnd() * 0.5), 1 + rnd() * 3, 1 + rnd() * 3); } }),
    // plain concrete kerb blocks, 0.5 m long
    kjoint: () => tex('kjoint', 128, 64, (g, w, h) => { speck(g, w, h, 60, 1500); blot(g, w, h, 0.10, 8); g.fillStyle = 'rgba(40,38,34,.75)'; g.fillRect(0, 0, 3, h); }),
    // unpainted concrete masonry (0.4 x 0.2 m blocks)
    cmu: () => tex('cmu', 128, 128, (g, w, h) => { speck(g, w, h, 60, 2600); g.fillStyle = 'rgba(0,0,0,.28)'; [0, 64].forEach(y => g.fillRect(0, y, w, 3)); g.fillRect(0, 0, 3, 64); g.fillRect(64, 64, 3, 64); }),
    panel: () => tex('panel', 64, 64, (g, w, h) => { speck(g, w, h, 18, 500); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 0, 1, h); g.fillRect(0, 0, w, 1); }),
  };
  const MC = {};
  // PBR: every surface is a MeshStandardMaterial lit by the sun + sky environment; the procedural maps double as fine bump detail
  const BUMP = { giallo: 0.35, slabG: 0.3, flow: 0.9, gran: 0.35, lvr: 2.4, lvB: 2.0, cmu: 1.6, hexP: 1.6, rock: 1.6, pallet: 1.6, plaster: 0.7, paver: 1.8, asphalt: 0.55, sand: 1.0, precast: 1.3, panel: 0.9, vpanel: 1.5, hpanel: 1.5, ribs: 1.6, seam: 1.8, louvre: 2.6, shutter: 2.0, ceil60: 0.7, tile: 2.6, grass: 1.0, vcoil: 1.4, groove: 1.4 };
  const M = (color, tk, tile, extra, phong) => {
    const k = [color, tk, tile, JSON.stringify(extra || {}), phong].join('|'); if (MC[k]) return MC[k];
    const ex = Object.assign({}, extra || {}), sh = ex.shininess, mt = ex.metal, rg = ex.rough; ['shininess', 'specular', 'metal', 'rough'].forEach(q => delete ex[q]);
    const p = Object.assign({ color: new THREE.Color(color) }, ex);
    if (tk) { const t = TEX[tk]().clone(); t.needsUpdate = true; const tl = Array.isArray(tile) ? tile : [tile || 1, tile || 1]; t.repeat.set(1 / tl[0], 1 / tl[1]); p.map = t;
      if (BUMP[tk] && !ex.alphaTest) { const b = t.clone(); b.colorSpace = THREE.NoColorSpace; b.needsUpdate = true; p.bumpMap = b; p.bumpScale = BUMP[tk]; } }
    const hsl = {}; p.color.getHSL(hsl);
    p.roughness = rg != null ? rg : phong ? Math.min(0.8, Math.max(0.1, 1 - (sh == null ? 30 : sh) / 130)) : 0.88;
    p.metalness = mt != null ? mt : (phong && hsl.s < 0.15 && (sh || 0) >= 50 ? 0.55 : 0);
    return (MC[k] = new THREE.MeshStandardMaterial(p));
  };
  const stdM = p => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.82, metalness: 0 }, p));
  // pictures made from the site photos (folder tx): a plain colour is used until they arrive
  const TXB = new URL('./tx/', import.meta.url).href, TXL = new THREE.TextureLoader();
  const photoTex = (name, set, linear) => TXL.load(TXB + name + '?v=1', t => { t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; set(t); if (out.onTex) out.onTex(); });
  const C = {
    plaster: M('#E4DCCB', 'plaster', 3), base: M('#B3A68E', 'plaster', 2), brown: M('#8F4E36', 'plaster', 3), clad: M('#E3E6E1', 'vpanel', [1.0, 1]),
    facade: M('#F0F1F3', 'vpanel', [1.15, 1]), facadeS: M('#F1F3EC', 'fpanel', [1.15, 1], { rough: 0.55, emissive: new THREE.Color('#EEF1E8'), emissiveIntensity: 0.1 }), facadeDk: M('#D9CFBE', 'plaster', 3), roof: M('#D8D5CD', 'seam', [0.6, 0.6]),
    glass: M('#14263A', null, 0, { transparent: true, opacity: .9, shininess: 110, specular: new THREE.Color('#ffffff'), depthWrite: false }, true),
    glassDk: M('#2C4257', null, 0, { shininess: 80, specular: new THREE.Color('#9fb6cc') }, true),
    mull: M('#3A4049'), shutter: M('#A9B0B9', 'shutter', [1, 0.12]), louvre: M('#8C929B', 'louvre', [1, 0.18]), seal: M('#1F2328'),
    concrete: M('#C8C1B5', 'plaster', 3), paver: M('#D6CCBB', 'paver', [3, 3]), paver2: M('#C79F7A', 'paver', [1.2, 1.2]), paverR: M('#8E4C3B', 'paver', [1.2, 1.2]), paverB: M('#D9C4A2', 'paver', [1.2, 1.2]),
    asphalt: M('#85817A', 'asphalt', 2.3), sand: M('#CBB898', 'sand', 7), grass: M('#86AE5C', 'grass', 3), grassDk: M('#6E9A49', 'grass', 3),
    white: M('#F7F7F5'), line: M('#F4F4F0'), yellow: M('#E8B923'),
    mosque: M('#F4EEE3', 'plaster', 3), mosqueBand: M('#E3D6C1', 'plaster', 3), tile: M('#A5674F', 'tile', [0.6, 0.3]), gold: M('#C9A13A', null, 0, { shininess: 120, specular: new THREE.Color('#fff2c0') }, true),
    win: M('#34557E', 'lattice', [0.45, 0.45]), wood: M('#6A4425'), steel: M('#8A9099', null, 0, { shininess: 60 }, true),
    util: M('#E2DACC', 'plaster', 3), utilBand: M('#CFC5B4', 'plaster', 3), trunk: M('#8A6A47'), palm: M('#4F7F3A'), tree: M('#5C8C3D'), shrub: M('#6F9E4A'),
    tank: M('#E9EBEE', null, 0, { shininess: 50 }, true), red: M('#C2332B'),
    flow: M('#FFFFFF', 'flow', [1.5, 1.7321]), kerbG: M('#A6A49D', 'plaster', 1), kerbW: M('#D2CFC6', 'plaster', 1), kerbJ: M('#B0ADA5', 'kjoint', [0.5, 1]), curb: M('#FFFFFF', 'curb', [1, 1]), curbC: M('#FFFFFF', 'curb', [0.034, 1]), precast: M('#EEE8DC', 'precast', [3, 3]), marble: M('#E6E4E0', 'marble', [0.8, 0.8]), granite: M('#3A3533', null, 0, { shininess: 70 }, true),
    steelB: M('#33578F'), doorB: M('#365A94'), louvreB: M('#F2F4F8', 'lvB', [0.5, 0.11], { rough: 0.55 }), shadeR: M('#E9DFC9', null, 0, { side: THREE.DoubleSide }), alum: M('#C7CCD2', null, 0, { shininess: 80 }, true),
    pipe: M('#D7DBE0', null, 0, { shininess: 30 }, true), dirt: M('#BFA987', 'sand', 5), membrane: M('#4B4F55', 'asphalt', 3), chill: M('#F1F3F5', 'vcoil', [1.1, 2.4]), chillDk: M('#8C949C'),
    trussB: M('#33578F', 'truss', [4, 1], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), meshB: M('#2D55A8', 'mesh', [0.12, 0.12], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    meshS: M('#8E949C', 'mesh', [0.12, 0.12], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), wallP: M('#ECE7DE', 'panel', [2.5, 1.2]), green: M('#1F8A3E'), plastic: M('#ECEDE8', 'shutter', [1, 0.25]),
    razor: M('#7E848C', 'coil', [1.4, 1.3], { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), gridB: M('#2A4C9E', 'grid', [0.3, 0.3], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    glassDoor: M('#2A4163', null, 0, { transparent: true, opacity: 0.86, shininess: 110, specular: new THREE.Color('#ffffff'), depthWrite: false }, true),
    pinkD: M('#E29492'), pinkF: M('#CB807F'), graniteL: M('#9E9893', 'plaster', 2, { shininess: 60 }, true),
    lamp: M('#FFF7D6', null, 0, { emissive: new THREE.Color('#FFE9A8'), emissiveIntensity: 0.6 }), pole: M('#9AA1A9', null, 0, { shininess: 60 }, true),
  };

  const RK = { value: null }; { const t0 = new THREE.DataTexture(new Uint8Array([92, 92, 92, 255]), 1, 1); t0.needsUpdate = true; RK.value = t0; photoTex('rock.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; RK.value = t; }); }
  [[C.sand, 0.34, 0.42, '#A0967F'], [C.dirt, 0.4, 0.42, '#938972']].forEach(q => { const m = q[0]; m.map = null; m.bumpMap = null; m.color.set(q[3]); m.onBeforeCompile = p => { p.uniforms.rk = RK; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWg = (modelMatrix * vec4(transformed, 1.)).xz;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rk; varying vec2 vWg;').replace('#include <color_fragment>', '#include <color_fragment>\nmat2 rt = mat2(.82, .57, -.57, .82); diffuseColor.rgb *= mix(vec3(1.), (texture2D(rk, vWg / 6.1).rgb + texture2D(rk, rt * vWg.yx / 4.3).rgb + texture2D(rk, rt * rt * vWg / 2.7).rgb) * 0.927, ' + q[1].toFixed(2) + ') * mix(vec3(1.), texture2D(rk, rt * vWg / 97.).rgb * 2.78, ' + q[2].toFixed(2) + ');'); }; });
  Object.assign(C.glass, { roughness: 0.04, metalness: 0.55 }); Object.assign(C.glassDk, { roughness: 0.06, metalness: 0.5 }); Object.assign(C.glassDoor, { roughness: 0.05, metalness: 0.12 });
  Object.assign(C.steel, { roughness: 0.42, metalness: 0.7 }); Object.assign(C.alum, { roughness: 0.3, metalness: 0.82 }); Object.assign(C.pole, { roughness: 0.48, metalness: 0.62 });
  Object.assign(C.pipe, { roughness: 0.42, metalness: 0.3 }); Object.assign(C.tank, { roughness: 0.32, metalness: 0.08 }); Object.assign(C.gold, { roughness: 0.28, metalness: 1.0 });
  Object.assign(C.granite, { roughness: 0.22, metalness: 0 }); Object.assign(C.graniteL, { roughness: 0.3, metalness: 0 }); Object.assign(C.marble, { roughness: 0.18 });
  [C.steelB, C.doorB, C.louvreB, C.pinkD, C.pinkF, C.red, C.yellow, C.green, C.trussB, C.meshB, C.gridB].forEach(m => { m.roughness = 0.5; m.metalness = 0.18; });
  [C.clad, C.facade, C.roof, C.chill, C.shutter, C.wallP].forEach(m => { m.roughness = 0.5; m.metalness = 0.14; });
  [C.asphalt, C.membrane].forEach(m => { m.roughness = 0.94; }); C.sand.roughness = 1.0; C.dirt.roughness = 1.0; C.seal.roughness = 0.75; C.lamp.roughness = 0.4;
  /* ---------- geometry helpers ---------- */
  const boxG = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, F = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * F[f][0], uv.getY(j) * F[f][1]); } return g; };
  const put = (grp, m, o) => { o = o || {}; m.castShadow = o.cast !== false; m.receiveShadow = true; grp.add(m); if (o.occ) out.occ.push(m); return m; };
  const B = (grp, x0, x1, y0, y1, h0, h1, mat, o) => { const m = new THREE.Mesh(boxG(x1 - x0, h1 - h0, y1 - y0), mat); m.position.set(X((x0 + x1) / 2), (h0 + h1) / 2, Z((y0 + y1) / 2)); return put(grp, m, o); };
  const RB_ = (...a) => RB(...a);
  const fr0 = (grp, xo, a, b, z0, z1, m) => IB(grp, m, [[xo + 0.06, (a + b) / 2, 0.06, b - a + 0.12, z1, z1 + 0.06], [xo + 0.06, a - 0.03, 0.06, 0.06, z0, z1 + 0.06], [xo + 0.06, b + 0.03, 0.06, 0.06, z0, z1 + 0.06]], false);
  const RB = (grp, cx, cy, len, th, ang, h0, h1, mat, o) => { const m = new THREE.Mesh(boxG(len, h1 - h0, th), mat); m.position.set(X(cx), (h0 + h1) / 2, Z(cy)); m.rotation.y = -ang * Math.PI / 180; return put(grp, m, o); };
  const F = (grp, pts, h, mat) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = h; m.receiveShadow = true; grp.add(m); return m; };
  // vertical extrusion of a profile drawn in (siteX, height), between site y ya..yb
  const EW = (grp, shape, ya, yb, mat, o) => { const g = new THREE.ExtrudeGeometry(shape, { depth: yb - ya, bevelEnabled: false, curveSegments: 10 }); const m = new THREE.Mesh(g, mat); m.position.z = Z(ya); return put(grp, m, o); };
  const poly = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(X(p[0]), p[1])));
  const rrect = (x0, x1, h0, h1, rl, rr) => { const s = new THREE.Shape(); s.moveTo(X(x0), h0); s.lineTo(X(x1), h0);
    if (rr) { s.lineTo(X(x1), h1 - rr); s.absarc(X(x1) - rr, h1 - rr, rr, 0, Math.PI / 2, false); } else s.lineTo(X(x1), h1);
    if (rl) { s.lineTo(X(x0) + rl, h1); s.absarc(X(x0) + rl, h1 - rl, rl, Math.PI / 2, Math.PI, false); } else s.lineTo(X(x0), h1);
    s.lineTo(X(x0), h0); return s; };
  // collision walls for device placement (same format as 3d.json wb, decimetres)
  const XW = (cx, cy, len, ang) => out.xw.push([Math.round(cx * 10), Math.round(cy * 10), Math.round(len * 10), 3, ang, 0, 70]);
  const rectXW = (x0, x1, y0, y1) => { XW((x0 + x1) / 2, y0, x1 - x0, 0); XW((x0 + x1) / 2, y1, x1 - x0, 0); XW(x0, (y0 + y1) / 2, y1 - y0, 90); XW(x1, (y0 + y1) / 2, y1 - y0, 90); };
  const ceilRect = (x0, x1, y0, y1, h) => out.ceil.push({ x0, x1, y0, y1, h });
  const label = (txt, sx, sy, h, w) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), FN = "bold 56px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.font = FN; const tw = g.measureText(txt).width + 50, CW = Math.max(512, Math.ceil(tw + 12)); c.width = CW; c.height = 128;
    g.font = FN; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(17,24,39,.78)';
    const x0 = CW / 2 - tw / 2; g.beginPath(); g.roundRect ? g.roundRect(x0, 18, tw, 92, 46) : g.rect(x0, 18, tw, 92); g.fill();
    g.fillStyle = '#fff'; g.direction = 'rtl'; g.fillText(txt, CW / 2, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, fog: false, toneMapped: false })); s.renderOrder = 10;
    s.scale.set(0.17 * CW / 512, 0.0425, 1); s.position.set(X(sx), h, Z(sy)); out.labels.add(s);
  };

  // a box between two 3D points (site x, site y, height): stringers, handrails, braces, pipes
  const beam = (grp, p0, p1, w, d, mat, o) => { const a = new THREE.Vector3(X(p0[0]), p0[2], Z(p0[1])), b = new THREE.Vector3(X(p1[0]), p1[2], Z(p1[1])), dir = b.clone().sub(a), len = dir.length();
    const m = new THREE.Mesh(boxG(len, d, w), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize()); return put(grp, m, o); };
  const pipeX = (grp, x0, x1, y, h, r, mat) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 12), mat); c.rotation.z = Math.PI / 2; c.position.set(X((x0 + x1) / 2), h, Z(y)); return put(grp, c); };
  const pipeY = (grp, x, y0, y1, h, r, mat) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 12), mat); c.rotation.x = Math.PI / 2; c.position.set(X(x), h, Z((y0 + y1) / 2)); return put(grp, c); };
  const pipeV = (grp, x, y, h0, h1, r, mat) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h1 - h0, 12), mat); c.position.set(X(x), (h0 + h1) / 2, Z(y)); return put(grp, c); };
  // many identical boxes in one draw call: list of [cx, cy, sx, sz, h0, h1, angDeg]
  const IB = (grp, mat, list, cast) => { if (!list.length) return null; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Sc = new THREE.Vector3(), M = new THREE.Matrix4();
    list.forEach((b, i) => { q.setFromAxisAngle(Y, -(b[6] || 0) * Math.PI / 180); M.compose(P.set(X(b[0]), (b[4] + b[5]) / 2, Z(b[1])), q, Sc.set(b[2], b[5] - b[4], b[3])); m.setMatrixAt(i, M); });
    m.castShadow = cast !== false; m.receiveShadow = true; grp.add(m); return m; };
  // painted kerb along a line (site coords), height above grade
  const kerbBag = new Map();
  const kerb = (grp, a, b, w, h, off, mat) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) return; w = (w || 0.24) / 2; h = h || 0.2; off = off || 0; const t = Math.max(0.04, w - 0.045), P = [], N = [], U = [], I = [], q = (p, n, u) => { const k = P.length / 3; p.forEach((c, i) => { P.push(c[0], c[1], c[2]); N.push(n[0], n[1], n[2]); U.push(u[i][0], u[i][1]); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, nl = Math.hypot(h, w - t), u0 = off, u1 = off + len;
    q([[0, 0, w], [len, 0, w], [len, h, t], [0, h, t]], [0, (w - t) / nl, h / nl], [[u0, 0], [u1, 0], [u1, 0.5], [u0, 0.5]]); q([[0, h, t], [len, h, t], [len, h, -t], [0, h, -t]], [0, 1, 0], [[u0, 0.5], [u1, 0.5], [u1, 0.95], [u0, 0.95]]); q([[len, 0, -w], [0, 0, -w], [0, h, -t], [len, h, -t]], [0, (w - t) / nl, -h / nl], [[u1, 0], [u0, 0], [u0, 0.5], [u1, 0.5]]);
    q([[len, 0, w], [len, 0, -w], [len, h, -t], [len, h, t]], [1, 0, 0], [[u1, 0], [u1, 0.1], [u1, 0.1], [u1, 0]]); q([[0, 0, -w], [0, 0, w], [0, h, t], [0, h, -t]], [-1, 0, 0], [[u0, 0], [u0, 0.1], [u0, 0.1], [u0, 0]]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate(X(a[0]), GR, Z(a[1])); const kk = mat || C.curb; let q0 = kerbBag.get(grp); if (!q0) kerbBag.set(grp, q0 = new Map()); let l = q0.get(kk); if (!l) q0.set(kk, l = []); l.push(g); };
  const kerbPath = (grp, pts, closed, w, h) => { let off = 0; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; kerb(grp, p, q, w, h, off); off += Math.hypot(q[0] - p[0], q[1] - p[1]); } };
  // stadium-shaped island (paver top, painted kerb ring) between two centre points
  const island = (grp, p0, p1, wd, fill) => { const r = wd / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const ring = []; for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI; ring.push([p1[0] + r * (Math.cos(a) * ux + Math.sin(a) * nx), p1[1] + r * (Math.cos(a) * uy + Math.sin(a) * ny)]); }
    for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 + k / 10 * Math.PI; ring.push([p0[0] + r * (Math.cos(a) * ux + Math.sin(a) * nx), p0[1] + r * (Math.cos(a) * uy + Math.sin(a) * ny)]); }
    F(grp, ring, GR + 0.19, fill || C.paver); kerbPath(grp, ring, true, 0.2, 0.2); return ring; };

  // small static parts are merged into one mesh per material (draw calls matter on phones)
  const mergeG = gs => { let nv = 0, ni = 0; gs.forEach(g => { const c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; });
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, k = 0;
    gs.forEach(g => { const c = g.attributes.position.count; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, v * 2);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[k++] = a[i] + v; } else for (let i = 0; i < c; i++) I[k++] = i + v; v += c; g.dispose(); });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; };
  const bagger = () => { const mp = new Map(), q = new THREE.Quaternion(), UY = new THREE.Vector3(0, 1, 0), v3 = p => new THREE.Vector3(X(p[0]), p[2], Z(p[1]));
    const add = (g, mat) => { let a = mp.get(mat); if (!a) mp.set(mat, a = []); a.push(g); return g; };
    return { add,
      box: (x0, x1, y0, y1, h0, h1, mat) => { const g = boxG(Math.abs(x1 - x0), Math.abs(h1 - h0), Math.abs(y1 - y0)); g.translate(X((x0 + x1) / 2), (h0 + h1) / 2, Z((y0 + y1) / 2)); return add(g, mat); },
      rbox: (cx, cy, len, th, ang, h0, h1, mat) => { const g = boxG(len, h1 - h0, th); g.rotateY(-ang * Math.PI / 180); g.translate(X(cx), (h0 + h1) / 2, Z(cy)); return add(g, mat); },
      cyl: (p0, p1, r, mat, seg, r1) => { const a = v3(p0), b = v3(p1), d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return null; const g = new THREE.CylinderGeometry(r1 == null ? r : r1, r, L, seg || 10); g.applyQuaternion(q.setFromUnitVectors(UY, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return add(g, mat); },
      flush: (grp, o) => { const r = []; mp.forEach((gs, mat) => r.push(put(grp, new THREE.Mesh(mergeG(gs), mat), o))); mp.clear(); return r; } }; };
  // profile drawn in (siteY, height) extruded along x, and in (siteX, height) extruded along y
  const extNS = (pts, xa, xb) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-Z(p[0]), p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: xb - xa, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(X(xa), 0, 0); return g; };
  const extEW = (pts, ya, yb) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(X(p[0]), p[1]))), { depth: yb - ya, bevelEnabled: false }); g.translate(0, 0, Z(ya)); return g; };

  /* ================= GROUND & SITE ================= */
  const g0 = out.ground;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), C.sand); m.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2400; }); m.rotation.x = -Math.PI / 2; m.position.set(0, GR - 0.06, 0); m.receiveShadow = true; g0.add(m); }
  // site boundary from the site key plan (fitted to the safety drawing): south line follows the existing south fence
  const yS = x => 210.4 + (204.5 - 210.4) * (x - 30) / 94, BND = [[-0.6, -16.3], [157.5, -24.2], [156.3, yS(156.3)], [-0.6, yS(-0.6)]];
  out.bnd = BND; out.yS = yS;
  F(g0, BND, GR, C.asphalt);
  // unpaved strips: west strip + north verge, and the gas-tank yard in the south-east corner
  const verge = [[-0.6, -16.3], [157.5, -24.2], [156.4, -5.7], [141.3, -5.7], [139.2, -9.5], [135, -13.2], [130, -14.6], [18, -14.6], [13.0, -13.2], [10.6, -10.3], [9.6, -6], [9.6, yS(9.6) - 0.3], [-0.6, yS(-0.6)]];
  F(g0, verge, GR + 0.012, C.dirt); { const vk = verge.slice(2, 11).reverse(); let vo = 0; for (let i = 0; i < vk.length - 1; i++) { kerb(g0, vk[i], vk[i + 1], 0.24, 0.2, vo, C.kerbW); vo += Math.hypot(vk[i + 1][0] - vk[i][0], vk[i + 1][1] - vk[i][1]); } }
  // west road edge: narrow hex-paver strip between two plain flush kerbs (CCTV Wall 1 / Wall 4, site photos)
  F(g0, [[8.4, -6], [9.7, -6], [9.7, yS(9.7) - 0.4], [8.4, yS(8.4) - 0.4]], GR + 0.07, C.flow); [8.4, 9.7].forEach(x => RB(g0, x, (yS(x) - 6.4) / 2, yS(x) + 5.6, 0.16, 90, GR, GR + 0.1, x > 9 ? C.kerbW : C.kerbG, { cast: false }));
  // gas-tank yard: kerb line and hex-paver strip measured on the site photos (west kerb at x 139.7, chamfer to the main security room)
  const yardK = [[156.1, 159.5], [141.3, 159.5], [140.2, 160.1], [139.7, 161.4], [139.7, 192.7], [139.2, 193.9], [134.7, 198.4], [133.2, 199.2], [132.2, 199.4], [131.5, 200.1], [131.5, yS(131.5) - 0.12]];
  F(g0, yardK.concat([[156.1, yS(156.1) - 0.15]]), GR + 0.012, C.dirt);
  F(g0, yardK.concat([[139.3, yS(139.3) - 0.12], [139.3, 197.4], [141.0, 195.3], [141.5, 193.6], [141.5, 161.9], [142.0, 161.3], [156.1, 161.3]]), GR + 0.15, C.flow); kerbPath(g0, yardK, false);
  // walkways along the factory
  F(g0, [[20.8, 13.6], [21.6, 12.8], [26.75, 12.8], [26.75, 124.8], [25.6, 126.3], [22.2, 126.3], [20.8, 124.9]], GR + 0.15, M('#9F735C', 'hexP', [0.9, 0.78])); kerbPath(g0, [[26.75, 12.8], [21.6, 12.8], [20.8, 13.6], [20.8, 124.9], [22.2, 126.3], [25.6, 126.3], [26.75, 124.8]], false);   // kerb of the west walkway 6 m off the wall (photos: the platform slab and the AHU pads stand inside it)
  F(g0, [[112.75, 13], [115.2, 13], [115.2, 122.6], [116.4, 124], [116.4, 125.6], [115.9, 126.1], [112.35, 126.1], [112.35, 123.3], [112.75, 123.3]], GR + 0.15, C.flow); kerbPath(g0, [[115.2, 122.6], [116.4, 124], [116.4, 125.6], [115.9, 126.1], [112.35, 126.1]], false);
  // yellow / black kerbs around the walkways (as on the CCTV views)
  { const gaps = [[15.15, 17.35], [22.65, 24.9], [76.9, 80.55], [88.1, 91.75], [95.3, 98.9], [106.15, 109.8], [111.45, 115.1]]; let ys = 13; gaps.forEach(g => { kerb(g0, [115.2, ys], [115.2, g[0]]); ys = g[1]; }); kerb(g0, [115.2, ys], [115.2, 122.6]); }
  // building floor (finished floor level)
  F(g0, [[27.2, 15.45], [112.3, 15.45], [112.3, 109.5], [27.2, 109.5]], 0.01, M('#E3E6EA'));
  F(g0, [[27.2, 109.5], [112.3, 109.5], [112.3, 122.75], [27.2, 122.75]], 0.012, M('#EEF1F6'));
  /* FRONT TERRACE AS BUILT (aerial video fitted to the façade, 2.8 px rms; symmetric about x = 70.1): strip at floor level behind a black
     granite wall, two hex-tiled wings at kerb level with the stepped octagons, two ramps between black walls, five curved steps, zig-zag foot */
  { const P = out.site, AX = 70.1, W0 = GR + 0.15, bt = bagger(), blk = M('#26272B', 'panel', [0.6, 0.6], { rough: 0.22 }), hexT = M('#FFFFFF', 'hexT', [0.75, 0.75]), stp = M('#D3C5B0', 'slabG', [1.2, 1.2], { rough: 0.5 }), ris = M('#FFFFFF', 'giallo', [1.1, 1.1], { rough: 0.5 }), rmp = M('#AFA296', 'paver', [0.8, 0.8], { rough: 0.85 }),
      redT = M('#85605A', 'paver', [1.2, 1.2]), beiT = M('#CDB792', 'paver', [1.2, 1.2]), ylw = M('#C7A04C', 'plaster', 1.5);
    const pr = (pts, h0, h1, mat) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))), { depth: h1 - h0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, h0, 0); return bt.add(g, mat); };
    // wall panel from a to b with a top that slopes from ha to hb
    const slab = (a, b, th, ha, hb, mat) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), g = new THREE.ExtrudeGeometry(new THREE.Shape([[0, GR], [L, GR], [L, hb], [0, ha]].map(p => new THREE.Vector2(p[0], p[1]))), { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); g.rotateY(-Math.atan2(dy, dx)); g.translate(X(a[0]), 0, Z(a[1])); return bt.add(g, mat); };
    const wallP = (pts, th, mat) => { for (let i = 0; i < pts.length - 1; i++) slab(pts[i], pts[i + 1], th, pts[i][2], pts[i + 1][2], mat); pts.slice(1, -1).forEach(p => bt.cyl([p[0], p[1], GR], [p[0], p[1], p[2]], th / 2, mat, 12)); };
    const surf = (pts, mat) => { const p = [], u = []; pts.forEach(q => { p.push(X(q[0]), q[2], Z(q[1])); u.push(X(q[0]), -Z(q[1])); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const a = [p[3] - p[0], p[5] - p[2]], b = [p[6] - p[0], p[8] - p[2]], up = a[1] * b[0] - a[0] * b[1] > 0, ix = []; for (let i = 1; i < pts.length - 1; i++) up ? ix.push(0, i, i + 1) : ix.push(0, i + 1, i); g.setIndex(ix); g.computeVertexNormals(); return bt.add(g, mat); };
    const mir = pts => pts.map(p => { const q = p.slice(); q[0] = 2 * AX - p[0]; return q; }), both = (pts, fn) => { fn(pts); fn(mir(pts)); };
    // strip along the façade at floor level and its black front wall
    pr([[41.2, 123.2], [99.2, 123.2], [99.2, 125.3], [41.2, 125.3]], GR, 0.0, stp);
    both([[43.4, 125.4, 0.07], [64.1, 125.4, 0.07]], p => wallP(p, 0.34, blk));
    // wings (hex tiles, yellow / black kerb), walls beside the ramps, ramps
    const wing = [[43.4, 125.4], [43.8, 127.0], [45.45, 127.9], [45.5, 130.6], [48.0, 133.45], [52.6, 133.4], [54.6, 137.3], [58.8, 137.5], [60.8, 135.5], [61.7, 135.6], [61.7, 132.4], [64.3, 128.0], [64.1, 125.4]];
    both(wing, p => pr(p, GR, W0, hexT)); both(wing.slice(1, 10), p => kerbPath(P, p, false, 0.24, 0.2));
    both([[64.1, 125.4, 0.07], [64.3, 128.0, 0.07], [61.7, 132.4, -0.34], [61.7, 135.7, -0.6]], p => wallP(p, 0.32, blk));
    both([[65.9, 130.3, 0.07], [64.4, 133.1, -0.34], [64.1, 135.7, -0.6]], p => wallP(p, 0.32, blk));
    both([[64.3, 128.0, 0.0], [65.9, 130.3, 0.0], [64.4, 133.1, -0.52], [61.7, 132.4, -0.52]], p => surf(p, rmp)); both([[61.7, 132.4, -0.52], [64.4, 133.1, -0.52], [64.1, 135.9, GR + 0.02], [61.7, 135.9, GR + 0.02]], p => surf(p, rmp));
    // landing, five curved steps with dark nosings
    const cY = 125.2, R = [7.0, 7.45, 7.9, 8.3, 8.75], A0 = 52 * Math.PI / 180, A1 = 128 * Math.PI / 180, arc = (r, a, b, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; o.push([AX + r * Math.cos(t), cY + r * Math.sin(t)]); } return o; };
    pr([[64.1, 125.3], [64.3, 128.0], [65.9, 130.3]].concat(arc(R[0], A1, A0, 40), [[74.3, 130.3], [75.9, 128.0], [76.1, 125.3]]), GR, -0.03, ris); pr([[64.1, 125.3], [64.3, 128.0], [65.9, 130.3]].concat(arc(R[0] + 0.02, A1, A0, 40), [[74.3, 130.3], [75.9, 128.0], [76.1, 125.3]]), -0.03, 0.0, stp);
    for (let k = 0; k < 4; k++) pr(arc(R[k + 1], A1, A0, 40).concat(arc(R[k], A0, A1, 40)), GR, -0.15 * (k + 1) - 0.03, ris);
    R.forEach((r, k) => k && pr(arc(r + 0.02, A1, A0, 40).concat(arc(R[k - 1] - 0.01, A0, A1, 40)), -0.15 * k - 0.03, -0.15 * k, stp));
    { const ln = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 0.05, ny = (b[0] - a[0]) / L * 0.05; F(P, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], GR + 0.014, ylw); };
      [67.27, 70.1, 72.93].forEach(x => { ln([x - 0.98, 135.28], [x, 136.62]); ln([x, 136.62], [x + 0.98, 135.28]); }); both([[52.0, 133.9], [54.2, 137.78], [58.9, 138.0], [60.6, 136.3]], p => { for (let i = 0; i < 3; i++) ln(p[i], p[i + 1]); }); }
    // zig-zag foot (hex tiles, kerb on the road edge)
    const zz = [[64.1, 135.6], [65.86, 134.2], [67.27, 136.1], [68.69, 134.2], [70.1, 136.1], [71.5, 134.2], [72.93, 136.1], [74.34, 134.2], [76.1, 135.6]];
    pr(zz.concat(arc(R[4], A0, A1, 40)), GR, W0, hexT); kerbPath(P, zz, false, 0.24, 0.2);
    // stepped octagons: black granite rims, red / beige / red fields, flagpoles
    const oct = (c, r, h0, h1, mat) => { const p = []; for (let k = 0; k < 8; k++) { const t = (22.5 + 45 * k) * Math.PI / 180; p.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } pr(p, h0, h1, mat); };
    [[[49.55, 129.4], 7.05], [[57.1, 133.7], 4.9]].forEach(q => both([q[0]], cs => { const c = cs[0]; [[3.8, 0.4, redT], [2.6, 0.62, beiT], [1.45, 0.85, redT]].forEach(t => { oct(c, t[0], GR, GR + t[1], blk); oct(c, t[0] - 0.26, GR + t[1] - 0.05, GR + t[1] + 0.012, t[2]); });
      bt.cyl([c[0], c[1], GR + 0.85], [c[0], c[1], GR + q[1]], 0.06, C.pole, 10, 0.03); bt.cyl([c[0], c[1], GR + 0.85], [c[0], c[1], GR + 0.9], 0.2, C.pole, 14); bt.cyl([c[0], c[1], GR + q[1]], [c[0], c[1], GR + q[1] + 0.07], 0.05, C.pole, 10); }));
    // stairs at both ends of the strip: five granite steps between rectangular walls (black outside, mottled granite inside)
    [[41.1, 43.2], [96.95, 98.95]].forEach(s => { for (let k = 1; k <= 5; k++) bt.box(s[0], s[1], 125.3 + (k - 1) * 0.4, 125.3 + k * 0.4, GR, -0.15 * k - 0.03, ris); for (let k = 0; k < 6; k++) bt.box(s[0], s[1], 125.3 + (k - 1) * 0.4, 125.3 + k * 0.4 + 0.02, -0.15 * k - 0.03, -0.15 * k, stp);
      [[s[0] - 0.24, s[0], 1], [s[1], s[1] + 0.24, -1]].forEach(w => { bt.box(w[0], w[1], 125.3, 127.45, GR, 0.05, blk); bt.box(w[0] - 0.01, w[1] + 0.01, 125.3, 127.47, 0.05, 0.075, stp); const f = w[2] > 0 ? w[1] : w[0]; bt.box(f - 0.012, f + 0.012, 125.3, 127.3, GR, 0.05, ris); }); });
    bt.box(98.95, 99.2, 123.3, 125.3, GR, 0.05, blk); bt.box(98.94, 99.21, 123.3, 125.32, 0.05, 0.075, stp); pr([[40.15, 123.2], [41.25, 123.2], [41.25, 125.3], [40.15, 125.3]], GR, 0.0, stp); bt.box(40.0, 40.2, 123.3, 125.5, GR, 0.07, blk); bt.box(40.0, 40.9, 125.3, 125.5, GR, 0.07, blk);
    // dispatch apron: light concrete, higher than the road along its west side (black granite wall), flush with the road at the south and east edges
    { const x0a = 27.4, x1a = 40.5, y0a = 123.3, y1a = 143.1, nx = 6, ny = 12, P_ = [], U_ = [], I_ = [], hA = (x, y) => { const u = (x - x0a) / (x1a - x0a), v = Math.max(0, Math.min(1, (y - 134) / (y1a - 134))); return 0.36 * (1 - u) * (1 - v * v * (3 - 2 * v)); };
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0a + (x1a - x0a) * i / nx, y = y0a + (y1a - y0a) * j / ny; P_.push(X(x), GR + 0.018 + hA(x, y), Z(y)); U_.push(X(x), -Z(y)); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I_.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P_, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U_, 2)); g.setIndex(I_); g.computeVertexNormals(); bt.add(g, M('#A5A49E', 'plaster', 4));
      F(P, [[27.2, 143.1], [40.9, 143.1], [40.9, 143.5], [27.2, 143.5]], GR + 0.016, M('#8A8882', 'plaster', 2)); F(P, [[40.5, 126.5], [40.8, 126.5], [40.8, 143.1], [40.5, 143.1]], GR + 0.016, M('#8A8882', 'plaster', 2));
      for (let j = 0; j < ny; j++) { const ya = y0a + (y1a - y0a) * j / ny, yb = y0a + (y1a - y0a) * (j + 1) / ny; slab([27.28, ya], [27.28, yb], 0.26, GR + 0.1 + hA(x0a, ya), GR + 0.1 + hA(x0a, yb), blk); } }
    bt.flush(P); }
  // mosque block: paving, kerbs, raised black-granite planters (no planting, as on the site photos)
  C.flow && F(g0, [[37.9, 153.6], [90.2, 153.6], [91.6, 154.4], [92.4, 156], [92.4, 175.8], [38.9, 175.8], [37.9, 174.8]], GR + 0.15, C.flow); kerbPath(g0, [[44.4, 175.8], [92.4, 175.8]], false); kerbPath(g0, [[94.0, 153.6], [90.2, 153.6], [44.4, 153.6]], false);
  F(g0, [[37.8, 154.5], [44.3, 154.5], [44.3, 174.9], [37.8, 174.9]], GR + 0.155, C.asphalt); kerbPath(g0, [[44.4, 153.6], [39.4, 153.6], [39.0, 154.0], [39.4, 154.5], [44.4, 154.5], [44.4, 174.9], [38.4, 174.9], [38.0, 175.3], [38.6, 175.8], [44.4, 175.8]], false);
  { const bt = bagger(), blk = M('#26272B', 'panel', [0.6, 0.45], { rough: 0.22 }), cop = M('#3B3C40', null, 0, { rough: 0.3 });
    [[[45.5, 154.6], [66.3, 154.6], [56.1, 167.7], [56.1, 171.0], [51.6, 174.3], [45.5, 174.3]], [[85.6, 154.4], [89.6, 154.4], [91.1, 155.2], [91.6, 156.6], [91.6, 174.3], [70.6, 174.3], [81.2, 160.8], [81.2, 157.7]]].forEach(g => {
      g.forEach((p, i) => { const q = g[(i + 1) % g.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; bt.rbox((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, L + 0.2, 0.22, a, GR + 0.1, GR + 0.95, blk); bt.rbox((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, L + 0.26, 0.28, a, GR + 0.95, GR + 1.0, cop); });
      F(out.site, g, GR + 0.78, C.dirt); });
    bt.flush(out.site); }
  // parking bays
  const pline = (x0, x1, y) => B(g0, x0, x1, y - 0.06, y + 0.06, GR + 0.005, GR + 0.02, C.line, { cast: false });
  for (let k = 0; k <= 8; k++) B(g0, 39.0, 44.0, 154.7 + k * 2.5 - 0.05, 154.7 + k * 2.5 + 0.05, GR + 0.156, GR + 0.165, C.line, { cast: false });
  for (let k = 0; k <= 3; k++) { pline(26.3, 31.2, 186.0 + k * 2.55); pline(36.8, 41.2, 186.0 + k * 2.55); }
  // south-west yard: L-shaped island with a lamp (CCTV Wall 1 / Wall 2, key plan)
  { const isl = [[25.0, 193.6], [25.0, 185.9], [25.5, 185.1], [26.2, 184.8], [30.2, 184.8], [30.6, 185.2], [30.2, 185.65], [26.1, 185.65], [26.1, 193.6]]; F(g0, isl, GR + 0.18, C.flow); kerbPath(g0, isl, true); }
  // paving around the utility blocks: kerb lines measured on the photos (the kerb is plain grey concrete along the generator building)
  { const S1 = [[37.2, 181.9], [37.6, 181.0], [38.6, 180.72], [43.0, 180.8], [60.0, 181.15], [75.0, 181.8], [84.0, 181.95], [107.0, 182.1], [113.4, 182.15], [115.3, 182.8], [116.1, 184.2], [116.2, 186.0], [116.2, 197.4], [115.6, 198.8], [114.2, 199.4], [76.4, 199.4], [76.4, 203.2], [41.9, 203.5], [31.0, 203.8], [30.8, 197.6], [36.8, 197.4], [36.8, 195.9], [41.4, 195.9], [41.4, 183.7], [38.4, 183.4]];
    F(g0, S1, GR + 0.15, C.flow); kerbPath(g0, [[37.2, 181.9], [37.6, 181.0], [38.6, 180.72], [43.0, 180.8], [60.0, 181.15], [71.0, 181.63]], false); kerbPath(g0, [[75.4, 181.82], [81.1, 181.9]], false); kerbPath(g0, [[107.0, 182.1]].concat(S1.slice(8), [S1[0]]), false); [[[71.0, 181.63], [75.4, 181.82]], [[83.6, 181.94], [107.0, 182.1]]].forEach(k => kerb(g0, k[0], k[1], 0.24, 0.2, 0, C.kerbJ));
    const S2 = [[101.0, 162.3], [101.0, 153.6], [101.8, 152.9], [113.5, 152.9], [115.1, 153.5], [115.7, 155.0], [115.7, 174.2], [115.1, 176.2], [113.4, 177.2], [107.5, 177.2], [107.5, 162.3]]; F(g0, S2, GR + 0.15, C.flow); kerbPath(g0, S2.slice(0, 10), false);
    F(g0, [[92.4, 154.6], [94.0, 153.6], [95.0, 153.6], [95.0, 177.0], [92.4, 177.0]], GR + 0.15, C.flow); kerbPath(g0, [[94.0, 153.6], [95.0, 153.6]], false); RB(g0, 95.0, 158.0, 8.8, 0.12, 90, GR, GR + 0.155, C.kerbG, { cast: false }); kerbPath(g0, [[92.4, 175.8], [92.4, 177.0], [95.0, 177.0], [95.0, 173.2]], false); }
  // south verge along the boundary wall
  { const v = [[30.5, yS(30.5) - 0.12], [30.5, yS(30.5) - 1.6], [119.0, yS(119) - 1.6], [119.0, yS(119) - 0.12]]; F(g0, v, GR + 0.14, C.dirt); kerbPath(g0, v, false); F(g0, [[22.6, 211.0], [22.6, 205.2], [30.5, 205.2], [30.5, 211.0]], GR + 0.15, C.flow); kerbPath(g0, [[22.6, 210.6], [22.6, 205.2], [30.5, 205.2], [30.5, yS(30.5) - 1.6]], false); }
  // lane markings: front road, east service road (two lanes) and the north truck road (none on the street between the utility blocks)
  const dash = [];
  for (let x = 11; x < 154; x += 2.4) dash.push([x + 0.5, 145.3, 1.0, 0.12, GR + 0.002, GR + 0.012]);
  for (let x = 22; x < 128; x += 2.4) dash.push([x + 0.5, -6.6, 1.0, 0.12, GR + 0.002, GR + 0.012]);
  [121.5, 135.0].forEach(x => { for (let y = -10; y < 139; y += 2.4) dash.push([x, y + 0.5, 0.12, 1.0, GR + 0.002, GR + 0.012]); });
  for (let y = -4; y < 200; y += 2.4) dash.push([15.2, y + 0.5, 0.12, 1.0, GR + 0.002, GR + 0.012]);
  [119.9, 133.6].forEach(x => { for (let y = 154; y < 197; y += 2.4) { if (y > 165 && y < 169) continue; dash.push([x, y + 0.5, 0.12, 1.0, GR + 0.002, GR + 0.012]); } });
  IB(g0, M('#B5B2A9'), dash, false);
  // speed humps (yellow / black) on the east road
  { const hm = M('#FFFFFF', 'curb', [0.5, 1]); RB(g0, 121.3, 131.5, 11.6, 0.42, 0, GR, GR + 0.055, hm, { cast: false }); RB(g0, 120.9, 167.6, 9.8, 0.42, 3, GR, GR + 0.055, hm, { cast: false }); RB(g0, 133.9, 167.9, 11.2, 0.42, 0, GR, GR + 0.055, hm, { cast: false }); }
  // one large transparent layer of dust drifts, oil stains, tyre marks and repair patches over the asphalt
  { const w = 1280, h = 1920, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), sx = w / 158, sy = h / 236, px = x => (x + 0.6) * sx, py = y => (y + 24.2) * sy;
    const soft = (x, y, rx, ry, a, col, al) => { g.save(); g.translate(px(x), py(y)); g.rotate(a); g.scale(rx * sx, ry * sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(' + col + ',' + al + ')'); q.addColorStop(0.55, 'rgba(' + col + ',' + al * 0.55 + ')'); q.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    for (let i = 0; i < 420; i++) soft(rnd() * 157, -24 + rnd() * 235, 1.5 + rnd() * 9, 0.8 + rnd() * 4, rnd() * 3.14, rnd() < 0.62 ? '196,178,150' : '40,40,42', 0.03 + rnd() * 0.09);
    for (let i = 0; i < 90; i++) soft(10 + rnd() * 11, -6 + rnd() * 210, 1.2 + rnd() * 5, 1 + rnd() * 6, rnd() * 3.14, rnd() < 0.85 ? '190,168,132' : '48,44,40', 0.06 + rnd() * 0.12);
    const lane = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const o = (rnd() - 0.5) * 7, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, a = rnd() * 0.7, b = a + 0.15 + rnd() * 0.5; g.strokeStyle = rnd() < 0.6 ? 'rgba(28,28,30,' + (0.02 + rnd() * 0.05) + ')' : 'rgba(205,190,162,' + (0.015 + rnd() * 0.035) + ')'; g.lineWidth = (0.14 + rnd() * 0.22) * sx; g.beginPath(); g.moveTo(px(x0 + dx * a + nx * o), py(y0 + dy * a + ny * o)); g.quadraticCurveTo(px(x0 + dx * (a + b) / 2 + nx * (o + rnd() - 0.5)), py(y0 + dy * (a + b) / 2 + ny * (o + rnd() - 0.5)), px(x0 + dx * b + nx * o), py(y0 + dy * b + ny * o)); g.stroke(); } };
    lane(12, 146, 152, 146, 70); lane(121.5, -10, 121.5, 200, 60); lane(135, -10, 135, 200, 60); lane(16, -4, 16, 205, 60); lane(30, 179, 114, 179, 46); lane(22, -7, 128, -7, 34); lane(60, 141, 40, 128, 20);
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(52,52,54,' + (0.10 + rnd() * 0.16) + ')'; g.fillRect(px(rnd() * 150), py(rnd() * 200), (0.6 + rnd() * 3.2) * sx, (0.5 + rnd() * 2) * sy); }
    for (let i = 0; i < 60; i++) { let x = rnd() * 155, y = -10 + rnd() * 215; g.strokeStyle = 'rgba(34,34,36,' + (0.16 + rnd() * 0.18) + ')'; g.lineWidth = 0.6 + rnd() * 0.7; g.beginPath(); g.moveTo(px(x), py(y)); for (let k = 0; k < 7; k++) { x += (rnd() - 0.5) * 2.2; y += (rnd() - 0.5) * 2.2; g.lineTo(px(x), py(y)); } g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(158, 236), stdM({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(X(-0.6 + 79), GR + 0.006, Z(-24.2 + 118)); m.receiveShadow = true; m.renderOrder = -1; m.userData.noAO = true; g0.add(m); }
  // cast-iron covers in the asphalt (site photos)
  [[118.4, 152.2], [119.6, 155.2], [85.6, 180.0], [98.5, 180.4], [119.2, 163.4]].forEach(p => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 24), M('#4A4B4D', 'panel', [0.13, 0.13], { metal: 0.4, rough: 0.6 })); c.position.set(X(p[0]), GR + 0.012, Z(p[1])); c.receiveShadow = true; g0.add(c); });
  // east road medians and the parking island (paver infill, painted kerbs)
  island(g0, [128.15, 16.2], [128.15, 54.2], 1.7, C.flow); island(g0, [128.15, 75.8], [128.15, 123.7], 1.7, C.flow); island(g0, [142.1, 5.9], [142.1, 24.2], 1.8, C.flow); island(g0, [142.25, 132.8], [142.25, 151.5], 1.6, C.flow); island(g0, [127.75, 158.8], [127.05, 179.3], 2.5, C.flow);

  /* ---------- trees: only the two saplings on the west strip (the photos and the aerial show no other planting) ---------- */
  const trees = [[4.6, 187.5, 1.0], [5.2, 171.0, 0.8]];
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const inst = (geo, mat, n, fn, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { fn(i); m.setMatrixAt(i, M4); } m.castShadow = cast !== false; m.receiveShadow = true; out.site.add(m); return m; };
  inst(new THREE.CylinderGeometry(0.03, 0.06, 1, 6), C.trunk, trees.length, i => { const p = trees[i]; M4.compose(V.set(X(p[0]), GR + p[2] * 1.6, Z(p[1])), Q.identity(), SV.set(1, p[2] * 3.2, 1)); });
  { const lf = new THREE.ConeGeometry(0.09, 0.3, 3); lf.scale(1, 1, 0.25); inst(lf, M('#5F6E45', null, 0, { rough: 0.9, side: THREE.DoubleSide }), trees.length * 260, i => { const p = trees[(i / 260) | 0], t = rnd(), h = p[2] * (0.9 + t * 2.7), r = p[2] * 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.7) * Math.sqrt(rnd()), a = rnd() * 6.28; Q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 6, rnd() * 3)); M4.compose(V.set(X(p[0]) + Math.cos(a) * r, GR + h, Z(p[1]) + Math.sin(a) * r), Q, SV.set(1, 1 + rnd(), 1)); }); Q.identity(); }

  /* ---------- vehicles ---------- */
  const carCols = ['#F2F2F0', '#B9BEC4', '#22272E', '#8E1B1E', '#D9DBDE', '#23395C', '#F2F2F0', '#5F666E'];
  const carB = extEW([[62 - 2.28, 0.3], [62 + 2.28, 0.3], [62 + 2.32, 0.62], [62 + 2.05, 0.86], [62 + 1.05, 0.97], [62 - 1.75, 1.0], [62 - 2.24, 0.93], [62 - 2.33, 0.6]], 108.5 - 0.89, 108.5 + 0.89), carG = extEW([[62 - 1.95, 0.97], [62 + 1.1, 0.95], [62 + 0.35, 1.42], [62 - 1.35, 1.44]], 108.5 - 0.74, 108.5 + 0.74), carR = extEW([[62 - 1.42, 1.42], [62 + 0.42, 1.4], [62 + 0.3, 1.47], [62 - 1.25, 1.49]], 108.5 - 0.72, 108.5 + 0.72);
  const carW = mergeG([[-1.42, -0.8], [-1.42, 0.8], [1.42, -0.8], [1.42, 0.8]].map(w => { const g = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 18); g.rotateX(Math.PI / 2); g.translate(w[0], 0.33, w[1]); return g; })), carH = mergeG([[-1.42, -0.92], [-1.42, 0.92], [1.42, -0.92], [1.42, 0.92]].map(w => { const g = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14); g.rotateX(Math.PI / 2); g.translate(w[0], 0.33, w[1]); return g; }));
  const car = (sx, sy, ang, ci) => { const g = new THREE.Group(), col = M(carCols[ci % carCols.length], null, 0, { rough: 0.28, metal: 0.25 }); [[carB, col], [carR, col], [carG, C.glassDk], [carW, C.seal], [carH, C.alum]].forEach(q => { const m = new THREE.Mesh(q[0], q[1]); m.castShadow = true; m.receiveShadow = true; g.add(m); }); g.position.set(X(sx), GR, Z(sy)); g.rotation.y = -ang * Math.PI / 180; out.site.add(g); return g; };
  [[41.4, 158.6, 0], [41.2, 163.6, 0], [41.4, 171.0, 0], [28.9, 189.9, 0], [39.1, 187.3, 0], [38.9, 129.8, -90, 7], [43.3, 129.9, -90, 2], [24.5, 133.4, 180, 0], [24.4, 136.7, 0, 2], [135.3, 197.0, -6, 0]].forEach((c, i) => { const m = car(c[0], c[1], c[2], c[3] != null ? c[3] : i); if (i < 3) m.position.y = GR + 0.155; });

  /* ================= MAIN FACTORY BUILDING ================= */
  const S = out.shell, x0 = 26.75, x1 = 112.75, y0 = 15.0, y1 = 123.2, t = 0.45, xr = (x0 + x1) / 2, He = 8.2, Hr = 10.3, Hc = 4.0, FFZ = 4.1;
  // levels above the factory FFL (= road +0.90), from the architectural + shop-drawing elevations: band and first floor +4.10 (road +5.00),
  // eave +7.50 (road +8.40), ridge +11.10 (road +12.00); utility buildings keep their road-based levels (GR + …)
  const gable = h => [[x0, h], [x1, h], [x1, He], [xr, Hr], [x0, He]];
  const plinth = M('#A9A69E', 'plaster', 2), acp = M('#C4C9CE', 'vpanel', [1.3, 1]), bronze = M('#8B7457', 'plaster', 3);
  // east wall: beige plaster base + white panels above; west wall (site photos): white panels down to a 0.6 m concrete plinth, beige only where the
  // south dock base wraps the corner
  [[x0, x0 + t], [x1 - t, x1]].forEach((w, i) => { const yb = 121.0;
    if (i === 0) { B(S, w[0], w[1], y0, y1, GR, GR + 0.75, plinth, { occ: 1 }); B(S, w[0], w[1], y0, y1, GR + 0.75, He, C.clad, { occ: 1 }); }
    else { B(S, w[0], w[1], y0, y1, GR, Hc, C.plaster, { occ: 1 }); B(S, w[0], w[1], y0, y1, Hc, He, C.clad, { occ: 1 }); B(S, w[0] - 0.05, w[1] + 0.05, y0, y1, Hc - 0.12, Hc + 0.05, C.facadeDk, { cast: false }); }
    B(S, w[0] - 0.08, w[1] + 0.08, y0 - 0.08, y1 + 0.08, He, He + 0.18, C.facadeDk); B(S, w[0] - 0.03, w[1] + 0.03, y0, y1, GR, GR + 0.35, C.base, { cast: false }); });
  // white PVC rainwater downpipes every ~6 m on the two eave walls (photos), kept clear of doors and windows
  { const dp = [], free = (y, R) => !R.some(r => y > r[0] - 0.4 && y < r[1] + 0.4);
    const RW = [[22.5, 24.0], [44.0, 45.5], [65.5, 67.0], [106.0, 107.5]], RE = [[15.45, 17.05], [19.05, 20.75], [22.95, 24.6], [27.9, 29.95], [31.8, 33.85], [34.85, 36.9], [39.1, 41.15], [42.95, 45.0], [48.85, 51.2], [58.3, 62.1], [64.2, 69.0], [72.0, 75.4], [77.2, 80.25], [82.3, 88.0], [88.4, 91.45], [95.6, 98.6], [104.6, 109.5], [111.0, 123.2]];
    for (let y = 19.0; y < 121; y += 6.2) { if (free(y, RW)) dp.push([x0 - 0.09, y, 0.11, 0.11, GR + 0.2, He - 0.15]); if (free(y, RE)) dp.push([x1 + 0.09, y, 0.11, 0.11, GR + 0.2, He - 0.15]); }
    IB(S, C.white, dp, false); }
  // north gable wall
  { const xn = 59.7;   // beige plaster base only along the dock end (photos); further east white panels down to a concrete plinth
    B(S, x0, xn, y0, y0 + t, GR, Hc, C.plaster, { occ: 1 }); B(S, xn, x1, y0, y0 + t, GR, GR + 0.6, plinth, { occ: 1 }); B(S, xn, x1, y0, y0 + t, GR + 0.6, Hc, C.clad, { occ: 1 });
    EW(S, poly(gable(Hc)), y0, y0 + t, C.clad, { occ: 1 }); B(S, x0, x1, y0 - 0.03, y0 + t, GR, GR + 0.35, C.base, { cast: false });
    B(S, x0, xn, y0 - 0.05, y0 + t, Hc - 0.12, Hc + 0.05, C.facadeDk, { cast: false }); }
  // south gable wall (behind the façade) with the curtain-wall opening
  B(S, x0, 62.6, y1 - t, y1, GR, He, C.plaster, { occ: 1 }); B(S, 77.6, x1, y1 - t, y1, GR, He, C.plaster, { occ: 1 }); EW(S, poly([[x0, He], [x1, He], [xr, Hr]]), y1 - t, y1, C.plaster, { occ: 1 });
  B(S, 62.6, 77.6, y1 - t, y1, GR, 0, C.base);
  // roof (gable, ridge north-south) + ridge cap + gutters
  const R = out.roof, ov = 0.45, sl = (Hr - He) / (xr - x0);
  [[x0 - ov, xr, 1], [xr, x1 + ov, -1]].forEach(r => { const run = r[1] - r[0], len = Math.hypot(run, run * sl), m = new THREE.Mesh(boxG(len, 0.22, y1 - y0 + 2 * ov), C.roof);
    const hm = He + ((r[0] + r[1]) / 2 - (r[2] > 0 ? x0 : x1)) * sl * r[2]; m.position.set(X((r[0] + r[1]) / 2), hm + 0.11, Z((y0 + y1) / 2)); m.rotation.z = Math.atan(sl) * r[2]; put(R, m, { occ: 1 }); });
  B(R, xr - 0.35, xr + 0.35, y0 - ov, y1 + ov, Hr + 0.1, Hr + 0.32, C.facadeDk);
  [x0 - ov, x1 + ov].forEach(x => B(R, x - 0.18, x + 0.18, y0 - ov, y1 + ov, He - 0.14, He + 0.06, M('#CDD0CD', null, 0, { rough: 0.5, metal: 0.2 })));
  ceilRect(x0, x1, y0, y1, He - 0.3);
  XW(xr, 123.22, x1 - x0, 0); out.xw[out.xw.length - 1][3] = 10; XW(xr, 15.22, x1 - x0, 0); XW(26.97, (y0 + y1) / 2, y1 - y0, 90); XW(112.52, (y0 + y1) / 2, y1 - y0, 90); out.xw.slice(-3).forEach(w => w[3] = 5);
  // north dock doors, seals, canopy, stairs, personnel doors
  F(out.ground, [[43.9, 14.9], [43.9, 5.0], [42.6, 0.6], [32, 0.5], [10.2, 2.0], [21.2, 12.6], [21.6, 12.8], [26.75, 12.8], [26.75, 14.9]], GR + 0.014, M('#AEACA5', 'plaster', 4)); kerbPath(out.ground, [[44.05, 13.9], [44.05, 5.0]], false);
  F(out.ground, [[45.2, 15], [45.2, 8.7], [46.0, 7.9], [113.4, 7.9], [115.2, 9.7], [115.2, 13], [112.75, 13], [112.75, 15]], GR + 0.15, M('#9F735C', 'hexP', [0.9, 0.78])); kerbPath(out.ground, [[45.2, 14.8], [45.2, 8.7], [46.0, 7.9], [113.4, 7.9], [115.2, 9.7], [115.2, 13]], false);
  const shN = M('#3A629C', 'shutter', [1, 0.12]);   // NW dock end (site photos), from the corner: pink door + steel steps, roller shutter, 2 levellers
  { const fab = M('#2A2D31', 'shutter', [1, 0.35], { rough: 0.9 }); [36.8, 42.1].forEach(cx => { B(S, cx - 1.3, cx + 1.3, y0 - 0.04, y0 - 0.01, 0, 3.0, shN, { cast: false });
    [-1, 1].forEach(sg => { B(S, Math.min(cx + sg * 1.3, cx + sg * 1.75), Math.max(cx + sg * 1.3, cx + sg * 1.75), y0 - 0.62, y0, -0.05, 3.25, fab); B(S, Math.min(cx + sg * 1.12, cx + sg * 1.3), Math.max(cx + sg * 1.12, cx + sg * 1.3), y0 - 0.64, y0 - 0.6, 0.15, 3.0, fab); });
    const hd = new THREE.Mesh(boxG(3.6, 0.16, 0.95), fab); hd.position.set(X(cx), 3.45, Z(y0 - 0.47)); hd.rotation.x = -0.22; put(S, hd); B(S, cx - 1.78, cx + 1.78, y0 - 0.97, y0 - 0.93, 2.45, 3.35, fab);
    B(S, cx - 1.6, cx + 1.6, y0 - 0.6, y0, GR, -0.16, C.concrete); B(S, cx - 1.1, cx + 1.1, y0 - 0.5, y0, -0.16, 0.0, C.steelB); B(S, cx - 1.05, cx + 1.05, y0 - 0.62, y0 - 0.5, -0.12, -0.02, C.steelB);
    [-1.15, 1.15].forEach(d => B(S, cx + d - 0.2, cx + d + 0.2, y0 - 0.74, y0 - 0.6, -0.55, -0.12, C.seal)); }); }
  B(S, 30.8, 33.4, y0 - 0.07, y0 - 0.02, 0, 3.0, shN, { cast: false }); B(S, 30.7, 33.5, y0 - 0.14, y0, 3.0, 3.15, C.steelB); IB(S, C.steelB, [[30.72, y0 - 0.08, 0.1, 0.12, 0, 3.0], [33.48, y0 - 0.08, 0.1, 0.12, 0, 3.0]], false); B(S, 30.7, 33.5, y0 - 0.6, y0, GR, 0, C.concrete);
  // pink steel door 0.7 m from the NW corner; concrete landing + steps running down westwards along the wall, white tubular rail (photo IMG_2800)
  B(S, 27.45, 28.55, y0 - 0.06, y0, 0, 2.2, C.pinkD, { cast: false }); IB(S, C.pinkF, [[28.0, y0 - 0.07, 1.22, 0.06, 2.2, 2.27], [27.42, y0 - 0.07, 0.06, 0.06, 0, 2.27], [28.58, y0 - 0.07, 0.06, 0.06, 0, 2.27]], false);
  { const st = C.concrete; B(S, 27.3, 29.0, y0 - 1.35, y0, GR, -0.02, st); for (let k = 1; k <= 4; k++) B(S, 27.3 - k * 0.28, 27.3 - (k - 1) * 0.28, y0 - 1.35, y0, GR, -0.02 - k * 0.18, st);
    const rl = M('#F2F3F1'); IB(S, rl, [[29.0, y0 - 1.33, 0.05, 0.05, 0, 1.0], [27.3, y0 - 1.33, 0.05, 0.05, 0, 1.0], [26.2, y0 - 1.33, 0.05, 0.05, GR + 0.2, GR + 1.0]], false);
    beam(S, [29.0, y0 - 1.33, 1.0], [27.3, y0 - 1.33, 1.0], 0.045, 0.045, rl); beam(S, [27.3, y0 - 1.33, 1.0], [26.2, y0 - 1.33, GR + 1.9], 0.045, 0.045, rl); beam(S, [29.0, y0 - 1.33, 0.5], [27.3, y0 - 1.33, 0.5], 0.03, 0.03, rl); beam(S, [27.3, y0 - 1.33, 0.5], [26.2, y0 - 1.33, GR + 1.4], 0.03, 0.03, rl); }
  // galvanised steel truss frame standing against the north wall between the docks and the middle stair (photos)
  { const gs = M('#B7BCC1', null, 0, { shininess: 50 }, true), fa = 46.2, fb = 57.2, ya = y0 - 1.0, yb = y0 - 0.15, hT = GR + 3.6, nb = 5, P = [];
    for (let k = 0; k <= nb; k++) { const x = fa + (fb - fa) * k / nb; [ya, yb].forEach(y => P.push([x, y, 0.1, 0.1, GR, hT])); P.push([x, (ya + yb) / 2, 0.08, yb - ya, hT - 0.1, hT]); }
    [GR + 0.25, GR + 1.55, GR + 2.6, hT - 0.05].forEach(h => [ya, yb].forEach(y => P.push([(fa + fb) / 2, y, fb - fa, 0.08, h - 0.05, h + 0.05]))); IB(S, gs, P);
    for (let k = 0; k < nb; k++) { const x = fa + (fb - fa) * k / nb, x2 = fa + (fb - fa) * (k + 1) / nb; (k % 2 ? [[GR + 1.55, hT - 0.05]] : [[GR + 0.25, GR + 1.55], [GR + 2.6, hT - 0.05]]).forEach(z => { beam(S, [x, ya, z[0]], [x2, ya, z[1]], 0.06, 0.06, gs); beam(S, [x2, ya, z[0]], [x, ya, z[1]], 0.06, 0.06, gs); }); }
    pipeX(S, fa + 2.4, fb - 2.4, (ya + yb) / 2, GR + 2.1, 0.17, C.alum); }
  { const pal = []; [[46.9, 6.9, 1.2], [48.2, 6.9, 1.7], [49.5, 7.0, 1.95], [50.8, 6.9, 1.8], [52.1, 7.0, 1.65], [53.4, 6.9, 1.4], [54.7, 6.9, 0.9], [48.2, 5.8, 1.0], [53.4, 5.8, 0.7]].forEach(q => pal.push([q[0], q[1], 1.2, 1.0, GR, GR + q[2]]));
    IB(S, M('#2A2E33', 'pallet', [1.2, 0.15]), pal); IB(S, M('#3A629C', 'pallet', [1.2, 0.15]), [[59.0, 6.5, 1.2, 1.0, GR, GR + 1.3], [60.1, 6.3, 0.9, 1.0, GR, GR + 1.0]]); IB(S, M('#E9EAE6', 'pallet', [1.2, 0.12]), [[50.1, 5.7, 1.2, 1.0, GR, GR + 0.7], [51.5, 5.7, 1.2, 1.0, GR, GR + 0.7], [57.3, 6.8, 1.2, 1.0, GR, GR + 1.7]]); }
  // north yard: shade structure (8 columns) and the AHU pad behind the factory with AHU-09 / AHU-10
  { const rb = M('#7A5238'), cs = new THREE.Mesh(boxG(16.3, 0.05, 3.9), M('#C9CDD1', 'seam', [0.6, 0.6])); cs.position.set(X(82.25), GR + 5.0, Z(13.2)); cs.rotation.x = -0.09; put(S, cs);
    B(S, 74.1, 90.4, 11.33, 11.47, GR + 4.66, GR + 4.84, rb); const po = []; for (let k = 0; k <= 8; k++) { const x = 74.25 + k * 2.0; po.push([x, 11.55, 0.07, 0.07, GR + 2.75, GR + 4.7]); po.push([x, 14.75, 0.07, 0.07, GR + 2.75, GR + 5.3]); } IB(S, rb, po); }
  { const dk = M('#3B4046'), fas = M('#70767D', 'seam', [0.6, 0.6]);   // CCTV "Wall 11": white screen wall with a door, deck at +2.6 with a rail, a row of dark units, dark fascia
    B(S, 74.1, 90.4, 11.45, 11.65, GR, GR + 2.6, C.plaster); B(S, 75.2, 76.3, 11.39, 11.45, GR + 0.05, GR + 2.2, M('#4A5058'), { cast: false });
    B(S, 74.1, 90.4, 11.45, y0, GR + 2.6, GR + 2.75, C.concrete);
    const un = []; for (let x = 75.2; x < 89.8; x += 1.7) un.push([x, 12.9, 1.2, 1.0, GR + 2.75, GR + 3.85]); IB(S, dk, un);
    { const ld = []; for (let z = GR + 0.3; z < GR + 2.9; z += 0.3) ld.push([74.6, 11.32, 0.45, 0.03, z, z + 0.03]); ld.push([74.38, 11.32, 0.04, 0.04, GR, GR + 3.6], [74.82, 11.32, 0.04, 0.04, GR, GR + 3.6]); IB(S, C.steel, ld, false); }
  }
  out.equip = []; out.mounts = [];
  // fire-alarm hardware on the outdoor AHUs (NFPA 72 / 90A practice): duct smoke detector housing on the supply duct with its sampling
  // tube across the duct, conduit back to a red weatherproof interface-module box fixed next to the AHU control panel (within 0.9 m)
  const detM = M('#E4E6E8'), covM = M('#CBDDEB'), ledM = M('#E0312F'), conM = M('#8E959C'), panM = M('#BFC5CB'), modM = M('#C8283A'), labM = M('#F4F4F4');
  const ductDet = (grp, face, cx, cy, h) => { if (face === 'N') { B(grp, cx - 0.19, cx + 0.19, cy - 0.12, cy, h - 0.11, h + 0.11, detM); B(grp, cx - 0.17, cx + 0.17, cy - 0.135, cy - 0.12, h - 0.09, h + 0.09, covM, { cast: false }); B(grp, cx + 0.11, cx + 0.14, cy - 0.145, cy - 0.135, h + 0.03, h + 0.06, ledM, { cast: false }); }
    else { B(grp, cx - 0.12, cx, cy - 0.19, cy + 0.19, h - 0.11, h + 0.11, detM); B(grp, cx - 0.135, cx - 0.12, cy - 0.17, cy + 0.17, h - 0.09, h + 0.09, covM, { cast: false }); B(grp, cx - 0.145, cx - 0.135, cy + 0.11, cy + 0.14, h + 0.03, h + 0.06, ledM, { cast: false }); } };
  const cond = (grp, pts) => { for (let i = 0; i < pts.length - 1; i++) beam(grp, pts[i], pts[i + 1], 0.035, 0.035, conM); };
  B(S, 91.2, 96.2, 9.35, y0, GR, GR + 0.3, C.concrete);
  // concrete portal frame carrying AHU-09 / AHU-10 at the east end of the walled enclosure (photos): deck, deep front beam, two columns, fan housing below
  const LIFT = 3.2, AG = new THREE.Group(); AG.position.y = LIFT; S.add(AG);
  { const pc = C.plaster, DT = GR + 0.3 + LIFT, fan = M('#D8CDB5');
    B(S, 91.0, 96.4, 9.3, y0, DT - 0.3, DT, pc, { occ: 1 }); B(S, 91.0, 96.4, 9.3, 9.75, DT - 0.8, DT - 0.3, pc);
    [[91.0, 91.5], [95.9, 96.4]].forEach(c => B(S, c[0], c[1], 9.3, 9.8, GR, DT - 0.3, pc, { occ: 1 })); B(S, 90.6, 96.0, 9.32, 9.52, GR, GR + 2.35, pc, { occ: 1 }); B(S, 96.0, 98.0, 9.32, 9.52, GR, GR + 1.3, pc); B(S, 97.8, 98.0, 9.5, y0, GR, GR + 1.3, pc); B(S, 90.4, 90.6, 9.32, 11.6, GR, GR + 2.6, pc, { occ: 1 });
    const fh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.4, 24), fan); fh.rotation.z = Math.PI / 2; fh.position.set(X(93.7), GR + 1.25, Z(12.2)); put(S, fh);
    B(S, 92.6, 94.8, 13.0, y0, GR + 0.3, GR + 2.0, fan); B(S, 91.6, 95.8, 9.9, 14.8, GR + 0.3, GR + 0.4, C.concrete, { cast: false }); }
  const ahuM = M('#E9ECF0', 'ribs', [1.15, 1.15]), ahuD = M('#D3D8DE');
  [[91.5, 93.85, 'AHU-09'], [94.0, 96.0, 'AHU-10']].forEach(u => { const xa = u[0], xb = u[1], top = GR + 2.75;
    B(AG, xa - 0.05, xb + 0.05, 9.7, 14.85, GR + 0.3, GR + 0.45, C.seal, { cast: false }); B(AG, xa, xb, 9.8, 14.75, GR + 0.45, top, ahuM, { occ: 1 });
    B(AG, xa - 0.02, xb + 0.02, 12.4, 13.4, GR + 0.45, top + 0.01, ahuD); B(AG, xa + 0.2, xb - 0.2, 9.75, 9.8, GR + 0.75, GR + 2.45, M('#D9DDE2'), { cast: false });
    { const dm = M('#CDD1D5', 'seam', [0.6, 1.1], { shininess: 70, metal: 0.55, rough: 0.38 }, true), cx = (xa + xb) / 2, yd = 13.25; B(S, cx - 0.48, cx + 0.48, yd - 0.48, yd + 0.48, top + LIFT, 7.0, dm);
      for (let h = top + LIFT + 0.6; h < 7.0; h += 0.9) B(S, cx - 0.52, cx + 0.52, yd - 0.52, yd + 0.52, h, h + 0.05, dm, { cast: false });
      const el = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.48, 6, 10, Math.PI / 2), dm); el.position.set(X(cx - 0.5), 7.0, Z(yd)); put(S, el); }
    { const W = u[2] === 'AHU-09', cx = (xa + xb) / 2, sx = W ? xa : xb, sg = W ? -1 : 1, bx = (a, b) => [Math.min(sx + sg * a, sx + sg * b), Math.max(sx + sg * a, sx + sg * b)];
      ductDet(AG, 'N', cx, 13.9, 2.86);
      { const p = bx(0, 0.22); B(AG, p[0], p[1], 12.85, 13.85, 0.0, 1.0, panM); const h = bx(0.22, 0.24); B(AG, h[0], h[1], 13.3, 13.38, 0.35, 0.65, conM, { cast: false }); }
      { const p = bx(0, 0.14); B(AG, p[0], p[1], 14.05, 14.45, 0.3, 0.7, modM); const l = bx(0.14, 0.15); B(AG, l[0], l[1], 14.1, 14.4, 0.58, 0.65, labM, { cast: false }); }
      cond(AG, [[cx, 13.84, 2.75], [cx, 13.84, top + 0.03], [sx + sg * 0.04, 13.84, top + 0.03], [sx + sg * 0.04, 14.25, top + 0.03], [sx + sg * 0.07, 14.25, 0.7]]); cond(AG, [[sx + sg * 0.07, 14.08, 0.45], [sx + sg * 0.07, 13.85, 0.45]]);
      out.mounts.push({ re: W ? /AHU-0?9$/i : /AHU-10$/i, cx: cx, cy: 12.3, det: { x: cx - 0.05, y: 13.74, z: 2.85 + LIFT, s: 0.3 }, mod: { x: sx + sg * 0.17, y: 14.25, z: 0.45 + LIFT, s: 0.3 } }); }
    out.equip.push({ x0: xa, x1: xb, y0: 9.8, y1: 14.75, h: top + LIFT }); rectXW(xa, xb, 9.8, 14.75); });
  { const dm = M('#CDD1D5', 'seam', [0.6, 1.1], { shininess: 70, metal: 0.55, rough: 0.38 }, true); B(S, 84.6, 94.4, 12.77, 13.73, 7.02, 7.98, dm); for (let x = 85.2; x < 94.4; x += 1.2) B(S, x, x + 0.05, 12.73, 13.77, 6.98, 8.02, dm, { cast: false });
    B(S, 84.4, 85.0, 13.0, y0 + 0.02, 7.1, 7.9, dm); B(S, 84.3, 84.4, 12.7, 13.8, 6.95, 8.05, M('#9EA4AA')); [86.5, 90.5].forEach(x => { pipeV(S, x, 13.25, 7.98, 8.3, 0.02, C.steel); B(S, x - 0.03, x + 0.03, 13.2, y0, 8.28, 8.33, C.steel); }); }
  label('AHU-09 · AHU-10', 93.7, 12.2, GR + 4.4 + LIFT, 8);
  out.mountAt = (type, loc, sx, sy) => { const L = String(loc || '').trim(), T = String(type || ''); for (const u of out.mounts) { if (!u.re.test(L) || Math.hypot(sx - u.cx, sy - u.cy) > 8) continue; const p = /module|interface/i.test(T) ? u.mod : /detector/i.test(T) ? u.det : null; if (p) return p; } return null; };
  out.equipAt = (sx, sy) => { for (const e of out.equip) if (sx >= e.x0 - 0.3 && sx <= e.x1 + 0.3 && sy >= e.y0 - 0.3 && sy <= e.y1 + 0.3) return e.h; return null; };

  // east façade, north → south, AS BUILT (site photos IMG_2802-2810 + drive-by video; positions from panel-joint fits, louvred doors per the
  // east elevation). Doors sit at the walkway level (no steps) with short concrete ramps to the road, as on site.
  { const xo = x1, EG = GR + 0.15, wl = M('#ECEEF0', 'louvre', [1, 0.1]), dk = M('#1E3D7A'), ac = M('#F2F3F1'), acD = M('#9AA0A6');
    const EO = [[15.45, 17.05, 0, 2.3, 'dd'], [19.05, 20.75, 1.55, 2.6, 'w'], [22.95, 24.6, 0, 2.3, 'dd'],
      [27.9, 29.95, 1.6, 2.7, 'w'], [31.8, 33.85, 1.6, 2.7, 'w'], [34.85, 36.9, 1.6, 2.7, 'w'], [39.1, 41.15, 1.6, 2.7, 'w'], [42.95, 45.0, 1.6, 2.7, 'w'],
      [48.85, 50.0, 0, 2.2, 'd'], [65.3, 67.6, 2.15, 2.8, 'l'], [72.0, 73.8, 2.1, 2.7, 'l'], [82.3, 85.0, 1.75, 2.3, 'l'],
      [77.2, 80.25, 0, 2.8, 'ld'], [88.4, 91.45, 0, 2.8, 'ld'], [95.6, 98.6, 0, 2.8, 'ld'], [106.45, 109.5, 0, 2.8, 'ld'], [111.75, 114.8, 0, 2.8, 'ld'],
      [18.25, 18.65, 3.2, 3.6, 'sl'], [21.15, 21.55, 3.2, 3.6, 'sl'], [30.0, 30.4, 3.25, 3.65, 'sl'], [45.4, 45.8, 3.25, 3.65, 'sl'], [117.0, 117.6, 2.2, 2.8, 'sl'], [66.6, 67.2, 5.3, 6.6, 'sl']];
    out.eastOpen = EO.map(o => [o[0], o[1]]);
    const fr = (a, b, z0, z1, m) => IB(S, m || C.doorB, [[xo + 0.07, (a + b) / 2, 0.07, b - a + 0.14, EG + z1, EG + z1 + 0.07], [xo + 0.07, a - 0.035, 0.07, 0.07, EG + z0, EG + z1 + 0.07], [xo + 0.07, b + 0.035, 0.07, 0.07, EG + z0, EG + z1 + 0.07]], false);
    EO.forEach(o => { const [a, b, z0, z1, t] = o, m = (a + b) / 2;
      if (t === 'w') { B(S, xo, xo + 0.05, a, b, EG + z0, EG + z1, C.glassDk, { cast: false }); fr(a, b, z0, z1); B(S, xo, xo + 0.1, a - 0.05, b + 0.05, EG + z0 - 0.08, EG + z0, C.doorB, { cast: false });
        IB(S, C.doorB, [[xo + 0.06, m, 0.04, 0.04, EG + z0, EG + z1]], false); }
      else if (t === 'sl') { B(S, xo, xo + 0.07, a, b, EG + z0, EG + z1, wl, { cast: false }); IB(S, C.white, [[xo + 0.06, m, 0.03, b - a + 0.04, EG + z1, EG + z1 + 0.03], [xo + 0.06, m, 0.03, b - a + 0.04, EG + z0 - 0.03, EG + z0]], false); }
      else if (t === 'l') { B(S, xo, xo + 0.06, a, b, EG + z0, EG + z1, C.louvreB, { cast: false }); fr(a, b, z0, z1); }
      else { const lv = t === 'ld'; B(S, xo, xo + 0.06, a, b, EG + z0 + 0.02, EG + z1, lv ? C.louvreB : C.doorB, { cast: false }); fr(a, b, z0, z1);
        if (t !== 'd') B(S, xo + 0.06, xo + 0.075, m - 0.02, m + 0.02, EG + z0, EG + z1, dk, { cast: false });
        if (lv) B(S, xo + 0.055, xo + 0.07, a + 0.04, b - 0.04, EG + 1.15, EG + 1.5, C.doorB, { cast: false });
        IB(S, C.steel, [[xo + 0.09, m + (t === 'd' ? (b - a) / 2 - 0.12 : 0.1), 0.05, 0.12, EG + 1.0, EG + 1.04]], false);
        if (t !== 'd') EW(S, poly([[115.15, GR + 0.15], [116.7, GR + 0.004], [115.15, GR + 0.004]]), a - 0.3, b + 0.3, C.concrete, { cast: false }); } });
    out.eastRamp = EO.filter(o => o[4] === 'ld' || o[4] === 'dd').map(o => [o[0] - 0.3, o[1] + 0.3]);
    // first-floor windows of the two-storey south end (3 x 2 panes, blue frames, blue reflective glass), either side of the stair door
    const gB = M('#2B4C9B', null, 0, { shininess: 120, specular: new THREE.Color('#cfe0ff'), metal: 0.85, rough: 0.06 }, true);
    [[119.0, 122.0], [111.8, 114.8]].forEach(w => { const z0 = 4.45, z1 = 6.65; B(S, xo, xo + 0.05, w[0], w[1], z0, z1, gB, { cast: false });
      const P = [[xo + 0.07, (w[0] + w[1]) / 2, 0.08, w[1] - w[0] + 0.16, z1, z1 + 0.08], [xo + 0.07, (w[0] + w[1]) / 2, 0.08, w[1] - w[0] + 0.16, z0 - 0.08, z0], [xo + 0.07, (w[0] + w[1]) / 2, 0.06, w[1] - w[0], (z0 + z1) / 2 - 0.03, (z0 + z1) / 2 + 0.03]];
      for (let k = 0; k <= 3; k++) P.push([xo + 0.07, w[0] + (w[1] - w[0]) * k / 3, 0.08, 0.08, z0, z1]); IB(S, M('#1E3A78'), P, false); });
    // split AC outdoor units on wall brackets beside the louvred doors
    [[111.3, 2.55], [105.95, 2.6], [105.05, 2.6]].forEach(u => { const h = EG + u[1]; B(S, xo + 0.1, xo + 0.42, u[0] - 0.42, u[0] + 0.42, h, h + 0.6, ac);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), acD); f.rotation.z = Math.PI / 2; f.position.set(X(xo + 0.43), h + 0.3, Z(u[0] - 0.08)); S.add(f);
      IB(S, C.steel, [[xo + 0.25, u[0] - 0.3, 0.32, 0.04, h - 0.04, h], [xo + 0.25, u[0] + 0.3, 0.32, 0.04, h - 0.04, h]], false); pipeV(S, xo + 0.15, u[0] + 0.32, EG + 0.6, h + 0.2, 0.025, C.white); });
    // CCTV cameras at the plaster / panel line
    [[18.95, 3.95], [44.6, 3.9], [62.5, 3.95], [86.0, 3.9], [101.0, 3.9]].forEach(c => { B(S, xo, xo + 0.12, c[0] - 0.05, c[0] + 0.05, EG + c[1] - 0.05, EG + c[1] + 0.05, C.white, { cast: false }); B(S, xo + 0.1, xo + 0.36, c[0] - 0.07, c[0] + 0.07, EG + c[1] - 0.12, EG + c[1] + 0.02, C.white, { cast: false }); });
  }
  // east wall services (photos IMG_2806-2810): steel platform with two condensing units over a wall louvre (ladder on its south side, knee braces,
  // timber-topped canopy, tall white louvre above), small FRP cooling tower beside the louvred door, grey steel door with a little canopy,
  // electrical panel with gas drops, yellow gas line on brackets, red fire-line riser
  { const xe = x1, EG = GR + 0.15, ya = 64.4, yb = 68.8, dH = EG + 3.0, tH = EG + 5.2, gry = M('#BFC5CB'), timb = M('#C49A5A', 'plaster', 2);
    IB(S, C.steelB, [[xe + 1.75, ya + 0.05, 0.09, 0.09, dH, tH], [xe + 1.75, yb - 0.05, 0.09, 0.09, dH, tH], [xe + 0.12, ya + 0.05, 0.08, 0.08, dH, tH], [xe + 0.12, yb - 0.05, 0.08, 0.08, dH, tH],
      [xe + 1.75, (ya + yb) / 2, 0.09, 0.09, EG, dH], [xe + 1.8, (ya + yb) / 2, 0.05, yb - ya, dH + 0.95, dH + 1.0], [xe + 1.8, (ya + yb) / 2, 0.05, yb - ya, dH + 0.45, dH + 0.49],
      [xe + 0.95, ya + 0.02, 1.7, 0.05, dH + 0.95, dH + 1.0], [xe + 0.95, yb - 0.02, 1.7, 0.05, dH + 0.95, dH + 1.0], [xe + 1.8, (ya + yb) / 2, 0.05, yb - ya, tH - 0.35, tH - 0.3]]);
    B(S, xe, xe + 1.85, ya, yb, dH - 0.12, dH, C.steelB); B(S, xe, xe + 2.0, ya - 0.15, yb + 0.15, tH, tH + 0.07, timb); B(S, xe, xe + 1.95, ya - 0.1, yb + 0.1, tH - 0.08, tH, C.steelB);
    [ya + 0.9, ya + 3.4].forEach(y => beam(S, [xe + 1.75, y, dH - 0.12], [xe + 0.08, y, EG + 1.4], 0.08, 0.08, C.steelB));
    [ya + 1.6, ya + 2.8].forEach(y => { B(S, xe + 0.65, xe + 1.55, y - 0.55, y + 0.55, dH, dH + 0.8, M('#2B2F34')); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 18), M('#55595F')); f.rotation.z = Math.PI / 2; f.position.set(X(xe + 1.565), dH + 0.42, Z(y)); S.add(f); });
    B(S, xe + 0.15, xe + 0.45, ya + 2.3, ya + 2.7, tH - 1.2, tH - 0.7, M('#E2E4E6'));
    pipeY(S, xe + 0.3, ya + 1.0, ya + 3.4, dH + 0.95, 0.03, M('#1E2226'));
    // ship ladder on the south side, walkway to the deck
    [xe + 1.2, xe + 1.62].forEach(x => B(S, x - 0.03, x + 0.03, yb - 0.35, yb - 0.29, EG, dH + 1.0, C.steelB)); for (let h = EG + 0.3; h < dH; h += 0.3) B(S, xe + 1.2, xe + 1.62, yb - 0.34, yb - 0.3, h, h + 0.03, C.steelB, { cast: false });
    // yellow gas line on brackets, drops to the panel; second line north of the platform
    const gas = M('#D9A51E', null, 0, { shininess: 40 }, true); pipeY(S, xe + 0.12, 58.3, 92.0, EG + 3.85, 0.045, gas); pipeY(S, xe + 0.2, 58.3, 64.0, EG + 4.15, 0.04, gas);
    const hg = []; for (let y = 58.8; y < 92; y += 2.0) hg.push([xe + 0.1, y, 0.22, 0.04, EG + 3.75, EG + 3.9]); IB(S, C.steel, hg, false);
    [58.85, 59.4].forEach((y, i) => pipeV(S, xe + 0.12 + i * 0.08, y, EG + 2.3, EG + (i ? 4.15 : 3.85), 0.035, gas));
    // white PVC downpipes (as photographed)
    // small FRP cooling tower beside the louvred door, on a red steel base
    { const ct = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.64, 1.75, 24), M('#B8B29E', 'ribs', [0.25, 0.25])); ct.position.set(X(xe + 0.85), EG + 0.35 + 0.875, Z(74.75)); put(S, ct);
      const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 24), M('#A9A493')); cp.position.set(X(xe + 0.85), EG + 0.35 + 1.9, Z(74.75)); put(S, cp);
      B(S, xe + 0.25, xe + 1.45, 74.15, 75.35, EG, EG + 0.35, M('#9C3B2E')); pipeX(S, xe, xe + 0.5, 75.3, EG + 0.6, 0.06, C.white); pipeV(S, xe + 0.5, 75.3, EG + 0.35, EG + 0.6, 0.06, C.white); }
    // electrical panel and grey steel door with a small sloping canopy
    B(S, xe, xe + 0.24, 58.6, 59.85, EG + 1.1, EG + 2.3, gry);
    B(S, xe, xe + 0.06, 60.5, 61.8, EG, EG + 2.2, M('#B3B1A4'), { cast: false }); fr0(S, xe, 60.5, 61.8, EG, EG + 2.2, M('#9D9B90'));
    { const cn = new THREE.Mesh(boxG(0.78, 0.04, 1.9), M('#9AA0A6')); cn.position.set(X(xe + 0.39), EG + 2.43, Z(61.15)); cn.rotation.z = -0.18; put(S, cn); [60.3, 62.0].forEach(y => beam(S, [xe, y, EG + 2.2], [xe + 0.7, y, EG + 2.36], 0.03, 0.03, M('#9AA0A6'))); }
    // red fire-line riser
    pipeV(S, xe + 0.12, 51.1, EG + 0.4, EG + 2.75, 0.045, C.red); pipeX(S, xe, xe + 0.12, 51.1, EG + 2.75, 0.045, C.red); B(S, xe + 0.06, xe + 0.18, 51.04, 51.16, EG + 0.35, EG + 0.42, C.red, { cast: false });
  }
  // SE stair tower
  // open blue steel switchback stair (CCTV: lower flight along the wall, middle landing, upper flight on the outer side back to a top
  // landing with a red door); aT = top-landing end of the flights, aM = middle-landing end, nothing is built under it
  const swStair = (alongX, w, nrm, aT, aM, hT, mL) => { const dir = Math.sign(aM - aT), hM = (GR + hT) / 2, tread = M('#3C4C6B'), P = (a, q, h) => alongX ? [a, q, h] : [q, a, h];
    const Bx = (a0, a1, q0, q1, h0, h1, mat, o) => { const A0 = Math.min(a0, a1), A1 = Math.max(a0, a1), Q0 = Math.min(q0, q1), Q1 = Math.max(q0, q1); return alongX ? B(S, A0, A1, Q0, Q1, h0, h1, mat, o) : B(S, Q0, Q1, A0, A1, h0, h1, mat, o); };
    const qi = [w + nrm * 0.1, w + nrm * 1.05], qo = [w + nrm * 1.1, w + nrm * 2.1], qf = w + nrm * 2.1, qc = w + nrm * 1.075;
    const flight = (q, a0, a1, h0, h1) => { [q[0] + nrm * 0.04, q[1] - nrm * 0.04].forEach(qq => beam(S, P(a0, qq, h0 + 0.1), P(a1, qq, h1 - 0.05), 0.07, 0.24, C.steelB));
      const n = Math.round(Math.abs(h1 - h0) / 0.19), tr = [], qm = (q[0] + q[1]) / 2, wq = Math.abs(q[1] - q[0]) - 0.1; for (let k = 1; k < n; k++) { const f = k / n, a = a0 + (a1 - a0) * f, hh = h0 + (h1 - h0) * f; tr.push(alongX ? [a, qm, 0.28, wq, hh - 0.04, hh] : [qm, a, wq, 0.28, hh - 0.04, hh]); } IB(S, tread, tr); };
    flight(qi, aT, aM, GR, hM); flight(qo, aM, aT, hM, hT);
    const tA = aT - dir * 1.6, mA = aM + dir * mL;
    Bx(tA, aT, qi[0], qf, hT - 0.1, hT, C.steelB); Bx(aM, mA, qi[0], qf, hM - 0.1, hM, C.steelB);
    const po = []; [[tA, qf, hT], [aT, qf, hT], [mA, qf, hM], [aM, qf, hM], [mA, qi[0], hM], [aM, qc, hM]].forEach(p => { const pp = P(p[0], p[1], 0); po.push([pp[0], pp[1], 0.1, 0.1, GR, p[2]]); }); IB(S, C.steelB, po);
    const rl = pts => { for (let i = 0; i < pts.length - 1; i++) beam(S, pts[i], pts[i + 1], 0.05, 0.05, C.steelB); };
    rl([P(tA, qi[0], hT + 1.0), P(tA, qf, hT + 1.0), P(aT, qf, hT + 1.0), P(aM, qf, hM + 1.0), P(mA, qf, hM + 1.0), P(mA, qi[0], hM + 1.0)]);
    rl([P(aT, qc, GR + 1.0), P(aM, qc, hM + 1.0)]);
    for (let k = 1; k < 4; k++) { const a = aM + (aT - aM) * k / 4, h = hM + (hT - hM) * k / 4; rl([P(a, qf, h), P(a, qf, h + 1.0)]); }
    const dc = aT - dir * 0.8; Bx(dc - 0.5, dc + 0.5, w, w + nrm * 0.06, hT, hT + 2.2, C.pinkD, { cast: false }); Bx(dc - 0.56, dc + 0.56, w, w + nrm * 0.07, hT + 2.2, hT + 2.27, C.pinkF, { cast: false }); Bx(dc + 0.3, dc + 0.4, w + nrm * 0.06, w + nrm * 0.1, hT + 0.95, hT + 1.05, C.steel, { cast: false }); };
  // SE corner (plan treads at x 112.65–114.8, y 118.0–121.8) up to the first-floor emergency exit on the east wall
  swStair(false, x1, 1, 118.0, 121.8, FFZ, 1.3);
  B(S, x1 + 0.1, x1 + 2.1, 116.4, 118.0, FFZ, FFZ + 0.015, M('#8E3B2E', 'plaster', 2), { cast: false }); B(S, x1 + 2.05, x1 + 2.12, 116.4, 118.0, FFZ - 0.1, FFZ, M('#8E3B2E'), { cast: false });   // red-painted top landing (photos)

  // ---- south (main) façade: openings placed from the south elevation (arch2), checked one by one against IMG_2781–2784 and the drive-by video ----
  const fy = y1, fd = 0.5, bA = 7.8, bB = 8.5, tpB = x => 8.65 + Math.min(x - 27.0, 112.5 - x) * 0.0479;   // band levels solved on the front photos: the top follows the roof slope, the underside is level (lower on the two end blocks)
  const bf = bagger(), acpJ = M('#C9CAC6', 'vpanel', [1.35, 1], { metal: 0.22, rough: 0.42 }), acpH = M('#C2C4C1', 'hpanel', [1, 1.05], { metal: 0.22, rough: 0.42 }), brz = M('#A3937F', 'hpanel', [1, 1.285], { rough: 0.55 }), lipM = M('#D6D7D3', 'vpanel', [1.35, 1], { metal: 0.22, rough: 0.4 }), dkS = M('#2A2C2F'),
    mirF = M('#5583CF', null, 0, { metal: 0.96, rough: 0.05 }), mirG = M('#17233A', null, 0, { metal: 0.75, rough: 0.07 }), frN = M('#1B2B4C', null, 0, { metal: 0.3, rough: 0.45 }), lvF = M('#BDB3A3', 'lvB', [0.5, 0.1], { metal: 0.05, rough: 0.55 });
  // wall panel with real openings, windows and louvres set back 0.2 m
  const holed = (xa, xb, h0, h1, ya, yb, mat, holes) => { const s = poly([[xa, h0], [xb, h0], [xb, h1], [xa, h1]]); holes.forEach(o => { const p = new THREE.Path(); p.moveTo(X(o[0]), o[2]); p.lineTo(X(o[0]), o[3]); p.lineTo(X(o[1]), o[3]); p.lineTo(X(o[1]), o[2]); p.closePath(); s.holes.push(p); }); return EW(S, s, ya, yb, mat, { occ: 1 }); };
  const winF = (a, b, h0, h1, gl, cols, rows) => { const yg = fy + fd - 0.2, t = 0.055, y2 = yg + 0.05; bf.box(a, b, yg - 0.02, yg, h0, h1, gl); [[a, b, h1 - t, h1], [a, b, h0, h0 + t], [a, a + t, h0, h1], [b - t, b, h0, h1]].forEach(r => bf.box(r[0], r[1], yg, y2, r[2], r[3], frN)); for (let k = 1; k < cols; k++) { const x = a + (b - a) * k / cols; bf.box(x - 0.028, x + 0.028, yg, y2, h0, h1, frN); } for (let k = 1; k < rows; k++) { const h = h0 + (h1 - h0) * k / rows; bf.box(a, b, yg, y2 - 0.005, h - 0.025, h + 0.025, frN); } const yo = fy + fd + 0.012; [[a, b, h1 - 0.03, h1], [a, b, h0, h0 + 0.03], [a, a + 0.03, h0, h1], [b - 0.03, b, h0, h1]].forEach(r => bf.box(r[0], r[1], yg, yo, r[2], r[3], frN)); [[a - 0.05, b + 0.05, h1, h1 + 0.05], [a - 0.05, b + 0.05, h0 - 0.05, h0], [a - 0.05, a, h0, h1], [b, b + 0.05, h0, h1]].forEach(r => bf.box(r[0], r[1], fy + fd - 0.02, yo + 0.006, r[2], r[3], frN)); };
  const louF = (a, b, h0, h1, cols) => { const yg = fy + fd - 0.14; bf.box(a, b, yg - 0.03, yg, h0, h1, lvF); [[a, b, h1 - 0.06, h1], [a, b, h0, h0 + 0.06], [a, a + 0.06, h0, h1], [b - 0.06, b, h0, h1]].forEach(r => bf.box(r[0], r[1], yg, yg + 0.05, r[2], r[3], frN)); for (let k = 1; k < cols; k++) { const x = a + (b - a) * k / cols; bf.box(x - 0.03, x + 0.03, yg, yg + 0.045, h0, h1, frN); } };
  const F1 = 5.02, F2 = 7.17, G1 = 0.75, G2 = 2.9, hF = o => [o[0], o[1], F1, F2], hG = o => [o[0], o[1], G1, G2];
  const wA = [[43.30, 44.40]], wBn = [[46.47, 47.55], [53.10, 54.10], [56.47, 57.50]], wBw = [[48.80, 50.87]], wCn = [[81.30, 82.35], [86.20, 87.29], [88.68, 89.76], [91.27, 92.34], [93.35, 94.42]], wCw = [[83.32, 85.37]], gCn = [[88.57, 89.65], [91.24, 92.32], [93.35, 94.42]], wDn = [[95.42, 96.45]], wDw = [[99.99, 102.06], [104.47, 106.49], [109.14, 111.21]], lD = [[99.74, 101.84, 1.78, 2.9], [103.50, 107.64, 1.78, 2.9]], dD = [108.50, 111.68, -0.19, 3.58];
  holed(27.5, 45.45, 3.9, bA, fy, fy + fd, C.facadeS, wA.map(hF)); holed(46.25, 59.4, 0, bB, fy, fy + fd, C.facadeS, wBn.concat(wBw).map(hF).concat(wBn.concat(wBw).map(hG)));
  holed(79.8, 94.6, 0, bB, fy, fy + fd, C.facadeS, wCn.concat(wCw).map(hF).concat(gCn.map(hG), [[81.30, 87.40, G1, G2]])); holed(95.4, 112.0, -0.2, bA, fy, fy + fd, C.facadeS, wDn.concat(wDw).map(hF).concat(wDn.map(hG), lD, [dD]));
  wA.concat(wBn, wCn, wDn).forEach(o => winF(o[0], o[1], F1, F2, mirF, 1, 2)); wBw.concat(wCw, wDw).forEach(o => winF(o[0], o[1], F1, F2, mirF, 2, 2)); wBn.concat(gCn, wDn).forEach(o => winF(o[0], o[1], G1, G2, mirG, 1, 2)); winF(48.80, 50.87, G1, G2, mirG, 2, 2); winF(81.30, 87.40, G1, G2, mirG, 6, 2); louF(99.74, 101.84, 1.78, 2.9, 2); louF(103.50, 107.64, 1.78, 2.9, 4);
  [[46.0, 59.35], [79.85, 94.5]].forEach(r => bf.box(r[0], r[1], fy, fy + fd + 0.02, GR, 0.0, C.granite)); [[95.4, 108.5], [111.68, 112.0]].forEach(r => { bf.box(r[0], r[1], fy, fy + fd + 0.015, GR, -0.2, M('#B9A890', 'plaster', 1.6)); bf.box(r[0], r[1], fy, fy + fd + 0.03, -0.24, -0.19, C.alum); });
  // grey composite band: end blocks A / D nearly flush, blocks B / C and the entrance stepped forward; thin lighter coping
  const band = (xa, xb, bot, out) => { const ap = xa < xr && xb > xr ? [[xr, tpB(xr)]] : [], top = [[xb, tpB(xb)]].concat(ap, [[xa, tpB(xa)]]); put(S, new THREE.Mesh(extEW([[xa, bot], [xb, bot]].concat(top.map(p => [p[0], p[1] - 0.26])), fy, fy + fd + out), acpJ), { occ: 1 });
    bf.add(extEW(top.map(p => [p[0], p[1] - 0.24]).reverse().concat(top), fy - 0.3, fy + fd + out + 0.09), lipM); bf.add(extEW(top.map(p => [p[0], p[1] - 0.275]).reverse().concat(top.map(p => [p[0], p[1] - 0.24])), fy, fy + fd + out + 0.012), dkS); };
  band(26.55, 45.6, bA, 0.1); band(45.6, 94.9, bB, 0.62); band(94.9, 112.95, bA, 0.1); bf.box(45.6, 94.9, fy + fd, fy + fd + 0.6, bB - 0.03, bB, lipM);
  { const acpP = M('#C2C4C1', 'hpanel', [1, 1.34], { metal: 0.22, rough: 0.42 }); B(S, 26.55, 27.55, fy - 0.12, fy + fd + 0.08, -1.39, bA, acpP, { occ: 1 }); B(S, 111.97, 112.95, fy - 0.12, fy + fd + 0.08, -1.39, bA, acpP, { occ: 1 }); }   // corner piers with horizontal joints
  B(S, x0 - 0.15, x0, fy - 1.2, fy - 0.12, bA, tpB(27.0), acpJ, { occ: 1 }); B(S, x1, x1 + 0.15, fy - 1.2, fy - 0.12, bA, tpB(112.5), acpJ, { occ: 1 });
  // bronze pilasters with a small capital and a grey head up to the band
  [[45.4, 46.3, 0.2, 0.42], [94.55, 95.45, 0.2, 0.42], [59.35, 60.25, 0.5, 0.6], [79.0, 79.85, 0.5, 0.6]].forEach(p => { const yo = fy + fd + p[2], yh = fy + fd + p[3]; B(S, p[0], p[1], fy, yo, -1.33, 7.55, brz, { occ: 1 }); bf.box(p[0] - 0.05, p[1] + 0.05, fy, yo + 0.07, 7.54, 7.84, brz); bf.box(p[0] - 0.02, p[1] + 0.06, fy, yh, 7.84, bB, acpH); });
  // block A (dispatch end): beige plaster up to the first floor, recessed openings: 2 dock levellers with black fabric shelters, a roller shutter, a blue double door
  { const yA = fy + fd - 0.08, bw = M('#F4ECD0', 'plaster', 3), shB = M('#2D56A8', 'shutter', [1, 0.12]), fab = M('#26292D', 'shutter', [1, 0.45], { rough: 0.93 }), rub = M('#151617');
    const op = [[28.25, 30.85, 2.72], [31.95, 34.55, 2.72], [35.88, 38.46, 2.72], [40.92, 42.60, 2.2]];
    let xa = 27.5; op.forEach(o => { B(S, xa, o[0], fy, yA, GR, 3.9, bw, { occ: 1 }); B(S, o[0], o[1], fy, yA, o[2], 3.9, bw, { occ: 1 }); B(S, o[0], o[1], fy, yA, GR, 0, bw, { occ: 1 }); xa = o[1]; });
    B(S, xa, 45.45, fy, yA, GR, 3.9, bw, { occ: 1 }); bf.box(27.5, 45.45, yA, fy + fd + 0.03, 3.84, 3.92, C.alum);
    op.slice(0, 3).forEach(o => { bf.box(o[0], o[1], fy + 0.01, fy + 0.05, 0, o[2], shB); [[o[0], o[0] + 0.1, 0, o[2]], [o[1] - 0.1, o[1], 0, o[2]], [o[0], o[1], o[2] - 0.18, o[2]]].forEach(q => bf.box(q[0], q[1], fy + 0.01, fy + 0.13, q[2], q[3], C.steelB)); });
    // dock shelters: side frames, front curtains, top curtain and a sloping hood; blue leveller, rubber bumpers
    op.slice(0, 2).forEach((o, i) => { const cx = [29.6, 33.08][i], hw = 1.69, y2 = yA + 0.62;
      [-1, 1].forEach(sg => { const e = cx + sg * hw, q = (a, b, ya, yb, h0, h1, m) => bf.box(Math.min(a, b), Math.max(a, b), ya, yb, h0, h1, m); q(e, e - sg * 0.12, yA, y2, -0.08, 3.35, fab); q(e, e - sg * 0.52, y2 - 0.05, y2, 0.12, 2.75, fab); q(e - sg * 0.27, e - sg * 0.29, y2, y2 + 0.01, 0.12, 2.75, rub); q(cx + sg * 1.15 - 0.18, cx + sg * 1.15 + 0.18, yA, yA + 0.14, -0.55, -0.12, rub); });
      bf.box(cx - hw, cx + hw, y2 - 0.08, y2, 2.55, 3.35, fab); bf.box(cx - hw, cx + hw, yA, y2, 3.3, 3.42, fab);
      const hd = new THREE.Mesh(boxG(2 * hw + 0.1, 0.07, 0.86), fab); hd.position.set(X(cx), 3.55, Z(yA + 0.4)); hd.rotation.x = 0.32; put(S, hd);
      bf.box(o[0] + 0.1, o[1] - 0.1, yA, yA + 0.42, -0.12, 0.0, C.steelB); bf.box(o[0] + 0.25, o[1] - 0.25, yA + 0.42, yA + 0.52, -0.1, -0.03, C.steelB); bf.box(cx - 0.35, cx + 0.35, yA + 0.43, yA + 0.44, -0.11, -0.06, C.yellow); });
    // blue double door (opens onto the west end of the front strip)
    bf.box(40.92, 42.60, yA - 0.1, yA - 0.05, 0.02, 2.2, C.doorB); bf.box(41.74, 41.78, yA - 0.05, yA - 0.03, 0.02, 2.2, frN); [[40.86, 42.66, 2.2, 2.27], [40.86, 40.92, 0, 2.27], [42.60, 42.66, 0, 2.27]].forEach(q => bf.box(q[0], q[1], yA - 0.01, yA + 0.05, q[2], q[3], C.doorB)); [41.62, 41.9].forEach(x => bf.box(x - 0.015, x + 0.015, yA - 0.05, yA + 0.01, 0.9, 1.25, C.steel));
    bf.box(44.36, 44.78, yA, yA + 0.04, 3.36, 3.74, M('#ECEEF0', 'louvre', [1, 0.1])); }
  // entrance block: glazed returns set at an angle (their glass has a sloping head), recessed mirror curtain wall 62.20-77.07 = 30 panes of 0.5 m (elevation drawing + photos).
  // The glass carries the rectified site photo of the real wall (sky, hills and mosque mirrored in it); frames, door, light bar and sign are modelled on top.
  const ey = fy + 0.9, EB = bB, xL = 62.2, xR = 77.07; B(S, 60.25, 79.0, fy, fy + fd, EB, bB + 0.4, acpJ, { occ: 1 });
  const gPh = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x2C3E63, roughness: 0.06, metalness: 0 }); gPh.envMapIntensity = 0.28; gPh.userData.envT = 1;
  photoTex('glass.jpg', t => { gPh.emissive.set(0xFFFFFF); gPh.emissiveIntensity = 1.5; gPh.emissiveMap = t; gPh.needsUpdate = true; });
  const mD = M('#1A2742', null, 0, { metal: 0.35, rough: 0.42 }), hRow = [0.87, 1.87, 2.87, 3.86, 4.85, 5.84, 6.83, 7.82], TW = 2382;
  [[60.25, ey, xL, fy + 0.42, 0.15, 1.39, 2048, 2211], [79.0, ey, xR, fy + 0.42, 0.135, 1.384, 2382, 2219]].forEach(c => { const dx = c[2] - c[0], dy = c[3] - c[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI; RB(S, (c[0] + c[2]) / 2, (c[1] + c[3]) / 2, len, 0.1, ang, 0, EB, C.facadeS, { occ: 1 });
    const ux = dx / len, uy = dy / len, sg = dx > 0 ? -1 : 1, nx = uy * sg, ny = -ux * sg, s0 = c[4], s1 = c[5], U = s => (c[6] + (s - s0) / (s1 - s0) * (c[7] - c[6])) / TW, Vv = h => (147.1 + (h - 1) / 6 * 705.8) / 1000;
    const at = (s, h, o) => new THREE.Vector3(X(c[0] + ux * s + nx * o), h, Z(c[1] + uy * s + ny * o)), qd = (a0, a1, b1, b0, sa, sb, o, mat) => { const v = [at(sa, a0, o), at(sb, a1, o), at(sb, b1, o), at(sa, b0, o)], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(p => [p.x, p.y, p.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([U(sa), Vv(a0), U(sb), Vv(a1), U(sb), Vv(b1), U(sa), Vv(b0)], 2)); const e = v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0])); g.setIndex(e.z > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); bf.add(g, mat); };
    const hd = s => 7.0 - (s - s0) / (s1 - s0), sm = (s0 + s1) / 2; qd(0.93, 0.93, hd(s1) + 0.05, hd(s0) + 0.09, s0 - 0.1, s1 + 0.05, 0.055, mD); qd(1.0, 1.0, hd(s1), hd(s0), s0, s1, 0.062, gPh);
    hRow.slice(1, 6).forEach(h => qd(h - 0.018, h - 0.018, h + 0.018, h + 0.018, s0, s1, 0.068, mD)); qd(1.0, 1.0, hd(sm), hd(sm), sm - 0.018, sm + 0.018, 0.069, mD); });
  { const cw = xR - xL, nc = 30, px = k => xL + k * cw / nc, yg = fy + 0.42, pg = new THREE.PlaneGeometry(cw, EB), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2040 / TW);
    pg.translate(X((xL + xR) / 2), EB / 2, Z(yg)); bf.add(pg, gPh);
    // mullions stop at the two doors: main door between panes 13 and 17, west door in a white portal
    const D1 = [px(13), px(17), 2.87], P = [62.42, 64.17, 2.42], inD = (x, h) => (x > D1[0] + 0.01 && x < D1[1] - 0.01 && h < D1[2]) || (x > P[0] && x < P[1] && h < P[2]);
    for (let k = 0; k <= nc; k++) { const x = px(k), h0 = inD(x, 0.5) ? (x < 65 ? P[2] : D1[2]) : 0; bf.box(x - 0.015, x + 0.015, yg - 0.01, yg + 0.03, h0, EB, mD); }
    [0.03].concat(hRow).forEach(h => { let a = xL; const cut = [P, D1].filter(d => h < d[2] - 0.01); cut.forEach(d => { bf.box(a, d[0], yg - 0.01, yg + 0.026, h - 0.015, h + 0.015, mD); a = d[1]; }); bf.box(a, xR, yg - 0.01, yg + 0.026, h - 0.015, h + 0.015, mD); });
    bf.box(xL, xR, yg - 0.01, yg + 0.05, 8.27, EB, dkS); bf.box(70.3, 70.52, yg + 0.05, yg + 0.25, 8.3, 8.42, M('#B9BCBC'));   // dark shadow gap under the band, small dome camera
    // light bar on the glass, silver post, cap and threshold of the main door
    const sil = M('#D9DBDA', null, 0, { metal: 0.25, rough: 0.4 }); bf.box(px(11), px(19), yg + 0.03, yg + 0.14, 3.84, 3.93, C.white); bf.box(69.55, 69.7, yg + 0.01, yg + 0.13, 0.05, 2.87, sil); bf.box(69.52, 69.73, yg + 0.01, yg + 0.15, 2.86, 2.92, sil); bf.box(D1[0], D1[1], yg, yg + 0.1, 0.0, 0.07, sil);
    [[D1[0] - 0.03, D1[0] + 0.05, 0, 2.92], [D1[1] - 0.05, D1[1] + 0.03, 0, 2.92], [D1[0], D1[1], 2.83, 2.92]].forEach(q => bf.box(q[0], q[1], yg - 0.01, yg + 0.05, q[2], q[3], mD));
    // west door: white portal, blue aluminium double door
    const bl = M('#3A6DB5', null, 0, { metal: 0.15, rough: 0.45 }); [[P[0], P[0] + 0.13, 0, P[2]], [P[1] - 0.13, P[1], 0, P[2]], [P[0], P[1], P[2] - 0.12, P[2]]].forEach(q => bf.box(q[0], q[1], yg, yg + 0.2, q[2], q[3], C.white));
    [[62.55, 62.67, 0, 2.3], [63.92, 64.04, 0, 2.3], [63.20, 63.325, 0, 2.3], [63.335, 63.46, 0, 2.3], [62.55, 64.04, 0.89, 1.03], [62.55, 64.04, 2.22, 2.3], [62.55, 64.04, 0.02, 0.14]].forEach((q, i) => bf.box(q[0], q[1], yg, yg + (i < 4 ? 0.05 : 0.045), q[2], q[3], bl)); [63.24, 63.42].forEach(x => bf.box(x - 0.02, x + 0.02, yg + 0.05, yg + 0.1, 1.15, 1.42, sil));
    // the sign: official logo shapes and tagline at the measured place, thin layers behind the face give the letters their depth
    const sm = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, visible: false }), sd = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, visible: false }); sm.color.setScalar(2.0); sd.color.setRGB(0.42, 0.40, 0.40);
    photoTex('sign.png', t => { [sm, sd].forEach(m => { m.map = t; m.visible = true; m.needsUpdate = true; }); }); const sg = new THREE.PlaneGeometry(6.246, 3.2);
    [0.06, 0.08, 0.1, 0.12].forEach((o, i) => { const m = new THREE.Mesh(sg, i === 3 ? sm : sd); m.position.set(X(69.586), 6.7, Z(yg + o)); m.renderOrder = 3 + i; m.userData.noAO = true; S.add(m); });
    [63.4, 69.6, 75.7].forEach(x => { bf.box(x - 0.2, x + 0.2, fy + 0.95, fy + 1.15, tpB(x) + 0.04, tpB(x) + 0.26, dkS); bf.box(x - 0.03, x + 0.03, fy + 0.9, fy + 1.0, tpB(x) - 0.02, tpB(x) + 0.08, dkS); }); }
  // pink steel doors: block B by the entrance pilaster, block D by its pilaster (both open onto the front strip)
  [[58.24, 59.30], [97.76, 98.90]].forEach(d => { B(S, d[0], d[1], fy + fd, fy + fd + 0.06, 0.02, 2.2, C.pinkD, { cast: false }); IB(S, C.pinkF, [[(d[0] + d[1]) / 2, fy + fd + 0.04, d[1] - d[0] + 0.12, 0.05, 2.2, 2.27], [d[0] - 0.03, fy + fd + 0.04, 0.06, 0.05, 0, 2.27], [d[1] + 0.03, fy + fd + 0.04, 0.06, 0.05, 0, 2.27]], false); B(S, d[1] - 0.22, d[1] - 0.12, fy + fd + 0.06, fy + fd + 0.12, 0.95, 1.0, C.steel, { cast: false });
    B(S, d[0] + 0.3, d[1] - 0.3, fy + fd + 0.06, fy + fd + 0.065, 1.45, 1.7, M('#F4F1EA'), { cast: false }); });
  // block D east end: tall louvred double door of the electrical room, asphalt ramp, red-paved footway with a painted kerb
  { const yd = fy + fd - 0.12, H = 3.92, bl = M('#33609F', null, 0, { metal: 0.1, rough: 0.52 }); bf.box(108.50, 111.68, yd - 0.04, yd, -0.42, 3.58, frN); [[108.54, 110.08], [110.10, 111.64]].forEach((l, i) => { bf.box(l[0], l[1], yd, yd + 0.05, -0.4, 3.54, bl); [[0.1, 0.45], [0.53, 0.93]].forEach(p => bf.box(l[0] + 0.14, l[1] - 0.14, yd + 0.045, yd + 0.065, -0.42 + H * p[0], -0.42 + H * p[1], lvF)); }); bf.box(109.2, 109.46, yd + 0.05, yd + 0.075, 1.5, 1.75, C.yellow); bf.box(110.08, 110.14, yd + 0.05, yd + 0.12, 0.7, 1.0, C.steel);
    bf.add(extNS([[fy + fd - 0.1, GR], [fy + fd - 0.1, -0.42], [fy + fd + 0.5, -0.42], [fy + fd + 2.6, GR + 0.02], [fy + fd + 2.6, GR]], 108.45, 111.8), C.asphalt);
    F(out.ground, [[99.4, 123.6], [108.4, 123.6], [108.4, 125.75], [99.4, 125.75]], GR + 0.17, M('#93574A', 'paver', [1.0, 1.0])); kerbPath(out.ground, [[99.4, 125.85], [108.35, 125.85]], false); }
  bf.flush(S);
  // wall lamps and CCTV cameras seen on the photos
  [[46.3, 3.3], [98.4, 3.3]].forEach(l => { B(S, l[0] - 0.14, l[0] + 0.14, fy + fd, fy + fd + 0.16, l[1], l[1] + 0.2, M('#3B3F45')); B(S, l[0] - 0.11, l[0] + 0.11, fy + fd + 0.16, fy + fd + 0.17, l[1] + 0.03, l[1] + 0.17, C.lamp, { cast: false }); });
  [[27.2, fy + fd + 0.25, 7.0], [112.5, fy + fd + 0.25, 7.0]].forEach(c => { B(S, c[0] - 0.06, c[0] + 0.06, c[1] - 0.25, c[1], c[2] + 0.1, c[2] + 0.16, C.white); const k = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), C.white); k.position.set(X(c[0]), c[2], Z(c[1] + 0.05)); put(S, k); });
  label('مبنى المصنع الرئيسي', xr, 60, Hr + 3.2, 24); label('المدخل الرئيسي', 70.1, 127, 10.6, 13); label('رصيف الاستلام', 37.6, 9, 6.4, 12); label('رصيف التحميل', 34.4, 127, 5.4, 12);

  /* ================= MOSQUE ================= */
  const Ms = out.site, mc = [70.12, 163.0], ua = 35.5 * Math.PI / 180, U = [Math.cos(ua), Math.sin(ua)], Vv = [-Math.sin(ua), Math.cos(ua)];
  const L = (a, b) => [mc[0] + a * U[0] + b * Vv[0], mc[1] + a * U[1] + b * Vv[1]];
  const MB = (a0, a1, b0, b1, h0, h1, mat, o) => { const c = L((a0 + a1) / 2, (b0 + b1) / 2); return RB(Ms, c[0], c[1], a1 - a0, b1 - b0, 35.5, h0, h1, mat, o); };
  const hf = GR + 0.45;
  MB(-4.95, 4.95, -4.65, 7.5, GR, hf, C.concrete);
  MB(-4.6, 4.6, -4.3, 4.3, hf, GR + 4.45, C.mosque, { occ: 1 }); MB(-4.75, 4.75, -4.45, 4.45, GR + 4.45, GR + 4.85, C.mosqueBand);
  MB(-4.6, 4.6, 4.3, 7.2, hf, GR + 3.9, C.mosque, { occ: 1 }); MB(-4.7, 4.7, 4.2, 7.3, GR + 3.9, GR + 4.15, C.mosqueBand);
  MB(0.6, 4.8, 7.2, 9.2, GR, GR + 3.5, C.mosque, { occ: 1 }); MB(0.5, 4.9, 7.1, 9.3, GR + 3.5, GR + 3.7, C.mosqueBand);
  // pointed-arch windows on the prayer hall
  const archShape = (w, h0, h1) => { const s = new THREE.Shape(); s.moveTo(-w / 2, h0); s.lineTo(w / 2, h0); s.lineTo(w / 2, h1); s.quadraticCurveTo(w / 2, h1 + w * 0.45, 0, h1 + w * 0.75); s.quadraticCurveTo(-w / 2, h1 + w * 0.45, -w / 2, h1); s.closePath(); return s; };
  const archG = new THREE.ShapeGeometry(archShape(1.0, GR + 1.5, GR + 3.2));
  const arch = (a, b, nrm) => { const p = L(a, b), m = new THREE.Mesh(archG, C.win); m.position.set(X(p[0]), 0, Z(p[1])); m.rotation.y = Math.atan2(nrm[0], nrm[1]); Ms.add(m); };
  const nU = [U[0], U[1]], nV = [Vv[0], Vv[1]];
  [-2.8, 0, 2.8].forEach(a => arch(a, -4.32, [-nV[0], -nV[1]]));
  [-2.5, 0, 2.5].forEach(b => { arch(4.62, b, nU); arch(-4.62, b, [-nU[0], -nU[1]]); });
  // clerestory drum + pyramid roof + finial
  MB(-2.7, 2.7, -2.7, 2.7, GR + 4.85, GR + 5.95, C.mosque); MB(-2.72, 2.72, -2.72, 2.72, GR + 5.1, GR + 5.7, C.glassDk);
  [-1.8, -0.9, 0, 0.9, 1.8].forEach(d => { MB(d - 0.12, d + 0.12, -2.76, 2.76, GR + 5.1, GR + 5.7, C.mosque, { cast: false }); MB(-2.76, 2.76, d - 0.12, d + 0.12, GR + 5.1, GR + 5.7, C.mosque, { cast: false }); });
  const pc = L(0, 0);
  { const p = new THREE.Mesh(new THREE.ConeGeometry(3.35 * Math.SQRT2, 1.55, 4, 1), C.tile); p.position.set(X(pc[0]), GR + 5.95 + 0.775, Z(pc[1])); p.rotation.y = Math.PI / 4 - ua; put(Ms, p, { occ: 1 }); }
  const finial = (sx, sy, h0, s) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 1.3 * s, 8), C.gold); c.position.set(X(sx), h0 + 0.65 * s, Z(sy)); Ms.add(c);
    [[0.3, 0.2], [0.62, 0.15]].forEach(b => { const k = new THREE.Mesh(new THREE.SphereGeometry(b[1] * s, 14, 10), C.gold); k.position.set(X(sx), h0 + b[0] * s, Z(sy)); Ms.add(k); });
    const cr = new THREE.Mesh(new THREE.TorusGeometry(0.26 * s, 0.05 * s, 8, 24, Math.PI * 1.55), C.gold); cr.position.set(X(sx), h0 + 1.15 * s, Z(sy)); cr.rotation.set(0, -ua, Math.PI * 0.72); Ms.add(cr); };
  finial(pc[0], pc[1], GR + 7.45, 1);
  // minaret (square shaft with full-height brown lattice panels, lantern with arched openings, cornice, low pyramid cap) — site photo
  const mn = L(-3.75, 7.35), ma = -3.75, mb = 7.35, latM = M('#6E4B33', 'lattice', [0.28, 0.28]);
  MB(ma - 1.3, ma + 1.3, mb - 1.3, mb + 1.3, GR, GR + 10.8, C.mosque, { occ: 1 }); MB(ma - 1.4, ma + 1.4, mb - 1.4, mb + 1.4, GR, GR + 0.6, C.mosqueBand);
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(d => { const pa = ma + d[0] * 1.31, pb = mb + d[1] * 1.31, w = 0.42, t = 0.03;
    const box = (h0, h1, mat, ww) => d[0] === 0 ? MB(ma - (ww || w), ma + (ww || w), pb - t, pb + t, h0, h1, mat, { cast: false }) : MB(pa - t, pa + t, mb - (ww || w), mb + (ww || w), h0, h1, mat, { cast: false });
    box(GR + 2.2, GR + 9.6, latM); box(GR + 5.6, GR + 6.6, C.win, 0.3); box(GR + 11.2, GR + 12.3, C.win, 0.22); });
  MB(ma - 1.45, ma + 1.45, mb - 1.45, mb + 1.45, GR + 10.8, GR + 11.0, C.mosqueBand); MB(ma - 1.25, ma + 1.25, mb - 1.25, mb + 1.25, GR + 11.0, GR + 12.6, C.mosque);
  MB(ma - 1.55, ma + 1.55, mb - 1.55, mb + 1.55, GR + 12.6, GR + 12.85, C.mosqueBand);
  { const c = new THREE.Mesh(new THREE.ConeGeometry(1.5 * Math.SQRT2, 0.9, 4), C.mosque); c.position.set(X(mn[0]), GR + 12.85 + 0.45, Z(mn[1])); c.rotation.y = Math.PI / 4 - ua; put(Ms, c); }
  finial(mn[0], mn[1], GR + 13.3, 1.0);
  // entrance portal with wooden door and canopy
  MB(-2.6, 0.4, 7.2, 7.7, hf, GR + 4.4, C.mosque); MB(-1.75, -0.45, 7.7, 7.74, hf, GR + 3.0, C.wood, { cast: false }); MB(-2.9, 0.7, 7.2, 8.3, GR + 3.6, GR + 4.35, C.mosqueBand);
  MB(-2.2, 0.0, 7.5, 9.0, GR, hf, C.concrete);
  [[-4.6, 4.6, -4.3, 4.3], [-4.6, 4.6, 4.3, 7.2], [0.6, 4.8, 7.2, 9.2]].forEach(r => { const a0 = r[0], a1 = r[1], b0 = r[2], b1 = r[3];
    [[(a0 + a1) / 2, b0, a1 - a0, 35.5], [(a0 + a1) / 2, b1, a1 - a0, 35.5], [a0, (b0 + b1) / 2, b1 - b0, 125.5], [a1, (b0 + b1) / 2, b1 - b0, 125.5]].forEach(e => { const c = L(e[0], e[1]); XW(c[0], c[1], e[2], e[3]); }); });
  out.ceilMosque = { c: mc, U, V: Vv, rects: [[-4.6, 4.6, -4.3, 4.3, GR + 4.3], [-4.6, 4.6, 4.3, 7.2, GR + 3.7], [0.6, 4.8, 7.2, 9.2, GR + 3.3]] };
  label('المسجد', mn[0] + 3, mn[1] - 2, GR + 15.2, 9);

  /* ================= UTILITY BUILDINGS — AS BUILT =================
     29 site photos, a drive-by video and the gate CCTV, each photo solved as a camera against the ARCH elevations; heights are above the road */
  const Ut = out.site, bg = bagger();
  const UC = { wall: M('#E4DAC2', 'plaster', 2.2), fas: M('#DCD3C1', 'plaster', 2.2), gran: M('#A39D95', 'gran', [0.8, 0.8], { rough: 0.55 }), ledge: M('#C9C3B7', 'plaster', 2),
    bl: M('#385A84', null, 0, { metal: 0.06, rough: 0.55 }), blD: M('#294468', null, 0, { metal: 0.06, rough: 0.58 }), lv: M('#FFFFFF', 'lvB', [0.5, 0.092], { metal: 0.05, rough: 0.55 }),
    gl: M('#5A88DC', null, 0, { metal: 0.95, rough: 0.06 }), glD: M('#1C2B47', null, 0, { metal: 0.75, rough: 0.08 }), dk: M('#17191D', null, 0, { rough: 0.8 }), pvc: M('#E2D9C4', null, 0, { rough: 0.5 }), galv: M('#9DA3A9', null, 0, { metal: 0.6, rough: 0.45 }),
    rust: M('#7B4A33', 'plaster', 1), mem: M('#5A5F5C', 'asphalt', 2.2), memK: M('#474C4A', 'asphalt', 1.4), white: M('#F0F1EF', null, 0, { rough: 0.45 }), grey: M('#9B9A94', 'plaster', 1.2), vent: M('#CFD1D1', 'lvr', [1, 0.09], { rough: 0.6 }), yel: M('#E1B21C', null, 0, { rough: 0.5 }), brown: M('#5B3B28', null, 0, { rough: 0.6 }) };
  const room = (xa, xb, ya, yb, h, mat) => { B(Ut, xa, xb, ya, yb, GR, GR + h, mat || C.util, { occ: 1 }); rectXW(xa, xb, ya, yb); };
  // wall slab with openings on one face (thickness d inwards), heights above the road
  const cutF = (R, f, L0, L1, h0, h1, holes, d, mat) => { const sh = new THREE.Shape([[L0, h0], [L1, h0], [L1, h1], [L0, h1]].map(p => new THREE.Vector2(p[0], p[1]))); holes.forEach(o => { const p = new THREE.Path([[o[0], o[2]], [o[0], o[3]], [o[1], o[3]], [o[1], o[2]]].map(q => new THREE.Vector2(q[0], q[1]))); sh.holes.push(p); });
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), a = g.attributes.position, n = g.attributes.normal, fl = f === 'N' || f === 'E', o0 = f === 'S' ? R[3] : f === 'N' ? R[2] : f === 'E' ? R[1] : R[0];
    for (let i = 0; i < a.count; i++) { const s = a.getX(i), h = a.getY(i), t = a.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), o = f === 'S' || f === 'E' ? o0 - d + t : o0 + d - t, nn = f === 'S' || f === 'E' ? nz : -nz; if (f === 'S' || f === 'N') { a.setXYZ(i, X(s), GR + h, Z(o)); n.setXYZ(i, nx, ny, nn); } else { a.setXYZ(i, X(o), GR + h, Z(s)); n.setXYZ(i, nn, ny, nx); } }
    if (fl) { const P = a.array, N = n.array, U = g.attributes.uv.array; for (let i = 0; i < a.count; i += 3) { for (let k = 0; k < 3; k++) { let t = P[(i + 1) * 3 + k]; P[(i + 1) * 3 + k] = P[(i + 2) * 3 + k]; P[(i + 2) * 3 + k] = t; t = N[(i + 1) * 3 + k]; N[(i + 1) * 3 + k] = N[(i + 2) * 3 + k]; N[(i + 2) * 3 + k] = t; } for (let k = 0; k < 2; k++) { const t = U[(i + 1) * 2 + k]; U[(i + 1) * 2 + k] = U[(i + 2) * 2 + k]; U[(i + 2) * 2 + k] = t; } } }
    bg.add(g, mat || UC.wall); };
  // flat-roofed building: walls, parapet, dark membrane, granite plinth with a thin ledge
  const body = (R, h, pl, pf, cuts) => { const [xa, xb, ya, yb] = R, hr = h - (pf || 0.45), dc = 0.2, cu = cuts || {}; B(Ut, xa + (cu.W ? dc : 0), xb - (cu.E ? dc : 0), ya + (cu.N ? dc : 0), yb - (cu.S ? dc : 0), GR, GR + hr, UC.wall, { occ: 1 }); Object.keys(cu).forEach(f => cutF(R, f, f === 'N' || f === 'S' ? xa : ya, f === 'N' || f === 'S' ? xb : yb, 0, hr, cu[f], dc));
    [[xa, xb, ya, ya + 0.22], [xa, xb, yb - 0.22, yb], [xa, xa + 0.22, ya + 0.22, yb - 0.22], [xb - 0.22, xb, ya + 0.22, yb - 0.22]].forEach(r => bg.box(r[0], r[1], r[2], r[3], GR + hr, GR + h, UC.wall)); bg.box(xa + 0.2, xb - 0.2, ya + 0.2, yb - 0.2, GR + hr - 0.02, GR + hr + 0.03, UC.mem);
    bg.box(xa - 0.03, xb + 0.03, ya - 0.03, yb + 0.03, GR, GR + pl, UC.gran); bg.box(xa - 0.045, xb + 0.045, ya - 0.045, yb + 0.045, GR + pl, GR + pl + 0.022, UC.ledge); rectXW(xa, xb, ya, yb); };
  // box on a wall face: a0..a1 along the face, h0..h1 above the road, o0..o1 outward from the wall plane
  const on = R => (f, a0, a1, h0, h1, o0, o1, mat) => f === 'S' ? bg.box(a0, a1, R[3] + o0, R[3] + o1, GR + h0, GR + h1, mat) : f === 'N' ? bg.box(a0, a1, R[2] - o1, R[2] - o0, GR + h0, GR + h1, mat) : f === 'E' ? bg.box(R[1] + o0, R[1] + o1, a0, a1, GR + h0, GR + h1, mat) : bg.box(R[0] - o1, R[0] - o0, a0, a1, GR + h0, GR + h1, mat);
  // blue steel louvre: frame, optional plain header, columns x rows of slatted panels
  const lou = (O, f, a0, a1, h0, h1, o) => { o = o || {}; const c = o.cols || 1, r = o.rows || 1, hd = o.hdr || 0.07, m = o.mat || UC.lv, fm = o.fr || UC.bl; O(f, a0, a1, h0, h1, 0, 0.05, m); O(f, a0 - 0.02, a1 + 0.02, h1 - hd, h1 + 0.02, 0, 0.085, fm); O(f, a0 - 0.02, a1 + 0.02, h0 - 0.02, h0 + 0.06, 0, 0.085, fm);
    for (let i = 0; i <= c; i++) { const x = i === 0 ? a0 + 0.025 : i === c ? a1 - 0.025 : a0 + (a1 - a0) * i / c, w = i === 0 || i === c ? 0.045 : 0.04; O(f, x - w, x + w, h0, h1, 0, 0.085, fm); }
    for (let j = 1; j < r; j++) { const h = h0 + (h1 - hd - h0) * j / r; O(f, a0, a1, h - 0.035, h + 0.035, 0, 0.08, fm); } };
  // steel door leaves with slatted panels; pv = [from, to] as fractions of the leaf height
  const leafs = (O, f, a0, a1, h0, h1, n, pv, o) => { const w = (a1 - a0) / n, H = h1 - h0; O(f, a0 - 0.08, a1 + 0.08, h0, h1 + 0.08, 0, 0.035, UC.blD);
    for (let i = 0; i < n; i++) { const l0 = a0 + i * w + 0.009, l1 = a0 + (i + 1) * w - 0.009; O(f, l0, l1, h0 + 0.03, h1 - 0.01, 0, 0.065, UC.bl); pv.forEach(p => { O(f, l0 + 0.08, l1 - 0.08, h0 + H * p[0], h0 + H * p[1], 0.06, 0.082, UC.lv); });
      [0.12, 0.5, 0.88].forEach(q => O(f, (i % 2 ? l1 - 0.03 : l0), (i % 2 ? l1 : l0 + 0.03), h0 + H * q, h0 + H * q + 0.14, 0.065, 0.1, UC.blD)); }
    const m = n > 1 ? a0 + w * Math.floor(n / 2) : a1 - 0.14; O(f, m - 0.035, m + 0.035, h0 + Math.min(1.2, H * 0.5), h0 + Math.min(1.2, H * 0.5) + 0.2, 0.065, 0.12, UC.galv); if (o && o.sign) { O(f, m + 0.42, m + 0.72, h0 + H * 0.49, h0 + H * 0.49 + 0.2, 0.066, 0.08, UC.yel); O(f, m - 0.02, m + 0.14, h0 + H * 0.5, h0 + H * 0.5 + 0.22, 0.066, 0.08, UC.white); } };
  // blue aluminium window with mirrored glass, dark reveal line on top
  const wnd = (O, f, a0, a1, h0, h1, n, gl) => { const t = 0.055, z = -0.17; O(f, a0, a1, h0, h1, z - 0.02, z, gl || UC.gl); [[a0, a1, h1 - t, h1], [a0, a1, h0, h0 + t], [a0, a0 + t, h0, h1], [a1 - t, a1, h0, h1]].forEach(r => O(f, r[0], r[1], r[2], r[3], z, z + 0.05, UC.blD)); for (let i = 1; i < (n || 1); i++) { const x = a0 + (a1 - a0) * i / n; O(f, x - 0.035, x + 0.035, h0, h1, z, z + 0.055, UC.blD); } };
  const nrm = f => f === 'E' ? [1, 0] : f === 'W' ? [-1, 0] : f === 'S' ? [0, 1] : [0, -1];
  // rain-water pipe with clamps and an open shoe at the bottom
  const dpipe = (x, y, h1, f, h0) => { const n = nrm(f), px = x + n[0] * 0.12, py = y + n[1] * 0.12; h0 = h0 || 0.66; bg.cyl([px, py, GR + h0], [px, py, GR + h1], 0.08, UC.pvc, 14); bg.cyl([px, py, GR + h0 + 0.03], [px + n[0] * 0.17, py + n[1] * 0.17, GR + h0 - 0.13], 0.08, UC.pvc, 14); bg.cyl([px, py, GR + h1 - 0.03], [x - n[0] * 0.05, y - n[1] * 0.05, GR + h1 + 0.07], 0.08, UC.pvc, 14);
    for (let h = h0 + 0.9; h < h1 - 0.4; h += 1.8) bg.box(px - 0.095, px + 0.095, py - 0.095, py + 0.095, GR + h, GR + h + 0.05, UC.pvc); };
  // galvanised cage ladder on a wall face
  const cage = (x, y, f, h0, h1) => { const n = nrm(f), t = [Math.abs(n[1]), Math.abs(n[0])], o = 0.2, P = (s, d, h) => [x + n[0] * (o + d) + t[0] * s, y + n[1] * (o + d) + t[1] * s, GR + h];
    [-0.23, 0.23].forEach(s => { bg.cyl(P(s, 0, h0), P(s, 0, h1 + 1.1), 0.026, UC.galv, 6); for (let h = h0 + 0.5; h < h1; h += 1.7) bg.cyl(P(s, 0, h), P(s, -o, h), 0.02, UC.galv, 5); }); for (let h = h0 + 0.2; h < h1 + 0.1; h += 0.3) bg.cyl(P(-0.23, 0, h), P(0.23, 0, h), 0.014, UC.galv, 5);
    const hp = a => [Math.cos(a) * 0.37, Math.sin(a) * 0.6]; for (let h = h0 + 2.2; h <= h1 + 1.12; h += 0.78) for (let i = 0; i < 9; i++) { const a = hp(Math.PI * i / 9), b = hp(Math.PI * (i + 1) / 9); bg.cyl(P(a[0], a[1], h), P(b[0], b[1], h), 0.018, UC.galv, 5); }
    [0.18, 0.39, 0.61, 0.82].forEach(q => { const a = hp(Math.PI * q); bg.cyl(P(a[0], a[1], h0 + 2.2), P(a[0], a[1], h1 + 1.1), 0.014, UC.galv, 5); }); };
  // split-type outdoor unit on brackets
  const acu = (x, y, f, h) => { const n = nrm(f), t = [Math.abs(n[1]), Math.abs(n[0])], bx = (s0, s1, d0, d1, a, b, m) => { const xs = [x + t[0] * s0 + n[0] * d0, x + t[0] * s1 + n[0] * d1].sort((p, r) => p - r), ys = [y + t[1] * s0 + n[1] * d0, y + t[1] * s1 + n[1] * d1].sort((p, r) => p - r); bg.box(xs[0], xs[1], ys[0], ys[1], GR + a, GR + b, m); };
    bx(-0.46, 0.46, 0.16, 0.5, h, h + 0.68, UC.white); const c = [x + n[0] * 0.5 - t[0] * 0.12, y + n[1] * 0.5 - t[1] * 0.12]; bg.cyl([c[0], c[1], GR + h + 0.34], [c[0] + n[0] * 0.02, c[1] + n[1] * 0.02, GR + h + 0.34], 0.27, UC.dk, 24); [0.27, 0.19, 0.11].forEach(r => { const g = new THREE.TorusGeometry(r, 0.012, 5, 24); if (n[0]) g.rotateY(Math.PI / 2); g.translate(X(c[0] + n[0] * 0.03), GR + h + 0.34, Z(c[1] + n[1] * 0.03)); bg.add(g, UC.galv); });
    [-0.3, 0.3].forEach(s => { bx(s - 0.02, s + 0.02, 0, 0.56, h - 0.05, h, UC.galv); bx(s - 0.02, s + 0.02, 0, 0.04, h - 0.32, h, UC.galv); }); };
  const flood = (x, y, f, h) => { const n = nrm(f); bg.cyl([x, y, GR + h], [x + n[0] * 0.16, y + n[1] * 0.16, GR + h + 0.02], 0.02, UC.dk, 6); bg.box(x + n[0] * 0.2 - 0.11, x + n[0] * 0.2 + 0.11, y + n[1] * 0.2 - 0.11, y + n[1] * 0.2 + 0.11, GR + h - 0.09, GR + h + 0.09, UC.white); };
  const drum = (x, y, mat, h) => { bg.cyl([x, y, GR + 0.16], [x, y, GR + 0.16 + (h || 0.9)], 0.29, mat, 20); [0.3, 0.62].forEach(q => bg.cyl([x, y, GR + 0.16 + (h || 0.9) * q], [x, y, GR + 0.19 + (h || 0.9) * q], 0.302, mat, 20)); };
  const wbin = (x, y, mat) => { bg.box(x - 0.27, x + 0.27, y - 0.3, y + 0.3, GR + 0.22, GR + 1.0, mat); bg.box(x - 0.3, x + 0.3, y - 0.34, y + 0.33, GR + 1.0, GR + 1.07, mat); [-0.22, 0.22].forEach(s => bg.cyl([x + s, y + 0.24, GR + 0.25], [x + s + 0.06, y + 0.24, GR + 0.25], 0.1, UC.dk, 12)); };
  const wthT = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); let q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, 'rgba(92,80,62,.20)'); q.addColorStop(0.05, 'rgba(92,80,62,.12)'); q.addColorStop(0.2, 'rgba(92,80,62,.03)'); q.addColorStop(0.86, 'rgba(120,96,66,.0)'); q.addColorStop(1, 'rgba(120,96,66,.22)'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 190; i++) { const x = rnd() * 1024, w = 2 + rnd() * 16, L = 40 + rnd() * rnd() * 420, a = 0.02 + rnd() * 0.075; q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, 'rgba(84,72,54,' + a + ')'); q.addColorStop(0.6, 'rgba(84,72,54,' + a * 0.6 + ')'); q.addColorStop(1, 'rgba(84,72,54,0)'); g.fillStyle = q; g.fillRect(x, 0, w, L); }
    [150, 300, 415].forEach(y => { g.strokeStyle = 'rgba(100,88,68,.10)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + (rnd() - 0.5) * 5); g.stroke(); });
    for (let i = 0; i < 26; i++) { const x = rnd() * 1024, y = rnd() * 512, r = 20 + rnd() * 90, l = rnd() < 0.5; q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, l ? 'rgba(255,248,230,.10)' : 'rgba(96,84,64,.07)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 14; i++) { let x = rnd() * 1024, y = 120 + rnd() * 330; g.strokeStyle = 'rgba(70,60,48,.22)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 9; y += 4 + rnd() * 13; g.lineTo(x, y); } g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const wthM = stdM({ map: wthT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.95 });
  const wth = (R, f, h, a0, a1) => { const L0 = a0 != null ? a0 : f === 'N' || f === 'S' ? R[0] : R[2], L1 = a1 != null ? a1 : f === 'N' || f === 'S' ? R[1] : R[3], len = L1 - L0, g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv, o = rnd(); for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * len / 16 + o); if (f === 'N') g.rotateY(Math.PI); if (f === 'E') g.rotateY(Math.PI / 2); if (f === 'W') g.rotateY(-Math.PI / 2);
    const m = (L0 + L1) / 2, e = 0.006; g.translate(X(f === 'E' ? R[1] + e : f === 'W' ? R[0] - e : m), GR + h / 2, Z(f === 'S' ? R[3] + e : f === 'N' ? R[2] - e : m)); wthL.push(g); }, wthL = [];
  const G2p = [[0.1, 0.46], [0.55, 0.92]];   // two slatted panels per leaf

  // ---- generator building: 79.0–105.6 × 184.0–197.1, top 7.7; the louvres and the doors face the street (north) ----
  { const R = [79.0, 105.6, 184.0, 197.1], O = on(R); body(R, 7.7, 0.5); ['N', 'S', 'E', 'W'].forEach(f => wth(R, f, 7.7)); ceilRect(R[0], R[1], R[2], R[3], GR + 7.0);
    const six = [[84.73, 86.35], [87.37, 88.99], [90.17, 91.79], [92.78, 94.43], [95.55, 97.17], [98.06, 99.68]];
    ['N', 'S'].forEach(f => { six.forEach(d => lou(O, f, d[0], d[1], 0.49, 3.78, { hdr: 0.42, rows: 2 })); leafs(O, f, 100.3, 102.3, 0.3, 2.6, 2, G2p, { sign: f === 'N' }); O(f, 86.6, 87.25, 5.5, 6.2, 0, 0.03, UC.vent); });
    leafs(O, 'N', 81.39, 83.42, 0.62, 3.8, 2, [[0.06, 0.33], [0.37, 0.63], [0.67, 0.95]]);
    // granite steps up to the switch-room door
    [[0.85, 0.6], [1.22, 0.45], [1.59, 0.3], [1.96, 0.15]].forEach(s => { bg.box(81.2, 83.5, 184.0 - s[0], 184.0, GR, GR + s[1] - 0.03, UC.grey); bg.box(81.16, 83.54, 184.0 - s[0] - 0.02, 184.0, GR + s[1] - 0.03, GR + s[1], UC.gran); });
    [88.6, 91.3, 93.85, 96.5, 99.15].forEach(x => { bg.cyl([x, 184.05, GR + 6.05], [x, 183.15, GR + 6.03], 0.15, UC.grey, 18); bg.cyl([x, 183.16, GR + 6.03], [x, 183.14, GR + 6.03], 0.115, UC.dk, 18); });   // exhaust sleeves
    flood(82.35, 184.0, 'N', 4.5); flood(101.9, 184.0, 'N', 4.3); bg.cyl([79.7, 183.93, GR + 0.1], [79.7, 183.93, GR + 6.15], 0.03, UC.grey, 8); bg.box(79.62, 79.78, 183.86, 184.0, GR + 6.1, GR + 6.3, UC.dk); [1.3, 2.9, 4.5].forEach(h => bg.box(79.64, 79.76, 183.88, 184.0, GR + h, GR + h + 0.05, UC.galv));
    bg.box(79.04, 79.18, 183.9, 184.0, GR + 1.62, GR + 1.86, UC.yel); bg.box(79.05, 79.17, 183.89, 184.0, GR + 1.86, GR + 1.92, UC.dk);
    dpipe(79.0, 184.75, 7.05, 'W'); cage(79.0, 196.3, 'W', 0.4, 7.7);
    [[185.1, 190.1], [191.2, 196.3]].forEach(d => { lou(O, 'E', d[0], d[1], 0.5, 3.5, { cols: 5, rows: 2 }); lou(O, 'E', d[0], d[1], 4.0, 6.15, { cols: 5, rows: 2 }); }); dpipe(105.6, 184.5, 7.05, 'E'); dpipe(105.6, 196.8, 7.05, 'E');
    label('غرفة المولدات', 92.3, 190.5, GR + 9.6, 13); }

  // ---- diesel room (generator fuel): 107.7–114.3 × 183.7–198.6, mono-pitch 4.28 → 4.70 with a deep fascia ----
  { const xa = 107.7, xb = 114.3, ya = 183.7, yb = 198.6, R = [xa, xb, ya, yb], O = on(R); { const m = new THREE.Mesh(extEW([[xa, GR], [xb, GR], [xb, GR + 3.88], [xa, GR + 4.3]], ya + 0.2, yb - 0.2), UC.wall); put(Ut, m, { occ: 1 }); ['N', 'S'].forEach(f => cutF(R, f, xa, xb, 0, 3.86, [[111.6, 113.0, 2.9, 3.36], [108.9, 110.3, 2.9, 3.36]], 0.2)); } rectXW(xa, xb, ya, yb); ceilRect(xa, xb, ya, yb, GR + 3.9);
    bg.add(extEW([[xa - 0.14, GR + 4.29], [xb + 0.14, GR + 3.86], [xb + 0.14, GR + 4.28], [xa - 0.14, GR + 4.71]], ya - 0.14, yb + 0.14), UC.fas); bg.box(xa - 0.03, xb + 0.03, ya - 0.03, yb + 0.03, GR, GR + 0.42, UC.gran); bg.box(xa - 0.045, xb + 0.045, ya - 0.045, yb + 0.045, GR + 0.42, GR + 0.44, UC.ledge);
    leafs(O, 'N', 110.0, 111.95, 0.12, 2.38, 2, G2p); ['N', 'S'].forEach(f => [[111.6, 113.0], [108.9, 110.3]].forEach(w => wnd(O, f, w[0], w[1], 2.9, 3.36, 2)));
    O('E', 190.2, 191.5, 1.63, 2.83, 0, 0.05, M('#7A4A35')); [[184.3], [198.0]].forEach(q => dpipe(xb, q[0], 3.62, 'E', 0.55));
    bg.box(109.3, 109.72, 183.2, 183.62, GR + 0.16, GR + 0.78, UC.yel); bg.box(109.26, 109.76, 183.16, 183.64, GR + 0.78, GR + 0.86, UC.yel); drum(108.95, 183.36, M('#2A5C9E', null, 0, { rough: 0.4 }), 0.8); { const hr = M('#A3262A', null, 0, { rough: 0.45 }); bg.cyl([108.45, 183.5, GR + 0.15], [108.45, 183.5, GR + 0.5], 0.055, hr, 12); bg.cyl([108.45, 183.5, GR + 0.5], [108.45, 183.5, GR + 0.58], 0.075, hr, 12); bg.cyl([108.34, 183.5, GR + 0.4], [108.56, 183.5, GR + 0.4], 0.04, hr, 10); }
    [[107.05, 184.6, '#1D1F22'], [106.95, 185.4, '#2A5C9E'], [107.1, 186.15, '#1D1F22'], [106.35, 185.0, '#2A5C9E']].forEach(d => drum(d[0], d[1], M(d[2], null, 0, { rough: 0.45 })));
    wbin(115.2, 184.1, M('#6E7377', null, 0, { rough: 0.6 })); label('غرفة خزانات الديزل', 111, 191, GR + 7.2, 14); }

  // ---- boiler building: 95.0–112.5 × 162.4–173.1, top 7.85 ----
  { const R = [95.0, 112.5, 162.4, 173.1], O = on(R), bays = [[95.3, 100.95], [101.3, 107.0]], wE = [[169.81, 171.15, 1.56, 2.65], [167.99, 169.33, 1.56, 2.65], [166.09, 167.41, 1.56, 2.65], [167.98, 169.22, 4.67, 5.8], [166.12, 167.38, 4.67, 5.8]], wS = [[109.1, 109.8, 1.8, 2.5], [110.75, 111.45, 1.8, 2.5], [109.1, 109.8, 4.75, 5.45], [110.75, 111.45, 4.75, 5.45]]; body(R, 7.85, 0.5, 0.45, { E: wE, S: wS }); wth(R, 'W', 7.85); wth(R, 'S', 7.85, 95.0, 109.0); ceilRect(R[0], R[1], R[2], R[3], GR + 6.65);
    // north face: louvred doors, rust-stained beige band, high louvres; south face: louvred doors only
    bays.forEach(b => { leafs(O, 'N', b[0], b[1], 0.12, 3.48, 4, [[0.13, 0.46], [0.56, 0.93]], { sign: b[0] < 100 }); lou(O, 'N', b[0], b[1], 3.97, 6.63, { cols: 5, rows: 2 }); leafs(O, 'S', b[0], b[1], 0.06, 3.45, 4, [[0.13, 0.46], [0.56, 0.93]]); });
    { const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#E3D3AE'; g.fillRect(0, 0, 1024, 64); for (let i = 0; i < 120; i++) { const x = rnd() * 1024, w = 3 + rnd() * 26, a = 0.05 + rnd() * 0.2, l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(168,92,34,' + a * 1.6 + ')'); l.addColorStop(1, 'rgba(168,92,34,0)'); g.fillStyle = l; g.fillRect(x, 0, w, 64); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; bays.forEach(b => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b[1] - b[0], 0.46), stdM({ map: t })); m.rotation.y = Math.PI; m.position.set(X((b[0] + b[1]) / 2), GR + 3.76, Z(162.4) - 0.02); m.receiveShadow = true; Ut.add(m); }); }
    [97.8, 99.3, 103.2, 104.8].forEach(x => bg.cyl([x, 162.45, GR + 4.32], [x, 161.45, GR + 4.27], 0.06, UC.brown, 12));
    leafs(O, 'N', 107.95, 108.85, 0.1, 2.3, 1, []);
    // south-east corner rooms: small windows and two outdoor units over the door end
    wS.forEach(w => wnd(O, 'S', w[0], w[1], w[2], w[3], 1, UC.glD)); acu(107.35, 173.1, 'S', 3.72); acu(108.4, 173.1, 'S', 3.72); [107.75, 108.8].forEach(x => bg.cyl([x, 173.16, GR + 4.3], [x, 173.16, GR + 7.6], 0.03, UC.white, 8));
    wE.forEach(w => wnd(O, 'E', w[0], w[1], w[2], w[3], 2, w[2] < 3 ? UC.glD : UC.gl)); dpipe(112.5, 162.85, 7.0, 'E'); dpipe(112.5, 172.7, 7.0, 'E');
    bg.box(112.2, 112.55, 167.5, 167.9, GR + 7.85, GR + 8.1, UC.dk);
    [[164.6, 165.7], [169.8, 170.9]].forEach(v => lou(O, 'W', v[0], v[1], 5.45, 6.42, { mat: UC.vent, fr: UC.vent })); [[163.35, 164.3], [170.7, 171.7]].forEach(d => leafs(O, 'W', d[0], d[1], 0.2, 2.32, 1, G2p)); cage(95.0, 172.35, 'W', 0.45, 7.85); dpipe(95.0, 162.75, 7.0, 'W'); dpipe(95.14, 173.1, 6.85, 'S', 0.3);
    // two flue stacks with rusty spark-arrestor baskets
    [[99.3, 164.6], [104.6, 164.6]].forEach(c => { bg.cyl([c[0], c[1], GR + 7.3], [c[0], c[1], GR + 8.85], 0.47, M('#D9D9D3', null, 0, { rough: 0.5, metal: 0.15 }), 28); bg.cyl([c[0], c[1], GR + 7.35], [c[0], c[1], GR + 7.6], 0.62, UC.ledge, 28); const rb = M('#3A2C26', null, 0, { rough: 0.85 });
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, x = c[0] + Math.cos(a) * 0.52, y = c[1] + Math.sin(a) * 0.52; bg.cyl([x, y, GR + 8.7], [x, y, GR + 9.86], 0.018, rb, 5); } [8.72, 8.95, 9.18, 9.41, 9.64, 9.86].forEach(h => { const g = new THREE.TorusGeometry(0.52, 0.02, 5, 28); g.rotateX(Math.PI / 2); g.translate(X(c[0]), GR + h, Z(c[1])); bg.add(g, rb); });
      bg.cyl([c[0], c[1], GR + 9.86], [c[0], c[1], GR + 10.05], 0.57, rb, 28, 0.1); bg.cyl([c[0], c[1], GR + 8.83], [c[0], c[1], GR + 8.87], 0.5, rb, 28); bg.cyl([c[0], c[1], GR + 8.9], [c[0], c[1], GR + 9.8], 0.3, M('#1E1815', null, 0, { rough: 0.9 }), 20); });
    // red fire main along the foot of the east wall and round the south-east corner
    [[[113.0, 161.0, 0.24], [113.0, 173.5, 0.24]], [[113.0, 173.5, 0.24], [110.2, 173.5, 0.24]]].forEach(p => bg.cyl([p[0][0], p[0][1], GR + p[0][2]], [p[1][0], p[1][1], GR + p[1][2]], 0.06, M('#8F3A2E', null, 0, { rough: 0.55 }), 12)); [[113.0, 163.5], [113.0, 167.4], [113.0, 171.3]].forEach(p => bg.box(p[0] - 0.09, p[0] + 0.09, p[1] - 0.05, p[1] + 0.05, GR + 0.15, GR + 0.32, UC.dk)); bg.cyl([113.0, 173.5, GR + 0.24], [113.0, 173.52, GR + 0.24], 0.085, UC.dk, 12);
    F(g0, [[95.0, 173.1], [107.4, 173.1], [107.4, 176.6], [95.0, 176.6]], GR + 0.03, C.asphalt); wbin(113.5, 172.1, M('#6E7377', null, 0, { rough: 0.6 })); bg.rbox(113.55, 171.2, 0.7, 0.5, 25, GR + 0.16, GR + 0.42, M('#CFC9BD'));
    label('غرفة الغلايات', 103.7, 167.7, GR + 12.2, 13); }

  // ---- boiler fuel room: 101.2–112.7 × 154.6–160.8, mono-pitch 4.50 → 5.06 ----
  { const xa = 101.2, xb = 112.7, ya = 154.6, yb = 160.8, R = [xa, xb, ya, yb], O = on(R); put(Ut, new THREE.Mesh(extNS([[ya, GR], [yb, GR], [yb, GR + 4.52], [ya, GR + 3.96]], xa + 0.2, xb - 0.2), UC.wall), { occ: 1 }); ['W', 'E'].forEach(f => cutF(R, f, ya, yb, 0, 3.95, [[158.2, 159.6, 2.96, 3.46], [155.6, 157.0, 2.96, 3.46]], 0.2)); rectXW(xa, xb, ya, yb); ceilRect(xa, xb, ya, yb, GR + 4.0);
    bg.add(extNS([[ya - 0.14, GR + 3.94], [yb + 0.14, GR + 4.52], [yb + 0.14, GR + 5.07], [ya - 0.14, GR + 4.49]], xa - 0.14, xb + 0.14), UC.fas); bg.box(xa - 0.03, xb + 0.03, ya - 0.03, yb + 0.03, GR, GR + 0.5, UC.gran); bg.box(xa - 0.045, xb + 0.045, ya - 0.045, yb + 0.045, GR + 0.5, GR + 0.52, UC.ledge);
    leafs(O, 'W', 156.62, 158.58, 0.12, 2.38, 2, G2p); ['W', 'E'].forEach(f => [[158.2, 159.6], [155.6, 157.0]].forEach(w => wnd(O, f, w[0], w[1], 2.96, 3.46, 2)));
    // insulated pipe between the two rooms, red and black branches
    bg.cyl([101.9, 161.35, GR + 0.1], [101.9, 161.35, GR + 2.1], 0.15, UC.galv, 18); bg.cyl([101.9, 161.2, GR + 2.1], [101.9, 162.42, GR + 2.1], 0.15, UC.galv, 18); [0.5, 1.2, 1.9].forEach(h => bg.cyl([101.9, 161.35, GR + h], [101.9, 161.35, GR + h + 0.04], 0.158, UC.dk, 18)); bg.cyl([103.4, 161.7, GR + 0.1], [103.4, 161.7, GR + 1.5], 0.035, M('#8F3A2E', null, 0, { rough: 0.55 }), 10); bg.cyl([103.1, 161.2, GR + 0.12], [103.1, 161.2, GR + 0.9], 0.07, UC.dk, 12);
    bg.box(112.72, 112.8, 160.3, 160.5, GR + 0.6, GR + 0.8, UC.yel); bg.cyl([113.1, 160.2, GR + 0.15], [113.1, 160.2, GR + 0.32], 0.17, UC.dk, 16); label('غرفة وقود الغلايات', 107, 157.5, GR + 7.6, 13); }

  // ---- underground water tank with its raised slab, and the pump house (only the entrance block stands above the ground) ----
  { const P = [68.1, 74.5, 184.0, 188.8], O = on(P); wth(P, 'S', 4.5); body(P, 4.5, 0.34, 0.35, { N: [[70.2, 72.25, 2.36, 2.82]], W: [[185.55, 187.45, 2.47, 2.87]], E: [[187.2, 188.2, 2.4, 2.85]] }); ceilRect(68.1, 74.7, 184.0, 188.8, GR + 4.0); ceilRect(68.1, 74.7, 188.8, 202.1, GR + 1.2);
    wnd(O, 'N', 70.2, 72.25, 2.36, 2.82, 4, UC.glD); wnd(O, 'W', 185.55, 187.45, 2.47, 2.87, 4, UC.glD); wnd(O, 'E', 187.2, 188.2, 2.4, 2.85, 2, UC.glD); leafs(O, 'E', 184.45, 185.45, 1.02, 3.25, 1, G2p);
    for (let k = 0; k < 5; k++) bg.box(74.5, 74.88 + k * 0.28, 184.3, 185.6, GR, GR + 1.0 - k * 0.2, UC.grey);
    bg.box(67.98, 68.12, 183.88, 184.02, GR + 3.72, GR + 3.9, UC.dk); bg.cyl([68.0, 183.9, GR + 3.75], [67.85, 183.75, GR + 3.66], 0.05, UC.white, 10);
    // slab: granite, beige band, dark membrane kerb and top
    const slabs = [[43.4, 68.1, 184.0, 202.1], [68.1, 74.5, 188.8, 202.1]]; slabs.forEach((s, i) => { const [a, b, c, d] = s; bg.box(a, b, c, d, GR, GR + 0.45, UC.gran); bg.box(a + 0.02, b - 0.02, c + (i ? 0 : 0.02), d - 0.02, GR + 0.45, GR + 0.74, UC.wall); bg.box(a + 0.05, b - 0.05, c + 0.05, d - 0.05, GR + 0.74, GR + 0.79, UC.mem); });
    [[43.34, 74.56, 183.94, 184.3, 1], [43.34, 43.7, 183.94, 202.16], [43.34, 74.56, 201.8, 202.16], [74.2, 74.56, 188.8, 202.16]].forEach((k, i) => bg.box(k[0], i === 0 ? 68.1 : k[1], k[2], k[3], GR + 0.72, GR + 0.9, UC.memK)); rectXW(43.4, 74.5, 184.0, 202.1);
    { const m = new THREE.Mesh(boxG(30.5, 0.86, 18.1), UC.memK); m.visible = false; m.position.set(X(59.25), GR + 0.43, Z(193.05)); Ut.add(m); out.occ.push(m); }
    const vr = M('#7E2B25', null, 0, { rough: 0.5 }); [[51.0, 192.1], [63.2, 192.0], [50.9, 201.0], [63.1, 201.0]].forEach(v => { bg.cyl([v[0], v[1], GR + 0.78], [v[0], v[1], GR + 1.95], 0.075, vr, 12); [-1, 1].forEach(s => { let p = [v[0], v[1], GR + 1.98]; for (let i = 1; i <= 6; i++) { const a = Math.PI / 2 * i / 6, q = [v[0] + s * 0.34 * Math.sin(a), v[1], GR + 1.98 - 0.16 * (1 - Math.cos(a))]; bg.cyl(p, q, 0.075, vr, 10); p = q; } }); });
    [[44.7, 46.9, 186.0, 188.5], [65.8, 67.2, 190.0, 191.3], [65.6, 67.0, 193.2, 194.4]].forEach(h => { bg.box(h[0], h[1], h[2], h[3], GR + 0.78, GR + 0.93, UC.memK); bg.box(h[0] + 0.1, h[1] - 0.1, h[2] + 0.1, h[3] - 0.1, GR + 0.93, GR + 0.96, UC.galv); });
    bg.box(67.7, 68.3, 188.8, 201.5, GR + 0.78, GR + 1.35, UC.memK);
    { const w = [66.75, 185.35], pf = []; const add = (r, h) => pf.push(new THREE.Vector2(r, h)); add(0.01, 0); add(0.9, 0); for (let k = 0; k < 9; k++) { const h = 0.08 + k * 0.2; add(0.93, h); add(0.955, h + 0.05); add(0.955, h + 0.11); add(0.925, h + 0.16); } add(0.9, 1.92); add(0.72, 2.03); add(0.3, 2.1); add(0.27, 2.17); add(0.01, 2.18); const g = new THREE.LatheGeometry(pf, 32); g.translate(X(w[0]), GR + 0.8, Z(w[1])); bg.add(g, M('#F1F2F2', null, 0, { rough: 0.42 })); }
    bg.cyl([65.6, 184.2, GR + 0.95], [68.1, 184.2, GR + 0.95], 0.03, UC.grey, 8); bg.cyl([65.6, 184.0, GR + 0.2], [65.6, 184.0, GR + 0.98], 0.03, UC.grey, 8);
    [[47.21, 183.6, UC.dk, 1.09, 0.07], [45.45, 183.73, UC.galv, 0.93, 0], [44.49, 183.82, M('#7E7267'), 0.94, 0]].forEach(p => { bg.cyl([p[0], p[1], GR + 0.14], [p[0] - p[4], p[1] + p[4], GR + 0.15 + p[3]], 0.036, p[2], 12); bg.cyl([p[0] - p[4], p[1] + p[4], GR + 0.12 + p[3]], [p[0] - p[4], p[1] + p[4], GR + 0.17 + p[3]], 0.045, p[2], 12); });
    { const g = boxG(0.78, 0.7, 0.012); g.rotateX(0.42); g.translate(X(49.05), GR + 0.48, Z(183.74)); bg.add(g, M('#643325', 'plaster', 1)); } bg.cyl([43.5, 183.88, GR + 0.2], [43.95, 183.74, GR + 0.2], 0.035, UC.white, 8); bg.cyl([43.62, 183.86, GR + 0.2], [43.6, 183.86, GR + 0.36], 0.05, UC.galv, 10); { let p = null; for (let i = 0; i <= 14; i++) { const t = i / 14, q = [44.0 + t * 4.4, 183.86, GR + 0.17 + 0.42 * t * t + 0.06 * Math.sin(t * 9)]; if (p) bg.cyl(p, q, 0.014, UC.grey, 5); p = q; } }
    [[72.05, 182.35], [73.35, 182.5]].forEach(q => { bg.box(q[0] - 0.36, q[0] + 0.36, q[1] - 0.34, q[1] + 0.34, GR + 0.15, GR + 0.17, UC.grey); bg.box(q[0] - 0.3, q[0] + 0.3, q[1] - 0.28, q[1] + 0.28, GR + 0.17, GR + 0.18, UC.dk); });   // drain gratings
    label('خزان المياه + غرفة المضخات', 61, 193, GR + 6.2, 20); }

  { const m = new THREE.Mesh(mergeG(wthL), wthM); m.receiveShadow = true; m.renderOrder = 1; m.userData.noAO = true; Ut.add(m); }
  // ---- guard houses (same design at both gates): cream walls, granite dado, steep clay-tile mansard, door + window towards the gate (west) ----
  const tileR = M('#A56F5C', 'tile', [1 / 19, 1 / 2.2]), gtB = M('#2C4270', null, 0, { metal: 0.2, rough: 0.5 });
  const guardH = (xa, xb, ya, yb, name) => { const R = [xa, xb, ya, yb], O = on(R), w = xb - xa, d = yb - ya, HW = 3.8, dc = 0.16, wW = [[ya + 2.0, ya + 3.95, 1.48, 2.78], [ya + 0.62, ya + 1.68, 0.3, 2.74]]; B(Ut, xa + dc, xb, ya, yb, GR, GR + HW, UC.wall, { occ: 1 }); cutF(R, 'W', ya, yb, 0, HW, wW, dc); rectXW(xa, xb, ya, yb); ceilRect(xa, xb, ya, yb, GR + 3.4);
    bg.box(xa + dc, xb + 0.03, ya - 0.03, yb + 0.03, GR, GR + 0.52, UC.gran); O('W', ya - 0.03, ya + 0.62, 0, 0.52, 0, 0.03, UC.gran); O('W', ya + 1.68, yb + 0.03, 0, 0.52, 0, 0.03, UC.gran); bg.box(xa - 0.48, xb + 0.48, ya - 0.48, yb + 0.48, GR + HW - 0.02, GR + HW + 0.1, UC.white);
    { const H = 1.05, g = new THREE.CylinderGeometry(Math.SQRT1_2 * (w - 0.1) / (w + 1.0), Math.SQRT1_2, H, 4, 1, true).toNonIndexed(); g.rotateY(Math.PI / 4); g.scale(w + 1.0, 1, d + 1.0); g.translate(X((xa + xb) / 2), GR + HW + 0.1 + H / 2, Z((ya + yb) / 2)); g.computeVertexNormals(); bg.add(g, tileR); bg.box(xa + 0.08, xb - 0.08, ya + 0.08, yb - 0.08, GR + HW + H + 0.06, GR + HW + H + 0.12, UC.fas); [[xa, ya], [xb, ya], [xb, yb], [xa, yb]].forEach((c, i) => { const sx = i === 0 || i === 3 ? -1 : 1, sy = i < 2 ? -1 : 1, k = (w - 0.1) / (w + 1.0); bg.cyl([(xa + xb) / 2 + sx * (w + 1.0) / 2, (ya + yb) / 2 + sy * (d + 1.0) / 2, GR + HW + 0.12], [(xa + xb) / 2 + sx * (w + 1.0) * k / 2, (ya + yb) / 2 + sy * (d + 1.0) * k / 2, GR + HW + H + 0.12], 0.07, tileR, 8); }); }
    O('W', ya + 0.62, ya + 1.68, 0.3, 2.74, -0.13, -0.09, UC.brown); O('W', ya + 1.5, ya + 1.56, 1.3, 1.5, -0.09, -0.03, UC.galv); wnd(O, 'W', ya + 2.0, ya + 3.95, 1.48, 2.78, 2, UC.glD); bg.box(xa - 0.6, xa, ya + 0.5, ya + 1.8, GR, GR + 0.3, UC.grey); bg.box(xa - 0.92, xa - 0.6, ya + 0.5, ya + 1.8, GR, GR + 0.22, UC.grey);
    bg.cyl([xa + 0.12, ya - 0.05, GR + 0.2], [xa + 0.12, ya - 0.05, GR + 1.95], 0.03, UC.brown, 8); O('N', xb - 2.05, xb - 1.5, 0.95, 1.93, 0, 0.2, UC.white); acu(xb, ya + 1.4, 'E', 1.9); label(name, (xa + xb) / 2, (ya + yb) / 2, GR + 7.0, 10); };
  guardH(23.0, 27.9, 206.2, 210.5, 'غرفة الأمن الفرعية'); guardH(133.2, 138.0, 199.5, 204.1, 'غرفة الأمن الرئيسية');
  // gates: blue steel leaves with a square grid between beige pillars, small bar gate beside the guard house
  const gLeaf = (hx, hy, ang, len) => { const r = ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), at = (d) => [hx + c * d, hy + s * d], md = at(len / 2), rb = (a, b, h0, h1, th) => { const m = at((a + b) / 2); bg.rbox(m[0], m[1], b - a, th || 0.07, ang, GR + h0, GR + h1, gtB); };
    rb(0, len, 0.08, 0.24); rb(0, len, 2.38, 2.54); rb(0, len, 1.28, 1.36, 0.06); rb(0, 0.15, 0.08, 2.54, 0.09); rb(len - 0.15, len, 0.08, 2.54, 0.09); for (let d = 0.28; d < len - 0.1; d += 0.2) rb(d - 0.011, d + 0.011, 0.24, 2.42, 0.022); for (let h = 0.44; h < 2.4; h += 0.2) rb(0.1, len - 0.1, h - 0.011, h + 0.011, 0.022); };
  const pil = (x, y, h) => { bg.box(x - 0.25, x + 0.25, y - 0.25, y + 0.25, GR, GR + (h || 3.0), UC.wall); bg.box(x - 0.31, x + 0.31, y - 0.31, y + 0.31, GR + (h || 3.0), GR + (h || 3.0) + 0.1, UC.ledge); };
  const barG = (a, b) => { const y = yS((a + b) / 2); for (let x = a + 0.1; x < b - 0.05; x += 0.14) bg.box(x - 0.012, x + 0.012, y - 0.012, y + 0.012, GR + 0.1, GR + 2.2, C.steelB); [0.12, 1.1, 2.16].forEach(h => bg.box(a, b, y - 0.03, y + 0.03, GR + h, GR + h + 0.07, C.steelB)); };
  const skew = Math.atan((204.5 - 210.4) / 94) * 180 / Math.PI;
  pil(123.42, yS(123.42)); pil(130.85, yS(130.85)); gLeaf(123.7, yS(123.7), skew, 3.42); gLeaf(130.55, yS(130.55), -76, 3.5); bg.box(131.1, 133.2, yS(132.1) - 0.11, yS(132.1) + 0.11, GR, GR + 3.0, UC.wall); wbin(132.75, 201.9, M('#6E7377', null, 0, { rough: 0.6 }));   // west leaf closed, east leaf open into the yard (photo + Gate 3 camera)
  pil(11.0, yS(11.0)); pil(19.6, yS(19.6)); gLeaf(11.3, yS(11.3), skew, 3.98); gLeaf(19.3, yS(19.3), 180 + skew, 3.98); barG(20.0, 22.95); bg.cyl([127.05, 179.76, GR + 0.18], [127.05, 179.76, GR + 2.3], 0.03, UC.galv, 8); bg.cyl([127.05, 179.79, GR + 2.0], [127.05, 179.81, GR + 2.0], 0.36, UC.galv, 28); bg.cyl([127.05, 179.81, GR + 2.0], [127.05, 179.815, GR + 2.0], 0.34, C.red, 28); bg.box(126.82, 127.28, 179.815, 179.82, GR + 1.95, GR + 2.05, UC.white);
  // barrier outside the main gate, visitor-policy board
  { const by = yS(126.5) + 2.7; bg.box(130.85, 131.15, by - 0.18, by + 0.18, GR, GR + 1.2, M('#D2502F')); for (let k = 0; k < 10; k++) bg.box(130.9 - (k + 1) * 0.72, 130.9 - k * 0.72, by - 0.045, by + 0.045, GR + 0.95, GR + 1.06, UC.white); bg.box(123.5, 123.7, by - 0.1, by + 0.1, GR, GR + 0.95, UC.grey);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 320; const g = sc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#C0272D'; g.font = "bold 20px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('سياسة استقبال الزائرين', 128, 70);
    g.fillStyle = '#7BC043'; [0, 1, 2, 3].forEach(i => g.fillRect(150 + i * 12, 40 - i * 6, 8, 14 + i * 6)); g.fillStyle = '#444'; for (let i = 0; i < 12; i++) g.fillRect(30, 95 + i * 17, 196, 3);
    const t = new THREE.CanvasTexture(sc); t.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), stdM({ map: t, side: THREE.DoubleSide })); pm.position.set(X(132.1), GR + 1.45, Z(yS(132.1) + 1.1)); Ut.add(pm); bg.box(131.98, 132.22, yS(132.1) + 1.0, yS(132.1) + 1.12, GR, GR + 0.85, UC.dk); }
  // three leafless trees beside the main security room (photo of the gate)
  { const tw = M('#6B5D50', null, 0, { rough: 0.9 }), grow = (p, d, L, r, k) => { const q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L]; bg.cyl(p, q, r, tw, k > 2 ? 6 : 4, r * 0.62); if (k <= 0) return; const n = 2 + (rnd() < 0.6 ? 1 : 0); for (let i = 0; i < n; i++) { const e = [d[0] + (rnd() - 0.5) * 0.95, d[1] + (rnd() - 0.5) * 0.95, d[2] * 0.92 + 0.12], l = Math.hypot(e[0], e[1], e[2]); grow(q, [e[0] / l, e[1] / l, e[2] / l], L * (0.66 + rnd() * 0.22), r * 0.6, k - 1); } };
    [[140.5, 202.6, 1.35], [141.3, 202.9, 0.95], [142.3, 202.7, 0.85]].forEach(t => grow([t[0], t[1], GR], [0.03, 0.02, 1], t[2], 0.055 * t[2] / 0.9, 5)); }
  // the device drawn in the main security room keeps its map position in the data; in 3D it is shown inside the room as built
  out.relocate = (sx, sy) => (sx > 107.9 && sx < 113.1 && sy > 200.3 && sy < 205.9) ? [133.8 + (sx - 107.9) * 0.7, 200.1 + (sy - 200.3) * 0.6] : null;
  B(Ut, 33.4, 41.2, 197.9, 201.9, GR, GR + 0.62, UC.wall); bg.box(33.36, 41.24, 197.86, 201.94, GR, GR + 0.4, UC.gran); F(Ut, [[33.6, 198.1], [41.0, 198.1], [41.0, 201.7], [33.6, 201.7]], GR + 0.63, UC.mem); bg.box(35.2, 36.4, 199.3, 200.5, GR + 0.62, GR + 0.72, UC.galv);
  [[33.4, 197.9], [41.2, 197.9], [41.2, 201.9], [33.4, 201.9]].forEach((p, i, A) => { const q = A[(i + 1) % 4]; [0.95, 1.4].forEach(h => bg.cyl([p[0], p[1], GR + h], [q[0], q[1], GR + h], 0.02, UC.white, 6)); [0, 0.5].forEach(t => bg.cyl([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, GR + 0.6], [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, GR + 1.42], 0.025, UC.white, 6)); });
  /* ================= SITE DETAIL FROM THE CCTV VIEWS AND SITE PHOTOS ================= */
  const St = out.site, UPV = new THREE.Vector3(0, 1, 0);
  const cylAlong = (grp, a, b, h, r, mat, uvU, uvV) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.CylinderGeometry(r, r, len, 10, 1, true), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (uvU || 2), uv.getY(i) * len * (uvV || 1)); const m = new THREE.Mesh(g, mat);
    m.position.set(X((a[0] + b[0]) / 2), h, Z((a[1] + b[1]) / 2)); m.quaternion.setFromUnitVectors(UPV, new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()); grp.add(m); return m; };
  // ---- boundary wall: plain painted wall with a thin coping, Y-shaped arms with barbed wire, floodlights on the inner face; the south-east end is still unpainted blockwork ----
  const eWx = y => out.bnd[1][0] + (out.bnd[2][0] - out.bnd[1][0]) * (y - out.bnd[1][1]) / (out.bnd[2][1] - out.bnd[1][1]); const lamps = [], jts = [], ctr = [78, 95], wallM = M('#E8DFCD', 'plaster', 3.2), cmuM = M('#8E8A83', 'cmu', [0.8, 0.4]);
  const wallSeg = (a, b, opt) => { opt = opt || {}; const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 0.3) return; const ang = Math.atan2(dy, dx) * 180 / Math.PI, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    RB(St, mx, my, len, 0.22, ang, GR, GR + 3.0, opt.raw ? cmuM : wallM); if (!opt.raw) RB(St, mx, my, len, 0.28, ang, GR + 3.0, GR + 3.07, wallM, { cast: false }); if (opt.band) { RB(St, mx, my, len, 0.236, ang, GR, GR + 0.87, M('#9B9994', 'plaster', 2.5), { cast: false }); RB(St, mx, my, len, 0.227, ang, GR + 2.5, GR + 2.525, M('#8F8672'), { cast: false }); }
    if (opt.coil) cylAlong(St, a, b, GR + 3.5, 0.24, C.razor, 2.2, 1);
    let nx = -dy / len, ny = dx / len; if (nx * (ctr[0] - mx) + ny * (ctr[1] - my) < 0) { nx = -nx; ny = -ny; }
    const n = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, y = a[1] + dy * i / n; [-1, 1].forEach(s => bg.cyl([x, y, GR + 3.0], [x + nx * 0.26 * s, y + ny * 0.26 * s, GR + 3.55], 0.02, UC.galv, 4)); if (!opt.raw && i % 2 === 0) jts.push([x, y, 0.025, 0.235, GR, GR + 3.0, ang]); if (opt.raw) { bg.rbox(x, y, 0.34, 0.27, ang, GR, GR + 3.0, M('#A19D95', 'plaster', 1.6)); if (i < n) for (let k = 1; k < 7; k++) { const u = (i + k / 7) / n; bg.rbox(a[0] + dx * u, a[1] + dy * u, 0.07, 0.232, ang, GR + 2.52, GR + 2.6, UC.dk); } } }
    [-1, 0, 1].forEach(s => bg.cyl([a[0] + nx * 0.26 * s, a[1] + ny * 0.26 * s, GR + 3.55], [b[0] + nx * 0.26 * s, b[1] + ny * 0.26 * s, GR + 3.55], 0.007, UC.galv, 4));
    if (!opt.nolamp) for (let t = 9; t < len - 4; t += 18) { const x = a[0] + dx * t / len + nx * 0.32, y = a[1] + dy * t / len + ny * 0.32; lamps.push([x, y, 0.42, 0.22, GR + 2.75, GR + 2.98, ang]); } };
  const B0 = out.bnd, eW = y => B0[1][0] + (B0[2][0] - B0[1][0]) * (y - B0[1][1]) / (B0[2][1] - B0[1][1]); wallSeg(B0[0], B0[3], { band: 1 }); { const nm = t => [B0[0][0] + (B0[1][0] - B0[0][0]) * t, B0[0][1] + (B0[1][1] - B0[0][1]) * t]; wallSeg(B0[0], nm(0.5), { band: 1 }); wallSeg(nm(0.5), B0[1]); } wallSeg(B0[1], [eW(180), 180]); wallSeg([eW(180), 180], B0[2], { raw: 1 });
  [[-0.6, 10.8, 0], [27.9, 123.2, 0], [138.0, 151.5, 0], [151.5, 156.3, 1]].forEach(r => wallSeg([r[0], yS(r[0])], [r[1], yS(r[1])], { raw: r[2], nolamp: 1 }));
  // dry grass along the foot of the unpainted wall and in the gas yard (photos)
  { const bl = []; for (let i = 0; i < 9; i++) { const g = new THREE.ConeGeometry(0.015, 0.30 + rnd() * 0.24, 3, 1, true); g.translate(0, 0.16, 0); g.rotateZ((rnd() - 0.5) * 1.1); g.rotateX((rnd() - 0.5) * 1.1); g.translate((rnd() - 0.5) * 0.22, 0, (rnd() - 0.5) * 0.22); bl.push(g); } const tg = mergeG(bl), n = 430, tm = new THREE.InstancedMesh(tg, stdM({ color: 0xffffff, roughness: 0.95 }), n), cl = new THREE.Color();
    for (let i = 0; i < n; i++) { const nw = i < 370, y = nw ? 162.5 + rnd() * 38 : 164 + rnd() * 34, x = nw ? eWx(y) - 0.3 - rnd() * rnd() * 3.4 : 143 + rnd() * 12; if (x > 145 && x < 151.5 && y > 192) { M4.makeScale(0.001, 0.001, 0.001); } else M4.compose(V.set(X(x), GR + 0.01, Z(y)), Q.setFromAxisAngle(UP, rnd() * 6.28), SV.setScalar(0.6 + rnd() * 0.75)); tm.setMatrixAt(i, M4); tm.setColorAt(i, cl.set(['#A08F58', '#8B8349', '#A8965F', '#7C7B45'][(rnd() * 4) | 0])); } tm.castShadow = true; tm.receiveShadow = true; tm.userData.noAO = true; St.add(tm); }
  IB(St, M('#CFC5B2'), jts, false); IB(St, C.lamp, lamps, false);
  // ---- west strip and north-west corner, AS BUILT (photos of the west road and of the north side): pump room, white water tank, raised concrete tank cover with a vent pipe,
  //      assembly-point sign, bins, white kerbs, worn yellow edge dashes ----
  { const bw = bagger(), crm = M('#EDE4CB', 'plaster', 3), gyF = M('#9B9994', 'plaster', 2.5), con = M('#A39E94', 'plaster', 1.6), wh = M('#ECEDEA', null, 0, { rough: 0.45 }), gv = M('#8E9396', null, 0, { metal: 0.55, rough: 0.45 });
    // pump room: cream render over a grey foot, small high window with a white frame, yellow notice
    const r = [5.0, 9.0, -11.6, -6.0], hR = GR + 3.15; bw.box(r[0], r[1], r[2], r[3], GR, hR, crm); bw.box(r[0] - 0.02, r[1] + 0.02, r[2] - 0.02, r[3] + 0.02, GR, GR + 0.87, gyF); bw.box(r[0] - 0.05, r[1] + 0.05, r[2] - 0.05, r[3] + 0.05, hR - 0.02, hR + 0.05, crm); bw.box(4.6, 9.45, -12.0, -5.5, GR, GR + 0.12, con);
    bw.box(9.0, 9.05, -9.0, -7.9, GR + 2.1, GR + 2.55, wh); bw.box(9.04, 9.06, -8.92, -7.98, GR + 2.17, GR + 2.48, M('#23272E', null, 0, { rough: 0.2 })); bw.box(9.0, 9.02, -8.55, -8.2, GR + 1.68, GR + 1.84, M('#C9B24A'));
    // ribbed polyethylene water tank with two lids and a black hose
    { const c = [3.4, -1.9], pf = [[0.01, 0.1], [1.6, 0.1]]; for (let k = 0; k < 9; k++) { const h = 0.14 + k * 0.26; pf.push([1.6, h], [1.64, h + 0.05], [1.64, h + 0.17], [1.6, h + 0.22]); } pf.push([1.55, 2.48], [1.1, 2.68], [0.5, 2.76], [0.01, 2.78]); const g = new THREE.LatheGeometry(pf.map(p => new THREE.Vector2(p[0], p[1])), 44); g.translate(X(c[0]), GR, Z(c[1])); bw.add(g, wh);
      [[-0.75, 0.35], [0.7, -0.3]].forEach(o => { bw.cyl([c[0] + o[0], c[1] + o[1], GR + 2.6], [c[0] + o[0], c[1] + o[1], GR + 2.95], 0.36, wh, 20); }); bw.box(1.5, 5.3, -3.8, 0, GR, GR + 0.12, con);
      const hs = [[4.1, -2.1, GR + 2.86], [4.75, -1.95, GR + 2.62], [5.06, -1.85, GR + 2.3], [5.09, -1.8, GR + 0.15]]; for (let i = 0; i < 3; i++) bw.cyl(hs[i], hs[i + 1], 0.03, M('#22262B'), 6); }
    // raised concrete cover of the underground tank with an L-shaped vent pipe
    bw.box(-0.35, 4.8, 30.5, 44.0, GR, GR + 0.95, con); bw.box(-0.4, 4.86, 30.44, 44.06, GR + 0.9, GR + 0.97, con); bw.cyl([0.8, 43.0, GR + 0.95], [0.8, 43.0, GR + 1.62], 0.045, gv, 8); bw.cyl([0.8, 43.0, GR + 1.62], [2.1, 43.0, GR + 1.62], 0.045, gv, 8); bw.box(3.1, 3.9, 40.5, 41.3, GR + 0.97, GR + 1.03, gv);
    // assembly-point sign, bins beside the lamp posts
    bw.cyl([8.9, 2.2, GR], [8.9, 2.2, GR + 2.3], 0.03, gv, 8); [[9.15, 82.7], [9.15, 26.7], [9.15, -1.3]].forEach(b => { bw.cyl([b[0], b[1], GR + 0.08], [b[0], b[1], GR + 0.85], 0.24, M('#4B4E51', null, 0, { rough: 0.7 }), 14, 0.29); });
    { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#1F7F4A'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#F4F7F4'; g.lineWidth = 4; g.strokeRect(5, 5, 118, 118); g.fillStyle = '#F4F7F4'; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(q => { g.save(); g.translate(q[0] ? 104 : 24, q[1] ? 104 : 24); g.rotate(Math.PI / 4 + (q[0] ? (q[1] ? Math.PI : Math.PI / 2) : (q[1] ? -Math.PI / 2 : 0))); g.fillRect(-10, -4, 14, 8); g.beginPath(); g.moveTo(4, -10); g.lineTo(16, 0); g.lineTo(4, 10); g.fill(); g.restore(); });
      [[50, 58], [64, 52], [78, 58]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fill(); g.fillRect(p[0] - 6, p[1] + 7, 12, 22); }); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.62), stdM({ map: t, roughness: 0.5 })); sg.position.set(X(8.94), GR + 2.0, Z(2.2)); sg.castShadow = true; St.add(sg); }
    bw.flush(St);
    // yellow edge dashes of the west road and along the east walkway
    const ds = []; for (let y = -3; y < 121; y += 3.4) ds.push([10.2, y, 0.11, 1.5 - rnd() * 0.5, GR + 0.004, GR + 0.012], [20.15, y + 1.2, 0.11, 1.5 - rnd() * 0.5, GR + 0.004, GR + 0.012]); for (let y = 15; y < 120; y += 3.4) ds.push([115.75, y, 0.11, 1.5 - rnd() * 0.5, GR + 0.004, GR + 0.012]); IB(out.ground, M('#BFA04F', 'plaster', 1.2, { rough: 0.9 }), ds, false); }
  // light box on the outer face of the wall, 2 m west of the main gate (site photo)
  { const an = Math.atan(-(204.5 - 210.4) / 94), sx = 118.9, gm = stdM({ color: 0xF4F6EE, roughness: 0.5 }), g = new THREE.Group(), bx = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.25, 0.16), M('#C9CCCB', null, 0, { metal: 0.3, rough: 0.45 })), fc = new THREE.Mesh(new THREE.PlaneGeometry(4.42, 1.18), gm);
    photoTex('gsign.jpg', t => { gm.map = t; gm.emissive.set(0xFFFFFF); gm.emissiveMap = t; gm.emissiveIntensity = 0.22; gm.needsUpdate = true; }); fc.position.z = 0.085; g.add(bx, fc); g.position.set(X(sx), GR + 2.25, Z(yS(sx)) + 0.24); g.rotation.y = an; bx.castShadow = true; St.add(g); }

  // ---- street lighting: tapered round galvanised poles on concrete footings, short raised arm, cobra-head lantern (positions from the photos, the aerial and the CCTV) ----
  const footL = [], poleP = [], armP = [];
  const pole = (x, y, ang, dbl, base) => { footL.push([x, y, 0.5, 0.5, GR, GR + (base || 0.24)], [x, y, 0.34, 0.34, GR, GR + (base || 0.24) + 0.03]); poleP.push([x, y]); (dbl ? [ang, ang + 180] : [ang]).forEach(a => armP.push([x, y, a])); };
  for (let y = -2; y <= 200; y += 28) pole(9.05, y, 0); pole(22.5, 124.6, 180); [18, 38, 58, 78, 98].forEach(y => pole(114.8, y, 0)); pole(115.9, 124.2, 0);
  [20, 40, 86, 106, 122.6].forEach(y => pole(128.15, y, 0, true)); pole(127.8, 162.8, 0, true); pole(127.1, 177.9, 0, true);
  [48.0, 78.5, 96.0, 113.3].forEach(x => pole(x, 8.4, -90, false, 0.3)); pole(25.2, 13.6, -90, false, 0.3); [[142.25, 113], [142.25, 134.5], [142.25, 150]].forEach(p => pole(p[0], p[1], 180));
  pole(39.4, 124.8, 90); pole(102.3, 124.6, 90); pole(107.9, 137.3, -90); [39.2, 57.5, 78.3, 89.2].forEach(x => pole(x, 154.05, -90));
  [45.0, 62.0, 80.0, 102.0].forEach(x => pole(x, 175.2, 90)); pole(114.0, 174.0, 90); pole(42.7, 188.6, 180); pole(25.6, 185.3, 180); [[79.1, 198.6], [97.0, 199.0], [115.0, 199.0]].forEach(p => pole(p[0], p[1], 90)); pole(140.5, 197.0, 180);
  IB(St, UC.grey, footL);
  { const nP = poleP.length, pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.095, 1, 10), C.pole, nP); poleP.forEach((p, i) => { M4.compose(V.set(X(p[0]), GR + 0.24 + 5.13, Z(p[1])), Q.identity(), SV.set(1, 10.26, 1)); pm.setMatrixAt(i, M4); });
    const ag = new THREE.CylinderGeometry(0.03, 0.036, 1.05, 8); ag.rotateZ(-Math.PI / 2 + 0.2); ag.translate(0.5, 10.55, 0); const hg = new THREE.SphereGeometry(1, 16, 10); hg.scale(0.36, 0.07, 0.15); hg.rotateZ(0.14); hg.translate(1.27, 10.7, 0); const lg = new THREE.SphereGeometry(1, 12, 6); lg.scale(0.2, 0.03, 0.1); lg.rotateZ(0.14); lg.translate(1.3, 10.645, 0);
    const am = new THREE.InstancedMesh(ag, C.pole, armP.length), hm = new THREE.InstancedMesh(hg, M('#C9CDCF', null, 0, { metal: 0.25, rough: 0.45 }), armP.length), lm = new THREE.InstancedMesh(lg, C.lamp, armP.length);
    armP.forEach((a, i) => { M4.compose(V.set(X(a[0]), GR, Z(a[1])), Q.setFromAxisAngle(UP, -a[2] * Math.PI / 180), SV.set(1, 1, 1)); [am, hm, lm].forEach(m => m.setMatrixAt(i, M4)); }); [pm, am, hm, lm].forEach(m => { m.castShadow = m === pm; m.receiveShadow = true; m.frustumCulled = false; St.add(m); }); }

  // ---- parking shades (steel columns, truss beams, beige roof) ----
  const shade = (xa, xb, ya, yb, h) => { h = h || 3.0; const alongY = (yb - ya) > (xb - xa), cols = [], L0 = alongY ? ya : xa, L1 = alongY ? yb : xb, n = Math.max(1, Math.round((L1 - L0) / 5.5));
    for (let i = 0; i <= n; i++) { const t = L0 + (L1 - L0) * i / n; if (alongY) { cols.push([xa + 0.3, t, 0.18, 0.18, GR, GR + h]); cols.push([xb - 0.3, t, 0.18, 0.18, GR, GR + h + 0.35]); } else { cols.push([t, ya + 0.3, 0.18, 0.18, GR, GR + h]); cols.push([t, yb - 0.3, 0.18, 0.18, GR, GR + h + 0.35]); } }
    IB(St, C.steel, cols); const rf = new THREE.Mesh(boxG(alongY ? Math.hypot(xb - xa, 0.35) : xb - xa, 0.08, alongY ? yb - ya : Math.hypot(yb - ya, 0.35)), C.shadeR);
    rf.position.set(X((xa + xb) / 2), GR + h + 0.2, Z((ya + yb) / 2)); if (alongY) rf.rotation.z = -Math.atan(0.35 / (xb - xa)); else rf.rotation.x = Math.atan(0.35 / (yb - ya)); put(St, rf);
    if (alongY) { B(St, xa + 0.2, xa + 0.4, ya, yb, GR + h - 0.35, GR + h, C.white); B(St, xb - 0.4, xb - 0.2, ya, yb, GR + h, GR + h + 0.35, C.white); } else { B(St, xa, xb, ya + 0.2, ya + 0.4, GR + h - 0.35, GR + h, C.white); B(St, xa, xb, yb - 0.4, yb - 0.2, GR + h, GR + h + 0.35, C.white); } };
  shade(38.8, 44.6, 154.6, 175.4); shade(146.6, 155.8, 125.0, 158.6);
  for (let k = 0; k <= 12; k++) pline(147.2, 155.6, 125.4 + k * 2.6);
  [[151.2, 128.0, 0], [151.2, 133.2, 0], [151.2, 141.0, 0], [151.2, 146.2, 0], [151.2, 154.0, 0]].forEach((c, i) => car(c[0], c[1], c[2], i + 3));

  // ---- chiller yard (east of the factory, from the shop drawing + key plan) ----
  { const xa = 141.5, xb = 155.6, ya = 53.8, yb = 87.7, Hw = 3.2;
    F(St, [[xa, ya], [xb, ya], [xb, yb], [xa, yb]], GR + 0.03, C.concrete);
    [[xa, xb, ya, ya + 0.25], [xa, xb, yb - 0.25, yb], [xa, xa + 0.25, ya, yb], [xb - 0.25, xb, ya, yb]].forEach(r => B(St, r[0], r[1], r[2], r[3], GR, GR + Hw, C.wallP, { occ: 1 }));
    B(St, 147.6, 151.6, yb - 0.3, yb, GR + Hw, GR + Hw + 0.5, C.wallP); B(St, 148.4, 150.8, yb, yb + 0.05, GR + 0.05, GR + 2.6, C.louvreB, { cast: false }); B(St, xa - 0.05, xa, 83.9, 85.1, GR + 0.05, GR + 2.3, C.doorB, { cast: false }); B(St, xa, xa + 0.3, 82.6, 88.6, GR + Hw, GR + 4.2, C.wallP);
    [[xa, ya], [xb, ya], [xb, yb], [xa, yb]].forEach((p, i, A) => cylAlong(St, p, A[(i + 1) % 4], GR + Hw + 0.35, 0.3, C.razor, 2.2, 1));
    const yl = []; for (let x = xa + 3; x < xb; x += 5) { yl.push([x, ya - 0.3, 0.45, 0.25, GR + Hw - 0.35, GR + Hw - 0.1]); yl.push([x, yb + 0.3, 0.45, 0.25, GR + Hw - 0.35, GR + Hw - 0.1]); } for (let y = ya + 3; y < yb; y += 6) yl.push([xa - 0.3, y, 0.25, 0.45, GR + Hw - 0.35, GR + Hw - 0.1]); IB(St, C.lamp, yl, false);
    const fans = []; [[144.0, 146.6], [150.6, 153.2]].forEach(rw => { B(St, rw[0] - 0.2, rw[1] + 0.2, 56.6, 84.2, GR, GR + 0.3, C.concrete);
      for (let y = 57.0; y < 83.7; y += 5.4) { B(St, rw[0], rw[1], y, y + 5.0, GR + 0.3, GR + 2.7, C.chill); B(St, rw[0] - 0.03, rw[1] + 0.03, y - 0.03, y + 5.03, GR + 2.7, GR + 2.85, C.chillDk); for (let k = 0; k < 3; k++) fans.push([(rw[0] + rw[1]) / 2, y + 0.9 + k * 1.6, 1.0, 1.0, GR + 2.85, GR + 3.05]); } });
    { const fm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 16), C.chillDk, fans.length); fans.forEach((f, i) => { M4.compose(V.set(X(f[0]), (f[4] + f[5]) / 2, Z(f[1])), Q.identity(), SV.set(1, f[5] - f[4], 1)); fm.setMatrixAt(i, M4); }); St.add(fm); }
    [142.3, 142.95].forEach(x => pipeY(St, x, 56.0, 86.9, GR + 1.5, 0.24, C.pipe)); [142.3, 142.95].forEach(x => pipeV(St, x, 86.9, GR + 1.5, GR + 6.1, 0.24, C.pipe));
    [[140.4, 79.4], [140.4, 81.8]].forEach(p => { B(St, p[0] - 0.55, p[0] + 0.55, p[1] - 1.0, p[1] + 1.0, GR, GR + 1.15, C.white); B(St, p[0] - 0.57, p[0] - 0.53, p[1] - 0.6, p[1] + 0.6, GR + 0.25, GR + 1.0, M('#1F2328'), { cast: false }); });
    const contM = M('#2E62AC', 'ribs', [0.32, 0.32]); B(St, 142.6, 154.8, 89.2, 91.64, GR, GR + 2.6, contM); B(St, 142.6, 154.8, 92.0, 94.44, GR, GR + 2.6, M('#2B5596', 'ribs', [0.32, 0.32]));
    label('ساحة الشلرات', 148.5, 70.7, GR + 6.6, 11); }
  // ---- pipe bridge (blue truss with a walkway rail) from the chiller yard to the factory east wall ----
  { const xa = 112.8, xb = 141.4, y1b = 85.8, y2b = 88.0, hb = GR + 5.6, ht = GR + 6.8, len = xb - xa;
    [y1b, y2b].forEach(y => { const g = new THREE.PlaneGeometry(len, ht - hb), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * 1.2); const m = new THREE.Mesh(g, C.trussB); m.position.set(X((xa + xb) / 2), (hb + ht) / 2, Z(y)); m.castShadow = true; St.add(m); });
    B(St, xa, xb, y1b, y2b, hb - 0.12, hb, C.steelB); [y1b, y2b].forEach(y => { B(St, xa, xb, y - 0.08, y + 0.08, ht - 0.1, ht + 0.04, C.steelB); B(St, xa, xb, y - 0.03, y + 0.03, ht + 1.0, ht + 1.06, C.steelB); });
    const rp = []; for (let x = xa; x <= xb; x += 2.0) [y1b, y2b].forEach(y => rp.push([x, y, 0.05, 0.05, ht, ht + 1.04])); IB(St, C.steelB, rp, false);
    [[86.2, 0.22], [86.9, 0.25], [87.6, 0.2]].forEach(p => pipeX(St, xa, xb, p[0], hb + 0.4, p[1], C.pipe));
    IB(St, C.steelB, [[113.1, y1b - 0.15, 0.6, 0.12, hb - 0.9, hb - 0.12], [113.1, y2b + 0.15, 0.6, 0.12, hb - 0.9, hb - 0.12]]); beam(St, [112.8, y1b - 0.15, hb - 1.6], [113.4, y1b - 0.15, hb - 0.12], 0.1, 0.1, C.steelB); beam(St, [112.8, y2b + 0.15, hb - 1.6], [113.4, y2b + 0.15, hb - 0.12], 0.1, 0.1, C.steelB);
    const cl = []; [128.15, 140.6].forEach(x => { [y1b - 0.2, y2b + 0.2].forEach(y => cl.push([x, y, 0.34, 0.34, GR, hb - 0.12])); cl.push([x, (y1b + y2b) / 2, 0.3, y2b - y1b + 0.6, hb - 0.45, hb - 0.12]); }); IB(St, C.steelB, cl);
    }

  // ---- LPG tanks, AS BUILT: two white horizontal tanks lying north–south side by side in the south-east yard, valves and control cabinets at the north end ----
  { const yP = M('#D9A21B', null, 0, { rough: 0.45 }), wt = M('#EEEFED', null, 0, { rough: 0.34, metal: 0.05 }), bg2 = bg; bg.box(145.4, 151.1, 192.4, 202.0, GR, GR + 0.14, UC.grey);
    [146.95, 149.4].forEach((cx, k) => { const r = 0.675, y0 = 194.9, y1 = 201.3, hd = 0.34, hc = GR + 0.14 + 0.38 + r;
      bg.cyl([cx, y0 + hd, hc], [cx, y1 - hd, hc], r, wt, 36); [y0 + hd, y1 - hd].forEach(y => { const g = new THREE.SphereGeometry(r, 36, 18); g.scale(1, 1, hd / r); g.translate(X(cx), hc, Z(y)); bg.add(g, wt); });
      [y0 + hd, (y0 + y1) / 2, y1 - hd].forEach(y => bg.cyl([cx, y - 0.012, hc], [cx, y + 0.012, hc], r + 0.006, UC.ledge, 36));   // weld seams
      [196.3, 199.9].forEach(y => { [-0.42, 0.42].forEach(s => bg.box(cx + s - 0.05, cx + s + 0.05, y - 0.06, y + 0.06, GR + 0.14, hc - 0.5, UC.galv)); bg.box(cx - 0.56, cx + 0.56, y - 0.09, y + 0.09, hc - 0.6, hc - 0.5, UC.galv); });
      // dome cover, relief valves and lifting lugs on top
      bg.cyl([cx, y0 + 0.95, hc + r - 0.05], [cx, y0 + 0.95, hc + r + 0.17], 0.27, wt, 24); bg.cyl([cx, y0 + 0.95, hc + r + 0.17], [cx, y0 + 0.95, hc + r + 0.2], 0.3, wt, 24); bg.cyl([cx, y0 + 1.7, hc + r - 0.03], [cx, y0 + 1.7, hc + r + 0.24], 0.035, UC.brown, 10); [y0 + 2.6, y1 - 0.75].forEach(y => bg.box(cx - 0.05, cx + 0.05, y - 0.012, y + 0.012, hc + r - 0.04, hc + r + 0.1, UC.brown));
      bg.box(cx - r - 0.012, cx - r + 0.02, 197.6, 197.95, hc + 0.12, hc + 0.3, UC.ledge); bg.box(cx - r - 0.012, cx - r + 0.02, 199.65, 199.8, hc + 0.1, hc + 0.2, C.red);
      // yellow gas pipes at the north end: down from the dome, along to the cabinets
      [-0.16, 0.16].forEach(s => { bg.cyl([cx + s, y0 + 0.82, hc + r + 0.02], [cx + s, y0 - 0.12, hc + r + 0.02], 0.028, yP, 8); bg.cyl([cx + s, y0 - 0.12, hc + r + 0.02], [cx + s, y0 - 0.12, GR + 0.3], 0.028, yP, 8); bg.box(cx + s - 0.05, cx + s + 0.05, y0 - 0.17, y0 - 0.07, GR + 1.0, GR + 1.12, UC.dk); }); });
    [0.3, 0.72].forEach(h => bg.cyl([146.6, 194.78, GR + h], [149.75, 194.78, GR + h], 0.032, yP, 8)); bg.cyl([147.9, 194.78, GR + 0.72], [147.9, 193.7, GR + 0.72], 0.032, yP, 8); [146.6, 149.75].forEach(x => bg.cyl([x, 194.78, GR + 0.14], [x, 194.78, GR + 0.72], 0.032, yP, 8));
    // galvanised control cabinets on posts and the warning board
    [[146.3, 0.62, 0.9, 1.75], [147.15, 0.72, 1.0, 2.1], [148.2, 0.55, 0.85, 1.6]].forEach(c => { bg.box(c[0] - c[1] / 2, c[0] + c[1] / 2, 193.5, 193.78, GR + c[2], GR + c[3], UC.galv); bg.box(c[0] - c[1] / 2 + 0.03, c[0] + c[1] / 2 - 0.03, 193.485, 193.5, GR + c[2] + 0.03, GR + c[3] - 0.03, M('#B4B9BC', null, 0, { metal: 0.4, rough: 0.5 })); [-1, 1].forEach(s => bg.box(c[0] + s * c[1] / 2 - 0.03, c[0] + s * c[1] / 2 + 0.03, 193.6, 193.68, GR, GR + c[3] + 0.1, UC.galv)); });
    bg.cyl([144.9, 193.9, GR], [144.9, 193.9, GR + 1.5], 0.03, UC.galv, 8); bg.box(144.88, 144.94, 193.6, 194.2, GR + 1.3, GR + 2.1, UC.white);
    label('خزانات الغاز', 148.2, 198.0, GR + 4.4, 10); }

  // ---- west side of the factory, AS BUILT (site photos IMG_2786-2794 + drive-by video), south → north:
  //      AHU set with one riser | AHU-1 (two risers) | black condensing unit | SKM unit with arched twin duct | copper risers + vent goosenecks |
  //      AHU-2 (two risers) | refrigeration platform with evaporative condenser | canopy on red columns over the chillers, cooling tower, pink door |
  //      blue switchback stair at the NW corner. Square silver risers rise close to the wall, round elbow at the top, short run south into the wall.
  { const ahuG = M('#D3D7DB', 'panel', [1.1, 0.9]), ahuE = M('#ECEEEF', 'louvre', [1, 0.1]), skm = M('#D2C8AE', 'panel', [1.2, 1.0]), frm = M('#EEF0F1', null, 0, { shininess: 40 }, true),
      duct = M('#CDD1D5', 'seam', [0.6, 1.1], { shininess: 70, metal: 0.55, rough: 0.36 }, true), blk2 = M('#25292E'), blueR = M('#2F5FA8'), redC = M('#8F3B32'), yel = M('#E3B21F'),
      cop = M('#9A4A2E', null, 0, { shininess: 50 }, true), plin = M('#B9B4AA', 'plaster', 2);
    [GR + 0.75, GR + 1.05].forEach(h => pipeY(S, x0 - 0.22, 57.6, 120.5, h, 0.085, C.pipe));      // two insulated pipes on brackets along the base
    { const br = []; for (let y = 58; y < 120.5; y += 2.5) br.push([x0 - 0.15, y, 0.3, 0.05, GR + 0.6, GR + 1.15]); IB(S, C.steel, br, false); }
    const cage = (ya, yb, h) => { const xa = 23.35, xb = x0 - 0.08, P = []; [[xa, ya], [xa, yb], [xb, ya], [xb, yb], [xa, (ya + yb) / 2]].forEach(c => P.push([c[0], c[1], 0.07, 0.07, GR + 0.15, h]));
      [GR + 1.05, h].forEach(z => P.push([xa, (ya + yb) / 2, 0.06, yb - ya, z - 0.03, z + 0.03], [(xa + xb) / 2, ya, xb - xa, 0.06, z - 0.03, z + 0.03], [(xa + xb) / 2, yb, xb - xa, 0.06, z - 0.03, z + 0.03]));
      P.push([(xa + xb) / 2, (ya + yb) / 2, 0.05, 0.05, h - 0.03, h + 0.03]); IB(S, frm, P); };
    // square riser hugging the wall + flanged joints + rounded elbow + short horizontal run (dir +1 = run southwards)
    const riserE = (y, h0, top, w, dir, run) => { const xc = x0 - 0.12 - w / 2; B(S, xc - w / 2, xc + w / 2, y - w / 2, y + w / 2, h0, top, duct, { occ: 1 });
      const fl = []; for (let z = h0 + 0.5; z < top - 0.1; z += 1.1) fl.push([xc, y, w + 0.07, w + 0.07, z, z + 0.05]); IB(S, duct, fl, false);
      const R = w * 0.75, k = 0.5523, sh = new THREE.Shape([new THREE.Vector2(-w / 2, -w / 2), new THREE.Vector2(w / 2, -w / 2), new THREE.Vector2(w / 2, w / 2), new THREE.Vector2(-w / 2, w / 2)]);
      const p0 = new THREE.Vector3(X(xc), top, Z(y)), cv = new THREE.CubicBezierCurve3(p0, new THREE.Vector3(X(xc), top + k * R, Z(y)), new THREE.Vector3(X(xc), top + R, Z(y + dir * (R - k * R))), new THREE.Vector3(X(xc), top + R, Z(y + dir * R)));
      const el = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { steps: 10, extrudePath: cv, bevelEnabled: false }), duct); put(S, el);
      const y1 = y + dir * R, y2 = y1 + dir * run; B(S, xc - w / 2, x0, Math.min(y1, y2), Math.max(y1, y2), top + R - w / 2, top + R + w / 2, duct);
      B(S, xc - w / 2 - 0.04, x0, Math.min(y1, y1 + dir * 0.05), Math.max(y1, y1 + dir * 0.05), top + R - w / 2 - 0.04, top + R + w / 2 + 0.04, duct, { cast: false }); return xc - w / 2; };
    const box = (ya, yb, d, h, mat, end) => { B(S, x0 - 0.35 - d - 0.2, x0 - 0.15, ya - 0.2, yb + 0.2, GR + 0.15, GR + 0.45, plin); B(S, x0 - 0.35 - d, x0 - 0.35, ya, yb, GR + 0.45, GR + 0.45 + h, mat || ahuG, { occ: 1 });
      if (end) B(S, x0 - 0.35 - d - 0.02, x0 - 0.35, end > 0 ? yb - 0.9 : ya, end > 0 ? yb : ya + 0.9, GR + 0.55, GR + 0.35 + h, ahuE);
      out.equip.push({ x0: x0 - 0.35 - d, x1: x0 - 0.35, y0: ya, y1: yb, h: GR + 0.45 + h }); rectXW(x0 - 0.35 - d, x0 - 0.35, ya, yb); };
    const fan = (y, z, r, x) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 18), M('#3A3F45')); d.rotation.z = Math.PI / 2; d.position.set(X(x), z, Z(y)); S.add(d); };
    // (1) AHU set nearest the SW corner: long grey unit with a white grille end, one riser at its north end, white cage, flood light, high wall louvre
    box(112.8, 117.2, 1.35, 1.45, ahuG, 1); riserE(113.3, GR + 1.9, 7.02, 0.85, 1, 1.4); cage(112.2, 117.8, GR + 2.75);
    B(S, 23.3, 23.55, 112.15, 112.3, GR + 2.55, GR + 2.75, M('#3A3F45')); B(S, x0 - 0.05, x0, 118.9, 120.0, 6.75, 7.2, M('#ECEEF0', 'louvre', [1, 0.1]), { cast: false });
    // (2) AHU-1: two grey units, two risers (fire-alarm duct detector on the north riser)
    { const c = 102.25; box(99.95, 102.15, 1.3, 1.55); box(102.35, 104.55, 1.3, 1.55); riserE(c - 1.1, GR + 2.0, 6.98, 0.95, 1, 0.3); riserE(c + 1.1, GR + 2.0, 6.98, 0.95, 1, 1.2); cage(99.4, 105.1, GR + 2.8);
      const yc = c - 1.1, xf = x0 - 0.12 - 0.95; ductDet(S, 'W', xf, yc, 3.41); cond(S, [[xf - 0.03, yc - 0.19, 3.41], [xf - 0.03, yc - 0.53, 3.41], [x0 - 0.03, yc - 0.53, 3.41]]);
      out.mounts.push({ re: /^AHU-0?1$/i, cx: 25.0, cy: c, det: { x: xf - 0.02, y: yc - 0.04, z: 3.4, s: 0.3 } }); label('AHU-1', 24.4, c, GR + 5.2, 6); }
    // (3) black condensing unit on concrete blocks with its control box, small black unit beside it
    B(S, 25.0, 26.3, 88.1, 89.5, GR + 0.15, GR + 0.6, plin); B(S, 25.1, 26.2, 88.2, 89.4, GR + 0.6, GR + 1.6, blk2, { occ: 1 }); fan(88.5, GR + 1.1, 0.26, 25.08); fan(89.1, GR + 1.1, 0.26, 25.08);
    B(S, x0 - 0.18, x0, 87.6, 88.0, GR + 1.9, GR + 2.4, C.white); pipeV(S, x0 - 0.1, 87.8, GR + 1.0, GR + 1.9, 0.02, C.steel); B(S, 25.6, 26.3, 86.6, 87.3, GR + 0.15, GR + 0.75, blk2);
    // (4) SKM air handler (beige, round ports) with the big arched twin duct over the eave, braced by a light steel frame
    { const ya = 78.6, yb = 82.6; box(ya, yb, 1.6, 1.85, skm); [79.4, 80.6].forEach(y => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 22), M('#7E8288')); d.rotation.z = Math.PI / 2; d.position.set(X(x0 - 1.97), GR + 1.35, Z(y)); S.add(d); });
      const w = 1.15, xc = x0 - 0.12 - w / 2, t = 7.35; [ya + 0.7, yb - 0.7].forEach(y => { B(S, xc - w / 2, xc + w / 2, y - w / 2, y + w / 2, GR + 2.3, t, duct, { occ: 1 }); const fl = []; for (let z = GR + 2.8; z < t - 0.1; z += 1.1) fl.push([xc, y, w + 0.07, w + 0.07, z, z + 0.05]); IB(S, duct, fl, false); });
      B(S, xc - w / 2, xc + w / 2, ya + 0.7 - w / 2, yb - 0.7 + w / 2, t, t + w, duct, { occ: 1 }); B(S, xc - w / 2 + 0.05, x0 + 0.6, (ya + yb) / 2 - w / 2, (ya + yb) / 2 + w / 2, t + 0.1, t + w - 0.05, duct);
      const sc = M('#9EA3A8', null, 0, { shininess: 50 }, true), P = []; [[x0 - 2.15, ya - 0.2], [x0 - 2.15, yb + 0.2]].forEach(c => P.push([c[0], c[1], 0.06, 0.06, GR + 0.15, t - 0.4]));
      [GR + 2.7, GR + 4.3, t - 0.4].forEach(z => P.push([x0 - 2.15, (ya + yb) / 2, 0.05, yb - ya + 0.4, z - 0.025, z + 0.025], [x0 - 1.15, ya - 0.2, 2.0, 0.05, z - 0.025, z + 0.025], [x0 - 1.15, yb + 0.2, 2.0, 0.05, z - 0.025, z + 0.025])); IB(S, sc, P, false);
      beam(S, [x0 - 2.15, ya - 0.2, GR + 2.7], [x0 - 2.15, yb + 0.2, GR + 4.3], 0.05, 0.05, sc); pipeX(S, x0 - 2.2, x0 - 0.35, ya + 0.3, GR + 0.9, 0.05, C.pipe); }
    // (5) copper refrigerant risers + an insulated line up the wall, then a row of vent goosenecks off the base pipes
    [76.2, 76.45].forEach(y => pipeV(S, x0 - 0.12, y, GR + 0.6, He - 0.15, 0.045, cop)); pipeV(S, x0 - 0.16, 76.85, GR + 0.6, He - 0.15, 0.085, C.pipe);
    { const gs = M('#A9AEB3', null, 0, { shininess: 50 }, true); [72.3, 73.05, 73.8, 74.55, 75.3].forEach(y => { pipeV(S, x0 - 0.35, y, GR + 0.75, GR + 1.75, 0.04, gs); pipeX(S, x0 - 0.62, x0 - 0.35, y, GR + 1.75, 0.04, gs); }); pipeY(S, x0 - 0.35, 72.0, 75.6, GR + 0.75, 0.06, gs); }
    B(S, x0 - 0.16, x0, 71.3, 71.7, GR + 1.3, GR + 1.75, M('#C9CDD1'));
    // (6) AHU-2: two big grey units, two risers (fire-alarm duct detector on the north riser)
    { const c = 60.72; box(58.9, 61.05, 1.45, 1.8); box(61.6, 64.4, 1.45, 1.8, ahuG, -1); { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 22), M('#7E8288')); d.rotation.z = Math.PI / 2; d.position.set(X(x0 - 1.82), GR + 1.4, Z(63.6)); S.add(d); }
      riserE(c - 1.12, GR + 2.25, 6.75, 1.1, 1, 1.0); riserE(63.4, GR + 2.25, 6.9, 0.95, 1, 1.2); cage(58.3, 65.0, GR + 2.85);
      const yc = c - 1.12, xf = x0 - 0.12 - 1.1; ductDet(S, 'W', xf, yc, 3.41); cond(S, [[xf - 0.03, yc - 0.19, 3.41], [xf - 0.03, yc - 0.6, 3.41], [x0 - 0.03, yc - 0.6, 3.41]]);
      out.mounts.push({ re: /^AHU-0?2$/i, cx: 25.0, cy: c, det: { x: xf - 0.02, y: yc - 0.04, z: 3.4, s: 0.3 } }); label('AHU-2', 24.4, c, GR + 5.2, 6); }
    // (7) refrigeration platform, rebuilt from the close-up photos (IMG_2791/2792): grey slab, four white columns with knee braces, plank deck on joists, two-rail guard, evaporative condenser
    //     (dirty air-inlet louvres, galvanised casing), purple-brown and yellow header pipes with their drops, white control cabinet, blue screw compressors and receiver; the south bay is empty
    { const bw = bagger(), xa = 21.9, xb = x0 - 0.1, ya = 49.5, yb = 57.8, sl0 = GR + 0.48, hd = GR + 4.45, wst = M('#D9DBD6', null, 0, { rough: 0.5, metal: 0.15 }), slb = M('#8F9496', 'plaster', 2), und = M('#4A3A2E', 'panel', [1.2, 0.6], { rough: 0.9 }), jst = M('#B7AE99', null, 0, { rough: 0.7 }),
        lvD = M('#A79C8E', 'lvr', [1, 0.2], { rough: 0.8 }), cas = M('#CDD3D5', 'panel', [1.25, 0.82], { metal: 0.35, rough: 0.4 }), prp = M('#7A5350', null, 0, { rough: 0.5 }), yl = M('#C99626', null, 0, { rough: 0.45 }), ins = M('#DDD6C4', null, 0, { rough: 0.6 }), blu = M('#2F5C96', null, 0, { rough: 0.45, metal: 0.15 }), cab = M('#D8D6CE', null, 0, { rough: 0.5 }), dk = M('#23262A');
      bw.box(xa - 0.25, xb + 0.1, ya - 0.25, yb + 0.25, GR, sl0, slb); const cy4 = [ya, 52.3, 55.05, yb];
      cy4.forEach(y => { [xa, xb - 0.15].forEach(x => { bw.box(x - 0.09, x + 0.09, y - 0.09, y + 0.09, sl0, hd - 0.28, wst); bw.box(x - 0.16, x + 0.16, y - 0.16, y + 0.16, sl0, sl0 + 0.03, C.alum); }); [[-1, 0.7], [1, 0.7]].forEach(s => { if ((y === ya && s[0] < 0) || (y === yb && s[0] > 0)) return; bw.cyl([xa, y, hd - 1.0], [xa, y + s[0] * s[1], hd - 0.3], 0.045, jst, 4); }); bw.box(xa, xb, y - 0.07, y + 0.07, hd - 0.3, hd - 0.08, jst); });
      [xa, xb - 0.15].forEach(x => bw.box(x - 0.08, x + 0.08, ya - 0.1, yb + 0.1, hd - 0.28, hd, wst)); for (let y = ya + 0.7; y < yb - 0.2; y += 0.69) bw.box(xa + 0.08, xb - 0.1, y - 0.045, y + 0.045, hd - 0.2, hd - 0.05, jst); bw.box(xa - 0.05, xb, ya - 0.1, yb + 0.1, hd - 0.05, hd, und); for (let y = ya + 0.3; y < yb; y += 0.55) bw.box(xa - 0.095, xa - 0.08, y - 0.03, y + 0.03, hd - 0.17, hd - 0.11, C.alum);
      [[ya, 52.3, 2.0], [52.3, 55.05, 2.0], [55.05, yb, 2.0]].forEach(r => bw.box(xa - 0.13, xa - 0.09, r[0], r[1], sl0 + r[2] - 0.05, sl0 + r[2] + 0.05, wst)); bw.box(xb - 0.3, xb - 0.26, 55.05, yb, sl0 + 1.9, sl0 + 1.97, wst);
      // guard rails: front, both ends
      const rail = (p, q) => { [0.55, 1.08].forEach(h => bw.cyl([p[0], p[1], hd + h], [q[0], q[1], hd + h], 0.024, wst, 8)); const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.15)); for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, y = p[1] + (q[1] - p[1]) * i / n; bw.cyl([x, y, hd], [x, y, hd + 1.08], 0.024, wst, 8); } }; rail([xa - 0.02, ya], [xa - 0.02, yb]); rail([xa - 0.02, yb], [xb - 0.6, yb]); rail([xa + 1.2, ya], [xb, ya]);
      // evaporative condenser
      { const c0 = 52.0, c1 = 57.0, cx0 = xa + 0.85, cx1 = xb - 0.55, h1 = hd + 0.12, h2 = hd + 1.42, h3 = hd + 3.1; B(S, cx0 + 0.12, cx1, c0 + 0.12, c1 - 0.12, h1, h2, lvD, { occ: 1 }); bw.box(cx0 + 0.05, cx1 + 0.05, c0 + 0.05, c1 - 0.05, h2 - 0.1, h2, dk); B(S, cx0, cx1 + 0.05, c0, c1, h2, h3, cas, { occ: 1 }); bw.box(cx0 - 0.02, cx1 + 0.07, c0 - 0.02, c1 + 0.02, h3, h3 + 0.05, wst);
        for (let k = 0; k <= 5; k++) { const y = c0 + 0.06 + (c1 - c0 - 0.12) * k / 5; bw.box(cx0, cx0 + 0.07, y - 0.035, y + 0.035, h1 - 0.1, h3, wst); if (k < 5) { const y2 = c0 + 0.06 + (c1 - c0 - 0.12) * (k + 1) / 5; bw.cyl([cx0 + 0.04, y, h1], [cx0 + 0.04, y2, h2 - 0.1], 0.012, C.alum, 4); bw.cyl([cx0 + 0.04, y2, h1], [cx0 + 0.04, y, h2 - 0.1], 0.012, C.alum, 4); } }
        // header pipes with return bends at the ends, the big suction riser with its gooseneck, the yellow drop
        const pth = (pts, r, m) => { for (let i = 0; i < pts.length - 1; i++) bw.cyl(pts[i], pts[i + 1], r, m, 12); pts.slice(1, -1).forEach(p => { const g = new THREE.SphereGeometry(r, 12, 8); g.translate(X(p[0]), p[2], Z(p[1])); bw.add(g, m); }); }; const px = cx0 - 0.16;
        pth([[cx0, c0 + 0.1, h3 - 0.45], [px, c0 - 0.15, h3 - 0.45], [px, c0 - 0.2, h3 - 0.3], [px, c0 - 0.12, h3 + 0.1], [px, c1 + 0.12, h3 + 0.1], [px, c1 + 0.2, h3 - 0.05], [px, c1 + 0.2, h3 - 0.5], [cx0 + 0.1, c1 + 0.02, h3 - 0.55]], 0.06, prp);
        pth([[cx0, c0 + 0.05, h2 + 0.04], [px - 0.06, c0 - 0.12, h2 + 0.05], [px - 0.06, c0 - 0.18, h2 + 0.14], [px - 0.06, c0 - 0.1, h2 + 0.24], [px - 0.06, c1 + 0.12, h2 + 0.24], [px - 0.06, c1 + 0.2, h2 + 0.14], [px - 0.06, c1 + 0.2, h2 - 0.18], [cx0 + 0.1, c1 + 0.05, h2 - 0.22]], 0.055, yl);
        pth([[px, 53.95, h3 + 0.1], [px - 0.1, 53.8, h3 + 0.42], [px - 0.1, 53.62, h3 + 0.42], [px - 0.18, 53.55, h3 + 0.2], [px - 0.3, 53.55, hd - 0.4], [px - 0.22, 53.75, hd - 0.62], [px + 0.4, 54.1, hd - 0.62]], 0.09, prp); pth([[px - 0.1, 53.6, h3 + 0.4], [px - 0.2, 53.2, h3 + 0.38], [px - 0.26, 53.2, hd - 0.6]], 0.03, prp); pth([[px - 0.06, 53.95, h2 + 0.24], [px - 0.1, 53.95, hd - 0.9], [px + 0.3, 54.0, sl0 + 1.7], [px + 0.5, 54.05, sl0 + 1.5]], 0.055, yl); }
      // two cream vessels and a dark insulated bend on the north part of the deck
      [[25.7, 51.0], [25.75, 50.55]].forEach(v => { bw.cyl([v[0], v[1], hd], [v[0], v[1], hd + 2.1], 0.14, ins, 16); }); bw.cyl([25.7, 50.55, hd + 2.1], [25.3, 50.1, hd + 1.4], 0.07, ins, 12); bw.cyl([24.7, 51.75, hd + 0.2], [24.7, 51.75, hd + 2.7], 0.13, M('#4C5054', null, 0, { rough: 0.5 }), 14);
      // machinery below the deck
      bw.cyl([xa + 1.2, 50.3, hd - 0.75], [xa + 1.2, 54.0, hd - 0.62], 0.12, ins, 14); bw.cyl([xa + 1.2, 50.3, hd - 0.75], [xa + 1.2, 50.1, hd - 0.4], 0.12, ins, 14); [51.0, 52.8].forEach(y => bw.box(xa + 0.95, xa + 1.45, y - 0.03, y + 0.03, hd - 0.92, hd - 0.86, C.alum));
      B(S, xa + 0.45, xa + 1.0, 52.05, 54.0, sl0 + 0.08, sl0 + 1.22, cab, { occ: 1 }); [52.55, 53.05, 53.5].forEach(y => bw.box(xa + 0.44, xa + 0.45, y - 0.006, y + 0.006, sl0 + 0.12, sl0 + 1.18, C.alum)); bw.box(xa + 0.43, xa + 0.45, 53.55, 53.82, sl0 + 0.88, sl0 + 1.1, M('#2D6FB8', null, 0, { rough: 0.2, emissive: new THREE.Color('#123A66') })); [52.3, 52.8, 53.3, 53.75].forEach(y => bw.box(xa + 0.435, xa + 0.45, y - 0.07, y + 0.07, sl0 + 0.2, sl0 + 0.3, M('#8D8558')));
      bw.box(xa + 1.15, xa + 2.5, 52.0, 54.9, sl0, sl0 + 0.14, blu); [52.45, 53.15, 53.85].forEach(y => { bw.cyl([xa + 1.35, y, sl0 + 1.45], [xa + 2.35, y, sl0 + 1.45], 0.24, blu, 18); bw.cyl([xa + 1.28, y, sl0 + 1.45], [xa + 1.35, y, sl0 + 1.45], 0.27, blu, 18); bw.cyl([xa + 1.26, y, sl0 + 1.45], [xa + 1.28, y, sl0 + 1.45], 0.13, C.alum, 14); bw.box(xa + 1.6, xa + 1.9, y - 0.16, y + 0.16, sl0 + 1.65, sl0 + 1.85, blu); bw.cyl([xa + 1.75, y, sl0 + 1.85], [xa + 1.75, y, sl0 + 2.2], 0.05, C.alum, 10); }); [52.2, 54.2].forEach(y => bw.box(xa + 1.2, xa + 1.32, y - 0.06, y + 0.06, sl0, sl0 + 1.75, blu)); bw.box(xa + 1.2, xa + 1.32, 52.2, 54.2, sl0 + 1.18, sl0 + 1.28, blu);
      bw.cyl([xa + 1.8, 52.3, sl0 + 0.65], [xa + 1.8, 54.4, sl0 + 0.65], 0.33, blu, 22); bw.cyl([xa + 1.1, 53.9, sl0 + 1.05], [xa + 1.1, 55.1, sl0 + 1.1], 0.07, C.alum, 12); bw.cyl([xa + 1.1, 55.1, sl0 + 1.1], [xa + 1.15, 55.35, sl0 + 1.65], 0.07, C.alum, 12);
      { const v = [xa + 1.35, 55.5], pf = [[0.01, 0.12], [0.36, 0.2], [0.42, 0.34], [0.42, 1.72], [0.36, 1.88], [0.12, 1.96], [0.12, 2.1], [0.01, 2.1]].map(p => new THREE.Vector2(p[0], p[1])), g = new THREE.LatheGeometry(pf, 26); g.translate(X(v[0]), sl0, Z(v[1])); bw.add(g, blu); bw.cyl([v[0], v[1], sl0 + 2.1], [v[0], v[1], sl0 + 2.75], 0.06, C.alum, 12); bw.cyl([v[0], v[1], sl0 + 2.45], [v[0], v[1] + 0.22, sl0 + 2.45], 0.05, C.alum, 10); bw.cyl([v[0] - 0.03, v[1] - 0.25, sl0 + 2.72], [v[0] + 0.03, v[1] - 0.25, sl0 + 2.72], 0.16, blu, 18); }
      // rain pipe and caged ladder at the south end, stained wall foot behind the empty bay
      bw.cyl([xa + 0.12, yb + 0.12, hd + 0.12], [xa - 0.12, yb + 0.35, GR + 0.35], 0.075, ins, 14); bw.cyl([xa - 0.12, yb + 0.35, GR + 0.35], [xa - 0.3, yb + 0.38, GR + 0.2], 0.075, ins, 14);
      { const lx = xa + 1.6, ly = yb + 0.22; [-0.22, 0.22].forEach(s => bw.cyl([lx + s, ly, sl0], [lx + s, ly, hd + 1.1], 0.022, wst, 6)); for (let h = sl0 + 0.3; h < hd; h += 0.3) bw.cyl([lx - 0.22, ly, h], [lx + 0.22, ly, h], 0.013, wst, 5); for (let h = sl0 + 2.2; h < hd + 1.1; h += 0.7) for (let i = 0; i < 8; i++) { const a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8; bw.cyl([lx + Math.cos(a) * 0.35, ly + Math.sin(a) * 0.55, h], [lx + Math.cos(b) * 0.35, ly + Math.sin(b) * 0.55, h], 0.014, wst, 4); } }
      bw.flush(S); }
    // (8) canopy on red columns over the chiller yard: dark corrugated roof sloping to the road, grey beams, raised slab with steps at its north end
    { const xa = 21.9, ya = 22.5, yb = 49.3, hf = GR + 3.95, hb = GR + 4.9, P = [];
      B(S, xa, x0, ya, yb, GR, GR + 0.4, C.concrete); const sr = M('#8E3B2E', 'plaster', 2); [[0.0, 0.13], [0.3, 0.27], [0.6, 0.4]].forEach((q, i) => B(S, 23.4, 25.0, ya - 0.9 + q[0], ya - 0.6 + q[0], GR, GR + q[1], sr));
      for (let k = 0; k <= 6; k++) { const y = ya + 0.25 + (yb - ya - 0.5) * k / 6; P.push([xa + 0.2, y, 0.17, 0.17, GR + 0.4, hf - 0.25]); } IB(S, redC, P);
      IB(S, M('#6D7276'), [[xa + 0.2, (ya + yb) / 2, 0.18, yb - ya, hf - 0.35, hf - 0.15]]); for (let k = 0; k <= 6; k++) { const y = ya + 0.25 + (yb - ya - 0.5) * k / 6; beam(S, [xa + 0.2, y, hf - 0.2], [x0, y, hb - 0.2], 0.12, 0.18, M('#6D7276')); }
      const rf = new THREE.Mesh(boxG(Math.hypot(x0 - xa + 0.6, hb - hf), 0.06, yb - ya + 0.5), M('#5E6266', 'seam', [0.6, 0.6])); rf.position.set(X((xa - 0.6 + x0) / 2), (hf + hb) / 2, Z((ya + yb) / 2)); rf.rotation.z = -Math.atan((hb - hf) / (x0 - xa + 0.6)); put(S, rf);
      // big air-cooled chiller (white, V-coil louvres, fans on top) at the north end
      B(S, 22.9, 25.5, 24.0, 28.8, GR + 0.4, GR + 2.6, M('#F1F3F5', 'vcoil', [1.1, 2.2]), { occ: 1 }); IB(S, blk2, [[24.2, 24.8, 0.95, 0.95, GR + 2.6, GR + 2.7], [24.2, 26.0, 0.95, 0.95, GR + 2.6, GR + 2.7], [24.2, 27.2, 0.95, 0.95, GR + 2.6, GR + 2.7], [24.2, 28.2, 0.8, 0.8, GR + 2.6, GR + 2.7]], false);
      // process chillers with blue control panels, stainless tank, pumps + pipework
      [[30.4, 32.6], [33.6, 35.8]].forEach(q => { B(S, 23.3, 25.1, q[0], q[1], GR + 0.4, GR + 2.1, M('#E6E8EA', 'panel', [1.0, 1.0]), { occ: 1 }); B(S, 23.25, 23.3, q[0] + 0.3, q[0] + 1.0, GR + 1.2, GR + 1.8, M('#3F6FB5'), { cast: false }); });
      { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 20), C.alum); tk.position.set(X(25.2), GR + 1.5, Z(37.4)); put(S, tk); }
      [[38.6, 0], [39.6, 0]].forEach(q => { B(S, 24.2, 25.0, q[0] - 0.35, q[0] + 0.35, GR + 0.4, GR + 1.1, M('#2E5A9A')); }); pipeY(S, 25.9, 30.0, 47.0, GR + 1.6, 0.09, C.pipe); pipeY(S, 26.1, 30.0, 47.0, GR + 2.0, 0.07, C.steel);
      B(S, 23.6, 25.4, 40.3, 41.9, GR + 0.4, GR + 1.8, M('#E9EBEC', 'panel', [1.0, 1.0]));
      // big round FRP cooling tower
      { const bw = bagger(), frp = M('#D9CFAE', null, 0, { rough: 0.45 }), c = [24.0, 43.9], z0 = GR + 0.4, lat = (pf, m, sg) => { const g = new THREE.LatheGeometry(pf.map(p => new THREE.Vector2(p[0], p[1])), sg || 36); g.translate(X(c[0]), z0, Z(c[1])); bw.add(g, m); };
        lat([[0.01, 0.2], [1.28, 0.2], [1.42, 0.34], [1.44, 0.55], [1.38, 0.56]], frp); lat([[1.33, 0.5], [1.33, 0.95]], M('#4E514F', 'mesh', [0.05, 0.05], { transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })); lat([[1.38, 0.92], [1.44, 0.93], [1.44, 1.62], [1.32, 1.92], [1.05, 2.2], [0.72, 2.36], [0.66, 2.62], [0.74, 2.63], [0.74, 2.7], [0.62, 2.7], [0.62, 2.5]], frp); lat([[0.01, 0.6], [1.25, 0.6], [1.25, 0.62]], M('#2E3130'));
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = q => [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q]; let p = null; [[1.445, 0.93], [1.445, 1.62], [1.325, 1.92], [1.055, 2.2], [0.725, 2.36]].forEach(v => { const q = r(v[0]), w = [q[0], q[1], z0 + v[1]]; if (p) bw.cyl(p, w, 0.022, frp, 5); p = w; }); const q1 = r(1.38); bw.box(q1[0] - 0.035, q1[0] + 0.035, q1[1] - 0.035, q1[1] + 0.035, z0 + 0.5, z0 + 0.95, frp); if (i % 2 === 0) { const f = r(1.2); bw.box(f[0] - 0.1, f[0] + 0.1, f[1] - 0.1, f[1] + 0.1, z0, z0 + 0.24, frp); } }
        bw.cyl([c[0], c[1], z0 + 2.5], [c[0], c[1], z0 + 2.75], 0.1, M('#5B6063'), 10); bw.box(c[0] - 1.46, c[0] - 1.44, c[1] - 0.35, c[1] - 0.02, z0 + 1.28, z0 + 1.42, M('#C8A94A')); bw.cyl([25.6, 43.9, z0 + 0.35], [26.4, 43.9, z0 + 0.35], 0.09, C.alum, 12); bw.cyl([24.6, 45.2, z0 + 0.3], [24.6, 47.0, z0 + 0.3], 0.09, C.alum, 12);
        // fire extinguisher by the column, pipe penetrations through the wall above the canopy roof
        bw.cyl([22.3, 41.9, z0], [22.3, 41.9, z0 + 0.5], 0.08, C.red, 14); [[36.5, 5], [28.2, 4]].forEach(q => { for (let k = 0; k < 3; k++) { const y = q[0] + k * 0.28; bw.cyl([x0 - 0.16, y, 4.0], [x0 - 0.16, y, q[1] + 0.9], 0.05, k === 1 ? C.alum : M('#C9C5B8'), 10); bw.cyl([x0 - 0.16, y, q[1] + 0.9], [x0 + 0.02, y, q[1] + 0.95], 0.06, C.alum, 10); } [q[0] - 0.2, q[0] + 0.76].forEach(y => bw.cyl([x0 - 0.1, y, 4.1], [x0 - 0.1, y, q[1] + 1.3], 0.02, C.steelB, 6)); [4.6, q[1] + 0.6].forEach(h => bw.cyl([x0 - 0.1, q[0] - 0.2, h], [x0 - 0.1, q[0] + 0.76, h], 0.02, C.steelB, 6)); }); bw.flush(S); }
      // pink door with concrete steps + rails beside the platform
      B(S, x0 - 0.06, x0, 47.8, 48.8, 0, 2.2, C.pinkD, { cast: false }); IB(S, C.pinkF, [[x0 - 0.05, 48.3, 0.06, 1.12, 2.2, 2.27], [x0 - 0.05, 47.77, 0.06, 0.06, 0, 2.27], [x0 - 0.05, 48.83, 0.06, 0.06, 0, 2.27]], false);
      { const bw = bagger(), st = M('#6B625A', 'plaster', 1.2), n = 6; bw.box(x0 - 0.55, x0, 47.65, 48.95, GR, -0.02, st); for (let k = 1; k < n; k++) bw.box(x0 - 0.55 - k * 0.29, x0 - 0.55 - (k - 1) * 0.29, 47.65, 48.95, GR, -0.02 - k * 0.15, st);
        [47.62, 48.98].forEach(y => { const a = [x0 - 0.1, y, 0.95], b = [x0 - 0.55, y, 0.95], c = [x0 - 2.1, y, 0.15]; [[a, b], [b, c]].forEach(q => { bw.cyl(q[0], q[1], 0.024, C.alum, 8); bw.cyl([q[0][0], y, q[0][2] - 0.45], [q[1][0], y, q[1][2] - 0.45], 0.018, C.alum, 8); }); [[a, -0.02], [b, -0.02], [[x0 - 1.3, y, 0.56], -0.5], [c, GR + 0.1]].forEach(q => bw.cyl([q[0][0], y, q[1]], [q[0][0], y, q[0][2]], 0.022, C.alum, 8)); }); bw.flush(S); }
      pipeV(S, 21.95, 46.0, GR + 0.4, GR + 1.0, 0.09, C.red); }
  }

  // ---- external steel stairs (blue) to the red upper-level doors: north wall ×2 and the north-west corner ----
  const extStair = (alongX, w, nrm, b, t, hT) => { const dir = Math.sign(t - b), hb = GR, q0 = w + nrm * 0.1, q1 = w + nrm * 1.3, qm = (q0 + q1) / 2, P = (a, q, h) => alongX ? [a, q, h] : [q, a, h];
    [q0 + nrm * 0.05, q1 - nrm * 0.05].forEach(q => beam(S, P(b, q, hb + 0.1), P(t, q, hT - 0.05), 0.07, 0.24, C.steelB));
    const n = Math.round((hT - hb) / 0.19), tr = []; for (let k = 1; k < n; k++) { const f = k / n, a = b + (t - b) * f; tr.push(alongX ? [a, qm, 0.28, 1.15, hb + (hT - hb) * f - 0.04, hb + (hT - hb) * f] : [qm, a, 1.15, 0.28, hb + (hT - hb) * f - 0.04, hb + (hT - hb) * f]); } IB(S, M('#3C4C6B'), tr);
    const l0 = t, l1 = t + dir * 1.6; if (alongX) B(S, Math.min(l0, l1), Math.max(l0, l1), Math.min(q0, q1), Math.max(q0, q1), hT - 0.1, hT, C.steelB); else B(S, Math.min(q0, q1), Math.max(q0, q1), Math.min(l0, l1), Math.max(l0, l1), hT - 0.1, hT, C.steelB);
    [[l1, q1], [l0, q1], [b, q1]].forEach(p => { const pp = P(p[0], p[1], 0); IB(S, C.steelB, [[pp[0], pp[1], 0.1, 0.1, GR, p[0] === b ? GR + 1.0 : hT]]); });
    beam(S, P(b, q1, hb + 1.0), P(t, q1, hT + 1.0), 0.05, 0.05, C.steelB); beam(S, P(t, q1, hT + 1.0), P(l1, q1, hT + 1.0), 0.05, 0.05, C.steelB); beam(S, P(l1, q1, hT + 1.0), P(l1, q0, hT + 1.0), 0.05, 0.05, C.steelB);
    const dc = t + dir * 0.8; if (alongX) B(S, dc - 0.5, dc + 0.5, Math.min(w, w + nrm * 0.06), Math.max(w, w + nrm * 0.06), hT, hT + 2.2, C.pinkD, { cast: false }); else B(S, Math.min(w, w + nrm * 0.06), Math.max(w, w + nrm * 0.06), dc - 0.5, dc + 0.5, hT, hT + 2.2, C.red, { cast: false }); };
  swStair(true, y0, -1, 64.6, 69.0, 4.2, 1.4); swStair(true, y0, -1, 104.1, 109.5, 4.2, 1.4); swStair(false, x0, -1, 19.85, 17.05, 4.2, 1.3); B(S, x0 - 2.35, x0, 15.3, 21.7, GR, GR + 0.55, C.concrete);

  // ---- roof extras from the site photos: three green centrifugal exhaust fans by the east eave, a solar water heater, two satellite dishes ----
  { const hE = x => He + (x1 - x) * sl, hW = x => He + (x - x0) * sl, gF = M('#5F7F52');
    [52.0, 55.4, 58.8].forEach(y => { const x = 109.4, b = hE(x - 0.9); B(R, x - 1.0, x + 1.0, y - 0.85, y + 0.85, hE(x + 1.0), b + 0.15, C.chillDk); B(R, x - 0.85, x + 0.85, y - 0.7, y + 0.7, b + 0.15, b + 1.45, gF); B(R, x + 0.85, x + 1.4, y - 0.35, y + 0.35, b + 0.8, b + 1.3, gF); B(R, x - 1.6, x - 0.85, y - 0.45, y + 0.45, b + 0.3, b + 0.95, C.alum); });
    { const x = 110.3, y = 70.0, b = hE(x + 1.0); B(R, x - 1.0, x + 1.0, y - 1.1, y + 1.1, b, b + 0.1, C.steel); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.0, 14), C.white); tk.rotation.x = Math.PI / 2; tk.position.set(X(x - 0.55), b + 1.25, Z(y)); put(R, tk);
      const pn = new THREE.Mesh(boxG(1.3, 0.05, 2.0), C.glassDk); pn.position.set(X(x + 0.25), b + 0.75, Z(y)); pn.rotation.z = 0.55; put(R, pn); }
    [[63.6, 17.6], [65.0, 17.7]].forEach(d => { const b = hW(d[0]); pipeV(R, d[0], d[1], b, b + 1.3, 0.03, C.steel); const dish = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, 0, 0.85), C.white); dish.rotation.x = Math.PI / 2 + 0.35; dish.position.set(X(d[0]), b + 1.35, Z(d[1]) - 0.12); R.add(dish); }); }

  // ---- rooftop plant on the east roof slope (seen above the eaves on the CCTV views) ----
  { const hR = x => He + (x1 - x) * sl, ru = [];
    [[98, 40, 2.2, 1.6], [101, 47, 1.6, 1.6], [96, 58, 2.6, 1.8], [103, 66, 1.8, 1.4], [99, 72, 2.2, 1.6], [94, 82, 1.8, 1.8], [104, 86, 1.6, 1.4], [90, 50, 1.6, 1.2]].forEach(u => { const xa = u[0] - u[2] / 2, xb = u[0] + u[2] / 2;
      B(R, xa - 0.1, xb + 0.1, u[1] - u[3] / 2 - 0.1, u[1] + u[3] / 2 + 0.1, hR(xb), hR(xa) + 0.25, C.chillDk); B(R, xa, xb, u[1] - u[3] / 2, u[1] + u[3] / 2, hR(xa) + 0.25, hR(xa) + 1.35, M('#D5D9DE', 'ribs', [0.6, 0.6])); });
    B(R, 99.6, 100.4, 40, 86, hR(100.4), hR(99.6) + 0.7, C.alum); }

  // ---- hills around the site: positions and heights triangulated from the skyline of the calibrated photos (south pair 50 m / 45 m with the valley between them), lower ridges elsewhere ----
  { const HL = [[334, 384, 47, 125, 85, 0.5], [165, 440, 60, 120, 80, 0.1], [20, 455, 62, 140, 85, -0.1], [-140, 385, 52, 130, 90, -0.6], [-290, 230, 22, 120, 120, 0], [-330, 60, 15, 110, 130, 0], [-270, -120, 9, 140, 100, 0.7], [-70, -340, 34, 170, 85, 0], [130, -360, 30, 170, 85, 0.1], [330, -230, 34, 130, 100, 0.8], [405, 0, 40, 100, 140, 0], [390, 190, 42, 95, 120, 0.2]];
    const PT = new Uint8Array(512); for (let i = 0; i < 256; i++) PT[i] = PT[i + 256] = (rnd() * 256) | 0; const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => PT[(PT[a & 255] + b) & 511] / 255; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
    const fb = (x, y, n) => { let a = 0.5, s = 0; for (let k = 0; k < n; k++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s; };
    const hAt = (x, y) => { let h = 0; HL.forEach(q => { const c = Math.cos(q[5]), s = Math.sin(q[5]), dx = x - q[0], dy = y - q[1], u = (dx * c + dy * s) / q[3], v = (-dx * s + dy * c) / q[4], d = u * u + v * v; if (d < 2.6) { const e = Math.exp(-d * 1.55) * q[2]; h = Math.max(h, e) + Math.min(h, e) * 0.22; } });
      const rd = 1 - Math.abs(2 * fb(x * 0.021 + 5, y * 0.021, 5) - 1), rg = 1 - Math.abs(2 * fb(x * 0.055, y * 0.055 + 31, 5) - 1), rf = fb(x * 0.17 + 7, y * 0.17, 3); return h * (0.76 + 0.19 * rd) + (h > 3 ? ((rg - 0.62) * 6.5 + (rf - 0.45) * 7.5) * Math.min(1, h / 18) : 0) - 2.4; };
    const cx = 78, cy = 95, nA = 560, rr = []; for (let r = 172; r < 640; r *= 1.0215) rr.push(r); const nR = rr.length, P = [], Cc = [], Uv = [], Ix = [];
    for (let j = 0; j < nR; j++) for (let i = 0; i <= nA; i++) { const a = i / nA * Math.PI * 2, x = cx + rr[j] * Math.cos(a), y = cy + rr[j] * Math.sin(a), h = hAt(x, y); P.push(X(x), GR + h, Z(y)); Uv.push(rr[j] * a, rr[j] + h * 1.1); }
    for (let j = 0; j < nR - 1; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; if (Math.max(P[a * 3 + 1], P[b * 3 + 1], P[a * 3 + 4], P[b * 3 + 4]) < GR - 0.4) continue; Ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(Ix); g.computeVertexNormals(); const nr = g.attributes.normal;
    for (let k = 0; k < nr.count; k++) { const x = P[k * 3] + 62, y = P[k * 3 + 2] + 108.5, h = P[k * 3 + 1] - GR, st = 1 - nr.getY(k), w = fb(x * 0.05 + 3, y * 0.05, 4), t = Math.max(0, Math.min(1, (h - 1.5) / 9 + st * 1.4 + (w - 0.5) * 1.5)), v = 0.82 + (fb(x * 0.16, y * 0.16, 3) - 0.5) * 0.75;
      Cc.push((0.24 * (1 - t) + 0.108 * t) * v, (0.205 * (1 - t) + 0.092 * t) * v, (0.162 * (1 - t) + 0.077 * t) * v); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); const hm = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, vertexColors: true, roughness: 1, metalness: 0 }), rk = RK;
    hm.onBeforeCompile = q => { q.uniforms.rk = rk; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = transformed; vWn = normal;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rk; varying vec3 vWp; varying vec3 vWn;\nvec3 tri(vec3 p, vec3 w, float s){ return texture2D(rk, p.zy / s).rgb * w.x + texture2D(rk, p.xz / s).rgb * w.y + texture2D(rk, p.xy / s).rgb * w.z; }').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 tw = pow(abs(normalize(vWn)), vec3(4.)); tw /= tw.x + tw.y + tw.z; diffuseColor.rgb *= tri(vWp, tw, 44.) * 2.78 * mix(vec3(1.), tri(vWp.zyx + 17.3, tw.zyx, 163.) * 2.78, 0.6);'); };
    const m = new THREE.Mesh(g, hm); m.userData.noAO = true; m.receiveShadow = false; out.ground.add(m); }
  // ---- outside the wall: the staff car park on the west side (aerial video) and the road in front of the gates ----
  { F(out.ground, [[-96, -20], [-4.5, -20], [-4.5, 214], [-96, 214]], GR - 0.03, C.asphalt); F(out.ground, [[-4.5, 216], [200, 203.2], [200, 212.5], [-4.5, 225.5]], GR - 0.028, C.asphalt); [[122.4, 130.6], [11.2, 19.5]].forEach(q => F(out.ground, [[q[0] - 1.5, yS(q[0])], [q[1] + 1.5, yS(q[1])], [q[1] + 4, yS(q[1]) + 9], [q[0] - 4, yS(q[0]) + 9]], GR - 0.02, C.asphalt));
    const bw = bagger(); [[-96.2, -20.2, -4.5, -20.2], [-96.2, -20.2, -96.2, 214], [-96.2, 214, -4.5, 214]].forEach(w => bw.box(Math.min(w[0], w[2]) - 0.12, Math.max(w[0], w[2]) + 0.12, Math.min(w[1], w[3]) - 0.12, Math.max(w[1], w[3]) + 0.12, GR - 0.05, GR + 2.6, M('#E8DFCD', 'plaster', 3.2))); bw.flush(out.ground, { cast: false });
    const sp = []; [-14, -30, -36, -52, -58, -74, -80].forEach((x, k) => { for (let y = 2; y < 200; y += 2.9) if (rnd() < (k % 3 === 0 ? 0.42 : 0.3)) sp.push([x + rnd() * 0.5, y, rnd() < 0.5 ? 0 : 180, (rnd() * carCols.length) | 0]); });
    const carU = new THREE.BoxGeometry(3.7, 0.34, 1.66); carU.translate(0, 0.2, 0); [[carB, 1], [carR, 1], [carG, 0, C.glassDk], [carU, 0, C.seal]].forEach(q => { const mt = q[1] ? stdM({ color: 0xffffff, roughness: 0.3, metalness: 0.2 }) : q[2], im = new THREE.InstancedMesh(q[0], mt, sp.length), cl = new THREE.Color(); sp.forEach((s, i) => { M4.compose(V.set(X(s[0]), GR - 0.03, Z(s[1])), Q.setFromAxisAngle(UP, s[2] * Math.PI / 180), SV.set(1, 1, 1)); im.setMatrixAt(i, M4); if (q[1]) im.setColorAt(i, cl.set(carCols[s[3]])); }); im.castShadow = false; im.receiveShadow = false; im.userData.noAO = true; out.ground.add(im); }); }
  bg.flush(out.site);
  kerbBag.forEach((q, grp) => q.forEach((l, mt) => put(grp, new THREE.Mesh(mergeG(l), mt), { cast: false })));
  // ---- directional sign pylon on the median in front of the main gate, lettering as on the site photo; both faces printed ----
  { const face = back => { const sc = document.createElement('canvas'); sc.width = 320; sc.height = 1600; const g = sc.getContext('2d'); g.fillStyle = '#B9BDC0'; g.fillRect(0, 0, 320, 1600); g.fillStyle = '#C9CCCE'; g.fillRect(8, 6, 304, 300);
      g.fillStyle = '#8D9398'; g.beginPath(); g.moveTo(82, 62); g.quadraticCurveTo(140, 48, 198, 62); g.lineTo(198, 132); g.quadraticCurveTo(190, 182, 140, 206); g.quadraticCurveTo(90, 182, 82, 132); g.closePath(); g.fill(); g.fillStyle = '#D9DCDD'; [100, 122, 144, 166].forEach((x, i) => g.fillRect(x, 74, 14, 88 + (i % 3 ? 22 : 0)));
      g.fillStyle = '#6F767C'; g.textAlign = 'center'; g.direction = 'rtl'; g.font = "bold 25px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText('مشارق للمنتجات الغذائية', 160, 252); g.direction = 'ltr'; g.font = '18px Arial'; g.fillText('Mashareq for Food Products', 160, 280);
      [['مبنى الإدارة', 'Administration Building', 0], ['المسجد', 'Mosque', 0], ['مبنى المولدات', 'Generators Building', 0], ['مبنى الغلايات', 'Boilers Building', 0], ['منطقة العمال', 'Workers Area', 1], ['مواقف الزوار', 'Visitor Parking', 0], ['الشحن والتحميل', 'Shipment & Loading', 1], ['الخروج', 'Exit', 0]].forEach((t, i) => { const y = 318 + i * 140; g.fillStyle = '#E4E8EA'; g.fillRect(0, y - 6, 320, 6); g.fillStyle = '#2B63A6'; g.fillRect(0, y, 320, 134); g.fillStyle = '#fff'; g.beginPath(); g.arc(44, y + 67, 27, 0, 7); g.fill(); g.save(); g.translate(44, y + 67); g.rotate(t[2] ? Math.PI / 2 : back ? Math.PI : 0); g.fillStyle = '#17324F'; g.beginPath(); g.moveTo(-16, -6); g.lineTo(2, -6); g.lineTo(2, -15); g.lineTo(18, 0); g.lineTo(2, 15); g.lineTo(2, 6); g.lineTo(-16, 6); g.closePath(); g.fill(); g.restore();
        g.fillStyle = '#fff'; g.textAlign = 'right'; g.direction = 'rtl'; g.font = "bold 27px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText(t[0], 304, y + 58); g.direction = 'ltr'; g.font = '20px Arial'; g.fillText(t[1], 304, y + 92); });
      const t = new THREE.CanvasTexture(sc); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return stdM({ map: t, roughness: 0.42, metalness: 0.1 }); };
    const sd = M('#A9AEB2', null, 0, { metal: 0.45, rough: 0.42 }), body = new THREE.Mesh(boxG(1.0, 5.0, 0.36), [sd, sd, sd, sd, face(true), face(false)]);
    { const uv = body.geometry.attributes.uv; for (let i = 16; i < 24; i++) uv.setXY(i, uv.getX(i) / 1.0, uv.getY(i) / 5.0); } body.position.set(X(127.15), GR + 0.16 + 2.5, Z(170.2)); put(St, body); }

  /* ================= SUSPENDED CEILING (600 x 600) BETWEEN THE GROUND AND FIRST FLOORS + FIRST-FLOOR SLAB ================= */
  { const FFg = out.ffx = new THREE.Group(), cM = M('#F3F4F2', 'ceil60', [0.6, 0.6], { side: THREE.DoubleSide }), fM = M('#DCE1E6', 'plaster', 3), sM = M('#C9CDD3');
    const shp = (pts, holes) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))); (holes || []).forEach(hp => s.holes.push(new THREE.Path(hp.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; };
    const rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], wStair = rect(59.6, 61.3, 118.2, 121.8);
    const cg = shp([[27.2, 109.6], [112.3, 109.6], [112.3, 122.75], [71.3, 122.75], [71.3, 119.0], [64.6, 119.0], [64.6, 122.75], [27.2, 122.75]], [rect(69.1, 71.25, 111.3, 115.6), wStair]);
    const cm = new THREE.Mesh(cg, cM); cm.position.y = 3.0; cm.receiveShadow = true; FFg.add(cm);
    const fg = shp([[27.2, 109.6], [112.3, 109.6], [112.3, 122.75], [71.3, 122.75], [71.3, 111.3], [69.1, 111.3], [69.1, 113.8], [64.45, 113.8], [64.45, 122.75], [27.2, 122.75]], [wStair]);
    const fm = new THREE.Mesh(fg, fM); fm.position.y = FFZ; fm.receiveShadow = true; FFg.add(fm);
    const fb = new THREE.Mesh(fg, sM); fb.position.y = FFZ - 0.22; FFg.add(fb); }

  /* ================= MAIN LOBBY INTERIOR (from the Reception / Reception-up CCTV views) ================= */
  { const I = out.inter = new THREE.Group(), FX = I;
    const glassR = M('#BFD9E6', null, 0, { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }, true), wood = M('#5A3A24'), velvet = M('#2D6A8E'), sofaY = M('#D9B24A'), sofaG = M('#6F7FA8'), beige = M('#E8E2D6');
    const lx0 = 64.45, lx1 = 71.25, ly0 = 113.8, ly1 = 122.75;
    F(I, [[lx0, ly0], [lx1, ly0], [lx1, ly1], [lx0, ly1]], 0.016, C.marble);
    // floor medallion (rosette in dark grey and beige)
    { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#DCD2C0'; g.beginPath(); g.arc(256, 256, 254, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3F3F42'; g.lineWidth = 10; [246, 206].forEach(r => { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); });
      g.lineWidth = 7; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, cx = 256 + Math.cos(a) * 160, cy = 256 + Math.sin(a) * 160; g.beginPath(); g.arc(cx, cy, 30, a + 0.6, a + Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(256 + Math.cos(a + 0.26) * 118, 256 + Math.sin(a + 0.26) * 118, 16, 0, Math.PI * 1.4); g.stroke(); }
      g.fillStyle = '#3F3F42'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? 34 : 78; g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } g.closePath(); g.fill();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), stdM({ map: t })); m.rotation.x = -Math.PI / 2; m.position.set(X(67.6), 0.022, Z(119.7)); m.receiveShadow = true; I.add(m); }
    // U-shaped granite stair to the first floor against the east wall (GF plan: x 69.1–71.3, y 111.3–115.5)
    const st1 = [], st2 = [], n = 11, run = 0.3, rise = FFZ / 22, LH = n * rise;   // 2 x 11 risers (186 mm) to the first floor
    for (let k = 0; k < n; k++) { st1.push([70.7, 115.5 - (k + 0.5) * run, 1.0, run, 0, (k + 1) * rise]); st2.push([69.6, 112.2 + (k + 0.5) * run, 1.0, run, LH + k * rise - 0.22, LH + (k + 1) * rise]); }
    IB(I, C.granite, st1); IB(I, C.granite, st2); B(I, 69.1, lx1, 111.3, 112.2, LH - 0.2, LH, C.granite);
    const quad = (grp, p, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([].concat(...[0, 1, 2, 0, 2, 3].map(i => [X(p[i][0]), p[i][2], Z(p[i][1])])), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); grp.add(m); return m; };
    quad(I, [[70.18, 115.5, 0.1], [70.18, 112.2, LH + 0.1], [70.18, 112.2, LH + 1.0], [70.18, 115.5, 1.0]], glassR); quad(I, [[69.08, 112.2, LH + 0.1], [69.08, 115.5, FFZ + 0.1], [69.08, 115.5, FFZ + 1.0], [69.08, 112.2, LH + 1.0]], glassR);
    beam(I, [70.18, 115.5, 1.02], [70.18, 112.2, LH + 1.02], 0.05, 0.05, C.alum); beam(I, [69.08, 112.2, LH + 1.02], [69.08, 115.5, FFZ + 1.02], 0.05, 0.05, C.alum);
    // reception desk, flag, feature walls
    B(I, 64.8, 66.9, 116.2, 117.0, 0.02, 1.05, wood); B(I, 64.75, 66.95, 116.15, 117.05, 1.05, 1.12, C.white); B(I, 64.8, 65.4, 117.0, 118.2, 0.02, 1.05, wood);
    pipeV(I, 69.0, 116.6, 0.02, 2.6, 0.03, C.gold); { const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.6, 12), C.green); f.position.set(X(69.0), 1.6, Z(116.6)); I.add(f); const k = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), C.gold); k.position.set(X(69.0), 2.66, Z(116.6)); I.add(k); }
    const banner = (title, w, h) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = '#1F8A3E'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, c.height * 0.72, c.width, c.height * 0.28);
      g.fillStyle = '#fff'; g.direction = 'rtl'; g.textAlign = 'right'; g.font = "bold 54px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText(title, c.width - 30, 80); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 6; i++) g.fillRect(c.width - 30 - 300 + (i % 2) * 60, 120 + i * 26, 300 - (i % 2) * 60, 8);
      g.fillStyle = '#9BD45B'; [0, 1, 2, 3, 4].forEach(i => g.fillRect(40 + i * 18, c.height - 60 - i * 10, 12, 40 + i * 10)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return stdM({ map: t }); };
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 2.7), banner('رسالتنا', 6.0, 2.7)); m.position.set(X(lx1 - 0.03), 1.75, Z(119.4)); m.rotation.y = -Math.PI / 2; I.add(m); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.7), banner('مناف', 5.6, 2.7)); m.position.set(X(lx0 + 0.03), 1.75, Z(118.6)); m.rotation.y = Math.PI / 2; I.add(m); }
    // inner glass draught lobby with blue frames behind the entrance doors
    quad(I, [[68.4, 121.0, 0.02], [68.4, 122.75, 0.02], [68.4, 122.75, 2.7], [68.4, 121.0, 2.7]], glassR); quad(I, [[68.4, 121.0, 0.02], [71.2, 121.0, 0.02], [71.2, 121.0, 2.7], [68.4, 121.0, 2.7]], glassR);
    IB(I, C.doorB, [[68.4, 121.0, 0.08, 0.08, 0, 2.75], [68.4, 122.7, 0.08, 0.08, 0, 2.75], [71.2, 121.0, 0.08, 0.08, 0, 2.75], [69.8, 121.0, 2.8, 0.08, 2.65, 2.75], [68.4, 121.85, 0.08, 1.75, 2.65, 2.75], [69.8, 121.0, 0.06, 0.06, 0, 2.7]], false);
    // first-floor gallery around the double-height void, glass + stainless railing, furniture, double door
    B(FX, lx0, 69.1, ly0, 119.0, 3.85, 4.1, C.marble); B(FX, 69.1, lx1, 115.5, 119.0, 3.85, 4.1, C.marble); B(FX, lx0, lx1, 118.95, 119.1, 3.65, 4.1, C.granite);
    quad(FX, [[64.6, 119.02, 4.1], [lx1, 119.02, 4.1], [lx1, 119.02, 5.1], [64.6, 119.02, 5.1]], glassR); B(FX, 64.6, lx1, 118.98, 119.06, 5.06, 5.14, C.alum);
    { const pp = []; for (let x = 64.6; x <= lx1 + 0.01; x += 1.13) pp.push([x, 119.02, 0.05, 0.05, 4.1, 5.1]); IB(FX, C.alum, pp, false); }
    [[65.4, 118.1], [66.6, 118.1], [67.8, 118.1]].forEach(c => { B(FX, c[0] - 0.38, c[0] + 0.38, c[1] - 0.38, c[1] + 0.38, 4.1, 4.55, velvet); B(FX, c[0] - 0.38, c[0] + 0.38, c[1] - 0.48, c[1] - 0.3, 4.1, 4.95, velvet); });
    B(FX, 66.1, 67.1, 116.9, 117.5, 4.45, 4.5, glassR); B(FX, 64.8, 66.9, 114.4, 115.3, 4.1, 4.55, sofaY); B(FX, 64.8, 66.9, 114.2, 114.45, 4.1, 4.95, beige); B(FX, 67.3, 68.9, 114.4, 115.2, 4.1, 4.5, sofaG); B(FX, 67.3, 68.9, 114.2, 114.45, 4.1, 4.9, sofaG);
    B(FX, 66.6, 68.2, ly0 - 0.05, ly0, 4.1, 6.3, wood); }

  /* ================= ELECTRICAL ROOMS + K2 KITCHEN FIT-OUT (GF safety drawing + device data) ================= */
  { const I = out.inter;
    const ss = M('#C4CAD0', null, 0, { shininess: 90, specular: new THREE.Color('#ffffff') }, true), ssDk = M('#8D949B', null, 0, { shininess: 60 }, true),
      ssIn = M('#59606A', null, 0, { shininess: 30 }, true), hoodM = M('#CBD1D7', null, 0, { shininess: 85, specular: new THREE.Color('#f4f4f4'), flatShading: true }, true),
      ductM = M('#A3AAB2', null, 0, { shininess: 40 }, true), mdb = M('#D5D7D2'), mdbDk = M('#3B3F45'), mdbTop = M('#C3C6C1'),
      glassK = M('#1E2A36', null, 0, { shininess: 100 }, true), warnY = M('#E8B923');
    const cyl = (geo, mat, P) => { const m = new THREE.InstancedMesh(geo, mat, P.length); P.forEach((p, i) => { M4.compose(V.set(X(p[0]), p[2], Z(p[1])), Q.identity(), SV.set(1, 1, 1)); m.setMatrixAt(i, M4); }); m.castShadow = true; m.receiveShadow = true; I.add(m); return m; };
    // switchboard line-up against a wall: plinth, body, top cap, door seams, handles, meter windows, warning labels.
    // face = side the doors look to ('+x' | '-x' | '+y' | '-y'); n = sections
    const mdbRun = (x0, x1, y0, y1, face, n) => {
      B(I, x0, x1, y0, y1, 0, 0.1, mdbDk); B(I, x0, x1, y0, y1, 0.1, 2.1, mdb); B(I, x0 - 0.01, x1 + 0.01, y0 - 0.01, y1 + 0.01, 2.1, 2.15, mdbTop);
      const alongY = face[1] === 'x', a0 = alongY ? y0 : x0, a1 = alongY ? y1 : x1, st = (a1 - a0) / n, sg = face[0] === '+' ? 1 : -1,
        f = sg > 0 ? (alongY ? x1 : y1) : (alongY ? x0 : y0), d0 = Math.min(f, f + sg * 0.012), d1 = Math.max(f, f + sg * 0.012);
      const bx = (a, w, z0, z1, mat) => alongY ? B(I, d0, d1, a - w / 2, a + w / 2, z0, z1, mat, { cast: false }) : B(I, a - w / 2, a + w / 2, d0, d1, z0, z1, mat, { cast: false });
      for (let k = 0; k <= n; k++) bx(a0 + k * st, 0.02, 0.12, 2.08, mdbDk);
      for (let k = 0; k < n; k++) { const a = a0 + (k + 0.5) * st; bx(a0 + (k + 0.88) * st, 0.03, 1.0, 1.2, mdbDk); bx(a, Math.min(0.3, st * 0.5), 1.72, 1.9, glassK); bx(a, 0.12, 1.5, 1.6, warnY); } };
    // Electricity Room 4 (ELECTRICAL PANEL ROOM): two line-ups along the east wall, fronts drawn at x 92.38
    mdbRun(92.38, 92.88, 68.27, 69.74, '-x', 2); mdbRun(92.38, 92.88, 70.62, 72.08, '-x', 2);
    // Electrical Room No.3: six panels, each holding one of the FT-001..006 cylinders ("inside an electrical panel")
    mdbRun(88.8, 89.4, 82.22, 84.34, '+x', 2);    // west wall — FT-005, FT-006
    mdbRun(90.13, 91.29, 81.86, 82.46, '+y', 2);  // north wall — FT-003, FT-004
    mdbRun(92.15, 92.75, 82.41, 84.78, '-x', 2);  // east wall — FT-002, FT-001

    // K2 kitchen: kettle rows on 1 m service walls (walls are in 3d.json), rice cookers, extract hoods + ducts
    const rows = [[54.27, 52.99, [98.86, 100.48, 102.10, 103.64, 107.17, 108.57, 110.19, 111.73]], [57.28, 58.55, [98.77, 100.24, 101.77, 103.40, 107.26, 108.66, 110.12, 111.66]],
      [59.81, 58.55, [98.77, 100.24, 101.77, 103.39, 107.26, 108.65, 110.13, 111.66]], [62.50, 63.80, [104.35, 105.82, 107.25, 108.66, 110.12, 111.66]]];
    const K = []; rows.forEach(r => r[2].forEach(x => K.push([x, r[0], r[1]])));
    cyl(new THREE.CylinderGeometry(0.2, 0.27, 0.3, 16), ssDk, K.map(k => [k[0], k[1], 0.15]));
    cyl(new THREE.CylinderGeometry(0.61, 0.5, 0.72, 28), ss, K.map(k => [k[0], k[1], 0.66]));
    cyl(new THREE.CylinderGeometry(0.63, 0.63, 0.05, 28), ssDk, K.map(k => [k[0], k[1], 1.0]));
    cyl(new THREE.CylinderGeometry(0.53, 0.53, 0.012, 28), ssIn, K.map(k => [k[0], k[1], 1.03]));
    cyl(new THREE.CylinderGeometry(0.21, 0.26, 0.2, 18), ss, K.map(k => [k[0], k[1], 1.13]));
    IB(I, ss, K.map(k => [k[0], (k[1] + k[2]) / 2, 0.1, Math.abs(k[2] - k[1]), 1.03, 1.11]));          // service arm to the wall
    // six rice cookers along the south wall (0.91 m cells)
    const RC = []; for (let k = 0; k < 6; k++) RC.push(97.99 + 0.9133 * (k + 0.5));
    IB(I, ss, RC.map(x => [x, 63.215, 0.87, 0.87, 0, 0.85]));
    cyl(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24), ssIn, RC.map(x => [x, 63.215, 0.865]));
    // canopy hoods over every row (stainless skirt 2.1-2.5 m, sloped top to the duct collar), extract duct into the ceiling void
    const hoodTop = new THREE.CylinderGeometry(0.34 / Math.SQRT2, 1 / Math.SQRT2, 0.28, 4, 1); hoodTop.rotateY(Math.PI / 4);
    [[97.95, 104.45, 53.07, 55.08], [97.95, 104.45, 56.48, 58.47], [97.95, 104.45, 58.63, 60.62], [97.90, 103.47, 62.60, 63.80],
     [106.30, 112.42, 53.07, 55.08], [106.30, 112.42, 56.48, 58.47], [106.30, 112.42, 58.63, 60.62], [103.62, 112.42, 61.70, 63.80]].forEach(h => {
      const cx = (h[0] + h[1]) / 2, cy = (h[2] + h[3]) / 2, lx = h[1] - h[0], ly = h[3] - h[2];
      B(I, h[0], h[1], h[2], h[3], 2.14, 2.5, hoodM); B(I, h[0] - 0.02, h[1] + 0.02, h[2] - 0.02, h[3] + 0.02, 2.1, 2.14, ssDk, { cast: false });
      B(I, h[0] + 0.07, h[1] - 0.07, h[2] + 0.07, h[3] - 0.07, 2.095, 2.1, ssIn, { cast: false });   // grease filters
      const tp = new THREE.Mesh(hoodTop, hoodM); tp.scale.set(lx, 1, ly); tp.position.set(X(cx), 2.5 + 0.14, Z(cy)); put(I, tp);
      B(I, cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.24, 2.78, 4.0, ductM); B(I, cx - 0.28, cx + 0.28, cy - 0.28, cy + 0.28, 2.74, 2.82, ssDk, { cast: false }); }); }

  // 3D-only display positions (the sheet data is untouched): FE-PRD-CO-03 belongs to Electricity Room 4 but its map
  // point sits on the room's east wall line, so it was pushed into the corridor — shown inside, in the gap between the
  // two switchboard line-ups opposite the door (user)
  out.fixAt = { 'FE-PRD-CO-03': [92.5, 70.18] };

  out.ceilAt = (sx, sy) => {
    for (const r of out.ceil) if (sx >= r.x0 && sx <= r.x1 && sy >= r.y0 && sy <= r.y1) return r.h;
    const m = out.ceilMosque, dx = sx - m.c[0], dy = sy - m.c[1], a = dx * m.U[0] + dy * m.U[1], b = dx * m.V[0] + dy * m.V[1];
    for (const r of m.rects) if (a >= r[0] && a <= r[1] && b >= r[2] && b <= r[3]) return r[4];
    return null; };
  // keep a device inside the utility building it belongs to (nearest footprint within 3 m), inset from the walls
  out.snapIn = (sx, sy, mg) => { mg = mg || 0.45; let best = null;
    for (const r of out.ceil) { if (r.x0 < 27.5 && r.x1 > 112) continue; const dx = Math.max(r.x0 - sx, 0, sx - r.x1), dy = Math.max(r.y0 - sy, 0, sy - r.y1), d = Math.hypot(dx, dy);
      if (d < 3 && (!best || d < best.d)) best = { d, f: () => [Math.min(Math.max(sx, r.x0 + mg), r.x1 - mg), Math.min(Math.max(sy, r.y0 + mg), r.y1 - mg)] }; }
    const m = out.ceilMosque, dx = sx - m.c[0], dy = sy - m.c[1], a = dx * m.U[0] + dy * m.U[1], b = dx * m.V[0] + dy * m.V[1];
    for (const r of m.rects) { const da = Math.max(r[0] - a, 0, a - r[1]), db = Math.max(r[2] - b, 0, b - r[3]), d = Math.hypot(da, db);
      if (d < 3 && (!best || d < best.d)) best = { d, f: () => { const A = Math.min(Math.max(a, r[0] + mg), r[1] - mg), Bb = Math.min(Math.max(b, r[2] + mg), r[3] - mg); return [m.c[0] + A * m.U[0] + Bb * m.V[0], m.c[1] + A * m.U[1] + Bb * m.V[1]]; } }; }
    return best ? best.f() : [sx, sy]; };
  // footprint outlines on the ground (stay visible when the buildings are hidden)
  { const p = [], h = GR + 0.05, seg = (a, b) => p.push(X(a[0]), h, Z(a[1]), X(b[0]), h, Z(b[1]));
    out.ceil.forEach(r => { if (r.x0 < 27.5 && r.x1 > 112) return; const c = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]; for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4]); });
    const m = out.ceilMosque; m.rects.forEach(r => { const c = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(q => [m.c[0] + q[0] * m.U[0] + q[1] * m.V[0], m.c[1] + q[0] * m.U[1] + q[1] * m.V[1]]); for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4]); });
    [[44.0, 68.1, 184.0, 202.1]].forEach(r => { const c = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]; for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.ground.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xF59E0B }))); }
  // merge the plain static meshes of every group into one mesh per material: far fewer draw calls on phones
  { const occ = new Set(out.occ), base = THREE.Object3D.prototype.onBeforeRender;
    [out.ground, out.site, out.shell, out.roof, out.inter].forEach(grp => { if (!grp) return; const mp = new Map(); grp.children.slice().forEach(m => { const g = m.geometry; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material) || m.material.transparent || m.children.length || !m.visible || m.renderOrder || !g || !g.attributes.position || !g.attributes.normal || g.attributes.color || m.onBeforeRender !== base || Object.keys(m.userData).some(k => k !== 'noAO')) return;
        const k = [m.material.uuid, m.castShadow, m.receiveShadow, !!m.userData.noAO, occ.has(m)].join('|'); let l = mp.get(k); if (!l) mp.set(k, l = []); l.push(m); });
      mp.forEach(l => { if (l.length < 2) return; const n = l.reduce((a, m) => a + m.geometry.attributes.position.count, 0); if (n > 400000) return; const M0 = new THREE.Mesh(mergeG(l.map(m => { m.updateMatrix(); const g = m.geometry.clone(); g.applyMatrix4(m.matrix); return g; })), l[0].material); M0.castShadow = l[0].castShadow; M0.receiveShadow = l[0].receiveShadow; if (l[0].userData.noAO) M0.userData.noAO = true;
        l.forEach(m => { grp.remove(m); if (occ.has(m)) occ.delete(m); else return; M0.userData.o = 1; }); if (M0.userData.o) { delete M0.userData.o; occ.add(M0); } grp.add(M0); }); }); out.occ = Array.from(occ); }
  out.GR = GR;
  return out;
}

// Sky for the background, the reflections and the ambient light: broken bright clouds with a veiled sun, as on the site photos (computed on the GPU once).
export function skyEnv(THREE, renderer, sunPos, size) {
  const W = size || 4096, d = sunPos.clone().normalize(), rt = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { sun: { value: d } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform vec3 sun;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<7;i++){ s+=a*n(p); p=m*p+3.7; a*=.5; } return s; }
      float cl(vec2 p){ vec2 w=vec2(fbm(p*.55+2.),fbm(p*.55+9.)); return fbm(p*.9+w*1.5)*.72+fbm(p*3.1+w)*.30; }
      void main(){ float az=(vUv.x-.5)*6.2831853, el=(vUv.y-.5)*3.14159265; vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)); float y=max(d.y,0.);
        vec3 c=mix(vec3(.50,.62,.76),vec3(.085,.185,.42),pow(y,.45)); vec2 p=d.xz/(d.y+.34)*2.5+vec2(3.1,1.7);
        float q=cl(p), q2=cl(p+normalize(sun.xz)*.10), cov=smoothstep(.40,.53,q), dens=smoothstep(.45,.70,q), sh=clamp(.74+(q-q2)*5.5-dens*.50,0.,1.);
        vec3 cc=mix(vec3(.33,.355,.40),vec3(1.10,1.08,1.05),sh); c=mix(c,cc,cov*smoothstep(.0,.12,d.y)*.96);
        float s=max(dot(d,sun),0.); c+=vec3(1.,.93,.80)*(pow(s,5.)*.16+pow(s,40.)*.45+pow(s,500.)*2.6*(1.-dens*.75));
        vec3 hz=vec3(.72,.73,.735); c=mix(hz,c,smoothstep(-.01,.17,d.y)); if(d.y<0.) c=mix(hz*.92,vec3(.30,.275,.24),smoothstep(0.,-.10,d.y)); gl_FragColor=vec4(c,1.); }` });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); qd.frustumCulled = false; sc.add(qd);
  const ot = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(ot); renderer.toneMapping = tm;
  rt.texture.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(rt.texture).texture; pm.dispose(); mat.dispose(); qd.geometry.dispose(); return { env, bg: rt.texture };
}
