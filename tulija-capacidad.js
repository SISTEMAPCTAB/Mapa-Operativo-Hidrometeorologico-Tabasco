/* 22-dic-2026 (Gilberto): capa «Puntos bajos del río Tulijá» (V111kj del Modelo Hidrológico AMH-TAB).
 * Tramos de 200 m del río Tulijá entre Salto de Agua y Tepetitán coloreados por el gasto con el que se desbordan, según el levantamiento
 * topográfico y el HEC-RAS en condiciones naturales de INED, Especialista en Soluciones Hidráulicas (M. A. Eloy Aróstico Galán), sep-2023.
 * Eje ubicado con las coordenadas de los planos del proyecto (km 0+000 aguas abajo, hacia Tepetitán). Las cotas no se usan: sólo el gasto.
 * Apagada por omisión; se recuerda. Se copia con «Copiar mapa como imagen». */
(function(){'use strict';
 const CL=[[1900,'#d7191c','Primero','~13.5 m'],[2100,'#f28c00','Después','~14.0 m'],[2500,'#f2c500','Creciente grande','~14.6 m'],[1e9,'#7a8a99','Más de 2,500 m³/s','']];
 const clase=q=>CL.find(c=>q<=c[0]);
 let ON=false,capa=null,GEO=null;
 try{ON=localStorage.getItem('mapaTulijaCap')==='1'}catch(_){}
 async function cargar(){if(GEO)return;try{GEO=await fetch('data/tulija-capacidad.geojson?v=1').then(r=>r.ok?r.json():null)}catch(e){console.warn('tulija capacidad',e)}}
 function pintar(){const M=window.TONALA_MAP;if(!M||!window.L)return;
  if(capa){M.removeLayer(capa);capa=null}
  const det=document.querySelector('#leyendaTulijaCap .tc-det');if(det)det.style.display=ON?'':'none';
  if(!ON||!GEO)return;
  if(!M.getPane('tulijaCapPane')){M.createPane('tulijaCapPane');M.getPane('tulijaCapPane').style.zIndex=460}
  capa=L.geoJSON(GEO,{pane:'tulijaCapPane',
   style:f=>({color:clase(f.properties.q_desborde_m3s)[1],weight:7,opacity:.95,lineCap:'butt'}),
   onEachFeature:(f,l)=>{const p=f.properties,c=clase(p.q_desborde_m3s);
    l.bindTooltip('<b>Río Tulijá · km '+p.km+'</b><br>Se desborda (margen '+p.margen+') con ~'+p.q_desborde_m3s.toLocaleString('es-MX')+' m³/s'+
     (c[3]?' · Salto de Agua '+c[3]:'')+(p.nota?'<br><i>'+p.nota+'</i>':'')+'<br><small>Levantamiento y HEC-RAS 2023: INED (M. A. Eloy Aróstico Galán)</small>',{sticky:true})}});
  capa.addTo(M)}
 function control(){const M=window.TONALA_MAP;if(!M||!window.L||document.getElementById('leyendaTulijaCap'))return;
  const c=L.control({position:'topright'});
  c.onAdd=()=>{const d=L.DomUtil.create('div','tulija-cap-op');d.id='leyendaTulijaCap';
   d.style.cssText='background:#fff;padding:6px 9px;border-radius:6px;font:12px "Helvetica Neue",Helvetica,Arial,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.35);max-width:250px;color:#173a66';
   d.innerHTML='<label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;font-weight:700"><input id="chkTulijaCap" type="checkbox" style="width:auto;margin:0;padding:0"'+(ON?' checked':'')+'> Puntos bajos del río Tulijá</label>'+
    '<div class="tc-det" style="margin-top:3px">'+CL.map(x=>'<div><i style="display:inline-block;width:16px;height:5px;background:'+x[1]+';margin-right:5px;vertical-align:middle"></i>'+x[2]+(x[3]?' · '+x[3]:'')+'</div>').join('')+
    '<div style="color:#5e646a;margin-top:2px">Dónde se sale primero del cauce entre Salto de Agua y Tepetitán, y con qué nivel en Salto de Agua. Fuente: INED, 2023.</div></div>';
   L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);
   d.querySelector('#chkTulijaCap').addEventListener('change',async e=>{ON=e.target.checked;try{localStorage.setItem('mapaTulijaCap',ON?'1':'0')}catch(_){}await cargar();pintar()});
   return d};
  c.addTo(M)}
 async function iniciar(){if(!window.TONALA_MAP||!window.L)return;control();if(ON)await cargar();pintar()}
 window.addEventListener('tonala-map-ready',iniciar);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(iniciar,900));else setTimeout(iniciar,900);
})();
