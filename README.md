# Personaje 3D · estudio

Un personaje blanco sin rostro modelado en 3D con Three.js, dentro de una habitación
de estudio gris, con cuatro animaciones y encuadre adaptado a móvil.

## Ver la página

No necesita instalación ni compilación: son tres archivos estáticos.

- **En internet:** abre la URL de GitHub Pages de este repositorio.
- **En tu ordenador:** descarga el repositorio y abre `index.html` con doble clic
  (o sírvelo con `python3 -m http.server` en la carpeta y abre `http://localhost:8000`).

## Animaciones

Los cuatro botones de abajo cambian la postura del personaje con transiciones suaves:
`En reposo`, `Saludar`, `Bailar` y `Caminar`.

También puedes arrastrar para girar la escena y usar la rueda (o pellizcar en el móvil)
para acercarte.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `index.html` | Estructura de la página y mapa de módulos |
| `styles.css` | Estilos del estudio, los botones y los ajustes para móvil |
| `main.js` | Escena, luces, construcción del personaje, animaciones y encuadre |

## Dependencia

Three.js 0.169.0, cargado desde jsDelivr mediante un `importmap`:

```html
"three": "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js"
```

Si quieres que funcione sin conexión, descarga
[three.module.js](https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js) y
[OrbitControls.js](https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/controls/OrbitControls.js)
en `vendor/` y apunta el `importmap` a esas rutas locales.
