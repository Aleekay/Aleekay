// ===== Bichos Orientales — mundo para explorar =====
// Reemplaza el mapa de puntos por un mundo de casillas: caminás con tu
// personaje, entrás a edificios, te cruzás entrenadores y hierba alta.
'use strict';
const TS=16, VW=15, VH=11, STEP_MS=150;
const OW={ maps:{}, ctx:null, moving:null, held:null, busy:false, bubble:null, tiles:{}, imgs:{}, lastAt:null, menuOpen:false, frame:0, popTimer:0 };
const BLOCK=new Set(['T','~','R','A','B','S','X','D','W']);

const THEME={ r5:'field', inter:'coast', pol:'coast', r8:'field', cn:'sierra', art:'mine', lit:'river', fb:'river', r1:'field', mal:'coast' };
const FLAVOR=[
 '¿Viste el clásico del domingo? ¡Qué partido!','Acá en el barrio todos toman mate, hasta los bichos.',
 'Dicen que en la hierba alta aparece un bicho distinto por cada zona.','Si un bicho tuyo cae… no vuelve. Cuidalos, botija.',
 'Las Llamadas de Montevideo… a veces los tambores suenan solos.','En la policlínica te curan gratis. ¡Viva la salud pública!',
 'Bo, ¿tenés un bizcocho que me convides?','El almacén de acá tiene la mejor torta frita del departamento.',
 'Mi abuelo vio la luz mala una vez. Nunca más salió de noche.','Hay que tener garra para ganar las ocho medallas.'];

const zrng = key => mulberry32(hashStr('mapa|'+key));
function newMap(id,w,h,fill){ return {id,w,h,t:Array.from({length:h},()=>Array(w).fill(fill)),buildings:[],npcs:[],signs:{},doors:{},theme:THEME[id]||'city'}; }
const tget=(m,x,y)=> (x<0||y<0||x>=m.w||y>=m.h)?null:m.t[y][x];
const tset=(m,x,y,c)=>{ if(x>=0&&y>=0&&x<m.w&&y<m.h) m.t[y][x]=c; };
function fillRect(m,x,y,w,h,c,only){ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(!only||only.includes(tget(m,i,j))) tset(m,i,j,c); }
function addBuilding(m,x,y,w,h,kind,label,action){
  fillRect(m,x,y,w,h,'B'); const dx=x+Math.floor(w/2); tset(m,dx,y+h-1,'D');
  m.buildings.push({x,y,w,h,kind,label,dx}); m.doors[dx+','+(y+h-1)]=action;
  for(let j=y+h;j<y+h+1;j++) if(tget(m,dx,j)!=='B') tset(m,dx,j,'=');
}
function look(r){ return {skin:pick(r,['#f2c9a0','#d9a273','#a8704a','#7a4a2e']), hair:pick(r,['#2a1a10','#5a3a1a','#c8a040','#1a1a1a','#8a2a1a','#d0d0d0']),
  shirt:pick(r,['#d94a3a','#3a7ad9','#e8c62a','#3aa85a','#9a4ad9','#ffffff','#e87a2a','#1e1e1e']), pants:pick(r,['#2a3a6a','#3a3a3a','#6a4a2a','#2a5a3a'])}; }

