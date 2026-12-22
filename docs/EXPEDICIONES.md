# Expediciones galácticas

Catálogo de contenido extra. Las láminas rasterizan las mismas matrices y paletas que dibuja el motor del juego, con escala entera y sin suavizado. Son fichas de arte del juego, no capturas simuladas ni ilustraciones IA.

La campaña conserva Vía Láctea y Andrómeda. Los nombres, peligros, equipos y parámetros de patrones se leen de la definición ejecutada por el juego. Los valores listados son configuraciones base; el motor aplica el escalado de galaxia, fase y oleada.

## Nébula de Kairon

Gas ionizado, biología luminosa y corrientes de partículas. Siluetas orgánicas con luces turquesa y magenta.

![Bestiario de Nébula de Kairon](media/expediciones/kairon-01-bestiario.webp)

![Jefes y destinos de Nébula de Kairon](media/expediciones/kairon-02-jefes.webp)

![Biomas y arsenal de Nébula de Kairon](media/expediciones/kairon-03-biomas.webp)

[![Cuatro biomas renderizados por el motor](media/expediciones/kairon-04-mapas.webp)](media/expediciones/kairon-04-mapas.webp)


### Biomas, objetos y cofres

| Bioma | Color | Peligros | Cofre |
| --- | --- | --- | --- |
| Jardín de Iones | #36E8AF | Flor de plasma: Pétalos que se abren y descargan tras un aviso eléctrico. — Descarga eléctrica (radio 76 u, daño 12, intervalo 3.2 s, factor de velocidad 1); Esporas lentas: La nube reduce la velocidad con entrada y salida suavizadas. — Ralentización (radio 88 u, intervalo 1 s, factor de velocidad 0.62) | Cápsula de polen: Esfera con tres pétalos dorados que se abren al reclamarla. |
| Mar de Bruma | #12647A | Banco de niebla: Neblina que disminuye la visibilidad mientras se atraviesa. — Visibilidad reducida (radio 170 u, intervalo 1 s, factor de velocidad 1); Medusa de gas: Marca la zona y descarga una corona eléctrica periódica. — Pulso de área (radio 104 u, daño 14, intervalo 3.5 s, factor de velocidad 1) | Cápsula de bruma: Recipiente azul con líquido y flotador blanco. |
| Venas de Kairon | #D63791 | Conducto pulsante: Tramo de plasma que encadena pulsos eléctricos anunciados. — Descarga eléctrica (radio 92 u, daño 16, intervalo 3 s, factor de velocidad 1); Cristal blando: Obstáculo sólido de superficie regenerativa. — Obstáculo sólido (radio 54 u, intervalo 5 s, factor de velocidad 1) | Cofre de membrana: Membrana rosa con venas luminosas y cierre de fibra. |
| Corona de Esporas | #A3D943 | Nube detonante: Carga una chispa visible antes de explotar; el centro es peligroso. — Quemadura por pulsos (radio 112 u, daño 18, intervalo 4.2 s, factor de velocidad 1); Anillo de polvo: Corriente lateral que empuja de forma breve. — Empuje (radio 122 u, intervalo 2.8 s, factor de velocidad 1) | Semilla acorazada: Semilla verde con bisagra negra y centro blanco. |

### Enemigos de oleada

| Enemigo | Aspecto | Ataque |
| --- | --- | --- |
| Polípodo | Insecto verde de seis patas. | Salta a la posición marcada al iniciar el salto. · Embestida (n 1, aviso 0.62 s, duración 0.54 s, radio 90 u, vel 310 u/s, daño 9, ángulo 0.25 rad) |
| Velo flotante | Lámina azul de tentáculos luminosos. | Deslizamiento lateral y gotas de gas. · Estela (n 4, aviso 0.3 s, duración 2.2 s, radio 36 u, vel 210 u/s, daño 10, ángulo 0.25 rad); Zigzag (n 1, aviso 0.48 s, duración 0.9 s, radio 52 u, vel 130 u/s, daño 8, ángulo 0.25 rad) |
| Aguijero | Gusano rosa con aguja frontal. | Se detiene y dispara una espina rápida. · Disparo dirigido (n 1, aviso 0.5 s, duración 1.5 s, radio 52 u, vel 360 u/s, daño 12, ángulo 0.25 rad) |
| Célula racimo | Tres esferas amarillas enlazadas. | Se separa en tres al perder la mitad de vida. · División (n 3, aviso 0.48 s, duración 0.01 s, radio 52 u, vel 210 u/s, daño 8, ángulo 0.25 rad) |
| Lanceta verde | Hoja de plasma larga de bordes brillantes. | Cruza en línea recta tras iluminar su punta. · Embestida (n 1, aviso 0.5 s, duración 0.42 s, radio 52 u, vel 420 u/s, daño 13, ángulo 0.25 rad) |
| Sifón | Cilindro con trompa circular. | Atrae al piloto en un cono corto. · Atracción (n 1, aviso 0.6 s, duración 0.75 s, radio 180 u, vel 210 u/s, daño 8, ángulo 0.7 rad) |
| Florón | Flor flotante de cinco pétalos. | Dispara semillas en pentágono. · Salva radial (n 5, aviso 0.5 s, duración 1.5 s, radio 52 u, vel 175 u/s, daño 9, ángulo 0.25 rad) |
| Larva azul | Oruga de placas segmentadas. | Avanza en serpentina y suelta gotas atrás. · Zigzag (n 1, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 148 u/s, daño 8, ángulo 0.25 rad); Estela (n 3, aviso 0.48 s, duración 1.8 s, radio 30 u, vel 210 u/s, daño 7, ángulo 0.25 rad) |
| Micelio | Red de filamentos con centro brillante. | Extiende dos líneas de gas temporales. · Cruce (n 2, aviso 0.65 s, duración 1.3 s, radio 160 u, vel 210 u/s, daño 9, ángulo 1.57 rad); Veneno (n 1, aviso 0.48 s, duración 2 s, radio 40 u, vel 210 u/s, daño 9, ángulo 0.25 rad) |
| Lóbulo | Saco rojo con abertura oscura. | Lanza una bola que se divide al expirar. · Salva retardada (n 3, aviso 0.55 s, duración 1.4 s, radio 52 u, vel 135 u/s, daño 12, ángulo 0.25 rad) |
| Brumador | Globo gris de válvula y depósitos. | Crea una pequeña nube que ralentiza. · Ralentización (n 1, aviso 0.48 s, duración 2.5 s, radio 80 u, vel 210 u/s, daño 7, ángulo 0.25 rad) |
| Diodo vivo | Cuerpo oval con dos electrodos. | Enlaza una descarga con otro diodo cercano. · Rayo (n 1, aviso 0.65 s, duración 0.35 s, radio 220 u, vel 210 u/s, daño 11, ángulo 0.25 rad) |
| Picador | Cangrejo violeta de pinzas finas. | Alterna cortes cortos a ambos lados. · Barrido (n 2, aviso 0.37 s, duración 0.48 s, radio 72 u, vel 210 u/s, daño 11, ángulo 1.15 rad) |
| Espora brújula | Semilla con flecha luminosa. | Dispara un proyectil curvo y se retira. · Reversa (n 1, aviso 0.48 s, duración 1.15 s, radio 52 u, vel 210 u/s, daño 10, ángulo 0.25 rad) |
| Vaina | Cápsula verde vertical. | Se planta y libera un brote que dispara una vez. · Invocación (n 1, aviso 0.65 s, duración 5.0 s, radio 45 u, vel 210 u/s, daño 8, ángulo 0.25 rad) |
| Arillo | Anillo turquesa flotante. | Lanza un aro expansivo con una abertura. · Anillo con hueco (n 12, aviso 0.48 s, duración 2.0 s, radio 52 u, vel 155 u/s, daño 10, ángulo 0.8 rad) |
| Lupa | Ojo circular con lente naranja. | Traza un rayo estrecho tras fijar al piloto. · Rayo (n 1, aviso 0.8 s, duración 0.45 s, radio 280 u, vel 210 u/s, daño 14, ángulo 0.25 rad) |
| Fuelle | Dos bolsas unidas por tubo. | Expulsa tres partículas al acercarse. · Abanico (n 3, aviso 0.4 s, duración 1.5 s, radio 210 u, vel 245 u/s, daño 10, ángulo 0.6 rad) |
| Enjambre ámbar | Cuatro nodos en rombo. | Rodea al piloto y dispara por dos flancos. · Órbita (n 1, aviso 0.48 s, duración 1.4 s, radio 130 u, vel 210 u/s, daño 9, ángulo 0.25 rad); Cruce (n 2, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 240 u/s, daño 9, ángulo 1.4 rad) |
| Nódulo tóxico | Bola púrpura con costras. | Al morir deja una mancha dañina de duración limitada. · Veneno (n 1, aviso 0.45 s, duración 3 s, radio 65 u, vel 210 u/s, daño 13, ángulo 0.25 rad) |

### Minijefes

| Minijefe | Aspecto | Ataque |
| --- | --- | --- |
| Custodia Menta | Escarabajo de seis patas y pinzas acorazadas. | Embestida (n 1, aviso 0.6 s, duración 0.6 s, radio 52 u, vel 365 u/s, daño 20, ángulo 0.25 rad); Barrido (n 2, aviso 0.55 s, duración 1.5 s, radio 95 u, vel 210 u/s, daño 19, ángulo 1.7 rad) |
| Velo de Nara | Medusa plana de seis filamentos. | Anillo con hueco (n 12, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 155 u/s, daño 18, ángulo 0.95 rad); Barrido (n 2, aviso 0.7 s, duración 1.5 s, radio 185 u, vel 210 u/s, daño 21, ángulo 0.8 rad) |
| Semillero | Flor flotante de ocho pétalos con brotes. | Invocación (n 4, aviso 0.48 s, duración 8 s, radio 115 u, vel 210 u/s, daño 12, ángulo 0.25 rad); Cruce (n 4, aviso 0.65 s, duración 1.5 s, radio 52 u, vel 220 u/s, daño 21, ángulo 0.25 rad) |
| Conducto Rojo | Gusano metálico articulado de placas magenta. | Embestida (n 1, aviso 0.6 s, duración 0.6 s, radio 52 u, vel 400 u/s, daño 23, ángulo 0.25 rad); Estela (n 7, aviso 0.55 s, duración 2.5 s, radio 39 u, vel 210 u/s, daño 20, ángulo 0.25 rad) |
| Ojo de Polen | Lente ámbar sostenida por tres patas. | Rayo (n 1, aviso 0.95 s, duración 0.45 s, radio 310 u, vel 210 u/s, daño 25, ángulo 0.25 rad); Abanico (n 5, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 230 u/s, daño 20, ángulo 0.8 rad) |

### Destinos opcionales

