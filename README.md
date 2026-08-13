# Landing — Proms & Quinceañeras · [NOMBRE] by Producción Técnica SAS

Sitio de una sola página, listo para desplegar. Sin dependencias externas: no
usa frameworks, ni librerías, ni fuentes remotas. Solo necesita Node 18+ para
compilar.

**Nada de este proyecto está conectado con Grupo Victoria, Uniformes Flash ni
Nexovate.** Sin APIs internas, sin credenciales, sin base de datos. Ver la
sección final de [DEPLOY.md](DEPLOY.md).

```bash
npm run dev        # compila y sirve en http://localhost:4321
npm run build:prod # build de producción → dist/
```

---

## Estructura

## Los dos archivos que se editan

| Archivo | Qué contiene |
|---|---|
| **`site.config.json`** | Marca, WhatsApp, correo, Instagram, dominio, NIT, precios, endpoint del formulario, analítica |
| **`content.json`** | **Todo el texto del sitio, en español e inglés** |

Ningún string está escrito en el HTML ni en el JS. Para cambiar una pregunta
frecuente, añadir un servicio o corregir una coma, se toca `content.json` y se
ejecuta `npm run build`. Las listas —servicios, paquetes, pasos, galería,
preguntas, testimonios, comparativa— se pueden alargar o acortar libremente: el
build genera el HTML a partir de los datos.

## Bilingüe

Dos páginas reales, no un botón que cambia texto con JavaScript:

```
dist/index.html      español  →  tudominio.com/
dist/en/index.html   inglés   →  tudominio.com/en/
```

Cada idioma tiene su URL, su `<html lang>`, su canonical y sus `hreflang`
cruzados; el sitemap declara ambas con `xhtml:link`. Google indexa las dos y el
enlace se puede compartir. El selector vive en la barra de navegación.

Para añadir un tercer idioma: se copia el bloque `"en"` de `content.json`, se
renombra a `"pt"` (o el que sea) y se traduce. El build detecta los idiomas
solo — no hay que tocar código.

```
landing-proms-quinces/
├── site.config.json    ← marca, contacto, precios, dominio
├── content.json        ← TODO el texto, es + en
├── build.mjs           ← resuelve tokens, agrupa el CSS, valida y arma dist/
├── server.mjs          ← servidor local para previsualizar
├── src/
│   ├── index.html      ← la página (con tokens {{BRAND_NAME}}, {{WA_NUMBER}}…)
│   ├── 404.html
│   ├── _headers        ← cabeceras de seguridad y caché
│   ├── css/            ← 9 parciales numerados; el build los une en uno
│   │   ├── 10-tokens.css      50-hero.css
│   │   ├── 20-base.css        60-sections.css
│   │   ├── 30-buttons.css     70-form.css
│   │   ├── 40-nav.css         80-utilities.css
│   │   └── 90-fx.css          ← preloader, WebGL, riel, marquesina, lightbox
│   ├── js/
│   │   ├── main.js            ← orquestación
│   │   └── modules/
│   │       ├── stage-lights.js  ← luces de escenario en WebGL2
│   │       ├── reveal.js        ← troceado por palabra + scroll
│   │       ├── cursor.js        ← follow-spot y botones magnéticos
│   │       ├── nav.js           ← progreso, riel, parallax
│   │       ├── lightbox.js      ← galería ampliada
│   │       └── form.js          ← WhatsApp / correo
│   └── assets/         ← aquí van las fotos, el video y la imagen OG
├── dist/               ← salida del build. Esto es lo que se sube. No se versiona.
├── netlify.toml · vercel.json · package.json
├── DEPLOY.md           ← cómo publicarlo y cómo conectar WhatsApp y correo
└── README.md
```

El CSS vive en parciales numerados y el build los concatena en un solo
`styles.css` — se edita ordenado, se sirve en una sola petición. El JS usa
módulos nativos de ES: sin bundler, sin `node_modules`.

---

## Los efectos

Todos escritos a mano, sin librerías. Todos se degradan solos.

| Efecto | Qué hace | Si no se puede |
|---|---|---|
| **Luces WebGL** | Cinco cañones volumétricos barriendo humo, en un shader GLSL propio. Sin geometría: un triángulo a pantalla completa. | Vuelve a las luces en CSS |
| **Revelado por palabra** | Los titulares suben palabra a palabra desde una máscara | Aparecen de golpe |
| **Follow-spot** | Un cañón de luz sigue al cursor | No se monta en táctiles |
| **Botones magnéticos** | Los CTA se inclinan hacia el cursor al acercarse | Hover normal |
| **Riel de secciones** | Índice lateral que marca dónde vas | Oculto bajo 1180px |
| **Marquesina** | Cinta de servicios en bucle continuo | Estática con reduced-motion |
| **Lightbox** | Galería ampliada, con teclado y foco atrapado | — |
| **Preloader** | Contador a 100 y cortina. Solo primera visita, ~1.1 s máximo | No aparece |

