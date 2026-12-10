# NEON SURVIVOR · 3.0

Arcade de supervivencia espacial en pixel art. Explora un mapa sin bordes, esquiva meteoritos y planetas, y resiste oleadas cada vez más intensas. El hangar tiene tienda, misiones, ajustes y clasificaciones independientes de tiempo y puntuación.

## Empezar

Windows: abre `index.html`. Desde cualquier sistema puedes abrir directamente `public/index.html`. Solitario y cooperativo en un teclado funcionan sin instalar nada y sin conexión. La pantalla de juego ocupa todo el navegador; **Pantalla** también activa el modo de pantalla completa del navegador.

| Acción | Solitario / en red | Teclado compartido P1 | Teclado compartido P2 |
|---|---|---|---|
| Movimiento | WASD o flechas; configurable | WASD | Flechas |
| Impulso | Espacio | Espacio | Mayús derecha |
| Nova | X | X | Intro |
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
2. Habilita autenticación por correo y contraseña. Usa confirmación de correo y configura **Site URL** y **Redirect URLs** con el origen real de Vercel. Para dos cuentas de prueba considera el límite de correos de Supabase o el SMTP configurado en ese proyecto. En **Realtime Settings**, deshabilita **Allow public access** solo en el proyecto dedicado para que las salas sean privadas.
3. Importa el repositorio en Vercel tras su primer push, o crea una vista previa directa desde los archivos. `vercel.json` compila el sitio con `npm ci` y `npm run build`, y sirve `dist/`. Configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en los entornos correspondientes y vuelve a desplegar. No uses `service_role` ni compartas ninguna credencial privada.
4. Abre el sitio, crea dos cuentas con alias y correos distintos y elige **Cooperativo en red → Internet**. El anfitrión comparte el enlace del mismo despliegue y el código de seis caracteres.

Para probar **tu cuenta Supabase en localhost**, copia `.env.example` a `.env.local`, completa las variables públicas, autoriza `http://localhost:3000/` como redirección de desarrollo y usa `npm ci`, `npm run build`, `npm start`. No necesitas una cuenta para jugar offline o en LAN. La copia de invitado y el progreso de cuenta son independientes.

**Casual, no competitivo:** el navegador anfitrión simula las partidas. Los rankings online usan estadísticas declaradas por el cliente, con validación de rango, tiempo y duplicados, pero no son una prueba antitrampas. No se publica el correo en la tabla. Para mantener los recursos bajos, las salas son para dos pilotos y las instantáneas de juego están limitadas.

## Progresión y agujeros negros

- Consigue neones al terminar: `min(250, ⌊segundos/8⌋ + ⌊bajas/4⌋ + rupturas×30)`. Reclama otros neones o el aspecto Vacío en Misiones. Los aspectos son cosméticos; las mejoras iniciales de vida, daño y velocidad tienen cinco niveles.
- La primera ruptura aparece tras 48 s en el mapa principal o al nivel 4. El HUD indica su dirección y distancia. Al entrar, todo el equipo pasa a una arena con un solo jefe. Superarlo permite elegir un poder o una fusión antes de volver. Si nadie sobrevive o vence el límite de la arena, vuelves al estado anterior sin recompensa de esa ruptura y la run sigue.
- El reloj del centro mide tiempo de simulación activa, incluida la arena, sin pausas ni menús de mejoras. La velocidad y el daño iniciales son independientes para cada piloto; los orbes siguen la posición de quien los tiene.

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