| Destino | Jefe | Aspecto del jefe | Ataques | Recompensa |
| --- | --- | --- | --- | --- |
| Estrella Ilyr | Madre Ilyr | Núcleo blanco rodeado de seis pétalos mecánicos; abanicos y explosiones en secuencia. | Abanico (n 7, aviso 0.62 s, duración 1.5 s, radio 52 u, vel 215 u/s, daño 18, ángulo 1.3 rad); Minas señaladas (n 4, aviso 0.95 s, duración 2 s, radio 72 u, vel 210 u/s, daño 25, ángulo 0.25 rad) | 900 XP |
| Planeta Vespera | Serafín de Bruma | Medusa azul con antenas; burbujas expansivas y estela de niebla dañina. | Anillo con hueco (n 14, aviso 0.75 s, duración 1.5 s, radio 52 u, vel 135 u/s, daño 18, ángulo 0.75 rad); Estela (n 5, aviso 0.7 s, duración 2.7 s, radio 50 u, vel 210 u/s, daño 21, ángulo 0.25 rad); Embestida (n 1, aviso 0.48 s, duración 0.95 s, radio 52 u, vel 270 u/s, daño 24, ángulo 0.25 rad) | Atuendo Vespera |
| Planeta Odris | Guardián Odris | Escarabajo de cobre de pinzas pesadas; embestidas y minas enlazadas. | Embestida (n 1, aviso 0.7 s, duración 0.8 s, radio 52 u, vel 355 u/s, daño 28, ángulo 0.25 rad); Minas señaladas (n 3, aviso 0.9 s, duración 2.1 s, radio 68 u, vel 210 u/s, daño 25, ángulo 0.25 rad); Rayo (n 3, aviso 0.8 s, duración 0.6 s, radio 280 u, vel 210 u/s, daño 25, ángulo 0.25 rad) | Arma: Aguijón de Odris |
| Estrella Melión | Cantor Melión | Aro magenta con bocinas; ondas con huecos giratorios y dos ecos repetidores. | Anillo con hueco (n 19, aviso 0.75 s, duración 1.5 s, radio 52 u, vel 190 u/s, daño 26, ángulo 0.62 rad); Invocación (n 2, aviso 0.85 s, duración 12 s, radio 52 u, vel 210 u/s, daño 15, ángulo 0.25 rad) | 1.200 XP |

### Naves, capitanes y armas

| Nave | Capitán | Aspecto | Ataques | Secuaces | Arma |
| --- | --- | --- | --- | --- | --- |
| Invernadero Errante | Almirante Sálix | Semillas que se abren en abanico y barridos de ramas luminosas. | Abanico (n 6, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 210 u/s, daño 19, ángulo 1.2 rad); Barrido (n 2, aviso 0.75 s, duración 0.8 s, radio 210 u, vel 210 u/s, daño 22, ángulo 1.2 rad) | Vaina | Sembrador de plasma: Proyectiles que se abren en tres al impactar. · División (n 1, radio 0 u, vel 380 u/s, daño 1.35, ángulo 0.25 rad) · Perforación: 0, rebotes: 0 |
| Medusa de Bronce | Nara Velo | Burbujas expansivas y descargas entre dos anclas. | Anillo con hueco (n 14, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 175 u/s, daño 22, ángulo 0.8 rad); Rayo (n 2, aviso 0.85 s, duración 0.65 s, radio 300 u, vel 210 u/s, daño 23, ángulo 0.25 rad) | Diodo vivo | Arco medusa: Encadena el impacto a dos enemigos. · Cadena (n 1, radio 0 u, vel 390 u/s, daño 1.32, ángulo 0.25 rad) · Perforación: 0, rebotes: 2 |
| Aguja Celeste | Tarek Ión | Pasadas rápidas y líneas electrificadas tras un aviso. | Embestida (n 1, aviso 0.55 s, duración 0.8 s, radio 52 u, vel 440 u/s, daño 25, ángulo 0.25 rad); Estela (n 5, aviso 0.5 s, duración 2.5 s, radio 40 u, vel 210 u/s, daño 21, ángulo 0.25 rad) | Aguijero | Aguja de pulso: Disparo rápido con perforación. · Disparo dirigido (n 1, radio 0 u, vel 610 u/s, daño 1.26, ángulo 0.25 rad) · Perforación: 2, rebotes: 0 |
| Caldero Rosa | Veska Vial | Charcos de plasma y un chorro giratorio. | Minas señaladas (n 5, aviso 0.85 s, duración 2.6 s, radio 65 u, vel 210 u/s, daño 24, ángulo 0.25 rad); Barrido (n 1, aviso 0.7 s, duración 1.3 s, radio 270 u, vel 210 u/s, daño 25, ángulo 2.8 rad) | Lóbulo | Mortero de bruma: Proyectil lento que deja una zona breve. · Impacto en área (n 1, duración 1.5 s, radio 79 u, vel 230 u/s, daño 1.45, ángulo 0.25 rad) · Perforación: 0, rebotes: 0 |

### Jefe final: El Corazón de Kairon

Núcleo orgánico de tres lóbulos suspendido en un anillo de cobre.

Arena: circle · 1600 × 1600 unidades. Cuatro pilares de filtración delimitan el centro; se activan por parejas. Dos pasillos exteriores dejan rutas abiertas. Los pilares se apagan cuatro segundos tras suficiente daño y reaparecen con aviso luminoso.

| Fase | Umbral de vida | Patrones |
| --- | --- | --- |
| Fase 1 | 100 % | Abanico (n 9, aviso 0.85 s, duración 1.5 s, radio 52 u, vel 250 u/s, daño 27, ángulo 1.6 rad); Anillo con hueco (n 18, aviso 0.85 s, duración 1.5 s, radio 52 u, vel 195 u/s, daño 29, ángulo 0.96 rad) |
| Fase 2 | 65 % | Invocación (n 2, aviso 1 s, duración 15 s, radio 52 u, vel 210 u/s, daño 22, ángulo 0.25 rad); Cruce (n 2, aviso 1.15 s, duración 0.8 s, radio 750 u, vel 210 u/s, daño 31, ángulo 1.6 rad); Abanico (n 8, aviso 0.48 s, duración 1.5 s, radio 52 u, vel 265 u/s, daño 30, ángulo 1.2 rad) |
| Fase 3 | 30 % | Órbita (n 6, aviso 0.9 s, duración 5 s, radio 160 u, vel 210 u/s, daño 30, ángulo 0.25 rad); Salva radial (n 18, aviso 0.85 s, duración 1.5 s, radio 52 u, vel 255 u/s, daño 32, ángulo 0.25 rad); Minas señaladas (n 4, aviso 1.15 s, duración 2 s, radio 85 u, vel 210 u/s, daño 34, ángulo 0.25 rad) |

## Forja de Asterion

Región industrial de metal líquido, maquinaria abandonada, chimeneas y campos magnéticos. Contornos angulares, naranjas incandescentes y sombras grafito.

![Bestiario de Forja de Asterion](media/expediciones/asterion-01-bestiario.webp)

![Jefes y destinos de Forja de Asterion](media/expediciones/asterion-02-jefes.webp)

![Biomas y arsenal de Forja de Asterion](media/expediciones/asterion-03-biomas.webp)

[![Cuatro biomas renderizados por el motor](media/expediciones/asterion-04-mapas.webp)](media/expediciones/asterion-04-mapas.webp)


### Biomas, objetos y cofres

| Bioma | Color | Peligros | Cofre |
| --- | --- | --- | --- |
| Río de Escoria | #F47324 | Canal de escoria: Una arteria incandescente avisa con burbujas antes de emitir una quemadura de pulso. — Quemadura por pulsos (radio 88 u, daño 10, intervalo 2.4 s, factor de velocidad 1); Placa de fundición: Placa de hierro flotante, gruesa y sólida; su perímetro permite rodearla. — Obstáculo sólido (radio 39 u, intervalo 1.8 s, factor de velocidad 1) | Caja de hierro roja: Rejilla ardiente, dos pestillos negros y cerrojo central. |
| Fábricas Muertas | #515B65 | Prensa abandonada: Dos mandíbulas de acero cierran tras un destello amarillo, luego vuelven a abrir. — Muro cíclico (radio 64 u, daño 16, intervalo 4.7 s, factor de velocidad 1); Cinta de transporte: Una banda con flechas luminosas desplaza lateralmente al piloto. — Empuje (radio 90 u, intervalo 1.8 s, factor de velocidad 1) | Contenedor industrial: Contenedor amarillo con franjas de seguridad negras y tapa corredera. |
| Ceniza Magnética | #B66A42 | Nube de limaduras: Partículas metálicas visibles que frenan mientras atraviesas el polvo de cobre. — Ralentización (radio 108 u, intervalo 2.6 s, factor de velocidad 0.62); Bobina de atraque: Electroimán que anuncia un arco azul y atrae chatarra y pilotos al centro. — Atracción (radio 116 u, daño 4, intervalo 3.8 s, factor de velocidad 0.88) | Cofre de limaduras: Cofre hexagonal de cobre, con limaduras alineadas y núcleo luminoso. |
| Hornos Azules | #3479E8 | Chimenea de plasma: Erupción azul con un aviso vertical de chispas; columna de calor de corta duración. — Pulso de área (radio 62 u, daño 14, intervalo 3.1 s, factor de velocidad 1); Conducto termocíclico: Tubo con líquido que cambia de luz cálida a azul antes de emitir calor o frío. — Congelación (radio 96 u, daño 6, intervalo 3.6 s, factor de velocidad 0.55) | Baúl cerámico: Baúl azul con vapor, tapa y mecanismo de presión brillante. |

### Enemigos de oleada

