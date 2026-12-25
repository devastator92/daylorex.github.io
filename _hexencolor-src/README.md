# HexenColor · código fuente

Sitio estático en español para crear, analizar y descargar paletas de color. Se publica en `https://daylorex.cl/Hexencolors/`.

No hay cuentas, servidor ni base de datos: todo se calcula y se guarda en el navegador de cada visitante.

- Paletas, historial, degradados y mallas van en IndexedDB, en la base `hexencolor`.
- El tema va en `localStorage`, con la clave `hexencolor:tema`.
- No usa cookies, rastreadores ni conexiones a otros sitios.

## Carpetas

| Carpeta | Qué contiene |
|---|---|
| `_hexencolor-src/` | Este código. Jekyll no publica carpetas que empiezan con `_`. |
| `Hexencolors/` | El sitio compilado. Es lo único que se publica; no se edita a mano. |

Dentro de `_hexencolor-src/`:

- `src/lib/color/`: matemática de color en funciones puras (conversiones, CIEDE2000, WCAG, armonías, mezclas, rampas, nombres), con pruebas.
- `src/lib/palette/`: modelo de paleta, historial, respaldo, formatos de importación, descargas y enlace para compartir.
- `src/lib/render/`: dibujo de degradados, mallas, fondos y la tarjeta PNG. La vista previa y el PNG usan la misma función.
- `src/lib/image/`: extracción de colores de una imagen (k-means en CIE-Lab con colores que existen en la imagen).
- `src/state/store.ts`: estado de la app y guardado en IndexedDB, con respaldo en memoria si el navegador no deja guardar.
- `src/pages/`, `src/components/`: interfaz (React).
- `brand/logo.png`: logo original. `scripts/make-logos.py` genera las versiones clara y oscura y los favicons en `public/`.
- `scripts/check-dist.mjs`: revisa la carpeta publicada después de compilar.
- `e2e/`: pruebas de navegador (Playwright y axe-core).

## Comandos

Requiere Node 20 o superior.

```bash
cd _hexencolor-src
npm install
npm run dev        # desarrollo en http://localhost:5173/Hexencolors/
npm test           # pruebas unitarias (Vitest)
npm run build      # compila en ../Hexencolors y revisa el resultado
npm run test:e2e   # pruebas de navegador sobre la versión compilada, en /Hexencolors/
```

La primera vez, las pruebas de navegador necesitan `npx playwright install chromium`.

## Reglas que hay que mantener

- **Base:** el `base` de Vite es `/Hexencolors/`, con la H mayúscula, igual que la carpeta.
- **Nombres publicados:** en `Hexencolors/` no puede haber archivos ni carpetas que empiecen con `_` o `.`.
  - Tampoco nombres que ignore el `.gitignore` de la raíz (`*.xml`, `*.log`, `bin`, `build`…).
  - `check-dist` revisa ambas cosas.
- **CSP:** se agrega con una etiqueta `<meta>` solo al compilar (`vite.config.ts`).
  - Permite solo recursos propios, más imágenes `data:` y `blob:`.
  - Por eso `assetsInlineLimit` es 0: fuentes e imágenes van como archivos.
- **Dominio compartido:** se comparte con la portada y los juegos.
  - Todo lo guardado lleva el prefijo `hexencolor`.
  - No se registra service worker ni se borran datos ajenos.
- **Sin solicitudes a terceros:** fuentes y recursos van incluidos en el sitio. Lospec se abre en una pestaña aparte y la app no se conecta a él.

## Publicar

1. **Rama:** trabaja en una rama, no en `main`.
2. **Compilar y probar:** corre `npm run build`, `npm test` y `npm run test:e2e`.
3. **Commit:** incluye `_hexencolor-src/` y `Hexencolors/`.
4. **Publicar:** fusionar con `main` publica el sitio en GitHub Pages. No hay GitHub Actions.
5. **Revisar el sitio:** abre `https://daylorex.cl/Hexencolors/` y revisa que la consola no tenga errores y que la portada y `legacy/` sigan iguales.
6. **Volver atrás:** usa `git revert`, nunca un push forzado.

Cloudflare entrega el dominio con un Worker que aplica su propia CSP. Si una función nueva necesita algo que esa CSP no permite, hay que revisarla antes de publicar.

## Licencias de terceros

Los créditos completos están en la página «Créditos y licencias» del sitio.

| Recurso | Licencia |
|---|---|
| `color-name-list` | MIT |
| `spectral.js` | MIT |
| `fflate` | MIT |
| `idb` | ISC |
| React | MIT |
| Manrope y JetBrains Mono | OFL |
