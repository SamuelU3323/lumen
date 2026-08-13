# Puesta en producción

Todo se configura desde **`site.config.json`**. Ese es el único archivo que hay
que editar: el build reemplaza los valores en el HTML, el JS, el JSON-LD, el
sitemap y el manifest.

---

## 1. Poner el sitio a andar en local

```bash
npm run dev
```

Abre `http://localhost:4321`. No hay que instalar nada — no tiene dependencias,
solo necesita Node 18 o superior.

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm run build` | Build de desarrollo en `dist/`. Conserva notas internas y avisa de lo que falta. |
| `npm run build:prod` | Build de producción. Limpia, valida y **falla si algo queda pendiente**. |
| `npm run check` | Igual que `build:prod`, para usar en CI. |
| `npm run serve` | Sirve `dist/` sin volver a compilar. |

---

## 2. Llenar `site.config.json`

```jsonc
{
  "brand": {
    "BRAND_NAME": "LUMEN",                    // el nombre que elijan
    "YEARS_COPY": "más de 20 años"            // ⚠️ ver advertencia en el README
  },
  "contact": {
    "WA_NUMBER": "573001234567",              // 57 + celular, sin + ni espacios
    "WA_DISPLAY": "+57 300 123 4567",         // el mismo, formateado para leer
    "EMAIL": "hola@dominio.com",
    "INSTAGRAM_HANDLE": "usuario",
    "INSTAGRAM_URL": "https://instagram.com/usuario"
  },
  "site":  { "SITE_URL": "https://dominio.com" },   // sin barra final
  "legal": { "LEGAL_NIT": "901.042.060", "ADDRESS_STREET": "…", "ADDRESS_ZIP": "…" },
  "pricing": { "PRICE_ESENCIAL": "Cotiza", "PRICE_COMPLETO": "…", "PRICE_PREMIUM": "…" },
  "forms": { "FORM_ENDPOINT": "" },
  "analytics": { "GA4_ID": "", "META_PIXEL_ID": "", "GOOGLE_SITE_VERIFICATION": "" }
}
```

`npm run build:prod` **se niega a compilar** mientras queden valores sin llenar.
Esa es la red de seguridad: es imposible publicar por accidente con
`[NOMBRE]` o `57XXXXXXXXXX` en el sitio.

---

## 3. Las conexiones

### WhatsApp — el canal principal

Es el único que ya está completamente cableado. Con solo poner `WA_NUMBER` quedan
funcionando **11 puntos de contacto**: el botón flotante, el del nav, los dos del
hero, uno por paquete, el bloque de contacto, el footer, el 404 y el respaldo del
formulario.

No requiere API, cuenta de empresa ni aprobación de Meta: son enlaces `wa.me`
con el mensaje ya escrito. Funciona con un WhatsApp normal.

**Recomendado:** usar **WhatsApp Business** (gratis, app aparte) para tener
respuestas rápidas, catálogo, etiquetas de cliente y mensaje de ausencia. En
temporada de octubre–noviembre eso solo va a importar más.

También queda el atajo `tudominio.com/whatsapp`, que redirige al chat. Sirve para
flyers, stickers, y para el link de la bio de Instagram. **Al configurar el
número hay que actualizarlo también en `netlify.toml` o `vercel.json`**, porque
esa redirección la resuelve el hosting, no el sitio.

### Correo — el formulario

Por defecto `FORM_ENDPOINT` está vacío y el formulario **abre WhatsApp** con
todos los datos ya escritos. Funciona sin backend y sin costo. Para muchos
negocios esto es suficiente.

Si además quieren recibir las solicitudes por correo, hay que poner un endpoint.
El formulario ya está listo para eso: envía por `POST`, muestra estados de
carga/éxito/error, y **si el envío falla cae a WhatsApp** para no perder el
contacto.

**Opción A — Web3Forms** (la más simple, gratis hasta 250 envíos/mes)

1. Entrar a `web3forms.com`, poner el correo de destino, recibir la clave.
2. En `site.config.json`:
   ```json
   "FORM_ENDPOINT": "https://api.web3forms.com/submit"
   ```
3. Agregar la clave como campo oculto en `src/index.html`, dentro del `<form>`:
   ```html
   <input type="hidden" name="access_key" value="TU-CLAVE-AQUI">
   ```

**Opción B — Formspree** (gratis hasta 50 envíos/mes, mejor panel)

```json
"FORM_ENDPOINT": "https://formspree.io/f/TU-ID"
```

Sin campos extra. Formspree lee los `name` del formulario directamente.

**Opción C — Netlify Forms** (solo si se hospeda en Netlify, sin límite bajo)

Dejar `FORM_ENDPOINT` vacío y agregar al `<form>` en `src/index.html`:
```html
<form ... data-netlify="true" netlify-honeypot="website" name="cotizacion">
  <input type="hidden" name="form-name" value="cotizacion">
