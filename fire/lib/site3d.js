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
    plaster: () => tex('plaster', 256, 256, (g, w, h) => { speck(g, w, h, 30, 6400); blot(g, w, h, 0.022, 22); }),
    ribs: () => tex('ribs', 64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9bfc8'; g.fillRect(0, 0, 5, h); g.fillStyle = '#e4e7eb'; g.fillRect(5, 0, 5, h); g.fillStyle = '#d3d7dd'; g.fillRect(31, 0, 2, h); }),
    groove: () => tex('groove', 64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc4b2'; g.fillRect(0, 0, 3, h); g.fillStyle = '#fbf8f2'; g.fillRect(3, 0, 2, h); }),
    seam: () => tex('seam', 8, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b4bbc4'; g.fillRect(0, 0, w, 4); g.fillStyle = '#f2f4f6'; g.fillRect(0, 4, w, 3); }),
    paver: () => tex('paver', 128, 128, (g, w, h) => { speck(g, w, h, 28, 700); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(w, r * 32); g.stroke(); for (let i = 0; i <= 2; i++) { const x = i * 64 + (r % 2) * 32; g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); } } }),
    asphalt: () => tex('asphalt', 256, 256, (g, w, h) => { speck(g, w, h, 66, 15000); blot(g, w, h, 0.03, 16); }),
    grass: () => tex('grass', 128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 150 + rnd() * 105 | 0; g.fillStyle = 'rgb(' + (v - 25) + ',' + v + ',' + (v - 45) + ')'; g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 2); } }),
    tile: () => tex('tile', 64, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,20,10,.5)'; g.lineWidth = 2; for (let r = 0; r < 2; r++) for (let i = -1; i < 5; i++) { g.beginPath(); g.arc(i * 16 + (r ? 8 : 0), r * 16 + 16, 8, Math.PI, 2 * Math.PI); g.stroke(); } }),
    louvre: () => tex('louvre', 8, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d838c'; g.fillRect(0, 0, w, 7); g.fillStyle = '#c9cdd3'; g.fillRect(0, 7, w, 2); }),
    shutter: () => tex('shutter', 8, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#aab1ba'; g.fillRect(0, 0, w, 3); }),
    sand: () => tex('sand', 256, 256, (g, w, h) => { speck(g, w, h, 34, 11000); blot(g, w, h, 0.06, 26); }),
    lattice: () => tex('lattice', 32, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8b27a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 16); g.lineTo(16, 0); g.lineTo(32, 16); g.lineTo(16, 32); g.closePath(); g.stroke(); }),
    // yellow / black painted kerb (1 m = one yellow + one black block)
    curb: () => tex('curb', 64, 8, (g, w, h) => { g.fillStyle = '#E9B824'; g.fillRect(0, 0, 32, h); g.fillStyle = '#23262B'; g.fillRect(32, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(31, 0, 2, h); g.fillRect(63, 0, 1, h); }),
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
    hexT: () => tex('hexT', 128, 128, (g, w, h) => { g.fillStyle = '#D89A5E'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255,.10' : '60,20,0,.10') + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      const hx = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); g.stroke(); };
      g.strokeStyle = '#A8432C'; g.lineWidth = 8; [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]].forEach(c => hx(c[0], c[1], 26)); g.fillStyle = '#A3472F'; [[64, 0], [64, 128], [0, 64], [128, 64]].forEach(c => { g.beginPath(); g.arc(c[0], c[1], 6, 0, 7); g.fill(); }); }),
    hpanel: () => tex('hpanel', 8, 64, (g, w, h) => { speck(g, w, h, 10, 40); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, w, 2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 2, w, 1); }),
    vpanel: () => tex('vpanel', 64, 8, (g, w, h) => { speck(g, w, h, 10, 40); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(2, 0, 1, h); }),
    // concertina razor wire (transparent background)
    coil: () => tex('coil', 64, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = -1; k < 5; k++) { g.beginPath(); g.ellipse(k * 16 + 8, 16, 11, 14, 0.5, 0, Math.PI * 2); g.stroke(); } }),
    // large-square steel gate grid (transparent background)
    grid: () => tex('grid', 32, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }),
    // panel joints for the chiller-yard and utility walls
    // 600 x 600 mm suspended-ceiling tiles in a light T-bar grid
    ceil60: () => tex('ceil60', 64, 64, (g, w, h) => { speck(g, w, h, 12, 260); g.fillStyle = '#B4BAC1'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }),
    pallet: () => tex('pallet', 32, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 6, 2, h - 6); }),
    rock: () => tex('rock', 256, 256, (g, w, h) => { speck(g, w, h, 70, 9000); blot(g, w, h, 0.12, 40); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 70; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - .5) * 30; y += rnd() * 18; g.lineTo(x, y); } g.stroke(); } }),
    panel: () => tex('panel', 64, 64, (g, w, h) => { speck(g, w, h, 18, 500); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 0, 1, h); g.fillRect(0, 0, w, 1); }),
  };
  const MC = {};
  // PBR: every surface is a MeshStandardMaterial lit by the sun + sky environment; the procedural maps double as fine bump detail
  const BUMP = { rock: 3.0, pallet: 1.6, plaster: 1.4, paver: 1.8, asphalt: 1.5, sand: 1.0, precast: 1.3, panel: 0.9, vpanel: 1.5, hpanel: 1.5, ribs: 1.6, seam: 1.8, louvre: 2.6, shutter: 2.0, ceil60: 0.7, tile: 2.6, grass: 1.0, vcoil: 1.4, groove: 1.4 };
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
  const C = {
    plaster: M('#E4DCCB', 'plaster', 3), base: M('#B3A68E', 'plaster', 2), brown: M('#8F4E36', 'plaster', 3), clad: M('#E6E9EC', 'vpanel', [1.0, 1]),
    facade: M('#F0F1F3', 'vpanel', [1.15, 1]), facadeDk: M('#D9CFBE', 'plaster', 3), roof: M('#E9EBED', 'seam', [0.6, 0.6]),
    glass: M('#14263A', null, 0, { transparent: true, opacity: .9, shininess: 110, specular: new THREE.Color('#ffffff'), depthWrite: false }, true),
    glassDk: M('#2C4257', null, 0, { shininess: 80, specular: new THREE.Color('#9fb6cc') }, true),
    mull: M('#3A4049'), shutter: M('#A9B0B9', 'shutter', [1, 0.12]), louvre: M('#8C929B', 'louvre', [1, 0.18]), seal: M('#1F2328'),
    concrete: M('#C8C1B5', 'plaster', 3), paver: M('#D6CCBB', 'paver', [3, 3]), paver2: M('#C79F7A', 'paver', [1.2, 1.2]), paverR: M('#8E4C3B', 'paver', [1.2, 1.2]), paverB: M('#D9C4A2', 'paver', [1.2, 1.2]),
    asphalt: M('#5D5F63', 'asphalt', 5), sand: M('#CBB898', 'sand', 7), grass: M('#86AE5C', 'grass', 3), grassDk: M('#6E9A49', 'grass', 3),
    white: M('#F7F7F5'), line: M('#F4F4F0'), yellow: M('#E8B923'),
    mosque: M('#F4EEE3', 'plaster', 3), mosqueBand: M('#E3D6C1', 'plaster', 3), tile: M('#B55A3C', 'tile', [0.6, 0.3]), gold: M('#C9A13A', null, 0, { shininess: 120, specular: new THREE.Color('#fff2c0') }, true),
    win: M('#34557E', 'lattice', [0.45, 0.45]), wood: M('#6A4425'), steel: M('#8A9099', null, 0, { shininess: 60 }, true),
    util: M('#E2DACC', 'plaster', 3), utilBand: M('#CFC5B4', 'plaster', 3), trunk: M('#8A6A47'), palm: M('#4F7F3A'), tree: M('#5C8C3D'), shrub: M('#6F9E4A'),
    tank: M('#E9EBEE', null, 0, { shininess: 50 }, true), red: M('#C2332B'),
    curb: M('#FFFFFF', 'curb', [1, 1]), curbC: M('#FFFFFF', 'curb', [0.034, 1]), precast: M('#EEE8DC', 'precast', [3, 3]), marble: M('#E6E4E0', 'marble', [0.8, 0.8]), granite: M('#3A3533', null, 0, { shininess: 70 }, true),
    steelB: M('#2C4E9C'), doorB: M('#2E54A3'), louvreB: M('#3158A8', 'louvre', [1, 0.18]), shadeR: M('#E9DFC9', null, 0, { side: THREE.DoubleSide }), alum: M('#C7CCD2', null, 0, { shininess: 80 }, true),
    pipe: M('#D7DBE0', null, 0, { shininess: 30 }, true), dirt: M('#BFA987', 'sand', 5), membrane: M('#4B4F55', 'asphalt', 3), chill: M('#F1F3F5', 'vcoil', [1.1, 2.4]), chillDk: M('#8C949C'),
    trussB: M('#2C4E9C', 'truss', [4, 1], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), meshB: M('#2D55A8', 'mesh', [0.12, 0.12], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    meshS: M('#8E949C', 'mesh', [0.12, 0.12], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), wallP: M('#ECE7DE', 'panel', [2.5, 1.2]), green: M('#1F8A3E'), plastic: M('#ECEDE8', 'shutter', [1, 0.25]),
    razor: M('#7E848C', 'coil', [1.4, 1.3], { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), gridB: M('#2A4C9E', 'grid', [0.3, 0.3], { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    glassDoor: M('#9CC2DA', null, 0, { transparent: true, opacity: 0.5, shininess: 110, specular: new THREE.Color('#ffffff'), depthWrite: false }, true),
    pinkD: M('#D08C93'), pinkF: M('#B97880'), graniteL: M('#9E9893', 'plaster', 2, { shininess: 60 }, true),
    lamp: M('#FFF7D6', null, 0, { emissive: new THREE.Color('#FFE9A8'), emissiveIntensity: 0.6 }), pole: M('#9AA1A9', null, 0, { shininess: 60 }, true),
  };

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
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.font = "bold 56px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = Math.min(500, g.measureText(txt).width + 50); g.fillStyle = 'rgba(17,24,39,.78)';
    const x0 = 256 - tw / 2; g.beginPath(); g.roundRect ? g.roundRect(x0, 18, tw, 92, 46) : g.rect(x0, 18, tw, 92); g.fill();
    g.fillStyle = '#fff'; g.direction = 'rtl'; g.fillText(txt, 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, fog: false, toneMapped: false })); s.renderOrder = 10;
    s.scale.set(0.17, 0.0425, 1); s.position.set(X(sx), h, Z(sy)); out.labels.add(s);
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
  const kerb = (grp, a, b, w, h) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) return; RB(grp, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, w || 0.22, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, GR, GR + (h || 0.2), C.curb, { cast: false }); };
  const kerbPath = (grp, pts, closed, w, h) => { for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) kerb(grp, pts[i], pts[(i + 1) % pts.length], w, h); };
  // stadium-shaped island (paver top, painted kerb ring) between two centre points
  const island = (grp, p0, p1, wd, fill) => { const r = wd / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const ring = []; for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI; ring.push([p1[0] + r * (Math.cos(a) * ux + Math.sin(a) * nx), p1[1] + r * (Math.cos(a) * uy + Math.sin(a) * ny)]); }
    for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 + k / 10 * Math.PI; ring.push([p0[0] + r * (Math.cos(a) * ux + Math.sin(a) * nx), p0[1] + r * (Math.cos(a) * uy + Math.sin(a) * ny)]); }
    F(grp, ring, GR + 0.19, fill || C.paver); kerbPath(grp, ring, true, 0.2, 0.2); return ring; };

  /* ================= GROUND & SITE ================= */
  const g0 = out.ground;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), C.sand); m.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2400; }); m.rotation.x = -Math.PI / 2; m.position.set(0, GR - 0.06, 0); m.receiveShadow = true; g0.add(m); }
  // site boundary from the site key plan (fitted to the safety drawing): south line follows the existing south fence
  const yS = x => 210.4 + (204.5 - 210.4) * (x - 30) / 94, BND = [[-0.6, -16.3], [157.5, -24.2], [156.3, yS(156.3)], [-0.6, yS(-0.6)]];
  out.bnd = BND; out.yS = yS;
  F(g0, BND, GR, C.asphalt);
  // unpaved strips: west palm strip + north verge, and the open yard in the south-east corner
  const verge = [[-0.6, -16.3], [157.5, -24.2], [156.4, -5.7], [141.3, -5.7], [139.2, -9.5], [135, -13.2], [130, -14.6], [18, -14.6], [13.0, -13.2], [10.6, -10.3], [9.6, -6], [9.6, yS(9.6) - 0.3], [-0.6, yS(-0.6)]];
  F(g0, verge, GR + 0.012, C.dirt); kerbPath(g0, verge.slice(2, 12).reverse(), false);
  const seYard = [[121.5, 195.8], [141.5, 195.8], [141.5, 159.5], [156.1, 159.5], [156.1, yS(156.1) - 0.3], [121.5, yS(121.5) - 0.3]];
  F(g0, seYard, GR + 0.012, C.dirt); kerbPath(g0, seYard.slice(0, 4), false);
  // walkways and front plaza
  F(g0, [[23.1, 12.8], [26.75, 12.8], [26.75, 125], [23.1, 125]], GR + 0.15, C.paver);
  F(g0, [[112.75, 13], [115.2, 13], [115.2, 125], [112.75, 125]], GR + 0.15, C.paver);
  F(g0, [[21, 123.2], [118, 123.2], [118, 140.8], [21, 140.8]], GR + 0.16, M('#BDB3A5', 'plaster', 3));
  // yellow / black kerbs around the walkways and the front plaza (as on the CCTV views)
  kerb(g0, [23.1, 12.8], [23.1, 123.2]); kerb(g0, [23.1, 12.8], [26.75, 12.8]); kerb(g0, [112.75, 13], [115.2, 13]); { const gaps = [[15.15, 17.35], [22.65, 24.9], [76.9, 80.55], [88.1, 91.75], [95.3, 98.9], [106.15, 109.8], [111.45, 115.1]]; let ys = 13; gaps.forEach(g => { kerb(g0, [115.2, ys], [115.2, g[0]]); ys = g[1]; }); kerb(g0, [115.2, ys], [115.2, 123.2]); }
  kerbPath(g0, [[23.1, 123.2], [21, 123.2], [21, 140.8], [118, 140.8], [118, 123.2], [115.2, 123.2]], false);
  // building floor (finished floor level)
  F(g0, [[27.2, 15.45], [112.3, 15.45], [112.3, 109.5], [27.2, 109.5]], 0.01, M('#E3E6EA'));
  F(g0, [[27.2, 109.5], [112.3, 109.5], [112.3, 122.75], [27.2, 122.75]], 0.012, M('#EEF1F6'));
  /* FRONT TERRACE (key plan + drone video): paved strip at floor level along the façade with black granite retaining edges,
     two lower hex-tiled wings carrying the stepped octagons, the central semicircular grand steps between two black walls with a
     zig-zag foot, and a small stair at each end of the strip */
  { const P = out.site, AX = 70.1, PL = GR + 0.16, WL = GR + 0.45, blk = M('#222326', null, 0, { shininess: 60 }, true), hexT = M('#FFFFFF', 'hexT', [0.75, 0.75]), stp = M('#CFA486', 'paver', [0.9, 0.9]);
    const PR = (pts, h0, h1, mat) => { pts = pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }); if (pts.length < 3) return null; const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))); const g = new THREE.ExtrudeGeometry(sh, { depth: h1 - h0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = h0; return put(P, m, { cast: false }); };
    const mir = pts => pts.map(p => [2 * AX - p[0], p[1]]).reverse();
    const oct = (cx, cy, R) => [202.5, 157.5, 112.5, 67.5, 22.5, -22.5, -67.5, -112.5].map(a => [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)]);
    const clip = (poly, a, b, sg) => { const cr = p => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), o = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], cp = cr(p), cq = cr(q); if (cp >= 0) o.push(p); if ((cp >= 0) !== (cq >= 0)) { const t = cp / (cp - cq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
    // strip along the façade (floor level) and its black front edge
    PR([[40.6, 123.2], [99.6, 123.2], [99.6, 125.4], [40.6, 125.4]], GR, 0.0, stp);
    [[43.4, 64.6], [75.6, 96.8]].forEach(r => B(P, r[0], r[1], 125.4, 125.7, GR, 0.08, blk, { cast: false }));
    // wings: hex tiles at +0.45 over the road, wrapping the two octagons on each side, one low step and a yellow/black kerb toward the road
    const oA = [48.3, 129.5], oB = [54.9, 136.0], RO = 4.2, LW = [64.6, 125.7], LB = [61.8, 137.4];
    const wing = d => { const a = oct(oA[0], oA[1], RO + 0.6 + d), b = oct(oB[0], oB[1], RO + 0.6 + d); return [[43.4 - d, 125.7], a[0], a[1], a[2], b[1], b[2], b[3], b[4], [LB[0] + 0.05 * d, LB[1] + d], LB, LW]; };
    const wL = wing(0), wS = wing(0.45);
    [wL, mir(wL)].forEach(w => PR(w, GR, WL, hexT)); [wS, mir(wS)].forEach(w => PR(w, GR, GR + 0.3, stp));
    [wS.slice(0, 9), mir(wS.slice(0, 9))].forEach(k => kerbPath(P, k, false, 0.2, 0.36));
    // octagons: black rim, red / beige tiers, flagpole
    const octT = (sx, sy, r, h0, h, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), mat); m.position.set(X(sx), h0 + h / 2, Z(sy)); m.rotation.y = Math.PI / 8; return put(P, m, { cast: h > 0.3 }); };
    [oA, oB, [2 * AX - oA[0], oA[1]], [2 * AX - oB[0], oB[1]]].forEach(o => { const [sx, sy] = o, r = RO, b = WL;
      octT(sx, sy, r + 0.12, b - 0.02, 0.2, blk); octT(sx, sy, r, b, 0.3, C.paverR); octT(sx, sy, r * 0.74, b, 0.45, C.paverB); octT(sx, sy, r * 0.5, b, 0.6, C.paverR); octT(sx, sy, r * 0.28, b, 0.75, C.paverB);
      pipeV(P, sx, sy, b + 0.75, GR + 12.5, 0.07, C.white); });
    // central grand steps: landing at floor level, five semicircular steps down to the plaza, bounded by the two black walls
    const cY = 121.0, r0 = 10.6, tr = 0.95, nS = 5, rs = (PL + 0.03) / nS, RW = [2 * AX - LW[0], LW[1]], RB = [2 * AX - LB[0], LB[1]];
    const ring = (ra, rb) => { const o = []; for (let i = 0; i <= 48; i++) { const t = Math.PI * i / 48; o.push([AX + rb * Math.cos(t), cY + rb * Math.sin(t)]); } for (let i = 48; i >= 0; i--) { const t = Math.PI * i / 48; o.push([AX + ra * Math.cos(t), cY + ra * Math.sin(t)]); } return o; };
    const fun = pl => clip(clip(clip(pl, [0, 125.4], [1, 125.4], 1), LW, LB, -1), RW, RB, 1);
    PR(fun(ring(0.01, r0)), GR, 0.0, stp);
    for (let k = 1; k <= nS; k++) PR(fun(ring(r0 + (k - 1) * tr, r0 + k * tr)), GR, rs * k, stp);
    // zig-zag foot of the steps (hex tiles, kerb on the road edge)
    const rE = r0 + nS * tr, zz = [[LB[0], LB[1]], [64.2, 137.6], [66.2, 140.0], [68.15, 137.6], [70.1, 140.0], [72.05, 137.6], [74.0, 140.0], [76.0, 137.6], [RB[0], RB[1]]];
    { const top = []; for (let i = 0; i <= 40; i++) { const t = Math.PI * (0.2 + 0.6 * i / 40); top.push([AX + rE * Math.cos(t), cY + rE * Math.sin(t)]); } PR(fun(zz.concat(top)), GR, PL + 0.03, hexT); }
    kerbPath(P, zz, false, 0.2, 0.3);
    // black retaining walls along both sides of the landing and the steps (top follows the higher side)
    const lev = (x, y) => { const r = Math.hypot(x - AX, y - cY); return r < r0 ? 0 : r < rE ? rs * Math.ceil((r - r0) / tr) : PL + 0.03; };
    [[LW, LB], [RW, RB]].forEach(w => { const n = 8; for (let i = 0; i < n; i++) { const a = [w[0][0] + (w[1][0] - w[0][0]) * i / n, w[0][1] + (w[1][1] - w[0][1]) * i / n], b = [w[0][0] + (w[1][0] - w[0][0]) * (i + 1) / n, w[0][1] + (w[1][1] - w[0][1]) * (i + 1) / n];
      const ht = Math.max(WL, lev(a[0], a[1]), lev(b[0], b[1])) + 0.1; RB_(P, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.02, 0.3, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, GR, ht, blk, { cast: false }); } });
    // end stairs from the strip down to the plaza (west and east ends) + the landing and steps at the east door of block D
    const stair = (xa, xb, y0, n, d) => { for (let k = 1; k <= n; k++) B(P, xa, xb, y0 + (k - 1) * d, y0 + k * d, GR, -k * (0 - PL) / (n + 1), stp, { cast: false }); };
    stair(40.6, 43.2, 125.4, 3, 0.6); stair(97.0, 99.6, 125.4, 3, 0.6);
    B(P, 108.5, 111.7, 123.2, 124.6, GR, 0.0, stp, { cast: false }); stair(108.5, 111.7, 124.6, 3, 0.5);
  }
  // mosque gardens and courtyard
  const gardL = [[45.4, 154.3], [67.3, 154.3], [59.2, 170.1], [59.2, 175], [45.4, 174.6]], gardR = [[80.4, 154.3], [91.7, 154.3], [91.7, 174.9], [70.9, 174.9]];
  F(out.site, gardL, GR + 0.14, C.grass); F(out.site, gardR, GR + 0.14, C.grass);
  F(g0, [[44.6, 153.4], [92.6, 153.4], [92.6, 175.8], [44.6, 175.8]], GR + 0.1, C.paver); kerbPath(g0, [[44.6, 153.4], [92.6, 153.4], [92.6, 175.8], [44.6, 175.8]], true);
  // parking bays
  const pline = (x0, x1, y) => B(g0, x0, x1, y - 0.06, y + 0.06, GR + 0.005, GR + 0.02, C.line, { cast: false });
  for (let k = 0; k <= 7; k++) { pline(27.6, 32.2, 155.0 + k * 2.6); pline(39.2, 44.2, 155.0 + k * 2.6); }
  for (let k = 0; k <= 4; k++) { pline(27.6, 32.2, 183.2 + k * 2.6); pline(38.4, 43.2, 183.2 + k * 2.6); }
  B(g0, 26.4, 27.6, 153.4, 175, GR, GR + 0.16, C.concrete); F(out.site, [[26.6, 153.6], [27.4, 153.6], [27.4, 174.8], [26.6, 174.8]], GR + 0.17, C.grassDk); kerbPath(g0, [[26.4, 153.4], [27.6, 153.4], [27.6, 175], [26.4, 175]], true);
  // lane markings: cross roads, the east service road (two lanes) and the north truck road
  const dash = [];
  for (let x = 12; x < 154; x += 6) { dash.push([x + 1.5, 178.7, 3, 0.18, GR + 0.005, GR + 0.025]); dash.push([x + 1.5, 147.1, 3, 0.18, GR + 0.005, GR + 0.025]); }
  for (let x = 22; x < 128; x += 6) dash.push([x + 1.5, -6.6, 3, 0.18, GR + 0.005, GR + 0.025]);
  [121.5, 135.0].forEach(x => { for (let y = -10; y < 197; y += 6) { if ((y > 139 && y < 154) || (y > 174 && y < 182)) continue; dash.push([x, y + 1.5, 0.16, 3, GR + 0.005, GR + 0.025]); } });
  IB(g0, C.line, dash, false);
  // speed humps (yellow / black) at the main gate and on the east road
  RB(g0, 117.25, 199.6, 6.0, 0.9, 0, GR, GR + 0.07, C.curb, { cast: false }); RB(g0, 121.3, 131.5, 11.6, 0.9, 0, GR, GR + 0.07, C.curb, { cast: false });
  // east road medians and the parking island (paver infill, painted kerbs) from the key plan
  island(g0, [128.15, 16.2], [128.15, 54.2], 1.7); island(g0, [128.15, 75.8], [128.15, 123.7], 1.7); island(g0, [142.1, 5.9], [142.1, 24.2], 1.8); island(g0, [142.25, 132.8], [142.25, 151.5], 1.6, C.grassDk);

  /* ---------- trees ---------- */
  const palms = [], trees = [], shrubs = [];
  for (let y = 4; y <= 206; y += 4.8) palms.push([3.3, y, 6 + rnd() * 1.5]);
  [[21.5, 125.5], [118, 125.5]].forEach(p => palms.push([p[0], p[1], 7]));
  [[63.8, 156.1], [62.3, 159], [60.1, 161.2], [58.2, 163.8], [56.4, 166.2], [54.9, 170.8], [52, 173.2], [87.7, 156], [85.2, 157.6], [83.3, 159.7], [81.6, 162.8], [79.3, 165.8], [77.2, 168.5], [75.3, 171.4], [73.3, 173.4]].forEach(p => palms.push([p[0], p[1], 5.5 + rnd() * 1.2]));
  [[23.9, 125.3, 1.1], [114.7, 125.6, 1.1],
    [48, 158, 1.6], [51, 163, 1.5], [47.5, 168.5, 1.7], [53.5, 157.6, 1.4], [89.6, 168, 1.6], [88, 172.5, 1.5], [90, 160.5, 1.4]].forEach(p => trees.push(p));
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if (((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c; } return c; };
  [gardL, gardR].forEach(P => { let n = 0; while (n < 26) { const x = 44 + rnd() * 50, y = 153 + rnd() * 23; if (inPoly(x, y, P)) { shrubs.push([x, y, 0.35 + rnd() * 0.35]); n++; } } });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const inst = (geo, mat, n, fn, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { fn(i); m.setMatrixAt(i, M4); } m.castShadow = cast !== false; m.receiveShadow = true; out.site.add(m); return m; };
  inst(new THREE.CylinderGeometry(0.15, 0.24, 1, 7), C.trunk, palms.length, i => { const p = palms[i]; M4.compose(V.set(X(p[0]), GR + p[2] / 2, Z(p[1])), Q.identity(), SV.set(1, p[2], 1)); });
  const fr = new THREE.ConeGeometry(0.42, 3.4, 4); fr.translate(0, 1.7, 0); fr.scale(1, 1, 0.22);
  inst(fr, C.palm, palms.length * 9, i => { const p = palms[(i / 9) | 0], k = i % 9, a = k / 9 * Math.PI * 2 + p[0], down = k === 8 ? -1.2 : 0.35 + (k % 2) * 0.25;
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(down), k === 8 ? 1 : -Math.sin(down) + 0.05, Math.sin(a) * Math.cos(down)).normalize(); Q.setFromUnitVectors(UP, dir); M4.compose(V.set(X(p[0]), GR + p[2], Z(p[1])), Q, SV.set(1, k === 8 ? 0.4 : 1, 1)); });
  inst(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), C.trunk, trees.length, i => { const p = trees[i]; M4.compose(V.set(X(p[0]), GR + p[2] * 0.8, Z(p[1])), Q.identity(), SV.set(1, p[2] * 1.6, 1)); });
  const crown = new THREE.IcosahedronGeometry(1, 1);
  inst(crown, C.tree, trees.length, i => { const p = trees[i]; M4.compose(V.set(X(p[0]), GR + p[2] * 2.1, Z(p[1])), Q.identity(), SV.set(p[2], p[2] * 0.9, p[2])); });
  inst(crown, C.shrub, shrubs.length, i => { const p = shrubs[i]; M4.compose(V.set(X(p[0]), GR + 0.14 + p[2] * 0.7, Z(p[1])), Q.identity(), SV.set(p[2], p[2] * 0.8, p[2])); });

  /* ---------- vehicles ---------- */
  const carCols = ['#F5F5F4', '#C9CED6', '#1F2937', '#9F1D20', '#E5E7EB', '#1E3A5F', '#F5F5F4', '#6B7280'];
  const car = (sx, sy, ang, ci) => { const col = M(carCols[ci % carCols.length], null, 0, { shininess: 70 }, true);
    RB(out.site, sx, sy, 4.5, 1.85, ang, GR + 0.3, GR + 1.05, col); const a = ang * Math.PI / 180; RB(out.site, sx - Math.cos(a) * 0.3, sy - Math.sin(a) * 0.3, 2.4, 1.65, ang, GR + 1.05, GR + 1.55, C.glassDk);
    RB(out.site, sx, sy, 4.3, 1.9, ang, GR, GR + 0.32, C.seal, { cast: false }); };
  [[30.0, 157.6, 0], [30.0, 160.2, 0], [30.0, 165.4, 0], [30.0, 170.6, 0], [41.7, 157.6, 0], [41.7, 162.8, 0], [41.7, 170.6, 0], [30.0, 186.0, 0], [40.6, 188.4, 0], [67.0, 177.2, 0], [99.5, 180.8, 180], [40.6, 180.5, 0]].forEach((c, i) => car(c[0], c[1], c[2], i));
  [].forEach((x, i) => { B(out.site, x - 1.25, x + 1.25, 4.6, 14.7, GR + 1.1, GR + 4.0, M('#F3F4F6')); B(out.site, x - 1.27, x + 1.27, 6, 13.5, GR + 2.2, GR + 2.6, M(['#B91C1C', '#1D4ED8', '#047857'][i]));
    B(out.site, x - 1.25, x + 1.25, 1.5, 4.4, GR + 0.6, GR + 3.2, M(['#E5E7EB', '#D1D5DB', '#F9FAFB'][i])); B(out.site, x - 1.1, x + 1.1, 1.4, 1.5, GR + 1.9, GR + 2.9, C.glassDk); B(out.site, x - 1.2, x + 1.2, 1.5, 14.5, GR, GR + 1.0, C.seal, { cast: false }); });

  /* ================= MAIN FACTORY BUILDING ================= */
  const S = out.shell, x0 = 26.75, x1 = 112.75, y0 = 15.0, y1 = 123.2, t = 0.45, xr = (x0 + x1) / 2, He = 7.5, Hr = 11.1, Hc = 4.1, FFZ = 4.1;
  // levels above the factory FFL (= road +0.90), from the architectural + shop-drawing elevations: band and first floor +4.10 (road +5.00),
  // eave +7.50 (road +8.40), ridge +11.10 (road +12.00); utility buildings keep their road-based levels (GR + …)
  const gable = h => [[x0, h], [x1, h], [x1, He], [xr, Hr], [x0, He]];
  const plinth = M('#A9A69E', 'plaster', 2), acp = M('#C4C9CE', 'vpanel', [1.3, 1]), bronze = M('#8B7457', 'plaster', 3);
  // east wall: beige plaster base + white panels above; west wall (site photos): white panels down to a 0.6 m concrete plinth, beige only where the
  // south dock base wraps the corner
  [[x0, x0 + t], [x1 - t, x1]].forEach((w, i) => { const yb = 121.0;
    if (i === 0) { B(S, w[0], w[1], y0, yb, GR, GR + 0.6, plinth, { occ: 1 }); B(S, w[0], w[1], y0, yb, GR + 0.6, He, C.clad, { occ: 1 }); B(S, w[0], w[1], yb, y1, GR, Hc, C.plaster, { occ: 1 }); B(S, w[0], w[1], yb, y1, Hc, He, C.clad, { occ: 1 }); }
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
  [x0 - ov, x1 + ov].forEach(x => B(R, x - 0.18, x + 0.18, y0 - ov, y1 + ov, He - 0.25, He + 0.02, C.steel));
  ceilRect(x0, x1, y0, y1, He - 0.3);
  XW(xr, 123.22, x1 - x0, 0); out.xw[out.xw.length - 1][3] = 10; XW(xr, 15.22, x1 - x0, 0); XW(26.97, (y0 + y1) / 2, y1 - y0, 90); XW(112.52, (y0 + y1) / 2, y1 - y0, 90); out.xw.slice(-3).forEach(w => w[3] = 5);
  // north dock doors, seals, canopy, stairs, personnel doors
  B(S, 28.0, 45.2, 5.0, y0 - 0.6, GR, GR + 0.025, M('#B9B4AA', 'plaster', 4), { cast: false });
  const shN = M('#2D56A8', 'shutter', [1, 0.12]);   // NW dock end (site photos), from the corner: pink door + steel steps, roller shutter, 2 levellers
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
  { const pal = []; [[44.6, 12.3, 1.5], [45.9, 12.4, 1.8], [47.2, 12.3, 1.9], [48.5, 12.4, 1.7], [49.8, 12.3, 1.6], [51.1, 12.4, 1.2], [45.9, 11.2, 0.9], [49.8, 11.2, 0.7]].forEach(q => pal.push([q[0], q[1], 1.2, 1.0, GR, GR + q[2]]));
    IB(S, M('#2A2E33', 'pallet', [1.2, 0.15]), pal); IB(S, M('#2D56A8', 'pallet', [1.2, 0.15]), [[56.2, 12.6, 1.2, 1.0, GR, GR + 1.3], [55.4, 12.2, 0.9, 1.0, GR, GR + 1.0]]); IB(S, M('#E9EAE6', 'pallet', [1.2, 0.12]), [[47.8, 11.0, 1.2, 1.0, GR, GR + 0.6], [49.1, 11.0, 1.2, 1.0, GR, GR + 0.6], [57.7, 12.6, 1.2, 1.0, GR, GR + 1.6]]); }
  // north yard: shade structure (8 columns) and the AHU pad behind the factory with AHU-09 / AHU-10
  { const rb = M('#7A5238'), cs = new THREE.Mesh(boxG(16.3, 0.05, 3.9), M('#C9CDD1', 'seam', [0.6, 0.6])); cs.position.set(X(82.25), GR + 5.0, Z(13.2)); cs.rotation.x = -0.09; put(S, cs);
    B(S, 74.1, 90.4, 11.33, 11.47, GR + 4.66, GR + 4.84, rb); const po = []; for (let k = 0; k <= 8; k++) { const x = 74.25 + k * 2.0; po.push([x, 11.55, 0.07, 0.07, GR + 2.75, GR + 4.7]); po.push([x, 14.75, 0.07, 0.07, GR + 2.75, GR + 5.3]); } IB(S, rb, po); }
  { const dk = M('#3B4046'), fas = M('#70767D', 'seam', [0.6, 0.6]);   // CCTV "Wall 11": white screen wall with a door, deck at +2.6 with a rail, a row of dark units, dark fascia
    B(S, 74.1, 90.4, 11.45, 11.65, GR, GR + 2.6, C.plaster); B(S, 75.2, 76.3, 11.39, 11.45, GR + 0.05, GR + 2.2, M('#4A5058'), { cast: false });
    B(S, 74.1, 90.4, 11.45, y0, GR + 2.6, GR + 2.75, C.concrete);
    const un = []; for (let x = 75.2; x < 89.8; x += 1.7) un.push([x, 12.9, 1.2, 1.0, GR + 2.75, GR + 3.85]); IB(S, dk, un);
    { const ld = []; for (let z = GR + 0.3; z < GR + 2.9; z += 0.3) ld.push([74.6, 11.32, 0.45, 0.03, z, z + 0.03]); ld.push([74.38, 11.32, 0.04, 0.04, GR, GR + 3.6], [74.82, 11.32, 0.04, 0.04, GR, GR + 3.6]); IB(S, C.steel, ld, false); }
  }
  B(S, 74.0, 91.2, 9.25, 9.45, GR, GR + 0.25, C.concrete, { cast: false }); B(S, 73.9, 74.1, 9.25, y0, GR, GR + 0.25, C.concrete, { cast: false });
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
    [[91.0, 91.5], [95.9, 96.4]].forEach(c => B(S, c[0], c[1], 9.3, 9.8, GR, DT - 0.3, pc, { occ: 1 }));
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
  // west façade: doors to the packing/stores corridor
  [[22.5, 24.0], [44.0, 45.5], [65.5, 67.0], [106.0, 107.5]].forEach(o => B(S, x0 - 0.06, x0, o[0], o[1], 0, 2.3, C.doorB, { cast: false }));
  B(S, x0 - 1.6, x0, 43.4, 46.1, GR, -0.02, C.concrete); for (let k = 1; k <= 3; k++) B(S, x0 - 1.6 - k * 0.3, x0 - 1.6 - (k - 1) * 0.3, 43.5, 46.0, GR, GR + 0.9 - k * 0.22, C.concrete);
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

  // ---- south (main) façade, from the main elevation ----
  const fy = y1, fd = 0.5, FT = He + 0.1, FP = FT + 0.5;   // façade parapet top +7.60, entrance frame +8.10
  // blocks: white vertical sandwich panels, square corners, light-grey aluminium composite band along the top (site photos)
  const bandB = FT - 1.15, EB = FT - 0.6;   // band bottom on the side blocks; entrance: curtain wall up to EB, raised grey band EB → FP
  const blk = (xa, xb, ha, hb) => { B(S, xa, xb, fy, fy + fd, ha, bandB, C.facade, { occ: 1 }); B(S, xa - 0.04, xb + 0.04, fy, fy + fd + 0.06, bandB, hb, acp, { occ: 1 }); };
  blk(27.8, 44.8, 3.9, FT); blk(45.5, 60.2, GR, FT); blk(80.0, 97.1, GR, FT); blk(97.9, 112.0, GR, FT);
  B(S, 26.6, 27.8, fy - 0.12, fy + fd + 0.06, GR, FT, acp, { occ: 1 }); B(S, 112.0, 112.9, fy - 0.12, fy + fd + 0.06, GR, FT, acp, { occ: 1 });   // grey corner trims
  // SW dispatch docks (photos): 2 levellers with black fabric shelters, a roller shutter, a blue double door with steps — no canopy
  { const shB = M('#2D56A8', 'shutter', [1, 0.12]);
    [29.4, 32.9].forEach(cx => { B(S, cx - 1.7, cx + 1.7, fy, fy + 0.5, -0.3, 3.5, C.seal); B(S, cx - 1.25, cx + 1.25, fy + 0.5, fy + 0.56, 0, 3.0, shB); B(S, cx - 1.05, cx + 1.05, fy + 0.56, fy + 0.62, -0.16, 0, C.steelB); });
    B(S, 35.2, 37.8, fy, fy + 0.06, 0, 3.2, shB, { cast: false }); B(S, 35.1, 37.9, fy, fy + 0.14, 3.2, 3.35, C.steelB);
    B(S, 40.0, 41.8, fy, fy + 0.06, 0.02, 2.4, C.doorB, { cast: false }); B(S, 40.88, 40.92, fy + 0.06, fy + 0.08, 0.02, 2.4, M('#1E3D7A'), { cast: false });
    [[0.9, GR, GR + 0.3], [0.6, GR + 0.3, GR + 0.6], [0.3, GR + 0.6, 0]].forEach(st => B(S, 39.7, 42.1, fy, fy + st[0], st[1], st[2], C.concrete)); }
  // entrance block: narrow bronze pilasters, glazed returns set at an angle, recessed blue curtain wall, raised grey band
  const ey = fy + 0.9;
  B(S, 60.2, 61.2, fy, ey, GR, FP, bronze, { occ: 1 }); B(S, 79.0, 80.0, fy, ey, GR, FP, bronze, { occ: 1 }); B(S, 61.2, 79.0, fy, ey, EB, FP, acp, { occ: 1 });
  B(S, 44.8, 45.5, fy, fy + fd + 0.12, GR, FT + 0.1, bronze, { occ: 1 }); B(S, 97.1, 97.9, fy, fy + fd + 0.12, GR, FT + 0.1, bronze, { occ: 1 });
  [[61.2, ey, 63.1, fy + 0.32], [77.1, fy + 0.32, 79.0, ey]].forEach(c => { const dx = c[2] - c[0], dy = c[3] - c[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI, cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2;
    RB(S, cx, cy, len, 0.1, ang, GR, EB, C.facade, { occ: 1 }); RB(S, cx, cy, len - 0.7, 0.16, ang, 0.4, EB - 1.2, C.glass); RB(S, cx, cy, len - 0.6, 0.12, ang, EB - 1.25, EB - 1.15, C.alum); });
  // blue reflective curtain wall with a light aluminium grid
  { const cw = 14.0, gl = new THREE.Mesh(new THREE.PlaneGeometry(cw, EB), C.glass); gl.position.set(X(70.1), EB / 2, Z(fy + 0.32)); S.add(gl);
    const mu = []; for (let k = 0; k <= 11; k++) mu.push([63.1 + k * cw / 11, fy + 0.33, 0.08, 0.16, 0, EB]); for (let k = 0; k <= 7; k++) { const h = k * EB / 7; mu.push([70.1, fy + 0.33, cw, 0.14, h - 0.04, h + 0.04]); }
    IB(S, C.alum, mu, false); }
  // company logo on the glass: مناف / manaf, the green bars mark and the full company name
  { const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 512; const g = sc.getContext('2d'); g.clearRect(0, 0, 1024, 512);
    g.fillStyle = '#FFFFFF'; g.textBaseline = 'alphabetic'; g.direction = 'rtl'; g.textAlign = 'right'; g.font = "bold 150px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText('مناف', 640, 170);
    g.direction = 'ltr'; g.textAlign = 'right'; g.font = "600 128px 'IBM Plex Sans',Arial,sans-serif"; g.fillText('manaf', 640, 300);
    g.fillStyle = '#7BC043'; [[680, 120], [716, 170], [752, 210], [788, 240], [824, 260], [860, 270]].forEach((b, i) => { g.beginPath(); g.moveTo(b[0], 300); g.lineTo(b[0] + 24, 300); g.lineTo(b[0] + 24, 300 - b[1] + 10); g.lineTo(b[0], 300 - b[1]); g.closePath(); g.fill(); });
    g.fillStyle = '#FFFFFF'; g.direction = 'rtl'; g.textAlign = 'center'; g.font = "bold 76px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText('شركة مناف الغذاء الصناعية', 512, 430);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 4.4), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); pm.position.set(X(68.6), 4.75, Z(fy + 0.43)); S.add(pm); }
  // blue-framed glass entrance doors

  // façade windows: two storeys of offices behind blocks B, C and D (aerial + night photos), doors
  const win = []; const W2 = (a, b, h0, h1) => win.push([(a + b) / 2, fy + fd + 0.03, b - a, 0.06, h0, h1]);
  [[46.4, 48.0], [49.4, 51.0], [52.4, 54.0], [55.4, 57.0], [58.0, 59.6]].forEach(o => W2(o[0], o[1], 4.8, 6.4));
  [[47.4, 49.0], [50.4, 52.0], [53.4, 55.0]].forEach(o => W2(o[0], o[1], 1.0, 2.5));
  [[81.2, 82.6], [83.4, 84.8], [85.6, 87.0], [87.8, 89.2], [90.0, 91.4], [92.2, 93.6], [94.4, 95.8]].forEach(o => W2(o[0], o[1], 4.8, 6.2));
  [[81.0, 85.0], [86.0, 90.0], [91.0, 94.2]].forEach(o => W2(o[0], o[1], 1.0, 2.2));
  [[98.2, 99.0], [101.9, 103.5], [105.8, 107.4], [109.4, 111.0]].forEach(o => W2(o[0], o[1], 4.8, 6.2)); W2(98.2, 99.0, 1.0, 2.5);
  IB(S, C.glassDk, win, false);
  IB(S, C.alum, win.map(w => [w[0], w[1] + 0.01, w[2] + 0.2, 0.04, w[4] - 0.12, w[4] - 0.02]), false);
  // glass doors on the front (all glazed, slim blue aluminium frames) at the entrances / exits of the safety drawing
  const gDoor = (xa, xb, yf, h) => { h = h || 2.4; const fr = 0.07, two = xb - xa > 1.3; B(S, xa, xb, yf, yf + 0.05, 0.02, h, C.glassDoor, { cast: false });
    IB(S, C.doorB, [[(xa + xb) / 2, yf + 0.06, xb - xa + 2 * fr, 0.07, h, h + fr], [(xa + xb) / 2, yf + 0.06, xb - xa + 2 * fr, 0.07, 0, fr], [xa - fr / 2, yf + 0.06, fr, 0.07, 0, h + fr], [xb + fr / 2, yf + 0.06, fr, 0.07, 0, h + fr]].concat(two ? [[(xa + xb) / 2, yf + 0.06, fr, 0.07, 0, h]] : []).concat([[(xa + xb) / 2 + (two ? -0.12 : (xb - xa) * 0.35), yf + 0.1, 0.03, 0.04, 0.9, 1.25]]), false); };
  gDoor(68.9, 71.3, fy + 0.43, 2.7); gDoor(63.5, 64.45, fy + 0.43, 2.5);   
  [[57.8, 58.8], [100.2, 101.2]].forEach(d => { B(S, d[0], d[1], fy + fd, fy + fd + 0.06, 0.02, 2.2, C.pinkD, { cast: false }); IB(S, C.pinkF, [[(d[0] + d[1]) / 2, fy + fd + 0.04, d[1] - d[0] + 0.12, 0.05, 2.2, 2.27], [d[0] - 0.03, fy + fd + 0.04, 0.06, 0.05, 0, 2.27], [d[1] + 0.03, fy + fd + 0.04, 0.06, 0.05, 0, 2.27]], false); B(S, d[1] - 0.22, d[1] - 0.12, fy + fd + 0.06, fy + fd + 0.12, 0.95, 1.0, C.steel, { cast: false }); });
  [[102.0, 103.6], [105.2, 108.0]].forEach(o => B(S, o[0], o[1], fy + fd, fy + fd + 0.05, 1.3, 2.2, C.louvreB, { cast: false }));   // block D east end (photos): two louvres, louvred double door
  B(S, 109.2, 111.3, fy + fd, fy + fd + 0.06, 0.02, 2.6, C.louvreB, { cast: false }); IB(S, C.doorB, [[110.25, fy + fd + 0.07, 2.25, 0.06, 2.6, 2.7], [109.15, fy + fd + 0.07, 0.08, 0.06, 0, 2.7], [111.35, fy + fd + 0.07, 0.08, 0.06, 0, 2.7], [110.25, fy + fd + 0.07, 0.05, 0.07, 0.02, 2.6]], false);
  B(S, x0, x1, fy, fy + 0.04, GR, GR + 0.35, C.base, { cast: false });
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

  /* ================= UTILITY BUILDINGS ================= */
  const Ut = out.site;
  const room = (xa, xb, ya, yb, h, mat, par) => { B(Ut, xa, xb, ya, yb, GR, GR + h, mat || C.util, { occ: 1 }); B(Ut, xa - 0.08, xb + 0.08, ya - 0.08, yb + 0.08, GR - 0.02, GR + 0.18, C.concrete, { cast: false });
    if (par) { const p = par; [[xa, xb, ya, ya + 0.25], [xa, xb, yb - 0.25, yb], [xa, xa + 0.25, ya, yb], [xb - 0.25, xb, ya, yb]].forEach(r => B(Ut, r[0], r[1], r[2], r[3], GR + h, GR + h + p, C.utilBand)); }
    rectXW(xa, xb, ya, yb); };
  const onFace = (face, a0, a1, h0, h1, mat, xa, xb, ya, yb) => { const e = 0.05;
    if (face === 'S') B(Ut, a0, a1, yb, yb + e, GR + h0, GR + h1, mat, { cast: false }); else if (face === 'N') B(Ut, a0, a1, ya - e, ya, GR + h0, GR + h1, mat, { cast: false });
    else if (face === 'E') B(Ut, xb, xb + e, a0, a1, GR + h0, GR + h1, mat, { cast: false }); else B(Ut, xa - e, xa, a0, a1, GR + h0, GR + h1, mat, { cast: false }); };
  // Boiler room — roof slab +6.85, parapet to +8.10, big louvred doors both sides, flue + ladder on the east side
  { const xa = 95.0, xb = 112.5, ya = 162.4, yb = 173.1; room(xa, xb, ya, yb, 6.85, C.util, 1.25); ceilRect(xa, xb, ya, yb, GR + 6.65);
    ['S', 'N'].forEach(f => { [[95.6, 100.7], [101.6, 106.8]].forEach(d => { onFace(f, d[0], d[1], 0.15, 3.6, C.louvreB, xa, xb, ya, yb); onFace(f, d[0], d[1], 3.9, 6.5, C.louvreB, xa, xb, ya, yb); }); });
    onFace('S', 109.4, 110.6, 0.15, 2.3, C.doorB, xa, xb, ya, yb); onFace('E', 166.5, 168.5, 3.6, 4.6, C.glassDk, xa, xb, ya, yb);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9.0, 14), C.steel); fl.position.set(X(113.0), GR + 4.5, Z(164.2)); put(Ut, fl);
    const bend = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.28, 10, 16, Math.PI), C.steel); bend.position.set(X(112.58), GR + 9.0, Z(164.2)); put(Ut, bend);
    [112.56, 112.56].forEach((x, i) => B(Ut, x, x + 0.05, 169.4 + i * 0.6, 169.46 + i * 0.6, GR + 0.3, GR + 8.1, C.steel)); for (let h = 0.6; h < 8; h += 0.35) B(Ut, 112.56, 112.62, 169.4, 170.06, GR + h, GR + h + 0.04, C.steel);
    { const ss = M('#C9CDD2', null, 0, { shininess: 90 }, true), cap = M('#2E3238'); [[98.2, 164.6], [104.2, 164.6]].forEach(c => { pipeV(Ut, c[0], c[1], GR + 6.85, GR + 9.0, 0.45, ss); B(Ut, c[0] - 0.55, c[0] + 0.55, c[1] - 0.55, c[1] + 0.55, GR + 6.85, GR + 7.05, C.concrete);
        const cn = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.38, 20, 1, true), cap); cn.position.set(X(c[0]), GR + 9.55, Z(c[1])); put(Ut, cn); [0, 2.1, 4.2].forEach(a => B(Ut, c[0] + Math.cos(a) * 0.42 - 0.02, c[0] + Math.cos(a) * 0.42 + 0.02, c[1] + Math.sin(a) * 0.42 - 0.02, c[1] + Math.sin(a) * 0.42 + 0.02, GR + 9.0, GR + 9.4, cap)); }); }
    { const rust = M('#BE925E', 'plaster', 2); ['S', 'N'].forEach(f => onFace(f, 95.5, 106.9, 3.6, 3.9, rust, xa, xb, ya, yb)); }
    [[97.0, 5.6], [99.6, 5.0], [103.6, 5.0], [105.4, 5.5]].forEach(q => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 10), M('#6B4A35')); c.rotation.x = Math.PI / 2; c.position.set(X(q[0]), GR + q[1], Z(yb + 0.4)); put(Ut, c); });
    B(Ut, 103.0, 103.3, yb + 0.05, yb + 0.07, GR + 2.0, GR + 2.3, M('#C9A43A'), { cast: false });
    for (let h = 2.6; h < 8.1; h += 0.75) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 6, 20, Math.PI), C.steel); r.rotation.x = Math.PI / 2; r.rotation.z = -Math.PI / 2; r.position.set(X(112.62), GR + h, Z(169.73)); Ut.add(r); }
    [[164.2, 165.3, 1.4, 2.6], [166.4, 167.5, 1.4, 2.6], [168.6, 169.7, 1.4, 2.6], [165.5, 166.6, 4.4, 5.5], [167.6, 168.7, 4.4, 5.5]].forEach(w => { onFace('W', w[0], w[1], w[2], w[3], C.glassDk, xa, xb, ya, yb); onFace('W', w[0] - 0.06, w[1] + 0.06, w[2] - 0.06, w[2], C.doorB, xa, xb, ya, yb); });
    onFace('E', 164.0, 165.0, 6.0, 6.6, M('#E8EAEC', 'louvre', [1, 0.12]), xa, xb, ya, yb);
    label('غرفة الغلايات', 103.7, 167.7, GR + 11.4, 13); }
  // Fuel tank room — mono-pitch roof +6.30 → +6.80, high-level louvres
  { const xa = 101.2, xb = 112.7, ya = 154.6, yb = 160.4; room(xa, xb, ya, yb, 6.3, C.util); ceilRect(xa, xb, ya, yb, GR + 6.1);
    EW(Ut, poly([[xa, GR + 6.3], [xb, GR + 6.3], [xb, GR + 6.8]]), ya, yb, C.util); const rf = new THREE.Mesh(boxG(Math.hypot(xb - xa + 0.8, 0.5), 0.15, yb - ya + 0.8), C.roof); rf.position.set(X((xa + xb) / 2), GR + 6.62, Z((ya + yb) / 2)); rf.rotation.z = Math.atan(0.5 / (xb - xa)); put(Ut, rf);
    ['N', 'S'].forEach(f => [[103.6, 106.0], [108.0, 110.4]].forEach(d => onFace(f, d[0], d[1], 4.6, 5.4, C.louvreB, xa, xb, ya, yb))); onFace('W', 156.0, 158.6, 0.15, 3.0, C.louvreB, xa, xb, ya, yb);
    { const dr = [M('#2F5FA8'), M('#2A2D31'), M('#2F5FA8'), M('#5A4A3A')]; [[100.5, 154.9], [100.4, 155.9], [100.6, 159.2], [100.5, 160.1]].forEach((d, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16), dr[i]); c.position.set(X(d[0]), GR + 0.45, Z(d[1])); put(Ut, c); }); }
    label('غرفة خزان الوقود', 107, 157.5, GR + 9.6, 13); }
  // Generator room — top of beam +6.20, pilasters, intake/exhaust louvres both long sides
  { const xa = 79.0, xb = 105.6, ya = 184.0, yb = 197.1; room(xa, xb, ya, yb, 6.0, C.util, 0.4); ceilRect(xa, xb, ya, yb, GR + 5.8);
    [79.05, 84.4, 89.6, 94.9, 100.2, 105.4].forEach(x => B(Ut, x - 0.3, x + 0.3, ya - 0.25, ya, GR, GR + 6.4, C.utilBand));
    [[84.9, 86.5], [87.5, 89.1], [90.3, 91.9], [92.9, 94.5], [95.6, 97.2], [98.1, 99.7]].forEach(d => onFace('N', d[0], d[1], 0.6, 3.6, C.louvreB, xa, xb, ya, yb)); onFace('N', 100.6, 102.6, 0.15, 2.4, C.louvreB, xa, xb, ya, yb);
    for (let k = 0; k < 7; k++) { const a = 84.0 + k * 2.2; onFace('S', a, a + 1.3, 0.45, 4.4, C.louvreB, xa, xb, ya, yb); onFace('S', a - 0.06, a + 1.36, 4.4, 4.75, C.doorB, xa, xb, ya, yb); }
    onFace('S', 80.9, 83.0, 0.95, 3.6, C.louvreB, xa, xb, ya, yb); onFace('S', 80.8, 83.1, 3.6, 3.75, C.doorB, xa, xb, ya, yb); onFace('S', 81.93, 81.97, 0.95, 3.6, M('#1E3D7A'), xa, xb, ya, yb);
    onFace('W', 192.4, 194.6, 3.3, 5.9, C.louvreB, xa, xb, ya, yb); onFace('W', 194.9, 196.1, 0.5, 4.7, C.louvreB, xa, xb, ya, yb);
    [[0.6, 0.0, 0.25], [0.9, 0.25, 0.5], [1.2, 0.5, 0.75], [1.5, 0.75, 0.95]].forEach(st => B(Ut, 80.6, 83.3, yb, yb + st[0], GR + st[1], GR + st[2], C.graniteL));
    for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.85, 14), M('#A8A39A', 'plaster', 2)); c.rotation.x = Math.PI / 2; c.position.set(X(80.4 + k * 1.3), GR + 4.3 + k * 0.28, Z(yb + 0.42)); put(Ut, c); }
    onFace('S', 87.0, 87.7, 4.9, 5.5, M('#E8EAEC', 'louvre', [1, 0.12]), xa, xb, ya, yb); B(Ut, 90.2, 90.5, yb + 0.05, yb + 0.25, GR + 5.0, GR + 5.2, C.lamp);
    onFace('N', 81.0, 82.8, 0.15, 2.3, C.doorB, xa, xb, ya, yb); [[85.3, 86.1]].forEach(d => onFace('N', d[0], d[1], 4.7, 5.5, C.louvreB, xa, xb, ya, yb));
    
    [[81.6, 3.9], [83.4, 3.9]].forEach(a => B(Ut, a[0] - 0.42, a[0] + 0.42, ya - 0.32, ya, GR + a[1], GR + a[1] + 0.6, C.white)); [80.6, 103.8].forEach(x => onFace('N', x - 0.35, x + 0.35, 4.4, 5.1, C.glassDk, xa, xb, ya, yb));
    label('غرفة المولدات', 92.3, 190.5, GR + 9.4, 13); }
  // Diesel tanks room — mono-pitch +6.30 → +7.30
  { const xa = 107.7, xb = 114.3, ya = 183.7, yb = 198.6; room(xa, xb, ya, yb, 6.3, C.util); ceilRect(xa, xb, ya, yb, GR + 6.1);
    EW(Ut, poly([[xa, GR + 6.3], [xb, GR + 6.3], [xb, GR + 7.3]]), ya, yb, C.util); const rf = new THREE.Mesh(boxG(Math.hypot(xb - xa + 0.8, 1.0), 0.15, yb - ya + 0.8), C.roof); rf.position.set(X((xa + xb) / 2), GR + 6.88, Z((ya + yb) / 2)); rf.rotation.z = Math.atan(1.0 / (xb - xa)); put(Ut, rf);
    onFace('N', 108.4, 110.8, 0.15, 3.0, C.louvreB, xa, xb, ya, yb); ['W', 'E'].forEach(f => [[186, 189], [192, 195]].forEach(d => onFace(f, d[0], d[1], 4.6, 5.4, C.louvreB, xa, xb, ya, yb)));
    [[185.2, 190.6], [191.2, 196.6]].forEach(d => { onFace('E', d[0], d[1], 0.1, 3.4, C.louvreB, xa, xb, ya, yb); onFace('E', d[0] - 0.08, d[1] + 0.08, 3.4, 3.5, C.doorB, xa, xb, ya, yb); [0.25, 0.5, 0.75].forEach(f => onFace('E', d[0] + (d[1] - d[0]) * f - 0.02, d[0] + (d[1] - d[0]) * f + 0.02, 0.1, 3.4, M('#1E3D7A'), xa, xb, ya, yb)); });
    B(Ut, xb, xb + 3.0, 184.8, 197.0, GR - 0.02, GR + 0.03, C.concrete, { cast: false });
    [[197.5, 3.5], [198.2, 3.5]].forEach(u => B(Ut, xb + 0.05, xb + 0.37, u[0] - 0.38, u[0] + 0.38, GR + u[1], GR + u[1] + 0.6, M('#F2F3F1')));
    [[108.4, 109.3], [110.8, 111.7]].forEach(w => onFace('N', w[0], w[1], 4.4, 5.3, M('#E8EAEC', 'louvre', [1, 0.12]), xa, xb, ya, yb));
    { const lx = 113.0, ly = ya - 0.25, P = []; for (let h = 0.4; h < 6.9; h += 0.3) P.push([lx, ly, 0.45, 0.03, GR + h, GR + h + 0.03]); P.push([lx - 0.22, ly, 0.04, 0.05, GR + 0.2, GR + 7.3], [lx + 0.22, ly, 0.04, 0.05, GR + 0.2, GR + 7.3]); IB(Ut, C.steel, P, false);
      for (let h = 2.6; h < 7.2; h += 0.75) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 6, 20, Math.PI), C.steel); r.rotation.x = Math.PI / 2; r.position.set(X(lx), GR + h, Z(ly)); Ut.add(r); } }
    label('غرفة خزانات الديزل', 111, 191, GR + 10.0, 14); }
  // Water tank (concrete, manholes + vents on top, guard rail) + pump room with stair to the tank roof
  { const ta = [44.9, 68.6, 184.0, 202.1], pr = [68.6, 74.7, 184.0, 202.1];
    onFace('S', 69.3, 71.5, 0.15, 2.45, C.louvreB, pr[0], pr[1], pr[2], pr[3]); onFace('S', 69.2, 71.6, 2.45, 2.55, C.doorB, pr[0], pr[1], pr[2], pr[3]); onFace('S', 70.38, 70.42, 0.15, 2.45, M('#1E3D7A'), pr[0], pr[1], pr[2], pr[3]);
    [[69.0, 70.3], [71.0, 72.3]].forEach(w => { onFace('S', w[0], w[1], 2.95, 3.5, C.glassDk, pr[0], pr[1], pr[2], pr[3]); onFace('S', w[0] - 0.06, w[1] + 0.06, 2.88, 2.95, C.doorB, pr[0], pr[1], pr[2], pr[3]); });
    B(Ut, 69.0, 71.8, pr[3], pr[3] + 1.0, GR, GR + 0.15, C.concrete); B(Ut, 72.4, 72.95, pr[3] + 0.15, pr[3] + 0.7, GR, GR + 0.95, M('#E4C21E'));
    // the tank is below grade: only a low concrete roof with a dark membrane, painted kerb, manholes and vents shows (site photos)
    B(Ut, ta[0], ta[1], ta[2], ta[3], GR, GR + 0.9, C.concrete, { occ: 1 }); F(Ut, [[ta[0] + 0.25, ta[2] + 0.25], [ta[1], ta[2] + 0.25], [ta[1], ta[3] - 0.25], [ta[0] + 0.25, ta[3] - 0.25]], GR + 0.91, C.membrane); rectXW(ta[0], ta[1], ta[2], ta[3]);
    [[ta[0], ta[2]], [ta[1], ta[2]], [ta[1], ta[3]], [ta[0], ta[3]]].forEach((p, i, A) => { const q = A[(i + 1) % 4]; RB(Ut, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.26, 0.26, Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, GR + 0.7, GR + 1.0, C.curb, { cast: false }); });
    [[50.9, 188.4], [62.7, 188.4], [50.9, 197.7], [62.7, 197.7]].forEach(p => B(Ut, p[0] - 0.5, p[0] + 0.5, p[1] - 0.5, p[1] + 0.5, GR + 0.91, GR + 1.05, C.steel));
    { const vr = M('#A32B2B', null, 0, { shininess: 40 }, true); [[47.6, 186.6], [53.4, 186.6], [59.2, 186.6], [65.4, 186.6], [47.6, 199.6], [53.4, 199.6], [59.2, 199.6], [65.4, 199.6]].forEach(v => { pipeV(Ut, v[0], v[1], GR + 0.9, GR + 2.1, 0.1, vr);
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.1, 8, 14, Math.PI), vr); t.position.set(X(v[0] + 0.22), GR + 2.1, Z(v[1])); put(Ut, t); pipeV(Ut, v[0] + 0.44, v[1], GR + 1.85, GR + 2.1, 0.1, vr); }); }
    B(Ut, ta[0] - 0.04, ta[1] + 0.04, ta[2] - 0.04, ta[3] + 0.04, GR, GR + 0.5, C.granite, { cast: false });
    room(pr[0], pr[1], pr[2], pr[3], 4.6, C.util, 0.4); ceilRect(pr[0], pr[1], pr[2], pr[3], GR + 4.4);
    onFace('E', 185.0, 187.0, 0.15, 2.6, C.louvreB, pr[0], pr[1], pr[2], pr[3]); [[190, 192.5], [196, 198.5]].forEach(d => onFace('E', d[0], d[1], 3.0, 3.9, C.louvreB, pr[0], pr[1], pr[2], pr[3]));
    onFace('N', 69.4, 71.4, 0.15, 2.4, C.doorB, pr[0], pr[1], pr[2], pr[3]);
    { const lx = 69.0, ly = pr[2] - 0.25, P = []; for (let h = 0.4; h < 4.8; h += 0.3) P.push([lx, ly, 0.45, 0.03, GR + h, GR + h + 0.03]); P.push([lx - 0.22, ly, 0.04, 0.05, GR + 0.2, GR + 5.6], [lx + 0.22, ly, 0.04, 0.05, GR + 0.2, GR + 5.6]); IB(Ut, C.steel, P, false);
      for (let h = 2.4; h < 5.5; h += 0.75) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 6, 20, Math.PI), C.steel); r.rotation.x = Math.PI / 2; r.position.set(X(lx), GR + h, Z(ly)); Ut.add(r); } }
    { const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 22), M('#F4F5F6', 'ribs', [0.2, 0.2])); wt.position.set(X(72.0), GR + 0.95, Z(pr[2] - 1.0)); put(Ut, wt); }
    onFace('N', 71.5, 73.6, 2.7, 3.3, C.glassDk, pr[0], pr[1], pr[2], pr[3]); onFace('N', 71.44, 73.66, 2.62, 2.7, C.doorB, pr[0], pr[1], pr[2], pr[3]);
    label('خزان المياه + غرفة المضخات', 61, 193, GR + 6.2, 20); }
  // Security rooms: sub room at the south-west gate (from the drawing) and its mirror — the main security room — at the south-east gate
  const tileR = M('#B5532F', 'tile', [0.09, 0.16]);
  const secRoom = (xa, xb, ya, yb, mir, gx0, gx1, gy, name, pg) => {
    room(xa, xb, ya, yb, 3.1, C.white); ceilRect(xa, xb, ya, yb, GR + 3.0); B(Ut, xa - 0.05, xb + 0.05, ya - 0.05, yb + 0.05, GR, GR + 0.45, M('#B7B2A8', 'plaster', 2), { cast: false });
    // clay-tile hip roof with eaves
    { const w = xb - xa + 1.0, d = yb - ya + 1.0, c = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), tileR); c.scale.set(w, 1.15, d); c.rotation.y = Math.PI / 4; c.position.set(X((xa + xb) / 2), GR + 3.1 + 0.575, Z((ya + yb) / 2));
      put(Ut, c); B(Ut, xa - 0.5, xb + 0.5, ya - 0.5, yb + 0.5, GR + 3.0, GR + 3.12, C.white); }
    onFace('N', xa + 0.6, xb - 0.6, 1.1, 2.3, C.glassDk, xa, xb, ya, yb); onFace(mir ? 'E' : 'W', ya + 0.6, yb - 1.6, 1.1, 2.1, C.glassDk, xa, xb, ya, yb); onFace(mir ? 'E' : 'W', yb - 1.4, yb - 0.4, 0.15, 2.2, C.doorB, xa, xb, ya, yb);
    { const fx = mir ? xb : xa, s0 = mir ? 1 : -1; B(Ut, Math.min(fx, fx + s0 * 0.45), Math.max(fx, fx + s0 * 0.45), ya + 1.0, ya + 1.66, GR + 0.75, GR + 1.25, M('#EEEFEA', 'louvre', [1, 0.2])); }
    // big sliding gate: blue frame with a large square grid, between pillars
    [gx0, gx1].forEach(x => B(Ut, x - 0.3, x + 0.3, gy - 0.3, gy + 0.3, GR, GR + 2.9, C.white));
    { const L0 = gx0 + 0.3, L1 = gx1 - 0.3, wd = L1 - L0, gm = new THREE.Mesh(new THREE.PlaneGeometry(wd, 2.3), C.gridB), uv = gm.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wd, uv.getY(i) * 2.3);
      gm.position.set(X((L0 + L1) / 2), GR + 1.35, Z(gy)); Ut.add(gm); IB(Ut, C.steelB, [[(L0 + L1) / 2, gy, wd, 0.1, GR + 0.15, GR + 0.3], [(L0 + L1) / 2, gy, wd, 0.1, GR + 2.4, GR + 2.6], [L0 + 0.05, gy, 0.12, 0.12, GR + 0.15, GR + 2.6], [L1 - 0.05, gy, 0.12, 0.12, GR + 0.15, GR + 2.6], [(L0 + L1) / 2, gy, 0.14, 0.12, GR + 0.15, GR + 2.6]]); }
    // pedestrian gate (blue bars) between the room and the vehicle gate
    if (pg) { const a = pg[0], b = pg[1], yy = yS((a + b) / 2), br = []; for (let x = a + 0.12; x < b - 0.05; x += 0.14) br.push([x, yy, 0.03, 0.03, GR + 0.1, GR + 2.2]); IB(Ut, C.steelB, br.concat([[(a + b) / 2, yy, b - a, 0.06, GR + 2.15, GR + 2.25], [(a + b) / 2, yy, b - a, 0.06, GR + 0.1, GR + 0.2]]), false); }
    const by = gy - 2.6, bx = mir ? xb + 0.4 : xa - 0.4; B(Ut, bx - 0.2, bx + 0.2, by - 0.2, by + 0.2, GR, GR + 1.1, M('#E98A64'));
    const bl = gx1 - gx0; for (let k = 0; k < 6; k++) { const x0b = mir ? bx + k * bl / 6 : bx - (k + 1) * bl / 6; B(Ut, x0b, x0b + bl / 6, by - 0.06, by + 0.06, GR + 0.95, GR + 1.07, k % 2 ? C.white : C.red, { cast: false }); }
    // visitor-policy board next to the barrier
    { const sc = document.createElement('canvas'); sc.width = 256; sc.height = 320; const g = sc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#C0272D'; g.font = "bold 20px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('سياسة استقبال الزائرين', 128, 70);
      g.fillStyle = '#7BC043'; [0, 1, 2, 3].forEach(i => g.fillRect(150 + i * 12, 40 - i * 6, 8, 14 + i * 6)); g.fillStyle = '#444'; for (let i = 0; i < 12; i++) g.fillRect(30, 95 + i * 17, 196, 3);
      const t = new THREE.CanvasTexture(sc); t.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), stdM({ map: t, side: THREE.DoubleSide }));
      const sx = mir ? xb + 1.4 : xa - 1.4; pm.position.set(X(sx), GR + 1.45, Z(ya - 0.6)); Ut.add(pm); B(Ut, sx - 0.12, sx + 0.12, ya - 0.66, ya - 0.54, GR, GR + 0.85, M('#2B2B2B')); }
    label(name, (xa + xb) / 2, (ya + yb) / 2, GR + 6.4, 10); };
  secRoom(24.4, 29.1, 206.1, 210.8, false, 17.0, 23.0, 210.8, 'غرفة الأمن الفرعية', [23.3, 24.4]);
  { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 1.7, 20), C.plastic); t.position.set(X(30.1), GR + 0.85, Z(207.4)); put(Ut, t); }
  secRoom(119.3, 124.0, 199.95, 204.65, false, 111.9, 117.9, 205.1, 'غرفة الأمن الرئيسية', [118.2, 119.3]);
  // devices drawn in the old room position follow the room (3D only, the map data is not touched)
  out.relocate = (sx, sy) => (sx > 107.9 && sx < 113.1 && sy > 200.4 && sy < 205.7) ? [119.3 + (112.85 - sx), sy - 0.75] : null;
  room(18.2, 21.7, 184.5, 189.8, 2.4, M('#A3AAB4', 'shutter', [1, 0.3])); ceilRect(18.2, 21.7, 184.5, 189.8, GR + 2.3);
  B(Ut, 33.4, 41.2, 197.9, 201.9, GR, GR + 1.1, C.concrete); F(Ut, [[33.8, 198.3], [40.8, 198.3], [40.8, 201.5], [33.8, 201.5]], GR + 1.11, C.membrane);
  [[33.4, 197.9], [41.2, 197.9], [41.2, 201.9], [33.4, 201.9]].forEach((p, i, A) => { const q = A[(i + 1) % 4]; beam(Ut, [p[0], p[1], GR + 1.65], [q[0], q[1], GR + 1.65], 0.05, 0.05, C.white); IB(Ut, C.white, [[p[0], p[1], 0.05, 0.05, GR + 1.1, GR + 1.65]], false); });
  /* ================= SITE DETAIL FROM THE CCTV VIEWS AND SITE PHOTOS ================= */
  const St = out.site, UPV = new THREE.Vector3(0, 1, 0);
  const cylAlong = (grp, a, b, h, r, mat, uvU, uvV) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.CylinderGeometry(r, r, len, 10, 1, true), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (uvU || 2), uv.getY(i) * len * (uvV || 1)); const m = new THREE.Mesh(g, mat);
    m.position.set(X((a[0] + b[0]) / 2), h, Z((a[1] + b[1]) / 2)); m.quaternion.setFromUnitVectors(UPV, new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()); grp.add(m); return m; };
  // ---- boundary wall: precast panels between H-posts, concertina razor wire on top, floodlights on the inner face ----
  const posts = [], arms = [], lamps = [], ctr = [78, 95];
  const wallSeg = (a, b, opt) => { const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 0.3) return; const ang = Math.atan2(dy, dx) * 180 / Math.PI, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    RB(St, mx, my, len, 0.22, ang, GR, GR + 3.0, C.precast); RB(St, mx, my, len, 0.3, ang, GR + 3.0, GR + 3.08, C.concrete, { cast: false });
    cylAlong(St, a, b, GR + 3.42, 0.3, C.razor, 2.2, 1);
    let nx = -dy / len, ny = dx / len; if (nx * (ctr[0] - mx) + ny * (ctr[1] - my) < 0) { nx = -nx; ny = -ny; }
    const n = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, y = a[1] + dy * i / n; posts.push([x, y, 0.34, 0.34, GR, GR + 3.12, ang]); arms.push([x - nx * 0.12, y - ny * 0.12, 0.05, 0.05, GR + 3.05, GR + 3.8, ang]); }
    if (!(opt && opt.nolamp)) for (let t = 9; t < len - 4; t += 18) { const x = a[0] + dx * t / len + nx * 0.32, y = a[1] + dy * t / len + ny * 0.32; lamps.push([x, y, 0.5, 0.28, GR + 2.75, GR + 3.0, ang]); } };
  const B0 = out.bnd; wallSeg(B0[0], B0[3]); wallSeg(B0[0], B0[1]); wallSeg(B0[1], B0[2]);
  [[-0.6, 16.7], [29.1, 111.6], [124.0, 156.3]].forEach(r => wallSeg([r[0], yS(r[0])], [r[1], yS(r[1])]));
  IB(St, C.precast, posts); IB(St, C.steel, arms, false); IB(St, C.lamp, lamps, false);
  // entrance sign on the outer face of the wall beside the main gate
  { const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 256; const g = sc.getContext('2d'); const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#F4F8EC'); gr.addColorStop(1, '#E3F0C8'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#1F6B35'; g.direction = 'rtl'; g.textAlign = 'right'; g.font = "bold 64px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.fillText('شركة مناف الغذاء الصناعية', 700, 100); g.direction = 'ltr'; g.font = "600 46px Arial,sans-serif"; g.fillText('Manaf Food Industrial Company', 700, 170);
    g.fillStyle = '#7BC043'; [[760, 70], [790, 100], [820, 125], [850, 140], [880, 150]].forEach(b => g.fillRect(b[0], 190 - b[1], 20, b[1])); g.fillStyle = '#1F6B35'; g.font = "bold 54px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textAlign = 'left'; g.fillText('مناف', 930, 120);
    const t = new THREE.CanvasTexture(sc); t.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), stdM({ map: t, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: 0.25 })); pm.position.set(X(100.5), GR + 2.0, Z(yS(100.5)) + 0.16); pm.rotation.y = Math.atan(-(204.5 - 210.4) / 94); St.add(pm); }

  // ---- street lighting (galvanised poles, single or double arm) ----
  const poleL = [], armL = [], headL = [], footL = [];
  const pole = (x, y, ang, dbl) => { footL.push([x, y, 0.55, 0.55, GR, GR + 0.35]); poleL.push([x, y, 0.2, 0.2, GR + 0.35, GR + 10.0]); (dbl ? [ang, ang + 180] : [ang]).forEach(a => { const r = a * Math.PI / 180, ex = x + Math.cos(r) * 1.6, ey = y + Math.sin(r) * 1.6;
    armL.push([x + Math.cos(r) * 0.8, y + Math.sin(r) * 0.8, 1.6, 0.08, GR + 9.85, GR + 9.95, a]); headL.push([ex, ey, 0.75, 0.32, GR + 9.72, GR + 9.9, a]); }); };
  for (let y = 18; y <= 118; y += 20) { pole(21.6, y, 180); pole(116.4, y, 0); }
  [20, 40, 86, 106].forEach(y => pole(128.15, y, 0, true));
  [52, 66, 100, 111].forEach(x => pole(x, 2.0, -90)); [24, 40, 60, 80, 100, 116, 134, 150].forEach(x => pole(x, 141.6, 90));
  [30, 50, 75, 100, 122, 140].forEach(x => pole(x, 176.8, 90)); [32, 88, 104, 136, 151].forEach(x => pole(x, 200.2, -90)); [128, 145].forEach(y => pole(144.2, y, 0)); [-8.5].forEach(y => [20, 50, 80, 110, 136].forEach(x => pole(x, y, 90)));
  IB(St, C.concrete, footL); IB(St, C.pole, poleL); IB(St, C.pole, armL, false); IB(St, C.lamp, headL, false);

  // ---- parking shades (steel columns, truss beams, beige roof) ----
  const shade = (xa, xb, ya, yb, h) => { h = h || 3.0; const alongY = (yb - ya) > (xb - xa), cols = [], L0 = alongY ? ya : xa, L1 = alongY ? yb : xb, n = Math.max(1, Math.round((L1 - L0) / 5.5));
    for (let i = 0; i <= n; i++) { const t = L0 + (L1 - L0) * i / n; if (alongY) { cols.push([xa + 0.3, t, 0.18, 0.18, GR, GR + h]); cols.push([xb - 0.3, t, 0.18, 0.18, GR, GR + h + 0.35]); } else { cols.push([t, ya + 0.3, 0.18, 0.18, GR, GR + h]); cols.push([t, yb - 0.3, 0.18, 0.18, GR, GR + h + 0.35]); } }
    IB(St, C.steel, cols); const rf = new THREE.Mesh(boxG(alongY ? Math.hypot(xb - xa, 0.35) : xb - xa, 0.08, alongY ? yb - ya : Math.hypot(yb - ya, 0.35)), C.shadeR);
    rf.position.set(X((xa + xb) / 2), GR + h + 0.2, Z((ya + yb) / 2)); if (alongY) rf.rotation.z = -Math.atan(0.35 / (xb - xa)); else rf.rotation.x = Math.atan(0.35 / (yb - ya)); put(St, rf);
    if (alongY) { B(St, xa + 0.2, xa + 0.4, ya, yb, GR + h - 0.35, GR + h, C.white); B(St, xb - 0.4, xb - 0.2, ya, yb, GR + h, GR + h + 0.35, C.white); } else { B(St, xa, xb, ya + 0.2, ya + 0.4, GR + h - 0.35, GR + h, C.white); B(St, xa, xb, yb - 0.4, yb - 0.2, GR + h, GR + h + 0.35, C.white); } };
  shade(27.4, 32.4, 154.6, 175.4); shade(38.8, 44.6, 154.6, 175.4); shade(27.4, 32.4, 182.6, 196.0); shade(38.0, 43.6, 182.6, 196.0); shade(146.6, 155.8, 125.0, 158.6);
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

  // ---- LPG tanks on a concrete pad beside the main gate / main security room ----
  { const yellowP = M('#E3B21F'), G2 = new THREE.Group(); G2.position.x = 3.3; St.add(G2); B(G2, 121.8, 131.8, 197.3, 203.6, GR, GR + 0.15, C.concrete);
    [199.0, 201.8].forEach(cy => { const r = 0.95, hc = GR + 0.15 + 0.35 + r; const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 5.8, 24), C.tank); cyl.rotation.z = Math.PI / 2; cyl.position.set(X(127.1), hc, Z(cy)); put(G2, cyl);
      [124.2, 130.0].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12), C.tank); e.scale.set(0.55, 1, 1); e.position.set(X(x), hc, Z(cy)); put(G2, e); });
      [125.0, 129.2].forEach(x => B(G2, x - 0.25, x + 0.25, cy - 0.8, cy + 0.8, GR + 0.15, hc - 0.6, C.concrete));
      pipeV(G2, 125.4, cy, hc + r - 0.05, hc + r + 0.2, 0.22, C.tank); B(G2, 127.0, 127.5, cy - 0.18, cy + 0.18, hc + r - 0.05, hc + r + 0.22, C.white); B(G2, 127.6, 128.2, cy - r - 0.02, cy - r, hc - 0.1, hc + 0.3, C.red, { cast: false });
      pipeV(G2, 123.4, cy, GR + 0.5, hc + 0.3, 0.05, yellowP); pipeX(G2, 123.4, 124.0, cy, hc + 0.3, 0.05, yellowP); });
    pipeY(G2, 123.4, 198.9, 201.9, GR + 0.5, 0.06, yellowP); pipeX(G2, 122.4, 123.4, 200.4, GR + 0.5, 0.06, yellowP);
    IB(G2, C.steel, [[122.25, 199.9, 0.08, 0.08, GR + 0.15, GR + 2.1], [122.25, 200.9, 0.08, 0.08, GR + 0.15, GR + 2.1]]); B(G2, 122.05, 122.4, 199.8, 201.0, GR + 1.0, GR + 2.2, M('#BFC4CA'));
    label('خزانات الغاز', 130.2, 200.4, GR + 4.6, 10); }

  // ---- west side of the factory (site photos): AHU sets on a raised paved strip with white tubular cages and square duct risers turning into the wall,
  //      black condensing units, a refrigeration platform with an evaporative condenser, a canopy over the chillers with a round cooling tower ----
  { const ahuW = M('#E9ECF0', 'ribs', [1.15, 1.15]), ahuG = M('#C9CED4', 'ribs', [1.15, 1.15]), skm = M('#CFC6AE', 'ribs', [1.1, 1.1]), frm = M('#EEF0F1', null, 0, { shininess: 40 }, true),
      duct = M('#E2E4E6', 'ribs', [1.2, 1.2]), ductS = M('#C9CED3', null, 0, { shininess: 70 }, true), blk2 = M('#24282D'), blueR = M('#2F5FA8'), redC = M('#B23A30'), yel = M('#E3B21F');
    B(S, 22.4, x0, 34.0, 121.0, GR, GR + 0.15, C.concrete, { cast: false });                       // raised paved strip along the wall
    [GR + 0.75, GR + 1.05].forEach(h => pipeY(S, x0 - 0.22, 44.0, 120.5, h, 0.085, C.pipe));      // two insulated pipes on brackets along the base
    { const br = []; for (let y = 45; y < 120.5; y += 2.5) br.push([x0 - 0.15, y, 0.3, 0.05, GR + 0.6, GR + 1.15]); IB(S, C.steel, br, false); }
    const cage = (xa, xb, ya, yb, h) => { const P = []; [[xa, ya], [xa, yb], [xb, ya], [xb, yb]].forEach(c => P.push([c[0], c[1], 0.07, 0.07, GR + 0.15, h]));
      [GR + 1.1, h].forEach(z => P.push([xa, (ya + yb) / 2, 0.06, yb - ya, z - 0.03, z + 0.03], [xb, (ya + yb) / 2, 0.06, yb - ya, z - 0.03, z + 0.03], [(xa + xb) / 2, ya, xb - xa, 0.06, z - 0.03, z + 0.03], [(xa + xb) / 2, yb, xb - xa, 0.06, z - 0.03, z + 0.03])); IB(S, frm, P); };
    const riser = (y, h0, hU, w, mat) => { const m = mat || duct; B(S, 25.2, 26.55, y - w / 2, y + w / 2, h0, hU, m); B(S, 25.2, x0, y - w / 2 - 0.04, y + w / 2 + 0.04, hU - 0.1, hU + 0.75, m);
      const k = []; for (let z = h0 + 0.6; z < hU - 0.2; z += 0.6) k.push([25.875, y, 1.41, w + 0.06, z, z + 0.05]); IB(S, m, k, false); };
    const unit = (ya, yb, h, mat, frame) => { B(S, 23.2, 26.4, ya - 0.2, yb + 0.2, GR + 0.15, GR + 0.45, C.concrete); B(S, 23.4, 26.2, ya, yb, GR + 0.45, GR + h, mat || ahuG, { occ: 1 });
      B(S, 23.35, 23.4, ya + 0.3, yb - 0.3, GR + 0.6, GR + h - 0.25, C.louvre, { cast: false }); if (frame) cage(22.9, x0 - 0.1, ya - 0.5, yb + 0.5, GR + 3.1);
      out.equip.push({ x0: 23.4, x1: 26.2, y0: ya, y1: yb, h: GR + h }); rectXW(23.4, 26.2, ya, yb); };
    const cu = y => { B(S, 24.7, 25.9, y - 1.0, y + 1.0, GR + 0.15, GR + 0.75, M('#9A968E', 'plaster', 2)); B(S, 24.8, 25.8, y - 0.95, y + 0.95, GR + 0.75, GR + 2.05, blk2, { occ: 1 });
      [[-0.45, 1.1], [0.45, 1.1], [-0.45, 1.7], [0.45, 1.7]].forEach(f => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 16), M('#3A3F45')); d.rotation.z = Math.PI / 2; d.position.set(X(24.78), GR + f[1] + 0.05, Z(y + f[0])); S.add(d); });
      B(S, 26.5, 26.72, y + 1.3, y + 1.9, GR + 1.3, GR + 2.1, C.white); };
    // AHU-1 / AHU-2 (fire-alarm duct detectors are mounted on them)
    [[60.72, 'AHU-2'], [102.25, 'AHU-1']].forEach(a => { const c = a[0], ya = c - 2.4, yb = c + 2.4;
      B(S, 23.2, x0, ya - 0.3, yb + 0.3, GR, GR + 0.35, C.concrete); B(S, 23.5, 26.6, ya, yb, GR + 0.35, GR + 2.9, ahuW, { occ: 1 }); B(S, 23.45, 23.5, ya + 0.4, yb - 0.4, GR + 0.7, GR + 2.5, C.louvre, { cast: false });
      [c - 1.1, c + 1.1].forEach(y => riser(y, GR + 2.9, 5.6, 1.0, ductS)); cage(22.9, x0 - 0.1, ya - 0.45, yb + 0.45, GR + 3.6);
      { const yc = c - 1.1; ductDet(S, 'W', 25.2, yc, 3.41); cond(S, [[25.17, yc - 0.19, 3.41], [25.17, yc - 0.53, 3.41], [26.72, yc - 0.53, 3.41]]);
        out.mounts.push({ re: a[1] === 'AHU-1' ? /^AHU-0?1$/i : /^AHU-0?2$/i, cx: 25.0, cy: c, det: { x: 25.04, y: yc - 0.04, z: 3.4, s: 0.3 } }); }
      out.equip.push({ x0: 23.5, x1: 26.6, y0: ya, y1: yb, h: GR + 2.9 }); rectXW(23.5, 26.6, ya, yb); label(a[1], 24.5, c, GR + 5.2, 6); });
    // other AHU sets, south → north (photos)
    unit(110.6, 115.4, 2.0, ahuG, true); riser(113.0, GR + 2.0, 5.6, 0.9);
    unit(88.0, 92.8, 2.0, ahuG, true); riser(89.4, GR + 2.0, 5.6, 0.9); riser(91.4, GR + 2.0, 5.6, 0.9);
    cu(83.0); cu(69.0); cu(47.2);
    [[74.5, 79.0], [49.5, 54.0]].forEach(q => { unit(q[0], q[1], 2.4, skm, false); riser(q[0] + 1.2, GR + 2.4, 6.2, 1.1, ductS); riser(q[1] - 1.2, GR + 2.4, 6.2, 1.1, ductS); cage(22.9, x0 - 0.1, q[0] - 0.4, q[1] + 0.4, GR + 5.4); });
    // refrigeration platform: white steel deck with an evaporative condenser on top, blue compressor racks / receiver underneath, ladder
    { const xa = 21.9, xb = x0 - 0.1, ya = 35.0, yb = 43.0, hd = GR + 4.0, wst = M('#EEF0F1'), P = [];
      B(S, xa - 0.2, xb, ya - 0.2, yb + 0.2, GR, GR + 0.2, C.concrete);
      [[xa, ya], [xa, yb], [xa, (ya + yb) / 2], [xb, ya], [xb, yb], [xb, (ya + yb) / 2]].forEach(c => P.push([c[0], c[1], 0.22, 0.22, GR + 0.2, hd])); IB(S, wst, P);
      B(S, xa - 0.1, xb, ya - 0.1, yb + 0.1, hd - 0.3, hd, wst);
      const rl = []; for (let y = ya; y <= yb + 0.01; y += 1.47) rl.push([xa - 0.05, y, 0.05, 0.05, hd, hd + 1.05]); rl.push([xa - 0.05, (ya + yb) / 2, 0.05, yb - ya, hd + 1.0, hd + 1.05], [xa - 0.05, (ya + yb) / 2, 0.04, yb - ya, hd + 0.5, hd + 0.54]); IB(S, wst, rl, false);
      B(S, xa + 0.5, xb - 0.5, ya + 0.5, yb - 0.5, hd, hd + 1.3, C.louvre); B(S, xa + 0.45, xb - 0.45, ya + 0.45, yb - 0.45, hd + 1.3, hd + 3.0, M('#D9DDE1', 'panel', [1.2, 1.2]), { occ: 1 });
      pipeY(S, xa + 0.3, ya + 0.3, yb - 0.3, hd + 3.25, 0.06, yel); pipeV(S, xa + 0.3, yb - 0.3, GR + 0.2, hd + 3.25, 0.06, yel);
      pipeY(S, xa + 0.15, ya + 0.8, yb - 0.8, hd + 3.45, 0.08, redC); pipeV(S, xa + 0.15, ya + 0.8, GR + 1.5, hd + 3.45, 0.08, redC);
      B(S, xa + 1.2, xb - 0.6, ya + 0.6, ya + 3.4, GR + 0.2, GR + 1.7, blueR); const rc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 18), blueR); rc.position.set(X(xa + 1.6), GR + 1.3, Z(ya + 5.2)); put(S, rc);
      B(S, xb - 1.0, xb - 0.3, ya + 4.4, yb - 1.0, GR + 0.2, GR + 2.0, C.white); B(S, xa + 2.4, xb - 1.2, ya + 4.6, ya + 6.4, GR + 0.2, GR + 1.6, M('#D7DADD'));
      const lad = []; for (let z = GR + 0.5; z < hd; z += 0.3) lad.push([xa - 0.35, yb - 0.6, 0.04, 0.5, z, z + 0.03]); lad.push([xa - 0.35, yb - 0.85, 0.05, 0.05, GR + 0.2, hd + 1.0], [xa - 0.35, yb - 0.35, 0.05, 0.05, GR + 0.2, hd + 1.0]); IB(S, wst, lad, false); }
    // canopy (corrugated sheet on red columns) over the chillers: air-cooled chiller, process chillers, stainless tank, round FRP cooling tower, red door with steps
    { const xa = 21.9, ya = 23.2, yb = 33.6, hc = GR + 4.2, P = [];
      B(S, xa, x0, ya, yb, GR, GR + 0.2, C.concrete);
      [ya + 0.2, (ya * 2 + yb) / 3, (ya + yb * 2) / 3, yb - 0.2].forEach(y => P.push([xa + 0.2, y, 0.16, 0.16, GR + 0.2, hc - 0.3])); IB(S, redC, P);
      const rf = new THREE.Mesh(boxG(Math.hypot(x0 - xa, 0.6), 0.06, yb - ya + 0.4), M('#B9BEC4', 'seam', [0.6, 0.6])); rf.position.set(X((xa + x0) / 2), hc + 0.0, Z((ya + yb) / 2)); rf.rotation.z = -Math.atan(0.6 / (x0 - xa)); put(S, rf);
      B(S, xa, xa + 0.2, ya - 0.2, yb + 0.2, hc - 0.55, hc - 0.3, redC);
      B(S, 23.0, 25.2, ya + 0.5, ya + 3.6, GR + 0.2, GR + 2.0, M('#EEF0F2', 'louvre', [1, 0.18])); IB(S, blk2, [[24.1, ya + 1.0, 0.9, 0.9, GR + 2.0, GR + 2.1], [24.1, ya + 2.05, 0.9, 0.9, GR + 2.0, GR + 2.1], [24.1, ya + 3.1, 0.9, 0.9, GR + 2.0, GR + 2.1]], false);
      B(S, 23.2, 25.0, ya + 4.2, ya + 6.0, GR + 0.2, GR + 1.7, M('#BFC5CB')); B(S, 23.4, 24.8, ya + 6.3, ya + 7.0, GR + 0.2, GR + 1.9, M('#A9AFB6'));
      { const ct = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.12, 2.3, 24), M('#D8CFB8')); ct.position.set(X(24.1), GR + 1.45, Z(yb - 2.2)); put(S, ct); const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 0.3, 24), M('#CFC6AE')); tp.position.set(X(24.1), GR + 2.75, Z(yb - 2.2)); put(S, tp); }
      B(S, x0 - 0.06, x0, 33.75, 34.75, 0, 2.2, C.pinkD, { cast: false }); }
    // red door with concrete steps + rail between the canopy and the platform
    [[0.9, GR, GR + 0.3], [0.6, GR + 0.3, GR + 0.6], [0.3, GR + 0.6, 0]].forEach(st => B(S, x0 - st[0], x0, 33.65, 34.85, st[1], st[2], C.concrete));
  }

  // ---- external steel stairs (blue) to the red upper-level doors: north wall ×2 and the north-west corner ----
  const extStair = (alongX, w, nrm, b, t, hT) => { const dir = Math.sign(t - b), hb = GR, q0 = w + nrm * 0.1, q1 = w + nrm * 1.3, qm = (q0 + q1) / 2, P = (a, q, h) => alongX ? [a, q, h] : [q, a, h];
    [q0 + nrm * 0.05, q1 - nrm * 0.05].forEach(q => beam(S, P(b, q, hb + 0.1), P(t, q, hT - 0.05), 0.07, 0.24, C.steelB));
    const n = Math.round((hT - hb) / 0.19), tr = []; for (let k = 1; k < n; k++) { const f = k / n, a = b + (t - b) * f; tr.push(alongX ? [a, qm, 0.28, 1.15, hb + (hT - hb) * f - 0.04, hb + (hT - hb) * f] : [qm, a, 1.15, 0.28, hb + (hT - hb) * f - 0.04, hb + (hT - hb) * f]); } IB(S, M('#3C4C6B'), tr);
    const l0 = t, l1 = t + dir * 1.6; if (alongX) B(S, Math.min(l0, l1), Math.max(l0, l1), Math.min(q0, q1), Math.max(q0, q1), hT - 0.1, hT, C.steelB); else B(S, Math.min(q0, q1), Math.max(q0, q1), Math.min(l0, l1), Math.max(l0, l1), hT - 0.1, hT, C.steelB);
    [[l1, q1], [l0, q1], [b, q1]].forEach(p => { const pp = P(p[0], p[1], 0); IB(S, C.steelB, [[pp[0], pp[1], 0.1, 0.1, GR, p[0] === b ? GR + 1.0 : hT]]); });
    beam(S, P(b, q1, hb + 1.0), P(t, q1, hT + 1.0), 0.05, 0.05, C.steelB); beam(S, P(t, q1, hT + 1.0), P(l1, q1, hT + 1.0), 0.05, 0.05, C.steelB); beam(S, P(l1, q1, hT + 1.0), P(l1, q0, hT + 1.0), 0.05, 0.05, C.steelB);
    const dc = t + dir * 0.8; if (alongX) B(S, dc - 0.5, dc + 0.5, Math.min(w, w + nrm * 0.06), Math.max(w, w + nrm * 0.06), hT, hT + 2.2, C.pinkD, { cast: false }); else B(S, Math.min(w, w + nrm * 0.06), Math.max(w, w + nrm * 0.06), dc - 0.5, dc + 0.5, hT, hT + 2.2, C.red, { cast: false }); };
  swStair(true, y0, -1, 64.6, 69.0, 4.2, 1.4); swStair(true, y0, -1, 104.1, 109.5, 4.2, 1.4); extStair(false, x0, -1, 21.8, 17.0, 4.2);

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

  // ---- mountains around the site: rugged granite ridges (heightfields), dark brown as on the site photos ----
  { const mg = new THREE.Group(), rk = ['#8A7463', '#7F6A58', '#74604F'].map(c => M(c, 'rock', [22, 22], { vertexColors: true, rough: 0.95 }));
    for (let i = 0; i < 38; i++) { const a = i / 38 * Math.PI * 2 + (rnd() - .5) * 0.12, d = 270 + rnd() * 260 + (i % 3) * 40, Lr = 150 + rnd() * 140, Dr = 70 + rnd() * 60, Hr2 = 28 + rnd() * 62 + (i % 4 === 0 ? 30 : 0);
      const g = new THREE.PlaneGeometry(Lr, Dr, 96, 28); g.rotateX(-Math.PI / 2); const p = g.attributes.position, f = [rnd() * 9, rnd() * 9, rnd() * 9, rnd() * 9], uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * Lr, uv.getY(k) * Dr);
      for (let k = 0; k < p.count; k++) { const u = p.getX(k) / Lr, v = p.getZ(k) / Dr, env = Math.max(0, 1 - Math.pow(2 * Math.abs(v), 1.6)) * Math.max(0, 1 - Math.pow(2 * Math.abs(u), 6));
        const n = 0.5 * Math.sin(13 * u + f[0]) * Math.cos(7 * v + f[1]) + 0.3 * Math.sin(31 * u + f[2] + 5 * v) + 0.22 * Math.sin(57 * u + f[3]) * Math.sin(29 * v) + 0.12 * Math.sin(97 * u + 41 * v)
          - 0.14 * Math.abs(Math.sin(151 * u + 23 * v + f[1])) - 0.08 * Math.abs(Math.sin(233 * u - 67 * v + f[2])) + 0.05 * Math.sin(331 * u + 151 * v);
        p.setY(k, Hr2 * env * (0.72 + 0.4 * n)); }
      g.computeVertexNormals(); const nr = g.attributes.normal, cl = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) { const hh = p.getY(k) / Hr2, sl = 1 - nr.getY(k), c = Math.max(0.42, Math.min(1.08, 0.62 + 0.42 * hh - 0.55 * sl + (rnd() - .5) * 0.06)); cl[k * 3] = c; cl[k * 3 + 1] = c * 0.97; cl[k * 3 + 2] = c * 0.93; }
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); const m = new THREE.Mesh(g, rk[i % 3]); m.receiveShadow = false; m.userData.noAO = true; m.rotation.y = -a + Math.PI / 2; m.position.set(16 + Math.cos(a) * d, GR - 1.5, -13.5 + Math.sin(a) * d); mg.add(m); }
    out.ground.add(mg); }
  // ---- directional sign pylon on the east-road median ----
  { const sc = document.createElement('canvas'); sc.width = 256; sc.height = 1024; const g = sc.getContext('2d'); g.fillStyle = '#E9ECEF'; g.fillRect(0, 0, 256, 200); g.fillStyle = '#5E6873'; g.font = "bold 24px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('مشارق للمنتجات الغذائية', 128, 170);
    g.strokeStyle = '#8A939C'; g.lineWidth = 6; g.beginPath(); g.moveTo(96, 40); g.lineTo(160, 40); g.lineTo(160, 100); g.quadraticCurveTo(128, 140, 96, 100); g.closePath(); g.stroke();
    ['مبنى الإدارة', 'المسجد', 'مبنى المولدات', 'مبنى الغلايات', 'منطقة العمال', 'مواقف الزوار', 'الشحن والتحميل', 'الخروج'].forEach((t, i) => { const y = 206 + i * 100; g.fillStyle = '#245C9C'; g.fillRect(4, y, 248, 92); g.fillStyle = '#fff'; g.beginPath(); g.arc(40, y + 46, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = '#245C9C'; g.font = "bold 28px Arial"; g.fillText(i > 3 && i < 7 ? '↑' : '←', 40, y + 56); g.fillStyle = '#fff'; g.font = "bold 26px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textAlign = 'right'; g.fillText(t, 240, y + 56); g.textAlign = 'center'; });
    const t = new THREE.CanvasTexture(sc); t.colorSpace = THREE.SRGBColorSpace; const pm = stdM({ map: t }), body = new THREE.Mesh(boxG(1.45, 6.0, 0.5), [C.white, C.white, C.white, C.white, pm, pm]);
    body.position.set(X(128.15), GR + 0.2 + 3.6, Z(119.6)); put(St, body); B(St, 127.4, 128.9, 119.3, 119.9, GR + 0.2, GR + 0.6, C.white); }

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
    [[44.9, 68.6, 184.0, 202.1]].forEach(r => { const c = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]; for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.ground.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xF59E0B }))); }
  out.GR = GR;
  return out;
}

// Sky dome for image-based lighting and reflections: clear Makkah sky, warm desert ground, sun glow placed at the key-light direction.
export function skyEnv(THREE, renderer, sunPos) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#4F86CF'); gr.addColorStop(0.3, '#7FAEE3'); gr.addColorStop(0.47, '#CFE0EE'); gr.addColorStop(0.5, '#E6E1D6');
  gr.addColorStop(0.53, '#B8A88E'); gr.addColorStop(0.7, '#9A8B75'); gr.addColorStop(1, '#6F6556');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const d = sunPos.clone().normalize(), u = Math.atan2(d.z, d.x) / (2 * Math.PI) + 0.5, v = Math.asin(Math.max(-1, Math.min(1, d.y))) / Math.PI + 0.5, sx = u * W, sy = (1 - v) * H;
  [[240, 'rgba(255,244,214,0.38)'], [90, 'rgba(255,248,228,0.75)'], [26, 'rgba(255,253,245,1)']].forEach(q => [-W, 0, W].forEach(o => { const rg = g.createRadialGradient(sx + o, sy, 0, sx + o, sy, q[0]); rg.addColorStop(0, q[1]); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(sx + o - q[0], sy - q[0], 2 * q[0], 2 * q[0]); }));
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return env;
}
