/* ============================================================
   Filtro de la galería

   Agrupa las piezas por tipo de evento (prom / quinceañera).

   Sin JS los botones no hacen nada y todas las piezas quedan
   visibles, que es el estado correcto por defecto. El filtro
   solo puede ocultar cosas, nunca es requisito para verlas.
   ============================================================ */

export function initGalleryFilter() {
  const bar  = document.querySelector('.filters');
  const grid = document.getElementById('galleryGrid');
  if (!bar || !grid) return;

  const buttons = [...bar.querySelectorAll('.filter')];
  const shots   = [...grid.querySelectorAll('.shot')];

  function apply(key) {
    for (const shot of shots) {
      const type = shot.dataset.type || 'ambos';
      const show = key === 'todos' || type === key || type === 'ambos';
      shot.hidden = !show;
    }
    for (const b of buttons) {
      const on = b.dataset.filter === key;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
  }

  bar.addEventListener('click', e => {
    const btn = e.target.closest('.filter');
    if (btn) apply(btn.dataset.filter);
  });

  /* Flechas para moverse entre filtros con teclado */
  bar.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    e.preventDefault();
    const next = (at + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
    apply(buttons[next].dataset.filter);
  });
}