function genRoute(z){
  const r=zrng(z.id), W=18, H=46, th=THEME[z.id]||'field', m=newMap(z.id,W,H,'.');
  let lo=2, hi=W-3;
  for(let y=0;y<H;y++){ tset(m,0,y,'T'); tset(m,1,y,'T'); tset(m,W-1,y,'T'); tset(m,W-2,y,'T'); }
  if(th==='coast'){ for(let y=0;y<H;y++){ fillRect(m,W-6,y,2,1,'_'); fillRect(m,W-4,y,3,1,'~'); } hi=W-7; }
  if(th==='river'){ for(let y=0;y<H;y++){ fillRect(m,1,y,3,1,'~'); tset(m,4,y,'_'); } lo=5; }
  for(const y of [0,H-1]) for(let x=2;x<W-2;x++) if(x<7||x>10) tset(m,x,y,'T');
  // camino serpenteante
  const cx=[]; let c=8;
  for(let y=0;y<H;y++){ if(y>4&&y<H-10&&r()<.2) c=Math.max(lo,Math.min(hi-1,c+(r()<.5?-1:1))); if(y>=H-10) c+=Math.sign(8-c); cx.push(c); }
  for(let y=0;y<H;y++){ tset(m,cx[y],y,'='); tset(m,cx[y]+1,y,'='); }
  // parches de hierba alta
  for(let k=0;k<7;k++){ const w=rint(r,3,6), h=rint(r,2,4), x=rint(r,lo,hi-w+1), y=rint(r,5,H-9); fillRect(m,x,y,w,h,',',['.']); }
  const gy=Math.floor(H*.55); fillRect(m,lo,gy,hi-lo+1,3,',',['.','=']);
  const gy2=Math.floor(H*.2); fillRect(m,lo,gy2,hi-lo+1,2,',',['.','=']);
  // decoración
  const deco = th==='sierra'?'R':th==='mine'?'A':'T';
  for(let y=3;y<H-3;y++) for(let x=lo;x<=hi;x++){ if(tget(m,x,y)!=='.') continue; const v=r();
    if(v<.06) tset(m,x,y,deco); else if(v<.08 && th==='mine') tset(m,x,y,'R'); else if(v<.11) tset(m,x,y,'F'); }
  // entrenadores
  const n=z.trainers||0;
  for(let k=0;k<n;k++){
    const y=Math.floor(H*(k+1)/(n+1))+(k%2?2:-2), px=cx[y], left=(k%2===0);
    const x= left? Math.max(lo,px-3) : Math.min(hi,px+4);
    for(let i=Math.min(x,px);i<=Math.max(x,px+1);i++) if(tget(m,i,y)!=='=') tset(m,i,y,'.');
    m.npcs.push({kind:'trainer',k,x,y,dir:left?'right':'left',look:look(zrng(z.id+'look'+k)),sight:5});
  }
  tset(m,6,H-3,'S'); m.signs['6,'+(H-3)]=`${z.name}. ${z.info}`;
  tset(m,6,H-2,'.');
  m.spawnS={x:8,y:H-1}; m.spawnN={x:8,y:0};
  return m;
}

function genCity(z){
  const W=22,H=22, m=newMap(z.id,W,H,'.'), r=zrng(z.id);
  for(let y=0;y<H;y++){ tset(m,0,y,'T'); tset(m,1,y,'T'); tset(m,W-1,y,'T'); tset(m,W-2,y,'T'); }
  for(const y of [0,H-1]) for(let x=0;x<W;x++) if(x!==10&&x!==11) tset(m,x,y,'T');
  fillRect(m,10,0,2,H,'='); fillRect(m,2,11,18,1,'=');
  addBuilding(m,3,5,5,4,'poli','POLICLÍNICA','poli'); fillRect(m,5,9,1,2,'=');
  addBuilding(m,14,5,5,4,'shop','ALMACÉN','shop'); fillRect(m,16,9,1,2,'=');
  if(z.gym){ addBuilding(m,13,13,7,5,'gym','GIMNASIO','gym'); fillRect(m,12,18,5,1,'='); }
  else if(z.id==='mvd'){ addBuilding(m,13,13,7,5,'lab','LAB. OMBÚ','lab'); fillRect(m,12,18,5,1,'='); }
  fillRect(m,2,14,6,5,','); for(const [x,y] of [[2,13],[7,13],[8,15],[8,17]]) tset(m,x,y,'F');
  for(let i=0;i<10;i++){ const x=rint(r,2,19), y=rint(r,1,19); if(tget(m,x,y)==='.' && !(x>=9&&x<=12)) tset(m,x,y,r()<.5?'F':'T'); }
  if(z.id==='mvd'){ fillRect(m,2,19,18,1,'_'); fillRect(m,2,20,18,2,'~'); tset(m,10,21,'~'); tset(m,11,21,'~'); tset(m,10,20,'~'); tset(m,11,20,'~'); tset(m,10,19,'_'); tset(m,11,19,'_');
    LLAMADAS.forEach((L,i)=>{ tset(m,3+i*2,13,'.'); m.npcs.push({kind:'drum',L,x:3+i*2,y:12,dir:'down'}); }); fillRect(m,2,12,7,1,'.',['=']); }
  m.npcs.push({kind:'talk',x:8,y:7,dir:'down',look:look(r),lines:[pick(r,FLAVOR),pick(r,FLAVOR)]});
  m.npcs.push({kind:'talk',x:12,y:3,dir:'left',look:look(r),lines:[pick(r,FLAVOR)]});
  tset(m,9,H-3,'S'); m.signs['9,'+(H-3)]=`${z.name}. ${z.info}`;
  m.spawnS={x:10,y:H-1}; m.spawnN={x:10,y:0};
  m.start = z.id==='mvd' ? {x:16,y:18,dir:'down'} : {x:5,y:9,dir:'down'};
  m.poli={x:5,y:9};
  return m;
}
function genLeague(z){
  const W=18,H=16, m=newMap(z.id,W,H,'.');
  for(let y=0;y<H;y++){ tset(m,0,y,'T'); tset(m,1,y,'T'); tset(m,W-1,y,'T'); tset(m,W-2,y,'T'); }
  for(let x=0;x<W;x++){ tset(m,x,0,'T'); if(x<7||x>10) tset(m,x,H-1,'T'); }
  addBuilding(m,3,2,12,7,'stadium','ESTADIO CENTENARIO','league');
  fillRect(m,8,9,2,H-9,'='); for(const x of [3,5,12,14]) tset(m,x,10,'F');
  m.npcs.push({kind:'talk',x:5,y:12,dir:'right',look:look(zrng('liga')),lines:['Cuatro del Alto Mando y la Campeona Celeste. Las peleas son seguidas, sin policlínica.','Si te vas a mitad de camino, tenés que empezar de nuevo.']});
  m.spawnS={x:8,y:H-1}; m.spawnN={x:8,y:0}; m.start={x:8,y:10,dir:'up'};
  return m;
}
function getMap(zid){
  if(OW.maps[zid]) return OW.maps[zid];
  const z=ZID[zid]; const m = z.kind==='city'?genCity(z) : z.kind==='league'?genLeague(z) : genRoute(z);
  // bichos raros en su zona de origen
  for(const lz of ZONES.filter(q=>q.kind==='legend' && q.parent===zid)){
    let spot=null; for(let y=2;y<m.h-2 && !spot;y++) for(let x=m.w-3;x>=2;x--) if(tget(m,x,y)==='.' && !m.npcs.some(n=>n.x===x&&n.y===y)){ spot={x,y}; break; }
    if(spot) m.npcs.push({kind:'rare',zid:lz.id,x:spot.x,y:spot.y,dir:'down'});
  }
  for(const n of m.npcs) if(BLOCK.has(tget(m,n.x,n.y))||tget(m,n.x,n.y)===',') tset(m,n.x,n.y,'.');
  return OW.maps[zid]=m;
}
const curMap = () => getMap(S.at);
function npcVisible(n){
  if(n.kind==='rare') return !S.encounters[n.zid];
  if(n.kind==='drum') return !S.encounters[n.L.id];
  return true;
}
function npcAt(m,x,y){ return m.npcs.find(n=>npcVisible(n) && n.x===x && n.y===y); }

