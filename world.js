// Three times, one piece of land. The same rules run in every world; only the WORLDS table differs. Nothing here draws or reads the clock, so the same seed and clicks give the same history.
export const N = 16, STEP = .1, LOADS = 7, DELAY = .7, REGROW = 45, BUILD = 9;
/** Every world there is, earliest first. p is the first letter of its pictures. A visit shows three of them, always in this order. */
export const WORLDS = [
  { p: 'x', id: 'dinosaurs', name: 'Dinosaurs', gather: 'tree', people: ['x_raptor', 'x_trike', 'x_stego', 'x_raptor', 'x_raptor', 'x_trike'], levels: 2, start: [1, 2, 1, 2, 1, 1], cars: ['x_long', 'x_rex', 'x_long'], grown: .9 },
  { p: 'd', id: 'medieval', name: 'Medieval', gather: 'tree', people: ['d_v1'], levels: 2, start: [1, 2, 1, 1, 2], cars: ['cart'], grown: .72 },
  { p: 'p', id: 'pirates', name: 'Pirate harbour', gather: 'field', people: ['p_p1', 'p_p2'], levels: 3, start: [1, 2, 1, 3, 1, 2, 1, 3, 1], cars: ['p_mule', 'p_mule'], grown: 1, ships: ['p_ship', 'p_sloop'] },
  { p: 'h', id: 'graveyard', name: 'Haunted hollow', gather: 'field', people: ['h_ghost', 'h_keeper', 'h_ghost', 'h_cat', 'h_keeper'], levels: 3, start: [1, 2, 1, 3, 1, 2, 1, 3, 1], cars: ['h_hearse', 'h_hearse'], grown: 1 },
  { p: 'w', id: 'winter', name: 'Snowy village', gather: 'field', people: ['w_m1', 'w_m2', 'w_deer', 'w_m2', 'w_m1'], levels: 3, start: [1, 2, 1, 1, 3, 2, 1, 2, 1], cars: ['w_train', 'w_sleigh'], grown: 1 },
  { p: 'm', id: 'modern', name: 'Modern', gather: 'field', people: ['m_m1', 'm_m2'], levels: 3, start: [1, 2, 1, 1, 3, 1, 2, 1, 1], cars: ['m_car', 'm_bus', 'm_car2', 'm_car3'], grown: .86 },
  { p: 'f', id: 'future', name: 'Future', gather: 'field', people: ['f_f1', 'f_f2'], levels: 3, start: [2, 1, 1, 2, 3, 1, 3, 1, 1], cars: ['f_pod', 'f_tram', 'f_pod'], grown: 1 },
  { p: 's', id: 'frontier', name: 'Far frontier', gather: 'field', people: ['s_settler', 's_miner', 's_grazer', 's_settler', 's_grazer'], levels: 3, start: [1, 2, 3, 1, 1, 2, 1, 3, 1], cars: ['s_rover', 's_rover', 's_rover'], grown: 1 },
];
/** Which three worlds a seed shows. */
export function stackOf(seed) { const r = rng(seed * 7 + 5), left = WORLDS.map(W => W.id); while (left.length > 3) left.splice(Math.floor(r() * left.length), 1); return left; }
export function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const BANK = .72, TRAIN = ['w_loco', 'w_coal', 'w_coach', 'w_logs'], LINK = 1.12;    // a train is several pictures, each this far behind the one before
const PACES = { cart: .7, w_train: 1.25, h_hearse: 1.1, w_sleigh: 1.5 };
const M = N * 2, cell = (x, y) => Math.min(M - 1, Math.max(0, Math.floor(y * 2))) * M + Math.min(M - 1, Math.max(0, Math.floor(x * 2)));
// Half the width of what stands there, and how far it must keep from the back, where the world above would hide it.
const FOOT = { castle: [1.9, 10.4], church: [1.5, 8.2], home: [1.35, 6.5], market: [1.35, 6], store: [1, 4], field: [1.1, 0], source: [.9, 4.5] };
export const BIOMES = ['meadow', 'meadow', 'dry', 'autumn', 'moor'], PLOTS = [6, 9];

