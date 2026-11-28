// ===== Bichos Orientales — datos del juego =====
// Criaturas, tipos, movimientos y mapa de Uruguay. Todo original.

const TYPES = ['Normal','Fuego','Agua','Planta','Eléctrico','Tierra','Volador','Bicho','Veneno','Fantasma'];
const TYPE_COLORS = {
  Normal:'#a8a77a', Fuego:'#ee8130', Agua:'#4f8fe6', Planta:'#62bc5a', 'Eléctrico':'#e8c62a',
  Tierra:'#c69a4a', Volador:'#9a8ee8', Bicho:'#9fb520', Veneno:'#a64fb0', Fantasma:'#6c5a9c'
};
// Eficacia: atacante -> { defensor: multiplicador }
const CHART = {
  Normal:{Fantasma:0},
  Fuego:{Planta:2,Bicho:2,Agua:.5,Fuego:.5,Tierra:.5},
  Agua:{Fuego:2,Tierra:2,Agua:.5,Planta:.5},
  Planta:{Agua:2,Tierra:2,Fuego:.5,Planta:.5,Volador:.5,Bicho:.5,Veneno:.5},
  'Eléctrico':{Agua:2,Volador:2,'Eléctrico':.5,Planta:.5,Tierra:0},
  Tierra:{Fuego:2,'Eléctrico':2,Veneno:2,Planta:.5,Bicho:.5,Volador:0},
  Volador:{Planta:2,Bicho:2,'Eléctrico':.5,Tierra:.5},
  Bicho:{Planta:2,Fantasma:2,Fuego:.5,Volador:.5,Veneno:.5},
  Veneno:{Planta:2,Veneno:.5,Tierra:.5,Fantasma:.5},
  Fantasma:{Fantasma:2,Normal:0,Bicho:.5}
};
function typeMult(atk, defTypes){ let m=1; for(const d of defTypes){ const r=CHART[atk]?.[d]; if(r!==undefined) m*=r; } return m; }

// Movimientos: [tipo, poder, precisión, efecto]
const MOVES = {
  'Placaje':['Normal',40,100], 'Arañazo':['Normal',40,100], 'Ataque Rápido':['Normal',40,100,'prio'],
  'Golpe Cuerpo':['Normal',80,100], 'Derribo':['Normal',95,85], 'Garra Charrúa':['Normal',110,90],
  'Gruñido':['Normal',0,100,'foeAtk-'], 'Malicioso':['Normal',0,100,'foeDef-'],
  'Mateada':['Normal',0,100,'heal'], 'Danza Gaucha':['Normal',0,100,'selfAtk+'],
  'Fortaleza':['Normal',0,100,'selfDef+'], 'Agilidad':['Normal',0,100,'selfSpd+'],
  'Ascuas':['Fuego',40,100], 'Rueda Fuego':['Fuego',60,100], 'Lanzallamas':['Fuego',90,100], 'Asado Total':['Fuego',115,85],
  'Pistola Agua':['Agua',40,100], 'Hidropulso':['Agua',60,100], 'Surf':['Agua',90,100], 'Hidrobomba':['Agua',115,80],
  'Absorber':['Planta',35,100,'drain'], 'Hoja Afilada':['Planta',60,95], 'Yerbazo':['Planta',85,100], 'Rayo Solar':['Planta',115,85],
  'Impactrueno':['Eléctrico',40,100], 'Chispa':['Eléctrico',65,100], 'Rayo':['Eléctrico',90,100], 'Trueno':['Eléctrico',115,75],
  'Barro':['Tierra',40,100,'foeSpd-'], 'Tumba Rocas':['Tierra',60,95], 'Excavar':['Tierra',85,100], 'Terremoto':['Tierra',105,95],
  'Picotazo':['Volador',35,100], 'Ataque Ala':['Volador',60,100], 'Pico Taladro':['Volador',85,100], 'Pampeada':['Volador',110,85],
  'Picadura':['Bicho',40,100], 'Tijera X':['Bicho',65,100], 'Zumbido':['Bicho',90,100], 'Megacuerno':['Bicho',115,85],
  'Ácido':['Veneno',40,100,'foeDef-'], 'Colmillo Veneno':['Veneno',60,100], 'Bomba Lodo':['Veneno',90,100], 'Lanzamugre':['Veneno',115,80],
  'Lengüetazo':['Fantasma',35,100], 'Susto Gaucho':['Fantasma',60,100], 'Bola Sombra':['Fantasma',85,100], 'Luz Fatua':['Fantasma',115,85],
};
const TYPE_MOVES = {
  Normal:['Ataque Rápido','Golpe Cuerpo','Derribo','Garra Charrúa'],
  Fuego:['Ascuas','Rueda Fuego','Lanzallamas','Asado Total'], Agua:['Pistola Agua','Hidropulso','Surf','Hidrobomba'],
  Planta:['Absorber','Hoja Afilada','Yerbazo','Rayo Solar'], 'Eléctrico':['Impactrueno','Chispa','Rayo','Trueno'],
  Tierra:['Barro','Tumba Rocas','Excavar','Terremoto'], Volador:['Picotazo','Ataque Ala','Pico Taladro','Pampeada'],
  Bicho:['Picadura','Tijera X','Zumbido','Megacuerno'], Veneno:['Ácido','Colmillo Veneno','Bomba Lodo','Lanzamugre'],
  Fantasma:['Lengüetazo','Susto Gaucho','Bola Sombra','Luz Fatua'],
};
const STATUS_POOL = ['Danza Gaucha','Fortaleza','Agilidad','Mateada'];

