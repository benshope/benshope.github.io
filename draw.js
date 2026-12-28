// Draws the stack: each world is a square of land in the town's own view (two across to one down), on a solid block of ground, one above another on the bare page.
import { ART, FINE } from './art/worlds.js';
import { N, BANK, BUILD, STEP, DELAY, TRAIN, LINK, noise } from './world.js';
export const HALF = N * 48, DEEP = N * 48, PITCH = DEEP + 6, UP = 58.8, CRUST = [70, 78, 86], HEAD = 190;
let L = null, T = [];    // the land all three worlds stand on, and which worlds they are
for (const k in ART) for (const F of ART[k]) F.p = k[0];    // each world's pictures are in a sheet of its own
export const base = e => (2 - e) * PITCH, at = (e, x, y, z = 0) => [(x - y) * 48, base(e) + (x + y) * 24 - (z + L.high(x, y)) * UP];
/** The nearest ground under a point on the screen, looking from the front of the land to the back. */
export function ground(e, X, Y) { const d = X / 48, far = Math.abs(d); for (let s = 2 * N - far; s >= far; s -= .04) { const x = (s + d) / 2, y = (s - d) / 2; if (base(e) + s * 24 - L.high(x, y) * UP <= Y) return s > 2 * N - far - .05 && Y - (base(e) + s * 24 - L.high(x, y) * UP) > 3 ? null : [x, y]; } return null; }
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
const sheets = {}, solid = {}; let land = [], edge = null;
async function sheet(p) {
  const got = await fetch(new URL(`./art/${p}.webp`, import.meta.url)); if (!got.ok) throw new Error(`No art for ${p}`); const i = await createImageBitmap(await got.blob()); let k = i;    // not Image.decode, which waits for the tab to come to the front
  const S = [i];
  for (let s = 2; s <= 4; s *= 2) { const c = canvas(Math.ceil(i.width / s), Math.ceil(i.height / s)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, i.width / s, i.height / s); S.push(k = c); }
  sheets[p] = S; const c = S[2]; solid[p] = [c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width];    // for clicks: which parts of a picture are really there
}
export async function load(w) {
  L = w.land; T = w.stack; const ready = Promise.all(T.map(W => sheet(W.p))); land = await made(T);
  edge = new Path2D(); const p = []; for (let t = 0; t <= N; t += .25) p.push([t, 0]); for (let t = 0; t <= N; t += .25) p.push([N, t]); for (let t = N; t >= 0; t -= .25) p.push([t, N]); for (let t = N; t >= 0; t -= .25) p.push([0, t]); p.forEach(([x, y], k) => { const [X, Y] = at(2, x, y); k ? edge.lineTo(X, Y) : edge.moveTo(X, Y); });
  await ready; reach(w);
}
const made = async T => (await surfaces(T)).map((c, e) => [c, crust(e, T)]);
/** Get ready to show another three worlds while the old ones still run; `turn` changes them over once everything is there. */
export async function change(w, stack, turn) { const [next] = await Promise.all([made(stack), ...stack.map(W => sheets[W.p] || sheet(W.p))]); turn(); T = w.stack; land = next; reach(w); }

/** The box the whole stack fills on this map: [left, top, width, height]. Only the top world can reach above itself. */
export let FULL = null;
function reach(w) { let top = base(2), left = -HALF, right = HALF; const tall = (F, x, y, s) => { for (let e = 0; e < 3; e++) { const [X, Y] = at(e, x, y), z = s / FINE; top = Math.min(top, Y - F[5] * z); left = Math.min(left, X - F[4] * z); right = Math.max(right, X + (F[2] - F[4]) * z); } }; for (const s of w.sites) tall(f(T[2].p + '_tree', s.kind), s.x, s.y, tree(2)); for (const k of Object.keys(L.places)) tall(f(model(T[2].p, k)), ...L.places[k], 1); L.plots.forEach((p, i) => tall(f(T[2].p + '_tower' + i % 2), ...p, 1)); for (let t = 0; t <= N; t += .5) top = Math.min(top, at(2, t, 0)[1], at(2, 0, t)[1]); FULL = [left, top, right - left, base(0) + DEEP + CRUST[0] - top]; }

