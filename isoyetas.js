/* Isoyetas de lluvia 24 h y mapas base (29-nov-2026, portal AMH).
 * Método del Modelo Hidrológico AMH-TAB (V111ex): inverso de la distancia al cuadrado (mínima 2 km) con fondo gaussiano de 20 km
 * (V111ga, 30-nov-2026); sin color a más de 50 km de una estación.
 * Usa las mismas lecturas de 24 h que las gotas del mapa (CONAGUA horario y boletín, OCFS, SIH, WeatherLink, INSIVUMEH).
 * Clases del modelo (ISO_V110y). Estaciones que reportan 0 todos los días (falta de dato) se excluyen (EXCLUIR_LLUVIA_V111bz). */
(()=>{'use strict';
const MARCO=[-94.6,15.6,-89.2,18.9]   // 1-dic-2026: incluye el alto Usumacinta (Petén, Huehuetenango), como el modelo (V111ax)
;const _m=0,PASO=0.02,R=50,DMIN=2,FONDO=20;
// 29-nov-2026: desde 50 mm, mismos cortes y colores que las gotas y el pronóstico SMN (escala SMN); azules sólo por debajo de 50 mm
// 30-nov-2026 (Gilberto: "siguen muy diferentes"): misma escala de colores CONAGUA que el modelo (V111bw), desde 1 mm, y opacidad como la del modelo.
const CLASES=[[1,'#83d2f0'],[5,'#46bef0'],[10,'#00a0e6'],[15,'#bdf0e1'],[20,'#7de6c8'],[25,'#32dba0'],[30,'#00d28b'],[35,'#fff5c8'],[40,'#ffeb95'],[45,'#fed74b'],[50,'#ffc801'],[55,'#fbdcc8'],[60,'#fbbe91'],[65,'#f5a664'],[70,'#f08328'],[80,'#fabebe'],[90,'#f97d7d'],[100,'#f94b4a'],[200,'#e1131d'],[300,'#f978c8'],[400,'#fa1a97'],[500,'#c80f74']];
const ETIQ=CLASES.map(([u],i)=>CLASES[i+1]?u+'–'+CLASES[i+1][0]:'>'+u);
const EXCLUIR=['mezcalapa','paredon','reforma','dos patrias','tapilula','comalcalco','dos montes','tres brazos','tepetitan','tenosique','blasillo','tulipan','playa de catazaja','paraiso','acala','igeofisica-m2','yaxha'];
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s*\([^)]*\)/g,'').trim();
const km=(a,b,c,d)=>{const kx=111.32*Math.cos((a+c)/2*Math.PI/180);return Math.hypot((b-d)*kx,(a-c)*110.57)};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const COL=CLASES.map(([u,c])=>[u,hex(c)]);
let OP=.9,SUBC=false,capaSub=null,EST=false,capaEst=null,GEST=true,capaGoes=null;try{GEST=localStorage.getItem('mapaGoes')!=='0'}catch(e){}try{EST=localStorage.getItem('mapaEstLluvia')==='1'}catch(e){}
try{const o=+localStorage.getItem('mapaIsoOp');if(o>=.2&&o<=1)OP=o;SUBC=localStorage.getItem('mapaSubc')==='1'}catch(e){}
let capa=null,firma='',activo=true,map=null,modo='h24',D08=[],d08hora=null,GOESL=[];
const G24=()=>GOESL.filter(r=>Number.isFinite(r.h24)).map(r=>({nombre:r.nombre,fuente:r.fuente,mm:r.h24,p:r.p}));
// Acumulado desde las 8:00 (29-nov-2026, Gilberto): WeatherLink (campo d08, cada 30 min) + reporte horario CONAGUA (lluvia_hoy_desde_08_mm,
// 6:00-18:00) del ciclo vigente. Se recarga cada 15 min.
function inicioCiclo(){const ahora=new Date(),mx=new Date(ahora.getTime()-6*3600e3);const d=new Date(Date.UTC(mx.getUTCFullYear(),mx.getUTCMonth(),mx.getUTCDate(),14));if(mx.getUTCHours()<8)d.setUTCDate(d.getUTCDate()-1);return d}
async function cargarD08(){
 const U=window.MAP_CONFIG?.urls||{},J=u=>u?fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null):null;
 const [w,x,c,g]=await Promise.all([J(U.weather),J(U.weatherExtra),J(U.rainConagua),J(U.goesRain)]);const ini=inicioCiclo(),P=[];let ult=0;
 // 22-dic-2026 (Gilberto: la lluvia GOES también sirve para las isoyetas aunque no cambie el modelo): 7 estaciones de CONAGUA por satélite
 // (NOAA GOES, cada 10 min, también de noche). Con la coordenada del catálogo del mapa cuando la estación ya existe, para que en el mismo
 // punto quede la lectura mayor (CONAGUA o GOES). Cuentan como lectura fresca (igual que WeatherLink).
 GOESL=[];{const est0=window.MAP_CONFIG?.stations||{};for(const r of (g?.estaciones||[])){const t=Date.parse(r.hasta_utc||'');if(!(Date.now()-t<=3*3600e3))continue;
   const base=String(r.estacion).replace(/\s*\(.*\)\s*$/,''),hit=Object.entries(est0).find(([k])=>norm(k)===norm(base));const pp=hit?hit[1]:[+r.latitude,+r.longitude];
   GOESL.push({nombre:r.estacion+' (GOES)',est:r.estacion,pre:!!r.prevalidada_satelite,fuente:'CONAGUA por satélite (NOAA GOES)'+(r.prevalidada_satelite?' · escala pre-validada con lluvia satelital':''),d08:+r.lluvia_desde_08_mm,h24:r.lluvia_24h_mm==null?null:+r.lluvia_24h_mm,h1:r.lluvia_1h_mm,t:t,p:pp})}}
 for(const r of GOESL){if(Number.isFinite(r.d08)&&r.d08>=0)P.push({nombre:r.nombre,fuente:r.fuente,mm:r.d08,p:r.p,wl:true})}
 for(const r of [...(w?.stations||[]),...(x?.stations||[])]){if(r.en_prueba||(window.wlCongelada&&window.wlCongelada(r)))continue;const v=r.accumulations_mm?.d08,age=Number(r.age_seconds);
  if(Number.isFinite(+v)&&Number.isFinite(+r.latitude)&&!(age>7200)){P.push({nombre:r.nombre,mm:+v,p:[+r.latitude,+r.longitude],wl:true});const t=Date.parse(r.observed_utc||'');if(t>ult)ult=t}}
 const est=window.MAP_CONFIG?.stations||{};
 for(const r of Array.isArray(c)?c:[]){const t=Date.parse(r.fecha_hora||'');if(!(t>=ini.getTime())||r.estado_hoy!=='observado'||!Number.isFinite(+r.lluvia_hoy_desde_08_mm))continue;
  const hit=Object.entries(est).find(([k])=>norm(k)===norm(r.estacion));if(!hit)continue;
  // 16-dic-2026 (Gilberto): CONAGUA deja de reportar de 18:00 a 6:00; WeatherLink sigue. Una lectura de CONAGUA con > 90 min es un MÍNIMO: sólo
  // puede subir la superficie. Si una WeatherLink a <= 15 km marca igual o más, manda la WeatherLink y el punto de CONAGUA no se usa.
  const mm=+r.lluvia_hoy_desde_08_mm,vieja=Date.now()-t>90*60e3,p=hit[1];
  if(vieja){const km=(a,b)=>111.2*Math.hypot((a[1]-b[1])*Math.cos(a[0]*Math.PI/180),a[0]-b[0]);
   if(P.some(q=>q.wl&&km(q.p,p)<=15&&q.mm>=mm))continue;
   const hh=new Date(t).toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit',hour12:false});
   P.push({nombre:r.estacion+' (mínimo: CONAGUA hasta las '+hh+')',mm,p,minimo:true});continue}
  P.push({nombre:r.estacion,mm,p});if(t>ult)ult=t}
 D08=P;d08hora=ult||null;firma='';pintar()
}