**Cortafuegos de rendimiento:** el módulo WebGL se mide a sí mismo. Si el equipo
no sostiene ~30 fps durante un segundo seguido, se desmonta solo y deja las luces
CSS. Y no dibuja nada cuando el hero está fuera de pantalla o la pestaña en
segundo plano, para no comerse la batería en el celular.

### Dos redes de seguridad que sí importan

Todo el contenido arranca en `opacity:0` esperando al `IntersectionObserver`.
Ese patrón tiene un modo de fallo catastrófico para una landing: **si el observer
no dispara, la página se ve en blanco.** Hay dos defensas:

1. **`.no-js`** — la clase vive en `<html>` y `main.js` la quita al arrancar. Si
   el JS está desactivado, falla al cargar o lo bloquea una extensión, la clase
   se queda y el CSS fuerza todo visible sin animaciones.
2. **Temporizador de rescate** — a los 2.5 s, lo que siga escondido y esté dentro
   de la ventana se revela por las malas. Nunca debería hacer falta; el día que
   haga falta, salva la visita.

### Por qué hay un build y no un solo archivo

El sitio nació como un `index.html` autocontenido. Al pasarlo a producción, ese
formato tenía un problema concreto: **el número de WhatsApp aparecía en 11
lugares distintos, el nombre de marca en 9, y el dominio en 6.** Cambiar el
número significaba 11 búsquedas y reemplazos a mano, con una oportunidad de
error en cada una.

Ahora se cambia en un solo sitio y el build lo propaga. Además:

- CSS y JS quedan en archivos aparte, cacheables un año por el navegador
- `robots.txt`, `sitemap.xml` y `site.webmanifest` se generan solos
- El build **valida** y se niega a publicar si algo quedó pendiente

---

## La red de seguridad del build

`npm run build:prod` **falla** —no avisa, falla— si:

- Queda algún token sin resolver
- `site.config.json` todavía tiene valores de plantilla (`[NOMBRE]`, `57XXXXXXXXXX`…)
- Falta la imagen de OpenGraph
- Algún bloque JSON-LD no parsea

Y además **elimina automáticamente** los bloques marcados con `data-draft`: la
nota de revisión interna en Paquetes y las etiquetas "Ejemplo · reemplazar" de
los testimonios. Es imposible publicarlos por accidente.

Comprobado: con el config sin llenar, `build:prod` sale con código 1. Con el
config completo, genera 9 archivos y 0 tokens sin resolver.

---

## ⚠️ Antes de publicar — verificar

### 1. Los años de trayectoria

El brief dice **~20 años**. El registro mercantil público muestra que
**PRODUCCIÓN TÉCNICA S.A.S. (NIT 901.042.060) se constituyó el 10 de enero de
2017** — unos 9 años como sociedad.

Las dos cosas pueden ser ciertas: es muy común en Colombia operar años como
persona natural y formalizar como SAS después. Pero **"20 años" en una web
comercial es una afirmación verificable**, y el público objetivo son comités de
padres que sí revisan antes de contratar.

Por eso `YEARS_COPY` es un campo del config, no un número escrito en el HTML.
Tres redacciones que aguantan escrutinio:

- `"más de 20 años de experiencia en producción de eventos"` — habla del equipo
  y la trayectoria, no de la sociedad
- `"desde 2017 como Producción Técnica SAS"` — verificable al 100%
- El número real, si hay cómo sustentarlo

### 2. Contenido de los paquetes y precios

Lo que incluye cada paquete es una **propuesta construida a partir del brief**,
no información de la operación real. Hay una nota visible recordándolo, que el
build de producción elimina — pero eso no valida el contenido. Confirmar con
operaciones antes de publicar.

No hay ni un solo precio inventado: los tres dicen `Cotiza` hasta que alguien
ponga cifras reales en el config.

### 3. Testimonios

Los tres son andamios de estructura, no reseñas. El build de producción quita
las etiquetas de "ejemplo", pero **el texto de relleno sigue ahí**. Reemplazar
por reseñas reales con autorización escrita, o eliminar la sección completa de
`src/index.html` hasta tenerlas.

---

## Las conexiones

Resumen; el detalle está en [DEPLOY.md](DEPLOY.md).

