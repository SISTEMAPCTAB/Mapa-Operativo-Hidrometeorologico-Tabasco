/* Isoyetas de lluvia 24 h y mapas base (29-nov-2026, portal AMH).
 * Método del Modelo Grijalva-Usumacinta-Tonalá (V111ex): inverso de la distancia al cuadrado con las estaciones a <= 60 km
 * (distancia mínima 10 km), y lejos de las estaciones (> 30 km de la más cercana) un fondo suave gaussiano de 40 km.
 * Usa las mismas lecturas de 24 h que las gotas del mapa (CONAGUA horario y boletín, OCFS, SIH, WeatherLink, INSIVUMEH).
 * Clases del modelo (ISO_V110y). Estaciones que reportan 0 todos los días (falta de dato) se excluyen (EXCLUIR_LLUVIA_V111bz). */
(()=>{'use strict';
const MARCO=[-94.4,16.6,-90.9,18.75],PASO=0.02,R=30,DMIN=10,FONDO=40;
const CLASES=[[5,'#c6e9f7'],[20,'#6fc3ea'],[50,'#2b83ba'],[100,'#fdae61'],[150,'#e8590c'],[250,'#a50f15']];
const EXCLUIR=['mezcalapa','paredon','reforma','dos patrias','tapilula','comalcalco','dos montes','tres brazos','tepetitan','tenosique','blasillo','tulipan','playa de catazaja','paraiso','acala','igeofisica-m2','yaxha'];
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s*\([^)]*\)/g,'').trim();
const km=(a,b,c,d)=>{const kx=111.32*Math.cos((a+c)/2*Math.PI/180);return Math.hypot((b-d)*kx,(a-c)*110.57)};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const COL=CLASES.map(([u,c])=>[u,hex(c)]);
let capa=null,firma='',activo=true,map=null;

