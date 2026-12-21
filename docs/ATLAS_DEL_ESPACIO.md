# Atlas del espacio

[Volver al README](../README.md) · [Controles y guía rápida](../public/como-jugar.html) · [Guía de enemigos](GUIA_ENEMIGOS.md)

El mapa no tiene bordes y cada partida recoloca buena parte de sus señales. Este atlas sirve para reconocer qué objeto estás viendo y decidir si acercarte o apartarte. Las láminas usan sprites, cubiertas y fondos del motor del juego: son escenas de referencia, no capturas de una partida competitiva.

- [01 · Regiones de vuelo](#regiones-de-vuelo)
- [02 · Estructuras y suministros](#estructuras-y-suministros)
- [03 · Sol, agujero de gusano y TON 618](#sol-agujero-de-gusano-y-ton-618)
- [04 · Las cuatro naves de abordaje](#las-cuatro-naves-de-abordaje)
- [05 · Portales y arenas](#portales-y-arenas)

## Regiones de vuelo

[![Cuatro vistas del mapa con el fondo de Órbita Cero, Nebulosa Violeta, Anillos de Ío y Cinturón Esmeralda](media/espacio-biomas.webp)](media/espacio-biomas.webp)

| Región | Qué ves al cruzar |
| :-- | :-- |
| **Órbita Cero** | El azul oscuro de la zona de despegue, con el primer satélite cerca de la salida. |
| **Nebulosa Violeta** | Polvo púrpura, con el mismo terreno procedural que el resto del mapa. |
| **Anillos de Ío** | Tonos cobrizos y ámbar; no es una arena separada. |
| **Cinturón Esmeralda** | Verde profundo y destellos turquesa. En esta vista se ve un sol. |

Los cuatro fondos se mezclan suavemente al cruzar los ejes. El color identifica la zona, no qué enemigos o eventos pueden aparecer en ella. Los puntitos del fondo son estrellas decorativas; los soles brillantes del siguiente apartado sí afectan al vuelo.

## Estructuras y suministros

[![Asteroide, planeta anillado, cinturón de roca, satélite, nube de gas y tres recogibles](media/espacio-estructuras.webp)](media/espacio-estructuras.webp)

| Elemento | Qué hace |
| :-- | :-- |
| **Asteroide** | Obstáculo sólido aislado. Rodea su cuerpo antes de acelerar: bloquea el paso y los disparos. |
| **Planeta anillado** | Variante mayor del asteroide, reconocible por su anillo. Su cuerpo es sólido. |
| **Cinturón de asteroides** | Hilera de roca con colisión continua. No intentes pasar por los huecos del dibujo: busca un extremo. |
| **Satélite de asistencia** | Mantente cerca del satélite **1,8 s seguidos** para obtener XP y curarte hasta **28 PV**. La barra pixel art bajo el satélite muestra la carga. Salir reinicia la carga. Hay uno cerca de la salida y puedes descubrir más al explorar. El equipo solo puede reclamar cada satélite una vez. |
| **Satélite cartógrafo** | Uno por mapa, lejos del despegue: antena dorada y casco vertical. Mantente cerca 1,8 s para marcar **TON 618 o Sagitario A\*** con rumbo y distancia. No da XP ni cura. |
| **Gas ralentizante** | Nube irregular verde azulada, sin círculo ni rótulo. Puedes atravesarla sin perder vida, pero el centro reduce la velocidad hasta un **45%**. La pérdida de velocidad aparece gradualmente al entrar. |
| **Cristal de XP** | Punto turquesa que dejan los enemigos. El imán lo atrae cuando pasa a su alcance. |
| **Botiquín** | Cruz verde flotante. Recupera hasta **25 PV** al tocarla. |
| **Núcleo de ruptura** | Cruz violeta y blanca que aparece tras vencer al jefe de una ruptura. Recógela para elegir la recompensa y regresar al mapa. |

## Sol, agujero de gusano y TON 618

[![Un sol ámbar, un agujero de gusano azul violeta y el disco de acreción naranja de TON 618](media/espacio-gravedad.webp)](media/espacio-gravedad.webp)

- **Sol.** El halo exterior tira de ti hacia el centro. La zona de daño queda más adentro y se vuelve más peligrosa cuanto más te acercas al disco.
- **Agujero de gusano.** Sus brazos espirales azul violeta y los fragmentos que caen al centro identifican el pozo sin un círculo de alcance. Te desplaza y puede dañarte cerca del centro, pero **no transporta a ninguna arena**. No es el remolino violeta de una ruptura.
- **TON 618.** Agujero negro con núcleo opaco y disco de acreción naranja inclinado. Solo hay uno por semilla y queda apartado de la salida. Las partículas que se hunden hacia el centro delatan un campo mucho más fuerte que el de otros pozos. Atrae a pilotos y enemigos; cruzar su horizonte lleva a la tripulación al duelo con **La Oscuridad**. Derrotarla en una run normal concede el aspecto **Horizonte Oscuro**.
- **Betelgeuse.** Supergigante roja con una corona incandescente. Su duelo enfrenta a la tripulación al **Corazón de la Supernova**: avisa antes de cada erupción y lanza ráfagas de llamaradas.
- **Sagitario A*.** Agujero negro de anillos cian con una arena propia. La **Serpiente del Centro Galáctico** dispara abanicos corrosivos y marca vórtices que arrastran hacia el centro.

| Astro en el mapa | Arena del jefe |
| :-- | :-- |
| [![TON 618 en vuelo](media/actual/ton-618.webp)](media/actual/ton-618.webp) | [![La Oscuridad](media/actual/la-oscuridad.webp)](media/actual/la-oscuridad.webp) |
| [![Betelgeuse en vuelo](media/actual/betelgeuse.webp)](media/actual/betelgeuse.webp) | [![Corazón de la Supernova](media/actual/betelgeuse-boss.webp)](media/actual/betelgeuse-boss.webp) |
| [![Sagitario A* en vuelo](media/actual/sagitario-a.webp)](media/actual/sagitario-a.webp) | [![Serpiente del Centro Galáctico](media/actual/sagitario-a-boss.webp)](media/actual/sagitario-a-boss.webp) |

Los tres focos son únicos por mapa. En la prueba local, abre `index.html?stellar-test=1`, elige solitario y vuela al este: TON 618 está a dos celdas del origen y el vuelo no cuenta para progreso ni ranking.

## Las cuatro naves de abordaje

[![Cascos, cubiertas, jefes y armamento de Forja Nómada, Arca Verdín, Eco Abisal y Prisma Fugitivo](media/espacio-abordajes.webp)](media/espacio-abordajes.webp)

Acércate al casco para iniciar el abordaje; no necesitas un portal de ruptura. Al ganar, la nueva arma principal queda equipada durante esa partida. Los círculos, el abanico y las líneas preparan ataques distintos: ver el aviso te da tiempo para salir de su alcance.

| Nave y cubierta | Jefe | Qué esquivar | Arma del botín |
| :-- | :-- | :-- | :-- |
| **Forja Nómada**, fundición ámbar y casco industrial | **Vigía de Escoria** | **Martillo de Escoria**, círculo de impacto; **Corona de Chispas**, anillo de proyectiles; **Frente Térmico**, abanico. | **Cometa**: cohete con explosión de área. |
| **Arca Verdín**, cubierta verde y casco orgánico | **Corazón de Cobre** | **Rayo Corrosivo**, línea verde que quita vida durante **3 s** si te alcanza; **Esporas de Cobre**, abanico; **Floración**, círculo; **Salpicadura corrosiva**, proyectiles venenosos. | **Tríada**: tres pulsos rápidos en secuencia. |
| **Eco Abisal**, cubierta azul violácea y casco prismático | **Custodio del Eco** | **Eco de Fase**, anillo; **Costura del Vacío**, rayo; **Campo Nulo**, círculo amplio. | **Hilo Estelar**: disparo estrecho que perfora dos objetivos adicionales. |
| **Prisma Fugitivo**, cubierta magenta y silueta asimétrica | **Máscara del Prisma** | **Abanico Espectral**, descarga amplia; **Refracción**, anillo; **Campo Nulo**, círculo. | **Refractor**: cinco pulsos cortos en abanico. |

El **Pulsador** es el arma estándar, no un botín de abordaje.

## Portales y arenas

[![Portal violeta temporal, Dimensión Vacía, ataque de La Oscuridad y los pilares del Espejo Celeste](media/espacio-arenas.webp)](media/espacio-arenas.webp)

| Lugar | Cómo entras | Qué cambia |
| :-- | :-- | :-- |
| **Portal de ruptura** | Sigue la flecha que aparece al anunciarse el agujero negro. Es un remolino violeta pequeño que desaparece si no entras a tiempo. | Te lleva a la **Dimensión Vacía**. |
| **Dimensión Vacía** | A través del portal. | Arena cerrada y temporal. El **Guardián del Horizonte** y el **Núcleo del Vacío** se alternan según las rupturas superadas. Derrota al jefe, recoge el núcleo y elige una recompensa. Si fallas, vuelves al mapa sin el premio. |
| **Interior de TON 618** | Cruza el horizonte mientras te arrastra su gravedad. | **La Oscuridad** marca círculos paralizantes con **Grilletes de sombra**, barre con **Filo abisal** y extiende una **Marea negra** con una abertura segura. Vence para ser expulsado fuera del pozo; si cae toda la tripulación, termina la partida. |
| **Espejo Celeste** | Se abre al **20:00** de partida. | Entras en la arena de **La Eternidad**. Los dos pilares dan cobertura contra su onda expansiva. Los ataques se intensifican y aparecen cada vez más Ecos. Desde el **40:00**, se expone el núcleo de **4.500.000 PV** y por fin puedes derribarlo. |

El aviso visual también cuenta: sal de la zona marcada antes de que llegue el impacto. En el Espejo Celeste, no confíes en el impulso o el escudo para sobrevivir a la onda expansiva: usa uno de los pilares.

### Referencia técnica

- [Generación y arte del mapa](../public/game/world.js)
- [Rotaciones de abordaje, recompensas y armas](../public/game/ship-encounters.js)
- [Cascos, cubiertas y arte de abordaje](../public/game/ship-art.js)
- [Arena y patrones de La Oscuridad](../public/game/darkness.js)
- [Movimiento, portales y flujo de combate](../public/game/game.js)
