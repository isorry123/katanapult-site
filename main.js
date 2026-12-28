// The page on itch.io. While this is empty, the page says that a demo is on its way and shows no button.
const ITCH = '';

if (ITCH) {
  document.querySelectorAll('[data-itch]').forEach((a) => { a.href = ITCH; a.hidden = false; });
  document.querySelectorAll('[data-noitch]').forEach((e) => { e.hidden = true; });
}

// Films only run while somebody can see them, and not at all for people who asked for less motion.
const films = document.querySelectorAll('video');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) films.forEach((v) => { v.controls = true; });
else {
  const eye = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => { if (isIntersecting) target.play().catch(() => {}); else target.pause(); }), { threshold: 0.3 });
  films.forEach((v) => eye.observe(v));
}