// ---------- dibujo de casillas ----------
const GRASS={field:'#76c25e',coast:'#7ec462',sierra:'#93b85a',mine:'#9a8a6c',river:'#6fbc62',city:'#7cc866'};
function tileCanvas(code,theme,v,f){
  const key=code+theme+v+f; if(OW.tiles[key]) return OW.tiles[key];
  const c=document.createElement('canvas'); c.width=c.height=TS; const g=c.getContext('2d');
  const R=(x,y,w,h,col)=>{ g.fillStyle=col; g.fillRect(x,y,w,h); };
  const base=GRASS[theme]||GRASS.city, dark=shadeHex(base,.8);
  const grass=()=>{ R(0,0,16,16,base); for(const [x,y] of [[2+v,3],[10,5+v],[5,11],[13-v,13]]) { R(x,y,1,2,dark); R(x+1,y+1,1,1,dark); } };
  switch(code){
    case '.': grass(); break;
    case ',': R(0,0,16,16,shadeHex(base,.92)); for(let y=0;y<16;y+=5) for(let x=(y%10?0:2);x<16;x+=4){ g.fillStyle='#3a8a36'; g.beginPath(); g.moveTo(x,y+5); g.lineTo(x+2,y+(f?0:1)); g.lineTo(x+4,y+5); g.fill(); g.fillStyle='#5aac4a'; g.fillRect(x+1,y+3,2,2);} break;
    case 'T': grass(); R(6,11,4,5,'#6a4a2a'); g.fillStyle='#2f6e2e'; g.beginPath(); g.arc(8,7,7,0,7); g.fill(); g.fillStyle='#3f8a3a'; g.beginPath(); g.arc(7,6,5,0,7); g.fill(); R(4,3,2,2,'#5aa84a'); break;
    case '~': R(0,0,16,16,'#3f7fd6'); R((f*4+v*3)%12,4,4,1,'#8ec4f4'); R((f*4+v*5+7)%12,11,4,1,'#8ec4f4'); break;
    case '_': R(0,0,16,16,'#e8d8a0'); R(3+v,4,1,1,'#c8b878'); R(11,9-v,1,1,'#c8b878'); R(6,13,1,1,'#c8b878'); break;
    case '=': R(0,0,16,16,'#d8c08a'); R(3,5+v,2,1,'#b89e68'); R(11-v,11,2,1,'#b89e68'); R(8,2,1,1,'#e8d4a4'); break;
    case 'F': grass(); for(const [x,y,col] of [[3,4,'#e84a5a'],[11,3,'#fcd116'],[6,11,'#ffffff'],[12,12,'#e84a5a']]){ R(x,y,2,2,col); R(x,y+2,1,2,'#3a8a36'); } break;
    case 'R': grass(); g.fillStyle='#8a8a90'; g.beginPath(); g.arc(8,9,6,0,7); g.fill(); R(5,5,4,2,'#b0b0b8'); R(3,13,10,2,'#5a5a60'); break;
    case 'A': R(0,0,16,16,base); g.fillStyle='#8a4ad0'; g.beginPath(); g.moveTo(4,15); g.lineTo(6,3); g.lineTo(9,15); g.fill(); g.fillStyle='#b88af0'; g.beginPath(); g.moveTo(8,15); g.lineTo(11,6); g.lineTo(13,15); g.fill(); R(6,6,1,3,'#e8d0ff'); break;
    case 'S': grass(); R(7,8,2,7,'#6a4a2a'); R(2,3,12,7,'#8a6a3a'); R(3,4,10,5,'#b08a50'); R(4,5,8,1,'#6a4a2a'); R(4,7,6,1,'#6a4a2a'); break;
    default: R(0,0,16,16,'#d8c08a');
  }
  return OW.tiles[key]=c;
}
const ROOF={poli:'#d9483a',shop:'#3a7ad9',lab:'#e8e8e8',stadium:'#75aadb'};
function drawBuilding(g,b,ox,oy){
  const x=b.x*TS-ox, y=b.y*TS-oy, w=b.w*TS, h=b.h*TS, roofH=Math.floor(h*.5);
  const roof = b.kind==='gym' ? TYPE_COLORS[ZID[S.at].gym.type] : ROOF[b.kind]||'#a86a3a';
  g.fillStyle='#f0e6d0'; g.fillRect(x,y+roofH-4,w,h-roofH+4);
  g.fillStyle=shadeHex(roof,.7); g.fillRect(x-2,y,w+4,roofH);
  g.fillStyle=roof; g.fillRect(x-2,y,w+4,roofH-4);
  g.fillStyle=shadeHex(roof,1.2); for(let i=0;i<w+4;i+=8) g.fillRect(x-2+i,y+2,4,roofH-8);
  g.fillStyle='#c8bca4'; g.fillRect(x,y+h-3,w,3);
  for(let i=8;i<w-8;i+=24){ if(Math.abs(x+i+6-(b.dx*TS-ox+8))<14) continue; g.fillStyle='#4a7ab8'; g.fillRect(x+i,y+roofH+6,12,10); g.fillStyle='#9ac8f0'; g.fillRect(x+i+2,y+roofH+8,4,3); }
  const dx=b.dx*TS-ox; g.fillStyle='#5a3a1a'; g.fillRect(dx+3,y+h-15,10,15); g.fillStyle='#8a5a2a'; g.fillRect(dx+4,y+h-14,8,14); g.fillStyle='#fcd116'; g.fillRect(dx+10,y+h-8,1,2);
  // cartel
  g.font='600 8px "Pixelify Sans", monospace'; const tw=g.measureText(b.label).width+6;
  g.fillStyle='#1e1e2a'; g.fillRect(x+w/2-tw/2,y+roofH-13,tw,11); g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(b.label,x+w/2,y+roofH-7);
  if(b.kind==='poli'){ g.fillStyle='#fff'; g.fillRect(x+w/2-2,y+3,4,10); g.fillRect(x+w/2-5,y+6,10,4); }
  if(b.kind==='gym'){ g.fillStyle='#fcd116'; g.beginPath(); g.arc(x+w/2,y+9,6,0,7); g.fill(); g.fillStyle=roof; g.beginPath(); g.arc(x+w/2,y+9,3,0,7); g.fill(); }
  if(b.kind==='stadium'){ g.fillStyle='#fff'; for(let i=0;i<w;i+=12) g.fillRect(x+i,y+4,6,roofH-20); g.fillStyle='#fcd116'; g.beginPath(); g.arc(x+w-14,y+12,6,0,7); g.fill(); g.fillStyle='#6a4a2a'; g.fillRect(x+10,y-10,2,16); g.fillStyle='#fff'; g.fillRect(x+12,y-10,12,8); g.fillStyle='#75aadb'; g.fillRect(x+12,y-8,12,2); g.fillRect(x+12,y-4,12,2); }
}
function drawPerson(g,x,y,dir,L,step,isPlayer){
  const R=(a,b,w,h,c)=>{ g.fillStyle=c; g.fillRect(x+a,y+b,w,h); };
  R(3,14,10,2,'#00000033');
  const leg = step? (step===1?1:-1):0;
  R(5,11+(leg>0?0:0),2,4-(leg>0?1:0),L.pants); R(9,11,2,4-(leg<0?1:0),L.pants);
  R(4,7,8,5,L.shirt); R(3,8,1,3,L.skin); R(12,8,1,3,L.skin);
  if(isPlayer){ R(4,10,8,2,'#1e1e1e'); R(7,7,2,1,'#1e1e1e'); }
  R(4,1,8,7,L.skin);
  if(dir==='up'){ R(4,1,8,6,L.hair); }
  else { R(4,1,8,2,L.hair); if(dir==='down'){ R(5,4,1,2,'#1e1e1e'); R(10,4,1,2,'#1e1e1e'); } else if(dir==='left'){ R(4,3,1,2,L.hair); R(5,4,1,2,'#1e1e1e'); R(10,1,2,4,L.hair);} else { R(11,3,1,2,L.hair); R(10,4,1,2,'#1e1e1e'); R(4,1,2,4,L.hair);} }
  if(isPlayer){ R(3,0,10,2,'#75aadb'); R(dir==='left'?1:dir==='right'?11:5, 2, dir==='down'||dir==='up'?6:4, 1,'#75aadb'); }
}
function bichoImg(id){ if(OW.imgs[id]) return OW.imgs[id]; const im=new Image(); im.src=spriteURL(id); return OW.imgs[id]=im; }
const PLAYER_LOOK={skin:'#f2c9a0',hair:'#3a2210',shirt:'#75aadb',pants:'#1e1e1e'};

