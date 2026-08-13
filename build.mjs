#!/usr/bin/env node
/**
 * Build del sitio, bilingüe.
 *
 *   node build.mjs          → desarrollo (conserva notas y bloques borrador)
 *   node build.mjs --prod   → producción (limpia, valida y falla si algo queda pendiente)
 *
 * Genera una página por idioma:
 *   dist/index.html      español  (raíz)
 *   dist/en/index.html   inglés
 *
 * Todo el texto vive en content.json; los datos de contacto, marca y precios
 * en site.config.json. Ningún string se escribe en el HTML.
 *
 * Sin dependencias: solo Node >= 18.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC  = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const PROD    = process.argv.includes('--prod');
// Preview: build de desarrollo pero con noindex y robots bloqueado, para
// mostrar el sitio sin riesgo de que un buscador lo indexe.
const PREVIEW = process.argv.includes('--preview');

const c = {
  g: s => `\x1b[32m${s}\x1b[0m`, y: s => `\x1b[33m${s}\x1b[0m`,
  r: s => `\x1b[31m${s}\x1b[0m`, d: s => `\x1b[90m${s}\x1b[0m`,
};
let warnings = 0;
const warn = m => { warnings++; console.log(`${c.y('  aviso')}  ${m}`); };
const fail = m => { console.log(`${c.r('  ERROR')}  ${m}`); process.exitCode = 1; };

const esc = s => String(s).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/"/g, '&quot;');

// ================================================================ config
// En preview, si existe site.config.preview.json, se usa ese (datos de
// muestra) para no ensuciar el config real ni mostrar [NOMBRE] crudo.
const cfgFile = (PREVIEW && fs.existsSync(path.join(ROOT, 'site.config.preview.json')))
  ? 'site.config.preview.json' : 'site.config.json';
const cfg     = JSON.parse(fs.readFileSync(path.join(ROOT, cfgFile), 'utf8'));
const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8'));
const legal   = JSON.parse(fs.readFileSync(path.join(ROOT, 'content.legal.json'), 'utf8'));

const tokens = {};
for (const group of Object.values(cfg)) {
  if (typeof group !== 'object' || group === null) continue;
  for (const [k, v] of Object.entries(group)) {
    if (!k.startsWith('_')) tokens[k] = String(v);
  }
}

const LANGS = Object.keys(content).filter(k => !k.startsWith('_'));
const DEFAULT_LANG = 'es';
const langDir  = l => (l === DEFAULT_LANG ? '' : `/${l}`);
const langHref = l => (l === DEFAULT_LANG ? '/' : `/${l}/`);

const UNSET = /XXXXXXXXXX|PLACEHOLDER|EJEMPLO-DOMINIO|\[NOMBRE\]|\[XX\]|\[PENDIENTE/i;

console.log(`\n  ${c.d('Build')} ${PROD ? c.g('produccion') : 'desarrollo'}  ${c.d(`· idiomas: ${LANGS.join(', ')}`)}\n`);

// ================================================================ head extra
const headExtra = [];
if (tokens.GOOGLE_SITE_VERIFICATION)
  headExtra.push(`<meta name="google-site-verification" content="${tokens.GOOGLE_SITE_VERIFICATION}">`);
if (tokens.GA4_ID)
  headExtra.push(
    `<script async src="https://www.googletagmanager.com/gtag/js?id=${tokens.GA4_ID}"></script>`,
    `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${tokens.GA4_ID}',{anonymize_ip:true});</script>`);
if (tokens.META_PIXEL_ID)
  headExtra.push(`<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${tokens.META_PIXEL_ID}');fbq('track','PageView');</script>`);
tokens.HEAD_EXTRA = headExtra.join('\n');
if (!headExtra.length) console.log(`  ${c.d('sin analitica — el sitio no hace ninguna peticion externa')}`);

// Etiqueta robots: los buscadores no deben indexar una preview
tokens.ROBOTS = PREVIEW ? 'noindex, nofollow' : 'index, follow';
if (PREVIEW) console.log(`  ${c.y('modo preview')} ${c.d('— noindex, robots.txt bloqueado')}`);

// ================================================================ iconos
const I = (d, extra = '') => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"${extra}>${d}</svg>`;
const ICONS = {
  screen:  I('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4M7 8h4M7 11h7"/>'),
  wrench:  I('<path d="M14.7 6.3a5 5 0 0 0-7 7l-5 5 2 2 5-5a5 5 0 0 0 7-7l-3 3-2-2 3-3z"/>'),
  shield:  I('<path d="M12 3l8 3.5v5c0 4.6-3.4 8.5-8 9.5-4.6-1-8-4.9-8-9.5v-5z"/><path d="M9 12l2 2 4-4"/>'),
  speaker: I('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  bulb:    I('<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'),
  stage:   I('<path d="M3 17h18M5 17V9l7-5 7 5v8"/><path d="M9 17v-4h6v4"/>'),
  disc:    I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>'),
  plan:    I('<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><circle cx="12" cy="10" r="1.5"/>'),
  star:    `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 2l2.4 5.3 5.6.6-4.2 3.9 1.2 5.7L12 14.8 6.9 17.5l1.2-5.7L4 7.9l5.6-.6z"/></svg>`,
  check:   `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 12l6 6L20 6"/></svg>`,
  yes:     `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 12l6 6L20 6"/></svg>`,
  no:      `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  plus:    `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  pin:     I('<path d="M12 21s-7-6-7-11a7 7 0 1 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', ' width="18" height="18"'),
  ig:      I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>', ' width="18" height="18"'),
  whatsapp:      `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.5 15.26L2 22l4.86-1.46A10 10 0 1 0 12 2zm0 18.2a8.17 8.17 0 0 1-4.17-1.14l-.3-.18-3.1.93.94-3.02-.2-.31A8.2 8.2 0 1 1 12 20.2z"/><path d="M17.5 14.4c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35z"/></svg>`,
  'whatsapp-lg': `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.5 15.26L2 22l4.86-1.46A10 10 0 1 0 12 2zm0 18.2a8.17 8.17 0 0 1-4.17-1.14l-.3-.18-3.1.93.94-3.02-.2-.31A8.2 8.2 0 1 1 12 20.2z"/><path d="M17.5 14.4c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35z"/></svg>`,
};

// ================================================================ generadores de bloque
function blocks(t, lang, l) {
  const waLink = msg => `https://wa.me/${tokens.WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  const RATIO = { '169': 'ar-169', '11': 'ar-11', '43': 'ar-43', '916': 'ar-916', '32': 'ar-32' };

  return {
    legalbody: l ? l.sections.map(s =>
      `<section class="legal-sec">\n  <h2>${s.h}</h2>\n  <p>${s.p}</p>\n</section>`).join('\n') : '',

    hreflang: LANGS.map(l =>
      `<link rel="alternate" hreflang="${l}" href="${tokens.SITE_URL}${langHref(l)}">`)
      .concat(`<link rel="alternate" hreflang="x-default" href="${tokens.SITE_URL}/">`).join('\n'),

    rail: `<nav class="rail" aria-label="${esc(t.a11y.sectionIndex)}">
${t.rail.map(r => `  <a href="${r.href}"><span>${r.text}</span><i></i></a>`).join('\n')}
</nav>`,

    navlinks: `<nav class="nav-links" aria-label="${esc(t.a11y.mainNav)}">
${t.nav.links.map(l => `      <a href="${l.href}">${l.text}</a>`).join('\n')}
    </nav>`,

    langswitch: `<div class="lang" role="group" aria-label="${esc(t.a11y.langLabel)}">
${LANGS.map(l => `        <a href="${langHref(l)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true" class="on"' : ''}>${l.toUpperCase()}</a>`).join('\n')}
      </div>`,

    herometa: `<div class="hero-meta rv" style="--i:4">
${t.hero.meta.map(m => `      <span><i class="dot"></i> ${m}</span>`).join('\n')}
    </div>`,

    values: `<ul class="values">
${t.backing.values.map((v, i) => `  <li class="value rv"${i ? ` style="--i:${i}"` : ''}>
    <span class="ico" aria-hidden="true">${ICONS[v.icon] || ''}</span>
    <h3>${v.title}</h3>
    <p>${v.text}</p>
  </li>`).join('\n')}
</ul>`,

    marquee: (() => {
      const group = `<div class="marquee-group" aria-hidden="true">${t.marquee.map(w => `<span>${w}</span><i></i>`).join('')}</div>`;
      return `<div class="marquee" role="presentation">\n  <div class="marquee-track">${group}${group}</div>\n</div>`;
    })(),

    services: `<ul class="cards c3">
${t.services.items.map((s, i) => `  <li class="card rv"${i ? ` style="--i:${i}"` : ''}>
    <span class="num">${String(i + 1).padStart(2, '0')}</span>
    <span class="ico" aria-hidden="true">${ICONS[s.icon] || ''}</span>
    <h3>${s.title}</h3>
    <p>${s.text}</p>
  </li>`).join('\n')}
</ul>`,

    packages: `<div class="pricing">
${t.packages.plans.map((p, i) => `  <article class="plan${p.featured ? ' featured' : ''} rv"${i ? ` style="--i:${i}"` : ''}>
${p.featured ? `    <span class="plan-tag">${t.packages.featured}</span>\n` : ''}    <h3>${p.name}</h3>
    <p class="for">${p.for}</p>
    <p class="price"><span class="cur">${t.packages.from}</span>${p.price}</p>
    <ul>
${p.items.map(it => `      <li>${ICONS.check} ${it}</li>`).join('\n')}
    </ul>
    <a class="btn ${p.featured ? 'btn-primary' : 'btn-ghost'}" href="${waLink(t.wa.messagePlan.replace('{plan}', p.name))}" target="_blank" rel="noopener">${t.packages.cta.replace('{plan}', p.name)}</a>
  </article>`).join('\n')}
</div>`,

    steps: `<ol class="steps">
${t.steps.items.map((s, i) => `  <li class="step rv"${i ? ` style="--i:${i}"` : ''}>
    <span class="n">${t.steps.label} ${String(i + 1).padStart(2, '0')}</span>
    <h3>${s.title}</h3>
    <p>${s.text}</p>
  </li>`).join('\n')}
</ol>`,

    /* Filtros de la galería. Son botones reales: sin JS todas las piezas
       quedan visibles, que es el estado por defecto. */
    galleryfilter: `<div class="filters rv" role="group" aria-label="${esc(t.gallery.eyebrow)}">
${t.gallery.filters.map((f, i) => `  <button type="button" class="filter${i === 0 ? ' on' : ''}" data-filter="${f.k}" aria-pressed="${i === 0}">${f.t}</button>`).join('\n')}
</div>`,

    gallery: `<div class="gallery" id="galleryGrid">
${t.gallery.items.map((g, i) => `  <figure class="shot${g.wide ? ' wide' : ''} rv" style="--i:${i}" data-type="${g.type}">
    <img class="${RATIO[g.ratio] || 'ar-169'}" src="/assets/placeholders/${g.file}.svg" alt="${esc(g.alt)}" loading="lazy" decoding="async">
    <figcaption>${g.caption}</figcaption>
  </figure>`).join('\n')}
</div>`,

    team: `<ul class="team">
${t.team.members.map((m, i) => `  <li class="member rv"${i ? ` style="--i:${i}"` : ''}>
    <img src="/assets/placeholders/retrato-${(i % 4) + 1}.svg" alt="${esc(m.name)} — ${esc(m.role)}" loading="lazy" decoding="async">
    <h3>${m.name}</h3>
    <p class="role">${m.role}</p>
    <p class="bio">${m.bio}</p>
  </li>`).join('\n')}
</ul>`,

    cases: `<ul class="cases">
${t.cases.items.map((k, i) => `  <li class="case rv"${i ? ` style="--i:${i}"` : ''}>
    <p class="case-n">${k.n}<span>${k.unit}</span></p>
    <h3>${k.label}</h3>
    <p>${k.text}</p>
  </li>`).join('\n')}
</ul>`,

    compare: `<div class="compare rv">
  <div class="col-head us">${ICONS.star} ${t.why.headUs}</div>
  <div class="col-head them">${t.why.headThem}</div>
${t.why.rows.map(r => `  <div class="crow us">${ICONS.yes} ${r.us}</div>
  <div class="crow them">${ICONS.no} ${r.them}</div>`).join('\n')}
</div>`,

    testimonials: `<div class="quotes">
${t.testimonials.items.map((q, i) => `  <figure class="quote rv"${i ? ` style="--i:${i}"` : ''}>
    <span class="badge-eg" data-draft>${t.testimonials.badge}</span>
    <span class="mark" aria-hidden="true">&ldquo;</span>
    <blockquote>${q.quote}</blockquote>
    <figcaption><cite>${q.name}</cite><span class="role">${q.role}</span></figcaption>
  </figure>`).join('\n')}
</div>`,

    faq: `<div class="faq rv">
${t.faq.items.map(f => `  <details>
    <summary>${f.q}<span class="chev" aria-hidden="true">${ICONS.plus}</span></summary>
    <div class="answer">${f.a}</div>
  </details>`).join('\n')}
</div>`,

    contactlist: `<div class="contact-list rv" style="--i:3">
  <a class="contact-item" href="${waLink(t.wa.message)}" target="_blank" rel="noopener">
    <span class="ico" style="color:#22C35E" aria-hidden="true">${ICONS.whatsapp}</span>
    <span><span class="lbl">${t.contact.waLabel}</span><span class="val">${tokens.WA_DISPLAY}</span></span>
  </a>
  <a class="contact-item" href="${tokens.INSTAGRAM_URL}" target="_blank" rel="noopener">
    <span class="ico" style="color:var(--magenta)" aria-hidden="true">${ICONS.ig}</span>
    <span><span class="lbl">${t.contact.igLabel}</span><span class="val">@${tokens.INSTAGRAM_HANDLE}</span></span>
  </a>
  <div class="contact-item">
    <span class="ico" style="color:var(--cyan)" aria-hidden="true">${ICONS.pin}</span>
    <span><span class="lbl">${t.contact.areaLabel}</span><span class="val">${t.contact.areaValue}</span></span>
  </div>
</div>`,

    form: (() => {
      const f = t.contact.form;
      const opts = a => a.map(o => `<option value="${esc(o)}">${o}</option>`).join('');
      return `<form class="form" id="quoteForm" novalidate data-endpoint="${tokens.FORM_ENDPOINT}">
  <div class="field">
    <label for="f-nombre">${f.name}</label>
    <input id="f-nombre" name="nombre" type="text" autocomplete="name" placeholder="${esc(f.namePh)}" required>
  </div>
  <div class="form-row">
    <div class="field"><label for="f-tipo">${f.type}</label>
      <select id="f-tipo" name="tipo">${opts(f.typeOptions)}</select></div>
    <div class="field"><label for="f-fecha">${f.date}</label>
      <input id="f-fecha" name="fecha" type="date"></div>
  </div>
  <div class="form-row">
    <div class="field"><label for="f-telefono">${f.phone}</label>
      <input id="f-telefono" name="telefono" type="tel" autocomplete="tel" inputmode="tel" placeholder="${esc(f.phonePh)}"></div>
    <div class="field"><label for="f-invitados">${f.guests}</label>
      <input id="f-invitados" name="invitados" type="number" min="1" inputmode="numeric" placeholder="${esc(f.guestsPh)}"></div>
  </div>
  <div class="field">
    <label for="f-paquete">${f.package}</label>
    <select id="f-paquete" name="paquete">${opts(f.packageOptions)}</select>
  </div>
  <div class="form-row">
    <div class="field"><label for="f-presupuesto">${f.budget}</label>
      <select id="f-presupuesto" name="presupuesto">${opts(f.budgetOptions)}</select></div>
    <div class="field"><label for="f-canal">${f.channel}</label>
      <select id="f-canal" name="canal">${opts(f.channelOptions)}</select></div>
  </div>
  <div class="field">
    <label for="f-mensaje">${f.message}</label>
    <textarea id="f-mensaje" name="mensaje" rows="3" placeholder="${esc(f.messagePh)}"></textarea>
  </div>
  <!-- Trampa antispam: invisible para personas, los bots la llenan. No quitar. -->
  <div class="hp" aria-hidden="true">
    <label for="f-website">${f.honeypot}</label>
    <input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off">
  </div>

  <!-- Habeas data — Ley 1581 de 2012.
       La casilla es obligatoria y NO viene marcada por defecto: la
       autorización tiene que ser un acto voluntario del titular. -->
  <div class="consent">
    <input id="f-consent" name="consent" type="checkbox" required>
    <label for="f-consent">${f.consent}</label>
  </div>
  <p class="small consent-minor">${f.consentMinor}</p>

  <button class="btn btn-primary" type="submit">${ICONS.whatsapp}${f.submit}</button>
  <p class="small" id="formStatus" role="status" aria-live="polite"></p>
  <p class="small">${f.privacy}</p>
</form>`;
    })(),

    footer: `<footer class="footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand" href="#top" style="margin-bottom:1.25rem">
          <span class="mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="#0A0410"><path d="M24 4 L38 44 H10 Z" opacity=".3"/><path d="M24 4 L31 44 H17 Z" opacity=".62"/><path d="M24 4 L26 44 H22 Z"/></svg></span>
          <span>${tokens.BRAND_NAME}<small>${t.nav.byline}</small></span>
        </a>
        <p class="small" style="max-width:34ch">${t.footer.tagline}</p>
      </div>
      <div>
        <h4>${t.footer.navTitle}</h4>
        <ul>${t.nav.links.map(l => `<li><a href="${l.href}">${l.text}</a></li>`).join('')}</ul>
      </div>
      <div>
        <h4>${t.footer.contactTitle}</h4>
        <ul>
          <li><a href="${waLink(t.wa.message)}" target="_blank" rel="noopener">WhatsApp</a></li>
          <li><a href="${tokens.INSTAGRAM_URL}" target="_blank" rel="noopener">Instagram @${tokens.INSTAGRAM_HANDLE}</a></li>
          <li><a href="mailto:${tokens.EMAIL}">${tokens.EMAIL}</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>${t.footer.legal.replace('{year}', '<span id="yr">2026</span>')}</span>
      <span>${t.footer.legalLinks.map(l => `<a href="${l.href}">${l.t}</a>`).join(' · ')}</span>
    </div>
  </div>
</footer>`,

    jsonld: (() => {
      const biz = {
        '@context': 'https://schema.org', '@type': 'LocalBusiness',
        '@id': `${tokens.SITE_URL}/#business`,
        name: `${tokens.BRAND_NAME} — by Producción Técnica SAS`,
        alternateName: 'Producción Técnica SAS',
        description: t.meta.description,
        url: `${tokens.SITE_URL}${langHref(lang)}`,
        telephone: `+${tokens.WA_NUMBER}`,
        email: tokens.EMAIL,
        image: `${tokens.SITE_URL}/assets/og-image.jpg`,
        priceRange: '$$',
        address: { '@type': 'PostalAddress', streetAddress: tokens.ADDRESS_STREET,
          addressLocality: 'Bogotá', addressRegion: 'Bogotá D.C.',
          postalCode: tokens.ADDRESS_ZIP, addressCountry: 'CO' },
        areaServed: [{ '@type': 'City', name: 'Bogotá' }, { '@type': 'AdministrativeArea', name: 'Cundinamarca' }],
        sameAs: [tokens.INSTAGRAM_URL],
        makesOffer: t.services.items.map(s => ({
          '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title } })),
      };
      const faq = {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: t.faq.items.map(f => ({
          '@type': 'Question', name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') } })),
      };
      return `<script type="application/ld+json">\n${JSON.stringify(biz, null, 2)}\n</script>\n<script type="application/ld+json">\n${JSON.stringify(faq, null, 2)}\n</script>`;
    })(),
  };
}

// ================================================================ render
function get(obj, dotted) {
  return dotted.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}

function render(text, t, lang, l) {
  const B = t ? blocks(t, lang, l) : null;

  // 1. bloques generados
  if (B) text = text.replace(/\{\{BLOCK:(\w+)\}\}/g, (full, k) =>
    k in B ? B[k] : (warn(`bloque desconocido: ${full}`), ''));

  // 2. iconos
  text = text.replace(/\{\{ICON:([\w-]+)\}\}/g, (full, k) =>
    k in ICONS ? ICONS[k] : (warn(`icono desconocido: ${full}`), ''));

  // 3. texto de content.json  y  content.legal.json
  if (t) text = text.replace(/\{\{t\.([\w.]+)\}\}/g, (full, p) => {
    const v = get(t, p);
    return v == null ? (warn(`texto sin valor: ${full} (${lang})`), full) : v;
  });
  if (l) text = text.replace(/\{\{l\.([\w.]+)\}\}/g, (full, p) => {
    const v = get(l, p);
    return v == null ? (warn(`texto legal sin valor: ${full} (${lang})`), full) : v;
  });

  // 4. tokens de site.config.json
  //
  // En varias pasadas: hay valores que contienen otros tokens. Por ejemplo
  // I18N_RUNTIME lleva dentro a11y.home, que a su vez usa {{BRAND_NAME}}.
  // String.replace no reescanea lo que acaba de insertar, así que con una
  // sola pasada esos quedaban sin resolver.
  for (let pass = 0; pass < 4; pass++) {
    const before = text;
    text = text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (full, k) => (k in tokens ? tokens[k] : full));
    if (text === before) break;
  }

  // Lo que siga sin resolver después de 4 pasadas es un token que no existe
  for (const m of new Set(text.match(/\{\{[A-Z0-9_]+\}\}/g) || [])) {
    warn(`token sin valor: ${m}`);
  }

  return text;
}

function stripDrafts(html) {
  let removed = 0;
  const re = /<(\w+)([^>]*\sdata-draft(?:="[^"]*")?[^>]*)>/i;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1], start = m.index;
    let i = start + m[0].length, depth = 1;
    const scan = new RegExp(`<\\/?${tag}\\b`, 'gi');
    scan.lastIndex = i;
    let s;
    while (depth > 0 && (s = scan.exec(html))) {
      depth += s[0][1] === '/' ? -1 : 1;
      i = s.index + s[0].length;
    }
    const end = html.indexOf('>', i) + 1;
    html = html.slice(0, start) + html.slice(end > 0 ? end : i);
    removed++;
  }
  if (removed) console.log(`  ${c.d(`bloques borrador eliminados: ${removed}`)}`);
  return html;
}

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [p];
});

// ================================================================ limpiar
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// ================================================================ CSS agrupado
const cssDir = path.join(SRC, 'css');
const partials = fs.readdirSync(cssDir).filter(f => f.endsWith('.css')).sort();
const bundle = partials.map(f =>
  `/* ===== ${f} ===== */\n${fs.readFileSync(path.join(cssDir, f), 'utf8').trim()}`).join('\n\n');
fs.mkdirSync(path.join(DIST, 'css'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'css', 'styles.css'), render(bundle, null, null) + '\n', 'utf8');
console.log(`  ${c.d(`css: ${partials.length} parciales → styles.css (${(bundle.length / 1024).toFixed(1)} KB)`)}`);

// ================================================================ estáticos (js, assets, _headers)
for (const file of walk(SRC)) {
  const rel = path.relative(SRC, file);
  if (rel.startsWith('css' + path.sep)) continue;
  if (rel.endsWith('.html')) continue;            // las páginas se generan por idioma
  const out = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (/\.(js|json|xml|txt|svg)$/i.test(file) || path.basename(file) === '_headers') {
    fs.writeFileSync(out, render(fs.readFileSync(file, 'utf8'), null, null), 'utf8');
  } else {
    fs.copyFileSync(file, out);
  }
}

// ================================================================ páginas por idioma
const tplIndex = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const tpl404   = fs.readFileSync(path.join(SRC, '404.html'), 'utf8');
const tplLegal = fs.readFileSync(path.join(SRC, 'legal.html'), 'utf8');
const legalPaths = [];

for (const lang of LANGS) {
  const t = content[lang];
  const dir = path.join(DIST, langDir(lang).replace(/^\//, ''));
  fs.mkdirSync(dir, { recursive: true });

  tokens.LANG       = lang;
  tokens.OG_LOCALE  = lang === 'es' ? 'es_CO' : 'en_US';
  tokens.CANONICAL  = `${tokens.SITE_URL}${langHref(lang)}`;
  tokens.WA_LINK    = `https://wa.me/${tokens.WA_NUMBER}?text=${encodeURIComponent(t.wa.message)}`;
  tokens.I18N_RUNTIME = JSON.stringify({ form: t.contact.form, a11y: t.a11y });

  const clean = html => {
    if (!PROD) return html;
    return stripDrafts(html).replace(/<!--[\s\S]*?-->/g, '').replace(/\n{3,}/g, '\n\n');
  };

  for (const [tpl, name] of [[tplIndex, 'index.html'], [tpl404, '404.html']]) {
    fs.writeFileSync(path.join(dir, name), clean(render(tpl, t, lang)), 'utf8');
  }
  console.log(`  ${c.d(`pagina: ${langHref(lang)}`)}`);

  // ---- páginas legales: /privacidad/ y /terminos/  (·/en/privacy/ y /en/terms/)
  tokens.HOME_PATH  = langHref(lang);
  tokens.BUILD_DATE = new Date().toISOString().slice(0, 10);

  for (const kind of ['privacy', 'terms']) {
    const l = legal[lang][kind];
    const slugDir = path.join(dir, l.slug);
    fs.mkdirSync(slugDir, { recursive: true });
    tokens.LEGAL_PATH = `${langHref(lang)}${l.slug}/`;
    legalPaths.push(tokens.LEGAL_PATH);
    fs.writeFileSync(path.join(slugDir, 'index.html'),
      clean(render(tplLegal, t, lang, l)), 'utf8');
    console.log(`  ${c.d(`pagina: ${tokens.LEGAL_PATH}`)}`);
  }
}

// 404 en la raíz de dist para los hosts que lo esperan ahí (ya escrito por es)

// ================================================================ robots + sitemap + manifest
fs.writeFileSync(path.join(DIST, 'robots.txt'), PREVIEW
  ? `# Preview — no indexar\nUser-agent: *\nDisallow: /\n`
  : `User-agent: *\nAllow: /\n\nSitemap: ${tokens.SITE_URL}/sitemap.xml\n`, 'utf8');

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map(l => `  <url>
    <loc>${tokens.SITE_URL}${langHref(l)}</loc>
${LANGS.map(a => `    <xhtml:link rel="alternate" hreflang="${a}" href="${tokens.SITE_URL}${langHref(a)}"/>`).join('\n')}
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${l === DEFAULT_LANG ? '1.0' : '0.9'}</priority>
  </url>`).join('\n')}
${legalPaths.map(p => `  <url>
    <loc>${tokens.SITE_URL}${p}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>`).join('\n')}
</urlset>
`, 'utf8');

fs.writeFileSync(path.join(DIST, 'site.webmanifest'), JSON.stringify({
  name: `${tokens.BRAND_NAME} — Proms y Quinceañeras en Bogotá`,
  short_name: tokens.BRAND_NAME,
  start_url: '/', display: 'standalone',
  background_color: '#08080C', theme_color: '#08080C',
  icons: [
    { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
}, null, 2), 'utf8');

// ================================================================ validaciones
console.log('');
for (const lang of LANGS) {
  const p = path.join(DIST, langDir(lang).replace(/^\//, ''), 'index.html');
  const html = fs.readFileSync(p, 'utf8');

  const left = [...new Set(html.match(/\{\{[\w.:]+\}\}/g) || [])];
  if (left.length) fail(`[${lang}] tokens sin resolver: ${left.join(' ')}`);

  const noAlt = (html.match(/<img(?![^>]*\salt=)[^>]*>/g) || []).length;
  if (noAlt) warn(`[${lang}] ${noAlt} <img> sin alt`);

  for (const b of html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []) {
    try { JSON.parse(b.replace(/<\/?script[^>]*>/g, '')); }
    catch (e) { fail(`[${lang}] JSON-LD invalido: ${e.message}`); }
  }
  if (!PROD && /data-draft/.test(html)) warn(`[${lang}] hay bloques borrador — se eliminan con --prod`);
}

const unset = Object.entries(tokens)
  .filter(([k, v]) => !['HEAD_EXTRA', 'I18N_RUNTIME', 'WA_LINK', 'CANONICAL'].includes(k) && UNSET.test(v))
  .map(([k]) => k);
if (unset.length) {
  const msg = `valores sin definir en site.config.json: ${unset.join(', ')}`;
  PROD ? fail(msg) : warn(msg);
}

if (!fs.existsSync(path.join(DIST, 'assets', 'og-image.jpg'))) {
  const msg = 'falta src/assets/og-image.jpg (1200x630) — los links compartidos por WhatsApp saldran sin previsualizacion';
  PROD ? fail(msg) : warn(msg);
}

// ================================================================ resumen
const files = walk(DIST);
const size = files.reduce((n, f) => n + fs.statSync(f).size, 0);
console.log('');
console.log(`  ${c.g('dist/')}  ${files.length} archivos · ${(size / 1024).toFixed(1)} KB`);
if (warnings) console.log(`  ${c.y(`${warnings} aviso(s)`)}`);
console.log(process.exitCode === 1
  ? `\n  ${c.r('Build fallido.')} Corrige lo anterior y vuelve a intentar.\n`
  : `\n  ${PROD ? 'Listo para subir: sube el contenido de dist/' : 'Previsualiza con: npm run dev'}\n`);
