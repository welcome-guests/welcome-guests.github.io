/*
 * Tilak: Sunday 7 March, 10 AM. No people: the morning is laid ready for them.
 *
 * A grand decorated chamber of a Hindu palace: a colonnaded hall of carved
 * square sandstone pillars with bracket capitals, an open front veranda and a
 * flat, painted maroon-and-gold ceiling chamber lit through jaali screens.
 * At the far end a step rises to a ceremonial dais before a garlanded toran
 * backdrop: a brass thali with kumkum, sandalwood and rice, a kalash with
 * mango leaves and a coconut, two low draped seats, diyas and a rangoli.
 * Rose and marigold swags hang between the pillars and morning sun slants in
 * through the lattice as petals drift across the marble floor.
 *
 * Origin: the middle of the hall's open front on the ground; the hall runs
 * back to z = -DEPTH (local). The camera stands in the front colonnade,
 * looking through it at the dais.
 */
import { THREE, clamp, lerp, smooth, rng, col, box, cyl, swag, groundShade,
         Garlands, PointSet, pointKit, GLOW_F, HALO_F, FLAME_F, PETAL_F, diyaBowls,
         worldUV, stoneTexture, jaaliTexture, rangoliTexture, rangoli, Q, tag } from '../lib.js';
import { tinted, merge } from '../../immersive/kit.js';
import { keyed, cols } from '../timeline.js';
import { TILAK } from '../land.js';
import { SUNRISE } from '../sky.js';

var HALF = 11, DEPTH = 26, CZ = -21, CHAMBER = -15, ROOF = 7.0;
var PZ = [-2.2, -7.6, -13.0, -18.4, -24.0];
var C = cols(['px', 'py', 'pz', 'tx', 'ty', 'tz', 'tod']);
var WIDE = keyed([
  //  at   px   py   pz    tx    ty    tz    tod
  [0,      3.0, 8.6,  1.6, -1.2, 1.6, -21,  9.3],
  [0.32,   2.5, 2.8, -2.0, -1.3, 2.0, -21,  9.5],
  [1,      1.4, 2.3, -5.2, -1.0, 1.8, -21,  9.8]
]);
var TALL = keyed([
  [0,      0,   9.0,  1.4,  0,   1.8, -21,  9.3],
  [0.32,   0,   2.9, -1.8,  0,   2.5, -21,  9.5],
  [1,      0,   2.4, -4.8,  0,   2.3, -21,  9.8]
]);
export function pose(u, out, f) {
  var row = (f.aspect < 0.9 ? TALL : WIDE)(u), o = TILAK;
  out.pos.set(o.x + row[C.px], row[C.py], o.z + row[C.pz]);
  out.tgt.set(o.x + row[C.tx], row[C.ty], o.z + row[C.tz]);
  out.tod = row[C.tod];
  out.mist = 0;
}

// The sun's direction at about 9:30 in the morning (as sky.js places it).
function sunAt(h) {
  var s = (h - 6) / 12.3, phi = lerp(SUNRISE, Math.PI, s), el = Math.sin(Math.PI * s) * 1.22;
  return new THREE.Vector3(Math.sin(phi) * Math.cos(el), Math.sin(el), Math.cos(phi) * Math.cos(el));
}

// A squared, carved palace pillar with a stepped bracket capital (no arches).
function pillar(g, x, z, H, P) {
  box(g, x - 0.44, x + 0.44, 0.4, 0.72, z - 0.44, z + 0.44, P.sand);
  box(g, x - 0.35, x + 0.35, 0.72, 0.92, z - 0.35, z + 0.35, P.red);
  box(g, x - 0.28, x + 0.28, 0.92, H - 1.15, z - 0.28, z + 0.28, P.cream);
  [1.9, 3.3, H - 2.1].forEach(function (y) {
    box(g, x - 0.33, x + 0.33, y, y + 0.13, z - 0.33, z + 0.33, P.sand);
  });
  box(g, x - 0.38, x + 0.38, H - 1.15, H - 0.62, z - 0.38, z + 0.38, P.red);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
    g.push(tinted(new THREE.BoxGeometry(0.13, 0.78, 0.13).rotateZ(q[0] * 0.52).translate(x + q[0] * 0.42, H - 0.92, z + q[1] * 0.4), P.red));
  });
  box(g, x - 0.56, x + 0.56, H - 0.62, H - 0.34, z - 0.56, z + 0.56, P.sand);
  box(g, x - 0.64, x + 0.64, H - 0.34, H, z - 0.64, z + 0.64, P.gold);
}

