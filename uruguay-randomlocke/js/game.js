// ===== Bichos Orientales — motor del juego =====
'use strict';
const SAVE_KEY = 'bichos-orientales-v1';
let S = null; // estado de la partida

// ---------- utilidades ----------
const $ = sel => document.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function hashStr(s){ let h=1779033703^s.length; for(let i=0;i<s.length;i++){ h=Math.imul(h^s.charCodeAt(i),3432918353); h=h<<13|h>>>19; } h=Math.imul(h^h>>>16,2246822507); h=Math.imul(h^h>>>13,3266489909); return (h^h>>>16)>>>0; }
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const rngFor = key => mulberry32(hashStr(S.seed+'|'+key));
const pick = (r,arr) => arr[Math.floor(r()*arr.length)];
const rint = (r,a,b) => a+Math.floor(r()*(b-a+1));
const sleep = ms => new Promise(res=>setTimeout(res,ms));
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function loadSave(){ try{ const t=localStorage.getItem(SAVE_KEY); return t?JSON.parse(t):null; }catch(e){ return null; } }
function clearSave(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }

// ---------- especies / bichos ----------
const NONLEG = SPECIES.filter(s=>s.cat!=='leyenda').map(s=>s.id);
const LEGS = SPECIES.filter(s=>s.cat==='leyenda').map(s=>s.id);
const BASES = SPECIES.filter(s=>s.cat==='base').map(s=>s.id);
function lineOf(id){ while(SP[id].pre) id=SP[id].pre; return id; }
function evoAdjust(id,lvl){ let s=SP[id]; while(s.evo && lvl>=s.evo.lvl) s=SP[s.evo.to]; while(s.pre && lvl<SP[s.pre].evo.lvl) s=SP[s.pre]; return s.id; }
function learnset(id){
  const s=SP[id], t1=s.types[0], t2=s.types[1];
  const L=[[1,id%2?'Placaje':'Arañazo'],[1,id%3?'Gruñido':'Malicioso'],[5,TYPE_MOVES[t1][0]],
    [9,t2?TYPE_MOVES[t2][0]:'Ataque Rápido'],[14,TYPE_MOVES[t1][1]],[19,STATUS_POOL[id%4]],
    [24,t2?TYPE_MOVES[t2][1]:'Golpe Cuerpo'],[30,TYPE_MOVES[t1][2]],[37,t2?TYPE_MOVES[t2][2]:'Derribo'],[44,TYPE_MOVES[t1][3]]];
  if(s.cat==='leyenda') L.push([1,TYPE_MOVES[t1][2]],[1,TYPE_MOVES[t2][2]]);
  return L;
}
function movesAt(id,lvl){ const out=[]; for(const [l,m] of learnset(id)) if(l<=lvl && !out.includes(m)) out.push(m); return out.slice(-4); }
function stat(m,i){ const b=SP[m.sp].base[i]; return i===0 ? Math.floor(2*b*m.lvl/100)+m.lvl+10 : Math.floor(2*b*m.lvl/100)+5; }
const maxHp = m => stat(m,0);
const expFor = L => Math.floor(0.8*L**3);
const mname = m => m.nick || SP[m.sp].name;
let UID=0;
function makeMon(id,lvl){ const m={uid:Date.now().toString(36)+(UID++)+Math.random().toString(36).slice(2,5), sp:id, nick:null, lvl, exp:expFor(lvl), moves:movesAt(id,lvl)}; m.hp=maxHp(m); return m; }
const alive = m => !m.dead && m.hp>0;

// ---------- reglas / progreso ----------
const GYM_ZONES = ZONES.filter(z=>z.gym);
function levelCap(){
  if(!S.rules.levelCap) return 100;
  const next=GYM_ZONES.find(z=>!S.badges.includes(z.gym.badge));
  if(next) return next.gym.lvl;
  return S.champion ? 100 : 50;
}
const mainIdx = zid => MAIN_PATH.indexOf(zid);
function gateOpen(){
  const z=ZID[MAIN_PATH[S.progress]];
  if(!S.team.length) return false;
  if(z.gym && !S.badges.includes(z.gym.badge)) return false;
  return S.progress < MAIN_PATH.length-1;
}
function canVisit(zid){
  const z=ZID[zid];
  if(z.kind==='legend') return mainIdx(z.parent) <= S.progress;
  const i=mainIdx(zid); return i<=S.progress || (i===S.progress+1 && gateOpen());
}
function zonePool(z){
  const r=rngFor('pool'+z.id), out=[], lines=new Set();
  let guard=0;
  while(out.length<4 && guard++<200){ const id=pick(r,NONLEG); if(!lines.has(lineOf(id))){ lines.add(lineOf(id)); out.push(id); } }
  if(S.rules.legendWild && r()<0.18) out.push(pick(r,LEGS));
  return out;
}
function trainerFor(z,k){
  const r=rngFor('tr'+z.id+k), idx=mainIdx(z.id);
  const size=Math.min(4, 1+Math.floor(idx/6)+(r()<.4?1:0));
  const team=[]; for(let i=0;i<size;i++){ const lvl=rint(r,z.lvl[0],z.lvl[1]); team.push([evoAdjust(pick(r,NONLEG),lvl),lvl]); }
  return {name:pick(r,TRAINER_CLASSES)+' '+pick(r,TRAINER_NAMES), team, reward:z.lvl[1]*25*size,
    quote:pick(r,['¡Ta, vamo arriba!','¿Vos sos el que anda juntando bichos?','¡Pará, pará! Primero una partida.','Bo, ¿me ganás o qué?','Hoy no es tu día, botija.','¡Esto es más fácil que comer un chivito!'])};
}
function typedTeam(key,type,size,lvl,allowEvo=true){
  const r=rngFor(key);
  const pool=SPECIES.filter(s=>s.cat!=='leyenda' && (!type || s.types.includes(type))).map(s=>s.id);
  const team=[];
  for(let i=0;i<size;i++){ const l=i===size-1?lvl:lvl-rint(r,1,4); team.push([evoAdjust(pick(r,pool),l),l]); }
  return team;
}
function gymTeam(z){ return typedTeam('gym'+z.id, z.gym.type, z.gym.size, z.gym.lvl); }

// ---------- pantallas ----------
function header(){
  const h=$('#hud');
  if(!S || !S.started){ h.innerHTML=''; return; }
  h.innerHTML=`<span class="hud-name">${esc(S.player)}</span>
    <span class="hud-money">$U ${S.money.toLocaleString('es-UY')}</span>
    <span class="badges" title="Medallas">${GYM_ZONES.map(z=>`<i class="badge ${S.badges.includes(z.gym.badge)?'on':''}" style="--c:${TYPE_COLORS[z.gym.type]}" title="${esc(z.gym.badge)}"></i>`).join('')}</span>
    <span class="hud-seed">semilla ${esc(S.seed)}</span>`;
}