// Especies: id, nombre, tipos, stats base [PS, Ata, Def, Vel], evo {a, nivel}, cat (base|evo|solo|leyenda), desc
const SPECIES = [
 {id:1, name:'Ceibín', types:['Planta'], base:[45,49,49,45], evo:{to:2,lvl:18}, cat:'base',
  desc:'Brota a orillas de arroyos. La flor de su cabeza es roja como el ceibo y se abre cuando está contento.'},
 {id:2, name:'Ceibazo', types:['Planta','Fuego'], base:[80,90,82,70], cat:'evo',
  desc:'Sus flores arden sin quemarse. Dicen que florece en noviembre para celebrar a los suyos.'},
 {id:3, name:'Brasito', types:['Fuego'], base:[40,55,40,62], evo:{to:4,lvl:18}, cat:'base',
  desc:'Nace de las brasas que quedan después del asado del domingo. Le encanta el olor a leña de coronilla.'},
 {id:4, name:'Parrillón', types:['Fuego','Tierra'], base:[80,100,80,72], cat:'evo',
  desc:'Su lomo es una parrilla al rojo vivo. Un buen asador lo respeta; uno malo lo hace enojar.'},
 {id:5, name:'Lobito', types:['Agua'], base:[48,45,52,46], evo:{to:6,lvl:18}, cat:'base',
  desc:'Cachorro de las colonias de Isla de Lobos. Torpe en tierra, veloz como flecha en el mar.'},
 {id:6, name:'Lobomar', types:['Agua'], base:[95,88,90,60], cat:'evo',
  desc:'Su rugido se escucha desde Cabo Polonio. Protege a su manada contra las olas más bravas.'},
 {id:7, name:'Terito', types:['Normal','Volador'], base:[40,45,38,60], evo:{to:8,lvl:16}, cat:'base',
  desc:'Grita "¡teru-teru!" cuando alguien se acerca a su nido. Es el guardián del campo.'},
 {id:8, name:'Terorro', types:['Normal','Volador'], base:[75,85,65,100], cat:'evo',
  desc:'Los espolones rojos de sus alas son filosos. Distrae a los intrusos fingiendo que el nido está en otro lado.'},
 {id:9, name:'Carpinchito', types:['Normal','Agua'], base:[60,40,50,35], evo:{to:10,lvl:22}, cat:'base',
  desc:'Tan tranquilo que otros bichos se le suben encima a descansar. Se lleva bien con todo el mundo.'},
 {id:10, name:'Carpinchón', types:['Agua','Tierra'], base:[115,80,90,45], cat:'evo',
  desc:'Pasa horas en el bañado sin inmutarse. Un pajarito vive siempre sobre su cabeza.'},
 {id:11, name:'Mulita', types:['Tierra'], base:[45,45,70,30], evo:{to:12,lvl:20}, cat:'base',
  desc:'Cava cuevas en las cuchillas. Si se asusta, se hace bolita y rueda cuesta abajo.'},
 {id:12, name:'Mulitanque', types:['Tierra'], base:[80,90,125,40], cat:'evo',
  desc:'Su caparazón de bandas resiste hasta un pisotón de ñandú. Avanza sin frenar como un tractor.'},
 {id:13, name:'Hornerito', types:['Volador','Tierra'], base:[40,48,45,55], evo:{to:14,lvl:20}, cat:'base',
  desc:'Trabajador incansable: amasa barro y paja para levantar su casita en los postes del alambrado.'},
 {id:14, name:'Hornerazo', types:['Volador','Tierra'], base:[75,82,105,68], cat:'evo',
  desc:'Vive dentro de su horno de barro, que usa como armadura. Nunca construye la puerta mirando al viento.'},
 {id:15, name:'Yararita', types:['Veneno'], base:[38,55,38,60], evo:{to:16,lvl:22}, cat:'base',
  desc:'Se esconde entre los pastizales con su piel de dibujos. Mejor mirar dónde pisás.'},
 {id:16, name:'Yararey', types:['Veneno','Tierra'], base:[75,100,70,90], cat:'evo',
  desc:'La reina de las serranías. Su silbido paraliza de miedo a los incautos.'},
 {id:17, name:'Lucerna', types:['Bicho','Eléctrico'], base:[35,40,35,70], evo:{to:18,lvl:20}, cat:'base',
  desc:'En las noches de verano llena los campos de lucecitas. Cada destello es un mensaje.'},
 {id:18, name:'Lucernón', types:['Bicho','Eléctrico'], base:[70,85,70,105], cat:'evo',
  desc:'Su farol trasero ilumina como un foco. Los paisanos lo usaban para encontrar el camino de vuelta.'},
 {id:19, name:'Matecito', types:['Planta'], base:[50,40,55,40], evo:{to:20,lvl:24}, cat:'base',
  desc:'Un mate con vida propia. Se pone de mal humor si le cambian la yerba muy seguido.'},
 {id:20, name:'Matetermo', types:['Planta','Agua'], base:[95,80,95,55], cat:'evo',
  desc:'Mate y termo, inseparables. El agua de su termo siempre está a la temperatura justa: nunca hervida.'},
 {id:21, name:'Tamborín', types:['Normal'], base:[50,55,45,50], evo:{to:22,lvl:24}, cat:'base',
  desc:'Un tamboril que cobró vida en una llamada de Barrio Sur. Marca el ritmo con sus palitos.'},
 {id:22, name:'Candombón', types:['Normal','Eléctrico'], base:[90,100,75,80], cat:'evo',
  desc:'Sueña con tocar junto al Chico, el Repique y el Piano legendarios. Cuando toca, la cuerda entera vibra con electricidad.'},
 {id:23, name:'Ñandusito', types:['Normal','Tierra'], base:[45,50,40,65], evo:{to:24,lvl:20}, cat:'base',
  desc:'Pichón de plumas desordenadas. Corre detrás de su papá, que es quien cuida los huevos.'},
 {id:24, name:'Ñandurrón', types:['Normal','Tierra'], base:[80,95,65,115], cat:'evo',
  desc:'El corredor más rápido de la pradera. Zigzaguea para despistar a quien lo persiga.'},
 {id:25, name:'Doradillo', types:['Agua'], base:[65,85,65,85], cat:'solo',
  desc:'El rey del río Uruguay. Salta los rápidos de Salto Grande con sus escamas de oro.'},
 {id:26, name:'Carancho', types:['Volador','Veneno'], base:[70,90,65,85], cat:'solo',
  desc:'Oportunista y astuto. Camina por la ruta esperando lo que el destino le deje.'},
 {id:27, name:'Butiacoco', types:['Planta'], base:[75,70,90,50], cat:'solo',
  desc:'Racimo de butiá de los palmares de Rocha. Su jugo dulce se usa para hacer licor.'},
 {id:28, name:'Lobizón', types:['Fantasma','Tierra'], base:[70,100,65,95], cat:'solo',
  desc:'Según los paisanos, el séptimo hijo varón se transforma las noches de luna llena. Aúlla en las taperas.'},
 {id:29, name:'Bentechispa', types:['Volador','Eléctrico'], base:[60,80,55,100], cat:'solo',
  desc:'Grita "¡bien-te-veo!" desde los cables de UTE. Su pecho amarillo chisporrotea.'},
 {id:30, name:'Ballenafranca', types:['Agua'], base:[130,85,80,40], cat:'solo',
  desc:'Visita las costas de Maldonado y Rocha cada invierno. Su soplido forma un arco en forma de V.'},
 {id:31, name:'Solmayo', types:['Fuego','Volador'], base:[80,100,80,100], cat:'solo',
  desc:'El sol que asomó entre las nubes en mayo de 1810. Sus rayos rectos y ondulados guían a los orientales.'},
 {id:32, name:'Ombuzar', types:['Planta','Tierra'], base:[110,90,105,45], cat:'solo',
  desc:'El ombú más antiguo de la pradera. No es un árbol: es una hierba gigante que da sombra a todo el país.'},
 {id:33, name:'Luzmala', types:['Fantasma','Fuego'], base:[70,100,70,110], cat:'solo',
  desc:'La luz que flota sobre los campos en noches cerradas. Quien la sigue, nunca vuelve por el mismo camino.'},
 {id:34, name:'Pamperón', types:['Volador','Eléctrico'], base:[80,100,75,100], cat:'solo',
  desc:'Encarnación del viento pampero. Llega del sudoeste, limpia el cielo y tira abajo lo que no esté bien atado.'},
 {id:35, name:'Chico', types:['Eléctrico','Volador'], base:[80,105,80,135], cat:'leyenda',
  desc:'El más chico y agudo de la cuerda. Marca el pulso sin parar nunca: si el Chico se detiene, el candombe se cae.'},
 {id:36, name:'Repique', types:['Fuego','Normal'], base:[95,130,85,110], cat:'leyenda',
  desc:'Improvisa, provoca y repica. Se templa junto al fuego antes de cada llamada, y su lonja queda ardiendo.'},
 {id:37, name:'Piano', types:['Tierra','Fantasma'], base:[140,115,125,60], cat:'leyenda',
  desc:'El tambor más grande y grave. Su toque retumba en los conventillos y trae la memoria de los que ya no están.'},
];
const SP = Object.fromEntries(SPECIES.map(s=>[s.id,s]));
// marcar preevoluciones
for(const s of SPECIES){ if(s.evo) SP[s.evo.to].pre = s.id; }
const CATCH_RATE = {base:190, evo:75, solo:110, leyenda:25};
const BASE_EXP = {base:62, evo:160, solo:150, leyenda:260};

