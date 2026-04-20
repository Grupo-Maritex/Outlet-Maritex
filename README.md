# Outlet Maritex

Catalogo web de productos Maritex en liquidacion, con carrito de cotizacion y contacto directo por email / WhatsApp. Sitio estatico pensado para publicarse gratis en **GitHub Pages**.

- **Live (una vez desplegado):** `https://<tu-usuario>.github.io/outlet-maritex/`
- **Stack:** HTML5, CSS3, JavaScript vanilla (sin build step)
- **Datos:** 4 familias / 30+ modelos parseados desde las fichas comerciales PDF

---

## 1. Estructura del proyecto

```
outlet-maritex/
??? index.html              # Single-page app (home, catalogo, contacto, producto)
??? assets/
?   ??? css/
?   ?   ??? styles.css      # Paleta Maritex + tipografia Mona Sans
?   ??? js/
?   ?   ??? data.js         # FAMILIES + PRODUCTS + COLOR_MAP
?   ?   ??? app.js          # Routing hash, filtros, carrito, modal, formulario
?   ??? img/
?       ??? favicon.svg
?       ??? isotipo.svg     # Isotipo (flecha X) reutilizable
?       ??? logo.svg        # Logo completo (isotipo + wordmark)
?       ??? products/       # Fotos de productos (jpg, nombres en minusculas)
??? README.md
```

---

## 2. Configuracion antes de publicar

Edita `assets/js/app.js` y reemplaza los valores del bloque `CONFIG` con tus datos reales:

```js
const CONFIG = {
  whatsapp: "56912345678",          // formato internacional sin signos
  email:    "ventas@grupomaritex.cl",
  site:     "https://www.grupomaritex.cl",
  ivaNote:  "+ IVA",
};
```

Si reemplazas el logo placeholder por el oficial:

1. Copia tu archivo a `assets/img/logo.svg` (o `.png`).
2. En `index.html` ajusta los bloques `<svg ...>` del header y del footer por un `<img src="assets/img/logo.svg" alt="Maritex">`.

---

## 3. Probar localmente

El sitio es 100% estatico. Puedes abrir `index.html` con doble click, pero se recomienda un servidor simple para que funcione correctamente el fetch de imagenes y el hash routing.

### Opcion A: PowerShell / Python
```powershell
cd "outlet-maritex"
python -m http.server 8080
```
Luego abre `http://localhost:8080`.

### Opcion B: Node.js
```powershell
npx serve .
```

### Opcion C: VS Code
Instala la extension **Live Server** y haz click en "Go Live".

---

## 4. Publicar en GitHub Pages

### Paso 1: crear el repositorio
```powershell
cd "outlet-maritex"
git init
git add .
git commit -m "Initial commit: Outlet Maritex"
```

Crea un nuevo repo en GitHub llamado **`outlet-maritex`** (publico), sin README, y conecta:

```powershell
git branch -M main
git remote add origin https://github.com/<tu-usuario>/outlet-maritex.git
git push -u origin main
```

### Paso 2: activar Pages
1. En GitHub, entra al repo `outlet-maritex`.
2. Ve a **Settings -> Pages**.
3. En **Build and deployment**, selecciona:
   - **Source:** Deploy from a branch
   - **Branch:** `main` / `/ (root)`
4. Haz click en **Save**.
5. En 1-2 minutos el sitio estara disponible en:
   ```
   https://<tu-usuario>.github.io/outlet-maritex/
   ```

### Paso 3: (opcional) dominio personalizado
Si tienes un subdominio como `outlet.grupomaritex.cl`:
1. Crea un registro **CNAME** que apunte a `<tu-usuario>.github.io`.
2. En **Settings -> Pages -> Custom domain**, ingresa `outlet.grupomaritex.cl`.
3. Espera la verificacion DNS y activa **Enforce HTTPS**.

---

## 5. Agregar o editar productos

Todo se gestiona desde `assets/js/data.js`. Ejemplo de producto:

```js
{
  id: "m010-m020",
  code: "M-010 / M-020",
  name: "Botin de Seguridad",
  family: "calzado",           // calzado | outdoor | corporativa | trabajo
  gender: "unisex",            // hombre | mujer | unisex | juvenil
  priceBefore: 31725,
  priceNow: 12521,
  image: "m010-m020.jpg",      // archivo en assets/img/products/
  materials: "Cuero 100% / Planta goma inyectada",
  features: ["Costuras reforzadas", "Puntera de acero"],
  colors: colors(["Beige", "Gris"]),   // nombres ya mapeados a hex
  sizes: ["36","37","38","39","40","41","42","43","44","45","46"],
}
```

### Reglas
- `id` debe ser unico (se usa en las URLs `#/producto/<id>`).
- `image` apunta a un archivo real en `assets/img/products/` (minusculas).
- Los nombres en `colors([...])` deben existir en `COLOR_MAP`; agrega nuevos colores ahi si es necesario.
- El porcentaje de descuento se calcula automaticamente a partir de `priceBefore` y `priceNow`.

Agregar un producto es tan simple como empujar un objeto nuevo al array `PRODUCTS` y copiar la imagen correspondiente.

---

## 6. Ajustes de marca

La paleta y tipografia estan definidas como variables CSS en `assets/css/styles.css`:

```css
:root {
  --mx-yellow: #EFFF04;   /* amarillo Maritex */
  --mx-black:  #000000;
  /* ... */
}
```

Cambia solo esos valores para aplicar un ajuste de marca global.

---

## 7. Notas

- Los precios se muestran publicamente con la leyenda **"+ IVA"**.
- El carrito se guarda en `localStorage` bajo la clave `mx_cart`.
- El formulario de contacto arma un email via `mailto:` y/o un enlace `https://wa.me/...` con el detalle del pedido.
- El sitio es accesible (skip-link, aria-labels, contraste AA con la paleta).
- No requiere build, npm install ni backend.

---

Hecho para **Maritex SpA** - Outlet oficial de liquidacion.