function renderTitle(){
  const sv=loadSave();
  header();
  $('#screen').innerHTML=`
  <section class="title">
    <div class="sun-wrap"><img src="${spriteURL(31)}" class="title-sun" alt=""></div>
    <h1>Bichos<br>Orientales</h1>
    <p class="tag">Randomlocke Uruguay · ${SPECIES.length} bichos · 8 medallas · 3 tambores legendarios</p>
    <div class="title-mons">${[3,5,1,7,35,36,37].map(i=>`<img src="${spriteURL(i)}" alt="">`).join('')}</div>
    <div class="row">
      ${sv&&sv.started&&!sv.over?`<button class="btn big" id="b-cont">Continuar (${esc(sv.player)}, ${sv.badges.length} medallas)</button>`:''}
      <button class="btn big ${sv&&sv.started&&!sv.over?'ghost':''}" id="b-new">Nueva partida</button>
    </div>
    <details class="howto"><summary>¿Qué es un Randomlocke?</summary>
      <ul>
        <li><b>Todo es aleatorio:</b> tu inicial, los bichos de cada zona y los equipos de entrenadores y líderes dependen de la semilla.</li>
        <li><b>Un solo encuentro por zona:</b> solo podés capturar el primer bicho que aparezca en cada ciudad o ruta.</li>
        <li><b>Muerte permanente:</b> si un bicho se debilita, muere y va al cementerio.</li>
        <li><b>Si caen todos, perdiste.</b> Ganá las 8 medallas y la Liga Celeste en el Estadio Centenario.</li>
      </ul></details>
  </section>`;
  if($('#b-cont')) $('#b-cont').onclick=()=>{ S=sv; enterGame(); };
  $('#b-new').onclick=renderSetup;
}

function renderSetup(){
  const seed=Math.random().toString(36).slice(2,8).toUpperCase();
  $('#screen').innerHTML=`
  <section class="setup panel">
    <h2>Nueva partida</h2>
    <label class="field">Tu nombre <input id="f-name" maxlength="12" value="Botija"></label>
    <label class="field">Semilla <input id="f-seed" maxlength="16" value="${seed}"><small>Misma semilla, mismo Uruguay aleatorio.</small></label>
    <fieldset><legend>Reglas</legend>
      <label class="chk"><input type="checkbox" id="r-perma" checked> Muerte permanente (Nuzlocke)</label>
      <label class="chk"><input type="checkbox" id="r-dupes" checked> Cláusula de duplicados (no repetir familias)</label>
      <label class="chk"><input type="checkbox" id="r-cap" checked> Tope de nivel según el próximo líder</label>
      <label class="chk"><input type="checkbox" id="r-share" checked> Experiencia compartida</label>
      <label class="chk"><input type="checkbox" id="r-leg"> Legendarios en la hierba</label>
    </fieldset>
    <div class="row"><button class="btn ghost" id="b-back">Volver</button><button class="btn big" id="b-start">Empezar</button></div>
  </section>`;
  $('#b-back').onclick=renderTitle;
  $('#b-start').onclick=()=>{
    S={ started:true, player:($('#f-name').value.trim()||'Botija').slice(0,12), seed:($('#f-seed').value.trim()||seed).toUpperCase(),
      rules:{perma:$('#r-perma').checked, dupes:$('#r-dupes').checked, levelCap:$('#r-cap').checked, share:$('#r-share').checked, legendWild:$('#r-leg').checked},
      money:1500, bag:{pelota:5,bizcocho:3}, team:[], box:[], grave:[], badges:[], progress:0, at:'mvd', lastCity:'mvd',
      encounters:{}, trainers:{}, lines:[], seen:{}, caught:{}, league:0, champion:false, over:false, log:[] };
    save(); intro();
  };
}

async function intro(){
  header();
  await dialog(`<div class="npc"><img src="${spriteURL(32)}" alt=""><div><b>Profesora Ombú</b><p>¡Buenas, ${esc(S.player)}! Bienvenido a la Ciudad Vieja.</p><p>Uruguay está lleno de <b>bichos</b>: en las cuchillas, en la costa, en los bañados… Algunos dicen que hasta el Sol de Mayo es uno de ellos.</p><p>Pero esta vez el país está <b>revuelto</b>: nadie sabe qué bicho va a aparecer dónde. Elegí bien, porque cada encuentro es único… y cada pérdida, para siempre.</p></div></div>`,[['Vamo arriba','ok']]);
  renderStarter();
}

function renderStarter(){
  const r=rngFor('starter'); const opts=[]; let g=0;
  while(opts.length<3 && g++<100){ const id=pick(r,BASES); if(!opts.includes(id)) opts.push(id); }
  $('#screen').innerHTML=`<section class="panel starter"><h2>Elegí tu primer bicho</h2><p class="muted">Tres pelotas celestes sobre la mesa del laboratorio. Cada una tiene un bicho al azar.</p>
    <div class="starter-grid">${opts.map(id=>`<button class="starter-card" data-id="${id}"><img src="${spriteURL(id)}" alt=""><b>${SP[id].name}</b>${typeChips(SP[id].types)}<small>${esc(SP[id].desc)}</small></button>`).join('')}</div></section>`;
  document.querySelectorAll('.starter-card').forEach(b=>b.onclick=async()=>{
    const id=+b.dataset.id, m=makeMon(id,5);
    S.seen[id]=S.caught[id]=true; S.lines.push(lineOf(id));
    m.metAt='Laboratorio Ombú'; m.metLvl=5;
    await nicknameDialog(m); S.team.push(m); S.bag.pelota=5;
    logEvent(`Elegiste a ${mname(m)} (${SP[id].name}).`);
    save(); enterGame();
  });
}

function typeChips(types){ return `<span class="types">${types.map(t=>`<span class="type" style="--c:${TYPE_COLORS[t]}">${t}</span>`).join('')}</span>`; }
function hpBar(m){ const mx=maxHp(m), p=Math.max(0,m.hp/mx); return `<span class="hpbar"><i style="width:${p*100}%;background:${p>.5?'var(--hp-good)':p>.2?'var(--hp-mid)':'var(--hp-low)'}"></i></span>`; }
function logEvent(t){ S.log.unshift(t); S.log=S.log.slice(0,60); }

let TAB='equipo';
function enterGame(){
  if(S.over) return renderGameOver();
  if(!S.team.length && !S.grave.length) return renderStarter();
  renderMap();
}

