# Pruebas de NEON SURVIVOR

## Preparación

Requisitos: **Node.js 22+** y Chrome o Edge para las pruebas de navegador. Desde la raíz:

```powershell
npm ci
npm test
npm run build
npm run test:browser
```

Si PowerShell bloquea `npm.ps1`, usa `npm.cmd` en los mismos comandos. Si el navegador no está en la ruta habitual, indica el ejecutable con `CHROME_PATH`. La prueba de navegador usa un perfil temporal y un servidor en un puerto libre de `127.0.0.1`; no necesita cuentas ni un proyecto Supabase. Ejecuta `npm run test:browser -- --preview` para guardar `preview-menu.png` y `preview-game.png` en el directorio actual.

## Qué cubre cada suite

| Comando o archivo | Cobertura |
| --- | --- |
| [`world.test.cjs`](tests/world.test.cjs) | Cuatro biomas y transiciones, densidad determinista de rocas, salida segura, satélites de un solo uso, captura continua, rareza, atracción y daño de soles y agujeros de gusano. |
| [`gameplay.test.cjs`](tests/gameplay.test.cjs) | Indicador de portal fuera de cámara; victoria con recogida manual de XP, elecciones y fusión; derrota que restaura la run; límites de Espejo Celeste, entrada de La Eternidad al minuto 20 y núcleo vulnerable al minuto 40, daño por piloto, rayos, impacto de meteoros, cobertura en la onda, ecos, progresión de run, ranuras y recargas. |
| [`enemies.test.cjs`](tests/enemies.test.cjs) · [`sprite-art.test.cjs`](tests/sprite-art.test.cjs) | Desbloqueo, patrones, fases y minijefes; sprites, animación, caché y piezas cosméticas. Las pruebas adelantan el reloj al minuto 20 y simulan una victoria inmediata al agotar la vida del jefe: no sustituyen una partida humana para evaluar dificultad. |
| [`locker.test.cjs`](tests/locker.test.cjs) · [`missions.test.cjs`](tests/missions.test.cjs) | Consola integrada, vista previa combinable sin comprar ni equipar, compras y persistencia de invitado, compatibilidad con esquemas anteriores, rotación UTC y recompensas reclamables una vez. La UI de cuenta usa un adaptador simulado. |
| [`config.test.cjs`](tests/config.test.cjs) · [`username.test.cjs`](tests/username.test.cjs) | Configuración publicable, validación de nombre de usuario e ID público de soporte, sin exponer direcciones de destino. |
| [`browser-smoke.cjs`](tests/browser-smoke.cjs) | Consola de tamaño estable, cinco pestañas en una fila, saldo luminoso, Taquilla y Mejoras con desplazamiento propio, paneles sin ventana emergente y ajustes. También comprueba HUD a pantalla completa, barras HP/XP, reloj pixelado, selección de habilidades y cooperativo en el mismo teclado y en dos pestañas por LAN. |

Usa `$env:NEON_UPGRADE_ART_TEST = "1"` y `npm run test:browser` para comprobar los sprites, el indicador de nivel y el borde exclusivo de las mejoras al máximo.

En PowerShell, configura `$env:NEON_ETERNITY_TEST = "1"` antes de `npm run test:browser` para probar las seis parejas, volver sin fusionar, una ranura 2×2, el arma en el HUD y el ranking local. La prueba usa una copia temporal; no cambia el minuto de aparición en producción.

El navegador abre primero el juego real. Después usa una copia temporal que recibe XP de prueba para elegir una habilidad sin depender de cuánto se tarde en subir de nivel. La compilación normal no contiene ese acceso. Para comprobar manualmente el fondo de portada, observa al piloto moverse y activa la preferencia del sistema para reducir el movimiento: el fondo debe quedar estático.

### Temporizador final

La prueba de regresión pasa por 00:30, 19:59 y 20:00 en solitario, cooperativo de teclado, anfitrión LAN y anfitrión online. También reproduce en ambos transportes la recepción de una partida normal y de un estado prematuro de una versión antigua. Hace avanzar el reloj de forma controlada y no crea cuentas ni salas en Supabase. Si alguien conserva una partida antigua abierta, el anfitrión debe recargar y crear una sala nueva.

### Exportar el bestiario

La lámina incluye los 20 sprites actuales de pilotos, enemigos, minijefes y jefes. Sigue la [guía de enemigos](docs/GUIA_ENEMIGOS.md) para añadir o retocar dibujos.