function playerPx(){
  if(OW.moving){ const t=Math.min(1,(performance.now()-OW.moving.t0)/STEP_MS); return [(OW.moving.fx+(OW.moving.tx-OW.moving.fx)*t)*TS,(OW.moving.fy+(OW.moving.ty-OW.moving.fy)*t)*TS,t]; }
  return [S.pos.x*TS,S.pos.y*TS,0];
}
function draw(){
  const g=OW.ctx, m=curMap(); if(!g||!S.pos) return;
  OW.frame=Math.floor(performance.now()/500)%2;
  const [px,py,t]=playerPx();
  const ox=Math.max(0,Math.min(m.w*TS-VW*TS, px-(VW*TS)/2+8)), oy=Math.max(0,Math.min(m.h*TS-VH*TS, py-(VH*TS)/2+8));
  g.fillStyle='#1d3a24'; g.fillRect(0,0,VW*TS,VH*TS);
  const x0=Math.floor(ox/TS), y0=Math.floor(oy/TS);
  for(let y=y0;y<=y0+VH;y++) for(let x=x0;x<=x0+VW;x++){ const c=tget(m,x,y); if(!c) continue;
    const code=(c==='B'||c==='D')?'=':c; g.drawImage(tileCanvas(code,m.theme,(x*7+y*13)%3,(code==='~'||code===',')?OW.frame:0),x*TS-ox,y*TS-oy); }
  for(const b of m.buildings) drawBuilding(g,b,ox,oy);
  const ents=m.npcs.filter(npcVisible).map(n=>({y:n.y,n})); ents.push({y:py/TS,p:true}); ents.sort((a,b)=>a.y-b.y);
  for(const e of ents){
    if(e.p){ const step=OW.moving?(t<.5?1:2):0; drawPerson(g,px-ox,py-oy-2,S.pos.dir,PLAYER_LOOK,OW.moving?((S.pos.x+S.pos.y)%2?step:3-step):0,true);
      if(tget(m,S.pos.x,S.pos.y)===','&&!OW.moving){ g.drawImage(tileCanvas(',',m.theme,0,OW.frame),0,10,16,6,S.pos.x*TS-ox,S.pos.y*TS-oy+10,16,6); } continue; }
    const n=e.n, nx=n.x*TS-ox, ny=n.y*TS-oy;
    if(n.kind==='drum'||n.kind==='rare'){ const im=bichoImg(n.kind==='drum'?n.L.sp:ZID[n.zid].legend); if(im.complete) g.drawImage(im,nx-4,ny-10+(OW.frame?1:0),24,24); }
    else drawPerson(g,nx,ny-2,n.dir,n.look,0,false);
    if(OW.bubble===n){ g.fillStyle='#fff'; g.fillRect(nx+4,ny-14,9,11); g.fillStyle='#e2533f'; g.fillRect(nx+7,ny-12,3,5); g.fillRect(nx+7,ny-6,3,2); }
  }
}
function loop(){
  if(!document.getElementById('ow-canvas')){ OW.ctx=null; return; }
  if(OW.moving && performance.now()-OW.moving.t0>=STEP_MS){ const mv=OW.moving; OW.moving=null; S.pos.x=mv.tx; S.pos.y=mv.ty; onStepEnd(); }
  if(!OW.moving && !OW.busy && OW.held && $('#modal').hidden && $('#battle').hidden && !OW.menuOpen) tryStep(OW.held);
  draw(); requestAnimationFrame(loop);
}

