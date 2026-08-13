/* ============================================================
   Navegación

   · Fondo del nav al hacer scroll
   · Barra de progreso de lectura
   · Riel lateral que marca la sección actual
   · Parallax del hero
   ============================================================ */

export function initNav({ reduce }) {
  const nav  = document.getElementById('nav');
  const bar  = document.querySelector('.progress');
  const rail = document.querySelectorAll('.rail a');

  /* Mapa sección → enlace del riel */
  const targets = [...rail]
    .map(a => ({ a, el: document.querySelector(a.getAttribute('href')) }))
    .filter(t => t.el);

  let raf = false;

  function update() {
    const y   = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;

    if (nav) nav.classList.toggle('is-stuck', y > 24);
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;

    /* Sección activa: la última cuyo inicio ya pasó el 40% de pantalla */
    if (targets.length) {
      let active = targets[0];
      for (const t of targets) {
        if (t.el.getBoundingClientRect().top <= innerHeight * 0.4) active = t;
      }
      for (const t of targets) t.a.classList.toggle('active', t === active);
    }

    raf = false;
  }

  addEventListener('scroll', () => {
    if (!raf) { raf = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();

  /* ---------- Parallax del hero ---------- */
  if (reduce) return;

  const beams  = document.querySelector('.beams');
  const heroIn = document.querySelector('.hero-in');
  let praf = false;

  addEventListener('scroll', () => {
    if (praf) return;
    praf = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      if (y < innerHeight * 1.2) {
        if (beams) beams.style.transform = `translate3d(0, ${y * 0.16}px, 0)`;
        if (heroIn) {
          heroIn.style.transform = `translate3d(0, ${y * 0.07}px, 0)`;
          heroIn.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.85)));
        }
      }
      praf = false;
    });
  }, { passive: true });
}
