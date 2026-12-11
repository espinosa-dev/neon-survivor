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

- Mundo determinista: cuatro cuadrantes, aparición del 50 % y como máximo un satélite por cuadrante, cuenta de captura continua, y daño por proximidad de soles y agujeros de gusano.
- Rupturas: marcador fuera de cámara, vuelta sin perder la run al caer, y regreso solo después del núcleo de XP y las elecciones al vencer.
- Habilidades: inicio sin equipar, adquisición sin reemplazo, cuatro rangos, opciones ponderadas, recarga mínima de 2 s y fusión irreversible con hasta tres efectos conservando sus niveles. Los orbes siguen al piloto en movimiento.
- Oleadas sin límite fijo; jefe a los 20:00, invocación de minijefes y bloqueo hasta 45:00. El test adelanta el reloj; no sustituye una sesión humana de 45 minutos para afinar la dificultad.
- Chrome: viewport completo, barras HP/XP, reloj pixelado y arranque con huecos vacíos. Una copia temporal del juego recibe XP de prueba para comprobar la elección y activación en solitario, teclado compartido y LAN (la compilación del juego no tiene ese acceso). También se comprueban sala, reloj, reconexión y cierre.
- Hangar: animación y movimiento reducido, paneles, color equipado, compras, moneda, ranking y sonido persistente. El progreso de cuenta se verifica con adaptador simulado.

Para exportar la lámina del bestiario (20 sprites), ejecuta desde PowerShell:

```powershell
$env:NEON_ART_PREVIEW = Join-Path ([IO.Path]::GetTempPath()) 'NEON-SURVIVOR-Bestiario.png'
npm run test:browser
Remove-Item Env:NEON_ART_PREVIEW
```

Se prueba la silueta y la paleta de cada sprite, la animación del piloto y la reutilización de las imágenes ya rasterizadas.


## PostgreSQL de desarrollo

La migración y el archivo `tests/supabase-check.sql` se probaron en PostgreSQL efímero con adaptadores mínimos de autenticación y Realtime. Para repetirlo en un proyecto Supabase de **desarrollo** ya migrado, ejecuta las consultas de ese archivo con permisos de migración. Usa usuarios sintéticos y termina en `ROLLBACK`. Las verificaciones cubren aislamiento, duplicados, economía, nuevas mejoras permanentes, misiones, rankings y dos miembros autorizados por sala. Esto no sustituye la comprobación de una conexión Realtime real.

## Prueba manual de aceptación online

Aplica en orden todas las migraciones de `supabase/migrations/` en el proyecto de prueba antes de abrir el preview. Ejecuta las comprobaciones SQL `supabase-check.sql`, `supabase-missions.sql` y `supabase-suits.sql` en desarrollo, no en producción.

1. Abre el mismo preview en dos perfiles de navegador diferentes. Crea dos nombres de usuario de prueba e inicia sesión. Confirma alias, cierre de sesión y que uno no ve el hangar del otro.
2. Crea una sala por Internet, entra con el código de seis caracteres desde el segundo perfil e inicia. Prueba movimiento, confirma las cuatro ranuras vacías y recoge XP para adquirir la primera habilidad. Comprueba caída, reanimación y recargas independientes en cada equipo.
3. Entra por el agujero negro y prueba una victoria y una derrota. Comprueba el traslado, la cuenta atrás, núcleo de XP, mejoras y fusión y la vuelta a la posición de entrada.
4. Termina una run elegible, comprueba neones y tablas, reclama un contrato diario o semanal y compra un conjunto, una pieza o un estampado. Equipa la combinación y comprueba el aspecto en la siguiente run y en el otro cliente. Recarga para comprobar persistencia.
5. Si falla el alta, comprueba que el hook esté activo y que el proyecto de prueba permita alta sin confirmar correo. Si falla la sala, comprueba configuración pública, migración, canal privado y autorización Realtime. No desactives la seguridad para probar.

**Estado:** se verificaron los modos locales, la migración en PostgreSQL efímero y la UI de cuenta con un adaptador simulado. La prueba completa del servicio alojado requiere un proyecto independiente de Supabase accesible.

### Prueba de la versión alojada

`$env:NEON_TEST_URL='https://neon-survivor-beta.vercel.app/'; npm run test:browser` comprueba el endpoint de configuración, la portada, el reloj y el movimiento en el despliegue. Esta prueba no inicia sesión ni valida por sí sola el modo por Internet.