// ===== Mapa =====
// Coordenadas lon/lat reales (aprox.)
const URUGUAY_OUTLINE = [
 [-57.61,-30.18],[-57.2,-30.28],[-56.83,-30.10],[-56.42,-30.38],[-56.0,-30.62],[-55.65,-30.85],[-55.55,-30.92],
 [-55.2,-31.27],[-54.9,-31.4],[-54.58,-31.48],[-54.15,-31.88],[-53.85,-32.08],[-53.55,-32.42],[-53.3,-32.58],
 [-53.12,-32.75],[-53.25,-32.95],[-53.52,-33.2],[-53.53,-33.55],[-53.38,-33.74],[-53.6,-33.95],[-53.78,-34.25],
 [-53.85,-34.4],[-54.15,-34.66],[-54.55,-34.82],[-54.95,-34.97],[-55.3,-34.82],[-55.7,-34.78],[-56.05,-34.88],
 [-56.25,-34.93],[-56.45,-34.78],[-56.85,-34.5],[-57.2,-34.45],[-57.6,-34.44],[-57.86,-34.48],[-58.1,-34.2],
 [-58.4,-33.92],[-58.43,-33.5],[-58.35,-33.1],[-58.15,-32.75],[-58.18,-32.4],[-58.08,-32.0],[-57.98,-31.6],
 [-57.97,-31.3],[-57.85,-30.95],[-57.8,-30.6]
];
const LAGUNA_MERIN = [[-53.3,-32.62],[-53.1,-32.9],[-53.4,-33.25],[-53.62,-33.4],[-53.55,-33.1],[-53.35,-32.8]];
const RIO_NEGRO = [[-55.6,-31.5],[-55.9,-32.1],[-56.3,-32.6],[-56.7,-32.95],[-57.2,-33.1],[-57.7,-33.25],[-58.3,-33.4]];