const DIRV={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function tryStep(dir){
  const m=curMap(); S.pos.dir=dir; const [dx,dy]=DIRV[dir]; const nx=S.pos.x+dx, ny=S.pos.y+dy;
  if(ny<0) return exitZone(+1); if(ny>=m.h) return exitZone(-1);
  const c=tget(m,nx,ny); if(c==null) return;
  if(c==='D'){ runBusy(()=>doorAction(m.doors[nx+','+ny])); return; }
  if(BLOCK.has(c) || npcAt(m,nx,ny)) return;
  OW.moving={fx:S.pos.x,fy:S.pos.y,tx:nx,ty:ny,t0:performance.now()};
}
function exitZone(d){
  const i=mainIdx(S.at), nid=MAIN_PATH[i+d];
  if(!nid) return;
  if(d>0 && !canVisit(nid)){ const z=ZID[S.at]; OW.held=null;
    runBusy(()=>dialog(`<div class="npc"><div><b>Policía caminero</b><p>${z.gym&&!S.badges.includes(z.gym.badge)?`Pará, botija. Para seguir a ${esc(ZID[nid].name)} necesitás la <b>${z.gym.badge}</b> del gimnasio de ${esc(z.name)}.`:'No podés seguir todavía.'}</p></div></div>`,[['Entendido','ok']])); return; }
  if(S.at==='liga') S.league=0;
  S.at=nid; const nz=ZID[nid]; if(mainIdx(nid)>S.progress) S.progress=mainIdx(nid); if(nz.kind==='city') S.lastCity=nid;
  const m=getMap(nid); const sp=d>0?m.spawnS:m.spawnN; S.pos={x:sp.x,y:sp.y,dir:d>0?'up':'down'}; OW.lastAt=nid;
  save(); header(); zoneBanner();
}
function zoneBanner(){
  const z=ZID[S.at], e=S.encounters[S.at], el=$('#ow-zone');
  if(el) el.innerHTML=`<b>${esc(z.name)}</b>${z.lvl?` <small>Nv ${z.lvl[0]}–${z.lvl[1]}</small>`:''}${z.lvl?(e?` <small class="enc used">Encuentro: ${SP[e.sp].name} (${esc(e.result)})</small>`:' <small class="enc">Primer encuentro disponible</small>'):''}`;
  const p=$('#ow-popup'); if(!p) return; p.textContent=z.name; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show');
}
async function runBusy(fn){ OW.busy=true; OW.held=null; try{ await fn(); } finally { OW.busy=false; } }

function onStepEnd(){
  const m=curMap(), z=ZID[S.at];
  for(const n of m.npcs){
    if(n.kind!=='trainer' || (S.trainers[z.id]||[]).includes(n.k)) continue;
    const [dx,dy]=DIRV[n.dir];
    for(let d=1;d<=n.sight;d++){ const x=n.x+dx*d, y=n.y+dy*d; if(BLOCK.has(tget(m,x,y))) break;
      if(x===S.pos.x&&y===S.pos.y){ runBusy(()=>spotted(n,d)); return; } if(npcAt(m,x,y)) break; }
  }
  if(tget(m,S.pos.x,S.pos.y)===',' && z.lvl && Math.random()<1/9){
    runBusy(async()=>{ await flash(); if(!S.encounters[z.id]) await firstEncounter(z); else await trainWild(z); });
  }
}
async function flash(){ const c=$('#ow-canvas'); c.classList.add('flash'); await sleep(450); c.classList.remove('flash'); }
async function spotted(n,d){
  OW.bubble=n; await sleep(600); OW.bubble=null;
  const [dx,dy]=DIRV[n.dir];
  for(let i=1;i<d;i++){ n.x+=dx; n.y+=dy; await sleep(140); }
  S.pos.dir={up:'down',down:'up',left:'right',right:'left'}[n.dir];
  await trainerBattle(ZID[S.at],n.k);
}
function interact(){
  if(OW.busy||OW.moving) return;
  const m=curMap(), [dx,dy]=DIRV[S.pos.dir], x=S.pos.x+dx, y=S.pos.y+dy, z=ZID[S.at];
  const n=npcAt(m,x,y);
  if(n){
    if(n.kind==='trainer'){ n.dir={up:'down',down:'up',left:'right',right:'left'}[S.pos.dir];
      if((S.trainers[z.id]||[]).includes(n.k)) return runBusy(()=>dialog(`<p><b>${esc(trainerFor(z,n.k).name)}</b>: “Bo, jugás bien. La próxima te gano.”</p>`,[['Seguir','ok']]));
      return runBusy(()=>spotted(n,1)); }
    if(n.kind==='talk'){ n.dir={up:'down',down:'up',left:'right',right:'left'}[S.pos.dir]; return runBusy(()=>dialog(`<p>${n.lines.map(esc).join('</p><p>')}</p>`,[['Seguir','ok']])); }
    if(n.kind==='drum'){ const L=n.L;
      if(S.badges.length<L.badges) return runBusy(()=>dialog(`<div class="npc"><img src="${spriteURL(L.sp)}" alt=""><div><p>Un ${SP[L.sp].name} toca solo, en ${esc(L.name)}. Cuando te acercás, deja de sonar y se aleja.</p><p class="small muted">Volvé cuando tengas ${L.badges} medallas.</p></div></div>`,[['OK','ok']]));
      return runBusy(()=>llamadaEncounter(L)); }
    if(n.kind==='rare') return runBusy(()=>legendEncounter(ZID[n.zid]));
  }
  const c=tget(m,x,y);
  if(c==='D') return runBusy(()=>doorAction(m.doors[x+','+y]));
  if(c==='S') return runBusy(()=>dialog(`<p>${esc(m.signs[x+','+y]||'')}</p>`,[['OK','ok']]));
}
async function doorAction(kind){
  const z=ZID[S.at];
  if(kind==='poli') return heal();
  if(kind==='shop') return shop();
  if(kind==='lab'){ const n=Object.keys(S.seen).length, c=Object.keys(S.caught).length;
    return dialog(`<div class="npc"><img src="${spriteURL(32)}" alt=""><div><b>Profesora Ombú</b><p>¡Hola, ${esc(S.player)}! Viste ${n} bichos y capturaste ${c} de ${SPECIES.length}.</p><p>En la hierba alta aparecen los bichos. El primero de cada zona es el único que podés capturar.</p><p>¿Escuchaste los tambores en la rambla? Son los legendarios de Las Llamadas.</p></div></div>`,[['Gracias','ok']]); }
  if(kind==='gym'){ const g=z.gym;
    if(S.badges.includes(g.badge)) return dialog(`<p>${esc(g.leader)}: “Ya tenés la ${g.badge}. ¡Seguí adelante!”</p>`,[['OK','ok']]);
    const v=await dialog(`<div class="npc"><div class="badge-big" style="--c:${TYPE_COLORS[g.type]}"></div><div><b>Gimnasio de ${esc(z.name)}</b><p>Líder: ${esc(g.leader)} · Tipo ${g.type} · ${g.size} bichos, hasta nivel ${g.lvl}.</p></div></div>`,[['Todavía no','no'],['Desafiar','ok']]);
    if(v==='ok') return gymBattle(z); return; }
  if(kind==='league'){
    if(S.champion) return renderVictory();
    const steps=[...ELITE,CHAMPION], e=steps[S.league];
    const v=await dialog(`<p>${S.league<4?`Alto Mando ${S.league+1}/4`:'Final'}: <b>${esc(e.name)}</b>${e.type?` (tipo ${e.type})`:''}.</p><p class="small muted">Sin policlínica entre peleas. Usá objetos desde el menú.</p>`,[['Todavía no','no'],['Entrar','ok']]);
    if(v==='ok') return leagueBattle();
  }
}

// ---------- menú ----------
function renderMenu(){
  const el=$('#ow-menu'); if(!el) return; el.hidden=!OW.menuOpen; if(!OW.menuOpen) return;
  const tabs=[['equipo','Equipo'],['caja','Caja'],['mochila','Mochila'],['cementerio','Cementerio'],['registro','Encuentros'],['dex','Bichodex'],['mapa','Mapa']];
  el.innerHTML=`<div class="ow-menu-head"><h2>Menú</h2><button class="btn ghost" id="ow-close">Cerrar</button></div>
    <nav class="tabs">${tabs.map(([k,l])=>`<button class="tab ${TAB===k?'on':''}" data-t="${k}">${l}</button>`).join('')}</nav><div id="tabbody"></div>`;
  $('#ow-close').onclick=()=>{ OW.menuOpen=false; renderMenu(); };
  el.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{ TAB=b.dataset.t; renderMenu(); });
  if(TAB==='mapa'){ $('#tabbody').innerHTML=`<div class="mini-map">${mapSVG()}</div><p class="small muted">Estás en ${esc(ZID[S.at].name)}. Avanzás caminando por las rutas: salida norte para seguir, sur para volver.</p>`; }
  else renderTab();
}

