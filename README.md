# NEON SURVIVOR · 2.0

Survival arcade de vista cenital ambientado en Neo Tokyo. La actualización conserva las cinco oleadas, los dos jefes, la experiencia, las mejoras y el récord local. Añade arte pixelado, una ciudad procedural sin bordes y cooperativo para dos jugadores.

## Jugar sin servidor

Abre `index.html` en Chrome, Edge o Firefox y pulsa **Jugar en solitario** o **Cooperativo local**. No hay que instalar dependencias.

| Acción | Solitario / en red (cada equipo) | Local: P1 | Local: P2 |
|---|---|---|---|
| Moverse | WASD o flechas | WASD | Flechas |
| Impulso | Espacio | Espacio | Mayús derecha |
| Nova | X | X | Intro |
| Elegir mejora | 1–3 o clic | 1–3 o clic | Clic en el mismo menú |

El disparo es automático. En cooperativo se comparten experiencia, oleadas y mejoras; la vida y los tiempos de recarga son individuales. Si tu compañero cae, quédate a su lado durante dos segundos para reanimarlo. En el mismo teclado la cámara es compartida y mantiene a los dos jugadores vivos dentro de pantalla. En red cada jugador tiene su propia cámara y puede explorar por separado. El radar solo muestra el entorno inmediato.

## Cooperativo en red

1. Abre una terminal en esta carpeta y ejecuta `node server.js` (Node.js 18 o posterior, sin paquetes adicionales).
2. En el equipo anfitrión, abre `http://localhost:3000`. Pulsa **Cooperativo en red → Crear sala**.
3. En el otro equipo conectado a la misma red, abre la dirección marcada **En la red local** que imprime la terminal del servidor. Pulsa **Cooperativo en red**, escribe el código y pulsa **Unirme**.
4. Cuando aparezca tu compañero, pulsa **Iniciar partida** en el equipo anfitrión. Mantén abierta la pestaña del anfitrión durante toda la partida.

También puedes usar dos ventanas del navegador en el mismo equipo con `http://localhost:3000`. La interfaz permite jugar por código y no requiere cuentas, pero no incluye un servidor público ni matchmaking por Internet. Si Windows pide acceso al servidor, basta con permitirlo en redes privadas de confianza. No hace falta abrir puertos en el rúter para jugar en la misma red. Detén el servidor con Ctrl+C. En PowerShell puedes elegir otro puerto con `$env:PORT=3001; node server.js`.

## Archivos

- `index.html` y `style.css`: pantallas, interfaz y controles.
- `game.js`: simulación, enemigos, oleadas, controles y cooperativo.
- `pixel-art.js`: sprites originales y distritos reproducibles a partir de la semilla. Cada bloque se genera al entrar en cámara; la caché es limitada.
- `network.js` y `server.js`: salas de dos plazas y sincronización. El navegador anfitrión simula la partida.
- `files.zip`: copia original, sin cambios.

Los bloques de ciudad son decorativos: pasar sobre ellos no corta el movimiento ni el combate.

## Prueba rápida

`node smoke-test.js` comprueba los modos de juego con Chrome o Edge en segundo plano (requiere Node.js 22+). Añade `--preview` para generar capturas de la portada y del mapa en esta carpeta.