| Enemigo | Aspecto | Ataque |
| --- | --- | --- |
| Remachador | Caja cuadrada de acero con patas cortas y dos cañones de remache. | Dispara dos remaches rectos. · Ráfaga (n 2, aviso 0.4 s, duración 0.75 s, radio 16 u, vel 290 u/s, daño 10, ángulo 0 rad) |
| Escoriario | Masa naranja con costra negra y grietas de magma. | Salta y deja una mancha caliente. · Embestida (n 1, aviso 0.85 s, duración 0.43 s, radio 16 u, vel 320 u/s, daño 14, ángulo 0 rad); Estela (n 1, aviso 0.3 s, duración 2.5 s, radio 30 u, vel 210 u/s, daño 8, ángulo 0 rad) |
| Sierra errante | Disco dentado de acero y ojo central luminoso. | Sigue una curva y vuelve al origen. · Retorno (n 1, aviso 0.6 s, duración 1.35 s, radio 18 u, vel 260 u/s, daño 13, ángulo 0 rad) |
| Pinza de horno | Tenaza de cuatro patas con dos brazos articulados. | Se aproxima y cierra un cono frontal. · Abanico (n 5, aviso 0.55 s, duración 0.6 s, radio 12 u, vel 170 u/s, daño 14, ángulo 1.1 rad) |
| Pistonero | Cilindro con pistón articulado y faldón blindado. | Carga en línea al comprimir el pistón. · Embestida (n 1, aviso 1 s, duración 0.66 s, radio 16 u, vel 390 u/s, daño 18, ángulo 0 rad) |
| Cenizón | Esfera de humo negro, de bordes deshilachados y ojos encendidos. | Suelta una nube que reduce visión. · Ralentización (n 1, aviso 0.6 s, duración 3.1 s, radio 58 u, vel 210 u/s, daño 0, ángulo 0 rad) |
| Tuerca viva | Tuerca hexagonal con patas y un núcleo brillante en el agujero. | Rebota una vez contra estructuras. · Rebote (n 1, aviso 0.5 s, duración 0.75 s, radio 14 u, vel 300 u/s, daño 12, ángulo 0 rad) |
| Forjador menor | Yunque negro con dos ruedas y abertura roja. | Golpea y crea una onda semicircular. · Abanico (n 8, aviso 0.9 s, duración 0.75 s, radio 10 u, vel 200 u/s, daño 13, ángulo 3.141592653589793 rad) |
| Válvula roja | Disco de metal rojizo con manivela y esfera de vapor. | Expulsa vapor en cuatro direcciones. · Cruce (n 4, aviso 0.65 s, duración 0.75 s, radio 9 u, vel 190 u/s, daño 10, ángulo 6.283185307179586 rad) |
| Chatarra trípode | Tres placas triangulares sostenidas por patas articuladas. | Alterna tres disparos en abanico. · Abanico (n 3, aviso 0.5 s, duración 0.75 s, radio 7 u, vel 255 u/s, daño 10, ángulo 0.75 rad) |
| Mosca de cobre | Insecto alargado con alas metálicas facetadas y abdomen segmentado. | Zigzaguea y dispara una chispa lateral. · Zigzag (n 1, aviso 0.25 s, duración 1.2 s, radio 16 u, vel 155 u/s, daño 0, ángulo 0 rad); Disparo dirigido (n 1, aviso 0.35 s, duración 0.75 s, radio 16 u, vel 280 u/s, daño 9, ángulo 0 rad) |
| Barrena azul | Tornillo vertical de acero azulado con espiral reflectante. | Se sumerge y emerge en un círculo avisado. · Minas señaladas (n 1, aviso 1.05 s, duración 0.32 s, radio 47 u, vel 210 u/s, daño 19, ángulo 0 rad) |
| Crisol rodante | Cuenco de fundición sobre ruedas, lleno de metal brillante. | Vuelca gotas de metal en su recorrido. · Estela (n 3, aviso 0.4 s, duración 2.8 s, radio 28 u, vel 210 u/s, daño 9, ángulo 0 rad) |
| Bobinador | Carrete de alambre con antena y anillos de cobre. | Traza un campo de atracción breve. · Atracción (n 1, aviso 0.95 s, duración 0.95 s, radio 110 u, vel 210 u/s, daño 5, ángulo 0 rad) |
| Laminador | Dos rodillos blindados unidos por una barra, con franja central. | Cruza horizontalmente dejando una banda peligrosa. · Embestida (n 1, aviso 0.95 s, duración 0.8 s, radio 16 u, vel 265 u/s, daño 15, ángulo 0 rad); Estela (n 1, aviso 0.45 s, duración 2.4 s, radio 38 u, vel 210 u/s, daño 10, ángulo 0 rad) |
| Vigía de humo | Torre con visor estrecho y conducto de ventilación central. | Apunta y dispara un pulso estrecho. · Rayo (n 1, aviso 1 s, duración 0.28 s, radio 8 u, vel 0 u/s, daño 16, ángulo 0 rad) |
| Diente roto | Triángulo metálico fracturado, afilado y con una lente. | Salta en dos tiempos con una pausa. · Embestida (n 2, aviso 0.6 s, duración 0.36 s, radio 16 u, vel 310 u/s, daño 13, ángulo 0 rad) |
| Calderín | Tanque pequeño con tapa de presión y dos conductos. | Lanza una bola que rebota una vez. · Rebote (n 1, aviso 0.55 s, duración 0.75 s, radio 12 u, vel 215 u/s, daño 12, ángulo 0 rad) |
| Martillo hueco | Cubo suspendido con mango de metal y placas pesadas. | Cae sobre una marca y retrocede. · Minas señaladas (n 1, aviso 1.15 s, duración 0.38 s, radio 50 u, vel 210 u/s, daño 24, ángulo 0 rad); Reversa (n 1, aviso 0.2 s, duración 0.65 s, radio 16 u, vel 180 u/s, daño 0, ángulo 0 rad) |
| Soldador errante | Brazo articulado con base móvil y electrodo brillante. | Une dos nodos con una línea brillante temporal. · Rayo (n 2, aviso 1.1 s, duración 0.72 s, radio 9 u, vel 210 u/s, daño 13, ángulo 0 rad) |

### Minijefes

| Minijefe | Aspecto | Ataque |
| --- | --- | --- |
| Prensa Titán | Dos enormes bloques de acero unidos por pistones. Cierra un corredor señalado y emite una onda. | Rayo (n 2, aviso 1.05 s, duración 0.65 s, radio 14 u, vel 210 u/s, daño 20, ángulo 0 rad); Abanico (n 7, aviso 0.8 s, duración 0.75 s, radio 16 u, vel 240 u/s, daño 18, ángulo 3.141592653589793 rad) |
| Caldera Nueve | Tanque circular con nueve válvulas. Expulsa chorros radiales en secuencia. | Salva retardada (n 9, aviso 0.85 s, duración 0.75 s, radio 16 u, vel 220 u/s, daño 19, ángulo 6.283185307179586 rad) |
| Sierra Regente | Disco de cuatro dientes gigantes. Recorre arcos y regresa al centro. | Órbita (n 4, aviso 0.95 s, duración 1.65 s, radio 125 u, vel 240 u/s, daño 21, ángulo 0 rad); Retorno (n 4, aviso 0.8 s, duración 0.75 s, radio 16 u, vel 265 u/s, daño 19, ángulo 4.71238898038469 rad) |
| Imán de Hierro | Herradura blindada con dos polos enfrentados. Atrae lateralmente y suelta una corona de chatarra. | Atracción (n 1, aviso 1.1 s, duración 1.3 s, radio 150 u, vel 210 u/s, daño 10, ángulo 0 rad); Salva radial (n 12, aviso 0.8 s, duración 0.75 s, radio 16 u, vel 235 u/s, daño 18, ángulo 0 rad) |
| Capataz de Ceniza | Androide ancho con visor de ajuste y brazos blindados. Despliega humo y dispara desde los bordes. | Ralentización (n 1, aviso 0.8 s, duración 2.8 s, radio 76 u, vel 210 u/s, daño 0, ángulo 0 rad); Abanico (n 5, aviso 0.8 s, duración 0.75 s, radio 16 u, vel 270 u/s, daño 22, ángulo 1.15 rad) |

### Destinos opcionales

| Destino | Jefe | Aspecto del jefe | Ataques | Recompensa |
| --- | --- | --- | --- | --- |
| Estrella Ferrón | Maestra Ferrón | Torso de fundición con brazos de pistón. Golpea líneas del suelo y arroja escoria en semicírculo. | Minas señaladas (n 3, aviso 1.1 s, duración 0.42 s, radio 54 u, vel 210 u/s, daño 27, ángulo 0 rad); Abanico (n 9, aviso 0.9 s, duración 0.75 s, radio 16 u, vel 265 u/s, daño 21, ángulo 3.141592653589793 rad) | 950 XP |
| Planeta Vulkar | Rey de Escoria | Gólem negro atravesado por grietas ardientes. Arrastra su brazo e incinera tres círculos anunciados. | Barrido (n 1, aviso 1.05 s, duración 0.75 s, radio 150 u, vel 0 u/s, daño 28, ángulo 3.141592653589793 rad); Minas señaladas (n 3, aviso 1.15 s, duración 2.5 s, radio 52 u, vel 210 u/s, daño 24, ángulo 0 rad) | Atuendo Vulkar |
| Planeta Draxen | Tornero Drax | Disco de engranajes con patas articuladas. Lanza discos que regresan y gira sobre una ruta señalada. | Retorno (n 5, aviso 0.92 s, duración 1.55 s, radio 16 u, vel 300 u/s, daño 25, ángulo 2.5132741228718345 rad); Órbita (n 4, aviso 1.2 s, duración 2.2 s, radio 95 u, vel 260 u/s, daño 23, ángulo 0 rad) | Arma: Disco Drax |
| Estrella Caldera | Vigía Caldera | Chimenea móvil de doble ojo. Alterna chorros verticales y coronas de chispas. | Rayo (n 3, aviso 1.12 s, duración 0.55 s, radio 14 u, vel 210 u/s, daño 30, ángulo 0 rad); Salva radial (n 16, aviso 0.8 s, duración 0.75 s, radio 10 u, vel 250 u/s, daño 22, ángulo 0 rad) | 1.300 XP |

### Naves, capitanes y armas

| Nave | Capitán | Aspecto | Ataques | Secuaces | Arma |
| --- | --- | --- | --- | --- | --- |
| Alto Horno | Capitana Branka | Comandante de un alto horno flotante; fuego de vapor en barrido y escoria en arcos. | Barrido (n 1, aviso 1 s, duración 0.7 s, radio 135 u, vel 0 u/s, daño 24, ángulo 3.141592653589793 rad); Abanico (n 7, aviso 0.85 s, duración 0.75 s, radio 16 u, vel 220 u/s, daño 21, ángulo 1.8 rad); Invocación (n 3, aviso 0.75 s, duración 0.75 s, radio 16 u, vel 210 u/s, daño 14, ángulo 0 rad) | Calderín | Mortero de escoria: Proyectil arqueado de impacto en área tras un arco visible. · mortar (n 1, radio 52 u, vel 300 u/s, daño 1.65, ángulo 0 rad) · Perforación: 0, rebotes: 0 |
| Engranaje Rey | Capitán Varo | Piloto encerrado en una corona de dientes de metal; dispara discos en espiral. | Órbita (n 6, aviso 0.9 s, duración 2 s, radio 100 u, vel 200 u/s, daño 22, ángulo 0 rad); Retorno (n 5, aviso 0.8 s, duración 0.75 s, radio 16 u, vel 275 u/s, daño 23, ángulo 3.455751918948773 rad); Invocación (n 3, aviso 0.8 s, duración 0.75 s, radio 16 u, vel 210 u/s, daño 14, ángulo 0 rad) | Tuerca viva | Disco industrial: Lanza un disco industrial que vuelve al piloto al alcanzar su límite. · Retorno (n 1, radio 11 u, vel 520 u/s, daño 1.5, ángulo 0 rad) · Perforación: 1, rebotes: 1 |
| Prensa Imperial | Capitana Korda | Blindaje de doble mandíbula y pistones hidráulicos; comprime corredores y carga con aviso. | Rayo (n 2, aviso 1.15 s, duración 0.65 s, radio 15 u, vel 210 u/s, daño 29, ángulo 0.6 rad); Embestida (n 1, aviso 1.15 s, duración 0.75 s, radio 16 u, vel 340 u/s, daño 32, ángulo 0 rad); Invocación (n 3, aviso 0.75 s, duración 0.75 s, radio 16 u, vel 210 u/s, daño 14, ángulo 0 rad) | Pistonero | Pulso de prensa: Onda frontal ancha que empuja a los enemigos alineados. · Pulso (n 3, radio 20 u, vel 440 u/s, daño 1.22, ángulo 0.75 rad) · Perforación: 2, rebotes: 0 |
| Bobina Cero | Capitán Ivar | Dos electrodos a los lados del casco conectan postes y descargan en secuencia. | Rayo (n 3, aviso 1.15 s, duración 0.66 s, radio 8 u, vel 210 u/s, daño 27, ángulo 0 rad); Salva retardada (n 5, aviso 1 s, duración 0.75 s, radio 16 u, vel 255 u/s, daño 22, ángulo 1.4 rad); Invocación (n 3, aviso 0.85 s, duración 0.75 s, radio 16 u, vel 210 u/s, daño 14, ángulo 0 rad) | Bobinador | Bobina azul: Despliega un nodo temporal que descarga a objetivos cercanos. · Cadena (n 3, radio 78 u, vel 390 u/s, daño 1.3, ángulo 0.6 rad) · Perforación: 1, rebotes: 2 |

