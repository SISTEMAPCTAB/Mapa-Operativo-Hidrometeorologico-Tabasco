/* Isotermas: temperatura actual y sensación térmica (29-nov-2026, portal AMH).
 * Método del Modelo Hidrológico AMH-TAB (V111aj): cada WeatherLink vigente (< 2 h) se lleva a nivel del mar con 6.5 °C/km,
 * se interpola por inverso de la distancia al cuadrado (<= 60 km) y se regresa a la altitud de cada celda (CEM 3.0 de INEGI, 0.01°).
 * Sensación térmica = índice de calor NOAA con la humedad interpolada. Sólo una superficie a la vez: al elegir isotermas se ocultan las isoyetas. */
(()=>{'use strict';
const PASO=0.02,R=60,GRAD=0.0065;
const TEMP=[[-99,'#313695'],[18,'#2c7bb6'],[22,'#abd9e9'],[26,'#ffffbf'],[30,'#fdae61'],[34,'#f46d43'],[38,'#d73027']];
const CALOR=[[-99,'#cfe8f3'],[26.7,'#ffffb2'],[32.2,'#fecc5c'],[39.4,'#fd8d3c'],[51.7,'#e31a1c']];
const NOM_CALOR=['Sin riesgo por calor','Precaución','Precaución extrema','Peligro','Peligro extremo'];
const km=(a,b,c,d)=>{const kx=111.32*Math.cos((a+c)/2*Math.PI/180);return Math.hypot((b-d)*kx,(a-c)*110.57)};
let map=null,capa=null,modo='off',DEM=null,EST=[],hora=null,firma='';
function hi(tc,rh){const t=tc*9/5+32;if(t<80||rh<40)return tc;let h=-42.379+2.04901523*t+10.14333127*rh-.22475541*t*rh-.00683783*t*t-.05481717*rh*rh+.00122874*t*t*rh+.00085282*t*rh*rh-.00000199*t*t*rh*rh;
 if(rh<13&&t<=112)h-=((13-rh)/4)*Math.sqrt((17-Math.abs(t-95))/17);if(rh>85&&t<=87)h+=((rh-85)/10)*((87-t)/5);return (h-32)*5/9}
function dem(){if(DEM)return Promise.resolve(DEM);return new Promise(ok=>{const s=document.createElement('script');s.src='data/elevacion_malla_v111aj.js?v=1';
 s.onload=()=>{const D=window.ELEVACION_V111AJ;if(D){const b=atob(D.z_b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);D.z=new Int16Array(u.buffer);DEM=D}ok(DEM)};s.onerror=()=>ok(null);document.head.appendChild(s)})}
function cota(la,lo){if(!DEM)return 20;const [W,S,E,N]=DEM.marco,i=Math.floor((N-la)/DEM.paso),j=Math.floor((lo-W)/DEM.paso);if(i<0||j<0||i>=DEM.ny||j>=DEM.nx)return null;const z=DEM.z[i*DEM.nx+j];return z>=0?z:null}
async function cargar(){
 const U=window.MAP_CONFIG?.urls||{},J=u=>u?fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null):null;
 const [w,x]=await Promise.all([J(U.weather),J(U.weatherExtra)]);const vistos=new Set(),P=[];let ult=0;
 for(const s of [...(w?.stations||[]),...(x?.stations||[])]){const q=String(s?.quality||'').toLowerCase(),age=Number(s?.age_seconds),la=+s.latitude,lo=+s.longitude,t=((+s.temperature_f)-32)*5/9,rh=+s.humidity_pct;
  if(!Number.isFinite(la)||!Number.isFinite(lo)||!(age>=0&&age<=7200)||q.includes('rezagado')||q.includes('heredado')||vistos.has(s.nombre)||!(t>0&&t<50))continue;
  vistos.add(s.nombre);P.push({la,lo,t,rh:rh>0&&rh<=100?rh:null});const tt=Date.parse(s.observed_utc||'');if(tt>ult)ult=tt}
 EST=P;hora=ult||null;firma='';pintar();
}
function idw(P,la,lo,f){let sw=0,sv=0,dmin=1e9;for(const p of P){const v=f(p);if(v===null)continue;const d=km(la,lo,p.la,p.lo);if(d<dmin)dmin=d;if(d>R*2)continue;const w=1/Math.max(d,.5)**2;sw+=w;sv+=w*v}return dmin<=R&&sw>0?sv/sw:null}
function pintar(){
 if(!map||!window.L)return;const f=modo+JSON.stringify(EST.map(p=>[p.la,p.lo,p.t]))+!!DEM;if(f===firma)return;firma=f;
 if(capa){map.removeLayer(capa);capa=null}
 if(modo==='off'||EST.length<3||!DEM){leyenda(0);return}
 const [W,S,E,N]=DEM.marco,nx=Math.round((E-W)/PASO),ny=Math.round((N-S)/PASO);
 const c=document.createElement('canvas');c.width=nx;c.height=ny;const g=c.getContext('2d'),img=g.createImageData(nx,ny);const cl=modo==='calor'?CALOR:TEMP;let n=0;
 for(let i=0;i<ny;i++){const la=N-(i+.5)*PASO;for(let j=0;j<nx;j++){const lo=W+(j+.5)*PASO,z=cota(la,lo);if(z===null)continue;
  let v=idw(EST,la,lo,p=>p.t+GRAD*cota(p.la,p.lo)??0);if(v===null)continue;v-=GRAD*z;
  if(modo==='calor'){const rh=idw(EST,la,lo,p=>p.rh);if(rh===null)continue;v=hi(v,rh)}
  let col=null;for(const [u,h] of cl)if(v>=u)col=h;if(!col)continue;if(modo!=='calor'||v>=26.7)n++;const k=4*(i*nx+j);
  img.data[k]=parseInt(col.slice(1,3),16);img.data[k+1]=parseInt(col.slice(3,5),16);img.data[k+2]=parseInt(col.slice(5,7),16);img.data[k+3]=135}}
 g.putImageData(img,0,0);capa=L.imageOverlay(c.toDataURL(),[[S,W],[N,E]],{opacity:(window.MAPA_OP??.9)*.89,interactive:false}).addTo(map);leyenda(n);
}
function leyenda(n){
 let el=document.getElementById('leyendaIsotermas');
 if(!el&&map){const c=L.control({position:'bottomleft'});c.onAdd=()=>{const d=L.DomUtil.create('div','iso-leyenda');d.id='leyendaIsotermas';L.DomEvent.disableClickPropagation(d);return d};c.addTo(map);el=document.getElementById('leyendaIsotermas')}
 if(!el)return;el.style.display=modo!=='off'&&capa?'':'none';if(!capa)return;
 const hh=hora?new Date(hora).toLocaleString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit'}):'';
 const cl=modo==='calor'?CALOR:TEMP;
 el.innerHTML='<button type="button" class="ley-min" aria-label="Minimizar" title="Minimizar">–</button><b>Isotermas · '+(modo==='calor'?'sensación térmica':'temperatura actual')+' (°C)'+(hh?' · '+hh:'')+'</b><div class="iso-escala">'+
  cl.map(([u,c],k)=>'<span><i style="background:'+c+'"></i>'+(modo==='calor'?(u<=-50?NOM_CALOR[k]+' (<26.7)':NOM_CALOR[k]+' ≥'+u):(u<=-50?'<'+cl[k+1][0]:'≥'+u))+'</span>').join('')+
  '</div>'+(n===0&&modo==='calor'?'<div class="iso-nada">Ninguna zona en nivel de precaución por calor; la sensación térmica está por debajo de 26.7 °C (en azul claro). El índice de calor NOAA sólo aplica desde 26.7 °C.</div>':'')+'<details class="iso-det"><summary>'+EST.length+' estaciones · cómo se calcula</summary><small>WeatherLink vigentes (< 2 h), corregida por altitud (6.5 °C/km, CEM INEGI); sin color a más de 60 km de una estación'+(modo==='calor'?'; índice de calor NOAA':'')+'.</small></details>';
}
function controles(){
 const ctl=document.querySelector('.controls');if(!ctl||document.getElementById('showIsotermas'))return;
 const lb=document.createElement('label');lb.className='forecast-control';
 lb.innerHTML='Isotermas <select id="showIsotermas" aria-label="Isotermas"><option value="off">Ocultas</option><option value="temp">Temperatura actual</option><option value="calor">Sensación térmica</option></select>';
 const ref=document.getElementById('showIsoyetas')?.closest('label');ref?ref.after(lb):ctl.appendChild(lb);
 const sel=lb.querySelector('select');
 const poner=v=>{modo=v;sel.value=v;if(v!=='off'){const iy=document.getElementById('showIsoyetas');if(iy&&iy.value!=='off'){iy.value='off';iy.dispatchEvent(new Event('change'))}}firma='';(v==='off'?Promise.resolve():dem()).then(pintar)};
 sel.addEventListener('change',e=>poner(e.target.value));
 document.addEventListener('change',e=>{if(e.target?.id==='showIsoyetas'&&e.target.value!=='off'&&modo!=='off')poner('off')});
 const q=new URLSearchParams(location.search).get('isotermas');if(q==='temp'||q==='calor')setTimeout(()=>poner(q),300);
}
function inicio(){map=window.TONALA_MAP;if(!map||!window.L||!document.getElementById('showIsoyetas'))return false;controles();return true}
const t=setInterval(()=>{if(inicio())clearInterval(t)},800);
cargar();setInterval(cargar,15*60e3);
})();

// 24-dic-2026 (Gilberto: «la transparencia debe funcionar con cualquier capa activa»)
window.addEventListener('mapa-opacidad',()=>{try{if(capa)capa.setOpacity((window.MAPA_OP??.9)*.89)}catch(e){}});