export function build(W) {
  var small = W.small, o = TILAK, r = rng(707);
  var group = new THREE.Group();
  group.position.set(o.x, 0, o.z);
  var U = { uTime: { value: 0 }, uScale: { value: 600 }, uFogD: { value: 0.004 }, uLit: { value: 1 } };
  var pk = pointKit(U, group);
  var G = new Garlands();
  var g = [], glow = [], lamps = new PointSet();
  var P = { stone: '#d9b48a', sand: '#e8cba4', cream: '#f7ebd5', red: '#9e3b32',
            maroon: '#6d1d28', gold: '#d9a441', jaali: '#f0dcb8' };
  var CREAM = '#fff6e6', BRASS = '#d4a83c', ROSE = '#c21e3a', PINK = '#e8788a', LEAF = '#3d7a24';
  lamps.add(0, 1.0, CZ + 0.6, 0, r(), 0, 1);

  // ── The marble floor and its inlaid borders ────────────────────────────
  box(g, -HALF - 1.2, HALF + 1.2, 0, 0.4, -DEPTH - 1.2, 1.6, P.stone);
  box(g, -HALF - 1.35, HALF + 1.35, 0, 0.12, -DEPTH - 1.35, 1.75, P.red);
  var ft = stoneTexture().clone(); ft.needsUpdate = true; ft.repeat.set(HALF, DEPTH / 2);
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, DEPTH + 1).rotateX(-Math.PI / 2).translate(0, 0.41, -DEPTH / 2 + 0.5),
    new THREE.MeshPhongMaterial({ color: '#f6e8cd', map: ft, specular: '#8a6a40', shininess: 55, emissive: '#3a220c' })));
  // A red runner with gold edging leading to the dais, and a floor rangoli.
  box(g, -1.35, 1.35, 0.41, 0.435, CZ + 2.6, -0.6, P.maroon);
  [-1, 1].forEach(function (s) { box(g, s * 1.35 - 0.07, s * 1.35 + 0.07, 0.41, 0.44, CZ + 2.6, -0.6, P.gold); });
  var rangoliMat = new THREE.MeshLambertMaterial({ map: rangoliTexture(), transparent: true, depthWrite: false, emissive: '#2a0c04' });
  rangoli(group, rangoliMat, 0, 0.43, CZ + 5.0, 3.0, 0.2);

  // ── Carved pillars, beams and the painted ceiling ──────────────────────
  PZ.forEach(function (z, i) {
    [-HALF + 0.9, HALF - 0.9].forEach(function (x) { pillar(g, x, z, ROOF, P); });
    if (i < 3) [-5.4, 5.4].forEach(function (x) { pillar(g, x, z, ROOF, P); });
  });
  [-HALF + 0.9, -5.4, 5.4, HALF - 0.9].forEach(function (x) {
    box(g, x - 0.32, x + 0.32, ROOF - 0.46, ROOF - 0.05, -DEPTH, -1.4, P.red);
    box(g, x - 0.36, x + 0.36, ROOF - 0.08, ROOF, -DEPTH, -1.4, P.gold);
  });
  PZ.forEach(function (z) {
    box(g, -HALF, HALF, ROOF - 0.38, ROOF, z - 0.28, z + 0.28, P.red);
    for (var dx = -HALF + 0.5; dx < HALF; dx += 0.85) box(g, dx - 0.11, dx + 0.11, ROOF - 0.48, ROOF - 0.36, z - 0.3, z + 0.3, P.gold);
  });
  // The solid ceiling covers the chamber; the front veranda stays open to the sky.
  box(g, -HALF - 0.4, HALF + 0.4, ROOF, ROOF + 0.34, -DEPTH - 0.4, CHAMBER, P.sand);
  box(g, -HALF - 0.55, HALF + 0.55, ROOF + 0.34, ROOF + 0.52, -DEPTH - 0.55, CHAMBER + 0.15, P.red);
  for (var mx = -HALF; mx <= HALF + 0.01; mx += 1.1) {
    box(g, mx - 0.28, mx + 0.28, ROOF + 0.52, ROOF + 0.92, CHAMBER - 0.28, CHAMBER + 0.12, P.cream);
  }
  var cc = document.createElement('canvas'); cc.width = cc.height = 256;
  var cx = cc.getContext('2d');
  cx.fillStyle = '#6d1d28'; cx.fillRect(0, 0, 256, 256);
  cx.strokeStyle = '#d9a441'; cx.lineWidth = 5; cx.strokeRect(10, 10, 236, 236);
  cx.lineWidth = 2; cx.strokeRect(26, 26, 204, 204);
  cx.fillStyle = '#c99436'; cx.beginPath();
  for (var ck = 0; ck < 16; ck++) { var ca = ck / 16 * Math.PI * 2, cr = ck % 2 ? 30 : 64; cx.lineTo(128 + Math.cos(ca) * cr, 128 + Math.sin(ca) * cr); }
  cx.closePath(); cx.fill();
  cx.fillStyle = '#f2d28a'; cx.beginPath(); cx.arc(128, 128, 14, 0, 7); cx.fill();
  var ceilTex = new THREE.CanvasTexture(cc); ceilTex.colorSpace = THREE.SRGBColorSpace;
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(3, 1.6);
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, DEPTH + CHAMBER).rotateX(Math.PI / 2).translate(0, ROOF - 0.02, (CHAMBER - DEPTH) / 2),
    new THREE.MeshLambertMaterial({ map: ceilTex, emissive: '#2a0e08', side: THREE.DoubleSide })));

  // ── Side walls: carved dado, jaali lattice screens and jharokha balconies ─
  var jt = jaaliTexture(P.jaali); jt.repeat.set(3.4, 1.2);
  [-1, 1].forEach(function (s) {
    var x = s * HALF;
    box(g, x - 0.24, x + 0.24, 0.4, 2.75, -DEPTH, CHAMBER, P.sand);
    box(g, x - s * 0.28 - 0.04, x - s * 0.28 + 0.04, 0.4, 0.62, -DEPTH, CHAMBER, P.gold);
    box(g, x - 0.26, x + 0.26, 2.75, 2.95, -DEPTH - 0.1, CHAMBER + 0.1, P.cream);
    box(g, x - 0.24, x + 0.24, 5.85, ROOF, -DEPTH, CHAMBER, P.sand);
    box(g, x - 0.28, x + 0.28, 5.75, 5.95, -DEPTH - 0.1, CHAMBER + 0.1, P.cream);
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(DEPTH + CHAMBER, 2.9).translate(0, 4.35, (CHAMBER - DEPTH) / 2),
      new THREE.MeshLambertMaterial({ map: jt, alphaTest: 0.5, side: THREE.DoubleSide }));
    screen.rotation.y = s * Math.PI / 2; screen.position.x = x - s * 0.06;
    group.add(screen);
    // Morning light glowing through the lattice from outside.
    box(glow, x + s * 0.06, x + s * 0.09, 2.9, 5.8, -DEPTH + 0.1, CHAMBER - 0.1, col('#ffdfa8'));
    // Two projecting jharokha balconies with carved brackets and sloping chajjas.
    [-18.6, -23.4].forEach(function (z) {
      var xi = x - s * 0.85;
      box(g, Math.min(x, xi) - 0.1, Math.max(x, xi) + 0.1, 3.1, 3.32, z - 1.05, z + 1.05, P.red);
      box(g, xi - 0.12, xi + 0.12, 3.32, 4.05, z - 1.0, z + 1.0, P.cream);
      for (var bz = z - 0.9; bz <= z + 0.91; bz += 0.45) box(g, xi - 0.16, xi + 0.16, 3.34, 4.02, bz - 0.07, bz + 0.07, P.sand);
      box(g, Math.min(x, xi) - 0.15, Math.max(x, xi) + 0.15, 4.02, 4.16, z - 1.1, z + 1.1, P.red);
      box(g, Math.min(x, xi) - 0.3, Math.max(x, xi) + 0.3, 5.75, 5.92, z - 1.2, z + 1.2, P.red);
      box(g, Math.min(x, xi) - 0.18, Math.max(x, xi) + 0.18, 5.92, 6.08, z - 1.05, z + 1.05, P.gold);
    });
  });

  // ── The back wall and its garlanded ceremonial backdrop ─────────────────
  box(g, -HALF, HALF, 0.4, ROOF + 0.52, -DEPTH - 0.45, -DEPTH, P.sand);
  [-9.4, -6.4, 6.4, 9.4].forEach(function (x) {
    box(g, x - 0.26, x + 0.26, 0.4, ROOF, -DEPTH + 0.02, -DEPTH + 0.34, P.cream);
  });
  box(g, -5.0, 5.0, 0.4, 6.1, -DEPTH + 0.02, -DEPTH + 0.16, P.maroon);
  box(g, -5.2, 5.2, 6.1, 6.36, -DEPTH + 0.01, -DEPTH + 0.26, P.gold);
  [-1, 1].forEach(function (s) { box(g, s * 5.0 - 0.1, s * 5.0 + 0.1, 0.4, 6.36, -DEPTH + 0.01, -DEPTH + 0.26, P.gold); });
  var BZ = -DEPTH + 0.32;
  G.garlandTo([-4.95, 5.9, BZ], [4.95, 5.9, BZ], 0.35, small ? 20 : 32, 0.065);
  G.garlandTo([-4.95, 1.05, BZ], [-4.95, 5.9, BZ], 0.12, small ? 10 : 16, 0.055);
  G.garlandTo([4.95, 1.05, BZ], [4.95, 5.9, BZ], 0.12, small ? 10 : 16, 0.055);
  // A mango-leaf toran with roses across the top: the wedding's ceremonial welcome.
  swag([-5.0, 6.36, BZ], [5.0, 6.36, BZ], 0.46, small ? 20 : 34, function (x, y, z, t, k) {
    G.ball(x, y, z, 0.06, k % 3 === 1 ? G.ROSE : null);
    g.push(tinted(new THREE.ConeGeometry(0.055, 0.34, 4).scale(1, 1, 0.3).rotateX(Math.PI).translate(x, y - 0.22, z + 0.02), k % 2 ? LEAF : '#4f8e2e'));
  });

  // ── The dais: the tilak altar, seats, kalash and diyas ──────────────────
  box(g, -3.8, 3.8, 0.4, 0.72, CZ - 3.4, CZ + 3.4, P.sand);
  box(g, -3.55, 3.55, 0.72, 0.98, CZ - 3.15, CZ + 3.15, CREAM);
  box(g, -3.6, 3.6, 0.7, 0.76, CZ + 3.15, CZ + 3.4, P.gold);
  box(g, -1.7, 1.7, 0.98, 1.08, CZ - 0.7, CZ + 0.7, CREAM);
  var altar = 1.08;
  // A brass thali holding kumkum, sandalwood paste and rice, with a tilak spoon.
  g.push(tinted(new THREE.CylinderGeometry(0.48, 0.42, 0.05, 18).translate(0, altar + 0.025, CZ + 0.12), BRASS));
  g.push(tinted(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 14).translate(-0.16, altar + 0.06, CZ + 0.12), '#c8142a'));
  g.push(tinted(new THREE.CylinderGeometry(0.12, 0.12, 0.025, 14).translate(0.15, altar + 0.06, CZ + 0.18), '#d8a878'));
  g.push(tinted(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14).translate(0.02, altar + 0.06, CZ - 0.08), CREAM));
  box(g, -0.02, 0.02, altar + 0.05, altar + 0.08, CZ + 0.24, CZ + 0.56, BRASS);
  g.push(tinted(new THREE.SphereGeometry(0.05, 8, 6).translate(0, altar + 0.08, CZ + 0.58), BRASS));
  // Two low seats draped in cream and saffron, with marigolds along their edge.
  [-1.05, 1.05].forEach(function (x) {
    box(g, x - 0.42, x + 0.42, 0.98, 1.18, CZ - 1.7, CZ - 1.2, '#8a5226');
    box(g, x - 0.39, x + 0.39, 1.18, 1.22, CZ - 1.68, CZ - 1.22, CREAM);
    for (var k = 0; k < 8; k++) G.ball(x - 0.36 + k * 0.1, 1.24, CZ - 1.21, 0.035, k % 3 === 0 ? G.ROSE : null);
  });
  // A brass kalash with mango leaves and a coconut, beside small spice bowls.
  var kal = [[0, 0], [0.09, 0.01], [0.17, 0.09], [0.19, 0.16], [0.15, 0.25], [0.075, 0.31], [0.07, 0.35], [0.11, 0.38], [0.1, 0.4], [0, 0.4]]
    .map(function (p) { return new THREE.Vector2(p[0] * 1.25, p[1] * 1.25); });
  g.push(tinted(new THREE.LatheGeometry(kal, small ? 12 : 16).translate(1.35, altar, CZ - 0.4), BRASS));
  g.push(tinted(new THREE.SphereGeometry(0.12, 10, 6).translate(1.35, altar + 0.62, CZ - 0.4), '#8a5a2e'));
  for (var kk = 0; kk < 6; kk++) g.push(tinted(new THREE.ConeGeometry(0.04, 0.28, 4).rotateZ(-1.15).translate(0.15, altar + 0.54, 0).rotateY(kk / 6 * Math.PI * 2).translate(1.35, 0, CZ - 0.4), LEAF));
  [[-1.35, CZ + 0.25, '#c8142a'], [-1.1, CZ + 0.1, '#f4c21a'], [-1.1, CZ + 0.4, CREAM]].forEach(function (b) {
    g.push(tinted(new THREE.CylinderGeometry(0.11, 0.08, 0.06, 12).translate(b[0], altar + 0.03, b[1]), BRASS));
    g.push(tinted(new THREE.CylinderGeometry(0.095, 0.095, 0.015, 12).translate(b[0], altar + 0.065, b[1]), b[2]));
  });
  // Diyas along the dais step, round the altar, and hanging from the beams.
  [[-2.4, CZ + 2.9], [2.4, CZ + 2.9], [-2.6, CZ - 2.9], [2.6, CZ - 2.9], [-0.85, CZ + 1.0], [0.85, CZ + 1.0]].forEach(function (p) {
    lamps.add(p[0], 0.98, p[1], 0, r(), 0, 1);
  });
  [[-3.2, -17.0], [3.2, -17.0], [-3.2, -22.5], [3.2, -22.5]].forEach(function (p) {
    cyl(g, p[0], p[1], 4.65, ROOF - 0.4, 0.025, BRASS, 6);
    g.push(tinted(new THREE.CylinderGeometry(0.18, 0.1, 0.16, 8).translate(p[0], 4.58, p[1]), BRASS));
    lamps.add(p[0], 4.6, p[1], 0, r(), 0, 1);
  });
  group.add(diyaBowls(lamps, 1.1, small ? 8 : 12));
  pk.add(lamps, 'vec4 place(){ vCol = vec3(1.0, 0.62, 0.28); return vec4(position + vec3(0.0, 0.18, 0.0), 0.85 + 0.15 * sin(uTime * 7.0 + aData.y * 30.0)); }\n',
    [[HALO_F, 0.45, 1.9, 1, false, 2], [FLAME_F, 0.18, 1.5, 2]]);

  // ── garlands, marigold-wound pillars and hanging strands ─────────────────
  PZ.slice(0, 4).forEach(function (z, i) {
    var zn = PZ[i + 1];
    [-HALF + 0.9, HALF - 0.9].forEach(function (x) {
      G.garlandTo([x, ROOF - 1.35, z], [x, ROOF - 1.35, zn], 0.55, small ? 12 : 18, 0.06);
    });
    G.garlandTo([-HALF + 0.9, ROOF - 1.2, z], [HALF - 0.9, ROOF - 1.2, z], 1.05, small ? 18 : 28, 0.065);
    for (var sx = -HALF + 2.5; sx <= HALF - 2.5; sx += 3.0) G.strand(sx, ROOF - 0.5, z, 8, 0.11, 0.05, 4);
  });
  [-HALF + 0.9, -5.4, 5.4, HALF - 0.9].forEach(function (x, pi) {
    for (var my = 1.2; my < ROOF - 1.5; my += 0.36) {
      var a = my * 2.6 + pi;
      G.ball(x + Math.cos(a) * 0.35, my, PZ[0] + Math.sin(a) * 0.35, 0.055, G.MARI[(Math.round(my * 3) + pi) % G.MARI.length]);
    }
  });
  // Rose and marigold petals scattered over the marble floor.
  var spots = [];
  for (var k = 0; k < (small ? 160 : 260); k++) {
    var px = (r() - 0.5) * (HALF * 2 - 2), pz = -1 - r() * (DEPTH - 2);
    if (Math.abs(px) < 3.7 && Math.abs(pz - CZ) < 3.4) continue;
    spots.push([px, 0.44 + r() * 0.015, pz]);
  }
  var pCols = [ROSE, PINK, '#ffb21a', '#ffd04a', '#fff0d8', '#b0122c'].map(col);
  var petals = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide, emissive: '#2a0808' }), spots.length);
  var mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3();
  spots.forEach(function (p, j) {
    petals.setMatrixAt(j, mtx.compose(ps.set(p[0], p[1], p[2]), q4.setFromEuler(e3.set(r() * 0.25, r() * 6, r() * 0.25)), sc.set(0.055, 1, 0.035)));
    petals.setColorAt(j, pCols[j % pCols.length]);
  });
  petals.userData.thin = true;
  group.add(petals);

  // ── Assemble ───────────────────────────────────────────────────────────
  var stone = merge(g);
  groundShade(stone, 0, 2.4, 0.9);
  worldUV(stone, 2);
  group.add(new THREE.Mesh(stone, new THREE.MeshLambertMaterial({ vertexColors: true, map: stoneTexture() })));
  var glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true, color: '#9a8a7a' });
  group.add(new THREE.Mesh(merge(glow), glowMat));
  group.add(G.mesh('#5a2600', small));

  // ── Morning sunbeams through the jaali ─────────────────────────────────
  var sun = sunAt(9.5), down = sun.clone().negate();
  var beamU = { uAmt: { value: 1 }, uCol: { value: col('#ffe0b0') } };
  var beamMat = new THREE.ShaderMaterial({
    uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying float vT; varying float vF; void main(){ vT = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0);\n' +
      ' vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uAmt; uniform vec3 uCol; varying float vT; varying float vF;\n' +
      'void main(){ float a = smoothstep(0.0, 0.25, vT) * (1.0 - smoothstep(0.55, 1.0, vT)) * pow(vF, 2.2) * 0.13 * uAmt;\n' +
      ' gl_FragColor = vec4(uCol * a, a);\n #include <colorspace_fragment>\n}'
  });
  var beamGeo = new THREE.CylinderGeometry(0.55, 0.9, 1, 12, 1, true).translate(0, -0.5, 0);
  var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), down);
  [-16.5, -19, -21.5, -24].forEach(function (z, i) {
    var start = new THREE.Vector3(HALF - 0.35, 5.5, z), len = 5.5 / -down.y * 0.98;
    var m = new THREE.Mesh(beamGeo, beamMat);
    m.position.copy(start); m.quaternion.copy(q); m.scale.set(i % 2 ? 0.9 : 1.1, len, i % 2 ? 0.9 : 1.1);
    m.renderOrder = 9; m.frustumCulled = false;
    group.add(m);
  });
  // Motes in the morning air.
  var motes = new PointSet();
  for (k = 0; k < (small ? 130 : 220); k++) motes.add((r() - 0.5) * HALF * 1.8, 0.5 + r() * 5.8, -1 - r() * (DEPTH - 2), 0, r(), 0, 0.6 + r() * 0.6, col(k % 3 ? '#fff0c8' : '#ffd8e0'));
  tag(pk.add(motes,
    'vec4 place(){ float s = aData.y;\n' +
    ' vec3 p = position + vec3(sin(uTime * 0.12 + s * 30.0) * 0.5, sin(uTime * 0.2 + s * 17.0) * 0.22, cos(uTime * 0.11 + s * 23.0) * 0.5);\n' +
    ' return vec4(p, 0.32 * (0.6 + 0.4 * sin(uTime * 0.9 + s * 40.0))); }\n',
    [[GLOW_F, 0.045, 1.1, 3, false, 1.0]]), 'pts');
  // Rose and marigold petals drifting through the hall.
  var air = new PointSet(), aCols = [ROSE, PINK, '#ffb21a', '#ffd04a', '#fff0d8', '#c21e3a'].map(col);
  for (k = 0; k < (small ? 80 : 140); k++) air.add((r() - 0.5) * HALF * 1.8, r() * 6, -1 - r() * (DEPTH - 2), 0, r(), 0, 0.8 + r() * 0.5, aCols[k % aCols.length]);
  tag(pk.add(air,
    'vec4 place(){ vec3 B = vec3(' + (HALF * 1.8).toFixed(1) + ', 6.0, ' + (DEPTH - 2).toFixed(1) + '), O = vec3(' + (-HALF * 0.9).toFixed(1) + ', 0.0, ' + (-DEPTH + 1).toFixed(1) + '); float s = aData.y;\n' +
    ' vec3 p = position + vec3(uTime * 0.22 + sin(uTime * 0.7 + s * 20.0) * 0.45, -uTime * (0.18 + s * 0.2), sin(uTime * 0.45 + s * 9.0) * 0.45);\n' +
    ' p = O + mod(p - O, B); vCol = aCol * uLit; return vec4(p, 0.95); }\n',
    [[PETAL_F, 0.11, 1.4, 7, true, 1.3]]), 'pts');

  var roseHaze = col('#ffe0c8'), warm = col('#fff4dc');
  function frame(f) {
    var P = f.P, w = f.w;
    U.uTime.value = f.time; U.uScale.value = f.pxScale; U.uFogD.value = f.fogD * 0.5;
    U.uLit.value = clamp(P.hi * 0.65 + 0.15, 0.5, 1.2);
    // A soft rose warmth over the hall while we are here.
    P.hor.lerp(roseHaze, 0.22 * w); P.hs.lerp(warm, 0.18 * w); P.fd *= 1 + 0.45 * w;
    beamU.uAmt.value = clamp(P.si / 2, 0, 1) * (0.4 + 0.6 * w);
    var fl = f.reduce ? 1 : 0.9 + 0.1 * Math.sin(f.time * 7.6);
    W.lamp(o.x, 1.4, o.z + CZ + 0.6, '#ffb46a', 2.0 * fl, 6, 1.8);
  }
  return { group: group, frame: frame };
}
