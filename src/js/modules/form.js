/* ============================================================
   Formulario de cotización

   Dos modos, según FORM_ENDPOINT en site.config.json:

   · vacío   → abre WhatsApp con el mensaje ya escrito.
               No se envía nada a ningún servidor.
   · con URL → envía por correo al servicio configurado y ofrece
               WhatsApp. Si el envío falla, cae a WhatsApp para no
               perder el contacto.

   El número lo inyecta el build en <html data-wa="…">.
   ============================================================ */

export function initForm(i18n) {
  const form = document.getElementById('quoteForm');
  if (!form) return;

  /* Los textos vienen de content.json, inyectados por el build en un
     <script type="application/json" id="i18n">. Así el JS no tiene ni
     una cadena en español dentro. */
  const f = i18n?.form || {};

  const WA       = document.documentElement.dataset.wa || '';
  const endpoint = form.dataset.endpoint || '';
  const status   = document.getElementById('formStatus');
  const submit   = form.querySelector('[type="submit"]');

  const say = (msg, tone) => {
    if (!status) return;
    status.textContent = msg;
    status.style.color = tone === 'error' ? 'var(--amber)'
                       : tone === 'ok'    ? 'var(--cyan)'
                       : '';
  };

  function message() {
    const parts = [
      f.msgIntro,
      '',
      `${f.msgName}: ${form.nombre.value.trim()}`,
      `${f.msgType}: ${form.tipo.value}`,
    ];
    if (form.telefono.value.trim()) parts.push(`${f.msgPhone}: ${form.telefono.value.trim()}`);
    if (form.fecha.value)           parts.push(`${f.msgDate}: ${form.fecha.value}`);
    if (form.invitados.value)       parts.push(`${f.msgGuests}: ${form.invitados.value}`);
    parts.push(`${f.msgPackage}: ${form.paquete.value}`);
    parts.push(`${f.msgBudget}: ${form.presupuesto.value}`);
    parts.push(`${f.msgChannel}: ${form.canal.value}`);
    if (form.mensaje.value.trim())  parts.push('', form.mensaje.value.trim());
    return parts.join('\n');
  }

  function openWhatsApp() {
    if (!WA) { say(f.errNoWa, 'error'); return; }
    open(`https://wa.me/${WA}?text=${encodeURIComponent(message())}`, '_blank', 'noopener');
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();

    // Trampa antispam: si viene llena es un bot. Fingimos éxito y no hacemos nada.
    if (form.website?.value) { say(f.botOk, 'ok'); return; }

    if (!form.nombre.value.trim()) {
      form.nombre.focus();
      say(f.errName, 'error');
      return;
    }

    /* Habeas data (Ley 1581 de 2012): sin autorización expresa no se
       envía nada, ni siquiera por WhatsApp. */
    const box = form.consent;
    if (box && !box.checked) {
      box.closest('.consent')?.classList.add('missing');
      box.focus();
      say(f.errConsent, 'error');
      return;
    }
    box?.closest('.consent')?.classList.remove('missing');

    if (!endpoint) { openWhatsApp(); return; }

    const data = new FormData(form);
    data.append('_subject', `${f.msgIntro} — ${form.tipo.value}`);
    data.append('resumen', message());

    submit.disabled = true;
    say(f.sending);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      say(f.ok, 'ok');
    } catch {
      say(f.fail, 'error');
      openWhatsApp();
    } finally {
      submit.disabled = false;
    }
  });
}