// ---- The land: each column of the picture is walked from front to back, so near hills hide what lies behind them. All three worlds are coloured in the one walk.
const LOOK = {
  x: { grass: [[102, 120, 56], [138, 146, 76], [72, 95, 46]], own: [146, 80, 54], water: [[72, 104, 72], [142, 154, 108]], road: [146, 102, 70], edge: [104, 92, 54], bank: [160, 118, 80], dots: [150, 122, 58], wide: .40, soft: 1 },
  d: { grass: [[128, 118, 54], [160, 142, 74], [100, 94, 42]], own: [122, 88, 58], water: [[70, 90, 76], [122, 138, 108]], road: [150, 124, 88], edge: [122, 106, 66], bank: [150, 132, 94], dots: [190, 168, 92], wide: .36, soft: 1, bridge: '#6b4a2c' },
  p: { grass: [[202, 172, 112], [220, 194, 140], [168, 150, 86]], own: [204, 146, 92], water: [[52, 128, 124], [138, 190, 166]], road: [166, 126, 82], edge: [186, 150, 98], bank: [230, 208, 158], dots: [128, 142, 66], wide: .38, soft: 1, bridge: '#6b4526' },
  h: { grass: [[116, 116, 76], [142, 134, 94], [92, 96, 64]], own: [104, 86, 94], water: [[56, 80, 74], [112, 138, 118]], road: [148, 130, 112], edge: [112, 102, 78], bank: [118, 108, 90], dots: [158, 104, 50], wide: .36, soft: 1, bridge: '#3d353a' },
  w: { grass: [[230, 235, 241], [241, 244, 248], [217, 225, 234]], bare: [196, 210, 226], own: [146, 172, 194], water: [[84, 126, 146], [172, 204, 216]], road: [198, 200, 204], edge: [212, 218, 224], bank: [188, 204, 216], dots: [250, 252, 254], wide: .38, soft: 1, rails: 1, bridge: '#6b4a32' },
  m: { grass: [[98, 130, 60], [128, 154, 82], [78, 108, 50]], own: [150, 138, 122], water: [[64, 102, 106], [120, 154, 148]], road: [98, 95, 91], edge: [186, 179, 165], bank: [176, 168, 148], dots: [178, 190, 112], wide: .5, lines: 1, bridge: '#d8d0bf' },
  f: { grass: [[156, 176, 138], [184, 198, 164], [134, 158, 120]], own: [212, 197, 168], water: [[112, 154, 146], [166, 196, 184]], road: [208, 197, 172], edge: [174, 160, 132], bank: [182, 170, 140], dots: [224, 190, 178], wide: .42, strip: 1, bridge: '#b98a5a' },
  s: { grass: [[140, 104, 102], [170, 130, 118], [108, 80, 88]], own: [114, 78, 92], water: [[88, 146, 114], [172, 206, 158]], road: [118, 106, 100], edge: [156, 108, 76], bank: [176, 134, 114], dots: [204, 168, 140], wide: .44, bridge: '#9c5a34' }}, WEATHER = { meadow: [1, 1, 1], dry: [1.05, .99, .92], autumn: [1.04, .96, .92], moor: [.97, .98, 1.04] };    // each time has its own land, water and earth; the weather only leans on them