/** Smooth noise, nought to one. */
export function noise(seed) { const r = rng(seed), G = new Float32Array(65536).map(r); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = (j & 255) << 8, b = (j + 1 & 255) << 8, c = i & 255, d = i + 1 & 255; return (G[a | c] * (1 - s) + G[a | d] * s) * (1 - t) + (G[b | c] * (1 - s) + G[b | d] * s) * t; }; }
const ease = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, FINE = 8, G1 = N * FINE + 1, STEEP = .36;    // no road climbs more than about 20 degrees
/** The height of the land. Hills fall to the river, roads run level from side to side, and whatever is built or holds water stands on a flat piece. */
function relief(seed, L) {
  const n = noise(seed), { castle, church } = L.places, hill = (x, y, [a, b], h, R) => h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (R * R));
  const raw = (x, y) => (Math.max(0, n(x * .2 + 9, y * .2 + 9) - .22) * 2 + n(x * .55, y * .55) * .35 + hill(x, y, castle, .9, 3) + hill(x, y, church, .6, 2.4)) * ease(BANK, BANK + 3, Math.abs(L.off(x, y)));
  const flat = [...Object.values(L.places), ...L.plots.map(p => [...p, .88]), ...L.ponds].map(([x, y, h]) => [x, y, h, raw(x, y)]), H = new Float32Array(G1 * G1);
  // the roads are graded: cut into a hill rather than climb it too steeply, and level with each other where they meet
  const grade = v => { for (let i = 1; i < G1; i++) v[i] = Math.min(v[i], v[i - 1] + STEEP / FINE); for (let i = G1 - 2; i >= 0; i--) v[i] = Math.min(v[i], v[i + 1] + STEEP / FINE); return v; }, dip = (x, y) => ease(BANK - .3, BANK + .5, Math.abs(L.off(x, y))), along = fn => grade(Float32Array.from({ length: G1 }, (_, i) => fn(i / FINE))), RA = along(x => raw(x, L.roads.a) * dip(x, L.roads.a)), RB = along(y => raw(L.roads.b, y) * dip(L.roads.b, y)), ia = Math.round(L.roads.b * FINE), ib = Math.round(L.roads.a * FINE); for (let k = 0; k < 6; k++) { const flat = Math.min(...RA.slice(ia - 6, ia + 7), ...RB.slice(ib - 6, ib + 7)); for (let i = -6; i <= 6; i++) RA[ia + i] = RB[ib + i] = flat; grade(RA); grade(RB); }
  for (let j = 0; j < G1; j++) for (let i = 0; i < G1; i++) {
    const x = i / FINE, y = j / FINE, a = ease(1.5, .5, Math.abs(y - L.roads.a)), b = ease(1.5, .5, Math.abs(x - L.roads.b)); let z = raw(x, y); const ka = a / (1.0001 - a), kb = b / (1.0001 - b); if (ka + kb) z += ((RA[i] * ka + RB[j] * kb) / (ka + kb) - z) * Math.max(a, b);    // on a road its own height rules, however near the other is
    let sum = 0, all = 0, most = 0; for (const [p, q, h, t] of flat) { const d = Math.max(Math.abs(p - x), Math.abs(q - y)) - h; if (d > 1.1) continue; const v = ease(1.1, 0, d), k = v ** 3 * (d <= 0 ? 400 : 1); sum += k * t; all += k; most = Math.max(most, v); }
    if (all) z += (sum / all - z) * most * (1 - Math.max(a, b) * (most < 1 ? 1 : 0)); const wet = 1 - dip(x, y); H[j * G1 + i] = z * (1 - wet * (1 - Math.max(a, b)));
  }
  return (x, y) => { x = Math.min(N - .001, Math.max(0, x)) * FINE; y = Math.min(N - .001, Math.max(0, y)) * FINE; const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * G1 + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + G1] * (1 - u) + H[k + G1 + 1] * u) * v; };
}

