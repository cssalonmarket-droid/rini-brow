{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const slides = $$('.slide');
const names = ['Intro', 'First visit', 'One by one', 'Length', 'Brows', 'Lips', 'Pricing', 'Studio', 'Class', 'Expats', 'Visit'].slice(0, slides.length);
const hdr = $('#hdr'), dock = $('#dock');
const cur = $('#cur'), tot = $('#tot'), dot = $('#progDot'), plabel = $('#progLabel');
tot.textContent = String(slides.length).padStart(2, '0');
let idx = 0;

// ---------- which slide is on screen ----------
const go = (i) => { const s = slides[Math.max(0, Math.min(slides.length - 1, i))]; s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
const setIdx = (i) => {
  idx = i;
  const s = slides[i];
  const dark = s.hasAttribute('data-dark');
  hdr.classList.toggle('on-dark', dark); dock.classList.toggle('on-dark', dark);
  cur.textContent = String(i + 1).padStart(2, '0');
  plabel.textContent = names[i];
  const t = slides.length > 1 ? i / (slides.length - 1) : 0;
  const x = (1 - t) ** 2 * 2 + 2 * (1 - t) * t * 60 + t * t * 118;
  const y = (1 - t) ** 2 * 22 + 2 * (1 - t) * t * -6 + t * t * 22;
  dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1));
  $('#exploreLabel').textContent = i === slides.length - 1 ? 'Back to start' : 'Explore';
  $$('.nav a').forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + s.id)));
};
// The active slide is the one that holds the middle of the viewport, so tall mobile slides
// (price list, access) still register correctly instead of waiting for a 50% intersection.
const activeIndex = () => {
  const mid = innerHeight / 2;
  let best = 0, bestD = Infinity;
  slides.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    const d = (r.top <= mid && r.bottom >= mid) ? -1 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
};
let lastIdx = -1, ticking = false;
const syncIdx = () => {
  ticking = false;
  const i = activeIndex();
  const s = slides[i];
  if (i !== lastIdx) {
    lastIdx = i; setIdx(i);
    slides.forEach((x) => x.classList.toggle('in', x === s));
    enter(s);
  }
};
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(syncIdx); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
$('#prev').addEventListener('click', () => go(idx - 1));
$('#next').addEventListener('click', () => go(idx + 1));
$('#explore').addEventListener('click', () => go(idx === slides.length - 1 ? 0 : idx + 1));
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea,select,[contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
});

// ---------- showcase slides: dots swap photo, background and caption ----------
const shows = $$('.show').map((s) => {
  const bgs = $$('.bg img', s), pics = $$('.frame img', s), btns = $$('.dots button', s), word = $('.word', s), cap = $('[data-cap]', s);
  let at = 0, timer = null, touched = false;
  const pick = (i, user) => {
    if (user) { touched = true; clearInterval(timer); }
    if (i === at) return;
    at = i;
    btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    pics.forEach((p, k) => p.classList.toggle('on', k === i));
    bgs.forEach((p, k) => p.classList.toggle('on', k === i));
    cap.textContent = btns[i].getAttribute('aria-label');
    if (!reduce) { word.classList.add('swap'); setTimeout(() => word.classList.remove('swap'), 320); }
  };
  btns.forEach((b, k) => b.addEventListener('click', () => pick(k, true)));
  const auto = (on) => { clearInterval(timer); if (on && !touched && !reduce) timer = setInterval(() => pick((at + 1) % pics.length), 4200); };
  return { el: s, auto };
});
const showIO = new IntersectionObserver((es) => es.forEach((e) => { const sh = shows.find((x) => x.el === e.target); if (sh) sh.auto(e.isIntersecting && e.intersectionRatio > 0.55); }), { threshold: [0, 0.55] });
shows.forEach((s) => showIO.observe(s.el));