// ---------- montaje ----------
renderMap = function(){
  if(!S || S.over) return;
  header();
  if(!document.getElementById('ow-root')){
    $('#screen').innerHTML=`<section id="ow-root" class="ow">
      <div class="ow-top"><span id="ow-zone"></span><button class="btn ghost" id="ow-menu-btn">Menú</button></div>
      <div class="ow-stage"><canvas id="ow-canvas" width="${VW*TS}" height="${VH*TS}"></canvas><div id="ow-popup"></div></div>
      <div class="ow-pad" aria-label="Controles">
        <div class="dpad">${['up','left','right','down'].map(d=>`<button class="dp ${d}" data-d="${d}" aria-label="${d}">${{up:'▲',down:'▼',left:'◀',right:'▶'}[d]}</button>`).join('')}</div>
        <div class="abtns"><button class="ab" id="ow-a" aria-label="Hablar o entrar">A</button><button class="ab menu" id="ow-b" aria-label="Menú">☰</button></div>
      </div>
      <p class="ow-help small muted">Flechas o WASD: caminar · Z / Enter: hablar o revisar · X / Esc: menú. Caminá hasta la salida norte para seguir viaje.</p>
      <div id="ow-menu" class="panel" hidden></div>
    </section>`;
    OW.ctx=$('#ow-canvas').getContext('2d'); OW.ctx.imageSmoothingEnabled=false;
    $('#ow-menu-btn').onclick=$('#ow-b').onclick=()=>{ OW.menuOpen=!OW.menuOpen; renderMenu(); };
    $('#ow-a').onclick=interact;
    document.querySelectorAll('.dp').forEach(b=>{
      const d=b.dataset.d;
      b.addEventListener('pointerdown',e=>{ e.preventDefault(); OW.held=d; tapStep(d); });
      for(const ev of ['pointerup','pointercancel','pointerleave']) b.addEventListener(ev,()=>{ if(OW.held===d) OW.held=null; });
    });
    requestAnimationFrame(loop);
  }
  const m=curMap();
  if(!S.pos || OW.lastAt!==S.at && !S.pos.zone || (S.pos.zone && S.pos.zone!==S.at) || BLOCK.has(tget(m,S.pos.x,S.pos.y)||'T')){
    const sp = (!S.pos && S.at==='mvd') ? m.start : (m.poli||m.start||m.spawnS);
    S.pos={x:sp.x,y:sp.y,dir:sp.dir||'down'};
  }
  S.pos.zone=S.at; OW.lastAt=S.at;
  zoneBanner(); renderMenu();
};
const _exitZone=exitZone;
exitZone=function(d){ _exitZone(d); if(S.pos) S.pos.zone=S.at; };

function tapStep(d){ if(!OW.moving && !OW.busy && !OW.menuOpen && $('#modal').hidden && $('#battle').hidden) tryStep(d); }
const KEYMAP={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
document.addEventListener('keydown',e=>{
  if(!document.getElementById('ow-canvas') || !$('#modal').hidden || !$('#battle').hidden) return;
  if(e.target.closest && e.target.closest('input')) return;
  if(KEYMAP[e.key] && !OW.menuOpen){ e.preventDefault(); OW.held=KEYMAP[e.key]; if(!e.repeat) tapStep(OW.held); }
  else if((e.key==='z'||e.key==='Z'||e.key==='Enter'||e.key===' ') && !OW.menuOpen){ e.preventDefault(); interact(); }
  else if(e.key==='x'||e.key==='X'||e.key==='Escape'){ OW.menuOpen=!OW.menuOpen; OW.held=null; renderMenu(); }
});
document.addEventListener('keyup',e=>{ if(KEYMAP[e.key]===OW.held) OW.held=null; });
