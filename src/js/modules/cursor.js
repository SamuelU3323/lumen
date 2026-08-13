/* ============================================================
   Cursor

   · Follow-spot: un cañón de luz suave sigue al puntero.
   · Botones magnéticos: los CTA se inclinan hacia el cursor al acercarse.
   · Brillo en tarjetas: el resplandor sigue al puntero dentro de cada una.

   Todo se desactiva en táctiles y con prefers-reduced-motion.
   ============================================================ */

export function initCursor({ reduce }) {
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (reduce || !fine) return;

  /* ---------- Follow-spot ---------- */
  const spot = document.createElement('div');
  spot.className = 'spotlight';
  spot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(spot);

  const p = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
  let raf = false;

  addEventListener('pointermove', e => {
    p.tx = e.clientX;
    p.ty = e.clientY;
    spot.classList.add('on');
    if (!raf) { raf = true; requestAnimationFrame(loop); }
  }, { passive: true });

  addEventListener('pointerleave', () => spot.classList.remove('on'));

  function loop() {
    p.x += (p.tx - p.x) * 0.12;
    p.y += (p.ty - p.y) * 0.12;
    spot.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;

    if (Math.abs(p.tx - p.x) > 0.4 || Math.abs(p.ty - p.y) > 0.4) {
      requestAnimationFrame(loop);
    } else {
      raf = false;
    }
  }

  /* ---------- Botones magnéticos ---------- */
  /* Antes era 0.32: el botón se iba detrás del cursor y se sentía a
     truco. A 0.12 apenas cede — se percibe como peso, no como juguete. */
  const PULL = 0.12;
  const RANGE = 50;

  document.querySelectorAll('.btn.magnetic').forEach(btn => {
    const label = btn.querySelector('.btn-label');

    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > Math.max(r.width, r.height) / 2 + RANGE) return;

      btn.style.transform = `translate(${dx * PULL}px, ${dy * PULL}px)`;
      if (label) label.style.transform = `translate(${dx * PULL * 0.35}px, ${dy * PULL * 0.35}px)`;
    });

    const reset = () => {
      btn.style.transform = '';
      if (label) label.style.transform = '';
    };
    btn.addEventListener('pointerleave', reset);
    btn.addEventListener('blur', reset);
  });

  /* ---------- Brillo en tarjetas ---------- */
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}
