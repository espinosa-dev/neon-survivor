# Cómo crear enemigos a mano en NEON SURVIVOR

El catálogo y la IA están en `public/game/enemies.js`. Los sprites detallados están separados: `public/game/mob-art.js` para enemigos y minijefes, `public/game/boss-art.js` para jefes grandes. No hace falta importar PNG ni instalar un editor.


## 1. Añade el tipo y sus valores iniciales

Dentro de `catalog`, copia una de las líneas y dale un nombre interno nuevo en minúsculas. Por ejemplo:

```js
cometa: define(13, 9, 85, '#7fe1ff', 3, 9, 320, 'weave', 180, 12),
```

En orden: radio de colisión, vida, velocidad, color, XP que suelta, daño base, puntos, patrón, segundo de aparición y peso en el sorteo. Se compara el peso con los de los otros tipos disponibles: no es un porcentaje. La vida, la velocidad, el daño y la experiencia se escalan durante la partida. Si lo quieres solo para invocaciones, pon `Infinity, 0` al final y añádelo a `summonTypes()`.

Patrones reutilizables:

- `pursuit`: persigue en línea recta y hace daño al tocar.
- `weave`: se acerca en zigzag.
- `shooter` y `burst`: mantienen cierta distancia y disparan una bala o un abanico.
- `charge`: se detiene, indica una dirección y se lanza por esa línea.
- `sniper`: apunta con una línea visible antes del disparo.
- `minibossBurst`, `minibossCharge` y `minibossSnipe`: versiones más exigentes para invocaciones.

## 2. Dibuja la silueta píxel a píxel

Para el arte detallado, añade una función con la misma clave a `window.NeonMobArt` en `public/game/mob-art.js`. El centro del lienzo es (0, 0), con 48 píxeles por lado. Para un jefe en `boss-art.js`, la rejilla es de 96. Empieza por una silueta clara; superpón sombras, placas y luces antes de añadir remaches o arañazos.

```js
cometa(p) {
    p.poly([[-18,9],[-8,-10],[3,-17],[16,-6],[13,9],[0,17]], '#141126');
    p.poly([[-16,8],[-7,-9],[3,-15],[14,-6],[11,8],[0,15]], '#423764');
    p.poly([[-13,4],[-6,-8],[3,-13],[10,-7],[5,-3],[-5,1]], '#729bb9');
    p.line(-10,4,0,10,'#b4d7e8');
    p.ellipse(3,3,4,3,'#33425c');
    p.rect(2,2,4,2,'#90ffe6');
    p.dot(3,2,'#f1ffff');
},
```

El renderizador cachea los dibujos y no suaviza el borde. Si solo quieres prototipar una silueta o probar sin el módulo nuevo, las matrices de abajo siguen sirviendo como alternativa.

### Matrices sencillas (respaldo)

En `sprites` mete una entrada con la misma clave. Escribe una cadena por fila; todas las filas deben tener la misma longitud. El `0` es transparente, el `1` es sombra, el `2` usa el color del tipo, el `3` es el brillo y el `4` marca huecos o contraste oscuro. Ejemplo:

```js
cometa: [
    '00100',
    '01210',
    '12321',
    '01210',
    '00100'
],
```

Para enemigos pequeños funciona bien una rejilla de 9 × 9; para pesados, prueba 11 × 11. La escala de píxel depende del radio. Si la silueta queda más ancha que la colisión, compara ambos durante el juego y ajusta la rejilla, no solo el color.

## 3. Pruébalo en partida y restaura el equilibrio

1. Ejecuta `npm test`. La prueba del catálogo verifica que cada tipo tiene una silueta distinta.
2. En una rama local reduce temporalmente la aparición a `0` y sube su peso para verlo al empezar.
3. Ejecuta `npm start` y abre la dirección local que indique el servidor. Prueba que se distingue de los demás, que se puede esquivar y que la recompensa es proporcional al peligro.
4. Restaura los segundos y el peso elegidos antes de guardar el cambio. Para un patrón nuevo, añádelo a `steer()`, telegráfialo cuando corresponda y cubre la transición con una prueba.