### Jefe final: Asterion, Fundidor Supremo

Fábrica ambulante con corona de chimeneas, núcleo de escoria, placas de blindaje y pistones móviles.

Arena: rectangle · 1800 × 1400 unidades. Cuatro hornos periféricos, dos puentes y canal central de metal. Los puentes permanecen transitables. Las válvulas anuncian las erupciones y se pueden desactivar brevemente al recibir impactos.

| Fase | Umbral de vida | Patrones |
| --- | --- | --- |
| Fase 1 | 100 % | Minas señaladas (n 4, aviso 1.05 s, duración 0.4 s, radio 65 u, vel 210 u/s, daño 34, ángulo 0 rad); Abanico (n 10, aviso 0.95 s, duración 0.75 s, radio 16 u, vel 265 u/s, daño 29, ángulo 3.141592653589793 rad) |
| Fase 2 | 65 % | Salva radial (n 18, aviso 1.05 s, duración 0.75 s, radio 16 u, vel 245 u/s, daño 27, ángulo 0 rad); Minas señaladas (n 4, aviso 1.15 s, duración 1.2 s, radio 55 u, vel 210 u/s, daño 32, ángulo 0 rad); Invocación (n 2, aviso 1 s, duración 0.75 s, radio 16 u, vel 210 u/s, daño 14, ángulo 0 rad) |
| Fase 3 | 30 % | Embestida (n 1, aviso 0.9 s, duración 0.72 s, radio 16 u, vel 375 u/s, daño 38, ángulo 0 rad); Rayo (n 3, aviso 1.2 s, duración 0.55 s, radio 16 u, vel 210 u/s, daño 36, ángulo 0 rad); Estela (n 1, aviso 0.6 s, duración 2.2 s, radio 45 u, vel 210 u/s, daño 27, ángulo 0 rad); Abanico (n 14, aviso 1 s, duración 0.75 s, radio 16 u, vel 290 u/s, daño 31, ángulo 4.084070449666731 rad) |

## Abismo de Thalass

Océano espacial de cristales líquidos. Siluetas marinas, corrientes submarinas simuladas y luces bioluminiscentes. Los arrecifes y corrientes de presión dibujan corredores dinámicos, con caza y reflectores de mercurio.

![Bestiario de Abismo de Thalass](media/expediciones/thalass-01-bestiario.webp)

![Jefes y destinos de Abismo de Thalass](media/expediciones/thalass-02-jefes.webp)

![Biomas y arsenal de Abismo de Thalass](media/expediciones/thalass-03-biomas.webp)

[![Cuatro biomas renderizados por el motor](media/expediciones/thalass-04-mapas.webp)](media/expediciones/thalass-04-mapas.webp)


### Biomas, objetos y cofres

| Bioma | Color | Peligros | Cofre |
| --- | --- | --- | --- |
| Fosa Azul | #123F91 | Géiser de presión: La cámara azul anuncia una columna de agua que expulsa al piloto. — Empuje (radio 62 u, daño 8, intervalo 5.1 s, factor de velocidad 1); Coral abisal: Barrera sólida ramificada: desvíate entre sus brazos. — Obstáculo sólido (radio 45 u, factor de velocidad 1) | Cofre de concha azul: Concha con perla central y placas navales. |
| Arrecife Solar | #FF6F61 | Anémona solar: Sus tentáculos se cierran cuando parpadea el centro. — Pulso de área (radio 55 u, daño 18, intervalo 4.4 s, factor de velocidad 1); Cardumen luminoso: El banco deja una estela brillante que enmascara el fondo. — Visibilidad reducida (radio 85 u, factor de velocidad 1) | Caja coralina: Cinco placas rosas en una caja con cierre verde. |
| Mar de Mercurio | #A7B9C9 | Charco reflectante: Desvía proyectiles enemigos al atravesar la superficie. — Reflectante (radio 65 u, factor de velocidad 1); Gotas móviles: Las gotas se aproximan y fusionan en una onda de presión. — Empuje (radio 45 u, daño 4, intervalo 6 s, factor de velocidad 0.85) | Cofre líquido: Plata líquida contenida por un aro de aleación negra. |
| Hielo de Nacre | #B0A3ED | Placa fracturable: Písala y verás grietas antes de que ceda y expulse fragmentos. — Muro cíclico (radio 48 u, daño 16, intervalo 4 s, factor de velocidad 0.85); Corriente gélida: La corriente fría reduce la velocidad del piloto. — Congelación (radio 70 u, daño 3, intervalo 1 s, factor de velocidad 0.63) | Cofre de nácar: Baúl blanco con vetas lilas y escarcha en el cierre. |

### Enemigos de oleada

| Enemigo | Aspecto | Ataque |
| --- | --- | --- |
| Alevín eléctrico | Pez pequeño amarillo con carga bioluminiscente. | Zigzaguea y descarga al pasar. · Zigzag (n 1, aviso 0.32 s, duración 1.2 s, radio 8 u, vel 156 u/s, daño 8, ángulo 0 rad); Rayo (n 1, aviso 0.3 s, duración 0.28 s, radio 6 u, vel 130 u/s, daño 12, ángulo 0 rad) |
| Nautilo | Caracola azul en espiral con tentáculos. | Lanza una espiral lenta. · Órbita (n 6, aviso 0.32 s, duración 2.4 s, radio 7 u, vel 94 u/s, daño 10, ángulo 0 rad) |
| Coral móvil | Rama roja con patas blindadas. | Se planta y dispara tres puntas. · Abanico (n 3, aviso 0.48 s, duración 1 s, radio 8 u, vel 170 u/s, daño 14, ángulo 0.65 rad) |
| Medusa de fosa | Cúpula transparente de tentáculos luminosos. | Suelta tentáculos eléctricos descendentes. · Cruce (n 3, aviso 0.55 s, duración 1.4 s, radio 8 u, vel 135 u/s, daño 12, ángulo 0.7 rad) |
| Raya gris | Triángulo plano de nácar con cola afilada. | Cruza de lado y deja una estela. · Embestida (n 1, aviso 0.42 s, duración 0.6 s, radio 8 u, vel 245 u/s, daño 17, ángulo 0 rad); Estela (n 4, aviso 0.32 s, duración 1.4 s, radio 12 u, vel 130 u/s, daño 9, ángulo 0 rad) |
| Cangrejillo | Caparazón naranja con pinzas articuladas. | Se mueve lateralmente y pinza al acercarse. · Zigzag (n 1, aviso 0.32 s, duración 0.65 s, radio 8 u, vel 104 u/s, daño 12, ángulo 0 rad); Abanico (n 2, aviso 0.32 s, duración 1 s, radio 10 u, vel 145 u/s, daño 18, ángulo 0.48 rad) |
| Burbujero | Dos globos unidos por una válvula. | Encierra proyectiles lentos que explotan al contacto. · Minas señaladas (n 2, aviso 0.58 s, duración 3.2 s, radio 18 u, vel 72 u/s, daño 20, ángulo 0 rad) |
| Anguila corta | Serpiente azul de cuatro segmentos conductores. | Dibuja una curva eléctrica. · Órbita (n 3, aviso 0.22 s, duración 1.5 s, radio 5 u, vel 190 u/s, daño 13, ángulo 0 rad) |
| Caballito | Cabeza curvada dorada con aleta y cola circular. | Dispara dos chorros en paralelo. · Ráfaga (n 2, aviso 0.38 s, duración 1 s, radio 6 u, vel 185 u/s, daño 15, ángulo 0 rad) |
| Erizo | Esfera de espinas blancas y núcleo turquesa. | Abre sus púas en ocho direcciones. · Salva radial (n 8, aviso 0.6 s, duración 1 s, radio 7 u, vel 125 u/s, daño 16, ángulo 0 rad) |
| Pez linterna | Ojo grande con farol dorado. | Ilumina una línea y lanza un pulso. · Rayo (n 1, aviso 0.65 s, duración 0.4 s, radio 9 u, vel 260 u/s, daño 22, ángulo 0 rad) |
| Sepia gris | Óvalo con ocho brazos y aletas violetas. | Suelta tinta que oculta brevemente su retirada. · Ralentización (n 1, aviso 0.34 s, duración 2.5 s, radio 36 u, vel 130 u/s, daño 4, ángulo 0 rad); Reversa (n 2, aviso 0.32 s, duración 0.8 s, radio 8 u, vel 140 u/s, daño 15, ángulo 0 rad) |
| Perlífero | Concha oval entreabierta con perla luminosa. | Dispara una perla que rebota en un coral. · Rebote (n 1, aviso 0.5 s, duración 3 s, radio 9 u, vel 152 u/s, daño 21, ángulo 0 rad) |
| Morro de hielo | Pez angular blanco con aleta cristalina. | Se desliza y congela una franja. · Embestida (n 1, aviso 0.35 s, duración 0.55 s, radio 8 u, vel 253 u/s, daño 18, ángulo 0 rad); Ralentización (n 1, aviso 0.32 s, duración 2 s, radio 28 u, vel 130 u/s, daño 6, ángulo 0 rad) |
| Lapa | Disco pegado a una placa inclinada. | Salta entre placas dejando una gota. · Embestida (n 1, aviso 0.5 s, duración 0.4 s, radio 8 u, vel 218 u/s, daño 12, ángulo 0 rad); Minas señaladas (n 1, aviso 0.4 s, duración 2.8 s, radio 16 u, vel 130 u/s, daño 18, ángulo 0 rad) |
| Plancton rey | Racimo verde flotante de seis células. | Se abre y dispersa pequeñas partículas. · División (n 4, aviso 0.4 s, duración 1 s, radio 5 u, vel 135 u/s, daño 10, ángulo 0 rad); Salva radial (n 6, aviso 0.32 s, duración 1 s, radio 5 u, vel 115 u/s, daño 12, ángulo 0 rad) |
| Carpa solar | Pez dorado de aletas largas y escamas brillantes. | Abanica cinco destellos frontales. · Abanico (n 5, aviso 0.44 s, duración 1 s, radio 8 u, vel 170 u/s, daño 17, ángulo 1.1 rad) |
| Sifón abisal | Tubo azul con aro emisor plateado. | Aspira un instante y expulsa una onda. · Atracción (n 1, aviso 0.55 s, duración 0.8 s, radio 105 u, vel 130 u/s, daño 6, ángulo 0 rad); Anillo con hueco (n 14, aviso 0.42 s, duración 1 s, radio 7 u, vel 124 u/s, daño 19, ángulo 0.65 rad) |
| Bivalvo | Dos tapas plateadas protegen su núcleo. | Se cierra para protegerse y dispara al abrirse. · Escudo (n 1, aviso 0.25 s, duración 1.3 s, radio 8 u, vel 130 u/s, daño 0, ángulo 0 rad); Ráfaga (n 3, aviso 0.4 s, duración 1 s, radio 8 u, vel 163 u/s, daño 21, ángulo 0.36 rad) |
| Calamar de hielo | Cuerpo violeta con dos tentáculos cristalinos. | Lanza un par de agujas que se cruzan. · Cruce (n 2, aviso 0.48 s, duración 1.6 s, radio 5 u, vel 210 u/s, daño 23, ángulo 0.82 rad) |

### Minijefes