// kind: city (ciudad con policlínica/almacén), route (ruta), legend (santuario de legendario), league
// gym: {type, leader, badge, lvl, size}
const ZONES = [
 {id:'mvd', name:'Montevideo', kind:'city', lon:-56.19, lat:-34.90, lvl:[2,4], encounter:true,
  info:'La capital. Acá está el laboratorio de la Profesora Ombú, en la Ciudad Vieja.'},
 {id:'r5', name:'Ruta 5', kind:'route', lon:-56.28, lat:-34.68, lvl:[3,5], trainers:2,
  info:'Ruta hacia el norte, entre viñedos y quintas.'},
 {id:'can', name:'Canelones', kind:'city', lon:-56.28, lat:-34.52, lvl:[4,6], encounter:true,
  gym:{type:'Planta', leader:'Viñatera Rosa', badge:'Medalla Tannat', lvl:12, size:2},
  info:'Tierra de vinos tannat. El gimnasio está entre las parras.'},
 {id:'inter', name:'Ruta Interbalnearia', kind:'route', lon:-55.6, lat:-34.72, lvl:[8,11], trainers:2,
  info:'Costa de balnearios: Atlántida, Piriápolis, médanos y eucaliptos.'},
 {id:'mal', name:'Punta del Este', kind:'city', lon:-54.95, lat:-34.90, lvl:[10,12], encounter:true,
  gym:{type:'Agua', leader:'Surfista Marina', badge:'Medalla Ola', lvl:16, size:2},
  info:'La península de Maldonado. Cuidado con los dedos de la playa Brava.'},
 {id:'cat', name:'Cerro Catedral', kind:'legend', parent:'mal', lon:-54.62, lat:-34.40, legend:31, lvl:[38,38],
  info:'El punto más alto del país (513 m). Al amanecer, algo brilla sobre la cumbre.'},
 {id:'pol', name:'Cabo Polonio', kind:'route', lon:-53.78, lat:-34.40, lvl:[13,16], trainers:2,
  info:'Pueblo sin luz eléctrica, dunas, faro y la colonia de lobos marinos.'},
 {id:'tyt', name:'Treinta y Tres', kind:'city', lon:-54.38, lat:-33.23, lvl:[15,17], encounter:true,
  gym:{type:'Volador', leader:'Ornitóloga Tala', badge:'Medalla Pluma', lvl:21, size:3},
  info:'Ciudad del Olimar. El gimnasio es un mirador de aves.'},
 {id:'que', name:'Quebrada de los Cuervos', kind:'legend', parent:'tyt', lon:-54.46, lat:-32.93, legend:33, lvl:[40,40],
  info:'Un cañadón profundo. De noche, una luz flota sobre el arroyo Yerbal.'},
 {id:'r8', name:'Ruta 8', kind:'route', lon:-54.3, lat:-32.8, lvl:[18,21], trainers:2,
  info:'Ruta histórica hacia la frontera, cruzando cuchillas y arroyos.'},
 {id:'mel', name:'Melo', kind:'city', lon:-54.18, lat:-32.37, lvl:[19,22], encounter:true,
  gym:{type:'Tierra', leader:'Gaucho Baldomero', badge:'Medalla Cuchilla', lvl:25, size:3},
  info:'Capital de Cerro Largo. Tierra de payadores y caballos criollos.'},
 {id:'cn', name:'Cuchilla Negra', kind:'route', lon:-55.0, lat:-31.5, lvl:[22,25], trainers:2,
  info:'Sierras solitarias rumbo a Rivera. Se escucha el viento en los pastizales.'},
 {id:'riv', name:'Rivera', kind:'city', lon:-55.55, lat:-30.90, lvl:[23,26], encounter:true,
  gym:{type:'Eléctrico', leader:'Comerciante Volta', badge:'Medalla Frontera', lvl:29, size:4},
  info:'Frontera de la paz con Santana do Livramento. Se habla portuñol.'},
 {id:'eden', name:'Valle Edén', kind:'legend', parent:'riv', lon:-56.17, lat:-31.80, legend:32, lvl:[42,42],
  info:'Un valle verde en Tacuarembó. Un ombú gigante parece respirar.'},
 {id:'art', name:'Minas de Amatista', kind:'route', lon:-56.47, lat:-30.40, lvl:[26,29], trainers:2,
  info:'Artigas: geodas violetas brillan en las paredes de las minas.'},
 {id:'sal', name:'Salto', kind:'city', lon:-57.96, lat:-31.38, lvl:[27,30], encounter:true,
  gym:{type:'Fuego', leader:'Termalista Brasa', badge:'Medalla Termal', lvl:33, size:4},
  info:'Ciudad de las termas y la represa de Salto Grande.'},
 {id:'lit', name:'Ruta 3 · Litoral', kind:'route', lon:-58.05, lat:-31.9, lvl:[30,33], trainers:2,
  info:'Naranjales y el río Uruguay siempre a la derecha.'},
 {id:'pay', name:'Paysandú', kind:'city', lon:-58.08, lat:-32.32, lvl:[31,34], encounter:true,
  gym:{type:'Veneno', leader:'Herpetólogo Yaco', badge:'Medalla Meseta', lvl:37, size:5},
  info:'La heroica. Su gimnasio es un serpentario junto al puerto.'},
 {id:'fb', name:'Fray Bentos', kind:'route', lon:-58.31, lat:-33.12, lvl:[34,37], trainers:2,
  info:'El viejo frigorífico Anglo, ahora patrimonio de la humanidad.'},
 {id:'gru', name:'Grutas del Palacio', kind:'legend', parent:'fb', lon:-57.1, lat:-33.27, legend:34, lvl:[44,44],
  info:'Columnas de piedra en Flores. Cuando sopla el pampero, las grutas silban.'},
 {id:'col', name:'Colonia del Sacramento', kind:'city', lon:-57.84, lat:-34.47, lvl:[36,39], encounter:true,
  gym:{type:'Fantasma', leader:'Guía Suspiro', badge:'Medalla Suspiro', lvl:41, size:5},
  info:'Barrio Histórico, calles de piedra y la Calle de los Suspiros.'},
 {id:'r1', name:'Ruta 1', kind:'route', lon:-56.9, lat:-34.45, lvl:[39,42], trainers:3,
  info:'De vuelta a la capital, pasando por San José y Libertad.'},
 {id:'liga', name:'Estadio Centenario', kind:'league', lon:-56.15, lat:-34.89,
  info:'La Liga Celeste. Cuatro miembros del Alto Mando y la Campeona te esperan.'},
];
const ZID = Object.fromEntries(ZONES.map((z,i)=>[z.id,{...z,idx:i}]));
const MAIN_PATH = ZONES.filter(z=>z.kind!=='legend').map(z=>z.id);

