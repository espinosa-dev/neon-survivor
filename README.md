# NEON SURVIVOR · 3.0

Arcade de supervivencia espacial en pixel art. Explora un mapa sin bordes, esquiva meteoritos y planetas, y resiste oleadas cada vez más intensas. El hangar tiene tienda, misiones, ajustes y clasificaciones independientes de tiempo y puntuación.

## Empezar

Windows: abre `index.html`. Desde cualquier sistema puedes abrir directamente `public/index.html`. Solitario y cooperativo en un teclado funcionan sin instalar nada y sin conexión. La pantalla de juego ocupa todo el navegador; **Pantalla** también activa el modo de pantalla completa del navegador.

| Acción | Solitario / en red | Teclado compartido P1 | Teclado compartido P2 |
|---|---|---|---|
| Movimiento | WASD o flechas; configurable | WASD | Flechas |
| Habilidades | 1–4 o clic | 1–4 o clic | 7, 8, 9 y 0 o teclado numérico 1–4 |
| Atajos para ranuras 1 y 2 | Espacio / X | Espacio / X | Mayús derecha / Intro |
| Mejora | 1–3 o clic | 1–3 o clic | Menú compartido |
| Pausa | Esc; solo anfitrión en red | Esc | Esc |

El panel del hangar ocupa el mismo espacio desde que aparece el menú. Tienda, Taquilla, Mejoras, Misiones y Ranking están en una sola fila. Cuenta y Ajustes se abren desde los botones superiores y usan ese mismo panel. Pulsa otra vez el botón de la sección activa o pulsa **Esc** para plegarla. La sala de cooperativo en red conserva su propio diálogo.

El disparo es automático. En cooperativo se comparten experiencia, oleadas y mejoras; la vida y los tiempos de recarga son individuales. Acércate durante dos segundos a un aliado caído para reanimarlo.

## Cooperativo

### Dos equipos en una LAN

1. Instala Node.js 22+ y abre una terminal en esta carpeta.
2. Ejecuta `npm start` (o `node server.js`). No hay que instalar paquetes para jugar en LAN sin cuenta.
3. En el anfitrión, abre `http://localhost:3000` y elige **Cooperativo en red → Red local → Crear sala**.
4. El segundo equipo abre la dirección «En la red local» que imprime la terminal e introduce el código de cinco caracteres.
5. Pulsa **Iniciar partida** en el equipo anfitrión. Mantén su pestaña abierta. No abras puertos del rúter; si el sistema pregunta, limita el permiso a redes privadas de confianza.

### Internet y cuentas (Vercel + Supabase)

1. Crea un proyecto dedicado en Supabase o usa el proyecto **de NEON SURVIVOR**, nunca una base de otro producto. Aplica `supabase/migrations/202612100001_neon_survivor.sql` con las herramientas de migración de Supabase o el editor SQL en el proyecto correcto.
2. Habilita autenticación por correo y contraseña. Para el acceso por nombre de usuario sin correo, sigue primero la guía [Usuarios y soporte](docs/USUARIOS_Y_SOPORTE.md); no desactives la confirmación antes de aplicar la migración y activar el hook. En **Realtime Settings**, deshabilita **Allow public access** solo en el proyecto dedicado para que las salas sean privadas.
3. Aplica las migraciones restantes de `supabase/migrations/` en orden: `202612110001_pilot_upgrades.sql` (mejoras permanentes), `202612110002_recurring_missions.sql` (contratos diarios y semanales) y `202612110003_pilot_suits.sql` (compras y equipamiento por piezas). Hazlo primero en desarrollo.
4. Importa el repositorio en Vercel tras su primer push, o crea una vista previa directa desde los archivos. `vercel.json` compila el sitio con `npm ci` y `npm run build`, y sirve `dist/`. Configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en los entornos correspondientes y vuelve a desplegar. No uses `service_role` ni compartas ninguna credencial privada.
5. Abre el sitio, crea dos cuentas con nombres de usuario distintos y elige **Cooperativo en red → Internet**. El anfitrión comparte el enlace del mismo despliegue y el código de seis caracteres.

Para probar **tu cuenta Supabase en localhost**, copia `.env.example` a `.env.local`, completa las variables públicas, opcionalmente configura `NEON_SUPPORT_FORM_ID` y usa `npm ci`, `npm run build`, `npm start`. No necesitas una cuenta para jugar offline o en LAN. La copia de invitado y el progreso de cuenta son independientes.