| Minijefe | Aspecto | Ataque |
| --- | --- | --- |
| Kraken Menor | Calamar de seis brazos con tentáculos de cristal. | Barrido (n 2, aviso 0.65 s, duración 1 s, radio 14 u, vel 130 u/s, daño 26, ángulo 1.25 rad); Cruce (n 3, aviso 0.55 s, duración 1 s, radio 8 u, vel 180 u/s, daño 24, ángulo 0.8 rad) |
| Mantarraya Reina | Raya violeta de alas anchas y cola luminosa. | Embestida (n 1, aviso 0.68 s, duración 0.7 s, radio 8 u, vel 310 u/s, daño 27, ángulo 0 rad); Estela (n 5, aviso 0.5 s, duración 2 s, radio 21 u, vel 130 u/s, daño 17, ángulo 0 rad) |
| Cangrejo de Nacre | Cangrejo blanco con pinza gigante blindada. | Minas señaladas (n 3, aviso 0.75 s, duración 2.8 s, radio 36 u, vel 130 u/s, daño 27, ángulo 0 rad); Abanico (n 5, aviso 0.52 s, duración 1 s, radio 8 u, vel 200 u/s, daño 24, ángulo 1.2 rad) |
| Faro Hundido | Torre inclinada con lente, emite señales de profundidad. | Barrido (n 1, aviso 0.85 s, duración 1.2 s, radio 10 u, vel 130 u/s, daño 28, ángulo 1.85 rad); Rayo (n 1, aviso 0.7 s, duración 0.36 s, radio 8 u, vel 130 u/s, daño 28, ángulo 0 rad) |
| Gusano de Sal | Serpiente de cristal blanco con placas de sal de profundidad. | Salva retardada (n 4, aviso 0.75 s, duración 2.3 s, radio 28 u, vel 130 u/s, daño 25, ángulo 0 rad); Salva radial (n 10, aviso 0.56 s, duración 1 s, radio 10 u, vel 135 u/s, daño 22, ángulo 0 rad) |

### Destinos opcionales

| Destino | Jefe | Aspecto del jefe | Ataques | Recompensa |
| --- | --- | --- | --- | --- |
| Planeta Nerida | Reina Nérida | Mantarraya azul coronada y cubierta de placas oceánicas. | Embestida (n 1, aviso 0.9 s, duración 0.8 s, radio 8 u, vel 320 u/s, daño 34, ángulo 0 rad); Minas señaladas (n 4, aviso 0.85 s, duración 4.2 s, radio 32 u, vel 130 u/s, daño 29, ángulo 0 rad); Órbita (n 2, aviso 0.6 s, duración 1 s, radio 12 u, vel 220 u/s, daño 28, ángulo 0.6 rad) | Atuendo Nérida |
| Estrella Pelagos | Ballena Solar | Leviatán dorado de silueta enorme y aletas acorazadas. | Barrido (n 1, aviso 1.05 s, duración 1.6 s, radio 13 u, vel 130 u/s, daño 38, ángulo 2.2 rad); Salva retardada (n 7, aviso 0.9 s, duración 3 s, radio 10 u, vel 160 u/s, daño 30, ángulo 1.1 rad) | 1.100 XP |
| Planeta Ione | Cangrejo Ione | Caparazón blanco con pinzas alternas de cuarzo. | Abanico (n 2, aviso 0.65 s, duración 1 s, radio 14 u, vel 220 u/s, daño 37, ángulo 0.72 rad); Embestida (n 1, aviso 0.8 s, duración 0.7 s, radio 8 u, vel 280 u/s, daño 40, ángulo 0 rad); Minas señaladas (n 3, aviso 0.8 s, duración 3 s, radio 45 u, vel 130 u/s, daño 27, ángulo 0 rad) | Arma: Pinza de Nácar |
| Estrella Sereia | Sirena de Cristal | Figura mecánica de cola cristalina que canta y proyecta señuelos. | Anillo con hueco (n 24, aviso 0.7 s, duración 1 s, radio 10 u, vel 170 u/s, daño 32, ángulo 0.52 rad); Invocación (n 3, aviso 0.85 s, duración 2.4 s, radio 8 u, vel 130 u/s, daño 0, ángulo 0 rad); Minas señaladas (n 3, aviso 1 s, duración 2.5 s, radio 43 u, vel 130 u/s, daño 35, ángulo 0 rad) | 1.350 XP |

### Naves, capitanes y armas

| Nave | Capitán | Aspecto | Ataques | Secuaces | Arma |
| --- | --- | --- | --- | --- | --- |
| Leviatán Nácar | Mael | Capitán de armadura de nácar y escudo de onda. | Ráfaga (n 3, aviso 0.6 s, duración 1 s, radio 13 u, vel 204 u/s, daño 26, ángulo 0 rad); Embestida (n 1, aviso 0.78 s, duración 0.8 s, radio 8 u, vel 295 u/s, daño 33, ángulo 0 rad) | Alevín eléctrico | Ola abisal: Proyectil ancho que crece durante el vuelo. · Abanico (n 1, radio 11 u, vel 260 u/s, daño 34, ángulo 0 rad) · Perforación: 2, rebotes: 0 |
| Caracola Real | Eira | Capitana de caparazón en espiral con dos propulsores. | Salva radial (n 14, aviso 0.55 s, duración 1 s, radio 8 u, vel 155 u/s, daño 25, ángulo 0 rad); Órbita (n 7, aviso 0.5 s, duración 1 s, radio 8 u, vel 170 u/s, daño 26, ángulo 0 rad) | Nautilo | Espiral de Eira: Disparo curvo alrededor del objetivo. · Órbita (n 3, radio 6 u, vel 260 u/s, daño 24, ángulo 0.4 rad) · Perforación: 1, rebotes: 0 |
| Kraken de Hielo | Bor | Capitán calamar de hielo con placas prismáticas. | Barrido (n 2, aviso 0.8 s, duración 1.05 s, radio 14 u, vel 130 u/s, daño 30, ángulo 1.4 rad); Ralentización (n 3, aviso 0.65 s, duración 2.8 s, radio 38 u, vel 130 u/s, daño 17, ángulo 0 rad) | Calamar de hielo | Tentáculo glacial: Látigo de alcance medio; los impactos enlazan una franja corta. · Rayo (n 1, duración 0.45 s, radio 9 u, vel 400 u/s, daño 44, ángulo 0 rad) · Perforación: 4, rebotes: 0 |
| Arca Coral | Sel | Capitana coralina rodeada de seis brazos que plantan arrecifes. | Minas señaladas (n 4, aviso 0.68 s, duración 3.6 s, radio 33 u, vel 130 u/s, daño 25, ángulo 0 rad); Abanico (n 5, aviso 0.5 s, duración 1 s, radio 8 u, vel 174 u/s, daño 27, ángulo 1.25 rad) | Coral móvil | Arrecife de bolsillo: Tres puntas de coral permanecen brevemente tras impactar. · Estela (n 3, duración 1.3 s, radio 7 u, vel 275 u/s, daño 23, ángulo 0.55 rad) · Perforación: 2, rebotes: 0 |

### Jefe final: Thalass, Soberano de la Fosa

Ballena acorazada azul con corona de coral. Supera corrientes y remolinos para expulsarla del Abismo.

Arena: oval · 1900 × 1500 unidades. Un anillo de arrecifes deja tres pasos abiertos. Dos pozos centrales generan corrientes visibles y el faro hundido indica el cambio de marea.

| Fase | Umbral de vida | Patrones |
| --- | --- | --- |
| Fase 1 | 100 % | Órbita (n 1, aviso 0.55 s, duración 2 s, radio 8 u, vel 160 u/s, daño 33, ángulo 0 rad); Anillo con hueco (n 28, aviso 0.8 s, duración 1 s, radio 12 u, vel 182 u/s, daño 37, ángulo 0.53 rad) |
| Fase 2 | 65 % | Invocación (n 2, aviso 1.2 s, duración 6 s, radio 8 u, vel 130 u/s, daño 0, ángulo 0 rad); Atracción (n 1, aviso 0.9 s, duración 1.7 s, radio 142 u, vel 130 u/s, daño 22, ángulo 0 rad); Anillo con hueco (n 32, aviso 0.7 s, duración 1 s, radio 12 u, vel 193 u/s, daño 39, ángulo 0.48 rad) |
| Fase 3 | 30 % | Minas señaladas (n 4, aviso 1 s, duración 4 s, radio 66 u, vel 130 u/s, daño 42, ángulo 0 rad); Salva radial (n 18, aviso 0.62 s, duración 1 s, radio 9 u, vel 215 u/s, daño 41, ángulo 0 rad); Atracción (n 1, aviso 0.85 s, duración 1.4 s, radio 180 u, vel 130 u/s, daño 28, ángulo 0 rad) |

## Cronos de Velar

Galaxia de relojes estelares, fracturas temporales, materia de latón y luz azul. Sus peligros alternan ritmos sin perder avisos claros.

![Bestiario de Cronos de Velar](media/expediciones/velar-01-bestiario.webp)

![Jefes y destinos de Cronos de Velar](media/expediciones/velar-02-jefes.webp)

![Biomas y arsenal de Cronos de Velar](media/expediciones/velar-03-biomas.webp)

[![Cuatro biomas renderizados por el motor](media/expediciones/velar-04-mapas.webp)](media/expediciones/velar-04-mapas.webp)


### Biomas, objetos y cofres

| Bioma | Color | Peligros | Cofre |
| --- | --- | --- | --- |
| Reloj Partido | #D8AC43 | Esfera de péndulo: Esfera colgante que oscila y empuja al piloto. — Empuje (radio 66 u, daño 6, intervalo 3.8 s, factor de velocidad 1); Aguja de reloj: Barre un sector marcado tras un aviso luminoso. — Pulso de área (radio 100 u, daño 19, intervalo 5.1 s, factor de velocidad 1) | Cofre de reloj: Esfera rota con aguja giratoria, botín al mantener la interacción. |
| Minuto Muerto | #79B9DF | Burbuja de tiempo: Reduce velocidad de proyectiles y pilotos al atravesarla. — Ralentización (radio 92 u, intervalo 1.1 s, factor de velocidad 0.53); Eco luminoso: Siluetas temporales de estructuras que se materializan con destellos. — Muro cíclico (radio 45 u, intervalo 4.2 s, factor de velocidad 1) | Caja de arena suspendida: Caja azul transparente con granos suspendidos. |
| Corriente Inversa | #7049B8 | Cinta de inversión: Empuja contra la trayectoria del piloto; el desplazamiento se anuncia con flechas. — Empuje (radio 80 u, daño 4, intervalo 3.6 s, factor de velocidad 1); Puerta temporal: Alterna entre sólida y transitable por turnos. — Muro cíclico (radio 62 u, intervalo 5.8 s, factor de velocidad 1) | Cofre de doble tapa: Las dos tapas se abren en orden inverso. |
| Sol de Intervalo | #FFE7A0 | Pulso de intervalo: Amplifica el movimiento del piloto en radial periódico. — Empuje (radio 120 u, intervalo 4.4 s, factor de velocidad 1.35); Péndulo de luz: Pieza sólida que bloquea trayectorias sin impedir rodearla. — Obstáculo sólido (radio 44 u, intervalo 1 s, factor de velocidad 1) | Arca de sol blanco: Cuatro anillos de latón y un núcleo blanco luminoso. |

### Enemigos de oleada

