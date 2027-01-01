// Moving about in the 3D the way AutoCAD does it:
//   drag ............ pan, the point you grabbed stays under the finger / pointer
//   wheel, pinch .... zoom on the exact spot under the pointer / between the fingers
//   right drag, Shift + wheel button, two fingers together, or the "orbit" tool ... turn round the spot you point at
//   wheel button .... pan;  double click ... go closer to that spot;  "window" tool ... draw a box and zoom to it
// The camera is kept as position + heading + tilt; ctl (OrbitControls) only holds the target and does the lookAt.
export function cadNav(THREE, o) {
  const { rn, sc, cam, ctl } = o, dom = rn.domElement, V = THREE.Vector3, clamp = THREE.MathUtils.clamp, now = () => performance.now();
  const EL0 = -89.97 * Math.PI / 180, EL1 = 40 * Math.PI / 180, GROUND = -0.9;
  ctl.enabled = false; ctl.enableDamping = false; ctl.minDistance = 0.02; ctl.maxDistance = 4000; ctl.minPolarAngle = 0; ctl.maxPolarAngle = 131 * Math.PI / 180;

  // ---- size and pointer position in the picture ----
  let W = 1, H = 1, R = null; const size = () => { R = dom.getBoundingClientRect(); W = R.width || 1; H = R.height || 1; }; size();
  const xy = e => [e.clientX - R.left, e.clientY - R.top];

  // ---- pose ----
  const basis = (yaw, el) => { const s = Math.sin(yaw), c = Math.cos(yaw), se = Math.sin(el), ce = Math.cos(el); return { r: new V(c, 0, -s), u: new V(se * s, ce, se * c), b: new V(s * ce, -se, c * ce) }; };
  const pose = () => { const d = ctl.target.clone().sub(cam.position), l = d.length() || 1; d.divideScalar(l); const el = Math.asin(clamp(d.y, -1, 1)), yaw = Math.atan2(-d.x, -d.z); return { p: cam.position.clone(), yaw, el, B: basis(yaw, el), D: l }; };
  const nearFor = D => { const n = clamp(D * 0.2, 0.06, o.near ? o.near(cam.position) : 0.5);   // inside a room nothing close to the camera may be cut away
    if (Math.abs(cam.near - n) > n * 0.04) { cam.near = n; cam.updateProjectionMatrix(); } };
  const put = (p, yaw, el, D) => { const B = basis(yaw, el); D = clamp(D, 0.4, 600); cam.position.copy(p); ctl.target.copy(p).addScaledVector(B.b, -D); ctl.update(); nearFor(D); o.dirty(); };
  const pitAt = (x, z) => o.pits.find(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1), floor = (x, z) => { const q = pitAt(x, z); return q ? q.y : o.low; };
  // keep the camera on the site and above the ground; under the ground (pump room) the walls hold it, unless it is on its way out
  const limit = (p, out) => { p.x = clamp(p.x, -330, 330); p.z = clamp(p.z, -340, 340); p.y = Math.min(p.y, 430); const c = cam.position, q = !out && c.y < o.low - 0.05 && p.y < o.low ? pitAt(c.x, c.z) : null;
    if (q && !pitAt(p.x, p.z)) { p.x = clamp(p.x, q.x0 + 0.03, q.x1 - 0.03); p.z = clamp(p.z, q.z0 + 0.03, q.z1 - 0.03); } const f = floor(p.x, p.z); if (p.y < f) p.y = f; return p; };
  // direction of the picture point (x, y), one metre along the view axis
  const rayOf = (x, y, B) => { const t = Math.tan(cam.fov * Math.PI / 360), a = (x / W * 2 - 1) * t * cam.aspect, b = (1 - y / H * 2) * t; return B.r.clone().multiplyScalar(a).addScaledVector(B.u, b).sub(B.b); };

  // ---- what is under the pointer: draw the depth of that single pixel and read it back ----
  const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), px = new Uint8Array(4), pc = new THREE.PerspectiveCamera(), cc = new THREE.Color();
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dm.blending = THREE.NoBlending;
  function side(r, s, c, geo, m) { if (m === dm) { const a = Array.isArray(this.material) ? this.material[0] : this.material; dm.side = a.side; } }
  let soft = null; const seeThrough = () => { if (soft) return soft; soft = []; sc.traverse(m => { if (m.isSprite || m.isPoints || m.isLine) { soft.push(m); return; } if (!m.isMesh) return; const a = Array.isArray(m.material) ? m.material[0] : m.material;
    if (a && (a.alphaTest > 0 || (a.transparent && a.opacity < 0.4))) soft.push(m); else if (!Object.prototype.hasOwnProperty.call(m, 'onBeforeRender')) m.onBeforeRender = side; }); return soft; };
  const hit = (x, y) => {
    const hid = seeThrough().concat(o.skip()).filter((m, i, L) => m && m.visible && L.indexOf(m) === i), bg = sc.background, ov = sc.overrideMaterial, tg = rn.getRenderTarget(), ca = rn.getClearAlpha(); rn.getClearColor(cc); let d = 1;
    try {
      cam.updateMatrixWorld(); pc.copy(cam, false); pc.setViewOffset(W, H, x - 0.5, y - 0.5, 1, 1); pc.updateMatrixWorld(true);
      hid.forEach(m => { m.visible = false; }); sc.background = null; sc.overrideMaterial = dm; rn.setClearColor(0xffffff, 1); rn.setRenderTarget(rt); rn.render(sc, pc); rn.readRenderTargetPixels(rt, 0, 0, 1, 1, px);
      d = px[0] / 4294967296 + px[1] / 16777216 + px[2] / 65536 + px[3] / 256;
    } catch (e) { d = 1; }
    rn.setRenderTarget(tg); rn.setClearColor(cc, ca); sc.overrideMaterial = ov; sc.background = bg; hid.forEach(m => { m.visible = true; });
    if (!(d < 0.9999995) || d <= 0) return null; const n = cam.near, f = cam.far; return n * f / (f - d * (f - n));   // metres along the view axis
  };
  const at = (x, y, S) => {   // the point itself; over the sky: the ground there, or a point as far away as the present focus
    S = S || pose(); const r = rayOf(x, y, S.B), z = hit(x, y); if (z != null) return { P: S.p.clone().addScaledVector(r, z), z, real: true };
    const k = r.y < -0.03 ? (GROUND - S.p.y) / r.y : -1; if (k > 0 && k < 600) return { P: S.p.clone().addScaledVector(r, k), z: k, real: true };
    const q = clamp(S.D, 6, 120); return { P: S.p.clone().addScaledVector(r, q), z: q, real: false };
  };

  // ---- the three moves, each from a fixed starting pose S and point P ----
  // where the camera must stand so that P shows at (x, y): slide on the level of P when looking down, in the picture plane when looking level
  const slide = (S, p, B, P, x, y, flat) => {
    const r = rayOf(x, y, B); let k;
    if (flat) { const L = r.length(); if (r.y / L > -0.045) return null; k = (P.y - p.y) / r.y; if (!(k > 0) || k * L > flat) return null; } else k = P.clone().sub(p).dot(B.b) * -1;
    return p.clone().add(P).sub(p.clone().addScaledVector(r, k));
  };
  const flatFor = (S, P, x, y) => { const r = rayOf(x, y, S.B), L = r.length(); return S.el < -0.12 && r.y / L < -0.08 && P.y < S.p.y - 0.5 ? P.distanceTo(S.p) * 4 + 25 : 0; };
  const turn = (S, P, yaw, el, k) => {   // orbit round P (and scale by k): P keeps its place in the picture
    const c = S.p.clone().sub(P), v = [c.dot(S.B.r), c.dot(S.B.u), c.dot(S.B.b)], f = e => { const B = basis(yaw, e); return P.clone().addScaledVector(B.r, v[0] * k).addScaledVector(B.u, v[1] * k).addScaledVector(B.b, v[2] * k); };
    let e = clamp(el, EL0, EL1), p = f(e); if (p.y < floor(p.x, p.z)) { let a = S.el, b = e; for (let i = 0; i < 12; i++) { const m = (a + b) / 2, q = f(m); if (q.y < floor(q.x, q.z)) b = m; else a = m; } e = a; p = f(e); }
    return { p: limit(p), el: e };
  };
  const nearP = 0.45, zoomTo = (P, k, S) => {   // move straight towards / away from P; returns false when it cannot go further
    S = S || pose(); const v = S.p.clone().sub(P), l = v.length(); if (l < 1e-4) return false; let ok = true;
    if (k < 1 && l * k < nearP) { k = Math.min(1, nearP / l); ok = false; } if (k > 1 && l * k > 700) { k = Math.max(1, 700 / l); ok = false; }
    let p = P.clone().addScaledVector(v, k); const free = k > 1 || !!pitAt(P.x, P.z); if (!free && p.y < floor(p.x, p.z)) { let a = 1, b = k; for (let i = 0; i < 14; i++) { const m = (a + b) / 2, q = P.clone().addScaledVector(v, m); if (q.y < floor(q.x, q.z)) b = m; else a = m; } p = P.clone().addScaledVector(v, a); ok = false; }
    limit(p, free); put(p, S.yaw, S.el, P.clone().sub(p).dot(S.B.b) * -1); return ok;
  };

  // ---- glide after letting go, wheel easing, short flights ----
  let glide = null, acc = 0, wz = null, fly = null; const halt = () => { glide = null; acc = 0; fly = null; };
  const flight = (step, ms) => { halt(); fly = { step, ms, t: now() }; o.dirty(); };
  const ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const flyTo = (p1, D1, ms) => {   // same direction, new place: a steady zoom about the fixed point of the move
    const S = pose(), k = clamp(D1 / S.D, 0.0005, 2000); limit(p1, true);
    if (Math.abs(Math.log(k)) < 0.05) flight(u => put(S.p.clone().lerp(p1, u), S.yaw, S.el, S.D + (D1 - S.D) * u), ms);
    else { const F = p1.clone().addScaledVector(S.p, -k).divideScalar(1 - k); flight(u => { const q = Math.pow(k, u); put(u >= 1 ? p1 : F.clone().addScaledVector(S.p.clone().sub(F), q), S.yaw, S.el, S.D * q); }, ms); } };
  let last = now();
  const tick = t => {
    if (g && g.n === 2 && g.due) { g.due = false; move2(); }
    const dt = Math.min(60, Math.max(1, t - last)); last = t;
    if (fly) { const u = clamp((t - fly.t) / fly.ms, 0, 1), f = fly; if (u >= 1) fly = null; f.step(ease(u)); return; }
    if (acc) { const s = Math.abs(acc) < 0.0015 ? acc : acc * (1 - Math.exp(-dt / 55)); acc -= s; if (wz && !zoomTo(wz.P, Math.exp(s)) && s < 0) acc = 0; if (Math.abs(acc) < 1e-5) acc = 0; }
    if (glide) { const G = glide, S = pose(); G.a *= Math.exp(-dt / 190); if (G.a < 0.02) { glide = null; return; }
      if (G.v) put(limit(S.p.clone().addScaledVector(G.v, dt * G.a)), S.yaw, S.el, S.D); else { const yaw = S.yaw + G.w[0] * dt * G.a, T = turn(S, G.P, yaw, S.el + G.w[1] * dt * G.a, 1); put(T.p, yaw, T.el, Math.max(0.5, -G.P.clone().sub(T.p).dot(basis(yaw, T.el).b))); } }
  };

  // ---- pointers ----
  const pts = new Map(); let g = null, tapped = null, boxEl = null; const KY = 5.6, KE = 3.4;   // radians for a drag as tall as the picture
  const cursor = k => { dom.style.cursor = k === 'win' ? 'crosshair' : k === 'grab' ? (o.mode() === 'win' ? 'crosshair' : o.mode() === 'orbit' ? 'move' : 'grab') : k === 'orbit' ? 'move' : 'grabbing'; };
  const one = (id, q, kind, e, noTap) => { g = { n: 1, id, kind, x0: q[0], y0: q[1], t0: now(), moved: false, noTap: !!noTap, btn: e ? e.button : 0, thr: e && e.pointerType === 'mouse' ? 3 : 7, ox: 0, oy: 0 }; };
  const arm = () => { const x = g.x0, y = g.y0; g.moved = true; g.S = pose(); g.tr = [];
    if (g.kind === 'win') { cursor('win'); return; }
    let A = at(x, y, g.S); if (g.kind === 'orbit') { const C = at(W / 2, H / 2, g.S); if (!A.real || (C.real && A.z > C.z * 2.5 && A.z > 40)) A = C; if (A.z > 260) A = { P: g.S.p.clone().addScaledVector(rayOf(W / 2, H / 2, g.S.B), 60), z: 60 }; }
    g.P = A.P; g.D = Math.max(0.5, -g.P.clone().sub(g.S.p).dot(g.S.B.b)); g.flat = g.kind === 'pan' ? flatFor(g.S, g.P, x, y) : 0; cursor(g.kind); };
  const drag = (x, y, t) => { const S = g.S;
    if (g.kind === 'pan') { const p = slide(S, S.p, S.B, g.P, x, y, g.flat); if (!p) return; limit(p); put(p, S.yaw, S.el, g.D); g.tr.push([t, p]); }
    else if (g.kind === 'orbit') { const yaw = S.yaw - (x - g.x0) / H * KY, T = turn(S, g.P, yaw, S.el - (y - g.y0) / H * KE, 1); put(T.p, yaw, T.el, Math.max(0.5, -g.P.clone().sub(T.p).dot(basis(yaw, T.el).b))); g.tr.push([t, null, yaw, T.el]); }
    else if (g.kind === 'win') box(g.x0, g.y0, x, y); if (g.tr.length > 12) g.tr.shift(); };
  const letGo = t => { const L = g.tr, b = L[L.length - 1]; if (!b || t - b[0] > 70) return; let a = L.find(q => b[0] - q[0] < 110); if (a === b && L.length > 1 && b[0] - L[L.length - 2][0] < 260) a = L[L.length - 2]; if (!a || b[0] - a[0] < 8) return; const dt = b[0] - a[0];
    if (g.kind === 'pan') { const v = b[1].clone().sub(a[1]).divideScalar(dt); if (v.length() * 16 > g.D * 0.002) { const m = g.D * 0.006; if (v.length() > m) v.setLength(m); glide = { v, a: 1 }; } }
    else if (g.kind === 'orbit') { const w = [clamp((b[2] - a[2]) / dt, -0.0016, 0.0016), clamp((b[3] - a[3]) / dt, -0.0009, 0.0009)]; if (Math.hypot(w[0], w[1]) > 0.00025) glide = { w, P: g.P, a: 1 }; } };
  const two = () => { const k = [...pts.keys()], a = pts.get(k[0]), b = pts.get(k[1]); g = { n: 2, ids: [k[0], k[1]], a0: { ...a }, b0: { ...b }, st: 0, tr: [] }; box(); };
  const move2 = () => { const a = pts.get(g.ids[0]), b = pts.get(g.ids[1]); if (!a || !b) return; const dist = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y)), ang = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (!g.st) { const u = [a.x - g.a0.x, a.y - g.a0.y], v = [b.x - g.b0.x, b.y - g.b0.y], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]); if (Math.max(lu, lv) < 10) return;
      const d0 = Math.hypot(g.b0.x - g.a0.x, g.b0.y - g.a0.y), av = Math.hypot(u[0] + v[0], u[1] + v[1]) / 2, same = lu > 3.5 && lv > 3.5 && u[0] * v[0] + u[1] * v[1] > 0.5 * lu * lv && Math.abs(dist - d0) < 0.45 * av; if (Math.max(lu, lv) < 16 && Math.min(lu, lv) <= 3.5) return;
      g.st = same && o.mode() !== 'orbit' ? 2 : 1; g.S = pose(); g.d0 = dist; g.an0 = ang; g.mx = mx; g.my = my; const A = at(mx, my, g.S); g.P = A.P; g.flat = flatFor(g.S, g.P, mx, my); g.tw = 0; g.lk = null; }
    const S = g.S; if (g.st === 2) { const yaw = S.yaw - (mx - g.mx) / H * KY, T = turn(S, g.P, yaw, S.el - (my - g.my) / H * KE, 1); put(T.p, yaw, T.el, Math.max(0.5, -g.P.clone().sub(T.p).dot(basis(yaw, T.el).b))); return; }
    let w = ang - g.an0; w = Math.atan2(Math.sin(w), Math.cos(w)); if (g.lk == null && Math.abs(w) > 0.17) g.lk = Math.sign(w) * 0.17; const yaw = S.yaw + (g.lk == null || o.mode() === 'orbit' ? 0 : w - g.lk);
    const l = S.p.distanceTo(g.P); let k = g.d0 / dist; if (l * k < nearP) k = Math.min(1, nearP / l); if (l * k > 700) k = Math.max(1, 700 / l);
    const T = turn(S, g.P, yaw, S.el, k), B = basis(yaw, T.el), p = slide(S, T.p, B, g.P, mx, my, g.flat ? Math.max(g.flat, g.flat * k) : 0) || T.p; limit(p); put(p, yaw, T.el, Math.max(0.4, -g.P.clone().sub(p).dot(B.b))); };
  dom.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && pts.size) return; size(); halt(); try { dom.setPointerCapture(e.pointerId); } catch (_) { } const q = xy(e); pts.set(e.pointerId, { x: q[0], y: q[1] });
    if (pts.size === 1) { const m = o.mode(), alt = m === 'orbit' ? 'pan' : 'orbit'; one(e.pointerId, q, e.pointerType !== 'mouse' ? m : e.button === 1 ? (e.shiftKey ? 'orbit' : 'pan') : e.button === 2 ? alt : (e.shiftKey || e.ctrlKey || e.metaKey) && m !== 'win' ? alt : m, e); }
    else if (pts.size === 2) two(); else g = null; });
  dom.addEventListener('pointermove', e => { const c = pts.get(e.pointerId); if (!c) return; const q = xy(e); c.x = q[0]; c.y = q[1]; if (!g) return; if (g.n === 2) { g.due = true; o.dirty(); return; } if (g.id !== e.pointerId) return;
    if (!g.moved) { const dx = q[0] - g.x0, dy = q[1] - g.y0, l = Math.hypot(dx, dy); if (l < g.thr) return; if (g.kind !== 'win') { g.ox = dx / l * g.thr; g.oy = dy / l * g.thr; } arm(); } drag(q[0] - g.ox, q[1] - g.oy, e.timeStamp); });
  const end = (e, dead) => { if (!pts.has(e.pointerId)) return; const c = pts.get(e.pointerId); pts.delete(e.pointerId); const G = g; if (!G) { return; }
    if (G.n === 2) { if (G.due) { pts.set(e.pointerId, c); g = G; G.due = false; move2(); pts.delete(e.pointerId); } const k = [...pts.keys()][0]; if (k != null && G.ids.includes(e.pointerId)) { const r = pts.get(k); one(k, [r.x, r.y], o.mode() === 'win' ? 'pan' : o.mode(), null, true); } else if (k == null) g = null; return; }
    if (G.id !== e.pointerId) return; g = null; cursor('grab');
    if (G.moved) { if (dead) { box(); return; } if (G.kind === 'win') { box(); windowZoom(G.x0, G.y0, c.x, c.y); return; } g = G; letGo(e.timeStamp); g = null; o.dirty(); return; }
    if (dead || G.noTap || now() - G.t0 > 700) return; const t = now(), dbl = tapped && t - tapped.t < 340 && tapped.b === G.btn && Math.hypot(tapped.x - c.x, tapped.y - c.y) < 26; tapped = dbl ? null : { t, x: c.x, y: c.y, b: G.btn };
    if (G.btn === 1) { if (dbl) o.all(); return; } if (G.btn === 2) return;
    if (G.kind === 'win') { closer(c.x, c.y, 0.35); o.setMode(null); return; } if (dbl) { closer(c.x, c.y, 0.4); o.dbl(); return; } o.tap(e); };
  dom.addEventListener('pointerup', e => end(e, false)); dom.addEventListener('pointercancel', e => end(e, true)); dom.addEventListener('lostpointercapture', e => end(e, true));
  dom.addEventListener('contextmenu', e => e.preventDefault()); dom.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); dom.addEventListener('auxclick', e => e.preventDefault());
  dom.addEventListener('wheel', e => { e.preventDefault(); size(); const q = xy(e), t = now(); let d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1); if (e.ctrlKey && Math.abs(d) < 50) d *= 5; d = clamp(d, -260, 260); if (!d) return;
    glide = null; fly = null; if (!wz || Math.hypot(q[0] - wz.x, q[1] - wz.y) > 3 || t - wz.t > 800) { acc = 0; wz = { x: q[0], y: q[1], P: at(q[0], q[1]).P }; } wz.t = t; acc = clamp(acc + d * 0.0021, -2.2, 2.2); o.dirty(); }, { passive: false });

  // ---- commands ----
  const closer = (x, y, k) => { const S = pose(), P = at(x, y, S).P, v = S.p.clone().sub(P), l = v.length(); if (k < 1) k = Math.min(1, Math.max(k, 0.9 / l)); const p = P.clone().addScaledVector(v, k), D = Math.max(0.5, -P.clone().sub(p).dot(S.B.b));
    const S1 = { ...S, D: D / k }; put(S.p, S.yaw, S.el, S1.D); flyTo(p, D, 330); };
  const windowZoom = (x0, y0, x1, y1) => { const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; o.setMode(null); if (w < 8 && h < 8) { closer(cx, cy, 0.35); return; } const S = pose(), Z = [];
    for (const i of [-0.3, 0, 0.3]) for (const j of [-0.3, 0, 0.3]) { const z = hit(cx + i * w, cy + j * h); if (z != null) Z.push(z); } Z.sort((a, b) => a - b); const z = Z.length ? Z[Math.floor(Z.length * 0.34)] : at(cx, cy, S).z, k = clamp(Math.max(w / W, h / H), 0.02, 1);
    const P = S.p.clone().addScaledVector(rayOf(cx, cy, S.B), z), D = Math.max(0.7, z * k); put(S.p, S.yaw, S.el, z); flyTo(P.addScaledVector(S.B.b, D), D, 480); };
  const box = (x0, y0, x1, y1) => { if (x0 == null) { if (boxEl) { boxEl.remove(); boxEl = null; } return; } if (!boxEl) { boxEl = document.createElement('div'); boxEl.className = 'd3sel'; dom.parentNode.appendChild(boxEl); }
    boxEl.style.cssText = 'left:' + Math.min(x0, x1) + 'px;top:' + Math.min(y0, y1) + 'px;width:' + Math.abs(x1 - x0) + 'px;height:' + Math.abs(y1 - y0) + 'px'; };
  cursor('grab');
  return { tick, halt, fresh: () => { soft = null; }, at: (x, y) => { size(); return at(x, y); }, warm: () => { try { size(); hit(W / 2, H / 2); } catch (e) { } }, reset: () => { halt(); wz = null; nearFor(ctl.target.distanceTo(cam.position)); }, mode: () => cursor('grab'),
    zoom: k => { size(); closer(W / 2, H / 2, k); }, windowZoom: (a, b, c, d) => { size(); windowZoom(a, b, c, d); }, busy: () => !!(fly || acc || glide || g) };
}