function proj(lon,lat){ return [(lon+58.7)*100, (-29.9-lat)*100]; }
function mapSVG(){
  const pts=a=>a.map(([lo,la])=>proj(lo,la).map(v=>v.toFixed(1)).join(',')).join(' ');
  let s=`<svg viewBox="0 0 590 530" class="map" role="img" aria-label="Mapa de Uruguay">
    <polygon points="${pts(URUGUAY_OUTLINE)}" class="land"/>
    <polygon points="${pts(LAGUNA_MERIN)}" class="lake"/>
    <polyline points="${pts(RIO_NEGRO)}" class="river"/>
    <text x="90" y="510" class="sea-label">Río de la Plata</text><text x="440" y="500" class="sea-label">Océano Atlántico</text>
    <text x="250" y="70" class="sea-label">Brasil</text><text x="18" y="250" class="sea-label" transform="rotate(-90 18 250)">Argentina</text>`;
  const path=MAIN_PATH.map(id=>proj(ZID[id].lon,ZID[id].lat));
  s+=`<polyline points="${path.map(p=>p.join(',')).join(' ')}" class="road"/>`;
  for(const z of ZONES.filter(z=>z.kind==='legend')){ const a=proj(ZID[z.parent].lon,ZID[z.parent].lat), b=proj(z.lon,z.lat); s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="road branch"/>`; }
  for(const z of ZONES){
    const [x,y]=proj(z.lon,z.lat), here=S.at===z.id, ok=canVisit(z.id);
    const done = z.kind==='legend' ? !!S.encounters[z.id] : mainIdx(z.id)<S.progress;
    const cls=`node ${z.kind} ${here?'here':''} ${ok?'open':'locked'} ${done?'done':''}`;
    let shape;
    if(z.kind==='legend'){ const st=[]; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?4:10; st.push((x+rr*Math.cos(a)).toFixed(1)+','+(y+rr*Math.sin(a)).toFixed(1)); } shape=`<polygon points="${st.join(' ')}"/>`; }
    else shape=`<circle cx="${x}" cy="${y}" r="${z.kind==='route'?6.5:z.kind==='league'?11:9}"/>`;
    const lx = x>480? x-12 : x+13, anchor = x>480?'end':'start';
    s+=`<g class="${cls}" data-z="${z.id}" tabindex="${ok?0:-1}">${here?`<circle cx="${x}" cy="${y}" r="17" class="ring"/>`:''}${shape}<text x="${lx}" y="${y+4}" text-anchor="${anchor}">${esc(z.name)}</text></g>`;
  }
  return s+'</svg>';
}

function renderMap(){
  header();
  const z=ZID[S.at];
  $('#screen').innerHTML=`
  <section class="game">
    <div class="map-wrap panel">${mapSVG()}</div>
    <div class="side">
      <div class="panel zone">
        <div class="zone-head"><span class="kind">${{city:'Ciudad',route:'Ruta',legend:'Lugar mítico',league:'Liga'}[z.kind]}</span><h2>${esc(z.name)}</h2></div>
        <p class="muted">${esc(z.info)}</p>
        ${z.lvl?`<p class="small">Bichos salvajes: nivel ${z.lvl[0]}–${z.lvl[1]} · Tope de nivel: ${levelCap()}</p>`:''}
        <div class="actions" id="actions"></div>
      </div>
      <div class="panel tabs-panel">
        <nav class="tabs">${[['equipo','Equipo'],['caja','Caja'],['mochila','Mochila'],['cementerio','Cementerio'],['registro','Encuentros'],['dex','Bichodex']].map(([k,l])=>`<button class="tab ${TAB===k?'on':''}" data-t="${k}">${l}</button>`).join('')}</nav>
        <div id="tabbody"></div>
      </div>
    </div>
  </section>`;
  document.querySelectorAll('.map .node.open').forEach(n=>{ const go=()=>travel(n.dataset.z); n.onclick=go; n.onkeydown=e=>{ if(e.key==='Enter') go(); }; });
  document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{ TAB=b.dataset.t; renderMap(); });
  renderActions(z); renderTab();
}

function travel(zid){
  if(!canVisit(zid) || zid===S.at) return;
  const i=mainIdx(zid); if(i===S.progress+1) S.progress=i;
  if(S.at==='liga') S.league=0;
  S.at=zid; const z=ZID[zid]; if(z.kind==='city') S.lastCity=zid;
  save(); renderMap();
}

function act(label, fn, cls='', disabled=false, note=''){ return {label,fn,cls,disabled,note}; }
function renderActions(z){
  const A=[];
  const enc=S.encounters[z.id];
  if(z.kind==='city'||z.kind==='route'){
    if(!enc) A.push(act(z.kind==='city'?'Explorar el parque (encuentro)':'Hierba alta (encuentro)', ()=>firstEncounter(z),'primary'));
    else A.push(act('Entrenar en la hierba', ()=>trainWild(z),'', false, `Encuentro: ${SP[enc.sp].name} — ${enc.result}`));
  }
  if(z.trainers){ for(let k=0;k<z.trainers;k++){ const t=trainerFor(z,k), beaten=(S.trainers[z.id]||[]).includes(k);
    A.push(act(beaten?`${t.name} (vencido)`:`Desafiar a ${t.name}`, ()=>trainerBattle(z,k), '', beaten)); } }
  if(z.kind==='city'){
    if(z.gym){ const has=S.badges.includes(z.gym.badge);
      A.push(act(has?`Gimnasio ✓ ${z.gym.badge}`:`Gimnasio: ${z.gym.leader} (${z.gym.type})`, ()=>gymBattle(z), has?'':'gym', has)); }
    A.push(act('Policlínica (curar)', ()=>heal()));
    A.push(act('Almacén', ()=>shop()));
  }
  if(z.id==='mvd'){
    for(const L of LLAMADAS){ const e=S.encounters[L.id], ok=S.badges.length>=L.badges;
      if(e) A.push(act(`Las Llamadas: ${L.name}`, ()=>{}, '', true, `${SP[L.sp].name} — ${e.result}`));
      else A.push(act(ok?`Las Llamadas: seguir el toque en ${L.name}`:`Las Llamadas: ${L.name}`, ()=>llamadaEncounter(L), ok?'gym':'', !ok, ok?'':`Se escucha un tambor a lo lejos… (necesitás ${L.badges} medallas)`)); }
  }
  if(z.kind==='legend'){
    if(!enc) A.push(act('Acercarse…', ()=>legendEncounter(z),'gym'));
    else A.push(act('El lugar está en calma', ()=>{}, '', true, `${SP[z.legend].name} — ${enc.result}`));
  }
  if(z.kind==='league'){
    const steps=[...ELITE,CHAMPION];
    if(S.champion) A.push(act('¡Sos Campeón de la Liga Celeste!', ()=>renderVictory(),'primary'));
    else { const nx=steps[S.league]; A.push(act(`${S.league<4?`Alto Mando ${S.league+1}/4`:'Final'}: ${nx.name}${nx.type?` (${nx.type})`:''}`, ()=>leagueBattle(),'gym'));
      A.push(act('Las peleas son seguidas: no hay policlínica. Si te vas, empezás de nuevo.', ()=>{}, '', true)); }
  }
  const ci=mainIdx(z.id);
  if(ci>=0 && ci<S.progress){ const nz=ZID[MAIN_PATH[ci+1]]; A.push(act(`Seguir a ${nz.name} →`, ()=>travel(nz.id),'')); }
  if(z.kind==='legend'){ A.push(act(`Volver a ${ZID[z.parent].name}`, ()=>travel(z.parent),'')); }
  const ni=S.progress+1;
  if(ni<MAIN_PATH.length && ci===S.progress){
    const nz=ZID[MAIN_PATH[ni]];
    if(gateOpen()) A.push(act(`Viajar a ${nz.name} →`, ()=>travel(nz.id),'primary'));
    else if(z.gym) A.push(act(`Necesitás la ${z.gym.badge} para seguir`, ()=>{}, '', true));
  }
  $('#actions').innerHTML=A.map((a,i)=>`<button class="btn act ${a.cls}" data-i="${i}" ${a.disabled?'disabled':''}>${esc(a.label)}${a.note?`<small>${esc(a.note)}</small>`:''}</button>`).join('');
  document.querySelectorAll('#actions .btn').forEach(b=>b.onclick=()=>A[+b.dataset.i].fn());
}

function monRow(m, extra=''){
  const s=SP[m.sp];
  return `<div class="mon-row ${m.dead?'dead':''} ${!m.dead&&m.hp<=0?'ko':''}" data-uid="${m.uid}"><img src="${spriteURL(m.sp)}" alt=""><div class="mon-info"><b>${esc(mname(m))}</b>${m.nick?`<small>${s.name}</small>`:''} <span class="lvl">Nv ${m.lvl}</span>${typeChips(s.types)}
    ${m.dead?`<small class="death">${esc(m.death||'Murió en combate')}</small>`:`<div class="hpline">${hpBar(m)}<small>${Math.max(0,m.hp)}/${maxHp(m)}</small></div>`}</div>${extra}</div>`;
}
function renderTab(){
  const el=$('#tabbody'); let h='';
  if(TAB==='equipo'){
    h=S.team.map((m,i)=>monRow(m,`<div class="mini-btns">${i>0?`<button class="mini" data-a="up" data-i="${i}" title="Subir">▲</button>`:''}<button class="mini" data-a="info" data-i="${i}">Ver</button>${S.team.length>1?`<button class="mini" data-a="box" data-i="${i}">Caja</button>`:''}</div>`)).join('')||'<p class="muted">Sin bichos.</p>';
  } else if(TAB==='caja'){
    h=S.box.map((m,i)=>monRow(m,`<div class="mini-btns"><button class="mini" data-a="team" data-i="${i}" ${S.team.length>=6?'disabled':''}>Al equipo</button></div>`)).join('')||'<p class="muted">La caja está vacía. Si capturás con el equipo lleno, el bicho viene acá.</p>';
  } else if(TAB==='mochila'){
    h=Object.entries(S.bag).filter(([k,v])=>v>0).map(([k,v])=>`<div class="item-row"><b>${ITEMS[k].name}</b> ×${v}<small>${ITEMS[k].desc}</small>${ITEMS[k].heal?`<button class="mini" data-a="use" data-k="${k}">Usar</button>`:''}</div>`).join('')||'<p class="muted">Mochila vacía.</p>';
  } else if(TAB==='cementerio'){
    h=S.grave.length?`<p class="muted small">Que en paz descansen.</p>`+S.grave.map(m=>monRow(m)).join(''):'<p class="muted">Nadie en el cementerio… por ahora.</p>';
  } else if(TAB==='registro'){
    const rows=ZONES.filter(z=>z.kind!=='league').map(z=>{ const e=S.encounters[z.id]; return `<tr><td>${esc(z.name)}</td><td>${e?`<img src="${spriteURL(e.sp)}" alt="" class="tiny"> ${SP[e.sp].name}`:'—'}</td><td>${e?esc(e.result):''}</td></tr>`; }).join('')
      + LLAMADAS.map(L=>{ const e=S.encounters[L.id]; return `<tr><td>Llamadas: ${esc(L.name)}</td><td>${e?`<img src="${spriteURL(e.sp)}" alt="" class="tiny"> ${SP[e.sp].name}`:'—'}</td><td>${e?esc(e.result):''}</td></tr>`; }).join('');
    h=`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Zona</th><th>Encuentro</th><th>Resultado</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h3>Diario</h3><ul class="log">${S.log.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`;
  } else if(TAB==='dex'){
    const nC=Object.keys(S.caught).length, nS=Object.keys(S.seen).length;
    h=`<p class="small muted">Vistos ${nS}/${SPECIES.length} · Capturados ${nC}/${SPECIES.length}</p><div class="dex">${SPECIES.map(s=>{ const seen=S.seen[s.id];
      return `<button class="dex-cell ${seen?'':'unseen'}" data-id="${s.id}" ${seen?'':'disabled'}><img src="${spriteURL(s.id)}" alt=""><small>#${String(s.id).padStart(2,'0')} ${seen?s.name:'???'}</small>${S.caught[s.id]?'<i class="caught-dot" title="Capturado"></i>':''}</button>`; }).join('')}</div>`;
  }
  el.innerHTML=h;
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{
    const a=b.dataset.a, i=+b.dataset.i;
    if(a==='up'){ [S.team[i-1],S.team[i]]=[S.team[i],S.team[i-1]]; }
    if(a==='box'){ S.box.push(S.team.splice(i,1)[0]); }
    if(a==='team'){ S.team.push(S.box.splice(i,1)[0]); }
    if(a==='info'){ await monInfo(S.team[i]); }
    if(a==='use'){ await useItemOutside(b.dataset.k); }
    save(); renderMap();
  });
  el.querySelectorAll('.dex-cell').forEach(b=>b.onclick=()=>{ const s=SP[+b.dataset.id];
    dialog(`<div class="dex-entry"><img src="${spriteURL(s.id)}" alt=""><div><h3>#${String(s.id).padStart(2,'0')} ${s.name}</h3>${typeChips(s.types)}<p>${esc(s.desc)}</p>${s.evo?`<p class="small muted">Evoluciona a ${SP[s.evo.to].name} en el nivel ${s.evo.lvl}.</p>`:''}${s.cat==='leyenda'?'<p class="small">Legendario</p>':''}</div></div>`,[['Cerrar','ok']]); });
}

async function monInfo(m){
  const s=SP[m.sp], st=['PS','Ataque','Defensa','Velocidad'];
  const v=await dialog(`<div class="dex-entry"><img src="${spriteURL(m.sp)}" alt=""><div><h3>${esc(mname(m))} <span class="lvl">Nv ${m.lvl}</span></h3>${typeChips(s.types)}
    <table class="stats">${st.map((n,i)=>`<tr><td>${n}</td><td>${i?stat(m,i):`${m.hp}/${maxHp(m)}`}</td></tr>`).join('')}<tr><td>Exp. al sig. nivel</td><td>${expFor(m.lvl+1)-m.exp}</td></tr></table>
    <p class="small muted">Capturado en ${esc(m.metAt||'?')} (Nv ${m.metLvl||'?'})</p>
    <div class="moves-list">${m.moves.map(mv=>moveTag(mv)).join('')}</div></div></div>`,[['Cambiar mote','nick'],['Cerrar','ok']]);
  if(v==='nick'){ await nicknameDialog(m); }
}
function moveTag(mv){ const [t,p]=MOVES[mv]; return `<span class="move-tag" style="--c:${TYPE_COLORS[t]}">${mv}<small>${t}${p?` · ${p}`:' · estado'}</small></span>`; }

async function nicknameDialog(m){
  const v=await dialog(`<div class="dex-entry"><img src="${spriteURL(m.sp)}" alt=""><div><h3>¿Le ponés mote a ${SP[m.sp].name}?</h3><input id="nick-in" maxlength="12" value="${esc(m.nick||'')}" placeholder="${SP[m.sp].name}"></div></div>`,[['Sin mote','no'],['Listo','ok']], ()=>$('#nick-in')?.focus());
  if(v==='ok'){ const n=($('#nick-in')?.value||'').trim(); m.nick=n&&n!==SP[m.sp].name?n.slice(0,12):null; }
  else if(v==='no' && !m.nick) m.nick=null;
}
async function chooseMon(list, title, filter=()=>true){
  const opts=list.map((m,i)=>[`${mname(m)} Nv${m.lvl} (${Math.max(0,m.hp)}/${maxHp(m)})`, i, !filter(m)]);
  return dialog(`<h3>${esc(title)}</h3>`, [...opts.map(o=>[o[0],o[1],o[2]]),['Cancelar','x']]);
}
async function useItemOutside(k){
  const it=ITEMS[k]; if(!it.heal) return;
  const i=await chooseMon(S.team,`¿A quién le das ${it.name}?`, m=>alive(m)&&m.hp<maxHp(m));
  if(i==='x'||i==null) return;
  const m=S.team[i]; const before=m.hp; m.hp=Math.min(maxHp(m),m.hp+it.heal); S.bag[k]--;
  await dialog(`<p>${esc(mname(m))} recuperó ${m.hp-before} PS.</p>`,[['Bien','ok']]);
}

async function heal(){
  for(const m of [...S.team,...S.box]){ if(!m.dead) m.hp=maxHp(m); }
  save(); renderMap();
  await dialog(`<div class="npc"><img src="${spriteURL(19)}" alt=""><div><b>Enfermera de la Policlínica</b><p>¡Listo! Tus bichos quedaron como nuevos.${S.rules.perma&&S.grave.length?' Los que se fueron… no vuelven.':''}</p></div></div>`,[['Gracias','ok']]);
}

async function shop(){
  while(true){
    const avail=Object.entries(ITEMS).filter(([k,it])=>it.price>0 && (it.badges||0)<=S.badges.length);
    const v=await dialog(`<h3>Almacén de barrio</h3><p class="small muted">Tenés $U ${S.money.toLocaleString('es-UY')}</p>
      <div class="shop">${avail.map(([k,it])=>`<div class="item-row"><b>${it.name}</b> <span class="price">$U ${it.price}</span><small>${it.desc} (tenés ${S.bag[k]||0})</small></div>`).join('')}</div>`,
      [...avail.flatMap(([k,it])=>[[`+1 ${it.name}`,k+':1',S.money<it.price],[`+5`,k+':5',S.money<it.price*5]]),['Salir','x']]);
    if(v==='x'||v==null) break;
    const [k,n]=v.split(':'); const cost=ITEMS[k].price*n;
    if(S.money>=cost){ S.money-=cost; S.bag[k]=(S.bag[k]||0)+(+n); }
    save(); header();
  }
  renderMap();
}

// ---------- encuentros ----------
function rollEncounter(z){
  const pool=zonePool(z);
  let cands=pool;
  if(S.rules.dupes){ cands=pool.filter(id=>!S.lines.includes(lineOf(id))); if(!cands.length) cands=NONLEG.filter(id=>!S.lines.includes(lineOf(id))); if(!cands.length) cands=pool; }
  const lvl=rint(Math.random,z.lvl[0],z.lvl[1]);
  const id=cands[Math.floor(Math.random()*cands.length)];
  return makeMon(SP[id].cat==='leyenda'?id:evoAdjust(id,lvl),lvl);
}
async function firstEncounter(z){
  const foe=rollEncounter(z);
  const res=await runBattle({foes:[foe], wild:true, catchable:true, zone:z});
  if(res==='none') return;
  if(res==='lose'){ if(!S.over){ save(); renderMap(); } return; }
  const txt={caught:'Capturado',run:'Escapaste',win:'Lo derrotaste'}[res]||res;
  S.encounters[z.id]={sp:foe.sp, result:txt};
  if(res!=='caught') S.lines.push(lineOf(foe.sp)); // la familia cuenta como vista
  logEvent(`${z.name}: ${SP[foe.sp].name} — ${txt}.`);
  save(); renderMap();
}
async function legendEncounter(z){
  await dialog(`<p>${esc(z.info)}</p><p>De repente, el aire cambia…</p>`,[['Seguir','ok']]);
  const foe=makeMon(z.legend,z.lvl[0]);
  const res=await runBattle({foes:[foe], wild:true, catchable:true, zone:z, legend:true});
  if(res==='none') return;
  if(res==='lose'){ if(!S.over){ save(); renderMap(); } return; }
  const txt={caught:'Capturado',run:'Escapaste',win:'Lo derrotaste'}[res];
  S.encounters[z.id]={sp:foe.sp, result:txt}; logEvent(`${z.name}: ${SP[foe.sp].name} — ${txt}.`);
  save(); renderMap();
}
async function llamadaEncounter(L){
  await dialog(`<p>${esc(L.info)}</p><p>¡El tambor se da vuelta y te mira!</p>`,[['Acercarse','ok']]);
  const foe=makeMon(L.sp,L.lvl);
  const res=await runBattle({foes:[foe], wild:true, catchable:true, zone:{name:L.name}, legend:true});
  if(res==='none') return;
  if(res==='lose'){ if(!S.over){ save(); renderMap(); } return; }
  const txt={caught:'Capturado',run:'Escapaste',win:'Lo derrotaste'}[res];
  S.encounters[L.id]={sp:foe.sp, result:txt}; logEvent(`Las Llamadas, ${L.name}: ${SP[foe.sp].name} — ${txt}.`);
  save(); renderMap();
}
async function trainWild(z){
  const pool=zonePool(z); const lvl=rint(Math.random,z.lvl[0],z.lvl[1]);
  const id=pool[Math.floor(Math.random()*pool.length)];
  await runBattle({foes:[makeMon(SP[id].cat==='leyenda'?id:evoAdjust(id,lvl),lvl)], wild:true, catchable:false, zone:z});
  if(!S.over) renderMap();
}
async function trainerBattle(z,k){
  const t=trainerFor(z,k);
  const res=await runBattle({foes:t.team.map(([id,l])=>makeMon(id,l)), trainer:t, zone:z});
  if(res==='win'){ (S.trainers[z.id]=S.trainers[z.id]||[]).push(k); S.money+=t.reward; logEvent(`Le ganaste a ${t.name} (+$U ${t.reward}).`);
    await dialog(`<p>${esc(t.name)}: “Bo, jugás bien.”</p><p>Ganaste <b>$U ${t.reward}</b>.</p>`,[['Seguir','ok']]); }
  if(!S.over){ save(); renderMap(); }
}
async function gymBattle(z){
  const g=z.gym;
  const t={name:'Líder '+g.leader, quote:`Soy ${g.leader}, líder de ${z.name}. Mis bichos de tipo ${g.type} no perdonan.`, team:gymTeam(z)};
  const res=await runBattle({foes:t.team.map(([id,l])=>makeMon(id,l)), trainer:t, zone:z, boss:true});
  if(res==='win'){
    S.badges.push(g.badge); const reward=g.lvl*120; S.money+=reward;
    let extra=''; if(S.badges.length===6){ S.bag.maracana=(S.bag.maracana||0)+1; extra='<p>También te dio una <b>Pelota Maracaná</b>. Nunca falla. Usala bien.</p>'; }
    if(S.badges.length===2){ S.bag.garra=(S.bag.garra||0)+3; extra='<p>Te regaló 3 <b>Pelotas Garra</b>.</p>'; }
    logEvent(`¡Obtuviste la ${g.badge}!`);
    await dialog(`<div class="npc"><div class="badge-big" style="--c:${TYPE_COLORS[g.type]}"></div><div><b>${esc(g.leader)}</b><p>Te ganaste la <b>${g.badge}</b>. ¡Vamo arriba!</p><p>Premio: $U ${reward}.</p>${extra}<p class="small muted">Nuevo tope de nivel: ${levelCap()}</p></div></div>`,[['¡Vamo!','ok']]);
  }
  if(!S.over){ save(); renderMap(); }
}
async function leagueBattle(){
  const steps=[...ELITE,CHAMPION]; const e=steps[S.league];
  let team;
  if(S.league<4) team=typedTeam('elite'+S.league,e.type,e.size,e.lvl);
  else { team=typedTeam('champ',null,5,e.lvl-1); const avail=LEGS.filter(id=>!S.caught[id]); team.push([pick(rngFor('champleg'),avail.length?avail:LEGS),52]); }
  const t={name:(S.league<4?'Alto Mando ':'')+e.name, quote:e.quote, team};
  const res=await runBattle({foes:team.map(([id,l])=>makeMon(id,l)), trainer:t, boss:true});
  if(res==='win'){
    S.money+=e.lvl*150;
    if(S.league<4){ S.league++; logEvent(`Venciste a ${e.name}.`); save(); renderMap(); }
    else { S.champion=true; logEvent('¡Campeón de la Liga Celeste!'); save(); renderVictory(); }
  } else if(!S.over){ save(); renderMap(); }
}

// ---------- combate ----------
const B={};
const stageMult = s => s>=0 ? (2+s)/2 : 2/(2-s);
function effStat(m, i, stages){ return Math.max(1, Math.floor(stat(m,i)*stageMult(stages[i]||0))); }

let skipWait=null;
function say(t, wait=950){
  const box=$('#b-text'); box.innerHTML=esc(t);
  return new Promise(res=>{ const done=()=>{ clearTimeout(tm); skipWait=null; res(); }; const tm=setTimeout(done, wait); skipWait=done; });
}

function bAlly(){ return S.team[B.ai]; }
function bFoe(){ return B.foes[B.fi]; }
function drawBattle(){
  const a=bAlly(), f=bFoe();
  $('#foe-spr').src=spriteURL(f.sp); $('#ally-spr').src=spriteURL(a.sp,true);
  const box=(m,ally)=>`<div class="bname"><b>${esc(mname(m))}</b><span>Nv ${m.lvl}</span></div>${typeChips(SP[m.sp].types)}<div class="hpline">${hpBar(m)}${ally?`<small>${Math.max(0,m.hp)}/${maxHp(m)}</small>`:''}</div>${ally?`<span class="expbar"><i style="width:${Math.min(100,Math.max(0,(m.exp-expFor(m.lvl))/(expFor(m.lvl+1)-expFor(m.lvl))*100))}%"></i></span>`:''}`;
  $('#foe-box').innerHTML=box(f,false)+(B.opts.wild&&S.caught[f.sp]?'<i class="caught-dot" title="Ya capturado"></i>':'');
  $('#ally-box').innerHTML=box(a,true);
  $('#b-balls').innerHTML=B.opts.trainer?B.foes.map(m=>`<i class="pball ${m.hp>0?'':'out'}"></i>`).join(''):'';
}
function anim(sel,cls,ms=450){ const el=$(sel); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); return sleep(ms); }

async function runBattle(opts){
  Object.assign(B,{opts, foes:opts.foes, fi:0, ai:S.team.findIndex(alive), sA:[0,0,0,0], sF:[0,0,0,0]});
  if(B.ai<0){ await dialog('<p>No tenés bichos en condiciones de pelear. Pasá por una policlínica.</p>',[['OK','ok']]); return 'none'; }
  const ov=$('#battle'); ov.hidden=false; ov.className='battle '+(opts.boss?'boss':'')+(opts.legend?' legend':'');
  $('#b-menu').innerHTML=''; for(const m of B.foes) S.seen[m.sp]=true;
  $('#foe-spr').className='spr foe enter'; $('#ally-spr').className='spr ally enter';
  drawBattle();
  if(opts.trainer){ await say(`¡${opts.trainer.name} quiere pelear!`); await say(`“${opts.trainer.quote}”`,1500); await say(`${opts.trainer.name} saca a ${mname(bFoe())}.`); }
  else await say(opts.legend?`¡${SP[bFoe().sp].name} apareció! El aire tiembla…`:`¡Un ${SP[bFoe().sp].name} salvaje apareció!`);
  await say(`¡Adelante, ${mname(bAlly())}!`,700);
  let result;
  while(true){
    drawBattle();
    const a=await chooseAction();
    result=await doTurn(a);
    if(result) break;
  }
  await endBattle(result);
  return result;
}

function chooseAction(){
  return new Promise(resolve=>{
    const menu=$('#b-menu'), ally=bAlly();
    $('#b-text').innerHTML=`¿Qué va a hacer ${esc(mname(ally))}?`;
    const main=()=>{ menu.innerHTML=`<button class="bbtn fight" data-m="fight">Luchar</button><button class="bbtn" data-m="bag">Mochila</button><button class="bbtn" data-m="mons">Bichos</button><button class="bbtn" data-m="run">${B.opts.trainer?'Rendirse…':'Huir'}</button>`;
      menu.querySelectorAll('button').forEach(b=>b.onclick=()=>({fight,bag,mons,run:()=>B.opts.trainer?(say('¡No se le escapa a un combate de entrenador!',1100)):resolve({kind:'run'})})[b.dataset.m]()); };
    const fight=()=>{ const foe=bFoe();
      menu.innerHTML=ally.moves.map(mv=>{ const [t,p]=MOVES[mv]; const m=p?typeMult(t,SP[foe.sp].types):1; const hint=!p?'estado':m===0?'no afecta':m>1?'muy eficaz':m<1?'poco eficaz':'';
        return `<button class="bbtn move" style="--c:${TYPE_COLORS[t]}" data-mv="${esc(mv)}">${mv}<small>${t}${p?` · ${p}`:''}${hint?` · ${hint}`:''}</small></button>`; }).join('')+`<button class="bbtn back">Volver</button>`;
      menu.querySelectorAll('.move').forEach(b=>b.onclick=()=>resolve({kind:'move',move:b.dataset.mv}));
      menu.querySelector('.back').onclick=main; };
    const bag=()=>{ const items=Object.entries(S.bag).filter(([k,v])=>v>0);
      menu.innerHTML=items.map(([k,v])=>`<button class="bbtn" data-k="${k}">${ITEMS[k].name} ×${v}</button>`).join('')+`<button class="bbtn back">Volver</button>`;
      menu.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.k, it=ITEMS[k];
        if(it.ball){
          if(B.opts.trainer) return say('¡No se le roban los bichos a otros entrenadores!',1300);
          if(!B.opts.catchable) return say(`Regla Randomlocke: ya usaste el encuentro de esta zona.`,1500);
          if(S.team.length>=6 && S.box.length>=60) return say('No hay lugar en la caja.');
          return resolve({kind:'ball',item:k}); }
        const i=await chooseMon(S.team,`¿A quién le das ${it.name}?`,m=>alive(m)&&m.hp<maxHp(m));
        if(i==='x'||i==null) return; resolve({kind:'item',item:k,target:i}); });
      menu.querySelector('.back').onclick=main; };
    const mons=async()=>{ const i=await chooseMon(S.team,'¿A quién mandás?',m=>alive(m)&&m!==ally);
      if(i==='x'||i==null) return; resolve({kind:'switch',idx:i}); };
    main();
  });
}

