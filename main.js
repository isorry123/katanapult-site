// The page on itch.io. If this is empty, the page says that a demo is on its way and shows no buttons.
const ITCH = 'https://isorry123.itch.io/katanapult';

const $ = (q) => document.querySelector(q), all = (q) => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (ITCH) {
  all('[data-itch]').forEach((a) => { a.href = ITCH; });
  all('[data-buy]').forEach((a) => { a.href = ITCH + '/purchase'; });
  all('[data-noitch]').forEach((e) => { e.hidden = true; });
  all('[data-itch-only]').forEach((e) => { e.hidden = false; });
}

// ---------- sound: off until somebody turns it on, and only then is anything loaded ----------
const NAMES = ['spring', 'glove', 'hit', 'blast', 'put', 'fuse', 'splash', 'yelp', 'body', 'metal', 'wood', 'creak', 'flap', 'meow', 'chest', 'plain', 'fine', 'rare', 'legendary'];
let air = null, loud = false; const noises = {}, lastAt = {};
$('#sound').addEventListener('click', async () => {
  loud = !loud; $('#sound').textContent = loud ? 'Sound: on' : 'Sound: off'; $('#sound').setAttribute('aria-pressed', loud);
  if (!loud) return;
  if (!air) {
    air = new AudioContext();
    await Promise.all(NAMES.map(async (n) => { try { noises[n] = await air.decodeAudioData(await (await fetch(`sound/${n}.mp3`)).arrayBuffer()); } catch { /* the page works without it */ } }));
  }
  air.resume(); play('put', 0.8);
});
function play(name, strength = 1) {
  if (!loud || !noises[name] || document.hidden || air.currentTime - (lastAt[name] ?? -1) < 0.05) return;
  lastAt[name] = air.currentTime;
  const from = air.createBufferSource(), level = air.createGain();
  from.buffer = noises[name]; from.playbackRate.value = 0.94 + Math.random() * 0.14; level.gain.value = Math.min(1, strength) * 0.55;
  from.connect(level).connect(air.destination); from.start();
}

// ---------- the toy ----------
const metres = (m) => `${Math.round(m)} m`;
let best = 0, puts = 0, held = 0; try { best = +localStorage.getItem('longest') || 0; } catch { /* private window */ }
const now = $('#now'), bestBox = $('#best');
const showBest = () => { bestBox.textContent = metres(best); };
try {
  const { createToy } = await import('./toy.js');
  const toy = createToy($('#toy'), {
    best,
    sound: play,
    put() { if (++puts > 2) $('#hint').classList.add('done'); },
    live(m) { if (m >= 0) { held = 0; const t = metres(m); if (now.textContent !== t) now.textContent = t; } },
    landed(m) { now.textContent = metres(m); if (m > best) { best = m; showBest(); bestBox.classList.remove('new'); void bestBox.offsetWidth; bestBox.classList.add('new'); try { localStorage.setItem('longest', m.toFixed(1)); } catch { /* private window */ } } },
  });
  if (location.hostname === 'localhost') window.toy = toy;
  $('.score').hidden = $('.belt').hidden = false; showBest();
  if (matchMedia('(pointer: coarse)').matches) $('#hint').textContent = 'Tap the road to put down a trap';
  const keys = all('[data-trap]');
  const press = (key) => {
    toy.swap(key.dataset.trap); keys.forEach((k) => k.setAttribute('aria-pressed', k === key));
  };
  keys.forEach((k) => k.addEventListener('click', () => press(k)));
  addEventListener('keydown', (e) => { const k = keys['123'.indexOf(e.key)]; if (k && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && scrollY < innerHeight * 0.7) press(k); });
} catch (problem) { console.warn(problem); $('.play').classList.add('picture'); }

// ---------- the trailer comes from YouTube, and nothing of it is loaded before the click; without this it's a plain link ----------
const trailer = $('.trailer a');
trailer.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/0Faa2idfxcg?autoplay=1&rel=0&playsinline=1'; f.title = 'Katanapult trailer';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
  trailer.replaceWith(f); f.focus();
});

// ---------- films only run while somebody can see them, and not at all for people who asked for less motion ----------
const films = all('.reel video');
if (calm) films.forEach((v) => { v.controls = true; });
else {
  const eye = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => { if (isIntersecting) target.play().catch(() => {}); else target.pause(); }), { threshold: 0.3 });
  films.forEach((v) => eye.observe(v));
}

// ---------- the road: the film behind the words changes with the place ----------
const stage = all('.stage video'), marks = all('.rail li'), stops = all('.stops article'); let here = -1;
function go(i) {
  if (i === here) return; here = i;
  stage.forEach((v, k) => { v.classList.toggle('on', k === Math.max(0, i)); if (k === i && !calm) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); if (k === i + 1 && i >= 0) v.preload = 'auto'; });
  marks.forEach((m, k) => m.classList.toggle('on', k <= i));
}
stage[0].classList.add('on');
const walk = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => { if (isIntersecting) go(Math.max(0, stops.indexOf(target) - 1)); }), { rootMargin: '-50% 0px -49% 0px' });
stops.forEach((s) => walk.observe(s));
new IntersectionObserver(([e]) => { if (!e.isIntersecting) { stage.forEach((v) => v.pause()); here = -1; } }).observe($('.road'));

// ---------- the chest ----------
const { default: loot } = await import('./loot.js');
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const said = (w) => { const n = w.least + Math.random() * (w.most - w.least); return w.text.replace('{0}', w.text.includes('%') ? Math.round(n * 100) : Math.round(n * 100) || 1); };
const RANKS = [['Plain', 0.2], ['Fine', 0.62], ['Rare', 0.86], ['Legendary', 1]]; let opened = 0;
function find() {
  const d = Math.random(), rank = opened++ === 2 ? 'Legendary' : RANKS.find(([, up]) => d <= up)[0], base = pick(loot.bases), lines = []; let name = base.name;
  const uniques = loot.uniques.filter((u) => u.only.includes(base.id)), tags = loot.tags.filter((t) => t.on.includes(base.kind) || t.on.includes(base.id));
  if (rank === 'Legendary') { const u = pick(uniques); name = u.title || `${u.name} ${base.name}`; lines.push(u.text); if (u.title) lines.push(base.name); }
  else if (rank !== 'Plain') { const t = pick(tags); name = `${t.name} ${name}`; lines.push(said(t)); if (rank === 'Rare') { const s = pick(loot.stats[base.kind]); name += ` ${s.name}`; lines.push(said(s)); } }
  else lines.push('Nothing special about it, but it works.');
  return { rank, base, name, lines };
}
const place = $('.find'), card = $('#card');
$('#open').addEventListener('click', () => {
  const f = find(); place.classList.remove('open'); void place.offsetWidth;
  $('#what').src = `media/${f.base.id}.webp`; card.dataset.rank = f.rank;
  card.replaceChildren(...[['p', f.rank, 'rank'], ['h3', f.name], ...f.lines.map((l) => ['p', l[0].toUpperCase() + l.slice(1)])].map(([tag, text, cls]) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; }));
  place.classList.add('open'); $('#open').textContent = 'Open another'; play('chest'); setTimeout(() => play(f.rank.toLowerCase()), 260);
});

// ---------- the big words move the way the trap does, once ----------
const words = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => { if (isIntersecting) { target.classList.add('in'); words.unobserve(target); } }), { threshold: 0.7 });
all('.ways li').forEach((li) => { words.observe(li); li.addEventListener('pointerenter', () => { li.classList.remove('in'); void li.offsetWidth; li.classList.add('in'); }); });