| Enemigo | Aspecto | Ataque |
| --- | --- | --- |
| Segundero | Aguja dorada caminante con esfera y patas articuladas. | Gira y corta un círculo tras iluminar la punta. · Salva radial (n 8, aviso 0.65 s, duración 1.4 s, radio 85 u, vel 240 u/s, daño 12, ángulo 0 rad) |
| Eco Azul | Figura translúcida doble con contorno azul. | Repite su desplazamiento como estela dañina. · Estela (n 5, aviso 0.6 s, duración 2.1 s, radio 25 u, vel 180 u/s, daño 13, ángulo 0 rad) |
| Tic | Cubo facetado de un punto luminoso. | Dispara un pulso cada segundo. · Disparo dirigido (n 1, aviso 0.32 s, duración 1.4 s, radio 14 u, vel 345 u/s, daño 10, ángulo 0 rad) |
| Tac | Cubo invertido de dos puntos. | Dispara dos pulsos tras una pausa larga. · Ráfaga (n 2, aviso 0.72 s, duración 1.4 s, radio 14 u, vel 390 u/s, daño 14, ángulo 0.14 rad) |
| Péndulo | Peso ovoide suspendido de una barra dorada. | Oscila en arco hacia el piloto. · Barrido (n 5, aviso 0.8 s, duración 1.4 s, radio 115 u, vel 240 u/s, daño 16, ángulo 1.5 rad) |
| Reversa | Flecha morada curvada, cola partida. | Se aleja disparando y vuelve por la misma ruta. · Reversa (n 3, aviso 0.5 s, duración 1.4 s, radio 14 u, vel 318 u/s, daño 12, ángulo 0.46 rad) |
| Minutero | Vara delgada con aro y núcleo azul. | Lanza agujas sucesivas en línea. · Ráfaga (n 3, aviso 0.55 s, duración 1.4 s, radio 14 u, vel 420 u/s, daño 13, ángulo 0.06 rad) |
| Relojero | Araña de latón con esfera central y patas en seis ángulos. | Coloca una esfera con dos pulsos. · Minas señaladas (n 2, aviso 0.9 s, duración 2.3 s, radio 64 u, vel 260 u/s, daño 19, ángulo 0 rad) |
| Grano | Cristal triangular de arena dorada. | Se divide en tres granos que caen en abanico. · División (n 3, aviso 0.48 s, duración 1.4 s, radio 14 u, vel 285 u/s, daño 12, ángulo 0.9 rad) |
| Pausa | Disco azul con marca de pausa. | Se inmoviliza y suelta un anillo lento. · Anillo con hueco (n 12, aviso 0.8 s, duración 2.5 s, radio 78 u, vel 175 u/s, daño 13, ángulo 0 rad) |
| Intervalo | Dos placas separadas con enlaces luminosos. | Dispara entre placas en pulsos alternos. · Cruce (n 4, aviso 0.58 s, duración 1.4 s, radio 14 u, vel 292 u/s, daño 17, ángulo 1.047 rad) |
| Atajo | Portal rosa pequeño con anillo segmentado. | Salta entre dos marcas visibles. · Embestida (n 2, aviso 0.8 s, duración 0.55 s, radio 32 u, vel 395 u/s, daño 15, ángulo 0 rad) |
| Atraso | Bola con reloj y cola de ecos. | Lanza una esfera que explota con cuenta atrás. · Salva retardada (n 1, aviso 0.65 s, duración 1.55 s, radio 75 u, vel 190 u/s, daño 16, ángulo 0 rad) |
| Huso | Trompo metálico con eje y luz central. | Gira y deja tres proyectiles tangentes. · Órbita (n 3, aviso 0.52 s, duración 1.4 s, radio 65 u, vel 276 u/s, daño 13, ángulo 2.094 rad) |
| Medianoche | Luna negra de contorno pálido y ojo blanco. | Oscurece una pequeña zona y lanza un pulso. · Minas señaladas (n 1, aviso 0.7 s, duración 1.8 s, radio 86 u, vel 260 u/s, daño 14, ángulo 0 rad); Disparo dirigido (n 1, aviso 0.47 s, duración 1.4 s, radio 14 u, vel 335 u/s, daño 17, ángulo 0 rad) |
| Alba | Medio sol dorado con base azul. | Abre un abanico de destellos hacia el piloto. · Abanico (n 5, aviso 0.55 s, duración 1.4 s, radio 14 u, vel 310 u/s, daño 14, ángulo 1.1 rad) |
| Anacron | Robot de cuatro alas con cuerpo ovalado. | Zigzaguea y deja dos ecos. · Zigzag (n 2, aviso 0.45 s, duración 1.4 s, radio 14 u, vel 350 u/s, daño 13, ángulo 0.7 rad); Estela (n 2, aviso 0.45 s, duración 1.45 s, radio 27 u, vel 260 u/s, daño 13, ángulo 0 rad) |
| Rastro | Cinta segmentada de tres fragmentos. | Dibuja una línea que se activa con retraso. · Rayo (n 1, aviso 1.0 s, duración 0.3 s, radio 20 u, vel 0 u/s, daño 15, ángulo 0 rad) |
| Fase | Poliedro que parpadea, núcleo turquesa. | Alterna avance y disparo con señal previa. · Embestida (n 1, aviso 0.72 s, duración 0.5 s, radio 30 u, vel 355 u/s, daño 17, ángulo 0 rad); Abanico (n 3, aviso 0.4 s, duración 1.4 s, radio 14 u, vel 315 u/s, daño 15, ángulo 0.65 rad) |
| Metrónomo | Prisma de latón con brazo oscilante. | Barre izquierda y derecha con un haz corto. · Barrido (n 2, aviso 0.9 s, duración 0.65 s, radio 155 u, vel 0 u/s, daño 20, ángulo 1.7 rad) |

### Minijefes

| Minijefe | Aspecto | Ataque |
| --- | --- | --- |
| Péndulo Mayor | Peso gigante sujeto a un arco; barre media arena y suelta tres ondas. | Barrido (n 3, aviso 1.1 s, duración 0.6 s, radio 220 u, vel 260 u/s, daño 25, ángulo 2.8 rad); Anillo con hueco (n 12, aviso 0.7 s, duración 1.4 s, radio 14 u, vel 248 u/s, daño 22, ángulo 0 rad) |
| Reina del Retraso | Figura con dos halos desfasados; planta salvas en orden. | Salva retardada (n 6, aviso 1.0 s, duración 1.4 s, radio 14 u, vel 310 u/s, daño 26, ángulo 1.35 rad); Minas señaladas (n 3, aviso 0.9 s, duración 1.4 s, radio 54 u, vel 260 u/s, daño 24, ángulo 0 rad) |
| Espejo de Ayer | Doble cristalino humano; copia la ruta antigua del piloto con aviso. | Estela (n 7, aviso 1.15 s, duración 2.1 s, radio 32 u, vel 260 u/s, daño 27, ángulo 0 rad); Reversa (n 5, aviso 0.8 s, duración 1.4 s, radio 14 u, vel 310 u/s, daño 28, ángulo 1.0 rad) |
| Guardapuertas | Dos columnas con ojos abren portales de ondas laterales. | Cruce (n 8, aviso 0.95 s, duración 1.4 s, radio 14 u, vel 275 u/s, daño 29, ángulo 1.57 rad); Abanico (n 5, aviso 0.8 s, duración 1.4 s, radio 14 u, vel 325 u/s, daño 24, ángulo 1.4 rad) |
| Cronómetro Negro | Disco oscuro con aguja roja; separa la arena en sectores pulsantes. | Anillo con hueco (n 16, aviso 1.0 s, duración 1.4 s, radio 90 u, vel 248 u/s, daño 28, ángulo 0 rad); Barrido (n 2, aviso 1.15 s, duración 0.75 s, radio 240 u, vel 260 u/s, daño 32, ángulo 2.1 rad) |

### Destinos opcionales

| Destino | Jefe | Aspecto del jefe | Ataques | Recompensa |
| --- | --- | --- | --- | --- |
| Estrella Hora Prima | Cronista Prima | Figura con reloj en el pecho; salvas diferidas y círculos secuenciales. | Salva retardada (n 6, aviso 1.1 s, duración 1.45 s, radio 18 u, vel 315 u/s, daño 27, ángulo 1.25 rad); Minas señaladas (n 4, aviso 0.88 s, duración 1.4 s, radio 79 u, vel 260 u/s, daño 30, ángulo 0 rad) | 1.000 XP |
| Planeta Veyr | Doble Veyr | Dos cuerpos enlazados por una sombra; alternan cargas y repiten la ruta. | Embestida (n 2, aviso 0.95 s, duración 0.75 s, radio 48 u, vel 480 u/s, daño 33, ángulo 0 rad); Estela (n 5, aviso 0.95 s, duración 2.5 s, radio 40 u, vel 260 u/s, daño 30, ángulo 0 rad) | Atuendo Veyr |
| Planeta Aión | Custodio Aión | Esfera acorazada de anillos detenidos y liberados con huecos giratorios. | Anillo con hueco (n 24, aviso 1.05 s, duración 1.4 s, radio 115 u, vel 250 u/s, daño 35, ángulo 0 rad); Órbita (n 6, aviso 0.9 s, duración 2.4 s, radio 145 u, vel 300 u/s, daño 31, ángulo 1.047 rad) | Arma: Hora Cero |
| Estrella Nadir | Nadir de Cristal | Silueta triangular que invierte proyectiles y libera agujas paralelas. | Reversa (n 9, aviso 0.9 s, duración 1.4 s, radio 14 u, vel 370 u/s, daño 35, ángulo 1.7 rad); Ráfaga (n 7, aviso 0.82 s, duración 1.4 s, radio 14 u, vel 430 u/s, daño 38, ángulo 0.28 rad) | 1.400 XP |

### Naves, capitanes y armas

| Nave | Capitán | Aspecto | Ataques | Secuaces | Arma |
| --- | --- | --- | --- | --- | --- |
| Meridiano | Hora Velar | Marca salvas diferidas y cruza en diagonal. | Salva retardada (n 7, aviso 1.0 s, duración 1.4 s, radio 14 u, vel 380 u/s, daño 28, ángulo 1.1 rad); Embestida (n 2, aviso 0.9 s, duración 0.6 s, radio 40 u, vel 460 u/s, daño 31, ángulo 0 rad) | Segundero | Salva retardada: Tres tiros activados en secuencia. · Salva retardada (n 3, radio 5 u, vel 480 u/s, daño 1.3, ángulo 0.25 rad) · Perforación: 1, rebotes: 0 |
| Paréntesis | Iven | Encierra corredores con arcos temporales. | Barrido (n 2, aviso 1.15 s, duración 0.7 s, radio 230 u, vel 0 u/s, daño 32, ángulo 1.75 rad); Cruce (n 4, aviso 0.95 s, duración 1.4 s, radio 14 u, vel 360 u/s, daño 28, ángulo 1.047 rad) | Intervalo | Arco temporal: El proyectil curva al expirar. · Retorno (n 2, radio 5 u, vel 500 u/s, daño 1.2, ángulo 0.35 rad) · Perforación: 1, rebotes: 1 |
| Nave Reversa | Soren | Vuelve sobre sus rutas y deja ecos dañinos. | Reversa (n 7, aviso 0.9 s, duración 1.4 s, radio 14 u, vel 380 u/s, daño 32, ángulo 1.35 rad); Estela (n 5, aviso 1.0 s, duración 2.3 s, radio 37 u, vel 260 u/s, daño 34, ángulo 0 rad) | Reversa | Retorno: Disparo que vuelve y golpea al regresar. · Retorno (n 1, radio 7 u, vel 550 u/s, daño 1.58, ángulo 0 rad) · Perforación: 2, rebotes: 1 |
| Última Hora | Mera | Barre con su haz y pausa para cargar pulsos. | Rayo (n 2, aviso 1.1 s, duración 0.45 s, radio 24 u, vel 260 u/s, daño 36, ángulo 0 rad); Salva radial (n 18, aviso 0.9 s, duración 1.4 s, radio 14 u, vel 270 u/s, daño 31, ángulo 0 rad) | Metrónomo | Péndulo espectral: Orbe que oscila mientras avanza. · Zigzag (n 1, radio 10 u, vel 460 u/s, daño 1.65, ángulo 0 rad) · Perforación: 2, rebotes: 1 |