function aiMove(foe, target){
  let best=null, bestScore=-1;
  for(const mv of foe.moves){
    const [t,p,acc,eff]=MOVES[mv]; let sc;
    if(!p){ sc = eff==='heal' ? (foe.hp<maxHp(foe)*.4?90:2) : (Math.random()<.25?45:5); }
    else sc=p*(SP[foe.sp].types.includes(t)?1.5:1)*typeMult(t,SP[target.sp].types)*acc/100;
    sc*=0.75+Math.random()*.5;
    if(sc>bestScore){ bestScore=sc; best=mv; }
  }
  return best;
}

async function doTurn(a){
  const ally=bAlly(), foe=bFoe();
  let foeFirst=false, allyMove=null;
  if(a.kind==='run'){
    const ok = effStat(ally,3,B.sA)>=effStat(foe,3,B.sF) || Math.random()<.6;
    if(ok){ await say('¡Escapaste sin problemas!'); return 'run'; }
    await say('¡No pudiste escapar!');
  } else if(a.kind==='ball'){
    S.bag[a.item]--;
    if(await tryCatch(a.item)) return 'caught';
  } else if(a.kind==='item'){
    const m=S.team[a.target], it=ITEMS[a.item]; const b=m.hp; m.hp=Math.min(maxHp(m),m.hp+it.heal); S.bag[a.item]--;
    drawBattle(); await say(`${mname(m)} recuperó ${m.hp-b} PS con ${it.name}.`);
  } else if(a.kind==='switch'){
    await say(`¡Volvé, ${mname(ally)}!`,600); B.ai=a.idx; B.sA=[0,0,0,0];
    $('#ally-spr').className='spr ally enter'; drawBattle(); await say(`¡Adelante, ${mname(bAlly())}!`,700);
  } else if(a.kind==='move') allyMove=a.move;

  const foeMove=aiMove(foe,bAlly());
  let order;
  if(allyMove){
    const pa=MOVES[allyMove][3]==='prio', pf=MOVES[foeMove][3]==='prio';
    const sa=effStat(bAlly(),3,B.sA), sf=effStat(foe,3,B.sF);
    foeFirst = pf&&!pa ? true : pa&&!pf ? false : sf>sa || (sf===sa && Math.random()<.5);
    order = foeFirst ? [['F',foeMove],['A',allyMove]] : [['A',allyMove],['F',foeMove]];
  } else order=[['F',foeMove]];
  for(const [side,mv] of order){
    const user=side==='A'?bAlly():bFoe(); if(user.hp<=0) continue;
    await useMove(side,mv);
    const r=await checkFaints(); if(r==='win'||r==='lose') return r; if(r==='fainted') break;
  }
  return null;
}