// ---------- per-slide entrances ----------
const done = new Set();
function enter(s) {
  if (s.id === 's-visit') { const v = $('#vid'); const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  if (done.has(s.id)) return;
  done.add(s.id);
  if (s.id === 's-lash') countUp($('[data-count]', s));
  if (s.id === 's-one') setTimeout(() => assemble(true), reduce ? 0 : 500);
}
new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) $('#vid').pause(); }), { threshold: 0.1 }).observe($('#s-visit'));
function countUp(el) {
  const to = +el.dataset.count, small = el.querySelector('small').outerHTML, pre = el.dataset.prefix || '';
  if (reduce) return;
  const t0 = performance.now(), dur = 1400;
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - (1 - p) ** 4;
    el.innerHTML = pre + Math.round(to * e).toLocaleString('en-US') + small;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- lash geometry ----------
const quad = (P0, P1, P2, t) => {
  const u = 1 - t;
  return { x: u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], y: u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1],
    tx: 2 * u * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), ty: 2 * u * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]) };
};
const lashPath = (lid, t, L, k) => {
  const q = quad(lid[0], lid[1], lid[2], t);
  const m = Math.hypot(q.tx, q.ty), nx = q.ty / m, ny = -q.tx / m;
  const a = (t - 0.5) * 1.3, dx = nx * Math.cos(a) - ny * Math.sin(a), dy = nx * Math.sin(a) + ny * Math.cos(a);
  const side = t < 0.5 ? -1 : 1;
  const cx = q.x + dx * L * 0.55, cy = q.y + dy * L * 0.55;
  const ex = q.x + dx * L * (1 - k * 0.25) + side * k * L * 0.12, ey = q.y + dy * L * (1 - k * 0.2) - k * L * 0.38;
  return `M${q.x.toFixed(1)} ${q.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
};
const profile = (t) => 0.62 + 0.36 * Math.sin(Math.PI * t) + 0.18 * Math.max(0, Math.min(1, (t - 0.55) / 0.45));
const NS = 'http://www.w3.org/2000/svg';

// ---------- one by one: scattered lashes assemble on the lid ----------
const LID1 = [[40, 190], [300, 40], [560, 190]];
const g1 = $('#lashes');
const N1 = 30;
for (let i = 0; i < N1; i++) {
  const t = 0.05 + 0.9 * (i / (N1 - 1));
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', lashPath(LID1, t, 48 * profile(t), 0.5));
  p.setAttribute('class', 'l'); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#1D1D1F');
  p.setAttribute('stroke-width', (1.4 + 0.9 * Math.sin(Math.PI * t)).toFixed(2)); p.setAttribute('stroke-linecap', 'round');
  const r = (n) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
  p.dataset.off = `translate(${(r(1) * 220).toFixed(0)}px, ${(r(2) * 120 - 40).toFixed(0)}px) rotate(${(r(3) * 120).toFixed(0)}deg)`;
  p.style.transform = p.dataset.off;
  p.style.transitionDelay = (Math.abs(r(4)) * 0.35).toFixed(2) + 's';
  g1.appendChild(p);
}
const asmBtn = $('#asmBtn');
function assemble(on) {
  asmBtn.setAttribute('aria-pressed', String(on));
  asmBtn.textContent = on ? 'Scatter again' : 'Gather the lashes';
  $$('.l', g1).forEach((p) => { p.style.transform = on ? 'none' : p.dataset.off; });
}
asmBtn.addEventListener('click', () => assemble(asmBtn.getAttribute('aria-pressed') !== 'true'));

// ---------- length & curl ----------
const LID2 = [[40, 200], [300, 50], [560, 200]];
const g2 = $('#lenLashes'), N2 = 34;
const lenPaths = Array.from({ length: N2 }, (_, i) => {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('stroke-width', (1.3 + 0.9 * Math.sin(Math.PI * (i / (N2 - 1)))).toFixed(2));
  g2.appendChild(p); return p;
});
let len = 10, curl = 'C';
const drawLen = () => {
  const k = { N: 0.08, C: 0.45, D: 0.78 }[curl];
  lenPaths.forEach((p, i) => { const t = 0.05 + 0.9 * (i / (N2 - 1)); p.setAttribute('d', lashPath(LID2, t, len * 5.6 * profile(t), k)); });
  $('#lenNum').textContent = len;
};
$('#len').addEventListener('input', (e) => { len = +e.target.value; drawLen(); });
$$('#s-len .chips button').forEach((b) => b.addEventListener('click', () => {
  curl = b.dataset.c; $$('#s-len .chips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); drawLen();
}));
drawLen();
const flow = $('#flow');
for (let i = 0; i < 16; i++) {
  const y = 20 + i * 17, p = document.createElementNS(NS, 'path');
  p.setAttribute('d', `M-200 ${y} C 0 ${y - 30 + (i % 3) * 18}, 300 ${y + 40 - (i % 4) * 14}, 800 ${y - 10}`);
  flow.appendChild(p);
}

// ---------- class inquiry: pick three, copy the message, open KakaoTalk ----------
const pickd = {};
const askSum = $('#askSum');
const askText = () => `[Rini brow class inquiry] Course: ${pickd.course} / Experience: ${pickd.exp} / Start: ${pickd.when}`;
$$('#s-academy .opts').forEach((g) => {
  const bs = $$('button', g);
  pickd[g.dataset.k] = bs.find((b) => b.getAttribute('aria-pressed') === 'true').textContent;
  bs.forEach((b) => b.addEventListener('click', () => {
    bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    pickd[g.dataset.k] = b.textContent; askSum.textContent = askText();
  }));
});
askSum.textContent = askText();
$('#askGo').addEventListener('click', () => {
  const ok = $('#askOk');
  try { navigator.clipboard.writeText(askText()).then(() => { ok.textContent = 'Copied. Paste it into the opened KakaoTalk chat and send.'; }, () => { ok.textContent = "If it can't copy, send the message above as it is."; }); }
  catch (err) { ok.textContent = "If it can't copy, send the message above as it is."; }
});

// ---------- shop photo rail ----------
const rail = $('#rail');
$$('#s-inside .arrows button').forEach((b) => b.addEventListener('click', () => {
  const w = rail.querySelector('figure').getBoundingClientRect().width + 18;
  rail.scrollBy({ left: w * +b.dataset.dir, behavior: reduce ? 'auto' : 'smooth' });
}));
rail.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.stopPropagation(); e.preventDefault();
  const w = rail.querySelector('figure').getBoundingClientRect().width + 18;
  rail.scrollBy({ left: e.key === 'ArrowRight' ? w : -w, behavior: reduce ? 'auto' : 'smooth' });
});

// start on the slide that holds the middle of the viewport (after all state above is initialised)
syncIdx();
}
