/* 21-dic-2026 (Gilberto): "que ilustre las cuencas disponibles con pronóstico, no sólo SMN; agrega las capas faltantes".
 * Capa «Lluvia pronosticada por cuenca (modelo)»: pinta cada cuenca con la lluvia media pronosticada del día hidrológico elegido (08:00 a 08:00),
 * la misma que usa el Modelo Hidrológico AMH-TAB (data/modelo_rubio/latest.json → lluvia_diaria). Escala de lluvia diaria del SMN.
 * Contorno PUNTEADO para no confundirla con las zonas del aviso del SMN (contorno continuo). Formas: data/cuencas-modelo.geojson
 * (cuenca de cada estación, red INEGI 1:50 000; la cuenca libre de Peñitas es el recuadro de lluvia del modelo).
 * Fuentes (Gilberto, 21-dic-2026): Sierra = WeatherNext 2; Tulijá = WeatherNext 3; Puxcatán y cuenca libre de Peñitas = «SMN», sin más detalle.
 * El Usumacinta (Lacantún y Guatemala) es sólo referencia: va en la leyenda, sin polígono. Se copia con «Copiar mapa como imagen». */
(function(){'use strict';
 const BASE=(window.MAP_CONFIG?.sourceBase||'/Agente-Hidrometeorologico-Cloud');
 const FUENTE=r=>/Tulij/.test(r)?'WeatherNext 3 (Google)':/Puxcat|Peñitas/.test(r)?'SMN':/Usumacinta/.test(r)?'WeatherNext 2 (Google), sólo referencia':'WeatherNext 2 (Google)';
 const CL=[[250,'#7b2cbf','Extraordinaria'],[150,'#d7191c','Torrencial'],[75,'#f28c00','Intensa'],[50,'#f2c500','Muy fuerte'],[25,'#41ab5d','Fuerte'],[5,'#6baed6','Chubascos'],[0.1,'#c6dbef','Aislada']];
 const clase=mm=>CL.find(c=>mm>=c[0])||null;
 const corto=r=>String(r).replace(/^Río\s+/,'río ').replace(/\s*·\s*/,' (').replace(/$/,')').replace('(cuenca libre (Samaria))','cuenca libre (Samaria)').replace('Peñitas (','Peñitas · ');
 const NOMBRE=r=>/Tacotalpa/.test(r)?'Tacotalpa':/Teapa/.test(r)?'Teapa':/Pichucalco/.test(r)?'Pichucalco':/Puyacatengo/.test(r)?'Puyacatengo':/La Sierra/.test(r)?'La Sierra':/Tulij/.test(r)?'Tulijá':/Puxcat/.test(r)?'Puxcatán':/Peñitas/.test(r)?'Peñitas (libre)':'';
 // Las cuencas de Teapa, Pichucalco y Puyacatengo son chicas y vecinas: a escala estatal las etiquetas se separan hacia fuera.
 const DIR={Pichucalco:['left',[-14,8]],Teapa:['bottom',[0,22]],Puyacatengo:['right',[16,-6]],'La Sierra':['top',[0,-10]]};
 const DIAS=['dom','lun','mar','mié','jue','vie','sáb'];
 const diaTxt=f=>{const d=new Date(f+'T12:00:00');return DIAS[d.getDay()]+' '+d.getDate()};
 let ON=true,DIA=null,capa=null,GEO=null,LL=null,cargando=false;
 try{ON=localStorage.getItem('mapaCuencasModelo')!=='0'}catch(_){}
 async function cargar(){if(cargando)return;cargando=true;
  try{const [g,m]=await Promise.all([fetch('data/cuencas-modelo.geojson?v=3').then(r=>r.ok?r.json():null),
    fetch(BASE+'/data/modelo_rubio/latest.json?t='+Math.floor(Date.now()/300000),{cache:'no-store'}).then(r=>r.ok?r.json():null)]);
   GEO=g;LL=m?.lluvia_diaria||null}catch(e){console.warn('cuencas modelo',e)}finally{cargando=false}}
 function diaDefecto(){const ds=LL?.dias||[];if(!ds.length)return null;
  // el día con más lluvia en las cuencas de la Sierra dentro de lo pronosticado; si no llueve, el de mañana
  let best=ds[Math.min(1,ds.length-1)],mx=-1;for(const d of ds){const v=Math.max(...(LL.rios||[]).filter(r=>!r.referencia).map(r=>r.dias?.[d]?.mm??0));if(v>mx+0.5){mx=v;best=d}}return best}
 function dato(rio){return (LL?.rios||[]).find(r=>r.rio===rio)?.dias?.[DIA]||null}
 function pintar(){const M=window.TONALA_MAP;if(!M||!window.L)return;
  if(capa){M.removeLayer(capa);capa=null}
  leyenda();
  if(!ON||!GEO||!LL||!DIA)return;
  if(!M.getPane('cuencasModeloPane')){M.createPane('cuencasModeloPane');M.getPane('cuencasModeloPane').style.zIndex=455}
  capa=L.geoJSON(GEO,{pane:'cuencasModeloPane',
   style:f=>{const d=dato(f.properties.rio),c=d?clase(d.mm):null;
    // sin lluvia (< 0.1 mm): contorno blanco grueso y relleno tenue, para que la cuenca se vea marcada también sobre el satélite (Gilberto, 21-dic)
    return c?{color:c[1],weight:2.2,dashArray:'6 4',opacity:.95,fill:true,fillColor:c[1],fillOpacity:.32*(window.MAPA_OP??.9)/.9}:{color:'#ffffff',weight:2.8,dashArray:'6 4',opacity:1,fill:true,fillColor:'#ffffff',fillOpacity:.18}},
   onEachFeature:(f,l)=>{const d=dato(f.properties.rio),r=f.properties.rio;
    const t=d?(Math.round(d.mm)+' mm'+(d.horas<24?' ('+d.horas+' h)':'')):'s/d';
    l.bindTooltip(corto(r)+': '+t+' el '+diaTxt(DIA)+(d&&clase(d.mm)?' · '+clase(d.mm)[2]:'')+'<br><small>Pronóstico: '+FUENTE(r)+' · '+(f.properties.forma||'')+'</small>',{sticky:true});
    // 21-dic-2026: etiqueta con nombre corto, en un punto interior de la cuenca (no el centro del rectángulo), para que Teapa,
    // Pichucalco y Puyacatengo no se encimen; también se rotula con 0 mm para que no parezca que falta el dato.
    if(d){const e=f.properties.etq,c=e?L.latLng(e[0],e[1]):l.getBounds().getCenter();
     const dir=DIR[NOMBRE(r)]||['center',[0,0]];l._etq=L.tooltip({permanent:true,direction:dir[0],offset:dir[1],className:'etq-cuenca-modelo',pane:'tooltipPane'}).setLatLng(c).setContent(NOMBRE(r)+' '+Math.round(d.mm)+' mm'+(d.horas<24?'*':''))}}});
  capa.eachLayer(l=>{if(l._etq)capa.addLayer(l._etq)});
  capa.addTo(M)}
 function leyenda(){let el=document.getElementById('leyendaCuencasModelo');if(!el)return;
  const ds=LL?.dias||[];
  const sel=el.querySelector('#diaCuencasModelo');if(sel&&!sel.options.length)ds.forEach(d=>{const o=document.createElement('option');o.value=d;o.textContent=diaTxt(d);sel.appendChild(o)});
  if(sel)sel.value=DIA||'';
  const us=(LL?.rios||[]).find(r=>r.referencia);const ud=us?.dias?.[DIA];
  el.querySelector('.cm-det').innerHTML=ON&&DIA?
   '<div style="display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:3px">'+CL.slice().reverse().filter(c=>c[0]>=5).map(c=>'<span><i style="display:inline-block;width:10px;height:10px;background:'+c[1]+';border:1px dashed #333;margin-right:3px"></i>'+c[2]+' '+(c[0]>=250?'>250':c[0]+'+')+'</span>').join('')+'</div>'+
   '<div style="color:#5e646a;margin-top:2px">Día hidrológico 08:00–08:00 · Sierra: WeatherNext 2 · Tulijá: WeatherNext 3 · Puxcatán y Peñitas: SMN'+(ud?' · Usumacinta (Lacantún y Guatemala, referencia): '+Math.round(ud.mm)+' mm':'')+'</div>':''}
 function control(){const M=window.TONALA_MAP;if(!M||!window.L||document.getElementById('leyendaCuencasModelo'))return;
  const c=L.control({position:'topright'});
  c.onAdd=()=>{const d=L.DomUtil.create('div','cuencas-modelo-op');d.id='leyendaCuencasModelo';
   d.style.cssText='background:#fff;padding:6px 9px;border-radius:6px;font:12px "Helvetica Neue",Helvetica,Arial,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.35);max-width:330px;color:#173a66';
   // 21-dic-2026 (Gilberto): minimizable como las demás ventanas del mapa (botón − / +; se recuerda).
   d.innerHTML='<div style="display:flex;align-items:center;gap:6px"><label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;font-weight:700;flex:1"><input id="chkCuencasModelo" type="checkbox" style="width:auto;margin:0;padding:0"'+(ON?' checked':'')+'> Lluvia pronosticada por cuenca (modelo)</label>'+
    '<button type="button" class="cm-min" title="Minimizar" style="border:1px solid #9fb3c8;background:#fff;color:#173a66;border-radius:5px;width:22px;height:20px;line-height:16px;padding:0;font:700 14px sans-serif;cursor:pointer">−</button></div>'+
    '<div class="cm-cuerpo"><label style="display:flex;align-items:center;gap:6px;margin:3px 0 0">Día <select id="diaCuencasModelo" style="padding:1px 4px;font-size:12px"></select></label>'+
    '<details class="cm-plegable"'+(innerWidth>=700?' open':'')+'><summary style="cursor:pointer;color:#2b6a8a;margin-top:2px">Escala y fuentes</summary><div class="cm-det"></div></details></div>';
   L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);
   const cuerpo=d.querySelector('.cm-cuerpo'),bm=d.querySelector('.cm-min');
   const CEL=innerWidth<700,KM=CEL?'mapaCuencasModeloMinCel':'mapaCuencasModeloMin'; // en el celular abre minimizada (Gilberto, 21-dic)
   const minim=v=>{cuerpo.style.display=v?'none':'';bm.textContent=v?'+':'−';bm.title=v?'Mostrar':'Minimizar';try{localStorage.setItem(KM,v?'1':'0')}catch(_){}};
   let MIN=CEL;try{const v=localStorage.getItem(KM);if(v!==null)MIN=v==='1'}catch(_){}minim(MIN);
   bm.addEventListener('click',()=>{MIN=!MIN;minim(MIN)});
   d.querySelector('#chkCuencasModelo').addEventListener('change',e=>{ON=e.target.checked;try{localStorage.setItem('mapaCuencasModelo',ON?'1':'0')}catch(_){}pintar()});
   d.querySelector('#diaCuencasModelo').addEventListener('change',e=>{DIA=e.target.value;pintar()});return d};
  c.addTo(M)}
 const st=document.createElement('style');st.textContent='.etq-cuenca-modelo{background:rgba(255,255,255,.85);border:1px dashed #333;box-shadow:none;font:700 11px sans-serif;padding:1px 4px;color:#173a66}.etq-cuenca-modelo:before{display:none}';document.head.appendChild(st);
 async function iniciar(){if(!window.TONALA_MAP||!window.L)return;control();await cargar();if(!DIA)DIA=diaDefecto();pintar()}
 window.addEventListener('tonala-map-ready',iniciar);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(iniciar,800));else setTimeout(iniciar,800);
 setInterval(async()=>{await cargar();pintar()},15*60*1000);
})();

// 24-dic-2026: la barra de opacidad del mapa también aplica a esta capa
window.addEventListener('mapa-opacidad',()=>{try{if(capa)capa.eachLayer(l=>{if(l.setStyle&&l.options.fill)l.setStyle({fillOpacity:.32*(window.MAPA_OP??.9)/.9})})}catch(e){}});
