# Amore Cafetería & Sanguchería — by Kuttos

Sitio web del local, con carta interactiva y pedidos en tiempo real por WhatsApp.

## Estructura del proyecto

```
├── index.html          → página completa
├── css/styles.css       → estilos (paleta, tipografía, layout)
├── js/app.js             → menú dinámico, carrito y WhatsApp
├── data/menu.json        → la carta (edítala aquí, se refleja sola en la web)
├── images/               → logo y fotos del local, optimizadas para web
├── netlify.toml           → configuración de despliegue
└── robots.txt
```

## ⚠️ Antes de publicar: configura tu WhatsApp

Abre `js/app.js` y en las primeras líneas edita:

```js
const CONFIG = {
  WHATSAPP_NUMBER: "56900000000", // 👉 reemplaza por el número real, sin "+" ni espacios
  ...
```

Formato correcto para Chile: código de país `56` + número sin el `9` inicial de "+56 9 xxxx xxxx" → por ejemplo, si el número es `+56 9 1234 5678`, se escribe `"56912345678"`.

Con eso, el botón flotante de WhatsApp, el botón del hero, el del carrito y el de la sección de ubicación quedan apuntando al número real automáticamente.

## Editar la carta

Todo el menú vive en `data/menu.json`. Para agregar, quitar o modificar un producto solo edita ese archivo (no hace falta tocar el HTML):

```json
{ "nombre": "Nombre del producto", "precio": 4500 }
```

Para agregar una categoría nueva, duplica un bloque como `"desayunos"` y usa uno de estos íconos disponibles: `egg`, `sandwich`, `cup`, `hotdog` (o pide que se agregue uno nuevo).

## Ver el sitio en tu computador

No necesitas instalar nada especial, solo un servidor local simple (el navegador bloquea `fetch()` si abres el `index.html` directamente con doble clic):

```bash
# Con Python (viene instalado en Mac/Linux, y en Windows con Python instalado)
python3 -m http.server 8080
# Luego abre http://localhost:8080 en tu navegador
```

## Subir a GitHub

```bash
git init
git add .
git commit -m "Sitio web Amore Cafetería & Sanguchería"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/amore-kuttos.git
git push -u origin main
```

(Antes crea el repositorio vacío en github.com → "New repository").

## Publicar en Netlify

1. Entra a [app.netlify.com](https://app.netlify.com) e inicia sesión (puedes usar tu cuenta de GitHub).
2. **Add new site → Import an existing project → Deploy with GitHub**.
3. Elige el repositorio `amore-kuttos`.
4. Build command: (déjalo vacío). Publish directory: `.`
5. **Deploy site**. En 1-2 minutos tendrás una URL tipo `amore-kuttos.netlify.app`.

Cada vez que hagas `git push`, Netlify actualiza el sitio solo.

## Conectar tu dominio propio

1. Compra el dominio (ej. `amorecafeteria.cl` o `.com`) en NIC Chile, GoDaddy, Namecheap, etc.
2. En Netlify: **Site settings → Domain management → Add a domain**.
3. Netlify te dará los registros DNS (normalmente un registro `A` o `CNAME`) para configurar en el panel de tu proveedor de dominio.
4. Netlify emite el certificado HTTPS automáticamente una vez propagado el DNS (puede tardar hasta 24 h).

## Notas de diseño

- Paleta y tipografía tomadas directamente del logo (negro + dorado), con acentos cálidos inspirados en los banquitos del local (mostaza y menta).
- Las fotos del local y de los productos fueron optimizadas y realzadas (contraste, color y nitidez) para verse consistentes y profesionales en la web.
- El pedido por WhatsApp arma automáticamente un mensaje con el detalle de productos, cantidades, total y modalidad (retiro/despacho), listo para enviar.
