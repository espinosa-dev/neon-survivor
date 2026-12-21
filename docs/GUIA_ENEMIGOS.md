# Cómo crear enemigos a mano en NEON SURVIVOR

El catálogo y la IA están en [`public/game/enemies.js`](../public/game/enemies.js). Los dibujos detallados se hacen a mano en [`mob-art.js`](../public/game/mob-art.js) para enemigos y minijefes y en [`boss-art.js`](../public/game/boss-art.js) para jefes grandes. No se necesitan PNG ni un editor externo.

## 1. Añade el tipo y sus valores iniciales

Dentro de `catalog`, copia una línea y dale un identificador nuevo en minúsculas. Por ejemplo:

```js
cometa: define(13, 9, 85, '#7fe1ff', 3, 9, 320, 'weave', 180, 12),
```

En orden: radio de colisión, vida, velocidad, color, XP que suelta, daño base, puntos, patrón, segundo de aparición y peso en el sorteo. El peso es relativo al de los tipos disponibles, no un porcentaje. La vida, velocidad, daño y XP se ajustan a medida que avanza la run.

Si solo quieres que salga como minijefe invocado, usa `Infinity, 0` en los dos últimos valores y añádelo a `summonTypes()`. Si amplías su lista, actualiza el índice para usar `roster.length` en lugar de dejar fijo el número de tipos. Un sprite de jefe grande no crea por sí solo un encuentro: su aparición y sus fases se conectan aparte en [`game.js`](../public/game/game.js).

| Patrón | Comportamiento |
| --- | --- |
| `pursuit` | Persigue en línea recta y hace daño al tocar. |
| `weave` | Se acerca en zigzag. |
| `shooter` / `burst` | Mantiene distancia y dispara un proyectil o un abanico. |
| `charge` | Señala una dirección y se lanza por esa línea. |
| `sniper` | Muestra la dirección del tiro antes de disparar. |
| `minibossBurst` / `minibossCharge` / `minibossSnipe` | Variantes más exigentes para invocaciones. |

### Refuerzos que aparecen en la partida

| Desde | Enemigo | Ataque y cómo esquivarlo |
| --- | --- | --- |
| 1:37 | Pinza | Intenta adelantarte por los costados. Cambia de rumbo antes de que cierre el giro. |
| 4:32 | Bombardero | Marca tu posición antes de detonar. Sal del círculo en cuanto aparezca. |
| 6:20 | Venenoso | Dispara un abanico verde que envenena al hacer daño. Evita las esporas durante sus tres segundos de vuelo. |
| 7:35 | Rastreador | Lanza un proyectil teledirigido con giro limitado. Muévete en perpendicular para que no pueda seguirte. |
| 9:00 | Minador | Despliega una mina que se arma y explota poco después de detectar a un piloto. Evita su radio incluso después de que muera el Minador. |
| 10:40 | Arco | Barre el área con cuatro disparos consecutivos, en vez de lanzar todo el abanico de golpe. |
| 12:20 | Hostigador | Hace una pasada rápida y, al acabar, dispara dos ráfagas hacia atrás. |
| 14:00 | Pulsador hostil | Enciende un aviso circular y dispara ocho pulsos en todas direcciones. Colócate entre trayectorias. |

| Desde | Nuevo refuerzo | Ataque y lectura visual |
| --- | --- | --- |
| 3:36 | Hemocelda | Enlaza a un enemigo herido con rayos verdes cortos y marca una cruz de curación. Elimina al sanador o a su objetivo antes de que termine el aviso. |
| 5:03 | Proyector de campo | Marca a un aliado con un enlace azul y le coloca un escudo hexagonal que dura hasta cuatro segundos. Se rompe con daño y no se acumula. |
| 8:30 | Barrendero | Dibuja un círculo antes de lanzar siete disparos que se curvan hacia el mismo lado. Busca un hueco ancho, no solo el más cercano. |
| 11:30 | Centella | Avisa con una línea y dispara tres proyectiles arqueados, alternando el sentido de giro en cada ataque. |

Los apoyos requieren proximidad, no afectan a jefes o minijefes y no se pueden apoyar entre sí. Cada objetivo acepta curación y escudos limitados, de modo que nunca recupera vida ni escudo indefinidamente.

El Corazón de Cobre también aplica veneno durante dos segundos si alcanzan sus esporas; el Rayo Corrosivo mantiene sus tres segundos. Los efectos no se suman y un veneno débil no reemplaza una corrosión más fuerte.

## 2. Dibuja la silueta píxel a píxel

Define una función con la misma clave en `mob-art.js` y añade su nombre al objeto `window.NeonMobArt` del final del archivo. El centro es `(0, 0)` en una rejilla de 48 × 48 píxeles. En `boss-art.js` la rejilla es de 96 × 96 y el registro es `window.NeonBossArt`.

Empieza por la silueta. Añade sombras, placas y luces por capas antes de poner remaches u otros detalles pequeños.

```js
function cometa(p) {
    p.poly([[-18,9],[-8,-10],[3,-17],[16,-6],[13,9],[0,17]], '#141126');
    p.poly([[-16,8],[-7,-9],[3,-15],[14,-6],[11,8],[0,15]], '#423764');
    p.poly([[-13,4],[-6,-8],[3,-13],[10,-7],[5,-3],[-5,1]], '#729bb9');
    p.line(-10,4,0,10,'#b4d7e8');
    p.ellipse(3,3,4,3,'#33425c');
    p.rect(2,2,4,2,'#90ffe6');
    p.dot(3,2,'#f1ffff');
}
```

El renderizador [`sprite-art.js`](../public/game/sprite-art.js) guarda el dibujo rasterizado en caché y lo amplía sin suavizado. El radio de colisión se controla en el catálogo, no en la rejilla del sprite.

### Matrices sencillas (respaldo)

Para prototipar o dar un respaldo sin el dibujo detallado, añade la misma clave a `sprites` en `enemies.js`. Cada cadena es una fila. Usa `0` para transparente, `1` para sombra, `2` para el color del tipo, `3` para el brillo y `4` para contorno. Cada fila debe tener la misma longitud.

```js
cometa: [
    '00100',
    '01210',
    '12321',
    '01210',
    '00100'
],
```

Una rejilla de 9 × 9 suele bastar para una silueta pequeña; para una pesada prueba 11 × 11. Comprueba en una partida que el tamaño aparente encaja con la colisión.

## 3. Pruébalo en partida y restaura el equilibrio

1. Ejecuta `npm test`: comprueba que la nueva silueta se distingue de las demás y que no rompe la selección de enemigos. Añade un caso a [`sprite-art.test.cjs`](../tests/sprite-art.test.cjs) si introduces otro renderizador o variante.
2. En una rama local reduce temporalmente la aparición a `0` y sube su peso para verlo al empezar. Ejecuta `npm start` y abre la dirección local indicada.
3. Comprueba que se distingue, que sus avisos se ven antes de un ataque y que la recompensa corresponde al peligro. Si añades un patrón nuevo, impleméntalo en `steer()` y prueba su cambio de estados.
4. Restaura los segundos y el peso elegidos. Si quieres incluirlo en la [lámina del bestiario](../TESTING.md#exportar-el-bestiario), actualiza la lista de sprites y el recuento esperado en [`browser-smoke.cjs`](../tests/browser-smoke.cjs).