const SUN = [.4324, -.3492, .8315];
/** Lets the page answer clicks between two stretches of work. A message, not a timer: browsers hold timers back in tabs that are not in front. */
const post = new MessageChannel(), breath = () => new Promise(r => { post.port1.addEventListener('message', r, { once: true }); post.port1.start(); post.port2.postMessage(0); });
async function surfaces(T) {
  const W = HALF * 2, H = DEEP + HEAD, n = noise(9), air = WEATHER[L.biome], pics = [0, 1, 2].map(() => { const c = canvas(W, H), g = c.getContext('2d'), I = g.createImageData(W, H); return { c, g, I, d: new Uint32Array(I.data.buffer), top: 0 }; }), out = new Uint32Array(3), { a: RA, b: RB } = L.roads;
  let since = performance.now(); for (let X = 0; X < W; X++) { if (performance.now() - since > 24) { await breath(); since = performance.now(); }    // never hold the page up while the land is made
    const d = (X + .5 - HALF) / 48, far = Math.abs(d); let low = H;    // the highest row filled so far in this column
    for (let s = 2 * N - far; s >= far; s -= 1 / 24) {
      const u = (s + d) / 2, v = (s - d) / 2, h = L.high(u, v), y = Math.round(HEAD + s * 24 - h * UP); if (y >= low) continue; if (low === H) low = y + 1;
      const mid = n(u * 3, v * 3), fine = n(u * 15, v * 15), big = clamp(n(u * .8, v * .8) * 1.5), speck = n(u * 9 + 40, v * 9 + 40), m2 = clamp((mid - .35) * 1.2), hx = (L.high(u + .1, v) - h) * 10, hy = (L.high(u, v + .1) - h) * 10, steep = Math.hypot(hx, hy);
      const light = clamp((-hx * SUN[0] - hy * SUN[1] + SUN[2]) / Math.sqrt(1 + steep * steep) / SUN[2], .35, 1.35), bare = clamp((steep - .75) * 1.1) * .75, f = L.off(u, v), away = Math.abs(f), t = L.along === 'x' ? u : v, wob = (mid - .5) * .22;
      let pond = 9; for (const [a, b, r] of L.ponds) pond = Math.min(pond, Math.hypot(a - u, b - v) - r * .85 + (mid - .5) * .25);
      for (let e = 0; e < 3; e++) {
        const K = LOOK[T[e].p], G = K.grass, WATER = K.water, w = K.wide, q = K.soft ? wob : 0, ra = Math.abs(v - RA) + q, rb = Math.abs(u - RB) + q, rd = Math.min(ra, rb), over = L.along === 'x' ? rb < w + .12 : ra < w + .12; let c0, c1, c2, k = (.92 + fine * .15) * (.5 + .5 * light);
        c0 = G[2][0] + (G[0][0] - G[2][0]) * big; c1 = G[2][1] + (G[0][1] - G[2][1]) * big; c2 = G[2][2] + (G[0][2] - G[2][2]) * big; c0 = (c0 + (G[1][0] - c0) * m2) * air[0]; c1 = (c1 + (G[1][1] - c1) * m2) * air[1]; c2 = (c2 + (G[1][2] - c2) * m2) * air[2];
        const to = (C, a) => { c0 += (C[0] - c0) * a; c1 += (C[1] - c1) * a; c2 += (C[2] - c2) * a; }; if (bare > 0) to(K.bare || K.own, bare);
        const verge = clamp((w + (K.soft ? .3 : .12) - rd) / (K.soft ? .3 : .02)), way = clamp((w + (K.soft ? .14 : .03) - rd) / (K.soft ? .14 : .03)); if (verge > 0) to(K.edge, verge * (K.soft ? .5 : 1));
        if (way > 0) { to(K.road, way); if (K.lines && Math.min(ra + (rb < w ? 9 : 0) + ((u * 1.6) % 1 < .5 ? 9 : 0), rb + (ra < w ? 9 : 0) + ((v * 1.6) % 1 < .5 ? 9 : 0)) < .022) to([228, 220, 198], 1); if (K.strip && rd < .055 && Math.max(ra, rb) > w + .1) to(G[2], .85); if (K.rails) { const o = Math.abs(v - RA); if (o < .40) { to([150, 144, 140], clamp((.40 - o) * 9) * .8); if (o < .27 && (u * 5) % 1 < .42) to([92, 66, 48], 1); if (Math.abs(o - .155) < .022) to([92, 98, 106], 1); } } } else if (speck > .80 && verge <= 0) to(K.dots, clamp((speck - .80) * 9) * .75);
        const shore = BANK + (K.soft ? .16 + wob : .1); if (away < shore && !over) { to(K.bank, 1); const m = clamp((BANK - away) / .06); if (m > 0) { const z = clamp((BANK - away) * 2.2); to([WATER[1][0] + (WATER[0][0] - WATER[1][0]) * z, WATER[1][1] + (WATER[0][1] - WATER[1][1]) * z, WATER[1][2] + (WATER[0][2] - WATER[1][2]) * z], m); k = .96 + mid * .08; } }
        if (pond < .1) { to(K.bank, clamp((.1 - pond) * 14)); const m = clamp(-pond * 16); if (m > 0) { const z = clamp(-pond * 2); to([WATER[1][0] + (WATER[0][0] - WATER[1][0]) * z, WATER[1][1] + (WATER[0][1] - WATER[1][1]) * z, WATER[1][2] + (WATER[0][2] - WATER[1][2]) * z], m); k = .96 + mid * .08; } }
        out[e] = 0xff000000 | Math.min(255, c2 * k) << 16 | Math.min(255, c1 * k) << 8 | Math.min(255, c0 * k);
      }
      for (let r = Math.max(0, y); r < low; r++) { const i = r * W + X; pics[0].d[i] = out[0]; pics[1].d[i] = out[1]; pics[2].d[i] = out[2]; } low = y;
    }
  }
  return pics.map(p => { p.g.putImageData(p.I, 0, 0); return p.c; });
}
/** The two cut sides: a plain band of earth for each time so far, the newest on top. The river falls off the edge. */
function crust(e, T) {
  const h = CRUST[e], c = canvas(HALF * 2, HALF / 2 + h + HEAD + 8), g = c.getContext('2d');
  for (const side of [0, 1]) {    // 0: the left face, along x at y = N. 1: the right face, along y at x = N
    g.save(); side ? g.transform(1, -.5, 0, 1, HALF, HEAD + HALF / 2) : g.transform(1, .5, 0, 1, 0, HEAD); const lit = side ? .80 : 1, rise = X => side ? L.high(N, N - X / 48) * UP : L.high(X / 48, N) * UP;
    const from = depth => { g.beginPath(); g.moveTo(0, h); for (let X = 0; X <= HALF; X += 4) g.lineTo(X, depth - rise(X) * clamp(1 - depth / h)); g.lineTo(HALF, h); g.closePath(); }, tone = C => C.map(v => v * lit);
    const fade = C => { const B = g.createLinearGradient(0, -40, 0, h); B.addColorStop(0, css(tone(C))); B.addColorStop(1, css(tone(C.map(v => v + 26)))); return B; };
    for (let k = e; k >= 0; k--) { const top = h * (e - k) / (e + 1) * .92; from(top); g.fillStyle = fade(LOOK[T[k].p].own); g.fill(); } g.globalCompositeOperation = 'source-atop';
    g.lineWidth = 9; g.strokeStyle = css(tone(LOOK[T[e].p].grass[2])); g.beginPath(); for (let X = 0; X <= HALF; X += 4) g.lineTo(X, -rise(X)); g.stroke(); g.globalCompositeOperation = 'source-over';
    if (side === (L.along === 'x' ? 1 : 0)) { const u = L.course(N) * 48, X = side ? HALF - u : u, F = g.createLinearGradient(0, 0, 0, h); F.addColorStop(0, css(LOOK[T[e].p].water[1], .97)); F.addColorStop(.7, css(LOOK[T[e].p].water[1].map(v => v + 22), .8)); F.addColorStop(1, 'rgba(228,238,232,.15)'); g.fillStyle = F; g.fillRect(X - BANK * 48, -1, BANK * 96, h + 1); }
    g.restore();
  }
  return c;
}