// Las Llamadas: los tres tambores legendarios aparecen en Montevideo
const LLAMADAS = [
 {id:'llam-chico', sp:35, name:'Barrio Sur · Isla de Flores', badges:3, lvl:30,
  info:'Un domingo de noche se escucha un chico sonando solo por Isla de Flores. Nadie lo está tocando.'},
 {id:'llam-repique', sp:36, name:'Palermo · Calle Ansina', badges:5, lvl:38,
  info:'Alguien prendió un fueguito en la esquina para templar los tambores. Entre las llamas, un repique empieza a responder.'},
 {id:'llam-piano', sp:37, name:'Cordón · Medio Mundo', badges:7, lvl:46,
  info:'Donde estaba el conventillo Medio Mundo, el piso tiembla. Un piano grave llama a toda la cuerda.'},
];

const ELITE = [
 {name:'Payador Ruiz', type:'Volador', lvl:44, size:5, quote:'Si me ganás, te dedico una décima.'},
 {name:'Murguista Momo', type:'Fantasma', lvl:45, size:5, quote:'¡Esta es la retirada de tu equipo!'},
 {name:'Pescadora Bruna', type:'Agua', lvl:46, size:5, quote:'Del Río de la Plata no sale nadie seco.'},
 {name:'Paisana Pampa', type:'Tierra', lvl:47, size:5, quote:'Acá se juega con garra.'},
];
const CHAMPION = {name:'Campeona Celeste', type:null, lvl:50, size:6, quote:'Cuatro estrellas tiene la camiseta. Veamos cuántas tenés vos.'};