/** A new piece of land: a river, two roads, ponds, woods and a place for everything. The three worlds all stand on it. */
export function survey(seed) {
  for (let k = 0; ; k++) { const L = attempt(rng(seed * 101 + k * 7919)); if (L) { L.high = relief(seed, L); return L; } }
}
function attempt(r) {
  const along = r() < .5 ? 'x' : 'y', pos = 4.6 + r() * 7.2, slope = (r() - .5) * .34, amp = .15 + r() * .85, freq = .35 + r() * .5, turn = r() * 7;
  const course = t => pos + slope * (t - N / 2) + amp * Math.sin(t * freq + turn), off = (x, y) => along === 'x' ? y - course(x) : x - course(y), on = (t, o = 0) => along === 'x' ? [t, course(t) + o] : [course(t) + o, t];
  for (let t = 0; t <= N; t++) if (course(t) < 3.2 || course(t) > N - 1.6) return null;
  const cross = 4.6 + r() * 7, beside = 3.6 + r() * 9.4; for (let t = 0; t <= N; t += .5) if (Math.abs(course(t) - beside) < 1.75) return null;
  const roads = along === 'x' ? { a: beside, b: cross } : { a: cross, b: beside }, span = (x, y) => Math.abs((along === 'x' ? x - roads.b : y - roads.a)) < .55;    // a runs along x, b along y; one of them bridges the river
  const clear = (x, y, h) => Math.abs(y - roads.a) > h + .62 && Math.abs(x - roads.b) > h + .62, places = {}, plots = [], ponds = [], taken = [];
  const free = (x, y, h) => x > h + .15 && y > h + .15 && x < N - h - .15 && y < N - h - .15 && !taken.some(([a, b, q]) => Math.abs(a - x) < h + q + .22 && Math.abs(b - y) < h + q + .22);
  const dry = (x, y, h) => { for (let i = -1; i <= 1; i += .5) for (let j = -1; j <= 1; j += .5) if (Math.abs(off(x + i * h, y + j * h)) < BANK + .3 || Math.sign(off(x + i * h, y + j * h)) !== Math.sign(off(x, y))) return false; return true; };
  const find = (h, back, n = 260) => { for (let i = 0; i < n; i++) { const x = h + r() * (N - 2 * h), y = h + r() * (N - 2 * h); if (Math.max(x, y) >= back && free(x, y, h) && clear(x, y, h) && dry(x, y, h)) { const p = [x, y, h]; taken.push(p); return p; } } return null; };
  for (const k of Object.keys(FOOT)) if (!(places[k] = find(...FOOT[k]))) return null;
  while (plots.length < PLOTS[1]) { const p = find(.88, 7); if (!p) break; plots.push(p.slice(0, 2)); } if (plots.length < PLOTS[0]) return null;
  for (let i = Math.floor(r() * 3); i > 0; i--) { const p = find(1 + r() * .4, 3, 40); if (p) ponds.push(p); }
  const wet = (x, y) => ponds.some(([a, b, h]) => Math.hypot(a - x, b - y) < h * .85) || Math.abs(off(x, y)) < BANK && !span(x, y), blocked = new Uint8Array(M * M), solid = [...Object.values(places), ...plots.map(p => [...p, .85])];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = i / 2 + .25, y = j / 2 + .25; if (wet(x, y) || solid.some(([a, b, h]) => Math.abs(a - x) < h - .1 && Math.abs(b - y) < h - .1)) blocked[j * M + i] = 1; }
  // everyone must be able to walk to everything
  const seen = new Uint8Array(M * M), q = [cell(roads.b, roads.a)]; seen[q[0]] = 1; while (q.length) { const c = q.pop(), i = c % M, j = c / M | 0; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const n = b * M + a; if (a >= 0 && b >= 0 && a < M && b < M && !seen[n] && !blocked[n]) { seen[n] = 1; q.push(n); } } }
  if (solid.some(([x, y, h]) => ![[x + h + .3, y], [x - h - .3, y], [x, y + h + .3], [x, y - h - .3]].some(([a, b]) => a > 0 && b > 0 && a < N && b < N && seen[cell(a, b)]))) return null;
  return { along, course, off, on, roads, places, plots, ponds, blocked, seen, span, biome: BIOMES[Math.floor(r() * BIOMES.length)] };
}