// ---- Sprites
let g, zoom = 1;
const f = (k, i = 0) => ART[k][i] || ART[k][0];
/** Draws a picture from the smallest copy that is still at least as fine as the screen: always made smaller, never stretched. */
function put(F, X, Y, s = 1, flip = 1, o = 0, cut = 1) {
  if (!F || F[o] == null) return; const z = s / (o ? FINE / 2 : FINE), lod = z * zoom <= .25 ? 2 : z * zoom <= .5 ? 1 : 0, q = 2 ** lod, pic = sheets[F.p][lod], w = F[o + 2], h = F[o + 3], ax = F[o + 4], ay = F[o + 5], skip = h * (1 - cut); if (cut <= 0) return;
  const x = X - ax * z, y = Y - (ay - skip) * z; if (flip < 0) { g.save(); g.translate(X, 0); g.scale(-1, 1); g.drawImage(pic, F[o] / q, (F[o + 1] + skip) / q, w / q, (h - skip) / q, -ax * z, y, w * z, (h - skip) * z); g.restore(); } else g.drawImage(pic, F[o] / q, (F[o + 1] + skip) / q, w / q, (h - skip) / q, x, y, w * z, (h - skip) * z);
}
/** The same, on a slope of `m` along a road (dx, dy is the way the road runs on the map). The picture is leaned in three dimensions: its length follows the road and its height stays square to it. A shadow lies on the ground, so only its length moves. */
function lean(F, X, Y, m, dx, dy, s, flip, o = 0) {
  if (Math.abs(m) < .02) { put(F, X, Y, s, flip, o); return; }
  const c = 1 / Math.hypot(1, m), n = m * c, lx = (dx - dy) * 48, ly = (dx + dy) * 24, wx = -(dx + dy) * 48, wy = (dx - dy) * 24, S = [0, 0, 0], M = [0, 0, 0, 0];    // the one flat stretch that comes nearest for length, width and height together
  for (const [w, x, y, X1, Y1] of o ? [[1, lx, ly, lx, ly - m * UP], [1, wx, wy, wx, wy]] : [[1, lx, ly, lx * c, ly * c - n * UP], [.3, wx, wy, wx, wy], [.25, 0, -UP, -n * lx, -c * UP - n * ly]]) { S[0] += w * x * x; S[1] += w * x * y; S[2] += w * y * y; M[0] += w * X1 * x; M[1] += w * X1 * y; M[2] += w * Y1 * x; M[3] += w * Y1 * y; }
  const D = S[0] * S[2] - S[1] * S[1], q = (a, b) => [(a * S[2] - b * S[1]) / D, (b * S[0] - a * S[1]) / D], [a, C] = q(M[0], M[1]), [b, d] = q(M[2], M[3]);
  g.save(); g.translate(X, Y); g.transform(a, b, C, d, 0, 0); put(F, 0, 0, s, flip, o); g.restore();
}
export const HOUSES = [[['d_house', 3], ['d_house', 4]], [['d_house', 0], ['d_house', 1], ['d_house', 2]]];
export function model(p, k) { return p === 'd' && k === 'store' ? 'd_lumber' : p === 'd' && k === 'source' ? 'd_mill' : p + '_' + k; }
const lot = (p, l, i) => l === 1 ? p + '_house' + i % 2 : l === 2 ? p + '_house2' : p + '_tower' + i % 2, tree = e => T[e].grown * ('xsphw'.includes(T[e].p) ? 1 : .52);
export const SIZE = { d_castle: .95, m_castle: .78, f_castle: .78, d_house: .8, d_home: .95, d_church: .92, d_market: .95, d_mill: .8, d_lumber: .85 };
// What stands about in each world. Names early in a list are the common ones.
const ABOUT = {
  x: { open: ['fern', 'fern2', 'fern', 'rocks', 'fern2', 'log', 'eggs', 'bones', 'vent'], side: ['fern2', 'rocks', 'fern'], bank: ['reeds', 'fern', 'reeds', 'rocks'], water: ['swim'] },
  d: { open: ['bloom', 'rocks', 'bloom', 'fence', 'hay', 'logs', 'bloom', 'well'], side: ['fence', 'bloom', 'barrels', 'fence', 'rocks'], bank: ['reeds', 'rocks', 'reeds'], water: ['boat'] },
  p: { open: ['scrub', 'scrub', 'rocks', 'scrub', 'skiff', 'scrub', 'dig', 'kegs', 'scrub', 'chest', 'nets', 'rocks', 'cases', 'scrub', 'gun'], side: ['torch', 'kegs', 'scrub', 'torch', 'cases', 'flag'], bank: ['jetty', 'reeds', 'rocks', 'jetty', 'nets'], water: ['rowboat'] },
  h: { open: ['grave', 'cross', 'shrub', 'pumpkins', 'grave', 'leaves', 'stones', 'grave', 'rocks', 'fence', 'coffin', 'cross', 'candles', 'shrub', 'leaves'], side: ['lamp', 'fence', 'pumpkins', 'lamp', 'shrub', 'cross'], bank: ['reeds', 'rocks', 'reeds', 'shrub', 'bench'], water: ['punt'] },
  w: { open: ['shrub', 'drift', 'rocks', 'snowman', 'shrub', 'drift', 'logs', 'rocks2', 'shrub', 'sled', 'fence', 'drift'], side: ['lamp', 'drift', 'lamp', 'fence', 'shrub', 'signal'], bank: ['reeds', 'drift', 'rocks', 'bench', 'reeds'], water: ['floe', 'hut', 'floe'] },
  m: { open: ['bed', 'hedge', 'rocks', 'bench', 'picnic', 'hedge', 'play'], side: ['lamp', 'lamp', 'pole', 'bench', 'stop', 'hedge'], bank: ['reeds', 'rocks', 'bench', 'reeds'], water: ['boat'] },
  f: { open: ['bloom', 'planter', 'bloom', 'sun', 'seat', 'bloom', 'arch', 'robot'], side: ['lamp', 'planter', 'lamp', 'robot', 'arch'], bank: ['bloom', 'seat', 'bloom'], water: ['lily', 'boat', 'lily'] },
  s: { open: ['caps', 'rocks', 'shards', 'caps', 'cluster', 'vent', 'panel', 'crates'], side: ['beacon', 'crates', 'pylon', 'beacon'], bank: ['reeds', 'caps', 'reeds', 'rocks'], water: ['float'] } };
