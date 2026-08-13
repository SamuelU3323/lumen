/* ============================================================
   Lightbox de la galería

   Clona el contenido de cada <figure class="shot"> — sirve igual para
   los marcadores de posición de ahora que para las fotos reales de
   después, sin tocar este archivo.

   Accesible: se abre con Enter o Espacio, se cierra con Esc, se navega
   con las flechas, atrapa el foco mientras está abierto y lo devuelve
   al elemento de origen al cerrar.
   ============================================================ */

const ICON = {
  prev:  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 5l-7 7 7 7"/></svg>',
  next:  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5l7 7-7 7"/></svg>',
  close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

export function initLightbox(i18n) {
  const shots = [...document.querySelectorAll('.shot')];
  if (!shots.length) return;

  const a = i18n?.a11y || {};

  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', a.galleryAria || '');
  box.innerHTML = `
    <button class="lb-btn lb-close" type="button" aria-label="${a.close || ''}">${ICON.close}</button>
    <button class="lb-btn lb-prev"  type="button" aria-label="${a.prev || ''}">${ICON.prev}</button>
    <button class="lb-btn lb-next"  type="button" aria-label="${a.next || ''}">${ICON.next}</button>
    <div class="lightbox-stage">
      <div class="lb-media"></div>
      <p class="lightbox-cap"><span class="lb-cap"></span><span class="lb-count"></span></p>
    </div>`;
  document.body.appendChild(box);

  const media  = box.querySelector('.lb-media');
  const cap    = box.querySelector('.lb-cap');
  const count  = box.querySelector('.lb-count');
  const btns   = [...box.querySelectorAll('.lb-btn')];

  let i = 0, opener = null;

  function show(n) {
    i = (n + shots.length) % shots.length;
    const shot = shots[i];

    const src = shot.querySelector('img, video, .ph');
    media.replaceChildren(src ? src.cloneNode(true) : document.createTextNode(''));

    cap.textContent = shot.querySelector('figcaption')?.textContent.trim() || '';
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(shots.length).padStart(2, '0')}`;
  }

  function open(n, from) {
    opener = from;
    show(n);
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
    box.querySelector('.lb-close').focus();
  }

  function close() {
    box.classList.remove('open');
    document.body.style.overflow = '';
    opener?.focus();
  }

  shots.forEach((shot, n) => {
    shot.tabIndex = 0;
    shot.setAttribute('role', 'button');
    shot.setAttribute('aria-label', `${a.zoom || ''}: ${shot.querySelector('figcaption')?.textContent.trim() || n + 1}`);

    shot.addEventListener('click', () => open(n, shot));
    shot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n, shot); }
    });
  });

  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', () => show(i - 1));
  box.querySelector('.lb-next').addEventListener('click', () => show(i + 1));
  box.addEventListener('click', e => { if (e.target === box) close(); });

  addEventListener('keydown', e => {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape')     close();
    if (e.key === 'ArrowLeft')  show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);

    /* Foco atrapado: solo circula entre los tres botones */
    if (e.key === 'Tab') {
      e.preventDefault();
      const at = btns.indexOf(document.activeElement);
      const next = e.shiftKey ? at - 1 : at + 1;
      btns[(next + btns.length) % btns.length].focus();
    }
  });
}