### Jefe final: Velar, Custodio del Último Segundo

Figura alta con corona de agujas y capa de fragmentos suspendidos. Al vencer se abre un portal de retorno a la partida libre.

Arena: square · 1700 × 1700 unidades. Reloj central con cuatro puertas de fase y pasarelas exteriores. Las puertas alternan acceso con luces de cuenta atrás; el reloj marca la próxima secuencia.

| Fase | Umbral de vida | Patrones |
| --- | --- | --- |
| Fase 1 | 100 % | Barrido (n 2, aviso 1.05 s, duración 0.7 s, radio 350 u, vel 260 u/s, daño 39, ángulo 1.6 rad); Salva retardada (n 12, aviso 1.15 s, duración 1.4 s, radio 14 u, vel 375 u/s, daño 37, ángulo 2.3 rad) |
| Fase 2 | 65 % | Invocación (n 2, aviso 1.35 s, duración 1.4 s, radio 270 u, vel 260 u/s, daño 0, ángulo 0 rad); Cruce (n 12, aviso 0.95 s, duración 1.4 s, radio 14 u, vel 335 u/s, daño 42, ángulo 1.57 rad); Minas señaladas (n 4, aviso 1.0 s, duración 1.4 s, radio 80 u, vel 260 u/s, daño 40, ángulo 0 rad) |
| Fase 3 | 30 % | Estela (n 8, aviso 1.2 s, duración 2.8 s, radio 46 u, vel 260 u/s, daño 46, ángulo 0 rad); Reversa (n 16, aviso 0.9 s, duración 1.4 s, radio 14 u, vel 410 u/s, daño 43, ángulo 2.0 rad); Anillo con hueco (n 28, aviso 1.15 s, duración 1.4 s, radio 150 u, vel 320 u/s, daño 45, ángulo 0 rad) |

## Eclipse de Nox

Materia oscura, arquitectura flotante y halos de luz. Negro azulado y bordes de color intenso.

![Bestiario de Eclipse de Nox](media/expediciones/nox-01-bestiario.webp)

![Jefes y destinos de Eclipse de Nox](media/expediciones/nox-02-jefes.webp)

![Biomas y arsenal de Eclipse de Nox](media/expediciones/nox-03-biomas.webp)

[![Cuatro biomas renderizados por el motor](media/expediciones/nox-04-mapas.webp)](media/expediciones/nox-04-mapas.webp)


### Biomas, objetos y cofres

| Bioma | Color | Peligros | Cofre |
| --- | --- | --- | --- |
| Umbral Negro | #11192D | Sombras móviles: Neblina animada con visión reducida dentro de su perímetro. — Visibilidad reducida (radio 136 u, intervalo 1.3 s, factor de velocidad 0.95); Obelisco del Umbral: Proyecta franjas negras previamente señaladas. — Pulso de área (radio 91 u, daño 18, intervalo 4 s, factor de velocidad 0.9) | Cofre de obsidiana: Cerradura blanca de luz, caja angulosa negra. |
| Halo Carmesí | #C92C49 | Halos carmesíes: Anillos rojos expansivos con huecos que se anuncian antes de pulsar. — Pulso de área (radio 140 u, daño 23, intervalo 4.7 s, factor de velocidad 1); Lentes sólidos: Lente sólida que desvía las trayectorias. — Reflectante (radio 42 u, intervalo 2.5 s, factor de velocidad 1) | Cofre Eclipse: Cofre rojo en forma de eclipse con aro negro. |
| Vacío Violeta | #7945C9 | Pozo umbral: Atracción dirigida hacia un núcleo, avisada mediante un halo violeta. — Atracción (radio 154 u, daño 8, intervalo 3.3 s, factor de velocidad 0.75); Motas orbitales: Cristales oscuros que orbitan alrededor de los núcleos y dañan al contacto. — Descarga eléctrica (radio 78 u, daño 13, intervalo 2 s, factor de velocidad 0.9) | Cofre del Vacío: Cristal negro flotante con núcleo violeta. |
| Alba Fantasma | #91EAE7 | Muros espectrales: Muros cíclicos transparentes aparecen tras un destello y vuelven a desaparecer. — Muro cíclico (radio 65 u, intervalo 4.5 s, factor de velocidad 1); Corriente fantasma: Corrientes claras que empujan suavemente al piloto. — Empuje (radio 110 u, intervalo 2.2 s, factor de velocidad 1) | Arca de Alba: Arca blanca semitransparente y cuatro esquinas luminosas. |

### Enemigos de oleada

| Enemigo | Aspecto | Ataque |
| --- | --- | --- |
| Sombra alada | Ala negra con borde rojo. | Planea en diagonal y deja una estela corta. · Embestida (n 1, aviso 0.52 s, duración 0.6 s, radio 36 u, vel 350 u/s, daño 19, ángulo 0 rad); Estela (n 1, aviso 0.48 s, duración 1.6 s, radio 16 u, vel 210 u/s, daño 9, ángulo 0 rad) |
| Ojo de Nox | Iris blanco flotante. | Fija una línea y emite un pulso. · Rayo (n 1, aviso 0.72 s, duración 0.3 s, radio 14 u, vel 210 u/s, daño 24, ángulo 0 rad) |
| Velo oscuro | Capa triangular sin cuerpo. | Se abre y lanza dos tiros laterales. · Abanico (n 2, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 280 u/s, daño 14, ángulo 1.3 rad) |
| Halo roto | Aro negro incompleto. | Expande un círculo con una abertura. · Anillo con hueco (n 13, aviso 0.8 s, duración 1.6 s, radio 24 u, vel 180 u/s, daño 17, ángulo 5.25 rad) |
| Aguja umbral | Aguja cian con cola. | Embiste tras un destello. · Embestida (n 1, aviso 0.48 s, duración 0.36 s, radio 36 u, vel 410 u/s, daño 25, ángulo 0 rad) |
| Espectro rojo | Figura de humo carmesí. | Dispara un orbe que curva lentamente. · Órbita (n 1, aviso 0.48 s, duración 2.4 s, radio 28 u, vel 195 u/s, daño 17, ángulo 0 rad) |
| Lóbulo oscuro | Gota negra con borde violeta. | Se divide en dos al recibir daño. · División (n 2, aviso 0.48 s, duración 0.4 s, radio 120 u, vel 210 u/s, daño 8, ángulo 0 rad) |
| Vigía vacío | Obelisco pequeño con iris. | Alterna un haz vertical y uno horizontal. · Rayo (n 1, aviso 0.7 s, duración 0.4 s, radio 36 u, vel 210 u/s, daño 20, ángulo 0 rad); Rayo (n 1, aviso 0.7 s, duración 0.4 s, radio 36 u, vel 210 u/s, daño 20, ángulo 0 rad) |
| Filo lunar | Media luna flotante. | Lanza una media luna giratoria. · Órbita (n 3, aviso 0.48 s, duración 1.8 s, radio 36 u, vel 245 u/s, daño 14, ángulo 0.68 rad) |
| Eclipse menor | Dos discos solapados. | Oculta su centro y expulsa cuatro destellos. · Salva radial (n 4, aviso 0.6 s, duración 1.6 s, radio 36 u, vel 260 u/s, daño 22, ángulo 0 rad) |
| Parpadeante | Cubo negro intermitente. | Salta entre dos marcas anunciadas. · Salva retardada (n 2, aviso 0.85 s, duración 0.2 s, radio 34 u, vel 210 u/s, daño 23, ángulo 0 rad); Embestida (n 1, aviso 0.48 s, duración 0.5 s, radio 36 u, vel 315 u/s, daño 14, ángulo 0 rad) |
| Alcaudón astral | Ave angulosa con pico blanco. | Hace una pasada y deja dos púas. · Embestida (n 1, aviso 0.48 s, duración 0.5 s, radio 36 u, vel 335 u/s, daño 14, ángulo 0 rad); Abanico (n 2, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 300 u/s, daño 16, ángulo 0.7 rad) |
| Espejo negro | Placa oscura con borde cian. | Dispara dos proyectiles en espejo. · Abanico (n 2, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 245 u/s, daño 18, ángulo 0.66 rad) |
| Sombra gemela | Dos imágenes pequeñas enlazadas. | Cruzan rutas y emiten un arco entre ellas. · Cruce (n 2, aviso 0.65 s, duración 1.6 s, radio 36 u, vel 210 u/s, daño 25, ángulo 1.5 rad); Embestida (n 1, aviso 0.48 s, duración 0.55 s, radio 36 u, vel 250 u/s, daño 14, ángulo 0 rad) |
| Bóveda | Cúpula violeta sobre patas. | Crea una zona de cobertura y dispara desde ella. · Escudo (n 2, aviso 0.48 s, duración 2.2 s, radio 63 u, vel 210 u/s, daño 14, ángulo 0 rad); Disparo dirigido (n 1, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 235 u/s, daño 19, ángulo 0 rad) |
| Fase roja | Rombo rojo con núcleo negro. | Alterna avance y explosión de corto alcance. · Minas señaladas (n 1, aviso 0.75 s, duración 0.35 s, radio 64 u, vel 210 u/s, daño 27, ángulo 0 rad); Embestida (n 1, aviso 0.48 s, duración 0.5 s, radio 36 u, vel 290 u/s, daño 14, ángulo 0 rad) |
| Penumbra | Nube negra con cuatro ojos. | Suelta una mancha que se desvanece. · Veneno (n 1, aviso 0.7 s, duración 2.8 s, radio 54 u, vel 210 u/s, daño 8, ángulo 0 rad) |
| Cometa inverso | Punta blanca con estela negra. | Retrocede lanzando tres partículas. · Reversa (n 3, aviso 0.48 s, duración 0.6 s, radio 36 u, vel 240 u/s, daño 15, ángulo 0.78 rad) |
| Lacre | Sello circular rojo. | Planta una marca que pulsa una vez. · Minas señaladas (n 1, aviso 1.1 s, duración 0.2 s, radio 67 u, vel 210 u/s, daño 35, ángulo 0 rad) |
| Ala cenital | Cruz de cuatro alas. | Gira y dispersa cuatro tiros tangentes. · Salva radial (n 4, aviso 0.58 s, duración 1.6 s, radio 36 u, vel 240 u/s, daño 22, ángulo 0 rad) |

### Minijefes

