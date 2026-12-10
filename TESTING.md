# Pruebas de NEON SURVIVOR

## Preparación

Node.js 22+ y Chrome/Edge. En Windows, usa `npm.cmd` si PowerShell bloquea `npm.ps1`. Desde la raíz:

```powershell
npm ci
npm test
npm run build
npm run test:browser
```

`npm run test:browser -- --preview` crea capturas locales de menú y juego. Define `CHROME_PATH` si Chromium no está en la ruta habitual. El servidor de prueba escucha solo en el equipo y sale al final.

### Qué comprueban las pruebas

- Terreno espacial determinista, zona inicial segura y colisión con meteoritos/planetas.
- Derrota de agujero negro sin perder la run; victoria, fusión, órbitas ligadas al jugador y retorno de los dos pilotos.
- Oleadas sin límite fijo; la run no acaba al pasar la oleada 5.
- Configuración no expone claves privadas; arranque y API de salud de la versión alojada.
- Navegador: juego ocupa el viewport, render procedural y avance a coordenadas negativas. Controles de los dos pilotos desde el mismo teclado. Partida en red con tercero rechazado, reloj sincronizado, inputs y Nova separada, salida y reconexión.
- Hangar: las pruebas en Chrome comprueban moneda, misiones, aspecto Vacío, ambas tablas y persistencia de ajustes. La prueba de interfaz de cuenta con adaptador simulado confirma que el saldo de invitado no se modifica al comprar como usuario.

## PostgreSQL de desarrollo

La migración y el archivo `tests/supabase-check.sql` se probaron en PostgreSQL efímero con adaptadores mínimos de autenticación y Realtime. Para repetirlo en un proyecto Supabase de **desarrollo** ya migrado, ejecuta las consultas de ese archivo con permisos de migración. Usa usuarios sintéticos y termina en `ROLLBACK`. Las verificaciones cubren aislamiento, duplicados, economía, misiones, rankings y dos miembros autorizados por sala. Esto no sustituye la comprobación de una conexión Realtime real.

## Prueba manual de aceptación online

1. Abre el mismo preview en dos perfiles de navegador diferentes. Crea dos nombres de usuario de prueba e inicia sesión. Confirma alias, cierre de sesión y que uno no ve el hangar del otro.
2. Crea una sala por Internet, entra con el código de seis caracteres desde el segundo perfil e inicia. Prueba movimiento, Nova, caída y reanimación en ambos equipos.
3. Entra por el agujero negro y prueba una victoria y una derrota. Comprueba el traslado, la cuenta atrás de la arena, las recompensas y la vuelta a la posición de entrada.
4. Termina una run elegible, comprueba los neones y las tablas, reclama una misión y compra un aspecto o una mejora. Recarga para comprobar persistencia.
5. Si falla el alta, comprueba que el hook esté activo y que el proyecto de prueba permita alta sin confirmar correo. Si falla la sala, comprueba configuración pública, migración, canal privado y autorización Realtime. No desactives la seguridad para probar.

**Estado:** se verificaron los modos locales, la migración en PostgreSQL efímero y la UI de cuenta con un adaptador simulado. La prueba completa del servicio alojado requiere un proyecto independiente de Supabase accesible.

### Prueba de la versión alojada

`$env:NEON_TEST_URL='https://neon-survivor-beta.vercel.app/'; npm run test:browser` comprueba el endpoint de configuración, la portada, el reloj y el movimiento en el despliegue. Esta prueba no inicia sesión ni valida por sí sola el modo por Internet.