const PACE = { x_raptor: 1.6, x_trike: 1.9, x_stego: 2.1, s_grazer: 2.4, p_mule: 2 };    // strides for each step of ground, by length of leg
const D = Math.PI / 4;

/** Smoke or steam going up from a place. */
function puff(e, x, y, z, now, n, size, c, up = 1) { for (let i = 0; i < n; i++) { const t = (now * .11 * up + i / n) % 1, [X, Y] = at(e, x, y, z + t * 1.7 * up), r = size * (.5 + t * 1.7); g.globalAlpha = .42 * Math.sin(Math.PI * Math.min(1, t * 1.02)); const G = g.createRadialGradient(X + t * 22 + Math.sin(i * 4 + t * 5) * 5, Y, 0, X + t * 22 + Math.sin(i * 4 + t * 5) * 5, Y, r); G.addColorStop(0, `rgba(${c},.9)`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(X - r - 8, Y - r, r * 2 + 44, r * 2); } g.globalAlpha = 1; }

/** The two stretches of river a ship can use: the longer first. */
function reaches() { const m = L.along === 'x' ? L.roads.b : L.roads.a; return [[1.4, m - 1.5], [m + 1.5, N - 1.5]].sort((p, q) => q[1] - q[0] - p[1] + p[0]); }
const sails = ([a, b], i) => b - a > (i ? 1.2 : 2);    // no rowing boats where a ship needs the room
/** Everything in one world, back to front. `into` is how far we are into the next step. */
function world(w, e, into, now) {
  const W = w.eras[e], P = T[e].p, K = LOOK[P], O = base(e), list = [], add = (y, fn, sh) => list.push([y, fn, sh]);
  g.drawImage(land[e][1], -HALF, O + DEEP / 2 - HEAD); g.drawImage(land[e][0], -HALF, O - HEAD);
  // light on the river, and on the water falling off the edge
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.6; const mouth = L.along === 'x' ? L.roads.b : L.roads.a;
  for (let i = 0; i < 30; i++) { const t = ((i * 1.618 + now * (.35 + i % 3 * .07)) % 1 + i) % N, off = Math.sin(i * 7.3) * .5, a = Math.sin((t % 1) * Math.PI); if (Math.abs(t - mouth) < .85 || t > N - .4) continue; g.globalAlpha = a * .6; g.beginPath(); g.moveTo(...at(e, ...L.on(t, off))); g.lineTo(...at(e, ...L.on(t + .35, off))); g.stroke(); }
  for (let i = 0; i < 16; i++) { const o = ((i * .618) % 1 - .5) * BANK * 1.9, z = (i * .37 + now * .55) % 1, p = at(e, ...L.on(N, o)); g.globalAlpha = .75 * (1 - z); g.beginPath(); g.moveTo(p[0], p[1] + z * CRUST[e]); g.lineTo(p[0], p[1] + z * CRUST[e] + 13); g.stroke(); } g.globalAlpha = 1;
  if (K.bridge) { const c = L.course(mouth), rail = (o, z) => { const p = q => L.along === 'x' ? at(e, mouth + o, c + q, z) : at(e, c + q, mouth + o, z); g.beginPath(); g.moveTo(...p(-.95)); g.lineTo(...p(.95)); for (let q = -.95; q < 1 && z > .1; q += .19) { g.moveTo(...p(q)); const [X, Y] = p(q); g.lineTo(X, Y + z * UP); } g.stroke(); }; for (const s of [-1, 1]) { const o = s * (K.wide + .08); g.strokeStyle = 'rgba(30,22,16,.45)'; g.lineWidth = 5; rail(o, 0); g.strokeStyle = K.bridge; g.lineWidth = 2.4; rail(o, .17); } }
  const thing = (k, i, x, y, s = 1, cut = 1) => { const F = f(k, i), [X, Y] = at(e, x, y); add(x + y, () => put(F, X, Y, s, 1, 0, cut), cut > .3 ? () => put(F, X, Y, s, 1, 6) : null); };
  for (const p of w.props) { const A = ABOUT[P][p.where], k = `${P}_g_${A[Math.floor(p.pick * A.length)]}`; if (p.where === 'water') { if (T[e].ships && reaches().some((q, i) => sails(q, i) && (L.along === 'x' ? p.x : p.y) > q[0] - 1.5 && (L.along === 'x' ? p.x : p.y) < q[1] + 1.5)) continue; const [X, Y] = at(e, p.x, p.y); add(p.x + p.y, () => put(f(k), X, Y + Math.sin(now * 1.3 + p.pick * 9) * 1.5, 1, p.pick > .5 ? 1 : -1)); } else thing(k, 0, p.x, p.y); }
  (T[e].ships || []).forEach((k, i) => {    // each ship sails up and down its own reach of the river, bridge to edge, and comes about at the ends
    const [a, b] = reaches()[i]; if (!sails([a, b], i)) return; const t = now * .55 / (b - a) + i * 2 + 1, u = Math.cos(t), v = Math.sin(t), s = (a + b) / 2 + u * (b - a) / 2, [x, y] = L.on(s, v * .16), slope = L.course(s + .3) - L.course(s - .3), run = -v * 3.2, across = run * slope / .6 + u * .9, [dx, dy] = L.along === 'x' ? [run, across] : [across, run], F = f(k, (Math.round(Math.atan2(dy, dx) / D * 2) + 16) % 16), [X, Y] = at(e, x, y);
    add(x + y, () => put(F, X, Y + Math.sin(now * 1.1 + i * 3) * 1.6), () => put(F, X, Y, 1, 1, 6)); });
  for (const k of Object.keys(L.places)) { const [x, y] = L.places[k], m = model(P, k); if (k === 'field') { const [X, Y] = at(e, x, y); add(-1, () => put(f(m), X, Y, 1)); continue; } thing(m, 0, x, y, SIZE[m] || 1); if (k === 'castle' && P === 'f') { const [X, Y] = at(e, x, y); add(x + y + .1, () => put(f('f_dome'), X, Y, 1.12)); } }
  { const [x, y] = L.places.source, [cx, cy] = L.places.castle, i = Math.floor(now * (P === 'd' ? 6 : 11)) % 8; if (P === 'd') { const [X, Y] = at(e, x, y); add(x + y + .3, () => put(f('d_sails', i), X, Y, SIZE.d_mill)); } if (P === 'm') { const [X, Y] = at(e, x - .3, y - .1, 2.62); add(x + y + .3, () => put(f('m_rotor' + i), X, Y)); } if (P === 'x') { add(cx + cy + .2, () => { const [X, Y] = at(e, cx, cy, 1.95), G = g.createRadialGradient(X, Y, 3, X, Y, 42); G.addColorStop(0, 'rgba(255,96,24,.40)'); G.addColorStop(1, 'rgba(255,70,10,0)'); g.globalAlpha = .75 + .25 * Math.sin(now * 1.3) * Math.sin(now * .47); g.fillStyle = G; g.fillRect(X - 42, Y - 42, 84, 84); g.globalAlpha = 1; puff(e, cx, cy, 2.15, now, 9, 26, '88,76,68'); }); add(x + y + .2, () => puff(e, x, y, .4, now, 5, 15, '244,240,230', .6)); } }
  { const smoke = (k, dx, dy, z, n, size, c) => { const [x, y] = L.places[k]; add(x + y + .2, () => puff(e, x + dx, y + dy, z, now, n, size, c)); }; if (P === 'h') { smoke('source', -.36, .30, 2.1, 6, 12, '122,196,116'); smoke('castle', .15, .95, 2.7, 6, 13, '92,88,96'); } if (P === 'w') { smoke('home', -.62, .55, 2.1, 6, 13, '150,152,160'); smoke('store', -.05, .55, 1.5, 6, 15, '118,118,126'); } }
  W.plots.forEach((H, i) => { if (!H.level) return; const [x, y] = L.plots[i], q = 1 - H.work / BUILD; if (P !== 'd') { if (H.work && H.level > 1) { thing(lot(P, H.level - 1, i), 0, x, y, 1, 1 - q); thing(lot(P, H.level, i), 0, x, y + .01, 1, q); } else thing(lot(P, H.level, i), 0, x, y, 1, q); } else if (H.work) thing('d_site', Math.min(2, Math.floor(q * 3)), x, y, .8); else { const s = HOUSES[H.level - 1], h = s[i % s.length]; thing(...h, x, y, .8); } });
  W.trees.forEach((R, i) => { if (R.gone < 0) return; const s = w.sites[i], [X, Y] = at(e, s.x, s.y), z = tree(e), F = f(P + '_tree', s.kind); if (R.gone) { const a = clamp((w.t - R.gone) / 1); if (a < 1) add(s.x + s.y, () => { g.save(); g.translate(X, Y); g.rotate(a * a * 1.45); g.globalAlpha = 1 - a * a * a; put(F, 0, 0, z); g.restore(); }); else if (w.t - R.gone < 30) add(s.x + s.y, () => { g.globalAlpha = clamp(30 - (w.t - R.gone)); put(f(P + '_stump'), X, Y, .55); g.globalAlpha = 1; }); return; } const v = z * (.25 + .75 * R.age); add(s.x + s.y, () => put(F, X, Y, v), () => put(F, X, Y, v, 1, 6)); });
  for (const p of W.people) { const x = p.ox == null ? p.x : p.ox + (p.x - p.ox) * into, y = p.oy == null ? p.y : p.oy + (p.y - p.oy) * into, [X, Y] = at(e, x, y), chop = P === 'd' && p.job === 'work' && p.tree != null; let sx = p.dx - p.dy, sy = p.dx + p.dy; if (chop) { sx = -.01; sy = -1; } const flip = sx > .01 ? -1 : 1, d = Math.min(4, Math.round(Math.atan2(Math.abs(sx), sy) / D)), n = chop ? 10 : 8, still = !p.path.length && !chop, k = still ? 2 : Math.floor(p.gait * (PACE[p.kind] || 1) * n) % n, F = f(chop ? 'd_axe' : p.kind, d * n + k);
    const shade = p.kind === 'h_ghost'; add(x + y, () => { if (shade) g.globalAlpha = .86; put(F, X, Y, 1, flip); g.globalAlpha = 1; if (p.load && !/raptor|trike|stego|grazer|ghost|cat|deer/.test(p.kind)) { const c = { d: ['#8a5a30', '#c99a62'], m: ['#b98a56', '#e2bd8a'], f: ['#c8a878', '#ead2a6'], p: ['#6f4626', '#b98a4e'], s: ['#a8641c', '#f0a840'], h: ['#9a4412', '#e0771e'], w: ['#7c2420', '#c8453a'] }[P]; g.fillStyle = c[0]; g.fillRect(X - 7, Y - 42, 14, 7); g.fillStyle = c[1]; g.fillRect(X - 7, Y - 44, 14, 4); } }, () => { if (shade) g.globalAlpha = .4; put(F, X, Y, 1, flip, 6); g.globalAlpha = 1; }); }
  const drive = (c, kind, s) => { if (s < 0 || s > N) return; const side = (P === 'm' ? .22 : kind === c.kind ? .14 : 0) * c.way, x = c.road === 'a' ? s : L.roads.b - side, y = c.road === 'a' ? L.roads.a + side : s, lift = P === 'f' ? .12 + .02 * Math.sin(now * 2 + c.speed * 9) : 0, a = clamp(Math.min(s, N - s) * 1.6), wheels = P !== 'x', run = c.road === 'a' ? [1, 0] : [0, 1], half = /bus|tram|loco|coal|coach|logs/.test(kind) ? .5 : .3, fore = L.high(x + run[0] * half, y + run[1] * half), back = L.high(x - run[0] * half, y - run[1] * half), m = wheels ? (fore - back) / half / 2 : 0, sit = wheels ? (fore + back) / 2 - L.high(x, y) : 0, [X, Y] = at(e, x, y, lift + sit); let F, flip = 1;
    if (kind === 'cart' || P === 'x' || P === 'p' || /hearse|sleigh/.test(kind)) { const sx = c.road === 'a' ? c.way : -c.way, sy = c.way, beast = P !== 'd'; flip = sx > 0 ? -1 : 1; F = f(beast ? kind : 'd_cart', (beast ? sy > 0 ? 1 : 3 : sy > 0 ? 0 : 1) * 8 + Math.floor(s * c.way * (beast ? 11 : 5) + 800) % 8); } else F = f(kind, (c.road === 'a' ? 0 : 2) + (c.way < 0 ? 4 : 0));
    add(x + y + .1, () => { g.globalAlpha = a; lean(F, X, Y, m, ...run, P === 'd' ? .9 : 1, flip); g.globalAlpha = 1; if (kind === 'w_loco') puff(e, x + run[0] * c.way * .3, y + run[1] * c.way * .3, .66, now * 3, 5, 9, '112,112,120', .6); }, () => { g.globalAlpha = a; lean(F, ...at(e, x, y, sit), m, ...run, P === 'd' ? .9 : 1, flip, 6); g.globalAlpha = 1; }); };
  for (const c of W.cars) { if (c.wait > 0) continue; const s = c.old + (c.at - c.old) * into; if (c.kind === 'w_train') TRAIN.forEach((k, i) => drive(c, k, s - c.way * i * LINK)); else drive(c, c.kind, s); }
  for (let i = 0; i < (P === 'x' ? 3 : P === 'p' || P === 'h' ? 4 : P === 's' ? 1 : 0); i++) {    // in the air, going round
    const t = now * (.16 + i * .03) + i * 2.2, R = 4.6 - i * .7, bird = { x: 'x_ptero', p: 'p_gull', h: 'h_bat' }[P], x = N / 2 + Math.cos(t) * R, y = N / 2 + Math.sin(t) * R, dx = -Math.sin(t), dy = Math.cos(t), high = bird ? 2.5 + i * .35 : 1.9, [X, Y] = [(x - y) * 48, O + (x + y) * 24 - high * UP], sx = dx - dy, flip = bird && sx > .01 ? -1 : 1, F = bird ? f(bird, Math.min(4, Math.round(Math.atan2(Math.abs(sx), dx + dy) / D)) * 8 + Math.floor(now * (P === 'h' ? 14 : 7) + i * 3) % 8) : f('s_ship', (Math.round(Math.atan2(dy, dx) / D) + 8) % 8);
    add(99, () => put(F, X, Y, 1, flip), () => { g.globalAlpha = .5; put(F, ...at(e, x, y), 1, flip, 6); g.globalAlpha = 1; }); }
  g.save(); g.translate(0, O); g.clip(edge); g.translate(0, -O); for (const l of list) l[2] && l[2](); g.restore(); list.sort((a, b) => a[0] - b[0]); for (const l of list) l[1]();
}
const HUE = { grow: '70,150,60', fell: '190,110,50', build: '206,140,40' };
/** What the visitor does shows more than the daily round. A change climbing through time: a line up from where it happened, and a ring on each later world as it lands. */
function wave(w, v, into) { const t = w.t + into * STEP - v.t, c = HUE[v.kind], loud = v.mine ? 1 : .4; for (let e = v.e; e < 3; e++) { const s = t - (e - v.e) * DELAY; if (s <= 0) break; const [X, Y] = at(e, v.x, v.y), a = clamp(1 - s / 1.3); if (a > 0) { g.strokeStyle = `rgba(${c},${a * .9 * loud})`; g.lineWidth = 4; g.beginPath(); g.ellipse(X, Y, 14 + s * 52, 7 + s * 26, 0, 0, 7); g.stroke(); }
    if (e < 2) { const r = clamp(s / DELAY), q = clamp(1 - (s - DELAY) / 1), Z = at(e + 1, v.x, v.y)[1]; if (q > 0) { const G = g.createLinearGradient(0, Y, 0, Y + (Z - Y) * r); G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(1, `rgba(${c},${q * .75 * loud})`); g.strokeStyle = G; g.lineWidth = 3.5; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + (Z - Y) * r); g.stroke(); } } } }