| Minijefe | Aspecto | Ataque |
| --- | --- | --- |
| Eclipse Gemelo | Dos discos unidos por un haz que orbitan y cruzan trayectorias. | Órbita (n 8, aviso 0.75 s, duración 2 s, radio 125 u, vel 225 u/s, daño 50, ángulo 0 rad); Cruce (n 2, aviso 1 s, duración 1.6 s, radio 36 u, vel 210 u/s, daño 66, ángulo 0 rad) |
| Ave de Obsidiana | Ave de cuatro alas dentadas y cola luminosa: pasadas diagonales y plumas. | Embestida (n 1, aviso 0.72 s, duración 0.6 s, radio 36 u, vel 450 u/s, daño 78, ángulo 0 rad); Abanico (n 9, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 295 u/s, daño 48, ángulo 1.75 rad) |
| Custodio del Trono | Caballero de placas rojas que avanza protegido y responde con ondas. | Escudo (n 1, aviso 0.48 s, duración 2.6 s, radio 74 u, vel 210 u/s, daño 14, ángulo 0 rad); Anillo con hueco (n 19, aviso 0.75 s, duración 1.6 s, radio 36 u, vel 220 u/s, daño 64, ángulo 3.1 rad) |
| Iris de Medianoche | Ojo violeta con tres párpados; haz giratorio y ojos señuelo. | Barrido (n 1, aviso 0.88 s, duración 1.2 s, radio 36 u, vel 210 u/s, daño 72, ángulo 1.9 rad); Invocación (n 3, aviso 0.9 s, duración 4 s, radio 36 u, vel 210 u/s, daño 14, ángulo 0 rad) |
| Sombra Coronada | Figura alta de corona flotante que copia la ruta del piloto con sombra diferida. | Estela (n 4, aviso 0.9 s, duración 2.2 s, radio 25 u, vel 210 u/s, daño 36, ángulo 0 rad); Salva retardada (n 5, aviso 1.2 s, duración 0.35 s, radio 50 u, vel 210 u/s, daño 73, ángulo 0 rad) |

### Destinos opcionales

| Destino | Jefe | Aspecto del jefe | Ataques | Recompensa |
| --- | --- | --- | --- | --- |
| Estrella Noxis | Emperatriz Noxis | Figura negra con corona de eclipse y hojas carmesíes. | Anillo con hueco (n 28, aviso 0.9 s, duración 1.6 s, radio 36 u, vel 190 u/s, daño 44, ángulo 5.1 rad); Abanico (n 9, aviso 0.58 s, duración 1.6 s, radio 36 u, vel 300 u/s, daño 49, ángulo 1.65 rad) | Atuendo Eclipse |
| Planeta Umbriel | Titán Umbriel | Gólem negro con máscara blanca y placas de obsidiana. | Cruce (n 4, aviso 1.05 s, duración 1.6 s, radio 39 u, vel 210 u/s, daño 64, ángulo 0 rad); Salva radial (n 14, aviso 0.7 s, duración 1.6 s, radio 36 u, vel 210 u/s, daño 43, ángulo 0 rad); Salva radial (n 22, aviso 0.9 s, duración 1.6 s, radio 36 u, vel 170 u/s, daño 48, ángulo 0 rad) | 1.150 XP |
| Planeta Vanta | Cazador Vanta | Cazador de cuatro alas dentadas, con núcleo cian. | Salva retardada (n 3, aviso 1 s, duración 0.5 s, radio 44 u, vel 210 u/s, daño 65, ángulo 0 rad); Embestida (n 1, aviso 0.65 s, duración 0.5 s, radio 36 u, vel 425 u/s, daño 14, ángulo 0 rad); Órbita (n 3, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 270 u/s, daño 57, ángulo 0.85 rad) | Arma: Arma Ala Umbral |
| Estrella Eos Negra | Oráculo Eos | Esfera negra con iris turquesa y tres ojos de señuelo. | Invocación (n 3, aviso 0.75 s, duración 4 s, radio 36 u, vel 210 u/s, daño 14, ángulo 0 rad); Barrido (n 1, aviso 0.9 s, duración 1.35 s, radio 25 u, vel 210 u/s, daño 70, ángulo 1.1 rad); Rayo (n 1, aviso 0.85 s, duración 0.5 s, radio 22 u, vel 210 u/s, daño 83, ángulo 0 rad) | 1.500 XP |

### Naves, capitanes y armas

| Nave | Capitán | Aspecto | Ataques | Secuaces | Arma |
| --- | --- | --- | --- | --- | --- |
| Trono de Nox | Kaelis | Capitana de corona roja y armadura oscura. | Anillo con hueco (n 23, aviso 0.9 s, duración 1.6 s, radio 36 u, vel 200 u/s, daño 47, ángulo 5 rad); Barrido (n 1, aviso 0.8 s, duración 0.8 s, radio 25 u, vel 210 u/s, daño 60, ángulo 0 rad) | Halo roto | Corona umbral: Aro expansivo con una abertura orientada al blanco. · Anillo con hueco (n 14, radio 5 u, vel 365 u/s, daño 42, ángulo 5.1 rad) · Perforación: 0, rebotes: 0 |
| Espejo Carmesí | Rhea | Capitana de placas carmesíes y lentes oscuras. | Cruce (n 4, aviso 0.72 s, duración 1.6 s, radio 36 u, vel 210 u/s, daño 71, ángulo 0 rad); Rebote (n 8, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 290 u/s, daño 48, ángulo 2.25 rad) | Espejo negro | Reflejo rojo: Dos tiros que rebotan una vez. · Rebote (n 2, radio 6 u, vel 465 u/s, daño 76, ángulo 0.6 rad) · Perforación: 0, rebotes: 1 |
| Altar Vacío | Morven | Capitán de máscara negra y nodo gravitatorio. | Atracción (n 2, aviso 1 s, duración 2.1 s, radio 120 u, vel 210 u/s, daño 25, ángulo 0 rad); Órbita (n 13, aviso 0.48 s, duración 1.6 s, radio 36 u, vel 230 u/s, daño 52, ángulo 6 rad) | Vigía vacío | Pozo portátil: Orbe que atrae enemigos comunes al expirar. · Atracción (n 1, duración 1.6 s, radio 18 u, vel 270 u/s, daño 125, ángulo 0 rad) · Perforación: 0, rebotes: 0 |
| Aurora Muerta | Elian | Capitán blanco espectral de alas angulosas. | Embestida (n 1, aviso 0.72 s, duración 0.6 s, radio 36 u, vel 430 u/s, daño 96, ángulo 0 rad); Rayo (n 3, aviso 0.8 s, duración 0.35 s, radio 22 u, vel 210 u/s, daño 74, ángulo 0 rad) | Aguja umbral | Lámina fantasma: Corte ancho que atraviesa blancos alineados. · Rayo (n 1, radio 16 u, vel 520 u/s, daño 96, ángulo 0 rad) · Perforación: 5, rebotes: 0 |

### Jefe final: Nox, Soberano del Eclipse

Figura negra de cuatro alas, rostro blanco y corona roja fragmentada. Sus sombras y barridos conservan ventanas de vulnerabilidad.

Arena: circle · 1900 × 1900 unidades. Eclipse en el fondo, tres obeliscos exteriores y un trono central delimitan rutas amplias. Los obeliscos avisan con anillos y se desactivan temporalmente al dañarlos.

| Fase | Umbral de vida | Patrones |
| --- | --- | --- |
| Fase 1 | 100 % | Anillo con hueco (n 34, aviso 1.1 s, duración 1.6 s, radio 36 u, vel 205 u/s, daño 80, ángulo 5.05 rad); Órbita (n 9, aviso 0.75 s, duración 1.6 s, radio 36 u, vel 295 u/s, daño 65, ángulo 1.95 rad) |
| Fase 2 | 65 % | Invocación (n 2, aviso 1.1 s, duración 5 s, radio 36 u, vel 210 u/s, daño 14, ángulo 0 rad); Minas señaladas (n 3, aviso 1.2 s, duración 0.7 s, radio 110 u, vel 210 u/s, daño 92, ángulo 0 rad); Anillo con hueco (n 30, aviso 0.85 s, duración 1.6 s, radio 36 u, vel 280 u/s, daño 85, ángulo 5.45 rad) |
| Fase 3 | 30 % | Salva retardada (n 6, aviso 1.25 s, duración 0.55 s, radio 72 u, vel 210 u/s, daño 106, ángulo 0 rad); Estela (n 4, aviso 1.1 s, duración 3.4 s, radio 40 u, vel 210 u/s, daño 55, ángulo 0 rad); Barrido (n 2, aviso 1.1 s, duración 1.6 s, radio 34 u, vel 210 u/s, daño 109, ángulo 2.8 rad); Anillo con hueco (n 39, aviso 0.9 s, duración 1.6 s, radio 36 u, vel 255 u/s, daño 95, ángulo 5.4 rad) |

## Capturas reales de las cinco expediciones

Chrome, perfil de prueba aislado; escenarios de vuelo, jefe final, abordaje, portal y atlas. No son partidas competitivas ni imágenes generadas.

| Galaxia | Vuelo | Jefe final | Otras escenas |
| --- | --- | --- | --- |
| Nébula de Kairon | [![Vuelo](media/expediciones/partida/kairon-flight.png)](media/expediciones/partida/kairon-flight.png) | [![Jefe final](media/expediciones/partida/kairon-final.png)](media/expediciones/partida/kairon-final.png) | [Atlas](media/expediciones/partida/kairon-atlas.png) · [Abordaje](media/expediciones/partida/kairon-ship.png) · [Portal](media/expediciones/partida/kairon-portal.png) |
| Forja de Asterion | [![Vuelo](media/expediciones/partida/asterion-flight.png)](media/expediciones/partida/asterion-flight.png) | [![Jefe final](media/expediciones/partida/asterion-final.png)](media/expediciones/partida/asterion-final.png) | [Atlas](media/expediciones/partida/asterion-atlas.png) · [Abordaje](media/expediciones/partida/asterion-ship.png) · [Portal](media/expediciones/partida/asterion-portal.png) |
| Abismo de Thalass | [![Vuelo](media/expediciones/partida/thalass-flight.png)](media/expediciones/partida/thalass-flight.png) | [![Jefe final](media/expediciones/partida/thalass-final.png)](media/expediciones/partida/thalass-final.png) | [Atlas](media/expediciones/partida/thalass-atlas.png) · [Abordaje](media/expediciones/partida/thalass-ship.png) · [Portal](media/expediciones/partida/thalass-portal.png) |
| Cronos de Velar | [![Vuelo](media/expediciones/partida/velar-flight.png)](media/expediciones/partida/velar-flight.png) | [![Jefe final](media/expediciones/partida/velar-final.png)](media/expediciones/partida/velar-final.png) | [Atlas](media/expediciones/partida/velar-atlas.png) · [Abordaje](media/expediciones/partida/velar-ship.png) · [Portal](media/expediciones/partida/velar-portal.png) |
| Eclipse de Nox | [![Vuelo](media/expediciones/partida/nox-flight.png)](media/expediciones/partida/nox-flight.png) | [![Jefe final](media/expediciones/partida/nox-final.png)](media/expediciones/partida/nox-final.png) | [Atlas](media/expediciones/partida/nox-atlas.png) · [Abordaje](media/expediciones/partida/nox-ship.png) · [Portal](media/expediciones/partida/nox-portal.png) |