```powershell
$env:NEON_ART_PREVIEW = Join-Path ([IO.Path]::GetTempPath()) 'NEON-SURVIVOR-Bestiario.png'
npm run test:browser
Remove-Item Env:NEON_ART_PREVIEW
```

## PostgreSQL de desarrollo

Aplica en orden todas las migraciones de [`supabase/migrations/`](supabase/migrations/) al proyecto **de desarrollo**. Ejecuta cada archivo con permisos de migración, uno por uno:

- [`supabase-eternity-ranking.sql`](tests/supabase-eternity-ranking.sql): marca personal, empate, ticket consumido, tiempo mínimo y aislamiento.

1. [`supabase-check.sql`](tests/supabase-check.sql) comprueba aislamiento, resultados idempotentes, saldo, mejoras, ranking y membresía de sala.
2. [`supabase-missions.sql`](tests/supabase-missions.sql) comprueba rotación, progreso, caducidad y reclamación de contratos.
3. [`supabase-suits.sql`](tests/supabase-suits.sql) comprueba compras y equipamiento por piezas, conjuntos, estampados y formas; cubre intentos sin saldo, compras duplicadas compatibilidad con los contratos rotatorios y compra del conjunto Nochebuena por exactamente 2.000 neones.

Las pruebas usan usuarios sintéticos en transacciones con `ROLLBACK`. La verificación en PostgreSQL efímero con adaptadores mínimos de autenticación y Realtime comprueba el SQL, no el transporte Realtime de un servicio alojado. No ejecutes estas pruebas sobre producción.

### Cuatro plazas online

- `npm test`: cuatro pilotos en la simulación, entradas separadas por plaza, baja y regreso de un invitado, y la arena final al minuto 20. El adaptador de Realtime simulado comprueba los cuatro retratos y el reparto de desplazamientos.
- `NEON_CREW_PREVIEW=1` con `npm run test:browser`: sala de prueba con 1, 2, 4 y 3 pilotos, a 360 y 1240 px. No se conecta a producción.
- `tests/supabase-crew.sql`: cinco identidades sintéticas; comprueba el rechazo del quinto, acceso al canal solo de miembros, reutilización de plaza, bloqueo al iniciar y cierre. Ejecutar solo en una base de desarrollo con las migraciones aplicadas.
- En Supabase de prueba: entra desde cuatro cuentas, comprueba los retratos equipados, arranca y verifica que cada piloto mueve solo a su personaje. La prueba de navegador independiente sigue cubriendo LAN a dos.

## Aceptación manual online

1. Configura un despliegue de prueba y sigue la [guía de cuentas](docs/USUARIOS_Y_SOPORTE.md). Abre la misma URL en dos perfiles y crea usuarios distintos. Confirma alias, acceso, cierre de sesión y separación de saldos.
2. Crea una sala por **Internet** e introduce el código de seis caracteres desde el segundo perfil. Prueba movimiento, desconexión y regreso; los cuatro huecos empiezan vacíos. Recoge XP y elige una habilidad. Comprueba que cada piloto tiene su propia recarga.
3. Entra por un agujero negro y prueba una victoria y una derrota. Comprueba la recogida del núcleo, la elección de mejora, la fusión si hay habilidades compatibles y el regreso al punto de entrada.
4. Al llegar al minuto 20, confirma que ambos pilotos ven el Espejo Celeste, sus dos pilares y las mismas fases del jefe. Antes del minuto 40 confirma que los impactos cuentan para el ranking pero no la matan. A los 40:00 comprueba que aparece la barra de 4.500.000 PV, que los ataques y Ecos siguen escalando y que agotar su vida termina la partida.
5. Termina una run elegible, comprueba los neones y las tablas, reclama un contrato y compra una mejora, pieza, estampado o forma. Comprueba que probarlos no gasta neones y que la compra no equipa por sí sola. Equipa el traje, vuelve a desplegar y confirma que se ve también en el segundo navegador. Recarga para comprobar persistencia.
6. Con el consentimiento del destinatario, envía una solicitud sintética desde el formulario de soporte en desarrollo. Distingue la aceptación de Formspree de la recepción efectiva en el buzón. Nunca uses contraseñas ni datos reales.

Si falla el alta, revisa el hook, la confirmación de email y las migraciones. Si falla la sala, comprueba que ambos perfiles usan el mismo despliegue, que están conectados, y que funcionan el canal privado y su autorización. No desactives la seguridad para probar.