const TRAINER_CLASSES = ['Murguista','Surfista','Gaucho','Pescador','Estudiante','Candombera','Ciclista','Feriante',
  'Hincha Bolso','Hincha Manya','Turista','Payador','Guardavidas','Tambero','Maestra Rural','Arquero de baby'];
const TRAINER_NAMES = ['Facu','Sofi','Nacho','Romi','Martín','Lucía','Diego','Agus','Santi','Flor','Juanma','Cami',
  'Tato','Vale','Pancho','Rocío','Gonza','Mica','Bruno','Pili','Seba','Jime','Fede','Caro'];

const ITEMS = {
  pelota:{name:'Pelota Celeste', price:200, ball:1, desc:'Bola de captura estándar.'},
  garra:{name:'Pelota Garra', price:600, ball:1.8, badges:2, desc:'Con garra charrúa: atrapa mejor.'},
  maracana:{name:'Pelota Maracaná', price:0, ball:255, desc:'Nunca falla. Solo hay una.'},
  bizcocho:{name:'Bizcocho', price:150, heal:25, desc:'Recupera 25 PS. Mejor con mate.'},
  tortafrita:{name:'Torta Frita', price:400, heal:70, badges:2, desc:'Recupera 70 PS. Ideal en días de lluvia.'},
  dulce:{name:'Dulce de Leche', price:1100, heal:999, badges:5, desc:'Recupera todos los PS.'},
};