| Canal | Estado | Qué falta |
|---|---|---|
| **WhatsApp** | Cableado en 11 puntos | Solo poner `WA_NUMBER` en el config |
| **Atajo `/whatsapp`** | Configurado en el hosting | Actualizar el número también en `netlify.toml` / `vercel.json` |
| **Correo (formulario)** | Listo, sin endpoint | Elegir Web3Forms / Formspree / Netlify Forms |
| **Instagram** | Enlazado en 3 puntos | Poner el usuario real |
| **Analítica** | Apagada a propósito | Opcional: GA4, Meta Pixel o Plausible |
| **JSON-LD LocalBusiness + FAQPage** | Generado desde el config | Verificar NIT y dirección |

Mientras la analítica siga apagada, **el sitio no hace ni una sola petición
externa** — y por eso hoy no necesita banner de cookies.

---

## Paleta

| Rol | Hex | Uso |
|---|---|---|
| Fondo base | `#06050A` | Negro con tinte violeta |
| Superficie | `#0B0912` | Secciones alternas |
| Superficie 2 | `#12101C` | Tarjetas, hovers |
| **Magenta** | `#FF2E93` | Acento cálido |
| **Violeta** | `#7C5CFF` | Acento primario |
| **Cian** | `#16E0FF` | Acento frío, foco de teclado |
| Ámbar | `#FFB65C` | Avisos |
| Texto | `#F6F3FB` | 15.8:1 sobre el fondo — AAA |
| Texto atenuado | `#A9A0BC` | 7.4:1 — AAA |
| Texto terciario | `#756C88` | 4.1:1 — solo ≥18px o negrita |
| Verde WhatsApp | `#22C35E` | Solo el botón flotante |

```css
linear-gradient(100deg, #16E0FF 0%, #7C5CFF 46%, #FF2E93 100%)
```

---

## 5 nombres para la submarca

Ninguno verificado en Cámara de Comercio, RUES, dominio ni disponibilidad en
Instagram. **Verificar antes de decidir.**

1. **LUMEN** — `Lumen by Producción Técnica SAS`
   Corto, se pronuncia igual en español e inglés, significa "unidad de luz".
   Premium sin esfuerzo, sirve igual para prom y para quince. El más sólido a
   largo plazo.

2. **NOCHE MAYOR**
   Muy colombiano y muy emocional: es literalmente lo que un chico de 17 siente
   que es su prom. Cero riesgo de sonar corporativo.

3. **ALTAVOZ**
   Guiño al negocio con doble sentido: "darle altavoz" a tu momento. Juvenil y
   facilísimo de decir por WhatsApp.

4. **VELADA**
   Elegante y con carácter, se inclina hacia quinces y hacia los papás. El más
   bonito, el menos juvenil.

5. **PRIMERA FILA**
   Vende la sensación, no el servicio. Largo para un logo, potente como campaña.

**Recomendación:** **LUMEN** si quieren una marca que aguante crecer a otras
líneas; **NOCHE MAYOR** si quieren máxima conexión emocional con proms desde el
primer día.

---

## Notas técnicas

- **Sin fuentes web.** Serif de alto contraste (Didot → Bodoni → Playfair →
  Georgia) para titulares, sans del sistema para texto, monoespaciada para
  etiquetas. Cero peticiones, cero parpadeo de fuente, cero licencias. Para
  cambiar a una fuente real: la variable `--display` en `styles.css`.
- **Movimiento escrito a mano.** Sin GSAP, sin Lenis, sin three.js.
  `IntersectionObserver` para los reveals, `requestAnimationFrame` para parallax
  y follow-spot, WebGL2 crudo para las luces (shader propio, ~90 líneas de GLSL).
- **Sin bundler.** Módulos nativos de ES para el JS, parciales concatenados por
  el build para el CSS. Cero `node_modules`, cero paso de compilación externo.
- **`prefers-reduced-motion` respetado por completo.**
- **Accesibilidad:** enlace de salto, FAQ con `<details>/<summary>` nativo
  (teclado y lector de pantalla sin JS), foco visible en cian, contraste AA/AAA,
  `aria-live` en el estado del formulario, `aria-hidden` en íconos decorativos.
- **Seguridad:** `X-Frame-Options`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy` y HSTS vía `_headers` / `vercel.json`.
- **Antispam:** trampa oculta en el formulario, sin CAPTCHA.

## Pendientes

- Imagen OG 1200×630 (bloquea `build:prod`)
- Íconos PWA 192 y 512 px
- Fotos y video reales de la galería
- Páginas de Términos y Privacidad — hoy los enlaces del footer van a `#`