function puntos(){
 const vistos=new Map();
 for(const r of (modo==='d08'?D08:[...(window.LLUVIA_24H_MAPA||[]),...G24()])){
  const k=norm(r.nombre);if(!Number.isFinite(+r.mm)||r.mm<0||r.mm>450)continue;
  if(EXCLUIR.some(x=>k===x||k.startsWith(x+' ')))continue;
  const la=+r.p[0],lo=+r.p[1];if(!Number.isFinite(la)||!Number.isFinite(lo))continue;
  const id=la.toFixed(3)+','+lo.toFixed(3);   // misma ubicación: se queda la lectura mayor
  if(!vistos.has(id)||vistos.get(id).v<r.mm)vistos.set(id,{la,lo,v:+r.mm});
 }
 return [...vistos.values()];
}
// 30-nov-2026: igual que el modelo (V111ga): inverso de la distancia (mínima 2 km) con las estaciones a <= 100 km más un fondo de peso fijo
// (como una estación a 20 km) con la media gaussiana de 20 km; sin color a más de 50 km de una estación. Antes la distancia mínima de 10 km
// pintaba lluvia sobre estaciones en 0 (Huimanguillo, Teapa el 30-nov).
function valor(P,la,lo){
 let dmin=1e9,gw=0,gv=0;const c=[];
 for(const p of P){const d=km(la,lo,p.la,p.lo);if(d<dmin)dmin=d;if(d<=2*R){c.push([p,d]);const g=Math.exp(-0.5*(d/FONDO)**2);gw+=g;gv+=g*p.v}}
 if(dmin>R||!c.length)return null;
 const w0=1/FONDO**2;let sw=w0,sv=w0*(gw>1e-12?gv/gw:0);
 for(const [p,d] of c){const w=1/Math.max(d,DMIN)**2;sw+=w;sv+=w*p.v}
 return sv/sw;
}
// 1-dic-2026 (Gilberto: "¿se van hasta el mar?"): máscara de tierra del modelo (INEGI CEM 3.0, 0.01°; lagunas encerradas cuentan como tierra).
// El mar y las lagunas abiertas al mar no se colorean, como en el modelo. Fuera de la malla: al poniente de -94.4 es mar al norte de 18.15°;
// al norte de 18.75° (entre -94.4 y -90.9) es mar; el resto (Campeche, Petén, Chiapas) es tierra.
let MASK=null;fetch('data/tierra-mascara.json?v=1').then(r=>r.ok?r.json():null).then(m=>{if(!m)return;const b=atob(m.bits_b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);m.u=u;MASK=m;firma='';pintar()}).catch(()=>{});
function tierra(la,lo){if(!MASK)return true;const [W,S,E,N]=MASK.marco;
 if(lo<W)return la<=18.15;if(la>N)return lo>E;if(lo>E||la<S)return true;
 const i=Math.floor((N-la)/MASK.paso),j=Math.floor((lo-W)/MASK.paso);if(i<0||j<0||i>=MASK.ny||j>=MASK.nx)return true;const k=i*MASK.nx+j;return (MASK.u[k>>3]>>(7-(k&7)))&1}
