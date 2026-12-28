import { create, step, fell, plant, stackOf, slotFor, swap, WORLDS, STEP } from './world.js';
import { density, pace } from './pace.js';
import { load, change, draw, pick, at, FULL, HALF } from './draw.js';
const $ = s => document.querySelector(s), cv = $('#stack'), ctx = cv.getContext('2d', { alpha: false }), q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)');
let seed = +q.get('seed'); const seen = sessionStorage.getItem('worlds'); while (!seed || !q.get('seed') && stackOf(seed).join() === seen) seed = 1 + Math.floor(Math.random() * 1e6);    // never the same three worlds twice running
const asked = (q.get('worlds') || '').split(',').filter(k => WORLDS.some(W => W.id === k)), w = create(seed, new Set(asked).size === 3 ? asked : undefined); sessionStorage.setItem('worlds', w.stack.map(W => W.id).join());
 for (let i = 0; i < 200; i++) step(w);    // a new piece of land for every visit; ?seed= brings one back, ?worlds= names three
const speed = pace(); let cam = { s: 1, x: 0, y: 0 }, paused = calm.matches, acc = 0, last = 0, now = 0, dpr = 1, screen = 0, spent = 0, dirty = true, aim = null, ghost = null;

/** The view never moves: the whole stack is made as large as the window allows, beside the name on a wide window and under it on a tall one. */
function size() {
  if (!FULL) return;    // the land is still being made
  const W = innerWidth, H = innerHeight, side = W >= 480 && W / H > .95; document.body.classList.toggle('side', side);
  const R = $('header').getBoundingClientRect(), t = side ? Math.min(24, H * .025) : R.bottom + 10, b = side ? Math.min(24, H * .025) : 74, edge = side ? 16 : 10, room = side ? W - R.right - 24 - 64 : W - edge * 2;
  const s = Math.min(room / FULL[2], (H - t - b) / FULL[3]), half = FULL[2] * s / 2, mid = side ? Math.max(W / 2, R.right + 24 + half) : W / 2;
  screen = devicePixelRatio; dpr = density(W, H, screen, speed.step); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cam = { s: s * dpr, x: (mid - (FULL[0] + FULL[2] / 2) * s) * dpr, y: (t + (H - t - b - FULL[3] * s) / 2 - FULL[1] * s) * dpr, bg: getComputedStyle(document.body).backgroundColor, aim }; dirty = true;
  document.body.style.setProperty('--pick', Math.min(W - 64, mid + half + 16) + 'px');
}
for (const k of ['wheel', 'touchmove', 'gesturestart']) addEventListener(k, e => e.cancelable && e.preventDefault(), { passive: false });    // some browsers still drag or bounce a page that has nothing to scroll
addEventListener('resize', size); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', size);

// ---- Planting and felling
const world = e => [(e.clientX * dpr - cam.x) / cam.s, (e.clientY * dpr - cam.y) / cam.s];
/** What is under the pointer. A trunk can be a few dots wide, so just beside one is near enough, unless there is room to plant there. */
function under(e) { const [X, Y] = world(e), h = pick(w, X, Y); if (!h || h.solid || h.tree != null || w.room(h.x, h.y, .45)) return h; const d = (e.pointerType === 'touch' ? 9 : 4) * dpr / cam.s; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const k = pick(w, X + i * d, Y + j * d); if (k && k.tree != null && k.e === h.e) return k; } return h; }
cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const h = under(e); cv.classList.toggle('on', !!h && !h.solid && (h.tree != null || w.room(h.x, h.y, .45))); });
cv.addEventListener('click', e => { const h = under(e); if (!h || h.solid) return; const done = h.tree != null ? fell(w, h.e, h.tree) : plant(w, h.e, h.x, h.y); if (done) { const v = w.waves.at(-1); if (v) v.mine = true; } if (done && paused) { for (let i = 0; i < 25; i++) step(w); dirty = true; } });
const play = $('#play'), playing = () => { play.setAttribute('aria-label', paused ? 'Play' : 'Pause'); play.classList.toggle('paused', paused); }; play.onclick = () => { paused = !paused; playing(); }; playing(); calm.addEventListener('change', () => { paused = calm.matches; playing(); });

