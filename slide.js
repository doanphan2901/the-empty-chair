// Opening slide: one continuous shot — flycam over Vitória descends onto the clinic, follows a patient inside,
// he sits down, a nurse steps out and calls a name. Captions are cued by video time.
const $ = (id) => document.getElementById(id);
// >>> put the presenters' names here <<<
const PRESENTERS = { A: 'Đoan', B: 'Hân', C: 'Bình' };
// ?print renders every slide in its final state (all reveals shown, no animation) for PDF export
const PRINT = new URLSearchParams(location.search).has('print');
if (PRINT) document.documentElement.classList.add('print');
// the deck is laid out for 1280×720; on bigger screens (projector, 1080p, 4K) scale everything up proportionally
function fit() { const z = Math.min(innerWidth / 1280, innerHeight / 720); document.documentElement.style.zoom = z > 1.02 ? z.toFixed(3) : ''; }
fit(); addEventListener('resize', fit);
const v = $('vMain');
const ui = { hero: $('hero'), cap: $('cap'), capText: $('capText'), capEyebrow: $('capEyebrow'), capActions: $('capActions'),
  label: $('sceneLabel'), hint: $('hint'), pillTitle: $('pillTitle'), pillSub: $('pillSub') };

// [time (s), eyebrow, text]
const CUES = [
  [1.2, 'Vitória · 7:52 AM', 'Thousands of medical appointments are booked in this city every day.'],
  [9.6, 'Praia do Canto · 7:58 AM', 'He arrives right on time.'],
  [13.4, 'Viver Bem Clinic', 'Inside, everyone is waiting for their turn.'],
  [16.6, 'Waiting room · 8:00 AM', 'Yet some chairs stay empty.'],
  [19.6, 'Exam room 3 · 8:05 AM', 'The nurse calls out: “Maria Souza?”'],
];
const END = ['Waiting room · 8:05 AM', 'Nobody stands up.'];
// [time, pill title, pill sub, scene label]
const PLACES = [
  [0, 'Vitória · Espírito Santo', 'Brazil · 2016', 'Scene 1 · The city'],
  [9.0, 'Praia do Canto', 'Vitória · ES', 'Scene 2 · The clinic'],
];

let phase = 'intro', cueIdx = 0, placeIdx = 0;

function caption(eyebrow, text) {
  ui.cap.classList.add('show');
  ui.capText.style.opacity = 0;
  setTimeout(() => { ui.capEyebrow.textContent = eyebrow; ui.capText.textContent = text; ui.capText.style.opacity = 1; }, 250);
}
function place(p) { ui.pillTitle.textContent = p[1]; ui.pillSub.textContent = p[2]; ui.label.textContent = p[3]; }

function intro() {
  phase = 'intro'; cueIdx = 0; placeIdx = 0;
  v.pause(); v.currentTime = 0; v.classList.add('show', 'idle');
  ui.hero.classList.add('show'); ui.cap.classList.remove('show'); ui.capActions.classList.remove('show');
  ui.hint.style.opacity = 1; place(PLACES[0]);
}

function enter() {
  if (phase !== 'intro') return;
  phase = 'play';
  ui.hero.classList.remove('show'); ui.hint.style.opacity = 0;
  v.classList.remove('idle');
  v.play();
}

v.addEventListener('timeupdate', () => {
  if (phase !== 'play') return;
  while (cueIdx < CUES.length && v.currentTime >= CUES[cueIdx][0]) { caption(CUES[cueIdx][1], CUES[cueIdx][2]); cueIdx++; }
  while (placeIdx + 1 < PLACES.length && v.currentTime >= PLACES[placeIdx + 1][0]) { placeIdx++; place(PLACES[placeIdx]); }
});
v.addEventListener('ended', () => {
  if (phase !== 'play') return;
  phase = 'end';
  caption(END[0], END[1]);
  setTimeout(() => ui.capActions.classList.add('show'), 1400);
});

function skip() {
  if (phase === 'intro') return enter();
  if (phase === 'play') { v.currentTime = Math.max(v.currentTime, v.duration - 0.05); return; }
  if (phase === 'end') return deck(0);
  if (phase === 'deck') { if (reveal(slides[cur])) return; return deck(cur + 1); }
}
function back() {
  if (phase === 'deck') { if (cur === 0) return leaveDeck(); return deck(cur - 1); }
  if (phase === 'end') intro();
}