// 1-dic-2026 (Gilberto): casilla "Estaciones de lluvia": todas las estaciones que entran a las isoyetas como puntos chicos con su lluvia
// (misma ventana que las isoyetas: 24 h o desde las 8:00). Color del punto = escala de las isoyetas; blanco si < 1 mm.
function estaciones(){
 if(capaEst){map.removeLayer(capaEst);capaEst=null}
 if(!EST||modo==='off')return;
 if(!map.getPane('estLluviaPane')){map.createPane('estLluviaPane');map.getPane('estLluviaPane').style.zIndex=480}
 const L_=[],vistos=new Set();
 for(const r of (modo==='d08'?D08:[...(window.LLUVIA_24H_MAPA||[]),...G24()])){
  if(/\(GOES\)$/.test(r.nombre))continue; // 22-dic-2026: las GOES van en su propia capa
  if(GEST&&esAuto(r.nombre))continue; // 24-dic-2026: las automáticas (GOES) del boletín van con rombo en la capa GOES
  const k=norm(r.nombre);if(!Number.isFinite(+r.mm)||r.mm<0||r.mm>450)continue;if(EXCLUIR.some(x=>k===x||k.startsWith(x+' ')))continue;
  const la=+r.p[0],lo=+r.p[1];if(!Number.isFinite(la)||!Number.isFinite(lo))continue;const id=la.toFixed(3)+','+lo.toFixed(3)+k;if(vistos.has(id))continue;vistos.add(id);
  let col='#ffffff';for(const [u,c] of CLASES)if(r.mm>=u)col=c;
  L_.push(L.circleMarker([la,lo],{pane:'estLluviaPane',radius:4.5,color:'#334155',weight:1,fillColor:col,fillOpacity:1})
   .bindTooltip('<b>'+String(r.nombre).replace(/[<>&]/g,'')+'</b>'+(r.fuente?'<br><small>'+String(r.fuente).replace(/[<>&]/g,'')+'</small>':'')+'<br>'+(+r.mm).toFixed(1)+' mm '+(modo==='d08'?'desde las 8:00':'en 24 h'),{direction:'top'}))}
 capaEst=L.layerGroup(L_).addTo(map)}