// ---- The picker: a small square for every world, the latest on top. Only worlds that are not on show are offered, so every square can be pressed.
const CHIP = {    // top, side, and a little sign of what is there
  dinosaurs: ['#7d9148', '#a65f42', '<path fill="#54453c" d="M11 17l4.500-9h5l4.500 9q-7 4-14 0z"/><path fill="#e2703a" d="M15.500 8h5l-1 2.200-.8 3.300-1.200-3.300-1.200 1.400z"/>'],
  medieval: ['#c3a04e', '#86603d', '<path fill="#a39a88" d="M13 17.500V6h2v2h2V6h1v13q-3 0-5-1.500z"/><path fill="#6d6558" d="M18 19V6h1v2h2V6h2v11.500q-2 1.500-5 1.500z"/>'],
  pirates: ['#e0c284', '#b9773f', '<path fill="#5d3b22" d="M11 15.500h14l-2.500 4.500h-9z"/><path fill="#5d3b22" d="M17.500 3h1v13h-1z"/><path fill="#2f2a2c" d="M12.500 5h11q-1.500 4 0 8h-11q1.500-4 0-8z"/><circle fill="#efe6d2" cx="18" cy="8.700" r="1.800"/>'],
  graveyard: ['#7c7f55', '#5c4b52', '<path fill="#8b8880" d="M13.500 18.500V9.500a4.500 4.500 0 0 1 9 0v9q-4.500 2.300-9 0z"/><path fill="#5a5752" d="M17.200 7.800h1.600v2h2v1.500h-2v5h-1.600v-5h-2V9.800h2z"/><circle fill="#e2761f" cx="25" cy="17.500" r="2.600"/>'],
  winter: ['#edf1f5', '#93b0c6', '<path fill="#5a3b26" d="M17.200 16h1.600v3.500h-1.600z"/><path fill="#3f6b4a" d="M18 2.500l4 6h-2l3.500 5h-2L25 17.500H11l3.500-4h-2l3.500-5h-2z"/><path fill="#fff" d="M18 2.500l2.700 4-2.700 1-2.700-1zM14.500 11l3.500 1.300 3.500-1.300 1.300 1.800-4.800 1.700-4.800-1.700z"/>'],
  modern: ['#82ad58', '#9c9486', '<path fill="#8d9490" d="M13 16.500V4l5 2.200V19z"/><path fill="#515855" d="M18 19V6.200L23 4v12.500z"/><path fill="#f2cf83" d="M14.300 7l1.200.5v1.700l-1.200-.5zM15.900 11.200l1.200.5v1.700l-1.200-.5zM19.400 9l1.200-.5v1.700l-1.200.5z"/>'],
  future: ['#c2d3aa', '#d3bd92', '<path fill="#8a6547" d="M17.200 11h1.600v7h-1.600z"/><path fill="#dfa09f" d="M18 3.500a4 4 0 0 1 3.800 3 3.500 3.500 0 0 1-1.300 6.500h-5a3.500 3.500 0 0 1-1.300-6.500 4 4 0 0 1 3.800-3z"/>'],
  frontier: ['#a8748a', '#6f4a62', '<path fill="#d9cbb3" d="M11.500 17a6.500 8 0 0 1 13 0q-6.500 4-13 0z"/><path fill="#b9633a" d="M11.500 16.200q6.500 3.800 13 0v1.300q-6.500 3.800-13 0z"/><path fill="#6fdcae" d="M17.500 4.500h1V10h-1zM18 3a1.300 1.300 0 1 1 0 2.600A1.300 1.300 0 0 1 18 3z"/>'] };
const picker = $('#worlds'), chips = [...WORLDS].reverse().map(W => { const b = document.createElement('button'), [a, s, sign] = CHIP[W.id]; b.type = 'button'; b.title = W.name; b.setAttribute('aria-label', W.name); b.innerHTML = `<svg viewBox="0 0 36 32" aria-hidden="true"><path fill="${s}" d="M2 16l16 8v6L2 22z"/><path fill="${s}" d="M34 16l-16 8v6l16-8z"/><path fill="#000" opacity=".22" d="M34 16l-16 8v6l16-8z"/><path fill="${a}" d="M18 8l16 8-16 8L2 16z"/>${sign}</svg>`; b.onclick = () => send(W.id); picker.append(b); return [W, b, a]; });
let busy = false;
const shown = () => { for (const [W, b] of chips) b.hidden = w.stack.includes(W); }, point = id => { const e = id && !busy ? slotFor(w, id) : -1; aim = e < 0 ? null : [e, chips.find(c => c[0].id === id)[2]]; cam.aim = aim; dirty = true; }; shown();
for (const [W, b] of chips) { b.onpointerenter = e => e.pointerType !== 'touch' && point(W.id); b.onfocus = () => b.matches(':focus-visible') && point(W.id); b.onpointerleave = b.onblur = () => point(null); }
async function send(id) {
  const e = slotFor(w, id), out = w.stack[e]; if (busy || e < 0) return; busy = true; const held = chips.find(c => c[0].id === id)[1] === document.activeElement; point(null); picker.setAttribute('aria-busy', true);
  try { await change(w, w.stack.map((W, i) => i === e ? WORLDS.find(o => o.id === id) : W), () => { if (!calm.matches) { ghost = { at: performance.now(), pic: Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }) }; ghost.pic.getContext('2d').drawImage(cv, 0, 0); } swap(w, id); }); sessionStorage.setItem('worlds', w.stack.map(W => W.id).join()); size(); }
  finally { busy = false; picker.removeAttribute('aria-busy'); shown(); if (held) chips.find(c => c[0] === out || c[0].id === id && !c[1].hidden)?.[1].focus({ preventScroll: true }); }    // if a picture will not load, the old three simply stay
}

function tick(ms) {
  requestAnimationFrame(tick); const gap = (ms - last) / 1000 || 0, dt = Math.min(.1, gap); last = ms;
  if (!paused) { now += dt; acc += dt; while (acc >= STEP) { step(w); acc -= STEP; } dirty = true; }
  if (speed.frame(gap, spent) || devicePixelRatio !== screen) size();    // before drawing, so the page never blinks
  spent = 0; if (dirty || ghost) { dirty = false; const t = performance.now(); draw(ctx, w, cam, acc / STEP, now); fadeOut(); stats.push(spent = performance.now() - t); if (stats.length > 120) stats.shift(); }
}
/** The old picture melts away over the new one. */
function fadeOut() { if (!ghost) return; const a = 1 - (performance.now() - ghost.at) / 450; if (a <= 0 || ghost.pic.width !== cv.width || ghost.pic.height !== cv.height) { ghost = null; dirty = true; return; } ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(ghost.pic, 0, 0); ctx.globalAlpha = 1; }
const stats = [], began = performance.now(); window.layers = { w, stats, at, get cam() { return cam; }, get full() { return FULL; } };
await load(w); size(); document.fonts?.ready.then(size); stats.ready = Math.round(performance.now()); stats.made = Math.round(performance.now() - began); document.body.dataset.ready = 1; requestAnimationFrame(tick);