function puntos(){
 const vistos=new Map();
 for(const r of window.LLUVIA_24H_MAPA||[]){
  const k=norm(r.nombre);if(!Number.isFinite(+r.mm)||r.mm<0||r.mm>450)continue;
  if(EXCLUIR.some(x=>k===x||k.startsWith(x+' ')))continue;
  const la=+r.p[0],lo=+r.p[1];if(!Number.isFinite(la)||!Number.isFinite(lo))continue;
  const id=la.toFixed(3)+','+lo.toFixed(3);   // misma ubicación: se queda la lectura mayor
  if(!vistos.has(id)||vistos.get(id).v<r.mm)vistos.set(id,{la,lo,v:+r.mm});
 }
 return [...vistos.values()];
}
function valor(P,la,lo){
 let sw=0,sv=0,gw=0,gv=0,dmin=1e9;
 for(const p of P){const d=km(la,lo,p.la,p.lo);if(d<dmin)dmin=d;
  const g=Math.exp(-((d/FONDO)**2)/2);gw+=g;gv+=g*p.v;
  if(d<=2*R){const w=1/Math.max(d,DMIN)**2;sw+=w;sv+=w*p.v}}
 if(dmin>3*R)return null;                       // demasiado lejos de cualquier estación: sin isoyeta
 const fondo=gw>1e-9?gv/gw:0;
 if(dmin<=R&&sw>0)return sv/sw;
 const t=Math.min(1,(dmin-R)/R);                // transición suave hacia el fondo
 return sw>0?(1-t)*(sv/sw)+t*fondo:fondo;
}
function pintar(){
 if(!map||!window.L)return;const P=puntos();
 const f=JSON.stringify(P.map(p=>[p.la,p.lo,p.v]))+activo;if(f===firma)return;firma=f;
 if(!activo||P.length<3){if(capa){map.removeLayer(capa);capa=null}leyenda();return}
 const [W,S,E,N]=MARCO,nx=Math.round((E-W)/PASO),ny=Math.round((N-S)/PASO);
 let pint=0;const c=document.createElement('canvas');c.width=nx;c.height=ny;const g=c.getContext('2d'),img=g.createImageData(nx,ny);
 for(let i=0;i<ny;i++){const la=N-(i+.5)*PASO;for(let j=0;j<nx;j++){const lo=W+(j+.5)*PASO,v=valor(P,la,lo);
  if(v===null||v<CLASES[0][0])continue;let col=null;for(const [u,rgb] of COL)if(v>=u)col=rgb;if(!col)continue;
  pint++;const k=4*(i*nx+j);img.data[k]=col[0];img.data[k+1]=col[1];img.data[k+2]=col[2];img.data[k+3]=150}}
 g.putImageData(img,0,0);
 const nueva=L.imageOverlay(c.toDataURL(),[[S,W],[N,E]],{opacity:.85,interactive:false,className:'isoyetas-capa'});
 nueva.addTo(map);if(capa)map.removeLayer(capa);capa=nueva;capa.bringToBack&&capa.bringToBack();
 leyenda(P.length,pint,Math.max(...P.map(p=>p.v)));
}
function leyenda(n,pint,mx){
 let el=document.getElementById('leyendaIsoyetas');
 if(!el){const c=L.control({position:'bottomleft'});c.onAdd=()=>{const d=L.DomUtil.create('div','iso-leyenda');d.id='leyendaIsoyetas';L.DomEvent.disableClickPropagation(d);return d};c.addTo(map);el=document.getElementById('leyendaIsoyetas')}
 el.style.display=activo&&capa?'':'none';if(!capa)return;
 el.innerHTML='<b>Isoyetas · lluvia 24 h (mm)</b><div class="iso-escala">'+CLASES.map(([u,c],i)=>'<span><i style="background:'+c+'"></i>'+u+(CLASES[i+1]?'–'+CLASES[i+1][0]:'+')+'</span>').join('')+
  (pint===0?'<div class="iso-nada">Sin lluvia de 5 mm o más en las últimas 24 h (máximo '+(Number.isFinite(mx)?mx.toFixed(1):'0')+' mm): no hay isoyetas que dibujar.</div>':'')+'</div><small>'+(n||'')+' estaciones · método del Modelo Rubio/Segovia/AMH (inverso de la distancia; fondo suave lejos de estaciones). Aproximación: entre estaciones la lluvia real puede ser distinta.</small>';
}
/* Mapas base: Calles (OSM), Satelital (Esri), Relieve (OpenTopoMap), Híbrido (Esri + etiquetas) */
const BASES={
 calles:{t:'Calles',d:'Vista general',mk:()=>null},
 satelital:{t:'Satelital',d:'Imagen aérea',mk:()=>[L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Imágenes &copy; Esri'})]},
 relieve:{t:'Relieve',d:'Topografía',mk:()=>[L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{maxZoom:17,attribution:'&copy; OpenTopoMap (CC-BY-SA)'})]},
 hibrido:{t:'Híbrido',d:'Satelital con nombres',mk:()=>[L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Imágenes &copy; Esri'}),
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:18})]}};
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
function controles(){
 const ctl=document.querySelector('.controls');
 if(ctl&&!document.getElementById('showIsoyetas')){
  const lb=document.createElement('label');lb.innerHTML='<input type="checkbox" id="showIsoyetas" checked> Isoyetas 24 h';
  const ref=document.getElementById('showUpstream')?.closest('label');ref?ref.after(lb):ctl.prepend(lb);
  lb.querySelector('input').addEventListener('change',e=>{activo=e.target.checked;firma='';pintar()});
 }
 if(!document.getElementById('basesMapa')){
  const cc=L.control({position:'bottomright'});let b;cc.onAdd=()=>{b=L.DomUtil.create('div','bases-mapa');b.id='basesMapa';L.DomEvent.disableClickPropagation(b);L.DomEvent.disableScrollPropagation(b);return b};cc.addTo(map);
  b.innerHTML='<div class="bases-tit"><b>Mapa base</b><button type="button" class="bases-min" aria-label="Ocultar">–</button></div><div class="bases-grid">'+
   Object.entries(BASES).map(([k,v])=>'<button type="button" class="base-op" data-base="'+k+'"><b>'+v.t+'</b><span>'+v.d+'</span></button>').join('')+'</div>';
  b.querySelectorAll('.base-op').forEach(x=>x.addEventListener('click',()=>ponerBase(x.dataset.base)));
  b.querySelector('.bases-min').addEventListener('click',()=>{b.classList.toggle('min')});
  let k='calles';try{k=localStorage.getItem('mapaBase')||'calles'}catch(e){}
  ponerBase(k);
 }
}
function inicio(){map=window.TONALA_MAP;if(!map||!window.L)return false;controles();pintar();return true}
window.addEventListener('lluvia-24h',()=>{if(!map)inicio();else pintar()});
window.addEventListener('tonala-map-ready',()=>setTimeout(inicio,0));
const t=setInterval(()=>{if(inicio())clearInterval(t)},700);
})();
