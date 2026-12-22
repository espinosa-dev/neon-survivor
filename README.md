# NEON SURVIVOR

<img src="public/favicon.svg" width="92" height="92" alt="Casco azul del piloto de NEON SURVIVOR">

Arcade de supervivencia espacial en pixel art. Sobrevive a las oleadas, equipa tu piloto y cruza agujeros negros para conseguir recompensas y fusionar habilidades. Juega solo, con otra persona en el mismo teclado o en una sala privada de dos pilotos por LAN o de hasta cuatro por Internet.

## Jugar

Consulta [¿Cómo jugar?](https://neon-survivor-beta.vercel.app/como-jugar.html) para ver el teclado ilustrado, o abre [`index.html`](index.html) desde la raíz o directamente [`public/index.html`](public/index.html). **Solitario** y **Cooperativo · Mismo teclado** no necesitan instalación, cuenta ni conexión. Para LAN e Internet, sigue los pasos de [Cooperativo en red](#cooperativo-en-red).

El campo de juego ocupa la ventana completa. El botón de pantalla completa durante la partida, o **Ajustes → Audio y vídeo → Modo pantalla completa**, permite ocultar también la interfaz del navegador si este lo admite. La pestaña usa un [favicon SVG del juego](public/favicon.svg), incluido en la compilación.

**[Campaña de Andrómeda](#campaña-andrómeda):** derrota a La Eternidad en solitario para desbloquear otro mapa, cuatro biomas y un piloto exclusivo.

## Expediciones galácticas

La ruta de campaña crece de dos a **siete galaxias**. Cada una conserva cuatro regiones continuas y transiciones difuminadas; no se seleccionan biomas por separado. Tras vencer al jefe final de la región anterior se abre su siguiente ruta. Las mejoras permanentes aumentan de cinco en cinco hasta el límite de Nox; los rangos superiores se compran con créditos locales de campaña y no se aplican retroactivamente en galaxias anteriores.

| Galaxia | Jefe final | Límite de rangos |
| --- | --- | ---: |
| Vía Láctea | La Eternidad | 5 |
| Andrómeda | El Prisma Viviente | 10 |
| Nébula de Kairon | El Corazón de Kairon | 15 |
| Forja de Asterion | Asterion, Fundidor Supremo | 20 |
| Abismo de Thalass | Thalass, Soberano de la Fosa | 25 |
| Cronos de Velar | Velar, Custodio del Último Segundo | 30 |
| Eclipse de Nox | Nox, Soberano del Eclipse | 35 |

Las cinco nuevas galaxias tienen veinte enemigos de oleada, cuatro destinos estelares, cuatro naves de armas, cinco minijefes y un jefe final de tres fases cada una. Los encuentros y los cofres se consumen una vez por partida. Los capitanes entregan armas para esa run; los destinos otorgan XP, un arma temporal o un cosmético permanente local según su ficha. Tras derrotar al final, el portal devuelve al mismo piloto y su build a la partida libre; la supervivencia extendida incorpora minijefes y ecos del final. El cooperativo de teclado mantiene la vida y XP individuales con dificultad por piloto. **Las expediciones nuevas son campaña local**: el cooperativo de Internet y las recompensas competitivas siguen reservados para las rutas compatibles.

[Atlas completo de las expediciones](docs/EXPEDICIONES.md) · [Sprites y catálogo](data/expeditions/) · [Generar las láminas a partir del arte del juego](scripts/render-expedition-atlas.py).

Las siguientes láminas son el arte nativo utilizado por el renderizador del juego, sin suavizado ni imágenes generadas. No sustituyen a las capturas de partida en Chrome.

<details>
<summary>Nébula de Kairon — bestiario, encuentros y biomas</summary>

[![20 enemigos y cinco minijefes de Nébula de Kairon](docs/media/expediciones/kairon-01-bestiario.webp)](docs/media/expediciones/kairon-01-bestiario.webp)

[![Jefe final, estrellas, planetas, capitanes y naves de Nébula de Kairon](docs/media/expediciones/kairon-02-jefes.webp)](docs/media/expediciones/kairon-02-jefes.webp)

[![Biomas, objetos, cofres y armas de Nébula de Kairon](docs/media/expediciones/kairon-03-biomas.webp)](docs/media/expediciones/kairon-03-biomas.webp)

[![Mapa renderizado por el motor](docs/media/expediciones/kairon-04-mapas.webp)](docs/media/expediciones/kairon-04-mapas.webp)

</details>

<details>
<summary>Forja de Asterion — bestiario, encuentros y biomas</summary>

[![20 enemigos y cinco minijefes de Forja de Asterion](docs/media/expediciones/asterion-01-bestiario.webp)](docs/media/expediciones/asterion-01-bestiario.webp)

[![Jefe final, estrellas, planetas, capitanes y naves de Forja de Asterion](docs/media/expediciones/asterion-02-jefes.webp)](docs/media/expediciones/asterion-02-jefes.webp)

[![Biomas, objetos, cofres y armas de Forja de Asterion](docs/media/expediciones/asterion-03-biomas.webp)](docs/media/expediciones/asterion-03-biomas.webp)

[![Mapa renderizado por el motor](docs/media/expediciones/asterion-04-mapas.webp)](docs/media/expediciones/asterion-04-mapas.webp)

</details>

<details>
<summary>Abismo de Thalass — bestiario, encuentros y biomas</summary>

[![20 enemigos y cinco minijefes de Abismo de Thalass](docs/media/expediciones/thalass-01-bestiario.webp)](docs/media/expediciones/thalass-01-bestiario.webp)

[![Jefe final, estrellas, planetas, capitanes y naves de Abismo de Thalass](docs/media/expediciones/thalass-02-jefes.webp)](docs/media/expediciones/thalass-02-jefes.webp)

[![Biomas, objetos, cofres y armas de Abismo de Thalass](docs/media/expediciones/thalass-03-biomas.webp)](docs/media/expediciones/thalass-03-biomas.webp)

[![Mapa renderizado por el motor](docs/media/expediciones/thalass-04-mapas.webp)](docs/media/expediciones/thalass-04-mapas.webp)

</details>

<details>
<summary>Cronos de Velar — bestiario, encuentros y biomas</summary>

[![20 enemigos y cinco minijefes de Cronos de Velar](docs/media/expediciones/velar-01-bestiario.webp)](docs/media/expediciones/velar-01-bestiario.webp)

[![Jefe final, estrellas, planetas, capitanes y naves de Cronos de Velar](docs/media/expediciones/velar-02-jefes.webp)](docs/media/expediciones/velar-02-jefes.webp)

[![Biomas, objetos, cofres y armas de Cronos de Velar](docs/media/expediciones/velar-03-biomas.webp)](docs/media/expediciones/velar-03-biomas.webp)

[![Mapa renderizado por el motor](docs/media/expediciones/velar-04-mapas.webp)](docs/media/expediciones/velar-04-mapas.webp)

</details>

<details>
<summary>Eclipse de Nox — bestiario, encuentros y biomas</summary>

[![20 enemigos y cinco minijefes de Eclipse de Nox](docs/media/expediciones/nox-01-bestiario.webp)](docs/media/expediciones/nox-01-bestiario.webp)

[![Jefe final, estrellas, planetas, capitanes y naves de Eclipse de Nox](docs/media/expediciones/nox-02-jefes.webp)](docs/media/expediciones/nox-02-jefes.webp)

[![Biomas, objetos, cofres y armas de Eclipse de Nox](docs/media/expediciones/nox-03-biomas.webp)](docs/media/expediciones/nox-03-biomas.webp)

[![Mapa renderizado por el motor](docs/media/expediciones/nox-04-mapas.webp)](docs/media/expediciones/nox-04-mapas.webp)

</details>

## Capturas reales de las cinco expediciones

Chrome, perfil de prueba aislado; escenarios de vuelo, jefe final, abordaje, portal y atlas. No son partidas competitivas ni imágenes generadas.

| Galaxia | Vuelo | Jefe final | Otras escenas |
| --- | --- | --- | --- |
| Nébula de Kairon | [![Vuelo](docs/media/expediciones/partida/kairon-flight.png)](docs/media/expediciones/partida/kairon-flight.png) | [![Jefe final](docs/media/expediciones/partida/kairon-final.png)](docs/media/expediciones/partida/kairon-final.png) | [Atlas](docs/media/expediciones/partida/kairon-atlas.png) · [Abordaje](docs/media/expediciones/partida/kairon-ship.png) · [Portal](docs/media/expediciones/partida/kairon-portal.png) |
| Forja de Asterion | [![Vuelo](docs/media/expediciones/partida/asterion-flight.png)](docs/media/expediciones/partida/asterion-flight.png) | [![Jefe final](docs/media/expediciones/partida/asterion-final.png)](docs/media/expediciones/partida/asterion-final.png) | [Atlas](docs/media/expediciones/partida/asterion-atlas.png) · [Abordaje](docs/media/expediciones/partida/asterion-ship.png) · [Portal](docs/media/expediciones/partida/asterion-portal.png) |
| Abismo de Thalass | [![Vuelo](docs/media/expediciones/partida/thalass-flight.png)](docs/media/expediciones/partida/thalass-flight.png) | [![Jefe final](docs/media/expediciones/partida/thalass-final.png)](docs/media/expediciones/partida/thalass-final.png) | [Atlas](docs/media/expediciones/partida/thalass-atlas.png) · [Abordaje](docs/media/expediciones/partida/thalass-ship.png) · [Portal](docs/media/expediciones/partida/thalass-portal.png) |
| Cronos de Velar | [![Vuelo](docs/media/expediciones/partida/velar-flight.png)](docs/media/expediciones/partida/velar-flight.png) | [![Jefe final](docs/media/expediciones/partida/velar-final.png)](docs/media/expediciones/partida/velar-final.png) | [Atlas](docs/media/expediciones/partida/velar-atlas.png) · [Abordaje](docs/media/expediciones/partida/velar-ship.png) · [Portal](docs/media/expediciones/partida/velar-portal.png) |
| Eclipse de Nox | [![Vuelo](docs/media/expediciones/partida/nox-flight.png)](docs/media/expediciones/partida/nox-flight.png) | [![Jefe final](docs/media/expediciones/partida/nox-final.png)](docs/media/expediciones/partida/nox-final.png) | [Atlas](docs/media/expediciones/partida/nox-atlas.png) · [Abordaje](docs/media/expediciones/partida/nox-ship.png) · [Portal](docs/media/expediciones/partida/nox-portal.png) |

## Galería

Capturas de las versiones anteriores, tomadas en Chrome con un perfil de prueba aislado; los nuevos bestiarios se muestran arriba. [Cómo repetir y actualizar las capturas](TESTING.md#capturas-del-readme).

| Hangar | Mejoras del piloto |
| --- | --- |
| [![Nuevo fondo del menú y navegación superior](docs/media/actual/hangar.webp)](docs/media/actual/hangar.webp) | [![Exclusiones de habilidades por iconos en móvil](docs/media/actual/mejoras-exclusiones.webp)](docs/media/actual/mejoras-exclusiones.webp) |
| **Partida y telemetría** | **Ruptura gravitatoria** |
| [![HUD con telemetría vertical y marcador de agujero negro](docs/media/actual/juego-hud.webp)](docs/media/actual/juego-hud.webp) | [![Combate dentro de una ruptura](docs/media/actual/ruptura.webp)](docs/media/actual/ruptura.webp) |
| [![Fusión automática con recargas por habilidad](docs/media/actual/fusiones-auto.webp)](docs/media/actual/fusiones-auto.webp) | [![Barras finas del color de cada enemigo](docs/media/actual/enemigos-barra-fina.webp)](docs/media/actual/enemigos-barra-fina.webp) |
| **Entrada al Espejo Celeste** | **Clasificaciones** |
| [![Combate contra La Eternidad antes de exponer su núcleo](docs/media/actual/espejo-celeste.webp)](docs/media/actual/espejo-celeste.webp) | [![Ranking de partidas de prueba](docs/media/actual/ranking.webp)](docs/media/actual/ranking.webp) |
| **TON 618 en el mapa** | **La Oscuridad** |
| [![TON 618 y su disco de acreción en el mapa](docs/media/actual/ton-618.webp)](docs/media/actual/ton-618.webp) | [![Combate contra La Oscuridad dentro de TON 618](docs/media/actual/la-oscuridad.webp)](docs/media/actual/la-oscuridad.webp) |
| **Pausa y telemetría** | **Núcleo de La Eternidad** |
| [![Estadísticas de la partida en la pantalla de pausa](docs/media/actual/pausa-telemetria.webp)](docs/media/actual/pausa-telemetria.webp) | [![Barra de La Eternidad con su núcleo expuesto a los 40 minutos](docs/media/actual/eternidad-nucleo.webp)](docs/media/actual/eternidad-nucleo.webp) |
| **Betelgeuse** | **Corazón de la Supernova** |
| [![Corona incandescente de Betelgeuse en el mapa](docs/media/actual/betelgeuse.webp)](docs/media/actual/betelgeuse.webp) | [![El Corazón de la Supernova avisa antes de su llamarada](docs/media/actual/betelgeuse-boss.webp)](docs/media/actual/betelgeuse-boss.webp) |
| **Sagitario A\*** | **Serpiente del Centro Galáctico** |
| [![Anillos de acreción de Sagitario A* en el mapa](docs/media/actual/sagitario-a.webp)](docs/media/actual/sagitario-a.webp) | [![La Serpiente del Centro Galáctico prepara su ataque de veneno](docs/media/actual/sagitario-a-boss.webp)](docs/media/actual/sagitario-a-boss.webp) |
| **Reanudar la última retirada (una vez)** | **Horizonte Oscuro** |
| [![Botón Reanudar partida en la última retirada del historial](docs/media/actual/historial-partidas.webp)](docs/media/actual/historial-partidas.webp) | [![Aspecto Horizonte Oscuro equipado en la Taquilla](docs/media/actual/horizonte-oscuro.webp)](docs/media/actual/horizonte-oscuro.webp) |


[Lote de cinco tiradas](docs/media/actual/reclutamiento-lote5.webp) · [Lote de diez en móvil](docs/media/actual/reclutamiento-lote-movil.webp). [Personalización en móvil](docs/media/actual/pilotos-editor-movil.webp) · [Estampados en Taquilla](docs/media/actual/pilotos-estampados.webp) · [Conjuntos en móvil](docs/media/actual/flota-atuendos-movil.webp).

También: [portada en móvil](docs/media/actual/hangar-movil.webp), [mejoras permanentes](docs/media/actual/mejoras.webp), [selector de habilidades iniciales por icono](docs/media/actual/mejoras-habilidades-iconos.webp), [selector de armas por iconos](docs/media/actual/mejoras-armas-iconos.webp), [ajustes](docs/media/actual/ajustes.webp) y [cuenta](docs/media/actual/cuenta.webp).

### Detalle visual en vuelo

Los sprites de los pilotos se dibujan un **22 % más grandes** y llevan más detalle en visores, placas y botas. Los cristales, suministros, asteroides, estrellas, agujeros negros y jefes ganan presencia y texturas. Los límites de captura y los avisos siguen marcando la zona real. El cambio no altera colisiones, armas equipadas, daño ni alcance.

**IronMan** apunta con la mano y su repulsor; **Thor** orienta el martillo al objetivo. Los demás atuendos ya no muestran un arma separada. Cada disparo conserva su comportamiento.

| Cooperativo: repulsor y martillo | Vista móvil |
| --- | --- |
| [![IronMan y Thor con sus accesorios de vuelo](docs/media/actual/pilotos-en-vuelo.webp)](docs/media/actual/pilotos-en-vuelo.webp) | [![Tamaño de piloto y TON 618 en móvil](docs/media/actual/encuentro-estelar-movil.webp)](docs/media/actual/encuentro-estelar-movil.webp) |

### Bestiario del Vacío

[![Lámina de NEON SURVIVOR con 21 enemigos, 3 minijefes y 6 jefes principales.](docs/media/bestiario.webp)](docs/media/bestiario.webp)

**Jefes principales:** Guardián del Horizonte, Núcleo del Vacío, La Oscuridad, Corazón de la Supernova, Serpiente del Centro Galáctico y La Eternidad. **Minijefes:** Heraldo, Segador, Oráculo, Centinela del Vacío, Hidra Tóxica, Quebrantador, Guadaña Carmesí y Núcleo Gravítico; sus variantes de invocación son la Matriz del Eco y el Forjador del Vacío. **Enemigos:** Dron, Corredor, Tanque, Tirador, Divisor, Cargador, Francotirador, Sanguijuela y Centinela. Doce refuerzos van apareciendo durante el vuelo: Pinza, Bombardero, Venenoso, Hemocelda, Rastreador, Proyector de campo, Minador, Arco, Barrendero, Hostigador, Centella y Pulsador hostil. Consulta sus patrones en la [guía de enemigos](docs/GUIA_ENEMIGOS.md).

**Enemigos de apoyo.** Hemocelda cura enemigos heridos y el Proyector de campo concede un escudo temporal a un aliado. Los enlaces verdes y azules señalan al objetivo de apoyo. No funcionan con jefes ni se encadenan entre apoyos. Barrendero lanza una salva curva en espiral y Centella alterna el lado de sus tres proyectiles curvos.


### Trajes y personalización

[![Lámina de la Taquilla: los conjuntos iniciales, las cuatro formas clásicas y el catálogo de estampados del Explorador.](docs/media/taquilla.webp)](docs/media/taquilla.webp)

Prueba sin gastar: combina el color de **casco, peto, botas y visor**, añade un estampado y cambia la silueta. Hay **40 colores nuevos**, ocho por piloto. Los nuevos colores del Explorador cuestan entre **105 y 140 neones por pieza**; los de los especialistas vienen incluidos al reclutarlos. Compra conjuntos, colores por pieza, formas y estampados desde **Tienda**. En **Taquilla → Personalizar** puedes probarlos gratis y equipar lo que ya tengas. **Nochebuena** y **Horizonte Oscuro** solo aparecen como conjuntos. Horizonte Oscuro está visible en la Tienda como trofeo, pero solo se desbloquea venciendo a La Oscuridad dentro de TON 618 en una partida normal. Cada especialista puede volver a su diseño por piezas sin perder los colores, la forma ni el estampado guardados. Las piezas cambian el aspecto, no las estadísticas. Los estampados recorren la armadura y se adaptan al casco, peto y botas, con el visor despejado. Cada opción de forma y estampado muestra una miniatura real. Las armaduras tienen relieves, juntas, remaches y ventilación distintos según la clase y la forma.

**25 formas nuevas** (cinco por piloto). Se pueden probar gratis en la pestaña **Forma**. Los diseños del Explorador se compran con neones de partida; los de los especialistas vienen incluidos al reclutarlos.

| Piloto | Formas nuevas |
| --- | --- |
| Explorador | Cartógrafo (210), Centinela (240), Abisal (270), Nómada (300), Cometa (330 neones) |
| Aurora | Unidad de triaje, Serafín, Santuario, Módulo de drones, Faro clínico |
| Bastión | Ciudadela, Baluarte, Máquina de asedio, Coloso, Fortaleza |
| Vector | Dardo, Flecha, Aguijón, Navaja, Poscombustión |
| Arpón | Tirador de élite, Lancero, Guardián de riel, Riel cruzado, Larga mira |

[![Lámina de formas y estampados de los cinco pilotos](docs/media/formas-y-estampados.webp)](docs/media/formas-y-estampados.webp)

[Ver las paletas y los diseños de Nochebuena y Horizonte Oscuro en la flota](docs/media/paletas-y-atuendos.webp).

| Conjunto de Nochebuena | Horizonte Oscuro | Paletas |
| --- | --- | --- |
| [![Nochebuena en la Taquilla](docs/media/actual/flota-nochebuena.webp)](docs/media/actual/flota-nochebuena.webp) | [![Horizonte Oscuro en la Taquilla](docs/media/actual/flota-horizonte-oscuro.webp)](docs/media/actual/flota-horizonte-oscuro.webp) | [![Colores de armadura por pieza](docs/media/actual/flota-paletas.webp)](docs/media/actual/flota-paletas.webp) |

### Pilotos

**Tienda de cosméticos.** Cada tarjeta de conjunto muestra al piloto con el atuendo. Los colores muestran una muestra cuadrada; las formas y los estampados, una vista aplicada. Todas las compras usan neones ganados jugando y los conjuntos especiales se desbloquean una sola vez para los cinco pilotos.

| Conjunto | Coste | Aspecto |
| --- | ---: | --- |
| 4 Fantásticos | 2.500 neones | Uniforme azul y blanco de la expedición cósmica. |
| Thor | 3.500 neones | Atuendo y forma con casco alado y capa carmesí. |
| IronMan | 4.000 neones | Atuendo y forma con blindaje rojo, casco dorado y reactor luminoso. |
| Nochebuena | 2.000 neones | Gorro festivo, abeto y visor verde menta. |
| Horizonte Oscuro | Trofeo de TON 618 | Armadura de obsidiana y visor violeta; no se compra. |

| Conjuntos de la tienda | Colores por pieza | Vista móvil |
| --- | --- | --- |
| [![Los conjuntos con pilotos en la Tienda](docs/media/actual/tienda-conjuntos.webp)](docs/media/actual/tienda-conjuntos.webp) | [![Muestras de color](docs/media/actual/tienda-colores.webp)](docs/media/actual/tienda-colores.webp) | [![Tienda en móvil](docs/media/actual/tienda-movil.webp)](docs/media/actual/tienda-movil.webp) |

[Formas en la Tienda](docs/media/actual/tienda-formas.webp) · [Conjuntos en Taquilla](docs/media/actual/taquilla-conjunto-ironman.webp) · [Los tres nuevos conjuntos en los cinco pilotos](docs/media/conjuntos-de-heroes.webp).

**Explorador** viene incluido y conserva su progreso y todos sus trajes. Recluta especialistas en **Tienda → Reclutamiento**. Cada tirada cuesta **1.500 neones ganados jugando**: mientras falte algún piloto, hay un **8 %** de probabilidad total de desbloquear uno (repartido entre los que faltan) y un **92 %** de sacar un repetido (repartido entre los que ya tienes). Un repetido devuelve **450 neones**. Con la colección completa, todas las tiradas son repetidas.

Puedes tirar **×1, ×5 o ×10**: necesitas el saldo completo del lote antes de tirar y, si consigues un piloto nuevo, se añade al grupo de repetidos desde la siguiente tirada. Cada tirada tiene su propia cinta animada y marca central. Debajo aparece una tarjeta por piloto, en el mismo orden, y el coste descontando las devoluciones. Los neones no se compran con dinero real.

| Piloto | Habilidad innata | Arma de inicio | Suministro en partida |
| --- | --- | --- | --- |
| **Explorador** | Ninguna adicional | Bláster original | Botiquín |
| **Aurora** | Red vital, cura a tripulantes vivos | Emisor de fotones | Célula vital, cura también a aliados próximos |
| **Bastión** | Baluarte, escudo y empuje | Cañón de brecha | Placa reactiva, escudo temporal |
| **Vector** | Postcombustión, impulso con estela dañina | Agujas de plasma | Impulsor, cadencia temporal |
| **Arpón** | Ancla de caza, atrae blancos comunes | Lanza violeta | Núcleo perforante, perforación temporal |

En **Taquilla**, selecciona un piloto de la colección. Debajo de su vista previa tienes **Equipar** y **Personalizar** para los que ya has reclutado. Los bloqueados se pueden inspeccionar y enlazan a Reclutamiento. El editor mantiene el piloto ampliado a la izquierda y los colores de casco, peto, botas y visor, el estampado y la forma a la derecha. En móvil la vista previa queda arriba. Todos usan el mismo editor que Explorador, con pestañas y el flujo **Probar → Equipar**, sin perder sus diseños propios ni cambiar las compras. En teclado compartido, cada uno puede seleccionar su piloto. Los cuatro nuevos tienen **seis habilidades exclusivas**, formas, colores y estampados propios. Las ranuras, las exclusiones, el selector de arma, Autohabilidad y las ocho mejoras de cinco niveles se guardan **por piloto**; solo el saldo se comparte. Algunas mejoras son más potentes en su especialidad (p. ej., blindaje para Bastión y regeneración para Aurora).

[Ver aquí las 44 habilidades de los cinco pilotos](#habilidades-y-armas-en-píxeles) o consulta la [guía ampliada de especialistas](docs/PILOTOS.md).

| Tienda · reclutamiento | Taquilla · flota |
| --- | --- |
| [![Cinta con la marca central y tiradas de 1, 5 y 10](docs/media/actual/reclutamiento.webp)](docs/media/actual/reclutamiento.webp) | [![Colección de pilotos con equipar y personalizar](docs/media/actual/pilotos-roster.webp)](docs/media/actual/pilotos-roster.webp) |
| **Repetidos, saldo y devoluciones** | **Personalización del piloto** |
| [![Diez cintas animadas y sus diez tarjetas de resultado](docs/media/actual/reclutamiento-lote.webp)](docs/media/actual/reclutamiento-lote.webp) | [![Editor de forma, color y estampado de Aurora](docs/media/actual/pilotos-editor.webp)](docs/media/actual/pilotos-editor.webp) |
| **Contratos diarios y semanales** | **Taquilla en móvil** |
| [![Ocho contratos activos y sus recompensas](docs/media/actual/misiones-contratos.webp)](docs/media/actual/misiones-contratos.webp) | [![Colección y acciones a tamaño móvil](docs/media/actual/pilotos-movil.webp)](docs/media/actual/pilotos-movil.webp) |


Opciones clásicas de Explorador. Formas: Original, Aerofilo, Bastión y Espectro. Estampados: Liso, Franja solar, Circuito, Constelación, Doble destello, Galones, Nebulosa y Zona de riesgo. Colores por pieza: Explorador, Brasa, Ion, Vacío, Aurora y Eclipse.

Abre [la fuente de las láminas](docs/media/render-atlas.html) en tu navegador para regenerarlas con los sprites del juego.

## Cómo se juega

### Hangar

El fondo del hangar simula una oleada con Explorador y Bastión. Usa el mapa, los asteroides, los enemigos y los proyectiles del juego, pero no inicia ni guarda una partida. El combate sigue al cambiar de módulo en el hangar, [también en Taquilla](docs/media/actual/hangar-fondo-taquilla.webp). Con movimiento reducido se muestra un fotograma fijo. **Jugar** abre la portada centrada con los modos individual, teclado compartido y red. La barra superior izquierda lleva a **Tienda**, **Taquilla**, **Mejoras**, **Misiones**, **Ranking** o **Partidas**. El saldo, **Cuenta** y **Ajustes** quedan arriba a la derecha. Cada módulo usa el espacio central completo y **Esc** vuelve a la portada. Las salas en red siguen abriéndose en un diálogo propio.

| Módulo | Qué encontrarás |
| --- | --- |
| Tienda | Conjuntos con retrato del piloto, muestras de color, formas y estampados. Aquí se compran los cosméticos. La ruleta sigue en **Reclutamiento**, con lotes y devolución por repetidos. El saldo global de neones se ve arriba junto a la cuenta. |
| Taquilla | Prueba el traje en la vista previa sin comprar ni equipar. Mezcla colores de casco, peto, botas y visor con un estampado y una forma del traje. Los cambios se acumulan en la vista previa; desbloquea con neones y equipa por separado. El traje original viene incluido. El piloto y los selectores quedan visibles mientras desplazas el catálogo. |
| Mejoras | Consulta el piloto equipado y compra mejoras permanentes. El **Explorador** puede equipar cualquiera de sus **20 habilidades propias** en las ranuras iniciales desbloqueadas. Debajo puedes desbloquear «Elegir arma principal» por 10.000 neones y seleccionar un arma por su icono. También puedes desbloquear «Autohabilidad» por 3.000 neones para lanzar todas las habilidades al terminar la recarga, hasta que quieras fusionarlas. A partir de ahí, solo se lanza la fusión marcada **AUTO**. Cada habilidad del grupo conserva su recarga, que se ve sobre su icono, y se activa en cuanto esté lista. La primera va a la ranura 1 y, si creas otra, puedes alternar entre grupos con sus teclas o iconos. En el botín, eliges dos habilidades para crear un grupo o una sola para ampliar el grupo actual. Equipamiento e interruptor se aplican a la siguiente partida; cambiar después es gratis. También puedes desbloquear **Exclusión 1** y **Exclusión 2** para quitar habilidades del sorteo de la próxima partida. |
| Misiones | Cuatro contratos diarios y cuatro semanales, con 19 variantes en total. Además de bajas y rupturas, hay objetivos de daño, habilidades, proyectiles, puntuación, nivel y Ecos de La Eternidad. Reclama sus neones desde el hangar. |
| Ranking | Clasificaciones por partida: un piloto puede ocupar varias posiciones. |
| Partidas | Registro privado de las 10 últimas partidas con daño, tiempo, neones y resultado. |
| Ajustes | Controles, sonido, calidad gráfica, vibración de cámara y pantalla completa. |

Durante la partida, Nano-Regen y el Núcleo del Vacío son más raros. Las habilidades que curan y sus mejoras también tienen menos probabilidad de salir; Aurora mantiene su habilidad inicial y mayor acceso a curaciones que el resto.

### Atlas de galaxias

En **Jugar** puedes recorrer Vía Láctea y Andrómeda con flechas o deslizamiento; **Mapas** también permite elegir la galaxia. Los cuatro biomas de cada galaxia se muestran como fichas informativas, no son destinos seleccionables. Las vistas de la Vía Láctea salen del propio motor. Es un mapa continuo y el vuelo inicial sigue despegando en Órbita Cero. Andrómeda es jugable en solitario tras vencer a La Eternidad. Consulta la [campaña completa](#campaña-andrómeda). [Selector](docs/media/actual/selector-de-galaxias.webp) · [Atlas](docs/media/actual/mapas-via-lactea.webp) · [Indicador de bloqueo antes de la victoria](docs/media/actual/andromeda-bloqueada.webp) · [Vista móvil](docs/media/actual/atlas-movil.webp).

### Presión de oleadas y experiencia

Las oleadas normales duran 33 segundos. La frecuencia prevista sigue en **×1,75** respecto al equilibrio anterior; **el tope simultáneo** se cuadruplica sobre el último ajuste. El tope no es el número de enemigos que aparecen de golpe: solo detiene nuevas apariciones cuando se alcanza. No cambia la vida individual de los enemigos ni los límites de La Eternidad.

| Oleada | Frecuencia individual antes → ahora | 1 jugador | 2 jugadores | 3 jugadores | 4 jugadores |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 1,25/s → 2,19/s | 228 | 456 | 684 | 912 |
| 5 | 4,80/s → 8,40/s | 368 | 736 | 1.104 | 1.472 |
| 10 | 10,44/s → 18,27/s | 484 | 968 | 1.452 | 1.936 |
| 20 | 17,67/s → 30,92/s | 592 | 1.184 | 1.776 | 2.368 |
| 37 | final del mapa normal | 648 | 1.296 | 1.944 | 2.592 |

[Tope de enemigos en las 37 oleadas, por tamaño de tripulación (CSV)](docs/TOPES_OLEADAS.csv).

Pasar del nivel 1 al 2 cuesta **25 XP**. El coste crece un **50 %** al principio y se suaviza cada diez niveles, hasta sumar **1/1.280** desde el nivel 100. El incremento se redondea hacia arriba. [Tabla de experiencia por nivel](docs/EXPERIENCIA.md). Cada piloto tiene su propia barra y conserva la XP sobrante. Los refuerzos siguen dando menos XP desde el nivel 4 en oleadas normales. Aprendizaje táctico (+10% de XP inicial) y Botiquín estelar (cura 45 PV si no estás a tope) son las cartas pasivas más frecuentes; las de daño, cadencia y refuerzo del arma son más raras.

[![Botiquín de 45 PV y Aprendizaje táctico en una subida de nivel](docs/media/actual/recompensas-xp.webp)](docs/media/actual/recompensas-xp.webp)

La vida y la XP usan indicadores pixel art con iconos y pistas segmentadas independientes: corazón coral para vida, cristal azul para XP. La vida crítica gana contraste. La puntuación de vuelo usa puntos de miles (por ejemplo, 1.123.456 PTS). Un enemigo que sobrevive a un golpe muestra su vida restante encima del sprite, incluso si empezó con 3 PV. La telemetría reutiliza los iconos pixel art de las mejoras y habilidades: daño sostenido del arma principal si impactan todos los proyectiles y regeneración pasiva, ambos en PV/s. El resto son porcentajes; el escudo se mide sobre la vida máxima y la perforación sobre un impacto potencial por proyectil.

[HUD de vuelo en escritorio](docs/media/actual/hud-vuelo.webp) · [HUD de vuelo en móvil](docs/media/actual/hud-vuelo-movil.webp)

### Grieta espacial

Al **10:00** del vuelo normal aparece **«Alerta · Ruptura espacial inminente»**, con cinco segundos para prepararte. **Arconte Prisma**, **Mandíbula Abisal** y **Tejedora Nula** entran en el mapa y se suman a la oleada, que sigue activa. El HUD cuenta cuántos quedan. No hay que entrar en un portal: cuando derrotas a los tres, cada piloto conectado elige una de estas mejoras solo para esa partida:

| Mejora especial | Efecto |
| --- | --- |
| Arsenal prismático | +45 % del daño inicial y +1 perforación. |
| Blindaje abisal | +35 % de vida máxima inicial, curación por esa cantidad y un 12 % menos de daño tras el blindaje previo. |
| Resonancia nula | +25 % a la tasa de recarga y +15 % de velocidad inicial. |

| Aviso | Jefes durante la oleada | Botín |
| --- | --- | --- |
| [![Aviso de ruptura espacial](docs/media/actual/grieta-aviso.webp)](docs/media/actual/grieta-aviso.webp) | [![Los tres jefes se suman a la oleada](docs/media/actual/grieta-combate.webp)](docs/media/actual/grieta-combate.webp) | [![Elección de mejora especial de la incursión](docs/media/actual/grieta-botin.webp)](docs/media/actual/grieta-botin.webp) |

### Habilidades y armas en píxeles

<!-- ABILITIES-START -->

Las **53 habilidades activas** (tres exclusivas de Andrómeda) tienen cuatro rangos. La última columna indica la recarga base, sin reducciones de rango ni del piloto.

| Icono | Habilidad | Qué hace | Recarga base |
| :---: | --- | --- | ---: |
| <img src="docs/media/equipamiento/dash.svg" width="36" height="36" alt=""> | **Impulso** | Atraviesa el peligro con un impulso invulnerable. | 2,8 s |
| <img src="docs/media/equipamiento/nova.svg" width="36" height="36" alt=""> | **Nova** | Explosión amplia que también borra proyectiles enemigos. | 8 s |
| <img src="docs/media/equipamiento/missiles.svg" width="36" height="36" alt=""> | **Enjambre** | Lanza misiles que rastrean objetivos. | 7 s |
| <img src="docs/media/equipamiento/mend.svg" width="36" height="36" alt=""> | **Nanocura** | Recupera parte de la vida máxima. | 24 s |
| <img src="docs/media/equipamiento/blink.svg" width="36" height="36" alt=""> | **Salto iónico** | Adelanta la posición y daña a los enemigos en la trayectoria. | 7 s |
| <img src="docs/media/equipamiento/cryo.svg" width="36" height="36" alt=""> | **Criopulso** | Frena a los enemigos cercanos durante unos segundos. | 11 s |
| <img src="docs/media/equipamiento/rail.svg" width="36" height="36" alt=""> | **Rayo orbital** | Perfora a todos los enemigos alineados con el objetivo. | 9 s |
| <img src="docs/media/equipamiento/aegis.svg" width="36" height="36" alt=""> | **Égida** | Genera un escudo temporal que absorbe daño. | 21 s |
| <img src="docs/media/equipamiento/surge.svg" width="36" height="36" alt=""> | **Descarga** | Golpea a varios objetivos cercanos con rayos encadenados. | 10 s |
| <img src="docs/media/equipamiento/vortex.svg" width="36" height="36" alt=""> | **Vórtice** | Atrae enemigos próximos y los debilita. | 13 s |
| <img src="docs/media/equipamiento/barrage.svg" width="36" height="36" alt=""> | **Abanico** | Dispara un abanico de proyectiles perforantes. | 6 s |
| <img src="docs/media/equipamiento/warp.svg" width="36" height="36" alt=""> | **Fase espectral** | Te protege brevemente y golpea al reaparecer. | 18 s |
| <img src="docs/media/equipamiento/solar.svg" width="36" height="36" alt=""> | **Corte solar** | Barre un cono frontal de plasma. Haz frente a grupos y jefes. | 8,5 s |
| <img src="docs/media/equipamiento/starfall.svg" width="36" height="36" alt=""> | **Impacto astral** | Descarga un impacto en el objetivo, más fuerte en el centro. | 13 s |
| <img src="docs/media/equipamiento/mirror.svg" width="36" height="36" alt=""> | **Espejo fotónico** | Proyecta un escudo breve y devuelve proyectiles contra el enemigo. | 14 s |
| <img src="docs/media/equipamiento/rescue.svg" width="36" height="36" alt=""> | **Baliza vital** | Cura al piloto y a sus aliados vivos cercanos. No reanima caídos. | 26 s |
| <img src="docs/media/equipamiento/jammer.svg" width="36" height="36" alt=""> | **Pulso inhibidor** | Interfiere con la preparación de ataques y frena a enemigos comunes. | 16 s |
| <img src="docs/media/equipamiento/compass.svg" width="36" height="36" alt=""> | **Cruz sideral** | Dispara en cuatro direcciones a la vez. Ideal cuando te rodean. | 11 s |
| <img src="docs/media/equipamiento/overclock.svg" width="36" height="36" alt=""> | **Relé de recarga** | Reduce la recarga restante de otras ranuras y prepara el próximo disparo. | 21 s |
| <img src="docs/media/equipamiento/harpoon.svg" width="36" height="36" alt=""> | **Arpón de plasma** | Clava una lanza de plasma. Atrae y daña a un objetivo; no arrastra a jefes. | 9,5 s |
| <img src="docs/media/equipamiento/refractor_pulse.svg" width="36" height="36" alt=""> | **Pulso Espejo** | Convierte las balas frontales cercanas en pares de fragmentos refractados. | 12 s |
| <img src="docs/media/equipamiento/refractor_vortex.svg" width="36" height="36" alt=""> | **Vórtice Iónico** | Agrupa y ralentiza enemigos comunes alrededor de un campo adelantado. | 15 s |
| <img src="docs/media/equipamiento/refractor_shear.svg" width="36" height="36" alt=""> | **Cizalla cromática** | Abre dos cortes cruzados que golpean una vez por enemigo. | 10 s |
| <img src="docs/media/equipamiento/refractor_facet.svg" width="36" height="36" alt=""> | **Bóveda de facetas** | Refuerza al piloto y absorbe balas próximas para enviar fragmentos radiales. | 19 s |
| <img src="docs/media/equipamiento/refractor_diffraction.svg" width="36" height="36" alt=""> | **Difracción** | Concentra fragmentos desde ambos flancos sobre el objetivo. | 13 s |
| <img src="docs/media/equipamiento/refractor_spectrum.svg" width="36" height="36" alt=""> | **Espectro residual** | Rompe la formación: más daño contra enemigos ralentizados. | 16 s |
| <img src="docs/media/equipamiento/aurora_lattice.svg" width="36" height="36" alt=""> | **Red vital** | Cura al equipo, con más efecto para quien tenga menos vida. | 24 s |
| <img src="docs/media/equipamiento/aurora_tonic.svg" width="36" height="36" alt=""> | **Suero centella** | Cura y elimina la corrosión del aliado más herido. | 18 s |
| <img src="docs/media/equipamiento/aurora_prism.svg" width="36" height="36" alt=""> | **Prisma de amparo** | Protege con un escudo a aliados cercanos. | 19 s |
| <img src="docs/media/equipamiento/aurora_sanctum.svg" width="36" height="36" alt=""> | **Santuario polar** | Crea un anillo de auxilio que frena a los enemigos cercanos sin moverlos. | 21 s |
| <img src="docs/media/equipamiento/aurora_pulse.svg" width="36" height="36" alt=""> | **Triaje celeste** | Dispara una descarga desde cada aliado vivo cercano. | 17 s |
| <img src="docs/media/equipamiento/aurora_suture.svg" width="36" height="36" alt=""> | **Sutura de emergencia** | Devuelve más vida cuanto más herida esté Aurora; limpia su corrosión. | 23 s |
| <img src="docs/media/equipamiento/bastion_bulwark.svg" width="36" height="36" alt=""> | **Baluarte** | Despliega un escudo pesado y lanza a los enemigos comunes hacia atrás. | 18 s |
| <img src="docs/media/equipamiento/bastion_aegis.svg" width="36" height="36" alt=""> | **Testudo** | Intercepta proyectiles hostiles dentro de la formación. | 23 s |
| <img src="docs/media/equipamiento/bastion_ram.svg" width="36" height="36" alt=""> | **Ariete de acero** | Carga de frente y desplaza a enemigos comunes sin atravesar obstáculos. | 12 s |
| <img src="docs/media/equipamiento/bastion_quake.svg" width="36" height="36" alt=""> | **Fractura** | Rompe el terreno en tres pulsos de impacto frente al piloto. | 14 s |
| <img src="docs/media/equipamiento/bastion_ricochet.svg" width="36" height="36" alt=""> | **Rebote de placa** | Recicla proyectiles cercanos en una salva de fragmentos propia. | 14 s |
| <img src="docs/media/equipamiento/bastion_contract.svg" width="36" height="36" alt=""> | **Juramento orbital** | Refuerza al aliado cercano más herido y se protege si va solo. | 21 s |
| <img src="docs/media/equipamiento/vector_afterburn.svg" width="36" height="36" alt=""> | **Postcombustión** | Impulso largo en la dirección del movimiento, con estela dañina. | 7 s |
| <img src="docs/media/equipamiento/vector_reversal.svg" width="36" height="36" alt=""> | **Contravector** | Retrocede con una corta ventana de protección y dispara por delante. | 10 s |
| <img src="docs/media/equipamiento/vector_lens.svg" width="36" height="36" alt=""> | **Esquiva cinética** | Esquiva brevemente y desvía los proyectiles cercanos. | 13 s |
| <img src="docs/media/equipamiento/vector_slingshot.svg" width="36" height="36" alt=""> | **Honda inercial** | Salta de lado alrededor del objetivo sin atravesar obstáculos. | 10 s |
| <img src="docs/media/equipamiento/vector_split.svg" width="36" height="36" alt=""> | **Doble trayectoria** | Dispara dos abanicos opuestos desde posiciones laterales. | 9 s |
| <img src="docs/media/equipamiento/vector_overdrive.svg" width="36" height="36" alt=""> | **Motor de fase** | Elimina la parálisis y recorta la recarga de las otras ranuras. | 15 s |
| <img src="docs/media/equipamiento/harpoon_tether.svg" width="36" height="36" alt=""> | **Ancla de caza** | Engancha al objetivo y arrastra enemigos comunes hacia el piloto. | 10 s |
| <img src="docs/media/equipamiento/harpoon_needle.svg" width="36" height="36" alt=""> | **Aguja de vacío** | Perfora a los enemigos que estén alineados con el objetivo. | 11 s |
| <img src="docs/media/equipamiento/harpoon_salvo.svg" width="36" height="36" alt=""> | **Caza de enjambre** | Rodea al objetivo con misiles rastreadores. | 12 s |
| <img src="docs/media/equipamiento/harpoon_lance.svg" width="36" height="36" alt=""> | **Lanza de juicio** | Castiga a un solo objetivo, con potencia extra desde lejos. | 15 s |
| <img src="docs/media/equipamiento/harpoon_mine.svg" width="36" height="36" alt=""> | **Mina de pulso** | Detona una carga a media distancia con dos zonas de impacto. | 12 s |
| <img src="docs/media/equipamiento/harpoon_scatter.svg" width="36" height="36" alt=""> | **Flor de fragmentos** | Rocía metralla alrededor del objetivo en todas direcciones. | 9 s |
| <img src="docs/media/equipamiento/andromeda_chain.svg" width="36" height="36" alt=""> | **Tormenta de iones** | Encadena relámpagos sobre hasta cinco enemigos cercanos. | 12 s |
| <img src="docs/media/equipamiento/andromeda_singularity.svg" width="36" height="36" alt=""> | **Colapso prismático** | Ralentiza a los enemigos cercanos y desata una onda de daño. | 15 s |
| <img src="docs/media/equipamiento/andromeda_comet.svg" width="36" height="36" alt=""> | **Cometa azul** | Lanza una salva que atraviesa objetivos. | 9 s |

### Armas principales

| Icono | Arma | Qué hace |
| :---: | --- | --- |
| <img src="docs/media/equipamiento/standard.svg" width="36" height="36" alt=""> | **PULSADOR** | Arma de serie equilibrada; lista desde la primera partida. |
| <img src="docs/media/equipamiento/rockets.svg" width="36" height="36" alt=""> | **COMETA** | Cohetes con daño de área al impacto. |
| <img src="docs/media/equipamiento/burst.svg" width="36" height="36" alt=""> | **TRÍADA** | Ráfagas de proyectiles concentrados. |
| <img src="docs/media/equipamiento/lance.svg" width="36" height="36" alt=""> | **HILO ESTELAR** | Disparos veloces que atraviesan enemigos. |
| <img src="docs/media/equipamiento/scatter.svg" width="36" height="36" alt=""> | **REFRACTOR** | Abanico de proyectiles, eficaz de cerca. |
| <img src="docs/media/equipamiento/andromeda_nebula.svg" width="36" height="36" alt=""> | **Ráfaga Nebular** | Ráfaga de tres proyectiles; perforación. |
| <img src="docs/media/equipamiento/andromeda_graviton.svg" width="36" height="36" alt=""> | **Mortero gravitónico** | Impacto con explosión gravitónica. |
| <img src="docs/media/equipamiento/andromeda_pulsar.svg" width="36" height="36" alt=""> | **Pulso del vacío** | Abanico perforante con rebote. |

<!-- ABILITIES-END -->

### Habilidades exclusivas de especialistas

Cada especialista empieza con su habilidad **innata** y encuentra otras cinco exclusivas durante la partida. Las recargas de las tablas son de nivel 1, antes de mejoras. Explorador usa únicamente el catálogo de 20 habilidades de la tabla anterior.

<details>
<summary><strong>Aurora</strong> · Sanidad de campo (6 habilidades)</summary>

| Icono | Habilidad | Qué hace | Recarga base |
| :---: | --- | --- | ---: |
| <img src="docs/media/equipamiento/aurora_lattice.svg" width="36" height="36" alt=""> | **Red vital** · innata | Cura al equipo, con más efecto para quien tenga menos vida. | 24 s |
| <img src="docs/media/equipamiento/aurora_tonic.svg" width="36" height="36" alt=""> | **Suero centella** | Cura y elimina la corrosión del aliado más herido. | 18 s |
| <img src="docs/media/equipamiento/aurora_prism.svg" width="36" height="36" alt=""> | **Prisma de amparo** | Protege con un escudo a aliados cercanos. | 19 s |
| <img src="docs/media/equipamiento/aurora_sanctum.svg" width="36" height="36" alt=""> | **Santuario polar** | Crea un anillo de auxilio que frena a los enemigos cercanos sin moverlos. | 21 s |
| <img src="docs/media/equipamiento/aurora_pulse.svg" width="36" height="36" alt=""> | **Triaje celeste** | Dispara una descarga desde cada aliado vivo cercano. | 17 s |
| <img src="docs/media/equipamiento/aurora_suture.svg" width="36" height="36" alt=""> | **Sutura de emergencia** | Devuelve más vida cuanto más herida esté Aurora; limpia su corrosión. | 23 s |

</details>

<details>
<summary><strong>Bastión</strong> · Vanguardia pesada (6 habilidades)</summary>

| Icono | Habilidad | Qué hace | Recarga base |
| :---: | --- | --- | ---: |
| <img src="docs/media/equipamiento/bastion_bulwark.svg" width="36" height="36" alt=""> | **Baluarte** · innata | Despliega un escudo pesado y lanza a los enemigos comunes hacia atrás. | 18 s |
| <img src="docs/media/equipamiento/bastion_aegis.svg" width="36" height="36" alt=""> | **Testudo** | Intercepta proyectiles hostiles dentro de la formación. | 23 s |
| <img src="docs/media/equipamiento/bastion_ram.svg" width="36" height="36" alt=""> | **Ariete de acero** | Carga de frente y desplaza a enemigos comunes sin atravesar obstáculos. | 12 s |
| <img src="docs/media/equipamiento/bastion_quake.svg" width="36" height="36" alt=""> | **Fractura** | Rompe el terreno en tres pulsos de impacto frente al piloto. | 14 s |
| <img src="docs/media/equipamiento/bastion_ricochet.svg" width="36" height="36" alt=""> | **Rebote de placa** | Recicla proyectiles cercanos en una salva de fragmentos propia. | 14 s |
| <img src="docs/media/equipamiento/bastion_contract.svg" width="36" height="36" alt=""> | **Juramento orbital** | Refuerza al aliado cercano más herido y se protege si va solo. | 21 s |

</details>

<details>
<summary><strong>Vector</strong> · Interceptor (6 habilidades)</summary>

| Icono | Habilidad | Qué hace | Recarga base |
| :---: | --- | --- | ---: |
| <img src="docs/media/equipamiento/vector_afterburn.svg" width="36" height="36" alt=""> | **Postcombustión** · innata | Impulso largo en la dirección del movimiento, con estela dañina. | 7 s |
| <img src="docs/media/equipamiento/vector_reversal.svg" width="36" height="36" alt=""> | **Contravector** | Retrocede con una corta ventana de protección y dispara por delante. | 10 s |
| <img src="docs/media/equipamiento/vector_lens.svg" width="36" height="36" alt=""> | **Esquiva cinética** | Esquiva brevemente y desvía los proyectiles cercanos. | 13 s |
| <img src="docs/media/equipamiento/vector_slingshot.svg" width="36" height="36" alt=""> | **Honda inercial** | Salta de lado alrededor del objetivo sin atravesar obstáculos. | 10 s |
| <img src="docs/media/equipamiento/vector_split.svg" width="36" height="36" alt=""> | **Doble trayectoria** | Dispara dos abanicos opuestos desde posiciones laterales. | 9 s |
| <img src="docs/media/equipamiento/vector_overdrive.svg" width="36" height="36" alt=""> | **Motor de fase** | Elimina la parálisis y recorta la recarga de las otras ranuras. | 15 s |

</details>

<details>
<summary><strong>Arpón</strong> · Cazador de élite (6 habilidades)</summary>

| Icono | Habilidad | Qué hace | Recarga base |
| :---: | --- | --- | ---: |
| <img src="docs/media/equipamiento/harpoon_tether.svg" width="36" height="36" alt=""> | **Ancla de caza** · innata | Engancha al objetivo y arrastra enemigos comunes hacia el piloto. | 10 s |
| <img src="docs/media/equipamiento/harpoon_needle.svg" width="36" height="36" alt=""> | **Aguja de vacío** | Perfora a los enemigos que estén alineados con el objetivo. | 11 s |
| <img src="docs/media/equipamiento/harpoon_salvo.svg" width="36" height="36" alt=""> | **Caza de enjambre** | Rodea al objetivo con misiles rastreadores. | 12 s |
| <img src="docs/media/equipamiento/harpoon_lance.svg" width="36" height="36" alt=""> | **Lanza de juicio** | Castiga a un solo objetivo, con potencia extra desde lejos. | 15 s |
| <img src="docs/media/equipamiento/harpoon_mine.svg" width="36" height="36" alt=""> | **Mina de pulso** | Detona una carga a media distancia con dos zonas de impacto. | 12 s |
| <img src="docs/media/equipamiento/harpoon_scatter.svg" width="36" height="36" alt=""> | **Flor de fragmentos** | Rocía metralla alrededor del objetivo en todas direcciones. | 9 s |

</details>


**Excluir habilidades** está en **Hangar → Mejoras**. Desbloquea la primera ranura por 3.000 neones y la segunda por 6.000. Puedes cambiar o vaciar la selección gratis. Las habilidades seleccionadas no aparecen entre las ofertas de tu próxima partida; no quita nada durante una partida y no admite duplicados ni habilidades iniciales equipadas.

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

El disparo es automático. En cooperativo cada piloto tiene su propia EXP, nivel, habilidades, vida y recargas. El panel vertical muestra daño, regeneración, blindaje, cadencia, velocidad, recarga, XP, alcance del imán, proyectiles, perforación y escudo. Los indicadores de agujeros negros y núcleos no cubren la barra de habilidades. El último impacto de una baja da EXP al piloto que lo hizo, y los cristales y satélites dan EXP a quien los recoge o reclama. Si varios suben de nivel a la vez, eligen en paralelo; al confirmar, aparece el nombre de quien todavía tiene una elección pendiente. En el mismo teclado la vista se divide al separarse y se vuelve a unir al acercarse. Acércate unos dos segundos a un aliado caído para reanimarlo.

### Progresión y objetivos de una run

- **Supervivencia.** El mapa sin bordes se divide en cuatro biomas cuyo color se funde al cruzar los ejes. Los meteoritos y planetas bloquean el paso; los escasos soles y agujeros de gusano atraen al piloto si entra en su halo y hacen más daño cerca del núcleo. Los agujeros de gusano no teletransportan. Hay un satélite garantizado cerca del inicio y otros dispersos por el mapa. Quédate dentro de su alcance 1,8 s seguidos para conseguir XP y hasta 28 HP de curación. Si te alejas, el progreso se reinicia; una vez reclamado desaparece para esa run. El mapa no dibuja círculos de alcance para pozos, soles, astros ni satélites. [Captura del satélite](docs/media/actual/satelite-en-recogida.webp) · [Captura del agujero de gusano](docs/media/actual/agujero-de-gusano.webp).
- **Habilidades.** Empiezas con cuatro ranuras. Las dos primeras pueden llevar una habilidad inicial si las desbloqueas por 3.000 y 6.000 neones y las eliges desde Mejoras. Aprendizaje aumenta la XP y el Imán mejora su recogida. Las primeras cuatro subidas permiten completar el equipo y, después, aparecen cartas de habilidad en niveles alternos. Cada elección incluye al menos dos mejoras pasivas o de arma y como máximo una habilidad. Disparo múltiple, munición perforante y aceleración de proyectiles se ganan durante la partida. Derrotar enemigos da XP directa además de los cristales. No puedes reemplazar una habilidad durante una partida: puedes subirla de rango o fusionarla. Configura tus exclusiones en el hangar antes de despegar. Tanto las habilidades iniciales como las exclusiones se seleccionan por su icono, con el nombre y el estado de cada opción. Cada habilidad puede alcanzar el rango 4; el gris de la ranura muestra la recarga y el borde azul indica que todos sus efectos están al máximo. Una recarga nunca baja de 2 s. Los orbes orbitan al piloto también en movimiento.
- **Mejoras de partida.** Daño, vida máxima, velocidad, regeneración, imán, recarga, cadencia, armadura y ganancia de XP se pueden mejorar repetidamente, pero solo en la run actual. Las mejoras usan las estadísticas iniciales del piloto como base. Cada Casco Reforzado reduce un 8 % del daño que todavía te llegaba; la protección acumulada nunca da inmunidad.
- **Rupturas.** El reloj cuenta tiempo activo en el mapa principal y el combate final, no pausas, elecciones ni arenas de agujero negro. Puede aparecer un portal por el temporizador de 3:05 o antes si alcanzas el nivel requerido, respetando al menos dos minutos entre apariciones. Si queda fuera de cámara, verás una flecha con su distancia. En la arena tienes 90 s para derrotar al jefe: recoge su núcleo de XP, elige tus mejoras y vuelve al punto de entrada. Si tienes al menos dos ranuras compatibles, elige tú qué pareja fusionar. La fusión irreversible conserva sus rangos, libera una ranura y combina hasta cuatro efectos, visibles en una cuadrícula 2×2. Si no vences a tiempo o cae todo el equipo, vuelves al mapa sin el botín y la run continúa.
- **Satélite cartógrafo.** Solo hay uno por mapa, entre los cuadrantes 5 y 6 de distancia desde el origen. Su antena dorada y el casco vertical lo distinguen del satélite de asistencia. Mantente cerca 1,8 s para triangular **TON 618 o Sagitario A\***. La ruta aparece junto al cuadrante con flecha y distancia, se comparte con la tripulación y se conserva al reanudar. No da XP ni vida. [Captura del cartógrafo](docs/media/actual/satelite-cartografo.webp) · [Ruta en el HUD](docs/media/actual/ruta-cartografica.webp).
- **Encuentros estelares.** Una vez por mapa, TON 618 lleva a La Oscuridad; Betelgeuse, al Corazón de la Supernova; y Sagitario A*, a la Serpiente del Centro Galáctico. Sus focos son mucho mayores que los peligros ordinarios. Acércate a la señal para descubrirlos; en cada duelo hay que vencer para volver al mapa. Si cae toda la tripulación, acaba la partida. El [atlas](docs/ATLAS_DEL_ESPACIO.md#sol-agujero-de-gusano-y-ton-618) explica los ataques.
- **Telemetría.** Debajo de HP y XP puedes ver el daño del arma, regeneración, armadura, cadencia, velocidad, recarga, ganancia de XP y multidisparo. La pausa añade daño infligido y recibido, tiempo, daño a La Eternidad y el resto de datos del vuelo. Partidas guarda las 10 más recientes y muestra el minuto de victoria sobre La Eternidad cuando la derrotas.
- **Retirada.** Desde la pausa se pueden consultar las estadísticas y abandonar. Conservas la mitad de los neones redondeada hacia abajo. Si es la **última** partida y la dejaste desde la pausa en solitario o a teclado compartido, puedes reanudarla **una sola vez** desde **Partidas** en el mismo navegador. Si vuelves a abandonar esa partida, ya no se podrá recuperar. Una continuación no suma al ranking ni a los contratos; no se vuelve a pagar lo ya cobrado. No se pueden reanudar salas de red o derrotas.
- **La Eternidad.** A los **20:00** entras en el **Espejo Celeste**. Hasta el **40:00** el jefe es invulnerable, pero tus impactos cuentan para el ranking. A los 40 minutos se abre su núcleo: tiene **4.500.000 PV** y recibe daño ×100 mientras está expuesto. El ranking sigue usando daño base, sin multiplicador ni exceso del golpe final. El enfurecimiento acelera y refuerza sus ataques antes y después de abrirse el núcleo; los Ecos llegan cada vez más rápido y su límite simultáneo sube poco a poco. El daño a los Ecos no suma al récord. La Matriz del Eco despliega perseguidores y el Forjador del Vacío trae tiradores, con marcas antes de que aparezcan. Sal de los círculos de salto y de meteoros, esquiva el rayo que gira y busca la sombra de un pilar cuando anuncie la onda expansiva: ni el impulso ni el escudo te permiten esquivarla sin cobertura.
- **Neones y contratos.** Ganas neones por tiempo, bajas, rupturas y por alcanzar los minutos 5, 10, 15 y 20. Llegar a La Eternidad ya vale al menos 1.400 neones y su daño no afecta al premio. Las oleadas normales aumentan la presión casi hasta el minuto 20; las arenas especiales conservan sus propios ataques. Hay dos contratos diarios y dos semanales activos: los diarios se renuevan a las 00:00 UTC y los semanales el lunes a las 00:00 UTC. El momento en que termina la run determina a qué periodo suma. Reclama antes de que caduquen. El progreso de invitado se queda en el navegador; el de una cuenta se guarda en Supabase y no se mezcla con el de invitado.

## Atlas del espacio

Abre el [atlas completo](docs/ATLAS_DEL_ESPACIO.md) para consultar cada bioma, estructura, peligro, nave y arena. Las láminas usan el arte y los efectos del juego, no ilustraciones de referencia.

| Estructuras y objetos | Estrellas, gravedad y gas |
| --- | --- |
| [![Satélites, cinturones y otros objetos del mapa](docs/media/espacio-estructuras.webp)](docs/media/espacio-estructuras.webp) | [![Fuentes de gravedad y nubes del mapa](docs/media/espacio-gravedad.webp)](docs/media/espacio-gravedad.webp) |
| **Biomas** | **Arenas y portales** |
| [![Cuatro biomas del mapa y sus paisajes](docs/media/espacio-biomas.webp)](docs/media/espacio-biomas.webp) | [![Rupturas, Espejo Celeste y arena de TON 618](docs/media/espacio-arenas.webp)](docs/media/espacio-arenas.webp) |

## Expediciones y armamento

Sal del área inicial para descubrir naves a la deriva. Entra por el centro de una nave para abordar y derrota a su jefe antes de que expire el encuentro. Los círculos marcan el punto de impacto, las líneas anticipan rayos y los abanicos y coronas dejan huecos por los que esquivar. El **Rayo Corrosivo** verde del Arca Verdín causa daño adicional durante **3 s** si alcanza al piloto. Si pierdes, vuelves al mapa sin botín.

| Nave | Jefe de abordaje | Arma al ganar | Disparo |
| --- | --- | --- | --- |
| Forja Nómada | Vigía de Escoria | **Cometa** | Cohetes de área al impacto. |
| Arca Verdín | Corazón de Cobre | **Tríada** | Ráfagas de tres pulsos. |
| Eco Abisal | Custodio del Eco | **Hilo Estelar** | Proyectil rápido y perforante. |
| Prisma Fugitivo | Máscara del Prisma | **Refractor** | Cinco pulsos cortos en abanico. |

[![Cuatro naves, sus jefes y armas de abordaje](docs/media/espacio-abordajes.webp)](docs/media/espacio-abordajes.webp)

Cada cubierta tiene **secuaces pequeños** y **un subjefe a la vez**, junto al jefe principal. Los refuerzos son limitados y llegan mediante avisos en el suelo. No entregan botín repetible ni sustituyen el arma original de la nave.

| Nave | Subjefes | Ataques |
| --- | --- | --- |
| Forja Nómada | Mariscal de Escoria, Sabueso de Brasas | Mortero y proyectiles en cruz; fuego curvo y explosión cercana. |
| Arca Verdín | Micelio Cobre, Corteza Centinela | Anillo venenoso, esporas retardadas y abanicos de espinas. |
| Eco Abisal | Sastre Abisal, Espectro de Fosa | Haz de agujas, fisuras marcadas y proyectiles guiados. |
| Prisma Fugitivo | Arlequín de Cristal | Abanicos curvos, anillos y haz de refracción. |

[![Siete subjefes de abordaje con sus sprites del juego](docs/media/bestiario-abordajes.webp)](docs/media/bestiario-abordajes.webp)

Capturas de combate: [Forja Nómada](docs/media/actual/abordaje-forja.webp) · [Arca Verdín](docs/media/actual/abordaje-arca.webp) · [Eco Abisal](docs/media/actual/abordaje-eco.webp) · [Prisma Fugitivo](docs/media/actual/abordaje-prisma.webp).

El arma sustituye el disparo automático durante la run y se instala al ganar; no ocupa una ranura de habilidad ni modifica el traje. Otra victoria de abordaje puede cambiarla. Al empezar otra partida recuperas el arma configurada en el hangar, o el Pulsador si no has elegido otra.

El primer satélite está cerca del despegue, con señal visible; permanece cerca **1,8 s** para reclamar XP y vida. Una barra bajo el satélite muestra el progreso. Las nubes verdes disminuyen la velocidad mientras las atraviesas y las paredes de asteroides son sólidas, pero tienen extremos por los que salir.

## Cooperativo en red

Con dos, tres o cuatro pilotos conectados, las oleadas generan **×2, ×3 o ×4 enemigos** y crece el límite de enemigos simultáneos. Los enemigos comunes conservan su vida individual; los jefes ganan resistencia para la tripulación. El anfitrión sigue resolviendo el combate, pero los invitados reciben estados compactos y ven el movimiento interpolado entre actualizaciones. Si hay una pestaña abierta con una versión anterior, recargad todos y cread una sala nueva.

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
   9. [`202612120001_crew_rooms.sql`](supabase/migrations/202612120001_crew_rooms.sql): salas privadas de hasta cuatro pilotos.
   10. [`202612120002_pilot_training.sql`](supabase/migrations/202612120002_pilot_training.sql): entrenamiento y habilidades iniciales.
   11. [`202612120003_eternity_ranking.sql`](supabase/migrations/202612120003_eternity_ranking.sql): daño personal a La Eternidad.
   12. [`202612200001_run_rewards.sql`](supabase/migrations/202612200001_run_rewards.sql): neones por hitos de supervivencia.
   13. [`202612200002_primary_weapon.sql`](supabase/migrations/202612200002_primary_weapon.sql): selector de arma inicial.
   14. [`202612200003_auto_skill.sql`](supabase/migrations/202612200003_auto_skill.sql): Autohabilidad.
   15. [`20261220145216_run_history.sql`](supabase/migrations/20261220145216_run_history.sql): historial privado y ranking por partida.
   16. [`20261220150341_skill_exclusions.sql`](supabase/migrations/20261220150341_skill_exclusions.sql): dos exclusiones permanentes por piloto.
   17. [`202612210001_ton_cosmetic.sql`](supabase/migrations/202612210001_ton_cosmetic.sql): trofeo Horizonte Oscuro para la cuenta.
   18. [`202612210002_pilot_roster.sql`](supabase/migrations/202612210002_pilot_roster.sql): reclutamiento y configuraciones por piloto; aplica esta migración antes de publicar para habilitar las cuentas online.
   19. [`202612210003_more_contracts.sql`](supabase/migrations/202612210003_more_contracts.sql): amplía los contratos sin reiniciar reclamaciones ni progreso.
   20. [`202612210004_recruitment_batches.sql`](supabase/migrations/202612210004_recruitment_batches.sql): reclutamiento ponderado y liquidación atómica de lotes y devoluciones.
   21. [`202612210005_specialist_piece_colors.sql`](supabase/migrations/202612210005_specialist_piece_colors.sql): colores por pieza sin sustituir el color guardado de los especialistas.
   22. [`20261221006_explorer_arsenal.sql`](supabase/migrations/202612210006_explorer_starter_pool.sql): arsenal y habilidades del Explorador.
   23. [`20261221007_pilot_shapes.sql`](supabase/migrations/202612210007_pilot_shapes.sql): más formas para los cinco pilotos.
   24. [`20261221008_pilot_colors_outfits.sql`](supabase/migrations/202612210008_pilot_colors_outfits.sql): más colores y conjuntos de evento compartidos.
   25. [`20261221009_hero_outfits.sql`](supabase/migrations/202612210009_hero_outfits.sql): tres conjuntos de héroes y protección de los conjuntos completos frente a cambios por pieza.
2. En **Realtime Settings**, deshabilita **Allow public access** solo en el proyecto dedicado. Las salas online usan canales privados autorizados para hasta cuatro integrantes.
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
- `node scripts/export-ability-atlas.cjs` regenera la tabla de habilidades y armas usando los SVG reales del juego.

Si Git avisa de «dubious ownership» en el disco G:, ejecuta solo para esa operación, sin cambiar la configuración global: `git -c "safe.directory=G:/Juegos/NEON SURVIVOR" status`. Agrupa los cambios en commits por bloque y no publiques hasta que se indique.

## Supervivencia tras La Eternidad

Al derrotarla por primera vez, el portal de regreso se abre con partículas y anillos de luz. Al cruzarlo conservas salud, nivel, habilidades, equipo y el tiempo del viaje. El mapa normal vuelve y las oleadas continúan: cada oleada incorpora Ecos y cada tercera oleada puede reaparecer La Eternidad, más fuerte. Los daños posteriores no duplican el récord de la primera Eternidad; el historial guarda el minuto de su primera derrota y el tiempo total de resistencia.

Los Ecos tienen ataques propios: Heraldo, ráfaga radial; Segador, carril de corte; Oráculo, abanico concentrado; Centinela del Vacío, cuatro rieles con hueco central; Hidra Tóxica, zonas de esporas; Quebrantador, grietas entrecruzadas; Guadaña Carmesí, arco de nueve proyectiles; Núcleo Gravítico, colapso circular y proyectiles radiales. Todos anticipan sus ataques.

Los enemigos normales tienen una escala visual un 12 % mayor sin alterar su radio de colisión, y los conjuntos de Thor e Iron Man ya no muestran sus accesorios separados.

## Campaña: Andrómeda

### Cómo se desbloquea y qué se guarda

1. **Derrota a La Eternidad en solitario en la Vía Láctea.** Su núcleo queda expuesto al minuto **40**. Sobrevivir hasta entonces no basta: la partida debe terminar en victoria, sin reanudar una retirada ni usar un modo de prueba.
2. En **Jugar**, cambia de galaxia con las flechas o con un deslizamiento; también puedes seleccionarla desde **Mapas**. Elige **Andrómeda** y pulsa **Jugar en solitario**. Los cuatro biomas son regiones de un mapa continuo; las fichas del atlas no son niveles ni puntos de aparición seleccionables.
3. **Vence a El Prisma Viviente** para desbloquear a **Refractor**. No sale en la ruleta. La primera victoria contra La Eternidad concede **12 créditos de campaña**. La primera victoria contra el Prisma da **20**, y las siguientes dan **6**.

La campaña de Andrómeda es solo para un jugador. Los desbloqueos, el piloto equipado para la campaña, los créditos y las mejoras se guardan en **ese navegador**, no se sincronizan entre dispositivos y no cambian los neones ni el ranking en línea. Las victorias antiguas no se importan automáticamente.

### Biomas, armas y enemigos

| Bioma | Terreno y peligro | Arma del bioma | Enemigo principal |
| --- | --- | --- | --- |
| **Mar de Cristal** | Rocas de cuarzo sólidas y cachés recuperables. | **Aguja de Cuarzo**: puede rebotar hasta dos veces entre objetivos. | **Depredador de cuarzo**: acelera cuando está herido y al caer se divide en dos esquirlas. |
| **Cinturón Magnético** | Campos que atraen y ralentizan al piloto. | **Acople de Polaridad**: impacto con daño de área. | **Médula magnética**: lanza tres proyectiles que se curvan hacia el objetivo. |
| **Falla Ionizada** | Conductos que avisan antes de emitir pulsos dañinos. | **Lanza de Iones**: dos disparos rápidos que perforan. | **Avispa de la falla**: zigzaguea y dispara hacia atrás al iniciar la embestida. |
| **Corona Prismática** | Corrientes prismáticas que aceleran el movimiento. | **Abanico Especular**: tres disparos abiertos con hasta un rebote. | **Cometa de espejo**: toma distancia cuando te acercas y dispara dos proyectiles curvos. |

La **Esquirla viva** también puede aparecer en cualquiera de los cuatro biomas: es pequeña, veloz y se acerca en zigzag. El arma de los pilotos normales cambia al cruzar el límite de un bioma; **Refractor no usa las armas regionales** y conserva su configuración. La niebla, el color y los detalles del fondo se mezclan gradualmente al pasar de una región a otra. [Captura de una frontera difuminada](docs/media/actual/andromeda-transicion.webp).

| Mar de Cristal | Cinturón Magnético |
| --- | --- |
| [![Vuelo por el Mar de Cristal](docs/media/actual/andromeda-cristal.webp)](docs/media/actual/andromeda-cristal.webp) | [![Vuelo por el Cinturón Magnético](docs/media/actual/andromeda-magnetico.webp)](docs/media/actual/andromeda-magnetico.webp) |
| **Falla Ionizada** | **Corona Prismática** |
| [![Vuelo por la Falla Ionizada](docs/media/actual/andromeda-ionizada.webp)](docs/media/actual/andromeda-ionizada.webp) | [![Vuelo por la Corona Prismática](docs/media/actual/andromeda-prismatica.webp)](docs/media/actual/andromeda-prismatica.webp) |

<details>
<summary>Capturas reales de los cinco enemigos</summary>

| Depredador de cuarzo y Esquirla viva | Médula magnética |
| --- | --- |
| [![Depredadores de cuarzo y esquirlas vivas en partida](docs/media/actual/andromeda-arte-depredadores.webp)](docs/media/actual/andromeda-arte-depredadores.webp) | [![Médula magnética en partida](docs/media/actual/andromeda-arte-medula.webp)](docs/media/actual/andromeda-arte-medula.webp) |
| **Avispa de la falla** | **Cometa de espejo** |
| [![Avispa de la falla en partida](docs/media/actual/andromeda-arte-avispa.webp)](docs/media/actual/andromeda-arte-avispa.webp) | [![Cometa de espejo en partida](docs/media/actual/andromeda-arte-cometa.webp)](docs/media/actual/andromeda-arte-cometa.webp) |

</details>

### Minijefes y jefe final

- **Celador de Polaridad:** aparece al recorrer el Cinturón Magnético a partir de **1:20**. Dos rieles visibles anuncian hacia dónde convergerá el ataque.
- **Nido Iónico:** aparece al recorrer la Falla Ionizada a partir de **1:20**. Dibuja las zonas de impacto y detona las minas por turnos. Ambos minijefes aparecen una sola vez por partida. Al vencerlos consigues hasta **22 PV** de curación y **+1 de perforación**, sin superar el tope de esa mejora.
- **El Prisma Viviente:** aparece al **20:00** en una expedición normal. Tiene **16.000 PV en solitario**, es vulnerable desde que aparece y cambia de fase al **67 %** y al **34 %** de vida. Alterna rayos que se desvían en pilares con ráfagas radiales. Sus trazos muestran por dónde irá el rayo antes del impacto.

| Celador de Polaridad | Nido Iónico |
| --- | --- |
| [![Ataque anunciado del Celador de Polaridad](docs/media/actual/andromeda-celador.webp)](docs/media/actual/andromeda-celador.webp) | [![Minas anunciadas del Nido Iónico](docs/media/actual/andromeda-nido-ionico.webp)](docs/media/actual/andromeda-nido-ionico.webp) |

[![El Prisma Viviente en combate](docs/media/actual/andromeda-prisma.webp)](docs/media/actual/andromeda-prisma.webp)

### Objetos y peligros del mapa

| Objeto | Cómo funciona |
| --- | --- |
| [Asteroide facetado](docs/media/actual/andromeda-objeto-asteroid.webp) | El núcleo es sólido, aunque los fragmentos flotan alrededor. Rodéalo. |
| [Pliegue bitonal](docs/media/actual/andromeda-objeto-wormhole.webp) | Pareja de agujeros de gusano: entras por uno y sales en una posición segura junto al otro. No puedes encadenar saltos inmediatamente. |
| [Estrella de pulso](docs/media/actual/andromeda-objeto-star.webp) | Avisa antes de cada descarga cercana. Sal de su radio antes del pulso. |
| [Sonda resonante](docs/media/actual/andromeda-objeto-relic.webp) | Mantente cerca para completar el escaneo. Se reclama una vez y da XP y curación. |
| [Nube de óxido vivo](docs/media/actual/andromeda-objeto-veneno-activo.webp) | Gas verde móvil que deja tu velocidad al **63 %** y causa daño periódico dentro. La exposición termina al salir; el gas de la Vía Láctea sigue ralentizando sin envenenar. |

### Refractor: piloto exclusivo y entrenamiento

[Refractor en partida](docs/media/actual/andromeda-refractor.webp) se especializa en el control de grupos. Su arma de serie, **Emisor facetado**, dispara un abanico de tres proyectiles perforantes. Su suministro **Condensador óptico** concede un escudo temporal de **14 PV**. Su habilidad innata es **Pulso Espejo**.

| Habilidad | Qué hace |
| --- | --- |
| **Pulso Espejo** | Refleja proyectiles enemigos en un cono frontal; si no encuentra ninguno, dispara dos fragmentos. |
| **Vórtice Iónico** | Proyecta un campo que atrae y ralentiza enemigos comunes. |
| **Cizalla cromática** | Lanza dos cortes cruzados que solo golpean una vez a cada enemigo. |
| **Bóveda de facetas** | Da un escudo y convierte proyectiles cercanos absorbidos en una descarga radial. |
| **Difracción** | Lanza fragmentos desde ambos flancos hacia el objetivo. |
| **Espectro residual** | Crea una descarga de área que hace más daño a los enemigos ya ralentizados. |

Tiene su propio aspecto, equipamiento y mejoras. En **Mejoras** puedes gastar créditos de campaña en vida, daño, velocidad, regeneración, armadura, recarga, XP e imán, hasta el **rango 10** en Andrómeda. Al desbloquear la galaxia, las barras de las mejoras existentes se amplían a diez rangos. Los nuevos rangos deben comprarse con créditos de campaña. También se abren tres nuevas habilidades de combate y tres armas seleccionables por piloto: Ráfaga Nebular, Mortero gravitónico y Pulso del vacío. Los pilotos normales amplían una mejora una vez alcanzado el rango base 5; Refractor empieza desde cero y sigue su propio coste. Las mejoras de campaña no alteran las partidas de la Vía Láctea.

| Refractor en Taquilla | Mejoras de campaña |
| --- | --- |
| [![Refractor en la Taquilla de campaña](docs/media/actual/andromeda-taquilla.webp)](docs/media/actual/andromeda-taquilla.webp) | [![Entrenamiento de Andrómeda con rangos ampliados](docs/media/actual/andromeda-mejoras.webp)](docs/media/actual/andromeda-mejoras.webp) |

<details>
<summary>Modo de prueba local y origen de las imágenes</summary>

- Abre `http://127.0.0.1:4179/?andromeda-test=1` (o cambia el puerto al de tu servidor local). Selecciona **Andrómeda → Jugar en solitario**. El Prisma aparece a los **2 minutos** y los minijefes se habilitan a partir de los **20 segundos**. La entrada de prueba de bucle local no concede neones, no desbloquea contenido y no guarda el historial ni el ranking.
- Las imágenes son capturas del juego en Chrome, no arte conceptual. Más detalle del terreno: [formaciones del Mar de Cristal](docs/media/actual/andromeda-arte-cuarzo.webp). Véase [el procedimiento para repetir las capturas](TESTING.md#capturas-del-readme).

</details>
