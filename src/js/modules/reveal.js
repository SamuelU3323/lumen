/* ============================================================
   Revelado al scroll

   Dos niveles:
   · .rv    → bloques que aparecen con un desplazamiento suave
   · .split → titulares que se revelan palabra por palabra

   El troceado respeta el marcado original: recorre nodos de texto y
   conserva <br>, <span class="grad"> y cualquier etiqueta anidada,
   así que el texto sigue íntegro para lectores de pantalla.
   ============================================================ */

/** Envuelve cada palabra en .w > .wi sin alterar la estructura del HTML */
function splitWords(root) {
  let index = 0;

  function walk(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent;
        if (!text.trim()) continue;

        const frag = document.createDocumentFragment();
        // Conserva los espacios: split captura los separadores
        for (const piece of text.split(/(\s+)/)) {
          if (!piece) continue;
          if (/^\s+$/.test(piece)) {
            frag.appendChild(document.createTextNode(piece));
          } else {
            const outer = document.createElement('span');
            outer.className = 'w';
            const inner = document.createElement('span');
            inner.className = 'wi';
            inner.style.setProperty('--wi', index++);
            inner.textContent = piece;
            outer.appendChild(inner);
            frag.appendChild(outer);
          }
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child);
      }
    }
  }

  walk(root);
  return index;
}

export function initReveal({ reduce }) {
  const blocks = document.querySelectorAll('.rv');
  const splits = document.querySelectorAll('.split');

  if (reduce || !('IntersectionObserver' in window)) {
    blocks.forEach(el => el.classList.add('in'));
    splits.forEach(el => el.classList.add('in'));
    return;
  }

  splits.forEach(splitWords);

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  blocks.forEach(el => io.observe(el));
  splits.forEach(el => io.observe(el));

  /* ---------- Red de seguridad ----------
     Todo el contenido arranca en opacity:0 y depende del observer para
     aparecer. Si el observer no dispara —pestaña en segundo plano al
     cargar, prerender, un motor que estrangule los callbacks— la página
     se queda en blanco. Para una landing eso es rebote del 100%.

     A los 2.5 s revelamos por las malas lo que siga escondido y que ya
     esté dentro de la ventana. Nunca debería hacer falta; el día que
     haga falta, salva la visita. */
  setTimeout(() => {
    for (const el of [...blocks, ...splits]) {
      if (el.classList.contains('in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) {
        el.classList.add('in');
        io.unobserve(el);
      }
    }
  }, 2500);
}
