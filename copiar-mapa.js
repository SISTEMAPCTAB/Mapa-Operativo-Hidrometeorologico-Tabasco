/* 8-dic-2026 (Gilberto): "que el mapa también se pueda copiar con los indicadores dados de alta en una misma posición que asegure sea lo más
   legible posible". Botón "Copiar mapa como imagen": toma el mapa tal como se ve (capas y marcadores activos) SIN los controles flotantes, y abajo,
   siempre en el mismo lugar y a tamaño legible, la leyenda de isoyetas (si está activa) y la simbología; título arriba y corte/fuente al pie.
   Copia al portapapeles; si el navegador no deja, descarga el PNG. */
(function(){
 const F='"Helvetica Neue",Helvetica,Arial,sans-serif';
 const nombre=()=>'mapa-operativo-'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.png';
 function bajar(b){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nombre();document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
 const blob=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('PNG')),'image/png'));
 function limpiar(n){n.removeAttribute('id');n.querySelectorAll('button,input,details>*:not(summary),summary,.iso-op').forEach(e=>e.remove());n.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  n.style.cssText+=';position:static;max-height:none;overflow:visible;box-shadow:none;margin:0;transform:none;display:block';n.querySelectorAll('*').forEach(e=>e.style.fontFamily=F);return n}
 async function imagen(){
  const H=window.html2canvas;if(typeof H!=='function')throw new Error('sin html2canvas');
  // Encuadre completo: todos los marcadores visibles (con margen para las etiquetas); al terminar se regresa la vista del usuario.
  const M0=window.TONALA_MAP;let vista=null;
  // 9-dic-2026: encuadre FIJO del área de interés (Tabasco, bajo Tonalá, norte de Chiapas y Usumacinta hasta Boca del Cerro). Antes se ajustaba a los
  // marcadores visibles y, con los niveles apagados, quedaba sólo Guatemala. Siempre la misma vista = imágenes comparables día con día.
  if(M0&&window.L){vista=[M0.getCenter(),M0.getZoom()];M0.fitBounds([[17.05,-94.25],[18.70,-90.95]],{padding:[8,8],animate:false});
   await new Promise(ok=>setTimeout(ok,2200))}
  // 27-dic-2026 (Gilberto): la imagen de Telegram va sin los cuadros de viento.
  const cv=window.__capaViento,quita=M0&&cv&&M0.hasLayer(cv);if(quita)M0.removeLayer(cv);
  try{return await imagenVista()}finally{if(quita)cv.addTo(M0);if(vista)M0.setView(vista[0],vista[1],{animate:false})}
 }
 // 21-dic-2026 (Gilberto): "que el copiar mapa respete las capas activas". html2canvas no dibuja el SVG de Leaflet, así que las subcuencas y las
 // zonas del pronóstico SMN no salían. Ahora: 1) fondo (mapa base, isoyetas/isotermas) con html2canvas; 2) TODAS las capas vectoriales activas
 // (polígonos, líneas y círculos) se pintan en orden de su panel con su estilo real; 3) encima, marcadores y etiquetas en un segundo paso.
 function sinTraslado(d){ // Leaflet coloca todo con translate3d; html2canvas lo desplaza al estar el mapa movido: se pasa a left/top.
  d.querySelectorAll('#map [style*="translate3d"]').forEach(e=>{const s=e.style.transform,m=s.match(/translate3d\(\s*([-\d.]+)px,\s*([-\d.]+)px/);
   if(!m||/scale\((?!1\))/.test(s))return;e.style.transform=s.replace(/translate3d\([^)]*\)/,'').replace(/scale\(1\)/,'').trim()||'none';
   e.style.left=(parseFloat(e.style.left)||0)+ +m[1]+'px';e.style.top=(parseFloat(e.style.top)||0)+ +m[2]+'px'})}
 const cls=e=>e.classList||{contains:()=>false};
 const esSvg=e=>(e.tagName||'').toLowerCase()==='svg';
 const ARRIBA=['leaflet-marker-pane','leaflet-tooltip-pane','leaflet-popup-pane','leaflet-shadow-pane','leaflet-estLluviaPane-pane'];
 const esArriba=e=>ARRIBA.some(c=>cls(e).contains(c));
 function vectores(cm,r){
  const M=window.TONALA_MAP;if(!M||!window.L)return;const g=cm.getContext('2d'),k=cm.width/r.width;
  const zi=l=>{const p=M.getPane(l.options.pane||'overlayPane');return +(p&&getComputedStyle(p).zIndex)||400};
  const capas=[];M.eachLayer(l=>{if(l instanceof L.Path&&l._map)capas.push(l)});
  capas.sort((a,b)=>zi(a)-zi(b)||((a instanceof L.CircleMarker)-(b instanceof L.CircleMarker)));
  const pt=ll=>{const p=M.latLngToContainerPoint(ll);return[p.x*k,p.y*k]};
  const anillos=(x,out)=>{if(!x||!x.length)return;if(x[0] instanceof L.LatLng||(x[0]&&x[0].lat!==undefined))out.push(x);else x.forEach(y=>anillos(y,out))};
  for(const l of capas){const o=l.options;
   const el=l._path;if(el&&(el.style.display==='none'||getComputedStyle(el).visibility==='hidden'))continue;
   g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();
   if(l instanceof L.CircleMarker){const[x,y]=pt(l.getLatLng());g.arc(x,y,(l._radius||o.radius||8)*k,0,2*Math.PI)}
   else{const rs=[];anillos(l.getLatLngs(),rs);const cerrado=l instanceof L.Polygon;
    rs.forEach(a=>{a.forEach((ll,i)=>{const[x,y]=pt(ll);i?g.lineTo(x,y):g.moveTo(x,y)});if(cerrado)g.closePath()})}
   const poli=l instanceof L.Polygon||l instanceof L.CircleMarker;
   if(poli&&o.fill!==false&&(o.fillOpacity??.2)>0){g.globalAlpha=o.fillOpacity??.2;g.fillStyle=o.fillColor||o.color;g.fill('evenodd')}
   if(o.stroke!==false&&(o.opacity??1)>0){g.globalAlpha=o.opacity??1;g.strokeStyle=o.color||'#3388ff';g.lineWidth=(o.weight??3)*k;g.lineJoin='round';
    if(o.dashArray)g.setLineDash(String(o.dashArray).split(/[ ,]+/).map(x=>x*k));g.stroke()}
   g.restore()}
 }
 async function imagenVista(){const H=window.html2canvas;
  const m=document.getElementById('map'),r=m.getBoundingClientRect();
  const base={useCORS:true,scale:2,logging:false,width:r.width,height:r.height,onclone:sinTraslado};
  // 1) Fondo: mapa base y capas de imagen (isoyetas, isotermas), sin SVG, marcadores ni etiquetas.
  const cm=await H(m,{...base,backgroundColor:'#dfe7ee',
    ignoreElements:e=>e.id==='btnCompleto'||cls(e).contains('leaflet-control-container')||cls(e).contains('map-overlay-legend')||esArriba(e)||esSvg(e)&&!!e.closest('.leaflet-pane')});
  // 2) Capas vectoriales activas (subcuencas, zonas SMN, círculos de oleaje, etc.).
  try{vectores(cm,r)}catch(e){console.warn('vectores',e)}
  // 3) Marcadores y etiquetas encima, con fondo transparente.
  try{const cs=await H(m,{...base,backgroundColor:null,onclone:d=>{sinTraslado(d);const mm=d.getElementById('map');if(mm)mm.style.background='transparent'},
     ignoreElements:e=>e.id==='btnCompleto'||cls(e).contains('leaflet-control-container')||cls(e).contains('map-overlay-legend')||cls(e).contains('leaflet-tile-pane')||
      cls(e).contains('leaflet-overlay-pane')||esSvg(e)||(cls(e).contains('leaflet-pane')&&!cls(e).contains('leaflet-map-pane')&&!esArriba(e))});
   const g=cm.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(cs,0,0,cm.width,cm.height);g.restore()}catch(e){console.warn('marcadores',e)}
  const ancho=Math.max(Math.round(r.width),560);
  const st=document.createElement('div');st.style.cssText='position:absolute;left:0;top:0;z-index:-99999;background:#fff;padding:12px;width:'+ancho+'px;font-family:'+F+';color:#173a66';
  const corte=(document.getElementById('statusText')?.textContent||'').trim();
  st.innerHTML='<div style="font-size:18px;font-weight:700;margin-bottom:8px">Mapa situacional hidrometeorológico · Tabasco</div>';
  const im=new Image();im.src=cm.toDataURL('image/png');im.style.cssText='display:block;width:100%;border:1px solid #c9d3dc;border-radius:6px';st.appendChild(im);
  const fila=document.createElement('div');fila.style.cssText='display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;align-items:flex-start;font-size:13px';
  const iso=document.getElementById('leyendaIsoyetas');
  if(iso&&iso.offsetParent!==null&&iso.textContent.trim()){const c=limpiar(iso.cloneNode(true));c.style.cssText+=';flex:1 1 260px;border:1px solid #c9d3dc;border-radius:6px;padding:8px;background:#fff';fila.appendChild(c)}
  // 21-dic-2026: leyenda de la lluvia pronosticada por cuenca (modelo), si está encendida.
  const cmd=document.getElementById('leyendaCuencasModelo');
  if(cmd&&cmd.querySelector('#chkCuencasModelo')?.checked){const sel=cmd.querySelector('#diaCuencasModelo');const c=document.createElement('div');
   c.style.cssText='flex:1 1 260px;border:1px solid #c9d3dc;border-radius:6px;padding:8px;background:#fff;font-family:'+F;
   c.innerHTML='<b>Lluvia pronosticada por cuenca (modelo) · '+(sel?.selectedOptions?.[0]?.textContent||'')+'</b>'+(cmd.querySelector('.cm-det')?.innerHTML||'');fila.appendChild(c)}
  const sim=document.querySelector('.map-overlay-legend');
  if(sim){const c=limpiar(sim.cloneNode(true));c.style.cssText+=';flex:1 1 260px;border:1px solid #c9d3dc;border-radius:6px;padding:8px;background:#fff';fila.appendChild(c)}
  st.appendChild(fila);
  const pie=document.createElement('div');pie.style.cssText='margin-top:8px;font:11px '+F+';color:#5e646a';
  pie.textContent=(corte||'Modelo Hidrológico AMH-TAB')+' · © OpenStreetMap / Esri · modhidrologicotabrsamh.tech';st.appendChild(pie);
  document.body.appendChild(st);
  try{await new Promise(ok=>im.complete?ok():im.onload=ok);const h=Math.ceil(st.getBoundingClientRect().height);
   return await blob(await H(st,{backgroundColor:'#fff',scale:2,logging:false,width:ancho+24,height:h+10,windowWidth:Math.max(innerWidth,ancho+40),windowHeight:Math.max(innerHeight,h+40)}))}
  finally{st.remove()}
 }
 // Para la alerta de Telegram del VPS (8-dic-2026): devuelve el PNG como dataURL.
 window.mapaComoPNG=async()=>{const b=await imagen();return await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)})};
 function aviso(b,t){const o=b.textContent;b.textContent=t;b.disabled=true;setTimeout(()=>{b.textContent=o;b.disabled=false},2200)}
 async function copiar(b){b.textContent='Preparando…';const p=imagen();
  try{if(navigator.clipboard?.write&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'image/png':p})]);b.textContent='Copiar mapa como imagen';aviso(b,'Imagen copiada');return}throw 0}
  catch(e){b.textContent='Copiar mapa como imagen';try{bajar(await p);aviso(b,'PNG descargado')}catch(e2){console.warn('copiar mapa',e2);aviso(b,'No disponible')}}}
 function poner(){const m=document.getElementById('map');if(!m||document.getElementById('copiarMapa'))return;
  const b=document.createElement('button');b.type='button';b.id='copiarMapa';b.textContent='Copiar mapa como imagen';
  b.style.cssText='margin:0 0 8px;padding:6px 12px;border-radius:8px;border:1px solid #2b6a8a;background:#fff;color:#2b6a8a;font:600 13px sans-serif;cursor:pointer';
  b.addEventListener('click',()=>copiar(b));m.parentNode.insertBefore(b,m);
  // 9-dic-2026: liga al canal de alertas de Telegram junto al botón
  const tg=document.createElement('a');tg.href='https://t.me/+Q0RxPQyRQ0BjNzEx';tg.target='_blank';tg.rel='noopener';tg.textContent='📲 Avisos en Telegram';
  tg.style.cssText='display:inline-block;margin:0 0 8px 8px;padding:6px 12px;border-radius:8px;background:#229ED9;color:#fff;font:600 13px sans-serif;text-decoration:none';b.insertAdjacentElement('afterend',tg)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poner);else poner();
})();