**Casual, no competitivo:** el navegador anfitrión simula las partidas. Los rankings online usan estadísticas declaradas por el cliente, con validación de rango, tiempo y duplicados, pero no son una prueba antitrampas. No se publica el correo en la tabla. Para mantener los recursos bajos, las salas son para dos pilotos y las instantáneas de juego están limitadas.

## Progresión, mapa y jefe final

- Consigue neones al terminar la run o reclamar misiones. En **Taquilla** puedes probar en el piloto, comprar y equipar un conjunto entero o combinar casco, peto, botas, visor y estampado. En **Mejoras** ves al piloto equipado y sus estadísticas de inicio antes de comprar mejoras permanentes de vida, daño, velocidad, regeneración, armadura o recarga. El invitado guarda su progreso en el navegador; con cuenta se guarda en Supabase.
- El sector tiene cuatro cuadrantes espaciales sin fin y el color se funde al cruzar los ejes. Los meteoritos y planetas bloquean el paso. Tanto los soles como los agujeros de gusano hacen más daño cerca de su núcleo; estos últimos son espirales azules y no teletransportan. Cada cuadrante tiene un 50 % de probabilidad de contener un satélite y como máximo uno. Para reclamarlo, quédate a su lado durante 2,8 s sin salir del círculo. Al completarlo obtienes XP y hasta 28 HP de curación; el satélite desaparece solo para esa run.
- El reloj del centro mide el tiempo activo **en el mapa principal**: no cuenta pausas, elecciones ni arenas. Las rupturas pueden aparecer por nivel respetando un mínimo de dos minutos, o por tiempo cada 3:05. Si el portal está fuera de cámara, el marcador del borde enseña la dirección y la distancia en metros.
- Si derrotas al jefe de una ruptura, recoge su núcleo de XP y elige las mejoras antes de volver. Si nadie sobrevive, o pasan 90 s sin derrotarlo, el equipo recupera su estado anterior y la run continúa sin el botín de esa ruptura.
- Empiezas con cuatro ranuras vacías. La primera subida de nivel permite elegir una de tres habilidades. Las habilidades equipadas no se sustituyen; al subir de nivel pueden aparecer subidas de rango o mejoras del piloto (como daño o botiquín). Cada habilidad tiene cuatro rangos: los siguientes aumentan la potencia y acortan la recarga, que nunca baja de 2 s. Con la baraja llena las mejoras de habilidad son menos frecuentes, especialmente las de rango alto. El borde azul señala que todos los efectos de esa ranura han llegado al máximo. Una fusión irreversible tras un jefe combina hasta tres efectos en una ranura, conserva sus rangos y deja libre la otra. Las etiquetas «Favorable con…» señalan combinaciones recomendadas.
- En **Misiones** hay dos contratos diarios y dos semanales, además de los objetivos permanentes. Los diarios cambian a las 00:00 UTC y los semanales el lunes a las 00:00 UTC; el día en que termina la run determina a qué periodo suma. Reclama los neones desde el hangar antes del reinicio.
- **La Eternidad** aparece en **20:00**, cambia de fase, invoca minijefes y no puede morir antes de **45:00**. Cuando su núcleo queda expuesto, remátala para ganar la run. Los orbes que obtengas orbitan al piloto aunque se mueva.

Para crear enemigos o dibujar sus sprites a mano, consulta [Guía de enemigos](docs/GUIA_ENEMIGOS.md).

## Estructura

| Ruta | Función |
|---|---|
| `public/index.html` | Menú, diálogos y HUD |
| `public/ui/` | Estilo pixel art, hangar, tienda, misiones y ajustes |
| `public/game/` | Renderizado espacial, colisiones y reglas de juego |
| `public/online/` | Clientes LAN y Supabase |
| `server/` | Servidor LAN y validación de variables públicas |
| `api/config.js` | Configuración pública del despliegue |
| `supabase/migrations/` | Esquema de cuentas, progreso y salas privadas |
| `scripts/` · `tests/` | Compilación y pruebas |
| `files.zip` | Copia original local, intacta y excluida de Git |

Consulta [TESTING.md](TESTING.md) para repetir las pruebas. Git se usa con commits por bloque. El primer push lo hace el propietario del proyecto. Si Git avisa de «dubious ownership» en el disco G:, ejecuta únicamente desde esta carpeta: `git -c "safe.directory=G:/Juegos/NEON SURVIVOR" push -u origin main`.
