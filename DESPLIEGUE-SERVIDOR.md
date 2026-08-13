# Despliegue en samuel-server (preview)

Cómo está montada la **preview** del sitio en tu servidor personal, y cómo
manejarla: actualizar, apagar, ver logs, quitar todo.

> **Esto es una PREVIEW, no producción.** Usa datos de muestra
> (`site.config.preview.json`), lleva `noindex` y solo es accesible por
> Tailscale. No está en internet. Para publicar de verdad, ver la sección
> final y el `DEPLOY.md`.

---

## Qué se montó

| | |
|---|---|
| **Servidor** | `samuel-server` (Ubuntu, Tailscale `100.98.151.11`) |
| **Ruta del proyecto** | `~/sites/lumen-proms-quinces/` |
| **Qué se sirve** | la carpeta `dist/` (build de preview) |
| **Cómo se sirve** | contenedor Docker **Caddy** |
| **Puerto** | `8090` del host → `80` del contenedor |
| **URL** | **http://samuel-server:8090** (solo dentro de tu tailnet) |
| **Contenedor** | `lumen-preview` |
| **Reinicio** | `unless-stopped` (vuelve a arrancar si se reinicia el server) |

### Estructura en el servidor

```
~/sites/lumen-proms-quinces/
├── dist/                       ← lo que sirve Caddy (build de preview)
├── src/                        ← código fuente (HTML plantilla, CSS, JS)
├── content.json                ← todo el texto, es + en
├── content.legal.json          ← textos legales
├── site.config.json            ← config de PRODUCCIÓN (placeholders)
├── site.config.preview.json    ← config de DEMO (lo que usa esta preview)
├── build.mjs · server.mjs
├── Caddyfile                   ← config del servidor Caddy
├── DESPLIEGUE-SERVIDOR.md      ← este archivo
├── DEPLOY.md · README.md       ← documentación general
└── … (resto del proyecto)
```

Todo el proyecto queda guardado en el servidor, no solo lo que se sirve.

---

## Operación diaria

Todos los comandos se ejecutan **en el servidor**. Para entrar:

```bash
ssh samuel-server
cd ~/sites/lumen-proms-quinces
```

### Ver estado

```bash
docker ps --filter name=lumen-preview
```

### Ver logs (accesos y errores de Caddy)

```bash
docker logs -f lumen-preview
```

### Apagar la preview (sin borrar nada)

```bash
docker stop lumen-preview
```

### Volver a encender

```bash
docker start lumen-preview
```

### Quitar la preview por completo

```bash
docker rm -f lumen-preview
```

Los archivos del proyecto siguen en `~/sites/lumen-proms-quinces/`; esto solo
quita el contenedor que lo servía.

---

## Actualizar el sitio tras un cambio

El flujo tiene dos mitades: **construir** (en el portátil) y **subir** (al
servidor). Caddy sirve archivos estáticos, así que basta con reemplazar `dist/`;
no hay que reiniciar el contenedor.

### 1. En el portátil (Windows), reconstruir la preview

```bash
cd "~/Desktop/Archivos samuel/landing-proms-quinces"
npm run build:preview
```

### 2. Subir solo lo que cambió

Desde el portátil, con `rsync` sobre la conexión Tailscale:

```bash
rsync -az --delete dist/ samuel-server:~/sites/lumen-proms-quinces/dist/
```

`--delete` deja el servidor idéntico a tu `dist/` local (borra lo que ya no
exista). Caddy toma los archivos nuevos al instante.

> Si quieres subir también los cambios de código fuente (no solo lo servido):
> ```bash
> rsync -az --delete --exclude dist --exclude node_modules --exclude .git \
>   ./ samuel-server:~/sites/lumen-proms-quinces/
> ```

---

## Cómo se levantó (referencia)

Por si hay que rehacerlo desde cero:

```bash
cd ~/sites/lumen-proms-quinces

docker run -d \
  --name lumen-preview \
  --restart unless-stopped \
  -p 8090:80 \
  -v ~/sites/lumen-proms-quinces/dist:/srv:ro \
  -v ~/sites/lumen-proms-quinces/Caddyfile:/etc/caddy/Caddyfile:ro \
  caddy:2-alpine
```

- `dist/` se monta **de solo lectura** (`:ro`): el contenedor no puede escribir
  en tus archivos.
- El `Caddyfile` también va montado de solo lectura.
- Recrear el contenedor tras cambiar el `Caddyfile`:
  ```bash
  docker rm -f lumen-preview && docker run -d … (el mismo comando de arriba)
  ```

---

## Notas y decisiones

- **Puerto 8090:** estaba libre. Los servicios que ya tienes ocupan 3000, 3978,
  8081, y varios altos; 8090 no chocaba con nada.
- **No se tocó nada de lo que ya corría** (openclaw, chatwoot, openhands,
  filebrowser, netdata, open-webui). La preview es un contenedor aparte.
- **No hay reverse-proxy ni HTTPS.** No hace falta para una preview interna en
  Tailscale. La conexión Tailscale ya va cifrada de extremo a extremo.
- **noindex por partida triple:** `<meta robots>` en cada página, `robots.txt`
  con `Disallow: /`, y cabecera `X-Robots-Tag` desde Caddy. Aunque de todas
  formas Googlebot no puede alcanzar una IP de tailnet.
- **Datos de muestra:** el nombre "LUMEN", el WhatsApp `+57 300 111 2233 (demo)`
  y el correo son de relleno. Viven en `site.config.preview.json`. El WhatsApp
  abre pero es un número inventado.

---

## Pasar de preview a producción

Cuando estén listos el nombre, el número real, el dominio y la imagen OG:

1. Llenar **`site.config.json`** (el de producción, no el de preview) con los
   datos reales.
2. Construir la versión de producción, que valida y falla si algo queda pendiente:
   ```bash
   npm run build:prod
   ```
3. Revisar con un abogado los textos legales (`content.legal.json`).
4. Publicar. Para un dominio real con HTTPS automático, Caddy lo hace solo:
   se cambia `:80` por el dominio en el `Caddyfile` y se mapea `443:443`.
   El detalle está en `DEPLOY.md`.

Mientras tanto, esta preview y la de producción son independientes: llenar el
config real no afecta lo que se ve en http://samuel-server:8090.

---

## Versionado (git) — SIEMPRE pushear al terminar cambios
El proyecto está versionado con git y tiene copia en GitHub. **Cada vez que cambies algo del sitio**
(contenido, config, código, lo que sea), al **terminar** guardá y subí los cambios:

```bash
cd ~/sites/lumen-proms-quinces
git add -A
git commit -m "que cambie: <descripcion corta>"
git push
```

- Nunca dejes cambios sin subir: cada `commit` es un punto seguro y cada `push` deja la copia en GitHub.
- `git log --oneline` → ver el historial.
- Si algo se rompe, se puede volver a un commit anterior (pedir ayuda para eso).