async function useMove(side, mv){
  const user=side==='A'?bAlly():bFoe(), target=side==='A'?bFoe():bAlly();
  const uS=side==='A'?B.sA:B.sF, tS=side==='A'?B.sF:B.sA;
  const [type,power,acc,eff]=MOVES[mv];
  const who = side==='A'?mname(user):(B.opts.trainer?`${mname(user)} rival`:`${mname(user)} salvaje`);
  await say(`¡${who} usó ${mv}!`,750);
  if(Math.random()*100>=acc){ await say('¡Pero falló!',800); return; }
  if(!power){
    if(eff==='heal'){ const b=user.hp; user.hp=Math.min(maxHp(user),user.hp+Math.floor(maxHp(user)/2)); drawBattle(); await say(b===user.hp?'¡Ya tiene la salud al máximo!':`¡${mname(user)} se tomó un mate y recuperó salud!`); return; }
    const map={'foeAtk-':[tS,1,-1,'El ataque'],'foeDef-':[tS,2,-1,'La defensa'],'selfAtk+':[uS,1,2,'El ataque'],'selfDef+':[uS,2,2,'La defensa'],'selfSpd+':[uS,3,2,'La velocidad']}[eff];
    const [arr,i,d,label]=map; const tgt=arr===tS?target:user;
    if(arr[i]===(d>0?6:-6)){ await say('¡No tiene más efecto!'); return; }
    arr[i]=Math.max(-6,Math.min(6,arr[i]+d));
    await say(`${label} de ${mname(tgt)} ${d>0?(d>1?'subió mucho':'subió'):'bajó'}.`,800); return;
  }
  const mult=typeMult(type,SP[target.sp].types);
  if(mult===0){ await say(`No afecta a ${mname(target)}…`); return; }
  const A=effStat(user,1,uS), D=effStat(target,2,tS);
  const crit=Math.random()<1/16;
  let dmg=Math.floor(Math.floor(Math.floor(2*user.lvl/5+2)*power*A/D)/50)+2;
  dmg=Math.floor(dmg*(SP[user.sp].types.includes(type)?1.5:1)*mult*(crit?1.5:1)*(0.85+Math.random()*.15));
  dmg=Math.max(1,dmg);
  await anim(side==='A'?'#foe-spr':'#ally-spr','hit',380);
  target.hp=Math.max(0,target.hp-dmg); drawBattle();
  if(crit) await say('¡Golpe crítico!',700);
  if(mult>1) await say('¡Es muy eficaz!',800); else if(mult<1) await say('No es muy eficaz…',800);
  if(eff==='drain'){ const h=Math.max(1,Math.floor(dmg/2)); user.hp=Math.min(maxHp(user),user.hp+h); drawBattle(); await say(`${mname(user)} absorbió energía.`,700); }
  if(target.hp>0 && eff && eff.startsWith('foe')){ const i={'foeAtk-':1,'foeDef-':2,'foeSpd-':3}[eff]; if(Math.random()<.35 && tS[i]>-6){ tS[i]--; await say(`¡${['','El ataque','La defensa','La velocidad'][i]} de ${mname(target)} bajó!`,750); } }
}