### Prueba rápida de un despliegue

```powershell
$env:NEON_TEST_URL = 'https://neon-survivor-beta.vercel.app/'
npm run test:browser
Remove-Item Env:NEON_TEST_URL
```

Esta variante comprueba el endpoint de configuración, la portada, el reloj y el movimiento en el despliegue seleccionado. No verifica inicio de sesión, Realtime ni que el despliegue corresponda al último commit.

Para el favicon, abre la página desde `public/index.html` y desde el servidor LAN y confirma el icono en la pestaña. Tras `npm run build`, comprueba que existe `dist/favicon.svg`. Si el navegador muestra el icono antiguo, recarga sin caché o abre una pestaña privada.

## Expedición y mejoras individuales

- `npm test`: Orbe Nova sigue al piloto y también genera pulsos; dos pilotos pueden elegir habilidades diferentes y activarlas con recargas distintas; nave, corrosión de 3 s, arma que reemplaza disparo base, y obstáculos del mapa.
- `npm run test:browser`: guía y acceso desde el juego, pantalla dividida al alejarse y cámara compartida al acercarse, entrada separada de P2, cursor oculto durante la acción, y clic derecho cancelado.
- `tests/supabase-training.sql`: pruebas de Aprendizaje/Imán, costes, orden de compra, selección y permisos con cuentas sintéticas. Aplicar solo en una base desechable.

- [Selector de arma inicial](tests/supabase-primary-weapon.sql): comprueba saldo, compra única, selección gratuita, permisos y separación de cuentas. Ejecutar solo en una base desechable.
- [Autohabilidad](tests/supabase-auto-skill.sql): comprueba saldo, compra única, activación y desactivación gratuitas, permisos y aislamiento. Ejecutar solo en una base desechable.

## Reclutamiento y pilotos especialistas

- `npm test`: identidad visual, siluetas y variantes sin alterar el traje clásico; reclutamiento sin repetidos, saldo exacto y bloqueo de pilotos no reclutados; progreso, equipo y segunda plaza independientes; 24 técnicas, recargas y recompensa por piloto en cooperativo. Incluye la geometría del área segura del HUD.
- `NEON_PILOTS_TEST=1` con `npm run test:browser`: cinta de retratos, avance de izquierda a derecha, piloto premiado alineado bajo la marca central en escritorio y móvil; precio, probabilidades, pilotos bloqueados y progreso independiente tras recargar.
- [`tests/supabase-pilot-roster.sql`](tests/supabase-pilot-roster.sql): aplica primero la migración de pilotos en una base desechable. Comprueba compras atómicas con neones, aislamiento de cuentas, progreso y selección por piloto, ausencia de duplicados y compatibilidad con Explorador.

## Flota y contratos ampliados

- `NEON_PILOTS_TEST=1`: retratos que entran de izquierda a derecha, marca central exacta, selección de colección, acceso separado a Personalizar y persistencia de ambos pilotos.
- `NEON_MISSIONS_TEST=1`: cuatro contratos diarios y cuatro semanales, un solo cobro por objetivo, persistencia y diseño móvil del panel.
- [`tests/supabase-more-contracts.sql`](tests/supabase-more-contracts.sql): con identidades sintéticas en una base desechable, comprueba los nuevos objetivos, los límites de telemetría y que ni retiradas ni reintentos acreditan progreso o premios extra.

## Capturas del README

En cada publicación, comprueba la galería contra la versión que se va a publicar. Vuelve a capturar en Chrome todas las vistas afectadas (y la galería general al actualizar el aspecto o el HUD), incluye móvil donde influya el diseño y sustituye los WebP de `docs/media/actual/` en el mismo commit. No uses cuentas ni partidas reales en las capturas de documentación.

- `NEON_DOCS_DIR` apuntando a una carpeta y `npm run test:browser` captura portada, móvil, ranking, mejoras, exclusiones, misiones, ajustes, cuenta y el editor de Explorador.
- `NEON_PILOTS_TEST=1` y `NEON_PILOTS_PREVIEW` como prefijo generan capturas de cinta, resultados de lote y colección/editor en escritorio y móvil. La prueba comprueba nuevos pilotos, repetidos, devoluciones, saldo y movimientos de la cinta.
- Usa las variantes `NEON_FLIGHT_TEST`, `NEON_STELLAR_TEST` y `NEON_ETERNITY_TEST` para validar escenas de juego, y vuelve a tomar las capturas de encuentros en partidas de prueba controladas si cambia su arte o la telemetría.

