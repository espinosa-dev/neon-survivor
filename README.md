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
3. Aplica también `supabase/migrations/202612110001_pilot_upgrades.sql` antes de publicar la versión nueva, para habilitar regeneración, armadura y recarga en Taquilla con cuenta.
4. Importa el repositorio en Vercel tras su primer push, o crea una vista previa directa desde los archivos. `vercel.json` compila el sitio con `npm ci` y `npm run build`, y sirve `dist/`. Configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en los entornos correspondientes y vuelve a desplegar. No uses `service_role` ni compartas ninguna credencial privada.
5. Abre el sitio, crea dos cuentas con nombres de usuario distintos y elige **Cooperativo en red → Internet**. El anfitrión comparte el enlace del mismo despliegue y el código de seis caracteres.

Para probar **tu cuenta Supabase en localhost**, copia `.env.example` a `.env.local`, completa las variables públicas, opcionalmente configura `NEON_SUPPORT_FORM_ID` y usa `npm ci`, `npm run build`, `npm start`. No necesitas una cuenta para jugar offline o en LAN. La copia de invitado y el progreso de cuenta son independientes.

**Casual, no competitivo:** el navegador anfitrión simula las partidas. Los rankings online usan estadísticas declaradas por el cliente, con validación de rango, tiempo y duplicados, pero no son una prueba antitrampas. No se publica el correo en la tabla. Para mantener los recursos bajos, las salas son para dos pilotos y las instantáneas de juego están limitadas.

## Progresión, mapa y jefe final

- Consigue neones al terminar la run o reclamar misiones. En **Taquilla · Piloto** puedes equipar colores desbloqueados y comprar cinco niveles de vida, daño, velocidad, regeneración, armadura y recarga de habilidades. Se aplican al comenzar cada run. Invitado guarda sus compras en este navegador; con cuenta se guardan en la nube y las mejoras nuevas requieren la migración.
- El sector tiene cuatro cuadrantes espaciales sin fin y el color se funde al cruzar los ejes. Los meteoritos y planetas bloquean el paso; el campo térmico de un sol te daña cuanto más te acercas a su núcleo. Para reclamar un satélite, quédate a su lado durante 2,8 s sin salir del círculo. Al completarlo obtienes XP y hasta 28 HP de curación; el satélite desaparece solo para esa run.
- El reloj del centro mide el tiempo activo **en el mapa principal**: no cuenta pausas, elecciones ni arenas. Las rupturas pueden aparecer por nivel respetando un mínimo de dos minutos, o por tiempo cada 3:05. El marcador del borde indica por dónde ir si el portal está fuera de cámara.
- Si derrotas al jefe de una ruptura, recoge su núcleo de XP y elige las mejoras antes de volver. Si nadie sobrevive, o pasan 90 s sin derrotarlo, el equipo recupera su estado anterior y la run continúa sin el botín de esa ruptura.
- Empiezas con Impulso, Nova, Enjambre y Nanocura. Al subir de nivel puedes reemplazar habilidades de una ranura aún no fusionada. El botín de una ruptura permite unir dos ranuras compatibles; el resultado conserva todos sus efectos, con un máximo de tres. La segunda ranura se vacía y la operación no se puede deshacer dentro de esa run. El color de cada cuadro vuelve de abajo arriba durante la recarga.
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
