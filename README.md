# NEON SURVIVOR

<img src="public/favicon.svg" width="92" height="92" alt="Casco azul del piloto de NEON SURVIVOR">

Arcade de supervivencia espacial en pixel art. Sobrevive a las oleadas, equipa tu piloto y cruza agujeros negros para conseguir recompensas y fusionar habilidades. Juega solo, con otra persona en el mismo teclado o en una sala privada de dos pilotos por LAN o de hasta cuatro por Internet.

## Jugar

Consulta [¿Cómo jugar?](https://neon-survivor-beta.vercel.app/como-jugar.html) para ver el teclado ilustrado, o abre [`index.html`](index.html) desde la raíz o directamente [`public/index.html`](public/index.html). **Solitario** y **Cooperativo · Mismo teclado** no necesitan instalación, cuenta ni conexión. Para LAN e Internet, sigue los pasos de [Cooperativo en red](#cooperativo-en-red).

El campo de juego ocupa la ventana completa. El botón de pantalla completa durante la partida, o **Ajustes → Audio y vídeo → Modo pantalla completa**, permite ocultar también la interfaz del navegador si este lo admite. La pestaña usa un [favicon SVG del juego](public/favicon.svg), incluido en la compilación.

## Galería

![La Eternidad emite una onda expansiva con dos pilares que proyectan zonas seguras. Abajo se ven Cometa y los cuatro iconos de una habilidad fusionada.](docs/media/espejo-resistencia.png)

*Espejo Celeste: onda expansiva, Cobertura, Cometa equipada y una fusión 2×2. Captura de una partida de prueba.*

### Bestiario del Vacío

[![Lámina de NEON SURVIVOR con sus 9 enemigos, 3 minijefes y 3 jefes grandes.](docs/media/bestiario.webp)](docs/media/bestiario.webp)

**Jefes:** Guardián del Horizonte, Núcleo del Vacío y La Eternidad. **Minijefes:** Heraldo, Segador y Oráculo. **Enemigos:** Dron, Corredor, Tanque, Tirador, Divisor, Cargador, Francotirador, Sanguijuela y Centinela.

### Trajes y personalización

[![Lámina de la Taquilla: cinco trajes, cuatro formas, ocho estampados y seis colores para mezclar por pieza.](docs/media/taquilla.webp)](docs/media/taquilla.webp)

Prueba sin gastar: mezcla el color de **casco, peto, botas y visor**, añade un estampado y cambia la silueta. Empieza con **Explorador** o desbloquea con neones **Brasa**, **Ion**, **Vacío** o el especial **Nochebuena** (gorro, abeto y visor verde menta). Las piezas cambian el aspecto, no las estadísticas.

Formas: Original, Aerofilo, Bastión y Espectro. Estampados: Liso, Franja solar, Circuito, Constelación, Doble destello, Galones, Nebulosa y Zona de riesgo. Colores por pieza: Explorador, Brasa, Ion, Vacío, Aurora y Eclipse.

Abre [la fuente de las láminas](docs/media/render-atlas.html) en tu navegador para regenerarlas con los sprites del juego.

## Cómo se juega

### Hangar

El mapa animado de fondo muestra al piloto con su traje equipado. A la derecha está la consola del hangar: **Tienda**, **Taquilla**, **Mejoras**, **Misiones** y **Ranking** en una sola fila. **Cuenta** y **Ajustes** también abren su contenido dentro del mismo recuadro. Pulsa de nuevo la sección activa o pulsa **Esc** para plegarla. La sala de cooperativo en red sí tiene un diálogo propio.

| Módulo | Qué encontrarás |
| --- | --- |
| Tienda | Conjuntos y acceso a la taquilla para probártelos. El especial **Nochebuena** se desbloquea por **2.000 neones**. El saldo global de neones se ve arriba junto a la cuenta. |
| Taquilla | Prueba el traje en la vista previa sin comprar ni equipar. Mezcla colores de casco, peto, botas y visor con un estampado y una forma del traje. Los cambios se acumulan en la vista previa; desbloquea con neones y equipa por separado. El traje original viene incluido. El piloto y los selectores quedan visibles mientras desplazas el catálogo. |
| Mejoras | Consulta el piloto equipado y compra mejoras permanentes. Debajo de las habilidades iniciales puedes desbloquear «Elegir arma principal» por 10.000 neones. También puedes desbloquear «Autohabilidad» por 3.000 neones para lanzar las habilidades al terminar la recarga. Equipamiento e interruptor se aplican a la siguiente partida; cambiar después es gratis. |
| Misiones | Solo contratos diarios y semanales. Reclama los neones desde el hangar. Los premios de antiguas misiones permanecen en el perfil. |
| Ranking | Clasificaciones por partida: un piloto puede ocupar varias posiciones. |
| Partidas | Registro privado de las 10 últimas partidas con daño, tiempo, neones y resultado. |
| Ajustes | Controles, sonido, calidad gráfica, vibración de cámara y pantalla completa. |

### Habilidades y armas en píxeles

![Atlas pixel art original de doce habilidades y cinco armas, incluido el Pulsador de serie](docs/media/iconos-pixel.png)

Hay **20 habilidades activas**, todas con cuatro rangos. Estas ocho nuevas se consiguen al subir de nivel durante una partida:

| Habilidad | Efecto |
| --- | --- |
| Corte solar | Barre un cono de plasma frente al piloto. |
| Impacto astral | Golpea una zona alrededor del objetivo; el centro hace más daño. |
| Espejo fotónico | Da un escudo breve y devuelve proyectiles al enemigo. |
| Baliza vital | Cura al piloto y a aliados vivos cercanos; no reanima. |
| Pulso inhibidor | Interrumpe ataques en preparación y ralentiza a enemigos comunes. |
| Cruz sideral | Dispara simultáneamente en cuatro direcciones. |
| Relé de recarga | Acorta la recarga de las otras ranuras y adelanta el próximo disparo. |
| Arpón de plasma | Daña y atrae a un enemigo; no mueve a los jefes. |

**Eliminar una habilidad** aparece entre las mejoras y permite liberar hasta dos ranuras por piloto y partida. Puedes volver atrás sin gastar un retiro. Quitar una ranura fusionada elimina todos sus efectos y rangos.

Las armas de abordaje aparecen a la izquierda de las habilidades cuando se equipan. El disparo básico no ocupa una casilla. Los proyectiles de enemigos y jefes se distinguen por su forma y sus avisos en el suelo. Las mejoras de partida también tienen sprites propios; solo las cartas que llevan una habilidad al nivel máximo usan un contorno dorado.

![Menú de combate: Vórtice al nivel máximo con borde dorado, e Imán de Datos y Cañón Pesado con sprites propios](docs/media/mejoras-pixel.png)

## Controles

| Acción | Solitario / en red | Mismo teclado · P1 | Mismo teclado · P2 |
| --- | --- | --- | --- |
| Moverse | WASD o flechas; configurable | WASD | Flechas |
| Activar habilidad equipada | 1–4 o clic en la ranura | 1–4 o clic en la ranura | 7, 8, 9, 0 o teclado numérico 1–4 |
| Atajos para ranuras 1 y 2 | Espacio / X | Espacio / X | Mayús derecha / Intro |
| Elegir mejora | 1–3 o clic | 1–3 o clic | Menú compartido |
| Pausa | Esc; solo el anfitrión en red | Esc | Esc |

El disparo es automático. En cooperativo se comparte la XP base y el avance de las oleadas. Cada piloto tiene su propio nivel, habilidades, vida y recargas; las elecciones se muestran por turno. En el mismo teclado la vista se divide al separarse y se vuelve a unir al acercarse. Acércate unos dos segundos a un aliado caído para reanimarlo.

### Progresión y objetivos de una run

- **Supervivencia.** El mapa sin bordes se divide en cuatro biomas cuyo color se funde al cruzar los ejes. Los meteoritos y planetas bloquean el paso; los escasos soles y agujeros de gusano atraen al piloto si entra en su halo y hacen más daño cerca del núcleo. Los agujeros de gusano no teletransportan. Hay un 50 % de probabilidad de encontrar un satélite por cuadrante, como máximo uno. Quédate dentro de su círculo 2,8 s seguidos para conseguir XP y hasta 28 HP de curación. Si te alejas, el progreso se reinicia; una vez reclamado desaparece para esa run.
- **Habilidades.** Empiezas con cuatro ranuras. Las dos primeras pueden llevar una habilidad inicial si las desbloqueas por 3.000 y 6.000 neones y las eliges desde Mejoras. Aprendizaje aumenta la XP y el Imán mejora su recogida. Las primeras cuatro subidas permiten completar el equipo y, después, aparecen cartas de habilidad en niveles alternos. Cada elección incluye al menos dos mejoras pasivas o de arma y como máximo una habilidad. Disparo múltiple, munición perforante y aceleración de proyectiles se ganan durante la partida. Derrotar enemigos da XP directa además de los cristales. No puedes reemplazar una habilidad directamente: puedes subirla de rango, fusionarla o liberar su ranura con uno de los dos retiros. Cada habilidad puede alcanzar el rango 4; el gris de la ranura muestra la recarga y el borde azul indica que todos sus efectos están al máximo. Una recarga nunca baja de 2 s. Los orbes orbitan al piloto también en movimiento.
- **Mejoras de partida.** Necesitas menos XP para subir. Daño, vida máxima, velocidad, regeneración, imán, recarga, cadencia, armadura y ganancia de XP se pueden mejorar repetidamente, pero solo en la run actual. Las mejoras usan las estadísticas iniciales del piloto como base. Cada Casco Reforzado reduce un 8 % del daño que todavía te llegaba; la protección acumulada nunca da inmunidad.
- **Rupturas.** El reloj cuenta tiempo activo en el mapa principal y el combate final, no pausas, elecciones ni arenas de agujero negro. Puede aparecer un portal por el temporizador de 3:05 o antes si alcanzas el nivel requerido, respetando al menos dos minutos entre apariciones. Si queda fuera de cámara, verás una flecha con su distancia. En la arena tienes 90 s para derrotar al jefe: recoge su núcleo de XP, elige tus mejoras y vuelve al punto de entrada. Si tienes al menos dos ranuras compatibles, elige tú qué pareja fusionar. La fusión irreversible conserva sus rangos, libera una ranura y combina hasta cuatro efectos, visibles en una cuadrícula 2×2. Si no vences a tiempo o cae todo el equipo, vuelves al mapa sin el botín y la run continúa.
- **TON 618.** Su gravedad arrastra a pilotos y enemigos. Si cruzas el horizonte, el equipo entra en un duelo contra La Oscuridad: esquiva los grilletes, los filos y la marea negra. Solo derrotándola vuelves al mapa. Si caéis todos, termina la partida.
- **Telemetría.** Debajo de HP y XP puedes ver el daño del arma, regeneración, armadura, cadencia, velocidad, recarga, ganancia de XP y multidisparo. La pausa añade daño infligido y recibido, tiempo, daño a La Eternidad y el resto de datos del vuelo. Partidas guarda las 10 más recientes y muestra el minuto de victoria sobre La Eternidad cuando la derrotas.
- **Retirada.** Desde la pausa se pueden consultar las estadísticas y abandonar. Conservas la mitad de los neones redondeada hacia abajo, pero la partida no suma al ranking ni a los contratos.
- **La Eternidad.** A los **20:00** entras en el **Espejo Celeste**. Hasta el **40:00** el jefe es invulnerable, pero tus impactos cuentan para el ranking. A los 40 minutos se abre su núcleo: tiene **4.500.000 PV** y recibe daño ×100 mientras está expuesto. El ranking sigue usando daño base, sin multiplicador ni exceso del golpe final. El enfurecimiento acelera y refuerza sus ataques antes y después de abrirse el núcleo; los Ecos llegan cada vez más rápido y su límite simultáneo sube poco a poco. El daño a los Ecos no suma al récord. La Matriz del Eco despliega perseguidores y el Forjador del Vacío trae tiradores, con marcas antes de que aparezcan. Sal de los círculos de salto y de meteoros, esquiva el rayo que gira y busca la sombra de un pilar cuando anuncie la onda expansiva: ni el impulso ni el escudo te permiten esquivarla sin cobertura.
- **Neones y contratos.** Ganas neones por tiempo, bajas, rupturas y por alcanzar los minutos 5, 10, 15 y 20. Llegar a La Eternidad ya vale al menos 1.400 neones y su daño no afecta al premio. Las oleadas normales aumentan la presión casi hasta el minuto 20; las arenas especiales conservan sus propios ataques. Hay dos contratos diarios y dos semanales activos: los diarios se renuevan a las 00:00 UTC y los semanales el lunes a las 00:00 UTC. El momento en que termina la run determina a qué periodo suma. Reclama antes de que caduquen. El progreso de invitado se queda en el navegador; el de una cuenta se guarda en Supabase y no se mezcla con el de invitado.

## Expediciones y armamento

Sal del área inicial para descubrir naves a la deriva. Entra por el centro de una nave para abordar y derrota a su jefe antes de que expire el encuentro. Los círculos marcan el punto de impacto, las líneas anticipan rayos y los abanicos y coronas dejan huecos por los que esquivar. El **Rayo Corrosivo** verde del Arca Verdín causa daño adicional durante **3 s** si alcanza al piloto. Si pierdes, vuelves al mapa sin botín.

| Nave | Arma | Disparo al ganar |
| --- | --- | --- |
| Forja Nómada | **Cometa** | Cohetes que explotan al impacto y dañan cerca. |
| Arca Verdín | **Tríada** | Ráfagas de tres pulsos en rápida sucesión. |
| Eco Abisal | **Hilo Estelar** | Proyectil rápido que atraviesa objetivos. |
| Prisma Fugitivo | **Refractor** | Cinco pulsos cortos en abanico. |

![Atlas de los cuatro cascos de naves a la deriva](docs/media/ships/naves.png)

![Captura real del rayo verde anunciado en el combate contra Corazón de Cobre](docs/media/ships/abordaje-verdigris.png)

![Captura real de Cometa equipado, con un cohete en vuelo](docs/media/ships/armeria.png)

[Forja Nómada](docs/media/ships/abordaje-crucible.png) · [Eco Abisal](docs/media/ships/abordaje-abyss.png) · [Prisma Fugitivo](docs/media/ships/abordaje-prism.png)

El arma sustituye el disparo automático durante la run y se instala al ganar; no ocupa una ranura de habilidad ni modifica el traje. Otra victoria de abordaje puede cambiarla. El disparo vuelve al Pulsador al empezar otra run.

El primer satélite está cerca del despegue, con señal visible; permanece dentro del círculo **1,8 s** para reclamar XP y vida. Las nubes verdes disminuyen la velocidad mientras las atraviesas y las paredes de asteroides son sólidas, pero tienen extremos por los que salir.

## Cooperativo en red

### Red local (LAN)

1. Instala **Node.js 22+**. En la raíz del proyecto, ejecuta `npm start` o `node server.js`. No necesitas instalar paquetes para jugar en LAN sin cuenta.
2. En el anfitrión, abre `http://localhost:3000` y elige **Cooperativo en red → Red local → Crear sala**.
3. En el segundo equipo, abre la dirección «En la red local» que imprime la terminal e introduce el código de cinco caracteres.
4. El anfitrión pulsa **Iniciar partida** y mantiene su pestaña abierta. No abras puertos del router. Si el cortafuegos pregunta, permite el acceso solo en una red privada de confianza.

### Internet y cuentas (Vercel + Supabase)

Prepara y prueba el flujo primero en proyectos de **desarrollo**:

1. Usa un proyecto de Supabase dedicado a NEON SURVIVOR. Aplica en orden las [migraciones](supabase/migrations/):
   1. [`202612100001_neon_survivor.sql`](supabase/migrations/202612100001_neon_survivor.sql): perfiles, resultados, ranking y salas privadas.
   2. [`202612100002_username_only.sql`](supabase/migrations/202612100002_username_only.sql): hook de alta e inmutabilidad del identificador. Sigue la [guía de cuentas](docs/USUARIOS_Y_SOPORTE.md) **antes** de desactivar la confirmación de correo.
   3. [`202612110001_pilot_upgrades.sql`](supabase/migrations/202612110001_pilot_upgrades.sql): mejoras permanentes ampliadas.
   4. [`202612110002_recurring_missions.sql`](supabase/migrations/202612110002_recurring_missions.sql): misiones diarias y semanales.
   5. [`202612110003_pilot_suits.sql`](supabase/migrations/202612110003_pilot_suits.sql): compras y equipamiento por piezas.
   6. [202612110004_retire_permanent_missions.sql](supabase/migrations/202612110004_retire_permanent_missions.sql): retira los objetivos permanentes sin quitar premios previos.
   7. [202612110005_suit_workshop.sql](supabase/migrations/202612110005_suit_workshop.sql): añade formas, estampados, colores y el conjunto Vacío a la tienda.
   8. [`202612110006_holiday_suit.sql`](supabase/migrations/202612110006_holiday_suit.sql): conjunto Nochebuena por 2.000 neones.
2. En **Realtime Settings**, deshabilita **Allow public access** solo en el proyecto dedicado. Las salas online usan canales privados autorizados para sus dos integrantes.
3. Importa el repositorio en Vercel o usa un despliegue de prueba. [`vercel.json`](vercel.json) usa `npm ci`, `npm run build` y publica `dist/`. Configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en el entorno correspondiente. Usa solo una clave publicable, nunca `service_role` ni una clave secreta.
4. Abre el **mismo despliegue** en dos a cuatro perfiles, inicia sesión con usuarios diferentes y elige **Cooperativo en red → Internet**. Comparte el enlace y el código de seis caracteres. El anfitrión ocupa la primera plaza; las otras tres muestran el nombre y el aspecto equipado de cada piloto conectado. La partida puede empezar con dos, tres o cuatro y se cierra a nuevos jugadores al iniciarla.

Para probar la cuenta en localhost, copia [`.env.example`](.env.example) a `.env.local`, completa las variables públicas y ejecuta `npm ci`, `npm run build` y `npm start`. El valor opcional `NEON_SUPPORT_FORM_ID` activa la solicitud privada de ayuda; no se configura con un correo electrónico.

La migración [del ranking de La Eternidad](supabase/migrations/202612120003_eternity_ranking.sql) añade la clasificación por daño personal, sin cambiar las tablas de tiempo o puntuación visibles al jugador. Solo registra marcas positivas después de llegar al Espejo Celeste y, en red, cada cuenta registra el daño de su propio piloto. En teclado compartido se muestran los dos totales, pero solo el piloto de la cuenta registra su marca. La [migración de historial](supabase/migrations/20261220145216_run_history.sql) conserva las marcas históricas y permite que un mismo piloto ocupe varias posiciones con partidas distintas. Los datos detallados de las partidas solo los ve su dueño.

**Juego casual.** El navegador del anfitrión simula las partidas; LAN y Supabase sirven de enlace entre clientes. Los rankings online usan estadísticas declaradas por el cliente, con validación de rango, tiempo y duplicados, pero no son una prueba antitrampas. No publican correos. La disponibilidad de las funciones de cuenta depende de la configuración y las migraciones del entorno al que apunte el despliegue.

## Código y documentación

| Ruta | Contenido |
| --- | --- |
| `public/index.html` | Menú, consola integrada, sala y HUD. |
| `public/ui/` | Hangar, aspecto visual, escena de portada y contratos de invitado. |
| `public/game/` | Bucle de partida, mapa, habilidades, enemigos y arte original. |
| `public/online/` | Clientes LAN y Supabase. |
| `server/` · `api/config.js` | Servidor LAN y configuración pública del sitio. |
| `supabase/migrations/` | RPC, progresión de cuenta, resultados y salas privadas. |
| `scripts/` · `tests/` | Compilación y pruebas de lógica, navegador y SQL. |

- [Pruebas y diagnóstico](TESTING.md)
- [Usuarios y soporte privado](docs/USUARIOS_Y_SOPORTE.md)
- [Cómo crear y dibujar enemigos](docs/GUIA_ENEMIGOS.md)

Si Git avisa de «dubious ownership» en el disco G:, ejecuta solo para esa operación, sin cambiar la configuración global: `git -c "safe.directory=G:/Juegos/NEON SURVIVOR" status`. Agrupa los cambios en commits por bloque y no publiques hasta que se indique.
