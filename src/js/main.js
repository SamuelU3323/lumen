/* ============================================================
   [NOMBRE] — orquestación

   Módulos nativos de ES. Sin bundler, sin dependencias.
   Cada pieza se degrada sola: si algo no está disponible en el
   dispositivo, el sitio sigue funcionando sin ella.
   ============================================================ */

import { initStageLights } from './modules/stage-lights.js';
import { initReveal }      from './modules/reveal.js';
import { initCursor }      from './modules/cursor.js';
import { initNav }         from './modules/nav.js';
import { initLightbox }    from './modules/lightbox.js';
import { initForm }        from './modules/form.js';
import { initGalleryFilter } from './modules/gallery-filter.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const opts = { reduce };

/* Textos de interfaz del idioma activo, inyectados por el build.
   Ningún módulo lleva cadenas escritas a mano. */
let i18n = {};
try { i18n = JSON.parse(document.getElementById('i18n')?.textContent || '{}'); }
catch { /* si falta, los módulos usan cadenas vacías */ }

/* ---------- Marca de que hay JS ---------- */
document.documentElement.classList.remove('no-js');

/* ---------- Año del footer ---------- */
const yr = document.getElementById('yr');
if (yr) yr.textContent = new Date().getFullYear();

/* ---------- FAQ: solo una abierta a la vez ---------- */
const faqs = document.querySelectorAll('.faq details');
faqs.forEach(d => d.addEventListener('toggle', () => {
  if (d.open) faqs.forEach(o => { if (o !== d) o.open = false; });
}));

/* ---------- Preloader ----------
   Corto a propósito: un prom se cotiza desde el celular, y cada
   décima de espera cuesta conversión. Solo aparece en la primera
   visita de la sesión y nunca pasa de ~1.1 s. */
function preloader() {
  const el = document.querySelector('.preload');
  if (!el) return Promise.resolve();

  const seen = sessionStorage.getItem('seen');
  if (reduce || seen) { el.remove(); return Promise.resolve(); }

  const fill = el.querySelector('.preload-bar i');

  /* Sin contador a 100. Ese número es un cliché de sitio de premios de
     hace cinco años y no aporta información: la página ya cargó. Queda
     solo el logotipo y una línea que se completa. */
  return new Promise(done => {
    let pct = 0;
    const tick = setInterval(() => {
      pct = Math.min(100, pct + 6 + Math.random() * 11);
      if (fill) fill.style.width = `${pct}%`;

      if (pct >= 100) {
        clearInterval(tick);
        sessionStorage.setItem('seen', '1');
        setTimeout(() => {
          el.classList.add('done');
          setTimeout(() => el.remove(), 800);
          done();
        }, 180);
      }
    }, 90);
  });
}

/* ---------- Arranque ---------- */
initNav(opts);
initReveal(opts);
initLightbox(i18n);
initGalleryFilter();
initForm(i18n);

preloader().then(() => {
  initCursor(opts);
  initStageLights(document.querySelector('.hero'), opts);
});