```
Netlify detecta el formulario al desplegar y manda las respuestas al correo de la
cuenta. Ojo: hay que quitar el `preventDefault()` del envío en `src/js/main.js`
para que el formulario haga su POST normal.

**Antispam:** ya hay una trampa (campo `website`, invisible, fuera de pantalla y
no enfocable). Si un bot la llena, el envío se descarta en silencio. No hay
CAPTCHA — no hace falta a este volumen, y un CAPTCHA cuesta conversiones.

### Analítica — opcional y apagada

Los tres campos de `analytics` están vacíos a propósito. **Mientras sigan vacíos,
el sitio no hace ni una sola petición externa.**

- `GA4_ID` → `G-XXXXXXXXXX`. Se inyecta con `anonymize_ip` activado.
- `META_PIXEL_ID` → solo si van a pautar en Meta. Ojo con habeas data: si activan
  el píxel, toca banner de cookies y política de privacidad (Ley 1581 de 2012).
- `GOOGLE_SITE_VERIFICATION` → para verificar en Search Console.

**Sugerencia:** para medir clics a WhatsApp sin píxel ni cookies, sirve
**Plausible** o **Umami** (analítica sin cookies, cumple habeas data sin banner).
Se agregan en `build.mjs`, en el bloque `headExtra`.

---

## 4. Desplegar

Los tres funcionan igual de bien. Todos son gratis para un sitio de este tamaño.

### Netlify o Vercel (recomendado — despliegue automático desde Git)

```bash
git init
git add .
git commit -m "Landing proms y quinceañeras"
```

Subir a GitHub y conectar el repo. Ya están `netlify.toml` y `vercel.json` con
el comando de build, la carpeta de salida, las cabeceras de seguridad y el caché.
Cada `git push` publica solo.

### Cloudflare Pages

Mismo flujo. Build: `npm run build:prod`, salida: `dist/`. Toma `_headers`
automáticamente.

### Hosting tradicional (cPanel, FTP)

```bash
npm run build:prod
```

Subir **el contenido de `dist/`** a `public_html/`. Ahí no aplican `_headers`
ni las redirecciones — habría que traducirlas a `.htaccess`.

---

## 5. Lista de verificación antes de publicar

- [ ] `site.config.json` completo — `npm run build:prod` termina sin errores
- [ ] **`src/assets/og-image.jpg` de 1200×630** — sin ella, los links compartidos
      por WhatsApp salen sin previsualización. Es el canal principal: esto importa.
- [ ] Íconos `icon-192.png` y `icon-512.png` en `src/assets/`
- [ ] Fotos reales en la galería, reemplazando los 6 bloques `.ph`
- [ ] Testimonios reales **o sección eliminada** (los de ejemplo se borran solos
      con `--prod`, pero quedan tres tarjetas con texto de andamio)
- [ ] Contenido y precios de los paquetes confirmados con operaciones
- [ ] Respuesta de la FAQ sobre pagos y garantías completada
- [ ] Número actualizado también en `netlify.toml` / `vercel.json`
- [ ] Dominio apuntando y HTTPS activo
- [ ] Probado en un celular de verdad, con datos móviles
- [ ] Sitio verificado en Google Search Console y sitemap enviado
- [ ] Perfil de Google Business creado (para búsquedas locales tipo
      "sonido para prom Bogotá")

---

## 6. Qué NO tiene este sitio

Dicho explícitamente, para que nadie lo asuma:

- **No hay backend propio.** Sin base de datos, sin sesiones, sin panel.
- **No guarda datos.** Lo que se escribe en el formulario viaja a WhatsApp o al
  servicio de correo que configuren, y nada más.
- **No tiene conexión con ningún sistema interno.** Ni ERP, ni CRM, ni Grupo
  Victoria, ni Uniformes Flash, ni Nexovate. Es un sitio aislado.
- **No hay cookies** mientras la analítica siga apagada. Por eso hoy no necesita
  banner de consentimiento.