async function checkFaints(){
  const foe=bFoe(), ally=bAlly();
  if(foe.hp<=0){
    $('#foe-spr').classList.add('faint'); await say(`¡${mname(foe)} ${B.opts.trainer?'rival':'salvaje'} se debilitó!`);
    await awardExp(foe);
    const next=B.foes.findIndex(m=>m.hp>0);
    if(next<0){ if(B.opts.trainer) await say(`¡Le ganaste a ${B.opts.trainer.name}!`); return 'win'; }
    B.fi=next; B.sF=[0,0,0,0]; $('#foe-spr').className='spr foe enter'; drawBattle();
    await say(`${B.opts.trainer.name} saca a ${mname(bFoe())}.`); return 'fainted';
  }
  if(ally.hp<=0){
    $('#ally-spr').classList.add('faint');
    if(S.rules.perma){ ally.dead=true; ally.death=`Cayó ante ${SP[foe.sp].name} Nv${foe.lvl} en ${B.opts.zone?B.opts.zone.name:'la Liga Celeste'}`; await say(`${mname(ally)} se debilitó… y no va a volver. Descansá en paz.`,1600); logEvent(`† ${mname(ally)} murió (${ally.death}).`); }
    else await say(`¡${mname(ally)} se debilitó!`);
    if(!S.team.some(alive)) return 'lose';
    const i=await forcedSwitch(); B.ai=i; B.sA=[0,0,0,0];
    $('#ally-spr').className='spr ally enter'; drawBattle(); await say(`¡Adelante, ${mname(bAlly())}!`,700);
    return 'fainted';
  }
  return null;
}
async function forcedSwitch(){
  while(true){ const i=await chooseMon(S.team,'¿Quién sale ahora?',alive); if(i!=='x'&&i!=null) return i; }
}