// 22-dic-2026 (Gilberto, «De acuerdo»): capa aparte «Estaciones GOES»: estaciones de CONAGUA que transmiten por satélite (también de noche),
// rombo morado; muestra lluvia desde las 8:00, 24 h y última hora, y el nivel GOES cuando es más reciente que el boletín. Sin CFE.
// 24-dic-2026 (Gilberto: «todas las GOES deben tener el mismo indicativo»): las estaciones AUTOMÁTICAS del boletín de CONAGUA (** en el boletín) también
// transmiten por GOES: van con el mismo rombo morado en la capa «Estaciones GOES», con su dato del reporte horario de CONAGUA cuando su lluvia no se
// decodifica directo del satélite, y ya no como punto en «Estaciones de lluvia».
const AUTO_GOES=new Set([   // 24-dic-2026 (Gilberto, nota «Estaciones GOES activas verificadas»): SÓLO automáticas del boletín cuya plataforma GOES
 // transmite (recolector del modelo, último mensaje útil <= 48 h al 24-dic 17:17). Sin transmisión reciente (van como punto en «Estaciones de lluvia»):
 // Mezcalapa, Paredón, San Cipriano, Oxiacaque, Tecoluta, La Pigua, El Refugio, Dos Patrias, Los Agaves, Tapilula, Nuevo Xochimilco, Pantelhó, San Julián,
 // La Lagartera, Sunuapa, Comalcalco, Vía Corta, Dos Montes, Los Ídolos, Tres Brazos, Tepetitán, Tenosique, Tasajero, Blasillo, Puente Tonalá, Paraíso y
 // los dos puentes del Viejo Mezcalapa.
 'PEÑITAS','PTE. SOLIDARIDAD','HUIMANGUILLO (INIFAP)','PLATANAR','EL MANGO','MACAYO MARGEN IZQUIERDA','POSTA (PTE. LOS MONOS)','FRANCISCO I. MADERO',
 'SAN PEDRO NICHTACULUM','CHAPULTENANGO','ZACAJITIC','RIO DE JANEIRO','SÁNCHEZ MAGALLANEZ','ZANAPA','PLAYA DE CATAZAJA (EL CUYO)','JONUTA (CIUDAD)',
 'JONUTA 2 (PUENTE)','EMILIANO ZAPATA (CHABLE)','BALANCÁN','BOCA DEL CERRO','RÍO GONZÁLEZ'].map(x=>norm(x)));
