/* 25-dic-2026 (Gilberto: «ver cuáles sacamos y ponemos fuera del mapa ... para que no se vea tan saturado»).
 * 1) Barra arriba del mapa con los paneles que flotaban encima (lluvia pronosticada por cuenca, mapa base, capas %).
 * 2) Escalas de isoyetas/isotermas debajo del mapa. 3) Franja de resumen: lluvia máxima de hoy, río más cerca de su NAMO,
 * oleaje máximo 72 h y racha máxima registrada. 4) Botón de pantalla completa. */
(()=>{'use strict';
const B=(window.MAP_CONFIG?.sourceBase||'/Agente-Hidrometeorologico-Cloud')+'/data/';
const J=u=>fetch(B+u+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RIO={'Oxolotán':'río Oxolotán','Tapijulapa':'río Tacotalpa (Tapijulapa)','Teapa':'río Teapa','Puyacatengo':'río Puyacatengo','Pueblo Nuevo':'río La Sierra (Pueblo Nuevo)',
 'San Joaquín':'río Pichucalco (San Joaquín)','Gaviotas':'río Grijalva (Gaviotas)','El Muelle':'río Grijalva (El Muelle)','Macuspana':'río Puxcatán (Macuspana)','Salto de Agua':'río Tulijá (Salto de Agua)',
 'Boca del Cerro':'río Usumacinta (Boca del Cerro)','Samaria':'río Samaria','González':'río Carrizal (González)','San Pedro':'río San Pedro'};
const NO_PUB=/balanc|chabl|zapata|jonuta|palizada|candelaria/i;   // no se anuncian (CLAUDE.md 22-dic)
function init(){const mapEl=document.getElementById('map');if(!mapEl||document.getElementById('barraMapa'))return;
 const st=document.createElement('style');st.textContent=`#resumenMapa{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin:6px 0}
 #resumenMapa div{background:#fff;border:1px solid #d8e1ec;border-radius:8px;padding:6px 8px;font:12px/1.3 "Helvetica Neue",Arial,sans-serif;color:#173a66}
 #resumenMapa b{display:block;font-size:15px}#barraMapa{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start;margin:6px 0}
 #barraMapa>*{position:static!important;margin:0!important;box-shadow:none!important;border:1px solid #d8e1ec}#leyendasFuera>*{position:static!important;margin:6px 0!important;box-shadow:none!important}
 body.mapa-completo #map{position:fixed!important;inset:0;width:100vw!important;height:100vh!important;z-index:9000}#btnCompleto{position:absolute;right:10px;top:10px;z-index:9001;background:#fff;border:1px solid #888;border-radius:6px;padding:4px 8px;font:13px Arial;cursor:pointer}
 body.mapa-completo #btnCompleto{position:fixed}
 section.controls{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px!important;padding:10px 12px!important}
 section.controls label:has(input[type=checkbox]){display:inline-flex;align-items:center;gap:5px;padding:5px 10px;margin:0 6px 6px 0;border:1px solid #c9d6e6;border-radius:999px;background:#f4f8fc;font-weight:600;font-size:.88rem;cursor:pointer}
 section.controls label:has(input[type=checkbox]:checked){background:#173a66;color:#fff;border-color:#173a66}
 section.controls label:has(input[type=checkbox]) input{accent-color:#fff;width:14px;height:14px;margin:0}
 section.controls select{padding:4px 8px;border-radius:8px;border:1px solid #c9d6e6;font-size:.88rem}
 section.controls label:has(select){flex-basis:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.9rem}
 section.controls>button,section.controls #botonesMapa{flex-basis:100%}
 #botonesMapa button{padding:6px 10px!important;font-size:.85rem!important;border-radius:8px!important}`;document.head.appendChild(st);
 const res=document.createElement('div');res.id='resumenMapa';const bar=document.createElement('div');bar.id='barraMapa';const ley=document.createElement('div');ley.id='leyendasFuera';
 const ctl=document.querySelector('section.controls');if(ctl)ctl.parentNode.insertBefore(res,ctl);else mapEl.parentNode.insertBefore(res,mapEl);   // 25-dic (Gilberto): el resumen va ARRIBA de los controlesmapEl.parentNode.insertBefore(bar,mapEl);mapEl.parentNode.insertBefore(ley,mapEl.nextSibling);
 const bt=document.createElement('button');bt.id='btnCompleto';bt.textContent='⛶ Pantalla completa';bt.onclick=()=>{document.body.classList.toggle('mapa-completo');bt.textContent=document.body.classList.contains('mapa-completo')?'✕ Salir':'⛶ Pantalla completa';setTimeout(()=>window.dispatchEvent(new Event('resize')),150)};
 mapEl.style.position=mapEl.style.position||'relative';mapEl.appendChild(bt);
 const mover=()=>{for(const s of ['#leyendaCuencasModelo','#basesMapa','.iso-op'])document.querySelectorAll('#map '+s).forEach(e=>bar.appendChild(e));
  for(const s of ['#leyendaIsoyetas','#leyendaIsotermas'])document.querySelectorAll('#map '+s).forEach(e=>ley.appendChild(e))};
 new MutationObserver(mover).observe(mapEl,{childList:true,subtree:true});mover();resumen();setInterval(resumen,10*60e3);
 // 4) «Volver al área» y «Copiar mapa» en una sola línea
 const fila=document.createElement('div');fila.id='botonesMapa';fila.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
 const unir=()=>{const c=document.getElementById('copiarMapa'),r=[...document.querySelectorAll('button')].find(x=>/Volver al área/.test(x.textContent));
  if(c&&r&&c.parentNode!==fila){(r.parentNode||mapEl.parentNode).insertBefore(fila,r);fila.append(r,c);[r,c].forEach(x=>{x.style.flex='1';x.style.width='auto';x.style.margin='0'})}};
 setTimeout(unir,1500);setTimeout(unir,5000);
 // 8) gotas encimadas: a menos de 22 px se muestra la de más lluvia con el número de estaciones; al acercar se separan
 const agrupar=()=>{const m=window.TONALA_MAP;if(!m||!window.__capasGota)return;const ms=[];
  for(const cg of window.__capasGota)cg.eachLayer(x=>{if(x.options&&x.options.mmGota!=null){x.setOpacity(1);const e=x.getElement&&x.getElement();if(e)e.querySelector('.gota-n')?.remove();ms.push(x)}});
  ms.sort((a,b)=>b.options.mmGota-a.options.mmGota);const kept=[];
  for(const x of ms){const pt=m.latLngToLayerPoint(x.getLatLng());const k=kept.find(o=>o.pt.distanceTo(pt)<22);if(k){k.n++;x.setOpacity(0)}else kept.push({x,pt,n:1})}
  for(const k of kept)if(k.n>1){const e=k.x.getElement&&k.x.getElement();if(e){const b=document.createElement('span');b.className='gota-n';b.textContent=k.n;
   b.style.cssText='position:absolute;top:-8px;right:-10px;background:#173a66;color:#fff;border-radius:9px;font:700 10px Arial;padding:1px 5px';e.style.overflow='visible';e.appendChild(b)}}};
 const enganchar=()=>{const m=window.TONALA_MAP;if(!m)return setTimeout(enganchar,1000);m.on('zoomend moveend layeradd',()=>setTimeout(agrupar,50));setTimeout(agrupar,2000)};enganchar()}
async function resumen(){const [g,w,x,mt,lv,ol,rf]=await Promise.all([J('goes_conagua/lluvia.json'),J('weatherlink/latest.json'),J('weatherlink/extra_latest.json'),J('viento/metar.json'),
  J('niveles/Ultimo_Corte/ultimo_resumen.json'),J('oleaje/latest.json'),J('oleaje/referencias.json')]);const out=[];
 // lluvia máxima de hoy desde las 08:00 (GOES y WeatherLink en tiempo real)
 let ll=null;for(const e of g?.estaciones||[])if(Number.isFinite(+e.lluvia_desde_08_mm)&&(!ll||+e.lluvia_desde_08_mm>ll[1]))ll=[e.estacion+' (GOES)',+e.lluvia_desde_08_mm];
 const ws=[...(w?.stations||[]),...(x?.stations||[])];for(const s of ws){const v=+(s.accumulations_mm||{}).d08;if(Number.isFinite(v)&&!(+s.age_seconds>7200)&&+s.longitude>=-94.6&&+s.longitude<=-91&&+s.latitude>=16.5&&(!ll||v>ll[1]))ll=[s.nombre,v]}   // sólo Tabasco y norte de Chiapas
 out.push(['Lluvia máxima hoy (desde 08:00)',ll?ll[1].toFixed(1)+' mm':'s/d',ll?ll[0]:'']);
 // río más cerca de su NAMO
 let rv=null;for(const r of (Array.isArray(lv)?lv:[]))if(Number.isFinite(+r.distancia_namo)&&!NO_PUB.test(r.estacion)&&(!rv||+r.distancia_namo>+rv.distancia_namo))rv=r;
 out.push(['Río más cerca de su NAMO',rv?(rv.distancia_namo>=0?'+':'')+(+rv.distancia_namo).toFixed(2)+' m':'s/d',rv?(RIO[rv.estacion]||rv.estacion)+' · '+(+rv.ultimo_nivel).toFixed(2)+' m':'']);
 // oleaje máximo 72 h
 let om=null;const R=rf?Object.values(rf)[0]||{}:{};for(const [n,p] of Object.entries(ol?.tramos||{}))if(p.max72&&(!om||p.max72.Hs>om[1]))om=[n,p.max72.Hs,R[n]?.Hs_max];
 out.push(['Oleaje máximo 72 h',om?om[1].toFixed(1)+' m':'s/d',om?om[0]+(om[2]?' · '+Math.round(100*om[1]/om[2])+' % del FF2':''):'']);
 // racha máxima registrada en las últimas 2 h (WeatherLink y aeropuertos)
 let ra=null;for(const s of [...ws,...(mt?.stations||[])]){const age=s.observed_utc?(Date.now()-Date.parse(s.observed_utc))/1000:+s.age_seconds;const v=+s.wind_gust_mph||+s.wind_mph;
  if(Number.isFinite(v)&&age<=7200&&(!ra||v>ra[1]))ra=[s.nombre,v]}
 out.push(['Racha máxima registrada (2 h)',ra?(ra[1]*1.609).toFixed(0)+' km/h':'s/d',ra?ra[0]:'']);
 const el=document.getElementById('resumenMapa');if(el)el.innerHTML=out.map(o=>'<div>'+esc(o[0])+'<b>'+esc(o[1])+'</b><small>'+esc(o[2])+'</small></div>').join('')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,500));else setTimeout(init,500);
})();
