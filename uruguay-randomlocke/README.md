# Bichos Orientales: Randomlocke Uruguay

Juego de captura y combate de criaturas por turnos, con reglas **Randomlocke** y ambientado en Uruguay. Todo es original: 37 "bichos" inspirados en la fauna, la cultura y el folclore uruguayo, con sprites en pixel art generados por código.

## Cómo jugar

Abrí `index.html` en el navegador. No necesita instalación ni servidor. La partida se guarda sola en el navegador.

Caminás con tu personaje por un mundo de casillas, como en los juegos clásicos del género:

- **Computadora:** flechas o WASD para caminar, Z o Enter para hablar y revisar, X o Esc para abrir el menú.
- **Celular:** cruceta en pantalla, botón **A** para hablar y **☰** para el menú.
- En la **hierba alta** aparecen bichos salvajes. Los **entrenadores** te desafían si pasás por delante.
- Entrás a la **policlínica**, el **almacén** y los **gimnasios** caminando hacia la puerta.
- Para seguir viaje, salí por el **norte** de cada ciudad o ruta. Por el **sur** volvés.

## Reglas Randomlocke

- **Todo aleatorio según la semilla:** tu inicial, los bichos de cada zona y los equipos de entrenadores, líderes y Liga.
- **Un encuentro por zona:** solo podés capturar el primer bicho de cada ciudad o ruta.
- **Muerte permanente** (opcional): el bicho que se debilita va al cementerio.
- **Cláusula de duplicados**, **tope de nivel** según el próximo líder, **experiencia compartida** y **legendarios en la hierba**: se activan o desactivan al empezar.

## El mapa

Recorrés Uruguay desde Montevideo: Canelones, Punta del Este, Cabo Polonio, Treinta y Tres, Melo, Rivera, las minas de amatista de Artigas, Salto, Paysandú, Fray Bentos y Colonia, y volvés a la Liga Celeste en el Estadio Centenario.

| Gimnasio | Líder | Tipo | Medalla |
|---|---|---|---|
| Canelones | Viñatera Rosa | Planta | Tannat |
| Punta del Este | Surfista Marina | Agua | Ola |
| Treinta y Tres | Ornitóloga Tala | Volador | Pluma |
| Melo | Gaucho Baldomero | Tierra | Cuchilla |
| Rivera | Comerciante Volta | Eléctrico | Frontera |
| Salto | Termalista Brasa | Fuego | Termal |
| Paysandú | Herpetólogo Yaco | Veneno | Meseta |
| Colonia | Guía Suspiro | Fantasma | Suspiro |

## Legendarios: los tambores del candombe

Aparecen en Montevideo, en **Las Llamadas**. Se desbloquean a medida que ganás medallas.

| Bicho | Tipo | Dónde | Requisito |
|---|---|---|---|
| Chico | Eléctrico/Volador | Barrio Sur · Isla de Flores | 3 medallas |
| Repique | Fuego/Normal | Palermo · Calle Ansina | 5 medallas |
| Piano | Tierra/Fantasma | Cordón · Medio Mundo | 7 medallas |

Solmayo, Ombuzar, Luzmala y Pamperón ahora son bichos raros: aparecen una sola vez en Cerro Catedral, Valle Edén, la Quebrada de los Cuervos y las Grutas del Palacio.

## Bichos

Ceibín → Ceibazo, Brasito → Parrillón, Lobito → Lobomar, Terito → Terorro, Carpinchito → Carpinchón, Mulita → Mulitanque, Hornerito → Hornerazo, Yararita → Yararey, Lucerna → Lucernón, Matecito → Matetermo, Tamborín → Candombón, Ñandusito → Ñandurrón, y además Doradillo, Carancho, Butiacoco, Lobizón, Bentechispa y Ballenafranca.

Objetos: Pelota Celeste, Pelota Garra, Pelota Maracaná, Bizcocho, Torta Frita y Dulce de Leche.

## Archivos

- `js/data.js`: especies, tipos, movimientos, zonas del mapa y objetos.
- `js/sprites.js`: dibuja cada bicho en pixel art de 32×32.
- `js/game.js`: combate, capturas, reglas, menús y guardado.
- `js/overworld.js`: el mundo para explorar: mapas, personaje, entrenadores, edificios y controles.
