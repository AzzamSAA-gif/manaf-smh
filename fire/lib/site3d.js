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
  const speck = (g, w, h, amp, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (rnd() - .5) * amp; g.fillStyle = v > 0 ? 'rgba(255,255,255,' + (v / 255) + ')' : 'rgba(0,0,0,' + (-v / 255) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  const TEX = {
    plaster: () => tex('plaster', 128, 128, (g, w, h) => speck(g, w, h, 34, 1600)),
    ribs: () => tex('ribs', 64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9bfc8'; g.fillRect(0, 0, 5, h); g.fillStyle = '#e4e7eb'; g.fillRect(5, 0, 5, h); g.fillStyle = '#d3d7dd'; g.fillRect(31, 0, 2, h); }),
    groove: () => tex('groove', 64, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc4b2'; g.fillRect(0, 0, 3, h); g.fillStyle = '#fbf8f2'; g.fillRect(3, 0, 2, h); }),
    seam: () => tex('seam', 8, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b4bbc4'; g.fillRect(0, 0, w, 4); g.fillStyle = '#f2f4f6'; g.fillRect(0, 4, w, 3); }),
    paver: () => tex('paver', 128, 128, (g, w, h) => { speck(g, w, h, 28, 700); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(w, r * 32); g.stroke(); for (let i = 0; i <= 2; i++) { const x = i * 64 + (r % 2) * 32; g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); } } }),
    asphalt: () => tex('asphalt', 128, 128, (g, w, h) => speck(g, w, h, 60, 3200)),
    grass: () => tex('grass', 128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 150 + rnd() * 105 | 0; g.fillStyle = 'rgb(' + (v - 25) + ',' + v + ',' + (v - 45) + ')'; g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 2); } }),
    tile: () => tex('tile', 64, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,20,10,.5)'; g.lineWidth = 2; for (let r = 0; r < 2; r++) for (let i = -1; i < 5; i++) { g.beginPath(); g.arc(i * 16 + (r ? 8 : 0), r * 16 + 16, 8, Math.PI, 2 * Math.PI); g.stroke(); } }),
    louvre: () => tex('louvre', 8, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d838c'; g.fillRect(0, 0, w, 7); g.fillStyle = '#c9cdd3'; g.fillRect(0, 7, w, 2); }),
    shutter: () => tex('shutter', 8, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#aab1ba'; g.fillRect(0, 0, w, 3); }),
    sand: () => tex('sand', 128, 128, (g, w, h) => speck(g, w, h, 30, 2600)),
    lattice: () => tex('lattice', 32, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8b27a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 16); g.lineTo(16, 0); g.lineTo(32, 16); g.lineTo(16, 32); g.closePath(); g.stroke(); }),
  };
  const MC = {};
  const M = (color, tk, tile, extra, phong) => {
    const k = [color, tk, tile, JSON.stringify(extra || {}), phong].join('|'); if (MC[k]) return MC[k];
    const p = Object.assign({ color: new THREE.Color(color) }, extra || {});
    if (tk) { const t = TEX[tk]().clone(); t.needsUpdate = true; const tl = Array.isArray(tile) ? tile : [tile || 1, tile || 1]; t.repeat.set(1 / tl[0], 1 / tl[1]); p.map = t; }
    return (MC[k] = phong ? new THREE.MeshPhongMaterial(p) : new THREE.MeshLambertMaterial(p));
  };
  const C = {
    plaster: M('#E8E1D4', 'plaster', 3), base: M('#B9B1A4', 'plaster', 2), clad: M('#DCE1E7', 'ribs', [0.9, 0.9]),
    facade: M('#EDE6D9', 'groove', [1.05, 1.05]), facadeDk: M('#D9CFBE', 'plaster', 3), roof: M('#A7AFB9', 'seam', [0.6, 0.6]),
    glass: M('#3F6F99', null, 0, { transparent: true, opacity: .5, shininess: 90, specular: new THREE.Color('#ffffff'), depthWrite: false }, true),
    glassDk: M('#2C4257', null, 0, { shininess: 80, specular: new THREE.Color('#9fb6cc') }, true),
    mull: M('#3A4049'), shutter: M('#A9B0B9', 'shutter', [1, 0.12]), louvre: M('#8C929B', 'louvre', [1, 0.18]), seal: M('#1F2328'),
    concrete: M('#C8C1B5', 'plaster', 3), paver: M('#D6CCBB', 'paver', [3, 3]), paver2: M('#CFC3AE', 'paver', [2.4, 2.4]),
    asphalt: M('#686D75', 'asphalt', 5), sand: M('#E2D4BB', 'sand', 7), grass: M('#86AE5C', 'grass', 3), grassDk: M('#6E9A49', 'grass', 3),
    white: M('#F7F7F5'), line: M('#F4F4F0'), yellow: M('#E8B923'),
    mosque: M('#F4EEE3', 'plaster', 3), mosqueBand: M('#E3D6C1', 'plaster', 3), tile: M('#B55A3C', 'tile', [0.6, 0.3]), gold: M('#C9A13A', null, 0, { shininess: 120, specular: new THREE.Color('#fff2c0') }, true),
    win: M('#2F4A46', 'lattice', [0.45, 0.45]), wood: M('#6A4425'), steel: M('#8A9099', null, 0, { shininess: 60 }, true),
    util: M('#E2DACC', 'plaster', 3), utilBand: M('#CFC5B4', 'plaster', 3), trunk: M('#8A6A47'), palm: M('#4F7F3A'), tree: M('#5C8C3D'), shrub: M('#6F9E4A'),
    tank: M('#E9EBEE', null, 0, { shininess: 50 }, true), red: M('#C2332B'),
  };

  /* ---------- geometry helpers ---------- */
  const boxG = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, F = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * F[f][0], uv.getY(j) * F[f][1]); } return g; };
  const put = (grp, m, o) => { o = o || {}; m.castShadow = o.cast !== false; m.receiveShadow = true; grp.add(m); if (o.occ) out.occ.push(m); return m; };
  const B = (grp, x0, x1, y0, y1, h0, h1, mat, o) => { const m = new THREE.Mesh(boxG(x1 - x0, h1 - h0, y1 - y0), mat); m.position.set(X((x0 + x1) / 2), (h0 + h1) / 2, Z((y0 + y1) / 2)); return put(grp, m, o); };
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
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, fog: false })); s.renderOrder = 10;
    s.scale.set(0.17, 0.0425, 1); s.position.set(X(sx), h, Z(sy)); out.labels.add(s);
  };

  /* ================= GROUND & SITE ================= */
  const g0 = out.ground;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), C.sand); m.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2400; }); m.rotation.x = -Math.PI / 2; m.position.set(0, GR - 0.06, 0); m.receiveShadow = true; g0.add(m); }
  F(g0, [[0, -2], [124, -2], [124, 204.5], [30, 210.4], [0, 212.2]], GR, C.asphalt);
  // walkways and front plaza
  F(g0, [[24.6, 12.8], [26.75, 12.8], [26.75, 125], [24.6, 125]], GR + 0.15, C.paver);
  F(g0, [[112.75, 13], [115.2, 13], [115.2, 125], [112.75, 125]], GR + 0.15, C.paver);
  F(g0, [[21, 123.2], [118, 123.2], [118, 140.8], [21, 140.8]], GR + 0.16, C.paver2);
  B(g0, 21, 118, 140.8, 141.1, GR, GR + 0.18, C.concrete, { cast: false });
  // building floor (finished floor level)
  F(g0, [[27.2, 15.45], [112.3, 15.45], [112.3, 109.5], [27.2, 109.5]], 0.01, M('#E3E6EA'));
  F(g0, [[27.2, 109.5], [112.3, 109.5], [112.3, 122.75], [27.2, 122.75]], 0.012, M('#EEF1F6'));
  // planters in front plaza (octagons) with trees
  const oct = (sx, sy, r) => { const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.55, 8), C.concrete); rim.position.set(X(sx), GR + 0.16 + 0.27, Z(sy)); rim.rotation.y = Math.PI / 8; put(out.site, rim);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.35, r - 0.35, 0.58, 8), C.grass); top.position.copy(rim.position); top.position.y += 0.02; top.rotation.y = Math.PI / 8; put(out.site, top, { cast: false }); };
  oct(48.5, 128.4, 3.6); oct(90.6, 128.4, 3.6); oct(56.3, 131, 2.4); oct(82.8, 131, 2.4);
  // mosque gardens and courtyard
  const gardL = [[45.4, 154.3], [67.3, 154.3], [59.2, 170.1], [59.2, 175], [45.4, 174.6]], gardR = [[80.4, 154.3], [91.7, 154.3], [91.7, 174.9], [70.9, 174.9]];
  F(out.site, gardL, GR + 0.14, C.grass); F(out.site, gardR, GR + 0.14, C.grass);
  F(g0, [[44.6, 153.4], [92.6, 153.4], [92.6, 175.8], [44.6, 175.8]], GR + 0.1, C.paver);
  // parking bays
  const pline = (x0, x1, y) => B(g0, x0, x1, y - 0.06, y + 0.06, GR + 0.005, GR + 0.02, C.line, { cast: false });
  for (let k = 0; k <= 7; k++) { pline(27.6, 32.2, 155.0 + k * 2.6); pline(39.2, 44.2, 155.0 + k * 2.6); }
  for (let k = 0; k <= 4; k++) { pline(27.6, 32.2, 183.2 + k * 2.6); pline(38.4, 43.2, 183.2 + k * 2.6); }
  B(g0, 26.4, 27.6, 153.4, 175, GR, GR + 0.16, C.concrete); F(out.site, [[26.6, 153.6], [27.4, 153.6], [27.4, 174.8], [26.6, 174.8]], GR + 0.17, C.grassDk);
  for (let x = 8; x < 120; x += 6) B(g0, x, x + 3, 178.6, 178.8, GR + 0.005, GR + 0.02, C.line, { cast: false });
  for (let x = 8; x < 120; x += 6) B(g0, x, x + 3, 147.0, 147.2, GR + 0.005, GR + 0.02, C.line, { cast: false });

  /* ---------- trees ---------- */
  const palms = [], trees = [], shrubs = [];
  for (let y = 4; y <= 206; y += 4.8) palms.push([3.3, y, 6 + rnd() * 1.5]);
  [[21.5, 125.5], [118, 125.5], [58.6, 126.4], [81.0, 126.4]].forEach(p => palms.push([p[0], p[1], 7]));
  [[63.8, 156.1], [62.3, 159], [60.1, 161.2], [58.2, 163.8], [56.4, 166.2], [54.9, 170.8], [52, 173.2], [87.7, 156], [85.2, 157.6], [83.3, 159.7], [81.6, 162.8], [79.3, 165.8], [77.2, 168.5], [75.3, 171.4], [73.3, 173.4]].forEach(p => palms.push([p[0], p[1], 5.5 + rnd() * 1.2]));
  [[48.5, 128.4, 2.2], [90.6, 128.4, 2.2], [56.3, 131, 1.5], [82.8, 131, 1.5], [45.5, 125.3, 1.1], [55.5, 125.3, 1.1], [91.5, 125.3, 1.1], [106.5, 125.3, 1.1], [23.9, 125.3, 1.1], [114.7, 125.6, 1.1],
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
  [32.5, 37.8, 43.2].forEach((x, i) => { B(out.site, x - 1.25, x + 1.25, 4.6, 14.7, GR + 1.1, GR + 4.0, M('#F3F4F6')); B(out.site, x - 1.27, x + 1.27, 6, 13.5, GR + 2.2, GR + 2.6, M(['#B91C1C', '#1D4ED8', '#047857'][i]));
    B(out.site, x - 1.25, x + 1.25, 1.5, 4.4, GR + 0.6, GR + 3.2, M(['#E5E7EB', '#D1D5DB', '#F9FAFB'][i])); B(out.site, x - 1.1, x + 1.1, 1.4, 1.5, GR + 1.9, GR + 2.9, C.glassDk); B(out.site, x - 1.2, x + 1.2, 1.5, 14.5, GR, GR + 1.0, C.seal, { cast: false }); });

  /* ================= MAIN FACTORY BUILDING ================= */
  const S = out.shell, x0 = 26.75, x1 = 112.75, y0 = 15.0, y1 = 123.2, t = 0.45, xr = (x0 + x1) / 2, He = 8.4, Hr = 11.1, Hc = 4.1;
  const gable = h => [[x0, h], [x1, h], [x1, He], [xr, Hr], [x0, He]];
  // west & east walls: plaster base, metal cladding above
  [[x0, x0 + t], [x1 - t, x1]].forEach(w => { B(S, w[0], w[1], y0, y1, GR, Hc, C.plaster, { occ: 1 }); B(S, w[0], w[1], y0, y1, Hc, He, C.clad, { occ: 1 }); B(S, w[0] - 0.08, w[1] + 0.08, y0 - 0.08, y1 + 0.08, He, He + 0.18, C.facadeDk);
    B(S, w[0] - 0.03, w[1] + 0.03, y0, y1, GR, GR + 0.35, C.base, { cast: false }); B(S, w[0] - 0.05, w[1] + 0.05, y0, y1, Hc - 0.12, Hc + 0.05, C.facadeDk, { cast: false }); });
  // north gable wall
  B(S, x0, x1, y0, y0 + t, GR, Hc, C.plaster, { occ: 1 }); EW(S, poly(gable(Hc)), y0, y0 + t, C.clad, { occ: 1 }); B(S, x0, x1, y0 - 0.03, y0 + t, GR, GR + 0.35, C.base, { cast: false });
  B(S, x0, x1, y0 - 0.05, y0 + t, Hc - 0.12, Hc + 0.05, C.facadeDk, { cast: false });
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
  [32.3, 37.6, 42.9].forEach(cx => { B(S, cx - 1.75, cx + 1.75, y0 - 0.35, y0, -0.2, 3.5, C.seal); B(S, cx - 1.5, cx + 1.5, y0 - 0.37, y0 - 0.3, 0, 3.2, C.shutter); B(S, cx - 1.6, cx + 1.6, y0 - 0.6, y0, GR, 0, C.concrete);
    [-1.1, 1.1].forEach(d => B(S, cx + d - 0.2, cx + d + 0.2, y0 - 0.55, y0 - 0.35, -0.5, -0.1, C.seal)); });
  // north yard: shade structure (8 columns) and the AHU pad behind the factory with AHU-09 / AHU-10
  B(S, 74.1, 90.4, 11.5, y0, 4.6, 4.9, C.white); B(S, 74.1, 90.4, 11.45, 11.6, 4.3, 4.95, C.facadeDk);
  [74.45, 79.6, 84.8, 90.05].forEach(x => [11.85, 14.75].forEach(y => B(S, x - 0.15, x + 0.15, y - 0.15, y + 0.15, GR, 4.6, C.steel)));
  B(S, 74.0, 91.2, 9.25, 9.45, GR, GR + 0.25, C.concrete, { cast: false }); B(S, 73.9, 74.1, 9.25, y0, GR, GR + 0.25, C.concrete, { cast: false });
  out.equip = [];
  B(S, 91.2, 96.2, 9.35, y0, GR, GR + 0.3, C.concrete);
  const ahuM = M('#E9ECF0', 'ribs', [1.15, 1.15]), ahuD = M('#D3D8DE');
  [[91.5, 93.85, 'AHU-09'], [94.0, 96.0, 'AHU-10']].forEach(u => { const xa = u[0], xb = u[1], top = GR + 2.75;
    B(S, xa - 0.05, xb + 0.05, 9.7, 14.85, GR + 0.3, GR + 0.45, C.seal, { cast: false }); B(S, xa, xb, 9.8, 14.75, GR + 0.45, top, ahuM, { occ: 1 });
    B(S, xa - 0.02, xb + 0.02, 12.4, 13.4, GR + 0.45, top + 0.01, ahuD); B(S, xa + 0.2, xb - 0.2, 9.74, 9.8, GR + 0.75, GR + 2.45, C.louvre, { cast: false });
    B(S, xa + 0.45, xb - 0.45, 13.9, 14.55, top, 4.4, C.steel); B(S, xa + 0.45, xb - 0.45, 14.55, y0 + 0.05, 3.7, 4.4, C.steel);
    out.equip.push({ x0: xa, x1: xb, y0: 9.8, y1: 14.75, h: top }); rectXW(xa, xb, 9.8, 14.75); });
  label('AHU-09 · AHU-10', 93.7, 12.2, GR + 4.4, 8);
  out.equipAt = (sx, sy) => { for (const e of out.equip) if (sx >= e.x0 - 0.3 && sx <= e.x1 + 0.3 && sy >= e.y0 - 0.3 && sy <= e.y1 + 0.3) return e.h; return null; };
  [[63.2, 69.0], [102.5, 109.5]].forEach(s => { B(S, s[0], s[1], 12.7, y0, GR, -0.02, C.concrete); for (let k = 1; k <= 4; k++) B(S, s[0] + 0.1, s[1] - 0.1, 12.7 - k * 0.3, 12.7 - (k - 1) * 0.3, GR, GR + 0.9 - k * 0.18, C.concrete); });
  [66.1, 105.2, 101.6].forEach(x => B(S, x - 0.6, x + 0.6, y0 - 0.06, y0, 0, 2.3, C.mull));
  // east façade openings (from the east elevation)
  [[88.7, 89.9, 0, 2.3, C.louvre], [121.2, 122.6, 0, 2.3, C.louvre], [93.2, 95.2, 2.2, 3.3, C.glassDk], [117.6, 119.2, 2.2, 3.3, C.glassDk], [27.0, 28.8, 0, 2.3, C.mull], [49.0, 50.3, 0, 2.3, C.mull]].forEach(o => B(S, x1, x1 + 0.06, o[0], o[1], o[2], o[3], o[4], { cast: false }));
  [[27.2, 49.5], [114.4, 27.5]].forEach(p => B(S, x1, x1 + 1.4, p[1] - 1, p[1] + 1, GR, -0.02, C.concrete));
  // west façade: doors to the packing/stores corridor
  [[19.5, 21.0], [59.0, 60.5], [104.0, 105.5]].forEach(o => B(S, x0 - 0.06, x0, o[0], o[1], 0, 2.3, C.mull, { cast: false }));
  // SE stair tower
  B(S, x1, 114.85, 115.0, y1, GR, 7.7, C.plaster, { occ: 1 }); B(S, x1, 114.95, 114.9, y1 + 0.05, 7.7, 7.95, C.facadeDk); B(S, 114.85, 114.9, 116.5, 121.5, 1.0, 7.0, C.glassDk, { cast: false });

  // ---- south (main) façade, from the main elevation ----
  const fy = y1, fd = 0.5;
  const blk = (xa, xb, ha, hb, rl, rr) => EW(S, rrect(xa, xb, ha, hb, rl, rr), fy, fy + fd, C.facade, { occ: 1 });
  blk(27.8, 44.8, 3.9, 8.3, 1.2, 1.2);               // A — over the dispatch docks
  blk(45.5, 60.2, GR, 8.3, 1.2, 0);                  // B
  blk(80.0, 97.1, GR, 8.3, 0, 1.2);                  // C
  blk(97.9, 112.0, GR, 8.3, 1.2, 1.2);               // D
  // dispatch docks + canopy
  [30.3, 34.4, 38.6].forEach(cx => { B(S, cx - 1.5, cx + 1.5, fy, fy + 0.3, -0.2, 3.2, C.seal); B(S, cx - 1.3, cx + 1.3, fy + 0.3, fy + 0.36, 0, 2.9, C.shutter); });
  B(S, 40.9, 42.5, fy, fy + 0.06, 0, 2.3, C.louvre, { cast: false });
  B(S, 28.2, 41.2, fy, fy + 2.8, 3.55, 3.85, C.white); B(S, 28.2, 41.2, fy + 2.7, fy + 2.85, 3.3, 3.9, C.facadeDk);
  // entrance block: pilasters, top beam with sign, curtain wall, doors, canopy, steps
  const ey = fy + 0.9;
  B(S, 60.2, 62.6, fy, ey, GR, 8.9, C.facade, { occ: 1 }); B(S, 77.6, 80.0, fy, ey, GR, 8.9, C.facade, { occ: 1 }); B(S, 62.6, 77.6, fy, ey, 8.4, 8.9, C.facade, { occ: 1 });
  [[60.8, 62.0], [78.2, 79.4]].forEach(s => B(S, s[0], s[1], ey, ey + 0.04, 1.1, 7.2, C.glassDk, { cast: false }));
  { const gl = new THREE.Mesh(new THREE.PlaneGeometry(15, 8.4), C.glass); gl.position.set(X(70.1), 4.2, Z(fy - 0.2)); S.add(gl);
    const mu = []; for (let x = 62.6; x <= 77.61; x += 1.25) mu.push([x, 0, 8.4, 0.09]); for (let h = 0; h <= 8.41; h += 1.2) mu.push([null, h]);
    mu.forEach(m => { if (m[0] != null) B(S, m[0] - 0.05, m[0] + 0.05, fy - 0.3, fy - 0.08, 0, 8.4, C.mull, { cast: false }); else B(S, 62.6, 77.6, fy - 0.3, fy - 0.1, m[1] - 0.05, m[1] + 0.05, C.mull, { cast: false }); }); }
  B(S, 68.9, 71.3, fy - 0.32, fy - 0.12, 0, 2.6, C.mull); B(S, 69.0, 71.2, fy - 0.34, fy - 0.3, 0, 2.5, C.glassDk, { cast: false });
  B(S, 65.4, 74.6, fy, fy + 3.3, 3.25, 3.55, C.white); B(S, 65.4, 74.6, fy + 3.2, fy + 3.35, 3.0, 3.6, C.facadeDk);
  { const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 64; const g = sc.getContext('2d'); g.fillStyle = '#2B3440'; g.font = "bold 40px 'IBM Plex Sans Arabic',Tahoma,sans-serif"; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillText('MANAF FOOD INDUSTRIES', 24, 34); g.textAlign = 'right'; g.direction = 'rtl'; g.fillText('مناف للصناعات الغذائية', 1000, 34);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8; const pm = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 0.46), new THREE.MeshBasicMaterial({ map: st, transparent: true })); pm.position.set(X(70.1), 8.65, Z(ey + 0.02)); S.add(pm); }
  [[4.6, -0.55], [4.0, -0.25], [3.4, 0]].forEach(s => { const c = new THREE.Mesh(new THREE.CylinderGeometry(s[0], s[0], s[1] - GR + 0.02, 32, 1, false, -Math.PI / 2, Math.PI), C.concrete); c.position.set(X(xr), (s[1] + GR) / 2, Z(ey)); put(S, c); });
  B(S, 66.2, 73.3, fy, ey, GR, 0, C.concrete);
  // façade openings on blocks B, C, D (from the main elevation)
  [[48.9, 50.9, 2.2, 7.2], [51.2, 53.0, 0, 7.2], [53.4, 54.4, 1.1, 3.0], [56.9, 57.9, 1.1, 3.0], [58.3, 59.4, 0, 2.4], [87.6, 89.5, 0, 7.2]].forEach(o => B(S, o[0], o[1], fy + fd, fy + fd + 0.04, o[2], o[3], C.glassDk, { cast: false }));
  [[99.7, 101.9, 2.3, 3.2], [103.6, 107.8, 2.3, 3.2], [108.9, 111.8, 0.5, 3.7]].forEach(o => B(S, o[0], o[1], fy + fd, fy + fd + 0.04, o[2], o[3], C.louvre, { cast: false }));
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
  // minaret (octagonal shaft, lantern, cornice, roof, finial)
  const mn = L(-3.75, 7.35); const cyl = (r0, r1, h0, h1, mat, seg) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h1 - h0, seg || 8), mat); c.position.set(X(mn[0]), (h0 + h1) / 2, Z(mn[1])); c.rotation.y = Math.PI / 8 - ua; return put(Ms, c, { occ: 1 }); };
  cyl(1.45, 1.45, GR, GR + 10.4, C.mosque); cyl(1.56, 1.56, GR + 4.9, GR + 5.1, C.mosqueBand); cyl(1.56, 1.56, GR + 9.9, GR + 10.4, C.mosqueBand);
  cyl(1.2, 1.2, GR + 10.4, GR + 11.4, C.glassDk); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 - ua, r = 1.22, p = new THREE.Mesh(boxG(0.32, 1.0, 0.32), C.mosque); p.position.set(X(mn[0]) + Math.cos(a) * r, GR + 10.9, Z(mn[1]) + Math.sin(a) * r); Ms.add(p); }
  cyl(1.62, 1.62, GR + 11.4, GR + 11.62, C.mosqueBand); { const c = new THREE.Mesh(new THREE.ConeGeometry(1.62, 0.8, 8), C.tile); c.position.set(X(mn[0]), GR + 12.02, Z(mn[1])); c.rotation.y = Math.PI / 8 - ua; put(Ms, c); }
  finial(mn[0], mn[1], GR + 12.4, 1.05);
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
    ['S', 'N'].forEach(f => { [[95.6, 100.7], [101.6, 106.8]].forEach(d => { onFace(f, d[0], d[1], 0.15, 3.6, C.louvre, xa, xb, ya, yb); onFace(f, d[0], d[1], 3.9, 6.5, C.louvre, xa, xb, ya, yb); }); });
    onFace('S', 109.4, 110.6, 0.15, 2.3, C.mull, xa, xb, ya, yb); onFace('E', 166.5, 168.5, 3.6, 4.6, C.glassDk, xa, xb, ya, yb);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9.0, 14), C.steel); fl.position.set(X(113.0), GR + 4.5, Z(164.2)); put(Ut, fl);
    const bend = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.28, 10, 16, Math.PI), C.steel); bend.position.set(X(112.58), GR + 9.0, Z(164.2)); put(Ut, bend);
    [112.56, 112.56].forEach((x, i) => B(Ut, x, x + 0.05, 169.4 + i * 0.6, 169.46 + i * 0.6, GR + 0.3, GR + 8.1, C.steel)); for (let h = 0.6; h < 8; h += 0.35) B(Ut, 112.56, 112.62, 169.4, 170.06, GR + h, GR + h + 0.04, C.steel);
    label('غرفة الغلايات', 103.7, 167.7, GR + 11.4, 13); }
  // Fuel tank room — mono-pitch roof +6.30 → +6.80, high-level louvres
  { const xa = 101.2, xb = 112.7, ya = 154.6, yb = 160.4; room(xa, xb, ya, yb, 6.3, C.util); ceilRect(xa, xb, ya, yb, GR + 6.1);
    EW(Ut, poly([[xa, GR + 6.3], [xb, GR + 6.3], [xb, GR + 6.8]]), ya, yb, C.util); const rf = new THREE.Mesh(boxG(Math.hypot(xb - xa + 0.8, 0.5), 0.15, yb - ya + 0.8), C.roof); rf.position.set(X((xa + xb) / 2), GR + 6.62, Z((ya + yb) / 2)); rf.rotation.z = Math.atan(0.5 / (xb - xa)); put(Ut, rf);
    ['N', 'S'].forEach(f => [[103.6, 106.0], [108.0, 110.4]].forEach(d => onFace(f, d[0], d[1], 4.6, 5.4, C.louvre, xa, xb, ya, yb))); onFace('W', 156.0, 158.6, 0.15, 3.0, C.louvre, xa, xb, ya, yb);
    label('غرفة خزان الوقود', 107, 157.5, GR + 9.6, 13); }
  // Generator room — top of beam +6.20, pilasters, intake/exhaust louvres both long sides
  { const xa = 79.0, xb = 105.6, ya = 184.0, yb = 197.1; room(xa, xb, ya, yb, 6.0, C.util, 0.4); ceilRect(xa, xb, ya, yb, GR + 5.8);
    [79.05, 84.4, 89.6, 94.9, 100.2, 105.4].forEach(x => { B(Ut, x - 0.3, x + 0.3, ya - 0.25, ya, GR, GR + 6.4, C.utilBand); B(Ut, x - 0.3, x + 0.3, yb, yb + 0.25, GR, GR + 6.4, C.utilBand); });
    ['N', 'S'].forEach(f => { [[84.9, 86.5], [87.5, 89.1], [90.3, 91.9], [92.9, 94.5], [95.6, 97.2], [98.1, 99.7]].forEach(d => onFace(f, d[0], d[1], 0.6, 3.6, C.louvre, xa, xb, ya, yb)); onFace(f, 100.6, 102.6, 0.15, 2.4, C.louvre, xa, xb, ya, yb); });
    onFace('N', 81.0, 82.8, 0.15, 2.3, C.mull, xa, xb, ya, yb); [[85.3, 86.1]].forEach(d => onFace('N', d[0], d[1], 4.7, 5.5, C.louvre, xa, xb, ya, yb));
    for (let x = 85.7; x < 100; x += 2.65) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 10), C.steel); p.position.set(X(x), GR + 6.7, Z(194.5)); put(Ut, p); }
    label('غرفة المولدات', 92.3, 190.5, GR + 9.4, 13); }
  // Diesel tanks room — mono-pitch +6.30 → +7.30
  { const xa = 107.7, xb = 114.3, ya = 183.7, yb = 198.6; room(xa, xb, ya, yb, 6.3, C.util); ceilRect(xa, xb, ya, yb, GR + 6.1);
    EW(Ut, poly([[xa, GR + 6.3], [xb, GR + 6.3], [xb, GR + 7.3]]), ya, yb, C.util); const rf = new THREE.Mesh(boxG(Math.hypot(xb - xa + 0.8, 1.0), 0.15, yb - ya + 0.8), C.roof); rf.position.set(X((xa + xb) / 2), GR + 6.88, Z((ya + yb) / 2)); rf.rotation.z = Math.atan(1.0 / (xb - xa)); put(Ut, rf);
    onFace('N', 108.4, 110.8, 0.15, 3.0, C.louvre, xa, xb, ya, yb); ['W', 'E'].forEach(f => [[186, 189], [192, 195]].forEach(d => onFace(f, d[0], d[1], 4.6, 5.4, C.louvre, xa, xb, ya, yb)));
    label('غرفة خزانات الديزل', 111, 191, GR + 10.0, 14); }
  // Water tank (concrete, manholes + vents on top, guard rail) + pump room with stair to the tank roof
  { const ta = [44.9, 68.6, 184.0, 202.1], pr = [68.6, 74.7, 184.0, 202.1];
    B(Ut, ta[0], ta[1], ta[2], ta[3], GR, GR + 4.0, C.concrete, { occ: 1 }); B(Ut, ta[0] - 0.08, ta[1], ta[2] - 0.08, ta[3] + 0.08, GR + 4.0, GR + 4.2, C.utilBand); rectXW(ta[0], ta[1], ta[2], ta[3]);
    [[50.9, 188.4], [62.7, 188.4], [50.9, 197.7], [62.7, 197.7]].forEach(p => { B(Ut, p[0] - 0.5, p[0] + 0.5, p[1] - 0.5, p[1] + 0.5, GR + 4.2, GR + 4.35, C.steel); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 8), C.steel); v.position.set(X(p[0] + 1.2), GR + 4.75, Z(p[1])); put(Ut, v); });
    [[ta[0], ta[1], ta[2], ta[2] + 0.05], [ta[0], ta[1], ta[3] - 0.05, ta[3]], [ta[0], ta[0] + 0.05, ta[2], ta[3]]].forEach(r => { B(Ut, r[0], r[1], r[2], r[3], GR + 5.15, GR + 5.2, C.yellow, { cast: false }); });
    for (let x = ta[0]; x <= ta[1]; x += 2.4) { B(Ut, x, x + 0.05, ta[2], ta[2] + 0.05, GR + 4.2, GR + 5.2, C.yellow, { cast: false }); B(Ut, x, x + 0.05, ta[3] - 0.05, ta[3], GR + 4.2, GR + 5.2, C.yellow, { cast: false }); }
    room(pr[0], pr[1], pr[2], pr[3], 4.6, C.util, 0.4); ceilRect(pr[0], pr[1], pr[2], pr[3], GR + 4.4);
    onFace('E', 185.0, 187.0, 0.15, 2.6, C.louvre, pr[0], pr[1], pr[2], pr[3]); [[190, 192.5], [196, 198.5]].forEach(d => onFace('E', d[0], d[1], 3.0, 3.9, C.louvre, pr[0], pr[1], pr[2], pr[3]));
    onFace('N', 69.4, 71.4, 0.15, 2.4, C.mull, pr[0], pr[1], pr[2], pr[3]);
    label('خزان المياه + غرفة المضخات', 61, 193, GR + 7.5, 20); }
  // Security rooms: sub room at the south-west gate (from the drawing) and its mirror — the main security room — at the south-east gate
  const secRoom = (xa, xb, ya, yb, mir, gx0, gx1, gy, name) => {
    room(xa, xb, ya, yb, 3.3, C.util, 0.35); ceilRect(xa, xb, ya, yb, GR + 3.1);
    B(Ut, xa - 0.2, xb + 0.2, ya - 2.5, yb + 2.2, GR + 3.3, GR + 3.55, C.white); B(Ut, xa - 0.25, xb + 0.25, ya - 2.55, ya - 2.4, GR + 3.0, GR + 3.6, C.utilBand);
    [[xa, ya - 2.3], [xb, ya - 2.3], [xa, yb + 2.0], [xb, yb + 2.0]].forEach(p => B(Ut, p[0] - 0.15, p[0] + 0.15, p[1] - 0.15, p[1] + 0.15, GR, GR + 3.3, C.utilBand));
    onFace('N', xa + 0.6, xb - 0.6, 1.1, 2.3, C.glassDk, xa, xb, ya, yb); onFace(mir ? 'E' : 'W', ya + 0.6, yb - 1.6, 1.1, 2.3, C.glassDk, xa, xb, ya, yb); onFace(mir ? 'E' : 'W', yb - 1.4, yb - 0.4, 0.15, 2.2, C.mull, xa, xb, ya, yb);
    // vehicle/pedestrian gate: two steel leaves between pillars, plus a lift barrier in front of the room
    [gx0, gx1].forEach(x => B(Ut, x - 0.3, x + 0.3, gy - 0.3, gy + 0.3, GR, GR + 2.6, C.utilBand));
    const gw = (gx1 - gx0 - 0.6) / 2; [gx0 + 0.3, gx0 + 0.3 + gw].forEach(x => { B(Ut, x, x + gw, gy - 0.04, gy + 0.04, GR + 0.1, GR + 0.16, C.steel, { cast: false }); B(Ut, x, x + gw, gy - 0.04, gy + 0.04, GR + 2.1, GR + 2.16, C.steel, { cast: false });
      for (let k = 0.15; k < gw; k += 0.25) B(Ut, x + k, x + k + 0.04, gy - 0.03, gy + 0.03, GR + 0.1, GR + 2.16, C.steel, { cast: false }); });
    const by = gy - 2.6, bx = mir ? xb + 0.4 : xa - 0.4; B(Ut, bx - 0.2, bx + 0.2, by - 0.2, by + 0.2, GR, GR + 1.1, C.steel);
    const bl = gx1 - gx0; for (let k = 0; k < 6; k++) { const x0b = mir ? bx + k * bl / 6 : bx - (k + 1) * bl / 6; B(Ut, x0b, x0b + bl / 6, by - 0.06, by + 0.06, GR + 0.95, GR + 1.07, k % 2 ? C.white : C.red, { cast: false }); }
    label(name, (xa + xb) / 2, (ya + yb) / 2, GR + 6.4, 10); };
  secRoom(24.4, 29.1, 206.1, 210.8, false, 17.0, 23.0, 210.8, 'غرفة الأمن الفرعية');
  secRoom(108.15, 112.85, 200.7, 205.4, true, 114.25, 120.25, 205.0, 'غرفة الأمن الرئيسية');
  room(18.2, 21.7, 184.5, 189.8, 2.4, M('#A3AAB4', 'shutter', [1, 0.3])); ceilRect(18.2, 21.7, 184.5, 189.8, GR + 2.3);
  B(Ut, 33.4, 41.2, 197.9, 201.9, GR, GR + 0.25, C.concrete, { cast: false });
  // perimeter fence along the south boundary (gaps for the security rooms and the south-east gate)
  { const a = [30, 210.4], b = [124, 204.5], yAt = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    [[29.1, 108.15], [112.85, 113.95], [120.55, 124]].forEach(sg => { const xa = sg[0], xb = sg[1], ya = yAt(xa), yb = yAt(xb), n = Math.max(1, Math.round((xb - xa) / 3));
      for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n; B(Ut, x - 0.06, x + 0.06, yAt(x) - 0.06, yAt(x) + 0.06, GR, GR + 2.2, C.steel); }
      const len = Math.hypot(xb - xa, yb - ya), ang = Math.atan2(yb - ya, xb - xa) * 180 / Math.PI; [0.6, 1.4, 2.1].forEach(h => RB(Ut, (xa + xb) / 2, (ya + yb) / 2, len, 0.05, ang, GR + h, GR + h + 0.06, C.steel, { cast: false })); }); }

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