## Incursión y escoltas de abordaje

- `NEON_BATTLE_COVER_TEST=1`: portada animada en Chrome, 390/1440 px y fotograma fijo con movimiento reducido. `NEON_BATTLE_COVER_SHOT` guarda las dos capturas.
- `NEON_SKILL_LOADOUT_TEST=1`: selección por iconos y teclado, habilidades propias de Explorador, exclusiones y armas. `NEON_WEAPON_SHOT` guarda el nuevo selector.
- `NEON_WAVE_RIFT_TEST=1`: aviso a 10:00, tres jefes junto a una oleada activa, botín y aplicación única. `NEON_WAVE_RIFT_SHOT` guarda aviso, combate y botín. El reloj acelerado vive solo en la copia temporal de la prueba.
- `npm test`: los siete subjefes, su reparto por naves, los límites de escoltas y el arma original por cada abordaje; fases y ataques de la grieta.
- `tests/supabase-explorer-starters.sql`: las ocho habilidades adicionales del Explorador se equipan por ambas rutas de la API; exclusiones, duplicados y habilidades ajenas se rechazan. Ejecutar solo en una base desechable.

## Formas y estampados de los cinco pilotos

- `npm test`: nuevas siluetas, motivos de armadura, catalogación por piloto y miniaturas de la Taquilla.
- `NEON_PILOTS_TEST=1`: prueba y equipamiento independiente, persistencia, forma, estampado y colores por pieza en Chrome.
- `NEON_PILOT_ATLAS_DIR`: exporta `taquilla.webp` y `formas-y-estampados.webp` desde el [generador de láminas](docs/media/render-atlas.html). Sustituye ambas imágenes del README cuando cambie el arte.
- `tests/supabase-pilot-shapes.sql`: comprueba precios, propiedad, compatibilidad del catálogo y persistencia de las formas nuevas. Aplicar solo a una base de desarrollo desechable.

## Paletas de armadura y atuendos de cuenta

- `NEON_UNIVERSAL_OUTFIT_TEST=1`: prueba previa sin coste, compra única de Nochebuena, bloqueo de Horizonte Oscuro antes del trofeo, equipamiento por piloto, restauración de piezas, persistencia y vuelo cooperativo en Chrome. `NEON_UNIVERSAL_OUTFIT_SHOT` guarda las capturas.
- `NEON_PILOT_ATLAS_DIR`: exporta también `paletas-y-atuendos.webp` desde los renderizadores.

### Reanudación de partidas

`NEON_RESUME_TEST=1` comprueba en Chrome que la última retirada se restaura una sola vez en el mismo navegador, conserva la telemetría y no vuelve a ofrecer reanudar tras una segunda retirada. Una partida posterior sí puede reanudarse; la prueba incluye teclado compartido dentro de TON 618.

### Tienda de cosméticos

Con `NEON_COSMETIC_SHOP_TEST=1`, el navegador comprueba los cinco retratos destacados, las muestras y el diseño móvil, la compra y el equipamiento por separado, los colores exclusivos de conjunto y la persistencia de los atuendos por piloto. `NEON_COSMETIC_SHOP_SHOT` guarda las capturas con el prefijo indicado. `tests/supabase-hero-outfits.sql` verifica el coste en neones, la propiedad por cuenta y los permisos de equipamiento para los cinco pilotos.

### Tamaño visual y accesorios de piloto

`NEON_VISUAL_SCALE_TEST=1` comprueba en Chrome que la escala de piloto aumenta sin alterar su radio de colisión, el martillo y el repulsor se reservan a sus atuendos y los astros y jefes se dibujan en escritorio y móvil. `NEON_VISUAL_SCALE_SHOT` permite guardar capturas con un prefijo. Las pruebas de mundo cubren las colisiones, el límite de captura visible, la escala de los objetos y el modo gráfico bajo.

### HUD de vuelo y experiencia
La prueba del navegador comprueba barras, iconos, daño y regeneración en PV/s, porcentajes y distancia al reloj a 390 px con la vista previa activada (`NEON_VITALS_PREVIEW`). Los tests de XP verifican el primer salto de 10 XP, los 100 primeros umbrales redondeados, el cambio de 1/10 a 1/125 al nivel 50 y las 102.967 XP hasta el nivel 100 y el excedente por piloto en cooperativo.