export function create(seed = 1, ids = stackOf(seed)) {
  const stack = WORLDS.filter(W => ids.includes(W.id));
  const L = survey(seed), r = rng(seed), sites = [], built = [...Object.values(L.places), ...L.plots.map(p => [...p, .85]), ...L.ponds];
  const near = (x, y, d) => built.some(([a, b, h]) => Math.abs(a - x) < h + d && Math.abs(b - y) < h + d);
  const room = (x, y, gap = .62) => x > .35 && y > .35 && x < N - .35 && y < N - .35 && !near(x, y, .12) && Math.abs(L.off(x, y)) > BANK + .2 && Math.abs(x - L.roads.b) > .72 && Math.abs(y - L.roads.a) > .72 && !sites.some(s => Math.hypot(s.x - x, s.y - y) < gap);
  const open = (x, y, g) => room(x, y, g) && !near(x - .6, y - .6, .3), leaf = L.biome === 'autumn' ? [1, 0, 5, 1, 5, 3] : L.biome === 'moor' ? [2, 3, 6, 2, 3, 0] : [0, 1, 2, 3, 5, 6];    // the first trees do not hide a building
  const woods = [[2.4, 2.4, 3.2], [r() * N, r() * N, 2.6], [r() * N, r() * N, 2]];
  for (let k = 0; k < 2200 && sites.length < 56; k++) { const wood = sites.length < 40 && k < 1300, [a, b, R] = woods[sites.length < 24 ? 0 : sites.length < 36 ? 1 : 2], t = r() * 7, q = Math.sqrt(r()) * R, x = wood ? a + Math.cos(t) * q : r() * N, y = wood ? b + Math.sin(t) * q : r() * N; if (open(x, y, wood ? .58 : 1.1) && L.seen[cell(x, y)]) sites.push({ x, y, kind: leaf[Math.floor(r() * 6)] }); }
  const w = { seed, stack, t: 0, land: L, places: L.places, plots: L.plots, sites, blocked: L.blocked, room, leaf, waves: [], later: [], eras: stack.map((E, e) => era(e, E, L, sites.map(() => ({ age: .7 + .3 * r(), gone: 0 })))), r };
  w.eras.forEach(W => settle(w, W));
  w.props = props(w); return w;
}
const era = (e, E, L, trees) => ({ e, trees, plots: L.plots.map((_, i) => ({ level: E.start[i] || 0, work: 0, kind: i })), stock: 0, people: [], cars: [], since: 0 });
function settle(w, W) { const r = w.r; for (let i = 0; i < 8; i++) person(w, W); w.stack[W.e].cars.forEach((kind, i) => W.cars.push({ kind, road: i % 2 ? 'b' : 'a', way: i > 1 ? -1 : 1, at: r() * N, speed: PACES[kind] || (kind[0] === 'x' ? .5 : 1.7 + .3 * r()), tail: kind === 'w_train' ? TRAIN.length * LINK : 0, wait: 0 })); }
/** Which of the three gives way to a world not shown: the one whose turn it could take without the other two moving. Between two of them, the nearer in time, then the one shown longest. */
export function slotFor(w, id) {
  const when = k => WORLDS.findIndex(W => W.id === k), n = when(id), c = w.stack.map(W => when(W.id)); if (n < 0 || c.includes(n)) return -1;
  if (n < c[0]) return 0; if (n > c[2]) return 2; const e = n < c[1] ? 0 : 1, d = (n - c[e]) - (c[e + 1] - n); return d < 0 ? e : d > 0 ? e + 1 : w.eras[e].since <= w.eras[e + 1].since ? e : e + 1;
}
/** Another world takes a place in the stack, on the same land and among the same trees. */
export function swap(w, id) {
  const e = slotFor(w, id); if (e < 0) return -1; const E = WORLDS.find(W => W.id === id), old = w.eras[e], W = era(e, E, w.land, old.trees);
  W.plots.forEach((P, i) => { if (!P.level && old.plots[i].level) P.level = 1; }); W.since = 1 + Math.max(...w.eras.map(o => o.since)); w.stack = w.stack.map((o, i) => i === e ? E : o); w.eras[e] = W; settle(w, W);
  const all = Object.values(w.places); for (const p of W.people) [p.x, p.y] = beside(w, all[Math.floor(w.r() * all.length)]); return e;    // everyone is already about
}
/** Where small things stand: on open ground, along the roads, on the banks and in the river. Each world puts its own things there. */
function props(w) {
  const L = w.land, r = rng(w.seed + 77), out = [], R = L.roads, far = (x, y, d) => !out.some(p => Math.hypot(p.x - x, p.y - y) < d), add = (where, x, y) => out.push({ where, x, y, pick: r() }), span = L.along === 'x' ? R.b : R.a;
  for (let t = .7; t < N - .4; t += 1.15) for (const [x, y, s] of [[t, R.a, 1], [R.b, t, 0]]) { const g = Math.floor(t / 1.15) % 2 ? .64 : -.64, X = s ? x : x + g, Y = s ? y + g : y; if (Math.abs(L.off(X, Y)) > BANK + .35 && Math.abs(s ? X - R.b : Y - R.a) > .95 && !w.sites.some(q => Math.hypot(q.x - X, q.y - Y) < .3)) add('side', X, Y); }
  for (let k = 0; k < 60; k++) { const [x, y] = L.on(.5 + r() * (N - 1), (r() < .5 ? -1 : 1) * (BANK + .16 + r() * .2)); if (x > .3 && y > .3 && x < N - .3 && y < N - .3 && Math.abs((L.along === 'x' ? x : y) - span) > 1 && far(x, y, .75) && out.length < 44) add('bank', x, y); }
  for (let k = 0; k < 4; k++) { const t = 1.5 + k * 4 + r() * 2, [x, y] = L.on(t, (r() - .5) * .5); if (Math.abs(t - span) > 1.5 && t < N - 1.2) add('water', x, y); }
  for (let k = 0, n = 0; k < 900 && n < 58; k++) { const x = r() * N, y = r() * N; if (w.room(x, y, .42) && far(x, y, .7)) { add('open', x, y); n++; } }
  return out;
}
function person(w, W) { const E = w.stack[W.e], door = beside(w, w.places.home), i = W.people.length; W.people.push({ x: door[0], y: door[1], kind: E.people[i % E.people.length], works: i % 3 !== 2, job: 'idle', wait: i * .8, path: [], load: 0, dx: 1, dy: 0, gait: w.r(), i }); }