const baseNom=n=>String(n).replace(/\s*\(mínimo:.*$/,'');
const esAuto=n=>AUTO_GOES.has(norm(baseNom(n)));
// 24-dic-2026 (Gilberto): el rombo GOES toma el color de la intensidad de la lluvia (misma escala de las isoyetas); borde morado = GOES; gris = sin dato.
const goesIcono=mm=>{let col='#cbd5e1';if(Number.isFinite(+mm)&&mm!==null&&+mm>=0){col='#ffffff';for(const [u,c] of CLASES)if(+mm>=u)col=c;
  // 24-dic-2026 (Gilberto, «de acuerdo con la 2»): desde 50.1 mm el rombo usa la MISMA escala SMN de la gota, para que una estación no salga de dos colores
  const x=+mm;if(x>50)col=x>250?'#6a2ca0':x>150?'#d62828':x>75?'#f28c00':'#f2d600'}
 return L.divIcon({className:'goes-icon',html:'<div style="width:11px;height:11px;transform:rotate(45deg);background:'+col+';border:2px solid #7c3aed;box-shadow:0 0 0 1px #fff"></div>',iconSize:[15,15],iconAnchor:[7,7]})};
function estacionesGoes(){
 if(capaGoes){map.removeLayer(capaGoes);capaGoes=null}
 if(!GEST||!GOESL.length||!window.L)return;
 if(!map.getPane('goesPane')){map.createPane('goesPane');map.getPane('goesPane').style.zIndex=485}
 const hm=t=>new Date(t).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'America/Mexico_City'}),f1=v=>Number.isFinite(+v)&&v!==null?(+v).toFixed(1)+' mm':'s/d';
 const L_=GOESL.map(r=>{const n=(window.GOES_NIVELES?.estaciones||[]).find(x=>norm(x.estacion)===norm(r.est));
  const niv=n&&Number.isFinite(+n.nivel_m)&&Date.now()-Date.parse(n.hora_utc)<3*3600e3?'<br>Nivel: '+(+n.nivel_m).toFixed(2)+' m a las '+hm(Date.parse(n.hora_utc)):'';
    const ic=goesIcono(modo==='d08'?r.d08:r.h24);
  return L.marker([+r.p[0]+0.012,+r.p[1]+0.012],{icon:ic,pane:'goesPane',keyboard:false})
   .bindTooltip('<b>'+String(r.est).replace(/[<>&]/g,'')+' · GOES</b><br><small>Estación vía satélite (NOAA GOES)'+(r.pre?'; escala pre-validada con lluvia satelital (IMERG/GSMaP)':'; lluvia validada contra CONAGUA')+'</small><br>Lluvia desde las 8:00: '+f1(r.d08)+'<br>24 h: '+f1(r.h24)+' · última hora: '+f1(r.h1)+niv+'<br><small>Dato hasta las '+hm(r.t)+'</small>',{direction:'top'})});
  const ya=new Set(GOESL.map(r=>norm(r.est)));
 for(const r of D08){const b=baseNom(r.nombre);if(!esAuto(b)||ya.has(norm(b))||!r.p)continue;ya.add(norm(b));
  const r24=(window.LLUVIA_24H_MAPA||[]).find(x=>norm(baseNom(x.nombre))===norm(b));const ic=goesIcono(modo==='d08'?r.mm:(r24?r24.mm:null));
  L_.push(L.marker([+r.p[0],+r.p[1]],{icon:ic,pane:'goesPane',keyboard:false}).bindTooltip('<b>'+b.replace(/[<>&]/g,'')+' · GOES</b><br><small>Estación automática de CONAGUA (transmite por satélite); dato del reporte horario de CONAGUA'+(r.minimo?' (lectura vieja: mínimo)':'')+'</small><br>Lluvia desde las 8:00: '+f1(r.mm),{direction:'top'}))}
  // 24-dic-2026: las automáticas con coordenada salen siempre con su rombo, aunque hoy no haya dato
 for(const [k,pt] of Object.entries(window.MAP_CONFIG?.stations||{})){if(!esAuto(k)||ya.has(norm(k)))continue;ya.add(norm(k));
  const r24=(window.LLUVIA_24H_MAPA||[]).find(x=>norm(baseNom(x.nombre))===norm(k));const ic=goesIcono(modo!=='d08'&&r24?r24.mm:null);
  L_.push(L.marker([+pt[0],+pt[1]],{icon:ic,pane:'goesPane',keyboard:false}).bindTooltip('<b>'+k.replace(/[<>&]/g,'')+' · GOES</b><br><small>Estación automática de CONAGUA (transmite por satélite)</small><br>Sin lectura de lluvia de hoy en el reporte horario',{direction:'top'}))}
 capaGoes=L.layerGroup(L_).addTo(map)}
