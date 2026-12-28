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
 body.mapa-completo #map{position:fixed!important;inset:0;width:100vw!important;height:100vh!important;z-index:9000}#btnCompleto{position:absolute;left:10px;top:84px;z-index:1000;width:34px;height:34px;background:#fff;border:2px solid rgba(0,0,0,.2);border-radius:4px;padding:0;font:18px Arial;line-height:30px;cursor:pointer;color:#173a66}
 body.mapa-completo #btnCompleto{position:fixed}
 section.controls{display:block!important;padding:10px 12px!important}
 .ctl-capas{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding-bottom:8px;border-bottom:1px solid #edf1f6}
 .ctl-sel{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 0}
 section.controls .ctl-capas label{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 2px!important;margin:0!important;min-height:0!important;height:auto!important;border:0;border-radius:8px;background:transparent;color:#9aa7b6;font:500 .68rem Arial;line-height:1.1;text-align:center;cursor:pointer;opacity:.75}
 section.controls .ctl-capas label input{position:absolute;opacity:0;width:1px;height:1px}
 section.controls .ctl-capas label::before{font-size:17px;line-height:20px;filter:grayscale(1);opacity:.55}
 section.controls .ctl-capas label:has(#showLevels)::before{content:'▲';color:#2e7d32}
 section.controls .ctl-capas label:has(#showRain)::before{content:'💧'}
 section.controls .ctl-capas label:has(#showUpstream)::before{content:'⬆';color:#1f6fd1}
 section.controls .ctl-capas label:has(#showOleaje)::before{content:'🌊'}
 section.controls .ctl-capas label:has(#showViento)::before{content:'➤';color:#455a64}
 section.controls .ctl-capas label:has(input:checked){background:#eef4fb;color:#173a66;font-weight:700;opacity:1}
 section.controls .ctl-capas label:has(input:checked)::before{filter:none;opacity:1}
 .ctl-sel label{display:flex!important;flex-direction:column;align-items:stretch!important;gap:3px;min-height:0!important;margin:0!important;font:600 .72rem Arial;color:#6b7c90;text-transform:uppercase;letter-spacing:.04em}
 .ctl-sel select{width:100%;max-width:none;padding:4px 6px;border-radius:6px;border:1px solid #d3dce8;font:500 .82rem Arial;color:#173a66;background:#fff;text-transform:none}
 section.controls>button,section.controls #botonesMapa{flex-basis:100%}
 #botonesMapa button{padding:4px 8px!important;font-size:.78rem!important;border-radius:6px!important;min-height:0!important}`;document.head.appendChild(st);
 const res=document.createElement('div');res.id='resumenMapa';const bar=document.createElement('div');bar.id='barraMapa';const ley=document.createElement('div');ley.id='leyendasFuera';
 const ctl=document.querySelector('section.controls');if(ctl)ctl.parentNode.insertBefore(res,ctl);else mapEl.parentNode.insertBefore(res,mapEl);   // 25-dic (Gilberto): el resumen va ARRIBA de los controlesmapEl.parentNode.insertBefore(bar,mapEl);mapEl.parentNode.insertBefore(ley,mapEl.nextSibling);
 const bt=document.createElement('button');bt.id='btnCompleto';bt.textContent='⛶';bt.title='Pantalla completa';bt.setAttribute('aria-label','Pantalla completa');bt.onclick=()=>{document.body.classList.toggle('mapa-completo');const on=document.body.classList.contains('mapa-completo');bt.textContent=on?'✕':'⛶';bt.title=on?'Salir de pantalla completa':'Pantalla completa';setTimeout(()=>window.dispatchEvent(new Event('resize')),150)};
 mapEl.style.position=mapEl.style.position||'relative';mapEl.appendChild(bt);
 const mover=()=>{for(const s of ['#basesMapa'])document.querySelectorAll('#map '+s).forEach(e=>bar.appendChild(e));
  /* 25-dic (Gilberto): la escala de isoyetas e isotermas se queda DENTRO del mapa (es minimizable) */};
 new MutationObserver(mover).observe(mapEl,{childList:true,subtree:true});mover();resumen();setInterval(resumen,10*60e3);
 // 4) «Volver al área» y «Copiar mapa» en una sola línea
 const fila=document.createElement('div');fila.id='botonesMapa';fila.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
 const unir=()=>{const c=document.getElementById('copiarMapa'),r=[...document.querySelectorAll('button')].find(x=>/Volver al área/.test(x.textContent));
  if(c&&r&&c.parentNode!==fila){(r.parentNode||mapEl.parentNode).insertBefore(fila,r);fila.append(r,c);[r,c].forEach(x=>{x.style.flex='1';x.style.width='auto';x.style.margin='0'})}};
 setTimeout(unir,1500);setTimeout(unir,5000);
 // 25-dic (Gilberto: «visualmente desordenado»): controles en tres renglones ordenados: Capas (píldoras) · Superficie y Pronóstico (dos columnas) · botones
 const ordenar=()=>{const c=document.querySelector('section.controls');if(!c)return;
  let cap=c.querySelector('.ctl-capas'),sel=c.querySelector('.ctl-sel');
  if(!cap){cap=document.createElement('div');cap.className='ctl-capas';c.prepend(cap)}
  if(!sel){sel=document.createElement('div');sel.className='ctl-sel';cap.after(sel)}
  c.querySelectorAll(':scope > label').forEach(l=>{(l.querySelector('select')?sel:cap).appendChild(l)});
  const f=document.getElementById('botonesMapa');if(f&&f.parentNode===c)c.appendChild(f)};
 setInterval(ordenar,1500);ordenar();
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
 // 25-dic (Gilberto): siempre con referencia geográfica de la estación (catálogo de ubicaciones del Agente)
 const UB=(await J('catalogos/ubicacion_estaciones_lluvia.json'))?.estaciones||{};
 const kk=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(goes\)|\(metar\)/g,'').replace(/[^a-z0-9]/g,'');
 const geo=n=>{if(/aeropuerto/i.test(n))return '';const k=kk(n);const e=UB[k]||UB[k.replace(/pcivilchiapas$/,'')]||Object.values(UB).find(x=>kk(x.nombre)===k);return e&&e.texto?' · '+e.texto:''};
 // lluvia máxima de hoy desde las 08:00 (GOES y WeatherLink en tiempo real)
 let ll=null;for(const e of g?.estaciones||[])if(Number.isFinite(+e.lluvia_desde_08_mm)&&(!ll||+e.lluvia_desde_08_mm>ll[1]))ll=[e.estacion+' (GOES)',+e.lluvia_desde_08_mm];
 const ws=[...(w?.stations||[]),...(x?.stations||[])];for(const s of ws){const v=+(s.accumulations_mm||{}).d08;if(Number.isFinite(v)&&!(+s.age_seconds>7200)&&+s.longitude>=-94.6&&+s.longitude<=-91&&+s.latitude>=16.5&&(!ll||v>ll[1]))ll=[s.nombre,v]}   // sólo Tabasco y norte de Chiapas
 out.push(['Lluvia máxima hoy (desde 08:00)',ll?ll[1].toFixed(1)+' mm':'s/d',ll?ll[0]+geo(ll[0]):'']);
 // río más cerca de su NAMO
 let rv=null;for(const r of (Array.isArray(lv)?lv:[]))if(r.distancia_namo!=null&&r.distancia_namo!==''&&Number.isFinite(+r.distancia_namo)&&!NO_PUB.test(r.estacion)&&(!rv||+r.distancia_namo>+rv.distancia_namo))rv=r;
 out.push(['Río más cerca de su NAMO',rv?(rv.distancia_namo>=0?'+':'')+(+rv.distancia_namo).toFixed(2)+' m':'s/d',rv?(RIO[rv.estacion]||rv.estacion)+' · '+(+rv.ultimo_nivel).toFixed(2)+' m'+(rv.namo_referencia?' · contra NAME CONAGUA (sin NAMO, río entre muros)':''):'']);
 // oleaje máximo 72 h
 let om=null;const R=rf?Object.values(rf)[0]||{}:{};for(const [n,p] of Object.entries(ol?.tramos||{}))if(p.max72&&(!om||p.max72.Hs>om[1]))om=[n,p.max72.Hs,R[n]?.Hs_max];
 out.push(['Oleaje máximo 72 h',om?om[1].toFixed(1)+' m':'s/d',om?om[0]+(om[2]?' · '+Math.round(100*om[1]/om[2])+' % del FF2':''):'']);
 // racha máxima registrada en las últimas 2 h (WeatherLink y aeropuertos)
 let ra=null;for(const s of [...ws,...(mt?.stations||[])]){const age=s.observed_utc?(Date.now()-Date.parse(s.observed_utc))/1000:+s.age_seconds;const v=+s.wind_gust_mph||+s.wind_mph;
  const la=+(s.latitude??s.lat),lo=+(s.longitude??s.lon);   // 25-dic (Gilberto): sólo Tabasco y su costa
  if(Number.isFinite(v)&&age<=7200&&lo>=-94.2&&lo<=-91&&la>=17.25&&la<=18.55&&(/Tab\./.test(geo(s.nombre))||/Villahermosa|Dos Bocas/i.test(s.nombre||''))&&(!ra||v>ra[1]))ra=[s.nombre,v]}
 out.push(['Racha máxima en Tabasco (2 h)',ra?(ra[1]*1.609).toFixed(0)+' km/h':'s/d',ra?ra[0]+geo(ra[0]):'']);
 const el=document.getElementById('resumenMapa');if(el)el.innerHTML=out.map(o=>'<div>'+esc(o[0])+'<b>'+esc(o[1])+'</b><small>'+esc(o[2])+'</small></div>').join('')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,500));else setTimeout(init,500);
})();

// 27-dic-2026 (Gilberto): en celular la ventanita de una estación cerca del borde se cortaba (el mapa no puede desplazarse más allá de la zona operativa).
// Se recorre sólo el recuadro (la punta sigue señalando la estación) para que quede completo dentro del mapa.
(function(){function fija(){const m=window.TONALA_MAP;if(!m)return setTimeout(fija,500);
 // 27-dic (2): el límite de desplazamiento impedía el ajuste automático; se suelta mientras la ventana está abierta y se recupera al cerrarla.
 let lim=null;m.on('popupopen',e=>{try{if(m.options.maxBounds){lim=m.options.maxBounds;m.setMaxBounds(null)}e.popup._adjustPan&&e.popup._adjustPan()}catch(_){}});
 m.on('popupclose',()=>{if(lim){const l=lim;lim=null;setTimeout(()=>{if(!lim)m.setMaxBounds(l)},50)}});
 m.on('popupopen',e=>setTimeout(()=>{const c=e.popup.getElement();if(!c)return;const w=c.querySelector('.leaflet-popup-content-wrapper'),x=c.querySelector('.leaflet-popup-close-button');
  [w,x].forEach(n=>n&&(n.style.transform=''));const mr=m.getContainer().getBoundingClientRect(),r=w.getBoundingClientRect();let dx=0;
  if(r.left<mr.left+6)dx=mr.left+6-r.left;else if(r.right>mr.right-6)dx=mr.right-6-r.right;
  if(dx)[w,x].forEach(n=>n&&(n.style.transform='translateX('+Math.round(dx)+'px)'))},400))}fija()})();

// 27-dic-2026 (Gilberto): junto a «Pronóstico SMN» se indica de qué emisión es (el SMN lo publica una vez al día, hacia las 10:00).
(async function(){const B=(window.MAP_CONFIG?.sourceBase||'/Agente-Hidrometeorologico-Cloud')+'/data/';   // 27-dic: J y B viven en el bloque de arriba; aquí no existían
 const d=await fetch(B+'fuentes_publicas/latest.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);const s=d&&d.smn96;if(!s||!s.fecha)return;
 const m=String(s.fecha).match(/(\d+)\s+de\s+(\w+)/i),MES={enero:'ene',febrero:'feb',marzo:'mar',abril:'abr',mayo:'may',junio:'jun',julio:'jul',agosto:'ago',septiembre:'sep',octubre:'oct',noviembre:'nov',diciembre:'dic'};
 if(!m)return;const txt='Pronóstico SMN · emitido '+m[1]+' '+(MES[m[2].toLowerCase()]||m[2])+' '+String(s.emision||'').replace(/h$/,'').trim();
 const sel=document.getElementById('forecastWindow'),lb=sel&&sel.closest('label');if(!lb)return;
 for(const n of lb.childNodes)if(n.nodeType===3&&n.textContent.trim()){n.textContent=txt+' ';break}})();