/** The shortest walk, by cells half a tile wide. */
export function route(w, ax, ay, bx, by) {
  const from = cell(ax, ay), goal = cell(bx, by), prev = new Int16Array(M * M).fill(-1), q = [from]; prev[from] = from;
  const cost = new Float32Array(M * M).fill(1e9); cost[from] = 0;
  for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === goal) break; const i = c % M, j = c / M | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj, n = b * M + a; if (a < 0 || b < 0 || a >= M || b >= M || w.blocked[n] && n !== goal || di && dj && (w.blocked[j * M + a] || w.blocked[b * M + i])) continue; const v = cost[c] + (di && dj ? 1.414 : 1); if (v < cost[n] - .01) { cost[n] = v; prev[n] = c; q.push(n); } } }
  if (prev[goal] < 0) return null;
  const out = [[bx, by]]; for (let c = prev[goal]; c !== from && c !== prev[c]; c = prev[c]) out.push([(c % M) / 2 + .25, (c / M | 0) / 2 + .25]); return out.reverse();
}
const beside = (w, [x, y, h]) => { const s = Math.floor(w.r() * 4), o = w.r() * h - h / 2, d = h + .3, c = [[x + o, y + d], [x + d, y + o], [x + o, y - d], [x - d, y + o]]; for (let k = 0; k < 4; k++) { const p = c[(s + k) % 4]; if (p[0] > .3 && p[1] > .3 && p[0] < N - .3 && p[1] < N - .3 && !w.blocked[cell(...p)] && w.land.seen[cell(...p)]) return p; } return [w.land.roads.b, w.land.roads.a]; };
const go = (w, p, to, job, wait) => { p.path = route(w, p.x, p.y, ...to) || []; p.job = job; p.then = wait; };

// ---- Time runs one way: what happens in one world reaches each later world a moment afterwards.
function carry(w, e, x, y, kind, act) { w.waves.push({ t: w.t, e, x, y, kind }); for (let k = e + 1; k < w.stack.length; k++) w.later.push({ at: w.t + (k - e) * DELAY, act: () => act(w.eras[k]) }); }
export function fell(w, e, i) { const T = w.eras[e].trees[i]; if (!T || T.gone) return false; T.gone = w.t || .01; carry(w, e, w.sites[i].x, w.sites[i].y, 'fell', W => { if (!W.trees[i].gone) W.trees[i].gone = w.t; }); return true; }
export function grow(w, e, i) { w.eras[e].trees[i] = { age: .12, gone: 0 }; carry(w, e, w.sites[i].x, w.sites[i].y, 'grow', W => { if (W.trees[i].gone) W.trees[i] = { age: .8, gone: 0 }; }); }
export function plant(w, e, x, y) { if (!w.room(x, y, .45)) return false; w.sites.push({ x, y, kind: w.leaf[Math.floor(w.r() * 6)], wild: true }); w.eras.forEach(W => W.trees.push({ age: 0, gone: -1 })); grow(w, e, w.sites.length - 1); return true; }
/** Do something while time stands still: it reaches the later worlds at once, already finished, and nothing else stirs. */
export function atOnce(w, act) { const n = w.later.length, v = w.waves.length, done = act(); w.later.splice(n).forEach(l => l.act()); w.waves.length = v; for (const W of w.eras) for (const T of W.trees) if (T.gone === w.t) T.gone = w.t - 1; return done; }
export function raise(w, e, i) { const P = w.eras[e].plots[i]; if (P.level >= w.stack[e].levels || P.work) return false; P.level++; P.work = BUILD; carry(w, e, ...w.plots[i], 'build', W => { const Q = W.plots[i]; if (!Q.level) { Q.level = 1; Q.work = BUILD; } }); return true; }
export const standing = (w, e) => w.eras[e].trees.filter(T => !T.gone).length, homes = (w, e) => w.eras[e].plots.filter(P => P.level).length;