function pintar(){
 if(!map||!window.L)return;const P=puntos();
 activo=modo!=='off';const f=JSON.stringify(P.map(p=>[p.la,p.lo,p.v]))+modo;if(f===firma)return;firma=f;
 if(!activo||P.length<3){if(capa){map.removeLayer(capa);capa=null}leyenda();try{estaciones()}catch(e){}try{estacionesGoes()}catch(e){}return}
 const [W,S,E,N]=MARCO,nx=Math.round((E-W)/PASO),ny=Math.round((N-S)/PASO);
 let pint=0;const c=document.createElement('canvas');c.width=nx;c.height=ny;const g=c.getContext('2d'),img=g.createImageData(nx,ny);
 for(let i=0;i<ny;i++){const la=N-(i+.5)*PASO;for(let j=0;j<nx;j++){const lo=W+(j+.5)*PASO,v=tierra(la,lo)?valor(P,la,lo):null;
  if(v===null||v<CLASES[0][0])continue;let col=null;for(const [u,rgb] of COL)if(v>=u)col=rgb;if(!col)continue;
  pint++;const k=4*(i*nx+j);img.data[k]=col[0];img.data[k+1]=col[1];img.data[k+2]=col[2];img.data[k+3]=225}}
 g.putImageData(img,0,0);
 const nueva=L.imageOverlay(c.toDataURL(),[[S,W],[N,E]],{opacity:OP,interactive:false,className:'isoyetas-capa'});
 nueva.addTo(map);if(capa)map.removeLayer(capa);capa=nueva;capa.bringToBack&&capa.bringToBack();
 leyenda(P.length,pint,Math.max(...P.map(p=>p.v)));try{estaciones()}catch(e){}try{estacionesGoes()}catch(e){}
}
function leyenda(n,pint,mx){
 let el=document.getElementById('leyendaIsoyetas');
 if(!el){const c=L.control({position:'bottomleft'});c.onAdd=()=>{const d=L.DomUtil.create('div','iso-leyenda');d.id='leyendaIsoyetas';L.DomEvent.disableClickPropagation(d);return d};c.addTo(map);el=document.getElementById('leyendaIsoyetas')}
 el.style.display=activo&&capa?'':'none';if(!capa)return;
 const hh=d08hora?new Date(d08hora).toLocaleString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit'}):'';
 el.innerHTML='<button type="button" class="ley-min" aria-label="Minimizar" title="Minimizar">–</button><b>Isoyetas · '+(modo==='d08'?'lluvia desde las 8:00'+(hh?' (corte '+hh+')':''):'lluvia 24 h (08:00 a 08:00)')+' (mm)</b><div class="iso-modo" style="display:flex;gap:4px;margin:4px 0">'+[['h24','24 h anteriores'],['d08','Desde las 8:00']].map(([v,t])=>'<button type="button" data-iso="'+v+'" style="flex:1;padding:3px 6px;border-radius:4px;border:1px solid #2b6a8a;font:600 11px sans-serif;cursor:pointer;'+(modo===v?'background:#2b6a8a;color:#fff':'background:#fff;color:#2b6a8a')+'">'+t+'</button>').join('')+'</div><div class="iso-escala">'+
  // 7-dic-2026 (Gilberto: en el celular "se desordenan los valores con los colores"): cada color lleva su propio valor (desde cuántos mm),
  // en una cuadrícula que se acomoda sola al ancho; antes los números iban en otra línea y se mostraban uno sí y uno no.
  '<div class="iso-cuad">'+CLASES.map(([u,c],i)=>'<span title="'+ETIQ[i]+' mm"><i style="background:'+c+'"></i>'+(CLASES[i+1]?u:'>'+u)+'</span>').join('')+'</div>'+
  (pint===0?'<div class="iso-nada">Sin lluvia de 1 mm o más '+(modo==='d08'?'desde las 8:00':'en las últimas 24 h')+' (máximo '+(Number.isFinite(mx)?mx.toFixed(1):'0')+' mm): no hay isoyetas que dibujar.</div>':'')+'</div><details class="iso-det"><summary>'+(n||'')+' estaciones · cómo se calcula</summary><small>Método del Modelo Hidrológico AMH-TAB: inverso de la distancia con fondo suave lejos de las estaciones. Desde 50 mm usa la escala de lluvia del SMN (la misma de las gotas). Aproximación: entre estaciones la lluvia real puede ser distinta.</small></details>';
}
/* Mapas base: Calles (OSM), Satelital (Esri), Relieve (OpenTopoMap), Híbrido (Esri + etiquetas) */
const BASES={
 calles:{t:'Calles',d:'Vista general',mk:()=>null},
 satelital:{t:'Satelital',d:'Imagen aérea',mk:()=>[L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,crossOrigin:true,attribution:'Imágenes &copy; Esri'})]},
 relieve:{t:'Relieve',d:'Topografía',mk:()=>[L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{maxZoom:17,crossOrigin:true,attribution:'&copy; OpenTopoMap (CC-BY-SA)'})]},
 hibrido:{t:'Híbrido',d:'Satelital con nombres',mk:()=>[L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,crossOrigin:true,attribution:'Imágenes &copy; Esri'}),
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,crossOrigin:true})]}};
let baseActual='calles',capasBase=[];
function osm(){let o=null;map.eachLayer(l=>{if(l instanceof L.TileLayer&&/openstreetmap/.test(l._url||''))o=l});return o}
function ponerBase(k){
 if(!BASES[k])return;baseActual=k;capasBase.forEach(l=>map.removeLayer(l));capasBase=[];
 const o=osm();if(o)o.setOpacity(k==='calles'?1:0);
 (BASES[k].mk()||[]).forEach(l=>{l.addTo(map);l.bringToBack();capasBase.push(l)});
 if(o&&k==='calles')o.bringToBack();
 document.querySelectorAll('.base-op').forEach(b=>b.classList.toggle('activa',b.dataset.base===k));
 try{localStorage.setItem('mapaBase',k)}catch(e){}
}
// 30-nov-2026 (Gilberto): control como el del modelo (V111by): transparencia de la lluvia y subcuencas INEGI 1:50,000 encima.
async function subcuencas(){
 if(!SUBC){if(capaSub&&map.hasLayer(capaSub))map.removeLayer(capaSub);return}
 if(!capaSub){const D=await fetch('data/subcuencas-inegi.geojson?v=1').then(r=>r.ok?r.json():null).catch(()=>null);if(!D)return;
  if(!map.getPane('subcPane')){map.createPane('subcPane');map.getPane('subcPane').style.zIndex=470}
  capaSub=L.geoJSON(D,{pane:'subcPane',style:{color:'#1b1b1b',weight:1,opacity:.8,fill:true,fillOpacity:0},
   onEachFeature:(f,l)=>l.bindTooltip(f.properties.n+' ('+f.properties.cve+', '+f.properties.km2.toLocaleString('es-MX')+' km²)',{sticky:true})})}
 if(SUBC&&!map.hasLayer(capaSub))capaSub.addTo(map)}