Con `NEON_ENEMY_HEALTH_TEST=1`, Chrome comprueba que un dron de 3 PV sin daños no tiene barra, que aparece tras un golpe de 2,2 PV, que la XP azul queda separada del reloj en móvil y que la puntuación se lee como 1.123.456 PTS. `NEON_ENEMY_HEALTH_SHOT` guarda vistas de escritorio y móvil.

Con `NEON_CELESTIAL_ART_TEST=1`, Chrome dibuja el agujero de gusano, el sol y el satélite en recogida. Las pruebas del mundo también comprueban que no se dibujan círculos de alcance, que no cambian los radios de interacción y que el satélite conserva su medidor lineal.

Con `NEON_CARTOGRAPHER_TEST=1`, Chrome comprueba la activación del cartógrafo, la lectura del rumbo y la distancia, y que no concede botín. Los tests del mundo verifican un cartógrafo por semilla, la alternativa si el destino está despejado y la persistencia de la ruta para la tripulación al guardar y restaurar.

Con `NEON_GALAXY_ATLAS_TEST=1`, Chrome verifica la navegación por galaxias, los cuatro sectores dibujados por el motor, el bloqueo de Andrómeda y el despegue real en Vía Láctea. `NEON_GALAXY_ATLAS_SHOT` guarda las capturas del selector y Mapas en escritorio y móvil.

## Andrómeda

```powershell
$env:NEON_ANDROMEDA_TEST='1'
npm.cmd run test:browser
```

Comprueba que el modo de prueba solo se habilita localmente, que arranca Mar de Cristal con su arma y enemigos, y que los cuatro biomas y el Prisma se renderizan en partida. La prueba acelera el reloj para verificar la llegada y la derrota de los jefes por el flujo real del motor, que Andrómeda se desbloquea al vencer a La Eternidad y que vencer en la previa no desbloquea a Refractor. No mide la dificultad de una partida completa a tiempo real. Usa `NEON_ANDROMEDA_SHOT` como prefijo opcional para guardar capturas reales.

Para comprobar la frontera en vuelo, añade `NEON_ANDROMEDA_CROSS_SHOT` como prefijo de capturas a la prueba anterior. Para capturar los ataques de enemigos, minijefes y las tres fases del Prisma, ejecuta `npm run test:browser` con `NEON_ANDROMEDA_COMBAT_SHOT` apuntando al prefijo y sin `NEON_ANDROMEDA_TEST`. Los ajustes de escena se inyectan solo en la copia temporal de Chrome.

Para comprobar los objetos desde el juego, ejecuta `npm run test:browser` con `NEON_ANDROMEDA_OBJECT_TEST=1`; `NEON_ANDROMEDA_OBJECT_SHOT` permite guardar capturas. Verifica los cinco objetos, el frenado y daño del gas y el salto enlazado.

## Cinco expediciones galácticas

`npm run build:expeditions` regenera el registro del navegador a partir del contenido de `data/expeditions/*.json`. `npm run build` comprueba que las cinco definiciones, sus sprites y el archivo generado coinciden. Las pruebas unitarias/integración cubren cada catálogo, biomas, encuentros, armas, portal, progresión, aislamiento de la previa y campaña local cooperativa.

Para capturas de Chrome con una instancia y perfil aislados (PowerShell):

```powershell
$env:NEON_EXPEDITION_TEST='1'
$env:NEON_EXPEDITION_SHOT_DIR="$PWD\docs\media\expediciones\partida"
npm run test:browser
```

La prueba usa exclusivamente la copia temporal del juego, fuerza escenas de vuelo, arenas, abordajes y portales, y comprueba que el modo previa no concede progreso ni recompensas. No expone comandos de prueba en producción. Las imágenes de los bestiarios se regeneran con `python scripts/render-expedition-atlas.py` y los mapas nativos con `python scripts/compose-expedition-maps.py` (Pillow y PyMuPDF instalados). Los mapas y bestiarios son vistas del arte/motor, no capturas de partida en Chrome.

Las capturas de las cinco expediciones deben contener coordenadas válidas y se guardan en `docs/media/expediciones/partida`. Las verificaciones de escena ocultan el aviso transitorio salvo en la escena del portal, para que se vea el sprite completo.