function think(w, W, p) {
  const E = w.stack[W.e];
  if (p.job === 'to') { p.job = 'work'; p.wait = p.then; return; }
  if (p.job === 'work') { if (p.tree != null) { const s = w.sites[p.tree]; if (!W.trees[p.tree].gone) fell(w, W.e, p.tree); p.tree = null; } p.load = 1; go(w, p, beside(w, w.places.store), 'home', 1); return; }
  if (p.job === 'home') { p.load = 0; W.stock++; p.job = 'idle'; p.wait = 1; if (W.stock >= LOADS) { const l = Math.min(...W.plots.map(P => P.level)), i = W.plots.findIndex(P => P.level === l && !P.work); if (i >= 0 && l < E.levels && raise(w, W.e, i)) W.stock -= LOADS; else W.stock = Math.min(W.stock, LOADS); } return; }
  if (p.works && E.gather === 'tree') {
    const store = w.places.store; let best = -1, d = 1e9; W.trees.forEach((T, i) => { const s = w.sites[i], q = Math.hypot(s.x - p.x, s.y - p.y) + Math.hypot(s.x - store[0], s.y - store[1]) + (T.age < .7 ? 99 : 0) + (s.wild ? 40 : 0); if (!T.gone && q < d && !W.people.some(o => o.tree === i)) { d = q; best = i; } });
    if (best >= 0 && d < 70 && standing(w, W.e) > sitesLeft(w)) { const s = w.sites[best]; p.tree = best; go(w, p, [s.x + .28, s.y + .28], 'to', 7 + w.r() * 4); return; }
  } else if (p.works) { const f = w.places[w.r() < .75 ? 'field' : 'source']; go(w, p, beside(w, f), 'to', 4 + w.r() * 4); return; }
  const all = Object.keys(w.places).filter(k => k !== 'field'); go(w, p, beside(w, w.places[all[Math.floor(w.r() * all.length)]]), 'visit', 0); p.wait = 0;
}
const sitesLeft = w => w.sites.length * .55;    // no wood is ever cleared: people stop when nearly half has gone

export function step(w) {
  w.t += STEP; const due = w.later.filter(l => l.at <= w.t); if (due.length) { w.later = w.later.filter(l => l.at > w.t); due.forEach(l => l.act()); }
  w.waves = w.waves.filter(v => w.t - v.t < 3.5);
  const R = w.land.roads; for (const W of w.eras) {
    W.trees.forEach((T, i) => { if (T.gone > 0 && w.t - T.gone > REGROW) grow(w, W.e, i); else if (!T.gone && T.age < 1) T.age = Math.min(1, T.age + STEP / 50); });
    for (const P of W.plots) if (P.work) P.work = Math.max(0, P.work - STEP);
    if (W.people.length < 6 + homes(w, W.e)) person(w, W);
    for (const p of W.people) {
      p.ox = p.x; p.oy = p.y;
      if (p.path.length) { const [x, y] = p.path[0], d = Math.hypot(x - p.x, y - p.y), v = .75 * STEP; if (d <= v) { p.x = x; p.y = y; p.path.shift(); } else { p.dx = (x - p.x) / d; p.dy = (y - p.y) / d; p.x += p.dx * v; p.y += p.dy * v; } p.gait += v * 1.15; }
      else if (p.wait > 0) { p.wait -= STEP; if (p.job === 'work') p.gait += STEP * .75; }
      else if (p.job === 'visit') { p.job = 'idle'; p.wait = 2 + w.r() * 5; }
      else think(w, W, p);
    }
    for (const c of W.cars) { c.old = c.at; if (c.wait > 0) { c.wait -= STEP; continue; } const ahead = W.cars.some(o => o !== c && o.road !== c.road && !(o.wait > 0) && c.road === 'b' && Math.max(R.b - Math.max(o.at, o.at - o.way * o.tail), Math.min(o.at, o.at - o.way * o.tail) - R.b) < 1.1 && (R.a - c.at) * c.way > .3 && (R.a - c.at) * c.way < 1.4); if (ahead) continue; c.at += c.way * c.speed * STEP; if (c.way < 0 ? c.at < -.1 - c.tail : c.at > N + .1 + c.tail) { c.way *= -1; c.at = c.old = c.way > 0 ? 0 : N; c.wait = 3 + w.r() * 6; } }
  }
}