// ---------------- deck (content slides after the film) ----------------
const D = $('deck'), slides = [...D.querySelectorAll('.slide')], dots = $('deckDots');
let cur = -1;

function bars(sl, on) {
  const boxes = sl.matches && sl.matches('[data-max]') ? [sl] : [...sl.querySelectorAll('[data-max]')];
  boxes.forEach((box) => {
    const mx = parseFloat(box.dataset.max);
    box.querySelectorAll('i[style*="--v"]').forEach((b) => {
      const val = parseFloat(b.style.getPropertyValue('--v'));
      b.style.width = on ? (val / mx * 100).toFixed(1) + '%' : '0';
    });
  });
}
// ---- empty-chair pictograms: <div class="chairs" data-n data-empty [data-caught]> ----
const CHAIR = (cls) => `<svg viewBox="0 0 40 48" class="ch ${cls}"><g class="person"><circle cx="20" cy="9" r="5.2"/><path d="M11 31 q0-13 9-13 q9 0 9 13z"/></g>
  <path class="seat" d="M8 30h24v5H8z"/><path class="back" d="M10 14h20v14H10z" rx="2"/><path class="leg" d="M10 35v11M30 35v11"/>
  <path class="tick" d="M13 24l5 5 9-10"/></svg>`;
document.querySelectorAll('.chairs').forEach((box) => {
  const n = +box.dataset.n, e = +box.dataset.empty, c = +(box.dataset.caught || 0);
  // spread the empty chairs evenly through the row
  const empt = new Set(); for (let k = 0; k < e; k++) empt.add(Math.round((k + 0.5) * n / e - 0.5));
  let html = '', ce = 0;
  for (let k = 0; k < n; k++) {
    if (!empt.has(k)) { html += CHAIR('full'); continue; }
    html += CHAIR('empty' + (box.dataset.caught ? (ce++ < c ? ' got' : ' miss') : ''));
  }
  box.innerHTML = html;
  [...box.children].forEach((ch, k) => ch.style.setProperty('--i', k));
});
// thank-you slide: the no-show rate counts down to 0% while the chairs fill
let countT = 0;
function countDown(sl, on) {
  const el = sl.querySelector('.count'); if (!el) return;
  cancelAnimationFrame(countT);
  const from = parseFloat(el.dataset.from);
  if (!on) { el.textContent = from.toFixed(1) + '%'; el.classList.remove('zero'); return; }
  if (PRINT) { el.textContent = '0%'; el.classList.add('zero'); return; }
  const t0 = performance.now() + 700, dur = 10 * 180 + 400;
  const step = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / dur));
    el.textContent = (from * (1 - k)).toFixed(1) + '%';
    if (k < 1) countT = requestAnimationFrame(step); else { el.textContent = '0%'; el.classList.add('zero'); }
  };
  countT = requestAnimationFrame(step);
}
function chairs(sl, on) {
  sl.querySelectorAll('.chairs').forEach((box) => {
    box.classList.toggle('in', on);
    [...box.children].forEach((ch, k) => ch.style.transitionDelay = on ? (k * 45) + 'ms' : '0ms');
  });
}
// ---------------- creative effects ----------------
const RM = PRINT || matchMedia('(prefers-reduced-motion: reduce)').matches;
// 1) progress = a row of chairs that fills up as the talk goes on
slides.forEach((_, i) => { const d = document.createElement('span'); d.className = 'pc'; d.innerHTML = CHAIR('full'); d.onclick = () => deck(i); d.title = 'Slide ' + (i + 1); dots.appendChild(d); });
// 2) numbers count up from zero
const NUM_SEL = '.kpis b, .vs b, .facts b, .step b, .gains b, .roc em, .cm b';
function countUp(root) {
  root.querySelectorAll(NUM_SEL).forEach((el) => {
    if (el.closest('.frag:not(.shown)') && !root.classList.contains('frag')) return;
    const fin = el.dataset.fin || (el.dataset.fin = el.textContent);
    const m = fin.match(/^([^\d]*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m || /\d/.test(m[3])) return;
    const val = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, comma = m[2].includes(',');
    if (RM || val === 0) { el.textContent = fin; return; }
    const t0 = performance.now(), dur = 900;
    const fmt = (x) => { let t = x.toFixed(dec); if (comma) t = Number(t).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); return m[1] + t + m[3]; };
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(val * e); if (k < 1) requestAnimationFrame(step); else el.textContent = fin; };
    el.textContent = fmt(0); requestAnimationFrame(step);
  });
}
// 3) step-by-step reveals (.frag) — the plot twist appears on the next key press
function pending(sl) { return sl.querySelectorAll('.frag:not(.shown)').length; }
function reveal(sl) {
  const f = sl.querySelector('.frag:not(.shown)'); if (!f) return false;
  f.classList.add('shown'); bars(f, true); countUp(f);
  if (!pending(sl)) done(sl);
  D.classList.toggle('pending', pending(sl) > 0);
  return true;
}
// 4) "FOOLED" rubber stamp lands once the twist is out
function done(sl) { if (sl.querySelector('.stamp')) setTimeout(() => sl.classList.add('stamped'), RM ? 0 : 650); }
function resetFx(sl, showAll) {
  sl.classList.remove('stamped');
  sl.querySelectorAll('.frag').forEach((f) => f.classList.toggle('shown', showAll));
}
function deck(i) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (phase === 'deck' && i === cur) return;
  phase = 'deck'; v.pause();
  D.classList.add('on'); ui.cap.classList.remove('show'); ui.capActions.classList.remove('show');
  slides.forEach((sl, k) => {
    sl.classList.toggle('on', k === i); sl.classList.toggle('past', k < i);
    if (k !== i) { bars(sl, false); chairs(sl, false); countDown(sl, false); }
  });
  const goingBack = i < cur, sl = slides[i];
  resetFx(sl, goingBack || PRINT);
  D.classList.toggle('pending', pending(sl) > 0);
  setTimeout(() => {
    bars(sl, false); sl.querySelectorAll('.frag.shown').forEach((f) => bars(f, true));
    sl.querySelectorAll('[data-max]').forEach((b) => { if (!b.closest('.frag:not(.shown)')) bars(b, true); });
    chairs(sl, true); countDown(sl, true); countUp(sl);
    if (!pending(sl)) done(sl);
  }, 250);
  D.classList.toggle('closing', slides[i].classList.contains('close'));
  [...dots.children].forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('past', k < i); });
  $('deckPart').textContent = (slides[i].dataset.part || '').replace(/Person ([ABC])/, (_, k) => PRESENTERS[k]);
  $('deckNum').textContent = (i + 1) + ' / ' + slides.length;
  cur = i; history.replaceState(null, '', '#s' + (i + 1));
}
function leaveDeck() {
  D.classList.remove('on'); cur = -1; phase = 'end';
  history.replaceState(null, '', location.pathname);
  caption(END[0], END[1]); ui.capActions.classList.add('show');
}

$('btnEnter').addEventListener('click', enter);
$('btnReplay').addEventListener('click', intro);
$('btnRestart').addEventListener('click', () => { D.classList.remove('on'); cur = -1; intro(); });
$('btnDeck').addEventListener('click', () => deck(0));
addEventListener('keydown', (e) => {
  if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); skip(); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); back(); }
  if (e.key === 'r' || e.key === 'R') { D.classList.remove('on'); cur = -1; intro(); }
  if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFull(); }
});
function toggleFull() {
  const el = document.documentElement;
  const on = document.fullscreenElement || document.webkitFullscreenElement;
  if (on) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
}
window.__slide = { get phase() { return phase; }, get cur() { return cur; }, enter, intro, deck, v };
intro();
// rehearsal shortcut: index.html#s3 opens slide 3 directly
const m = location.hash.match(/^#s(\d+)$/); if (m) deck(parseInt(m[1]) - 1);
addEventListener('hashchange', () => { const h = location.hash.match(/^#s(\d+)$/); if (h && parseInt(h[1]) - 1 !== cur) deck(parseInt(h[1]) - 1); });