async function awardExp(foe){
  const cat=SP[foe.sp].cat; let gain=Math.floor(BASE_EXP[cat]*foe.lvl/4.5*(B.opts.trainer?1.5:1));
  const cap=levelCap();
  const recv=[[bAlly(),gain]];
  if(S.rules.share) for(const m of S.team) if(m!==bAlly() && alive(m)) recv.push([m,Math.floor(gain/2)]);
  for(const [m,g] of recv){
    if(m.lvl>=cap){ if(m===bAlly()) await say(`${mname(m)} está en el tope de nivel (${cap}).`,800); continue; }
    m.exp+=g; if(m===bAlly()) await say(`${mname(m)} ganó ${g} puntos de experiencia.`,800);
    while(m.exp>=expFor(m.lvl+1)){
      if(m.lvl>=cap){ m.exp=expFor(m.lvl); break; }
      const old=maxHp(m); m.lvl++; m.hp+=maxHp(m)-old; drawBattle();
      await say(`¡${mname(m)} subió al nivel ${m.lvl}!`,900);
      for(const [l,mv] of learnset(m.sp)) if(l===m.lvl) await learnMove(m,mv,true);
      const s=SP[m.sp]; if(s.evo && m.lvl>=s.evo.lvl) m.evolvePending=true;
    }
  }
  drawBattle();
}
async function learnMove(m,mv,inBattle){
  if(m.moves.includes(mv)) return;
  if(m.moves.length<4){ m.moves.push(mv); if(inBattle) await say(`¡${mname(m)} aprendió ${mv}!`,900); else await dialog(`<p>¡${esc(mname(m))} aprendió <b>${mv}</b>!</p>`,[['Bien','ok']]); return; }
  const v=await dialog(`<h3>${esc(mname(m))} quiere aprender ${moveTag(mv)}</h3><p>Pero ya sabe 4 movimientos. ¿Cuál olvida?</p>`, [...m.moves.map((x,i)=>[`Olvidar ${x}`,i]),[`No aprender ${mv}`,'no']]);
  if(v!=='no' && v!=null){ const old=m.moves[v]; m.moves[v]=mv; if(inBattle) await say(`${mname(m)} olvidó ${old} y aprendió ${mv}.`,1100); }
}