// 30-nov-2026 (Gilberto): botones en la leyenda para cambiar entre 24 h anteriores y desde las 8:00 (sincroniza el selector Superficie).
document.addEventListener('click',e=>{const b=e.target.closest('.iso-modo button');if(!b)return;e.preventDefault();e.stopPropagation();const v=b.dataset.iso;
 const sup=document.getElementById('superficieSel');if(sup){sup.value=v;sup.dispatchEvent(new Event('change',{bubbles:true}))}
 else{const s=document.getElementById('showIsoyetas');if(s){s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}}},true);
function controles(){
 if(!document.getElementById('opIso')){
  const cc=L.control({position:'bottomleft'});cc.onAdd=()=>{const d=L.DomUtil.create('div','iso-op');d.style.cssText='background:#fff;padding:5px 8px;border-radius:4px;font:12px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.35)';
   d.innerHTML='<label style="display:flex;align-items:center;gap:6px;margin:0">Lluvia <input id="opIso" type="range" min="20" max="100" step="5" value="'+Math.round(OP*100)+'" style="width:110px;padding:0;margin:0"> <span id="opIsoT">'+Math.round(OP*100)+' %</span></label>'+
    '<label style="display:flex;align-items:center;gap:4px;margin:2px 0 0;cursor:pointer"><input id="estIso" type="checkbox" style="width:auto;margin:0;padding:0"'+(EST?' checked':'')+'> Estaciones de lluvia</label>'+'<label style="display:flex;align-items:center;gap:4px;margin:2px 0 0;cursor:pointer"><input id="goesIso" type="checkbox" style="width:auto;margin:0;padding:0"'+(GEST?' checked':'')+'> <span style="display:inline-block;width:8px;height:8px;background:#7c3aed;transform:rotate(45deg)"></span> Estaciones GOES (satélite)</label>'+'<label style="display:flex;align-items:center;gap:4px;margin:2px 0 0;cursor:pointer"><input id="subcIso" type="checkbox" style="width:auto;margin:0;padding:0"'+(SUBC?' checked':'')+'> Subcuencas</label>';
   L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);
   d.querySelector('#opIso').addEventListener('input',e=>{OP=e.target.value/100;d.querySelector('#opIsoT').textContent=e.target.value+' %';if(capa)capa.setOpacity(OP);try{localStorage.setItem('mapaIsoOp',OP)}catch(_){}});
   d.querySelector('#estIso').addEventListener('change',e=>{EST=e.target.checked;try{localStorage.setItem('mapaEstLluvia',EST?'1':'0')}catch(_){}estaciones()});
   d.querySelector('#goesIso').addEventListener('change',e=>{GEST=e.target.checked;try{localStorage.setItem('mapaGoes',GEST?'1':'0')}catch(_){}estacionesGoes()});
   d.querySelector('#subcIso').addEventListener('change',e=>{SUBC=e.target.checked;try{localStorage.setItem('mapaSubc',SUBC?'1':'0')}catch(_){}subcuencas()});return d};
  cc.addTo(map);subcuencas()}
 const ctl=document.querySelector('.controls');
 if(ctl&&!document.getElementById('showIsoyetas')){
  const lb=document.createElement('label');lb.className='forecast-control';lb.innerHTML='Isoyetas <select id="showIsoyetas" aria-label="Isoyetas de lluvia"><option value="h24">24 h</option><option value="d08">Desde las 8:00</option><option value="off">Ocultas</option></select>';
  const ref=document.getElementById('showUpstream')?.closest('label');ref?ref.after(lb):ctl.prepend(lb);
  const sel=lb.querySelector('select');try{const m=localStorage.getItem('mapaIsoyetas');if(m){sel.value=m;modo=m}}catch(e){}
  sel.addEventListener('change',e=>{modo=e.target.value;try{localStorage.setItem('mapaIsoyetas',modo)}catch(_){}firma='';pintar()});
 }
 if(!document.getElementById('basesMapa')){
  const cc=L.control({position:'bottomright'});let b;cc.onAdd=()=>{b=L.DomUtil.create('div','bases-mapa');b.id='basesMapa';L.DomEvent.disableClickPropagation(b);L.DomEvent.disableScrollPropagation(b);return b};cc.addTo(map);
  b.innerHTML='<div class="bases-tit"><b>Mapa base</b><button type="button" class="bases-min" aria-label="Ocultar">–</button></div><div class="bases-grid">'+
   Object.entries(BASES).map(([k,v])=>'<button type="button" class="base-op" data-base="'+k+'"><b>'+v.t+'</b><span>'+v.d+'</span></button>').join('')+'</div>';
  b.querySelectorAll('.base-op').forEach(x=>x.addEventListener('click',()=>ponerBase(x.dataset.base)));
  b.querySelector('.bases-min').addEventListener('click',()=>{b.classList.toggle('min')});
  let k='calles';try{k=localStorage.getItem('mapaBase')||'calles'}catch(e){}
  if(innerWidth<700)b.classList.add('min');
  ponerBase(k);
 }
}
function inicio(){map=window.TONALA_MAP;if(!map||!window.L)return false;controles();pintar();return true}
window.addEventListener('lluvia-24h',()=>{if(!map)inicio();else pintar()});
window.addEventListener('tonala-map-ready',()=>setTimeout(inicio,0));
const t=setInterval(()=>{if(inicio())clearInterval(t)},700);
cargarD08();setInterval(cargarD08,15*60e3);
})();