export function draw(ctx, w, cam, into, now) {
  g = ctx; const { s, x, y } = cam; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = cam.bg; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(s, 0, 0, s, x, y); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; zoom = s;
  for (let e = 0; e < 3; e++) { world(w, e, into, now); if (cam.aim && cam.aim[0] === e) { g.save(); g.translate(0, base(e)); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = cam.aim[1]; g.stroke(edge); g.restore(); } }    // the world that would give way is outlined
  for (const v of w.waves) wave(w, v, into);
}
/** What is under a point, topmost first: a building, a tree, or bare ground. */
export function pick(w, X, Y) {
  for (let e = 2; e >= 0; e--) { let best = null, dep = -1; const hit = (F, sx, sy, z, what, y) => { const l = sx - F[4] * z / FINE, t = sy - F[5] * z / FINE, W = F[2] * z / FINE, H = F[3] * z / FINE; if (X < l || X > l + W || Y < t || Y > t + H || y <= dep) return; const px = Math.floor((F[0] + (X - l) / z * FINE) / 4), py = Math.floor((F[1] + (Y - t) / z * FINE) / 4); if (solid[F.p][0][(py * solid[F.p][1] + px) * 4 + 3] > 60) { best = what; dep = y; } };
    for (const k of Object.keys(L.places)) if (k !== 'field') { const p = L.places[k], m = model(T[e].p, k); hit(f(m), ...at(e, ...p), SIZE[m] || 1, { e, solid: true }, p[0] + p[1]); }
    w.eras[e].trees.forEach((R, i) => { if (!R.gone) { const s = w.sites[i]; hit(f(T[e].p + '_tree', s.kind), ...at(e, s.x, s.y), tree(e) * (.25 + .75 * R.age), { e, tree: i }, s.x + s.y); } });
    if (best) return best; const p = ground(e, X, Y); if (p && p[0] > 0 && p[1] > 0 && p[0] < N && p[1] < N) return { e, x: p[0], y: p[1] };
  }
  return null;
}