async function tryCatch(k){
  const foe=bFoe(), it=ITEMS[k];
  await say(`¡Tiraste una ${it.name}!`,700);
  const el=$('#foe-spr'); el.classList.add('caught-anim');
  const mx=maxHp(foe), rate=CATCH_RATE[SP[foe.sp].cat];
  const a=(3*mx-2*foe.hp)*rate*it.ball/(3*mx);
  const p=Math.min(1,a/255);
  const shakeP=Math.pow(p,1/4);
  let shakes=0; while(shakes<3 && Math.random()<shakeP) shakes++;
  const ok = it.ball>=255 || (shakes===3 && Math.random()<shakeP);
  for(let i=0;i<shakes;i++) await say('…'.repeat(i+1)+' se mueve…',600);
  if(!ok){ el.classList.remove('caught-anim'); await say(['¡Se escapó!','¡Casi! Estuvo cerca.','¡Uf! Se liberó.'][Math.min(2,shakes)],900); return false; }
  await say(`¡Atrapaste a ${SP[foe.sp].name}!`,1100);
  foe.metAt=B.opts.zone?.name; foe.metLvl=foe.lvl; foe.evolvePending=false;
  S.caught[foe.sp]=true; S.lines.push(lineOf(foe.sp));
  await nicknameDialog(foe);
  if(S.team.length<6) S.team.push(foe); else { S.box.push(foe); await dialog(`<p>${esc(mname(foe))} fue enviado a la caja.</p>`,[['OK','ok']]); }
  return true;
}

async function endBattle(result){
  $('#b-menu').innerHTML='';
  if(S.rules.perma){ const dead=S.team.filter(m=>m.dead); if(dead.length){ S.grave.push(...dead); S.team=S.team.filter(m=>!m.dead); } }
  $('#battle').hidden=true;
  if(result==='lose'){
    if(S.rules.perma || !S.team.length){
      const boxAlive=S.box.filter(m=>!m.dead);
      if(S.rules.perma){ S.over=true; save(); return renderGameOver(); }
      if(!S.team.length && boxAlive.length){ S.team.push(boxAlive[0]); S.box.splice(S.box.indexOf(boxAlive[0]),1); }
    }
    const lost=Math.floor(S.money/2); S.money-=lost; S.at=S.lastCity; S.league=0;
    for(const m of S.team) m.hp=maxHp(m);
    await dialog(`<p>Te quedaste sin bichos en pie… Volviste corriendo a la policlínica de ${esc(ZID[S.lastCity].name)} y perdiste $U ${lost}.</p>`,[['Ufa','ok']]);
  }
  for(const m of S.team) if(m.evolvePending && !m.dead) await evolve(m);
  save();
}
async function evolve(m){
  const s=SP[m.sp], to=SP[s.evo.to];
  const v=await dialog(`<div class="evo"><img src="${spriteURL(m.sp)}" class="evo-from" alt=""><p>¿Eh? ¡${esc(mname(m))} está evolucionando!</p></div>`,[['Dejar que evolucione','ok'],['Detener','no']]);
  m.evolvePending=false;
  if(v!=='ok') return;
  const old=maxHp(m); const oldName=mname(m); m.sp=to.id; m.hp+=maxHp(m)-old; S.seen[to.id]=S.caught[to.id]=true;
  await dialog(`<div class="evo"><img src="${spriteURL(to.id)}" class="evo-to" alt=""><p>¡Felicitaciones! ¡${esc(oldName)} evolucionó en <b>${to.name}</b>!</p></div>`,[['¡Vamo arriba!','ok']]);
  logEvent(`${oldName} evolucionó en ${to.name}.`);
  for(const [l,mv] of learnset(m.sp)) if(l===m.lvl) await learnMove(m,mv,false);
}

function renderGameOver(){
  header(); $('#hud').innerHTML='';
  $('#screen').innerHTML=`<section class="panel end"><h2>Fin del camino</h2><p>Todo tu equipo cayó. La aventura de ${esc(S.player)} termina acá, con ${S.badges.length} medalla${S.badges.length===1?'':'s'}.</p>
    <h3>Cementerio</h3><div class="grave-grid">${S.grave.map(m=>`<div class="grave"><img src="${spriteURL(m.sp)}" alt=""><b>${esc(mname(m))}</b><small>Nv ${m.lvl} · ${esc(m.death||'')}</small></div>`).join('')}</div>
    <div class="row"><button class="btn big" id="b-again">Nueva partida</button></div></section>`;
  $('#b-again').onclick=()=>{ clearSave(); renderSetup(); };
}
function renderVictory(){
  header();
  $('#screen').innerHTML=`<section class="panel end win"><img src="${spriteURL(31)}" class="title-sun" alt=""><h2>¡Campeón de la Liga Celeste!</h2>
    <p>${esc(S.player)} conquistó Uruguay con semilla <b>${esc(S.seed)}</b>. Muertes: ${S.grave.length}.</p>
    <h3>Salón de la Fama</h3><div class="grave-grid">${S.team.map(m=>`<div class="grave fame"><img src="${spriteURL(m.sp)}" alt=""><b>${esc(mname(m))}</b><small>${m.nick?SP[m.sp].name+' · ':''}Nv ${m.lvl}</small></div>`).join('')}</div>
    ${S.grave.length?`<h3>Los que quedaron en el camino</h3><div class="grave-grid">${S.grave.map(m=>`<div class="grave"><img src="${spriteURL(m.sp)}" alt=""><b>${esc(mname(m))}</b><small>${esc(m.death||'')}</small></div>`).join('')}</div>`:''}
    <div class="row"><button class="btn ghost" id="b-map">Volver al mapa</button><button class="btn big" id="b-again">Nueva partida</button></div></section>`;
  $('#b-map').onclick=renderMap; $('#b-again').onclick=()=>{ clearSave(); renderSetup(); };
}

// ---------- diálogo modal ----------
function dialog(html, buttons, onOpen){
  return new Promise(res=>{
    const md=$('#modal'); md.hidden=false;
    $('#modal-body').innerHTML=html;
    $('#modal-btns').innerHTML=buttons.map(([l,v,dis],i)=>`<button class="btn ${i===buttons.length-1?'':'ghost'}" data-i="${i}" ${dis?'disabled':''}>${esc(l)}</button>`).join('');
    $('#modal-btns').querySelectorAll('button').forEach(b=>b.onclick=()=>{ md.hidden=true; res(buttons[+b.dataset.i][1]); });
    if(onOpen) onOpen(); else $('#modal-btns button:not([disabled])')?.focus();
  });
}

document.addEventListener('click',e=>{ if(e.target.closest('#b-text') && skipWait) skipWait(); });
document.addEventListener('keydown',e=>{ if((e.key===' '||e.key==='Enter') && skipWait && !$('#battle').hidden && $('#modal').hidden){ e.preventDefault(); skipWait(); } });
window.addEventListener('DOMContentLoaded', renderTitle);
