/* 18-dic-2026 (Gilberto): margen al NAMO como el bot de Telegram: San Pedro 0.10 m; Teapa 1.71 (desborda desde 36.0 m); Puxcatán-Macuspana 1.35
   (derrama desde 8.5 m, confirmado en campo); ríos de la Sierra y Pueblo Nuevo 1.0 m; demás 0.50 m. */
function margenNamoMapa(e){const n=String(e||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 if(n==="san pedro")return 0.10;if(n==="teapa")return 1.71;if(n==="macuspana")return 1.35;if(n==="salto de agua")return 1.99;
 if(["pueblo nuevo","oxolotan","tapijulapa","puyacatengo","san joaquin"].includes(n))return 1.0;return 0.50}
function motivoNamoMapa(e){const m=margenNamoMapa(e),n=String(e||"").trim().toLowerCase();
 if(/^teapa$/.test(n))return "desde 36.0 m (desborda antes del NAMO)";if(/^macuspana$/.test(n))return "desde 8.5 m (derrama a zonas de regulación)";if(/^salto de agua$/.test(n))return "preventivo desde 9.0 m (el Tulijá desborda desde 10.0 m)";
 return "a ≤"+m.toFixed(2)+" m del NAMO"}
(()=>{"use strict";
const C=window.MAP_CONFIG;
const LEVEL_COLORS=["green","yellow","orange","red"], LEVEL_LABELS=["Verde","Amarillo","Naranja","Rojo"];
// Limitar navegación a las cuencas de interés, con margen para la vista móvil.
const operationalBounds=L.latLngBounds([14.0,-96.0],[20.5,-88.0]);
const map=L.map("map",{zoomControl:true,minZoom:7,maxBounds:operationalBounds,maxBoundsViscosity:1.0}).setView([17.70,-92.65],8);
// Exposición mínima para la capa Tonalá; los cálculos existentes no se modifican.
window.TONALA_MAP=map;
window.dispatchEvent(new Event("tonala-map-ready"));
const base=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"&copy; OpenStreetMap contributors",crossOrigin:true}).addTo(map);
base.on("tileerror",()=>{const s=document.getElementById("statusText");if(s)s.textContent="Mapa cargado, pero algunas teselas de OpenStreetMap no respondieron; reintentando…";});
map.createPane("forecastPane");
map.getPane("forecastPane").style.zIndex=450;
map.getPane("forecastPane").style.pointerEvents="auto";
const levelLayer=L.layerGroup().addTo(map),rainLayer=L.layerGroup().addTo(map),upstreamLayer=L.layerGroup().addTo(map),forecastLayer=L.layerGroup().addTo(map);window.__capasGota=[rainLayer,upstreamLayer];
 // Combine only visible, visually overlapping observation markers at the current zoom.
 // 8-dic-2026 (Gilberto): "que se entienda en qué periodo de 24 horas se midió": cada lluvia lleva su ventana con fecha y hora.
const MESES_V=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
function fhV(d){const x=new Date(d.toLocaleString("en-US",{timeZone:"America/Mexico_City"}));return `${x.getDate()} ${MESES_V[x.getMonth()]} ${String(x.getHours()).padStart(2,"0")}:${String(x.getMinutes()).padStart(2,"0")}`}
function horaMX(t){const e=new Date(t);return isNaN(e)?-1:Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',hour:'2-digit',hourCycle:'h23'}).format(e))}
function ventanaMovil(t){const e=new Date(t);if(isNaN(e))return "24 h";return `24 h: de ${fhV(new Date(e-864e5))} a ${fhV(e)}`}
function ventanaDia(t){let s=String(t||"");if(/^\d{4}-\d{2}-\d{2}$/.test(s))s+="T08:00:00-06:00";const e=new Date(s);if(isNaN(e))return "24 h (08:00 a 08:00)";
 const x=new Date(e.toLocaleString("en-US",{timeZone:"America/Mexico_City"}));const fin=new Date(x.getFullYear(),x.getMonth(),x.getDate());const ini=new Date(fin-864e5);
 const f=d=>`${d.getDate()} ${MESES_V[d.getMonth()]}`;return `de las 08:00 del ${f(ini)} a las 08:00 del ${f(fin)}`}
function bindObservationPopup(marker,html){
   marker._observationPopup=html;
   marker.bindPopup(function(){
     const origin=marker.getElement();
     if(!origin)return html;
     const a=origin.getBoundingClientRect();
     const matches=[marker];
     for(const group of [levelLayer,rainLayer,upstreamLayer]){
       if(!map.hasLayer(group))continue;
       group.eachLayer(other=>{
         if(other===marker||!other._observationPopup||!map.hasLayer(other))return;
         const el=other.getElement();
         if(!el)return;
         const b=el.getBoundingClientRect();
         if(a.left-6<b.right&&a.right+6>b.left&&a.top-6<b.bottom&&a.bottom+6>b.top)matches.push(other);
       });
     }
     if(matches.length===1)return html;
     // 6-dic-2026 (auditoría H11, Gilberto: lista): con varios puntos encimados se muestra una lista para elegir la estación.
     const box=document.createElement('div');
     const lista=()=>{box.innerHTML='<div class="popup-title">'+matches.length+' puntos aquí · elige uno</div>';
       matches.forEach(m=>{const bt=document.createElement('button');bt.type='button';bt.className='lista-coincidentes';
         bt.textContent=((m.options&&m.options.title)||'Estación')+(levelLayer.hasLayer(m)?' · nivel':rainLayer.hasLayer(m)?' · lluvia':'');bt.style.cssText='display:block;width:100%;text-align:left;margin:4px 0;padding:8px 10px;border:1px solid #ccd;border-radius:6px;background:#f6f8fb;cursor:pointer;font:inherit';
         bt.onclick=ev=>{ev.stopPropagation();box.innerHTML=m._observationPopup;const v=document.createElement('button');v.type='button';v.textContent='← volver a la lista';
           v.style.cssText='margin-top:8px;padding:6px 10px;border:1px solid #ccd;border-radius:6px;background:#fff;cursor:pointer;font:inherit';v.onclick=e2=>{e2.stopPropagation();lista()};box.appendChild(v)};box.appendChild(bt)})};
     lista();return box;
   },{maxHeight:320,maxWidth:320});
   return marker;
 }
 map.on("zoomstart",()=>map.closePopup());
 map.on("overlayremove layerremove",e=>{if([levelLayer,rainLayer,upstreamLayer].includes(e.layer))map.closePopup();});

// Retención de eventos de lluvia relevante (no suma acumulados móviles).
// Ciclo operativo local: 08:00 de un día a 08:00 del siguiente.
// Memoria persistida por navegador; la fuente oficial siempre conserva prioridad.
const RAIN_MEMORY_KEY="mapa-lluvia-relevante-08-v2";
let rainMemory={cycle:"",items:{}};
function cycle08(value){
 const date=value?new Date(value):new Date();
 if(!Number.isFinite(date.getTime()))return null;
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Mexico_City",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(date);
 const v=k=>Number(parts.find(p=>p.type===k)?.value||0);
 let key=v("year")+"-"+String(v("month")).padStart(2,"0")+"-"+String(v("day")).padStart(2,"0");
 if(v("hour")<8){
   const d=new Date(Date.UTC(v("year"),v("month")-1,v("day")-1));
   key=d.toISOString().slice(0,10);
 }
 return key;
}
function restoreRainMemory(){
 const current=cycle08();
 try{
   const saved=JSON.parse(localStorage.getItem(RAIN_MEMORY_KEY)||"null");
   if(saved?.cycle===current&&saved.items&&typeof saved.items==="object")rainMemory=saved;
   else rainMemory={cycle:current,items:{}};
 }catch{rainMemory={cycle:current,items:{}}}
}
function relevantRainInCycle(rains){
 const cycle=cycle08();
 if(rainMemory.cycle!==cycle)rainMemory={cycle,items:{}};
 const live=new Set();
 for(const r of rains){
   if(!/CONAGUA/.test(r.source||"")||!finite(r.mm)||Number(r.mm)<=50)continue;
   const sampleCycle=cycle08(r.time);
   // No utilizar boletines de ciclos anteriores ni informes con fecha futura.
   if(sampleCycle!==cycle)continue;
   const id=norm(r.name);
   live.add(id);
   const saved=rainMemory.items[id];
   if(!saved||Number(r.mm)>saved.mm)rainMemory.items[id]={...r,cycle,retained:false};
   else if(saved)rainMemory.items[id]={...saved,retained:Number(r.mm)<saved.mm,latestMm:Number(r.mm),latestTime:r.time};
 }
 try{localStorage.setItem(RAIN_MEMORY_KEY,JSON.stringify(rainMemory))}catch{}
 // No borrar un evento al descender en otro informe del mismo ciclo.
 const retained=Object.entries(rainMemory.items).filter(([id,r])=>r.cycle===cycle&&!live.has(id)||r.cycle===cycle&&r.retained)
   .map(([id,r])=>({...r,retained:true,period:"máximo 24 h reportado en ciclo 08:00–08:00",latestMm:r.latestMm}));
 const selected=rains.filter(r=>{
   if(!/CONAGUA/.test(r.source||"")||!finite(r.mm)||r.mm<=50)return true;
   return cycle08(r.time)===cycle&&!rainMemory.items[norm(r.name)]?.retained;
 });
 return [...selected,...retained];
}
restoreRainMemory();
let latestForecastData=null;




const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
const finite=v=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v));
const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const fmt=(v,n=2)=>finite(v)?Number(v).toFixed(n):"s/d";
const fetchJSON=async u=>{try{const r=await fetch(u+"?v="+Date.now(),{cache:"no-store"});return r.ok?await r.json():null}catch{return null}};
const fetchText=async u=>{try{const r=await fetch(u+"?v="+Date.now(),{cache:"no-store"});return r.ok?await r.text():""}catch{return ""}};
function coord(name){const hit=Object.entries(C.stations).find(([k])=>norm(k)===norm(name));return hit?hit[1]:null}
function rainCoord(r){
 const lat=Number(r?.latitude),lon=Number(r?.longitude);
 if(Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180)return[lat,lon];
 return coord(r?.name);
}

function rainClass(mm){
  if(!finite(mm))return{level:-1,label:"Sin dato",color:"#888"};
  const x=Number(mm);
  // Escala SMN: límites superiores incluidos en la categoría inferior (50.0 = fuerte; 50.1 = muy fuerte).
  return C.rainThresholds.find(r=>r.min===0?x>=0:x>r.min)||C.rainThresholds.at(-1);
}
function levelDot(level){
  const c=level<0?"gray":LEVEL_COLORS[Math.min(3,level)];
  return L.divIcon({className:"",html:`<div class="level-triangle s-${c}"></div>`,iconSize:[24,22],iconAnchor:[12,11]});
}
function rainDot(k){
  return L.divIcon({className:"",html:`<div class="rain-dot" style="background:${k.color}"></div>`,iconSize:[20,20],iconAnchor:[10,15]});
}
function forecastColor(min,max){
  const v=finite(max)?Number(max):finite(min)?Number(min):0;
  if(v>250)return "#6a2ca0";
  if(v>150)return "#d62828";
  if(v>75)return "#f28c00";
  if(v>50)return "#f2d600";
  return "#61c9a8";
}
function forecastLabel(min,max){
  if(!finite(min)&&!finite(max))return "s/d";
  if(finite(min)&&finite(max))return `${Number(min).toFixed(0)}–${Number(max).toFixed(0)} mm`;
  return finite(min)?`≥${Number(min).toFixed(0)} mm`:`≤${Number(max).toFixed(0)} mm`;
}
let forecastMapping=null;
let forecastGeojson=null;
let forecastRenderSeq=0;

function zoneFeatures(name){
  const fs=forecastGeojson?.features||[];
  return fs.filter(ft=>Array.isArray(ft?.properties?.zonas_smn)&&ft.properties.zonas_smn.includes(name));
}

function geojsonZoneLayer(name,color){
  const fs=zoneFeatures(name);
  if(!fs.length)return null;
  return L.geoJSON({type:"FeatureCollection",features:fs},{
    pane:"forecastPane",
    style:{
      color,
      weight:1.8,
      fillColor:color,
      fillOpacity:.18*(window.MAPA_OP??.9)/.9,
      opacity:.90
    }
  });
}

function forecastIssueMeta(doc){
 const raw=String(doc?.fecha||"").trim(),time=String(doc?.emision||"").trim();
 const months={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
 const match=raw.toLowerCase().match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+del?\s+(\d{4})/i);
 let key="";
 if(match&&months[match[2]])key=match[3]+"-"+String(months[match[2]]).padStart(2,"0")+"-"+match[1].padStart(2,"0");
 const local=new Intl.DateTimeFormat("en-US",{timeZone:"America/Mexico_City",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const part=t=>local.find(x=>x.type===t)?.value||"";
 const today=part("year")+"-"+part("month")+"-"+part("day");
 const state=key?(key===today?"ACTUALIZADO HOY":key<today?"DATO ANTERIOR":"FECHA FUTURA · VERIFICAR"):"FECHA NO VERIFICADA";
 const label="SMN · Aviso "+(doc?.aviso||"s/d")+" · Emisión: "+(raw||"sin fecha")+(time?" · "+time:"")+" · "+state;
 return{label,state,url:doc?.url||"https://smn.conagua.gob.mx/es/pronosticos/pronosticossubmenu/pronostico-meteorologico-especial-cuencas-96h"};
}
async function renderForecast(){
  const seq=++forecastRenderSeq;
  forecastLayer.clearLayers();
  let rendered=0;
  const win=document.getElementById("forecastWindow")?.value||"off";
  const box=document.getElementById("forecastSummary");
  if(win==="off"||!latestForecastData){if(box)box.innerHTML="";return}

  const src=latestForecastData?.smn96?.ventanas?.[win]||{};
  const issue=forecastIssueMeta(latestForecastData?.smn96);
  const summary=[];

  for(const [name,val] of Object.entries(src)){
    if(seq!==forecastRenderSeq)return;
    const cfg=C.forecastBasins?.[name];
    if(!cfg)continue;
    const min=Number(val?.min_mm),max=Number(val?.max_mm);
    if(!Number.isFinite(max)||max<=50)continue;

    const color=forecastColor(min,max);
    const layer=geojsonZoneLayer(name,color);

    if(layer){
      const codes=[...new Set((zoneFeatures(name)).map(ft=>ft?.properties?.SUBCUE).filter(Boolean))];
      const names=[...new Set((zoneFeatures(name)).map(ft=>ft?.properties?.SUBCUENCA).filter(Boolean))];
      layer.bindPopup(`<div class="popup-title">${esc(name)} · SMN</div><div class="popup-grid">
        <b>Ventana</b><span>${esc(win)} h</span>
        <b>Pronóstico</b><span>${forecastLabel(min,max)}</span>
        <b>Subcuencas RH30</b><span>${esc(codes.join(", ")||"s/d")}</span>
        <b>Cuencas</b><span>${esc(names.join(", ")||"s/d")}</span>
        <b>Fuente cartográfica</b><span>INEGI Red Hidrográfica 1:50 000, edición 2.0</span>
        <b>Emisión</b><span>${esc(issue.label)}</span>
        <b>Nota</b><span>Agrupación operativa aproximada de subcuencas oficiales para representar la zona SMN; no es una delimitación oficial publicada por SMN.</span>
      </div>`);
      layer.bindTooltip(`${esc(name)} · ${forecastLabel(min,max)}`,{
        sticky:true,direction:"top",className:"forecast-tooltip",opacity:.96
      });
      layer.addTo(forecastLayer);
      rendered++;
      summary.push({name,min,max,color,detail:codes.length+" subcuenca(s)"});
    }else{
      const marker=L.marker(cfg.center,{
        title:name,
        icon:L.divIcon({className:"",html:`<div class="forecast-diamond" style="background:${color}"></div>`,iconSize:[20,20],iconAnchor:[10,10]})
      }).bindPopup(`<div class="popup-title">${esc(name)} · SMN</div><div class="popup-grid">
        <b>Ventana</b><span>${esc(win)} h</span>
        <b>Pronóstico</b><span>${forecastLabel(min,max)}</span>
        <b>Cartografía</b><span>GeoJSON local de subcuencas aún no disponible; se conserva el punto operativo.</span>
      </div>`);
      marker.addTo(forecastLayer);
      rendered++;
      summary.push({name,min,max,color,detail:"punto operativo"});
    }
  }

  if(box){
    const header=`<div class="forecast-summary-title">Pronóstico SMN · ${esc(win)} h</div><div class="forecast-issue"><b>${esc(issue.label)}</b> · <a href="${esc(issue.url)}" target="_blank" rel="noopener noreferrer">Fuente oficial ↗</a></div>`;
    box.innerHTML=summary.length
      ? header+
        summary.map(x=>`<div class="forecast-summary-row"><span class="forecast-swatch" style="background:${x.color}"></span><span><b>${esc(x.name)}</b> · ${forecastLabel(x.min,x.max)} <small>· ${esc(x.detail)}</small></span></div>`).join("")
      : header+`<div class="forecast-summary-empty">Sin rangos &gt;50 mm en esta ventana.</div>`;
  }

  const s=document.getElementById("statusText");
  if(s&&win!=="off"){
    const base=s.textContent.replace(/ · Pronóstico:.*$/,"");
    s.textContent=base+" · Pronóstico: "+rendered+" zona(s) operativa(s)";
  }
}

function parseOfficial(txt){
 const out=new Map(),lines=String(txt||"").split(/\n/);
 const rx=/^(Samaria|Gonzalez|Oxolotan|Tapijulapa|Teapa|Puyacatengo|San Joaquin|Pueblo Nuevo|Gaviotas|El Muelle|Porvenir|Macuspana|Salto de Agua|San Pedro|Boca del Cerro)\s+.+?\s+(-?\d+(?:\.\d+)?)\s+(?:\d+(?:\.\d+)?\s+)?(?:\d+(?:\.\d+)?\s+)?(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/i;
 for(const raw of lines){const m=raw.trim().match(rx);if(m)out.set(norm(m[1]),{critical:+m[3],overflow:+m[4],minimum:+m[5]})}
 return out;
}
function levelSeverity(r,off){
 let sev=0,reasons=[];
 if(off&&finite(r.ultimo_nivel)){
   const n=+r.ultimo_nivel;
   if(finite(off.overflow)&&n>=off.overflow){sev=3;reasons.push("nivel ≥ NAME")}
   else if(finite(off.critical)&&n>=off.critical){sev=Math.max(sev,2);reasons.push("nivel ≥ NAMO")}
   // 13-dic-2026 (Gilberto): San Pedro (Balancán) sólo a menos de 10 cm del NAMO.
   else if(finite(off.critical)&&(off.critical-n)<=margenNamoMapa(r.estacion)  /* 18-dic-2026: mismos márgenes que el bot de Telegram */){sev=Math.max(sev,1);reasons.push(motivoNamoMapa(r.estacion))}
 }
 const d24=finite(r.delta_24h)?+r.delta_24h:0,dre=finite(r.delta_reporte)?+r.delta_reporte:0;
 if(d24>=1||dre>=0.30){sev=Math.min(3,sev+1);reasons.push("ascenso rápido")}
 else if(d24>=0.50||dre>=0.15){sev=Math.max(sev,1);reasons.push("ascenso relevante")}
 // 1-dic-2026 (Gilberto: "verifica que los colores sean congruentes"): ya no se pinta amarillo sólo por la palabra "ascenso" del boletín
 // (San Joaquín subió 0.11 m en 24 h a 2.09 m del NAMO y el último reporte bajaba). Amarillo = ascenso relevante o cerca del NAMO.
 return{level:sev,reasons};
}
function combined(levelSev,rainSev){
 const rLevel=rainSev?.level??-1;
 let x=Math.max(levelSev.level,Math.min(3,rLevel)),reasons=[...levelSev.reasons];
 if(rainSev&&rainSev.level>=1)reasons.push("lluvia "+rainSev.label.toLowerCase()+" en la misma estación");
 if(levelSev.level>=1&&rLevel>=2)x=Math.min(3,Math.max(x,levelSev.level+1));
 return{level:x,reasons};
}
function namoDistanceText(value){
 if(!finite(value))return "s/d";
 const n=Number(value);
 if(Math.abs(n)<0.005)return "En NAMO (0.00 m)";
 return n<0?"Faltan "+fmt(-n)+" m para NAMO":"Supera NAMO por "+fmt(n)+" m";
}
function levelObservedText(r){
 const ts=r.ultima_actualizacion_real||r.fecha_hora;
 if(!ts)return "s/d";
 const d=new Date(ts);
 const shown=Number.isNaN(d.getTime())?String(ts):d.toLocaleString("es-MX",{timeZone:"America/Mexico_City",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false});
 return shown+(r.estado_dato==="heredado"?" · último dato válido conservado":"");
}
// La fuente agrupa San Joaquín como «Ríos de la Sierra», pero su río específico es Pichucalco.
function riverForStation(r){return norm(r?.estacion)==="san joaquin"?"Río Pichucalco":r?.rio||"s/d";}
// 22-dic-2026 (Gilberto): lectura de la misma estación de CONAGUA vía satélite GOES cuando es más reciente que el boletín (Macuspana,
// González, Boca del Cerro). Sólo informativa: no cambia color, NAMO ni Δ.
function goesNivelMapa(r){const g=(window.GOES_NIVELES?.estaciones||[]).find(x=>norm(x.estacion)===norm(r.estacion));if(!g||!finite(g.nivel_m))return"";
 const tg=Date.parse(g.hora_utc),to=Date.parse(r.ultima_actualizacion_real||r.fecha_hora||"");if(!(tg>to+20*60e3)||Date.now()-tg>3*3600e3)return"";
 return `<br><small>${fmt(g.nivel_m)} m a las ${new Date(tg).toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"America/Mexico_City"})} · GOES CONAGUA (satélite, sin validar)</small>`}
function popupLevel(r,off,sev,rain){
 return `<div class="popup-title">${esc(r.estacion)}</div><div class="popup-grid">
 <b>Río</b><span>${esc(riverForStation(r))}</span><b>Nivel</b><span>${fmt(r.ultimo_nivel)} m${goesNivelMapa(r)}</span>
 <b>Lectura real</b><span>${esc(levelObservedText(r))}</span>
 <b>Tendencia</b><span>${esc(r.tendencia||"s/d")}<br><small>calculada por el Modelo Hidrológico AMH-TAB con las lecturas de las últimas 6–24 h (no la publica CONAGUA)</small></span>
 <b>Δ reporte anterior</b><span>${fmt(r.delta_reporte)} m · desde la lectura válida previa</span>
 <b>Δ24 h</b><span>${fmt(r.delta_24h)} m · respecto de 24 h atrás</span>
 <b>Diferencia al NAMO</b><span><strong>${esc(namoDistanceText(r.distancia_namo))}</strong></span>
 <b>NAMO</b><span>${off?fmt(off.critical)+" m":"s/d"}</span>
 <b>NAME (máximo extraordinario)</b><span>${off?fmt(off.overflow)+" m":"s/d"}</span><b>Lluvia en estación</b><span>${rain?fmt(rain.mm,1)+" mm · "+esc(rain.source)+" · "+esc(rain.period):"s/d"}</span>
 <b>Alerta operativa</b><span><strong>${sev.level<0?"Sin dato":LEVEL_LABELS[sev.level]}</strong></span>
 <b>Razón</b><span>${esc(sev.reasons.join(" · ")||"seguimiento ordinario")}</span></div>`;
}
function popupRain(r,k){
 return `<div class="popup-title">${esc(r.name)}</div><div class="popup-grid"><b>Fuente</b><span>${esc(r.source)}</span>
 <b>Acumulado</b><span>${fmt(r.mm,1)} mm</span><b>Periodo</b><span>${esc(r.period)}${r.retained?" · Registro conservado del ciclo":""}</span>
 <b>Categoría</b><span>${esc(k.label)}</span><b>Hora</b><span>${esc(r.time||"s/d")}</span>${/^(huimanguillo \(inifap\)|emiliano zapata \(chable\))$/.test(norm(r.name))?`<b>Ubicación</b><span>Punto representativo de la localidad, NO coordenada instrumental CONAGUA.</span>`:""}${norm(r.name)==="maya berriozabal pcivilchiapas"?`<b>Ubicación</b><span>Cabecera de Berriozábal, Chiapas (referencia INEGI; coordenadas instrumentales de WeatherLink aún no verificadas).</span>`:""}${norm(r.name)==="juarez pcivilchiapas"?`<b>Ubicación</b><span>Cabecera de Juárez, Chiapas (punto referencial; coordenadas instrumentales pendientes de validar).</span><b>Calidad 24 h</b><span>Mínimo observado; consultar hora de la última lectura.</span>`:""}</div>`;
}
function stationRainForLevel(r,rains){
  const key=norm(r.estacion);
  const matches=rains.filter(rr=>norm(rr.name)===key&&finite(rr.mm));
  if(!matches.length)return null;
  // Si hay más de una fuente para la misma estación, usar el dato más reciente
  // y conservar la fuente y el periodo para que el usuario sepa qué representa.
  const best=matches.sort((a,b)=>{
    const ta=Date.parse(a.time||"")||0,tb=Date.parse(b.time||"")||0;
    return tb-ta;
  })[0];
  return {...best,...rainClass(best.mm),relation:"misma estación"};
}
function isChiapasOrGuatemala(r){
 const t=norm((r.name||"")+" "+(r.source||"")+" "+(r.location||""));
 return /chiapas|guatemala|peten|insivumeh/.test(t);
}
function insLevelRows(doc){
 // 30-nov-2026 (Gilberto): en "Datos relevantes" sólo las estaciones de Guatemala que alcanzan o rebasan su máximo de referencia estadística.
 return (doc?.estaciones||[]).filter(x=>x.estado_dato==="observado"&&finite(x.nivel_instantaneo_m)&&finite(x.nivel_referencia_max_m)&&Number(x.nivel_instantaneo_m)>=Number(x.nivel_referencia_max_m)).map(x=>({
   type:"INSIVUMEH nivel",name:x.estacion,river:x.rio||null,status:"Monitoreo",detail:`${fmt(x.nivel_instantaneo_m,2)} m · Máximo de referencia estadística: ${fmt(x.nivel_referencia_max_m,2)} m${finite(x.nivel_referencia_max_m)?` · Diferencia: ${Number(x.nivel_instantaneo_m)>=Number(x.nivel_referencia_max_m)?"+":""}${fmt(Number(x.nivel_instantaneo_m)-Number(x.nivel_referencia_max_m),2)} m`:""} · ${esc(x.rio||"río s/d")} · ${esc(x.ubicacion||"Guatemala")} · No equivale a NAMO ni a umbral de inundación`,priority:1
 }));
}
function insRainRows(doc){
 return (doc?.estaciones||[]).filter(x=>finite(x.precipitacion_24h_mm)).map(x=>{
   const k=rainClass(x.precipitacion_24h_mm);
   return {type:"INSIVUMEH lluvia",name:x.estacion,status:k.level>=1?k.label:"Monitoreo",detail:`${fmt(x.precipitacion_24h_mm,1)} mm / 24 h · Guatemala`,priority:k.level>=1?2:1};
 });
}

// 22-dic-2026 (Gilberto): «sistemas que pueden provocar lluvia», resumido del texto OFICIAL del SMN (pronóstico especial por cuencas 96 h).
const SISTEMAS_RX=[[/frente\s+fr[ií]o\s+(?:n[úu]m(?:ero)?\.?|no\.?|n\.?\s*[º°o])\s*(\d+)/gi,m=>'Frente Frío No. '+m[1]],[/frente\s+estacionario/gi,()=>'frente estacionario'],
 [/masa\s+de\s+aire\s+(polar|[áa]rtic[oa]|fr[ií]a)/gi,m=>'masa de aire '+m[1].toLowerCase()],[/evento\s+de\s+[«"]?norte/gi,()=>'evento de norte'],
 [/onda\s+tropical(?:\s+n[úu]m\.?\s*(\d+))?/gi,m=>'onda tropical'+(m[1]?' No. '+m[1]:'')],[/(hurac[áa]n|tormenta\s+tropical|depresi[óo]n\s+tropical)\s+([A-ZÁÉÍÓÚ][a-záéíóúñ]+)?/gi,m=>(m[1][0].toUpperCase()+m[1].slice(1).toLowerCase())+(m[2]&&/^[A-ZÁÉÍÓÚ]/.test(m[2])?' '+m[2]:'')],
 [/canal\s+de\s+baja\s+presi[óo]n/gi,()=>'canal de baja presión'],[/zona\s+de\s+baja\s+presi[óo]n|(?<!canal de )baja\s+presi[óo]n/gi,()=>'baja presión'],[/vaguada/gi,()=>'vaguada'],
 [/corriente\s+en\s+chorro/gi,()=>'corriente en chorro'],[/(?:ingreso|entrada|aporte)\s+de\s+humedad/gi,()=>'ingreso de humedad'],[/(?:inestabilidad|circulaci[óo]n)\s+atmosf[ée]rica/gi,()=>'inestabilidad atmosférica']];
function pintarSistemasSMN(p){const el=document.getElementById('sistemasSMN');if(!el)return;const s=p?.smn96,t=String(s?.resumen||'').replace(/\s+/g,' ').trim();if(!t){el.hidden=true;return}
 const L=[];for(const [rx,f] of SISTEMAS_RX)for(const m of t.matchAll(rx)){const x=f(m);if(!L.includes(x))L.push(x)}
 el.innerHTML='<b>Sistemas que pueden provocar lluvia:</b> '+esc(L.join(' · ')||'ver texto del SMN')+' <small title="'+esc(t)+'">(SMN, aviso '+esc(s.aviso||'s/d')+', '+esc(String(s.fecha||'').replace(/ del \d{4}\.?$/,''))+' '+esc(s.emision||'')+')</small>';el.hidden=false}
// 27-dic-2026: línea «Cómo se genera este mapa» con el número de estaciones de cada fuente del corte vigente.
function pintarFuentesMapa(){const el=document.getElementById("fuentesMapa"),F=window.FUENTES_MAPA;if(!el||!F)return;
 const n=(v,s,p)=>v+" "+(v===1?s:p),ex=window.EXCLUIR_LLUVIA||[],ll=F.conLl.filter(k=>!ex.some(x=>k===x||k.startsWith(x+" "))).length;   // sin las que no transmiten (isoyetas.js)
 const largo="<b>Cómo se genera:</b> con las lecturas de CONAGUA en estaciones convencionales ("+F.conNv+" de nivel y "+ll+" de lluvia: reporte horario, boletines y SIH)"+
  (F.goes!=null?", "+n(F.goes,"estación GOES","estaciones GOES")+" de CONAGUA (por satélite, cada 10 min)":"")+", "+n(F.wl,"estación WeatherLink","estaciones WeatherLink")+" vigentes y "+n(F.ins,"estación","estaciones")+" de INSIVUMEH (Guatemala). "+
  "Páginas oficiales: SMN (pronóstico de lluvia por cuencas), SIH-CONAGUA, INSIVUMEH y SEMAR (viento en la costa). "+
  "Modelos: Modelo Hidrológico AMH-TAB (niveles a 24–72 h, con lluvia de WeatherNext y del SMN), NOAA WAVEWATCH III (oleaje) y ECMWF IFS (viento). "+
  "Las isoyetas se interpolan con las estaciones; no hay estimación por satélite.";
 // 27-dic-2026 (Gilberto): en el celular, versión corta con los números; «Más» abre el texto completo (como el aviso del portal).
 const corto="<b>Cómo se genera:</b> CONAGUA "+F.conNv+" de nivel y "+ll+" de lluvia"+(F.goes!=null?" · "+F.goes+" GOES":"")+" · "+F.wl+" WeatherLink · "+F.ins+" INSIVUMEH · SMN y 3 modelos. <u>Más</u>";
 el.innerHTML='<span class="fm-corto">'+corto+'</span><span class="fm-largo">'+largo+'</span>';
 if(!el.dataset.toque){el.dataset.toque="1";el.addEventListener("click",()=>el.classList.toggle("fm-abierto"))}el.hidden=false}
window.addEventListener("load",()=>setTimeout(pintarFuentesMapa,1500));
async function load(){
 document.getElementById("statusText").textContent="Actualizando…";
const goesP=fetchJSON(C.urls.goesLevels).catch(()=>null),goesLluP=fetchJSON(C.urls.goesRain).catch(()=>null);
 const [levels,rainCon,climaCon,sihRain,weather,extra,f1,insRain,insLevels,publicSources,mapping,geojson]=await Promise.all([
   fetchJSON(C.urls.levels),fetchJSON(C.urls.rainConagua),fetchJSON(C.urls.climaConagua),fetchJSON(C.urls.sihRain),fetchJSON(C.urls.weather),fetchJSON(C.urls.weatherExtra),
   fetchText(C.urls.fuente1),fetchJSON(C.urls.insivumehRain),fetchJSON(C.urls.insivumehLevels),fetchJSON(C.urls.publicSources),fetchJSON(C.urls.forecastMapping),Promise.resolve(forecastGeojson)
 ]);
 window.GOES_NIVELES=await goesP;
 // 30-nov-2026: WeatherLink nuevas en revisión (en_prueba) no entran al mapa hasta validarse
 if(extra&&Array.isArray(extra.stations))extra.stations=extra.stations.filter(s=>!s.en_prueba);
 // 30-nov-2026: el contorno de subcuencas (estático) ya no detiene la carga del mapa: se pide una vez, en paralelo y con caché del navegador.
 if(!forecastGeojson&&!window.__geoSubcuencas){window.__geoSubcuencas=fetch(C.urls.forecastGeojson+"?v=2").then(r=>r.ok?r.json():null).catch(()=>null).then(g=>{if(g){forecastGeojson=g;try{renderForecast()}catch(e){}}else{window.__geoSubcuencas=null}})}
 // No borrar precipitaciones previamente dibujadas ante un fallo transitorio
 // del archivo primario del Agente: la capa se mantiene hasta la próxima consulta válida.
 if(!Array.isArray(rainCon)){
   document.getElementById("statusText").textContent="Lluvia CONAGUA: fuente temporalmente no disponible; se conserva la última visualización válida. Reintento automático cada 15 minutos.";
   return;
 }
 latestForecastData=publicSources;try{pintarSistemasSMN(publicSources)}catch(e){}
 forecastMapping=mapping;
 if(geojson)forecastGeojson=geojson;
 const off=parseOfficial(f1),rains=[],rainsHoy=[],seenConagua=new Set(),staleHourly=new Set(),currentCycle=cycle08();
 // Mantener exactamente el periodo del resumen del Agente: 24 h precedentes,
 // NO la columna "hoy desde 08:00" (que se reinicia a cero cada mañana).
 for(const r of Array.isArray(rainCon)?rainCon:[]){
   // 10-dic-2026 (Gilberto): "hoy desde las 08:00" va en su propia ventana; a las 24 h sólo el corte de las 08:00 (día cerrado 08-08).
   if(r.estado_hoy==="observado"&&finite(r.lluvia_hoy_desde_08_mm)&&+r.lluvia_hoy_desde_08_mm>=0&&cycle08(r.fecha_hora)===currentCycle)
     rainsHoy.push({name:r.estacion,source:"CONAGUA · reporte horario",mm:+r.lluvia_hoy_desde_08_mm,time:r.fecha_hora,vieja:Date.now()-Date.parse(r.fecha_hora)>90*60e3,location:(C.hourlyChiapasStations||[]).some(x=>norm(x)===norm(r.estacion))?"Chiapas":"Tabasco"});
   if(horaMX(r.fecha_hora)!==8)continue;
   if(r.estado_24h!=="observado"||!finite(r.lluvia_24h_precedentes_mm)||Number(r.lluvia_24h_precedentes_mm)<0)continue;
   // La lectura Peñitas >150 mm o advertida se excluye igual que en el Agente.
   if(norm(r.estacion)==="penitas"&&(Number(r.lluvia_24h_precedentes_mm)>150||r.advertencia))continue;
   const key=norm(r.estacion);
   // Un reporte horario de un ciclo 08:00–08:00 anterior (p. ej. el de 18:00 de ayer,
   // antes de que llegue el de hoy) NO debe bloquear al boletín vigente de la misma estación.
   if(cycle08(r.fecha_hora)===currentCycle)seenConagua.add(key);else staleHourly.add(key);
   rains.push({name:r.estacion,source:"CONAGUA · reporte horario",mm:+r.lluvia_24h_precedentes_mm,time:r.fecha_hora,period:ventanaDia(r.fecha_hora),location:(C.hourlyChiapasStations||[]).some(x=>norm(x)===key)?"Chiapas":"Tabasco"});
 }
 const replaceStaleHourly=key=>{
   if(!staleHourly.has(key))return;
   for(let i=rains.length-1;i>=0;i--)if(rains[i].source==="CONAGUA · reporte horario"&&norm(rains[i].name)===key)rains.splice(i,1);
   staleHourly.delete(key);
 };
 // Complemento de boletín OCFS/CONAGUA Tabasco, sin duplicar el reporte horario.
 const boletin=Array.isArray(climaCon?.conagua_tabasco)?climaCon.conagua_tabasco:[];
 const latestBulletin=boletin.map(r=>Date.parse(r.fecha_hora_mensaje||"")).filter(Number.isFinite).reduce((a,b)=>Math.max(a,b),0);
 for(const r of boletin){
   if(r.estado_dato!=="observado"||!finite(r.lluvia_24h_mm)||Number(r.lluvia_24h_mm)<0)continue;
   if(Date.parse(r.fecha_hora_mensaje||"")!==latestBulletin)continue;
   const key=norm(r.estacion);
   const previous=rains.find(x=>/CONAGUA/.test(x.source)&&norm(x.name)===key);
   if(previous&&(Date.parse(previous.time)||0)>=Date.parse(r.fecha_hora_mensaje))continue;
   if(previous){
     // Preserve a higher valid reading from this cycle before replacing the current observation.
     if(cycle08(previous.time)===currentCycle&&previous.mm>50)relevantRainInCycle([previous]);
     rains.splice(rains.indexOf(previous),1);
   }
   replaceStaleHourly(key);seenConagua.add(key);
   rains.push({name:r.estacion,source:"CONAGUA Tabasco · boletín",mm:+r.lluvia_24h_mm,time:r.fecha_hora_mensaje,period:ventanaDia(r.fecha_hora_mensaje),location:"Tabasco"});
 }
 // Boletín OCFS Frontera Sur (FUENTE1): sólo estaciones no representadas ya por CONAGUA vigente.
 // Las claves AFT (Tabasco) se traducen al nombre de estación usado en el mapa para georreferenciar
 // y evitar duplicados; las demás se listan en alertas y se cuentan "sin georreferencia" si >50 mm.
 const frontera=Array.isArray(climaCon?.frontera_sur)?climaCon.frontera_sur:[];
 const latestFrontera=frontera.map(r=>Date.parse(r.fecha_hora_mensaje||"")).filter(Number.isFinite).reduce((a,b)=>Math.max(a,b),0);
 for(const r of frontera){
   if(r.estado_dato!=="observado"||!finite(r.lluvia_24h_mm)||Number(r.lluvia_24h_mm)<0)continue;
   if(Date.parse(r.fecha_hora_mensaje||"")!==latestFrontera)continue;
   const name=C.fronteraSurCodes?.[String(r.codigo||"").toUpperCase()]||String(r.estacion||"").trim();
   const key=norm(name);
   if(!name||seenConagua.has(key))continue;
   replaceStaleHourly(key);seenConagua.add(key);
   rains.push({name,source:"CONAGUA OCFS Frontera Sur · boletín",mm:+r.lluvia_24h_mm,time:r.fecha_hora_mensaje,period:ventanaDia(r.fecha_hora_mensaje),location:/^AFT/i.test(r.codigo||"")?"Tabasco":"Chiapas"});
 }
 // SIH independiente: sólo estaciones no representadas por CONAGUA actual.
 const occupied=new Set(rains.filter(x=>/CONAGUA/.test(x.source)).map(x=>norm(x.name).replace(/\s*\([^)]*\)/g,"")));
 for(const r of sihRain?.estaciones_tabasco||[]){
   const mm=Number(r.precipitacion_24h_mm);
   if(!Number.isFinite(mm)||mm<0)continue;
   const name=String(r.estacion||"").replace(/,\s*Tab\..*$/i,"").trim();
   const key=norm(name);
   if(!name||occupied.has(key))continue;
   rains.push({name,source:"SIH-CONAGUA",mm,time:sihRain.fecha_fuente,period:ventanaDia(sihRain.fecha_fuente),location:"Tabasco"});
   occupied.add(key);
 }
 // 9-dic-2026 (Gilberto): WeatherLink con acumulado CONGELADO (mismo valor en 24, 48 y 72 h y 0 mm en 6 h; p. ej. San Cayetano Consola 51.3 mm)
 // no se muestra ni entra a isoyetas: es un contador detenido, no lluvia. Mismo criterio que la alerta de Telegram.
 window.wlCongelada=r=>{const a=r?.accumulations_mm||{};const v=Number(a["24"]);return finite(a["24"])&&v>=25&&Number(a["6"])===0&&Number(a["48"])===v&&Number(a["72"]??v)===v};
 for(const r of [...(weather?.stations||[]),...(extra?.stations||[])]){
   if(window.wlCongelada(r))continue;
   const a=r.accumulations_mm||{},base={name:r.nombre,source:"WeatherLink",time:r.observed_utc,location:r.ubicacion||"",latitude:r.latitude,longitude:r.longitude};
   if(finite(a.c08))rains.push({...base,mm:+a.c08,period:ventanaDia(r.c08_hasta_local||r.observed_utc),time:r.c08_hasta_local||r.observed_utc});   // 26-dic: el periodo es el del corte (c08_hasta_local), no la hora de la lectura
   if(finite(a.d08)&&!(Number(r.age_seconds)>3*3600))rainsHoy.push({...base,mm:+a.d08});
 }
 for(const r of insRain?.estaciones||[]){
   if(finite(r.precipitacion_24h_mm))rains.push({name:r.estacion,source:"INSIVUMEH",mm:+r.precipitacion_24h_mm,time:insRain.consultado_utc,period:"24 h del boletín INSIVUMEH (consultado "+fhV(new Date(insRain.consultado_utc))+")",location:"Guatemala"});
 }
 // 9-dic-2026 (Gilberto): la misma estación llega por dos vías (boletín y reporte horario) con nombre distinto: "EMILIANO ZAPATA (CHABLE)" y
 // "EMILIANO ZAPATA CHABLÉ", "TAPIJULAPA" y "Tapijulapa Tacotalpa". Se juntan si las palabras de un nombre están todas en el otro (sin acentos ni
 // paréntesis) y el dato es el mismo (±0.5 mm) o están a menos de 3 km. Se queda la del boletín (día 08:00-08:00) o la de mayor lluvia.
 {const tok=n=>new Set(String(n||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9 ]/g," ").split(/\s+/).filter(w=>w.length>1));
  const sub=(a,b)=>[...a].every(w=>b.has(w));const km=(p,q)=>p&&q?Math.hypot((p[0]-q[0])*111,(p[1]-q[1])*106):1e9;
  const pref=r=>/boletín/.test(r.source)?2:/SIH/.test(r.source)?1:0;const fuera=new Set();
  for(let i=0;i<rains.length;i++)for(let j=i+1;j<rains.length;j++){if(fuera.has(i)||fuera.has(j))continue;const A=rains[i],B=rains[j];
   if(A.source==="WeatherLink"&&B.source==="WeatherLink")continue;const ta=tok(A.name),tb=tok(B.name);if(!ta.size||!tb.size||!(sub(ta,tb)||sub(tb,ta)))continue;
   if(!(Math.abs(A.mm-B.mm)<=0.5||km(rainCoord(A),rainCoord(B))<3))continue;
   const quita=pref(A)!==pref(B)?(pref(A)>pref(B)?j:i):(A.mm>=B.mm?j:i);fuera.add(quita)}
  if(fuera.size){const q=rains.filter((_,i)=>!fuera.has(i));rains.length=0;rains.push(...q)}}
 // 13-dic-2026 (Gilberto, isoyeta de las 08:48 con una mancha de otro día): en las 24 h anteriores sólo entra el MISMO día hidrológico (el
// más reciente que ya cerró); un boletín, SIH o WeatherLink de un día anterior que todavía no se ha renovado queda fuera.
const finDia=r=>{const s=String(r.time||'');if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const d=new Date(s);if(isNaN(d))return null;
 const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(d),g=k=>p.find(x=>x.type===k).value;
 let f=new Date(Date.UTC(+g('year'),+g('month')-1,+g('day')));if(+g('hour')<8)f=new Date(f-864e5);return f.toISOString().slice(0,10)};
const diaCerrado=(()=>{const L=rains.filter(r=>r.source!=='INSIVUMEH').map(finDia).filter(Boolean).sort();return L[L.length-1]||null})();
const rainsDia=rains.filter(r=>r.source==='INSIVUMEH'||!diaCerrado||finDia(r)===diaCerrado);
rains.length=0;rains.push(...rainsDia);
const displayedRains=rains;
 // 27-dic-2026 (Gilberto: «falta decir con más claridad cómo se genera: cuántas estaciones convencionales, GOES, WeatherLink, páginas web y modelos»).
 // Sólo cuenta lo que este corte del mapa recibió; no cambia capas, alertas ni tarjetas. Si algo falla, la línea se queda oculta.
 try{const nn=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s*\([^)]*\)/g,"").trim();
  const conLl=new Set(rains.filter(r=>/CONAGUA|SIH/.test(r.source)).map(r=>nn(r.name)).filter(Boolean));
  const conNv=new Set((Array.isArray(levels)?levels:[]).filter(r=>r&&r.estacion&&finite(r.ultimo_nivel)).map(r=>nn(r.estacion)));
  const wl=new Set([...(weather?.stations||[]),...(extra?.stations||[])].filter(r=>!r.en_prueba&&!(Number(r.age_seconds)>7200)&&!(window.wlCongelada&&window.wlCongelada(r))).map(r=>nn(r.nombre)));
  const ins=new Set([...(insRain?.estaciones||[]),...(insLevels?.estaciones||[])].map(r=>nn(r.estacion)).filter(Boolean));
  window.FUENTES_MAPA={conLl:[...conLl],conNv:conNv.size,wl:wl.size,ins:ins.size,goes:null};
  goesLluP.then(g=>{const t=new Set();for(const r of g?.estaciones||[])if(Date.now()-Date.parse(r.hasta_utc||"")<=3*3600e3)t.add(nn(r.estacion));
   for(const r of window.GOES_NIVELES?.estaciones||[])if(r&&r.estacion)t.add(nn(r.estacion));window.FUENTES_MAPA.goes=t.size;pintarFuentesMapa()}).catch(()=>pintarFuentesMapa());
 }catch(e){console.warn("fuentes del mapa",e)}
 // 7-dic-2026: las isoyetas de 24 h usan la MISMA ventana para todas las fuentes: el día 08-08 cerrado (como CONAGUA, SIH y el modelo, V111bw).
 try{window.LLUVIA_24H_MAPA=rains.map(r=>({nombre:r.name,fuente:r.source,mm:r.mm,p:rainCoord(r)})).filter(r=>r.p);window.dispatchEvent(new Event("lluvia-24h"))}catch(e){console.warn("isoyetas",e)}

 levelLayer.clearLayers();rainLayer.clearLayers();upstreamLayer.clearLayers();forecastLayer.clearLayers();
 const alerts=[];let maxRain=null,maxLevel=-1,maxCombined=-1,shownRain=0,missingRainGeo=0;const levelCounts=[0,0,0,0];
 for(const rr of displayedRains){
   const k=rainClass(rr.mm);
   if(k.level>=1 && (!maxRain||k.level>maxRain.level))maxRain=k;
   if(k.level<1)continue; // sólo muy fuertes o superiores
   const p=rainCoord(rr);
   if(p){
     const marker=bindObservationPopup(L.marker(p,{icon:rainDot(k),title:rr.name,zIndexOffset:1000,mmGota:+rr.mm||0,colGota:k.color}),popupRain(rr,k));
     if(isChiapasOrGuatemala(rr))marker.addTo(upstreamLayer);else marker.addTo(rainLayer);
     shownRain++;
   }else{
     missingRainGeo++;
   }
   alerts.push({type:"Lluvia",win:"24",mm:+rr.mm,name:rr.name,status:k.label,detail:`${fmt(rr.mm,1)} mm · ${fuenteCorta(rr.source)} · ${periodoCorto(rr.period)}${rr.retained?" · registro conservado, no es lectura actual":""}`,priority:3+k.level});
 }
 // 24-dic-2026 (Gilberto: «dice sin lluvia arriba de 50 mm cuando ya hay registros»): además del día 08-08 cerrado, cuentan las fuentes en TIEMPO REAL
 // con >= 50 mm (antes 24 h corridas; desde 25-dic ventanas 06-06 / 08-08) (WeatherLink con lectura de <= 2 h y GOES de CONAGUA con dato de <= 3 h), con su gota y su periodo.
 {const goesLlu=await goesLluP,rt=[];
  // 25-dic-2026 (Gilberto: «24 horas corridas no sirve, se corta primero de 6:00 a 6:00 y luego de 8:00 a 8:00»): ventanas de norma
  const hMX=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',hour:'numeric',hourCycle:'h23'}).format(new Date()),c06h=hMX>=6&&hMX<8,RTP=c06h?'06:00 a 06:00':'08:00 a 08:00 (día cerrado)';window.__RTP=RTP;
  for(const w of [...(weather?.stations||[]),...(extra?.stations||[])]){const a=w.accumulations_mm||{},age=Number(w.age_seconds);
   const vW=c06h?a.c06:a.c08;if(w.en_prueba||vW==null||!Number.isFinite(+vW)||age>7200)continue;rt.push({name:w.nombre,source:'WeatherLink',mm:+vW,time:'',period:RTP,latitude:w.latitude,longitude:w.longitude})}
  for(const g of (goesLlu?.estaciones||[])){const vG=c06h?g.lluvia_06_06_mm:g.lluvia_dia_cerrado_mm;if(!(Date.now()-Date.parse(g.hasta_utc||'')<=3*3600e3)||vG==null||!Number.isFinite(+vG))continue;
   rt.push({name:g.estacion+' (GOES)',source:'CONAGUA por satélite (GOES)',mm:+vG,time:'',period:RTP,latitude:g.latitude,longitude:g.longitude})}
  const ya=new Set(displayedRains.filter(r=>rainClass(r.mm).level>=1).map(r=>norm(r.name)));
  for(const rr of rt.sort((a,b)=>b.mm-a.mm)){const k=rainClass(rr.mm);if(k.level<1||ya.has(norm(rr.name)))continue;ya.add(norm(rr.name));
   if(!maxRain||k.level>maxRain.level)maxRain=k;const p=rainCoord(rr);if(!p){missingRainGeo++;continue}
   const marker=bindObservationPopup(L.marker(p,{icon:rainDot(k),title:rr.name,zIndexOffset:1000}),popupRain(rr,k));
   if(isChiapasOrGuatemala(rr))marker.addTo(upstreamLayer);else marker.addTo(rainLayer);shownRain++;
   alerts.push({type:"Lluvia",win:"rt",mm:+rr.mm,name:rr.name,status:k.label,detail:`${fmt(rr.mm,1)} mm · ${fuenteCorta(rr.source)} · ${rr.period}`,priority:3+k.level})}}
 {const tmx=Math.max(...rainsHoy.filter(r=>!r.vieja).map(r=>Date.parse(r.time)).filter(Number.isFinite));window.__corteHoyDR=Number.isFinite(tmx)?tmx:null;}
 // 27-dic-2026 (Gilberto: «ahí debería ser la lluvia del día vigente»): la tarjeta «Lluvia» cuenta las estaciones del día en curso (desde las 08:00).
 let hoyMax=null,hoyN=0;
 {const vis=new Set();for(const rr of rainsHoy.sort((a,b)=>b.mm-a.mm)){const k=rainClass(rr.mm);if(k.level<1)continue;
   const id=[...String(rr.name).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9 ]/g," ").split(/\s+/)].filter(w=>w.length>1).sort().join(" ");
   if(vis.has(id))continue;vis.add(id);hoyN++;if(!hoyMax||k.level>hoyMax.level)hoyMax=k;
   alerts.push({type:"Lluvia",win:rr.vieja?"hoyc":"hoy",mm:+rr.mm,name:rr.name,status:k.label,detail:rr.vieja?`≥ ${fmt(rr.mm,1)} mm (mínimo) · CONAGUA · 08:00 a ${fhV(new Date(rr.time)).slice(-5)}; se completa con el reporte de las 6:00`:`${fmt(rr.mm,1)} mm · ${fuenteCorta(rr.source)} · 08:00 a ${fhV(new Date(rr.time)).slice(-5)}`,priority:3+k.level})}}
 for(const r of Array.isArray(levels)?levels:[]){
   const p=coord(r.estacion);if(!p)continue;
   const ls=levelSeverity(r,off.get(norm(r.estacion))),near=stationRainForLevel(r,rains),cs=combined(ls,near);
   maxLevel=Math.max(maxLevel,ls.level);maxCombined=Math.max(maxCombined,cs.level);
   if(ls.level>=0&&ls.level<levelCounts.length)levelCounts[ls.level]++;
   bindObservationPopup(L.marker(p,{icon:levelDot(cs.level),title:r.estacion}),popupLevel(r,off.get(norm(r.estacion)),cs,near)).addTo(levelLayer);
   if(cs.level>=1)alerts.push({type:"Río",name:r.estacion,river:riverForStation(r),status:LEVEL_LABELS[cs.level],tlec:Date.parse(r.ultima_actualizacion_real||r.fecha_hora||""),detail:"Nivel "+fmt(r.ultimo_nivel)+" m"+((t=>Number.isFinite(t)?" ("+fhV(new Date(t))+")":"")(Date.parse(r.ultima_actualizacion_real||r.fecha_hora||"")))+" · NAMO: "+namoDistanceText(r.distancia_namo)+" · "+(cs.reasons.join(" · ")||"seguimiento"),priority:5+cs.level});
 }

 // Niveles INSIVUMEH observados: visibles en la capa Aguas arriba.
 // La ubicación es referencial cuando la fuente sólo publica municipio/localidad.
 const usedGt={};
 for(const r of insLevels?.estaciones||[]){
   if(r.estado_dato!=="observado"||!finite(r.nivel_instantaneo_m))continue;
   let p=coord(r.estacion);
   if(!p)continue;
   const key=p.join(",");
   const n=usedGt[key]||0; usedGt[key]=n+1;
   if(n>0)p=[p[0]+0.015*n,p[1]+0.012*n];
   const maxRef=finite(r.nivel_referencia_max_m)?Number(r.nivel_referencia_max_m):null;
   const current=Number(r.nivel_instantaneo_m);
   let sev=0,reason="nivel observado INSIVUMEH";
   if(maxRef!==null){
     const ratio=current/maxRef;
     if(ratio>=1){sev=2;reason="sobre referencia máxima estadística"}
     else if(ratio>=0.90){sev=1;reason="cerca de referencia máxima estadística"}
   }
   const html=`<div class="popup-title">${esc(r.estacion)} · INSIVUMEH</div><div class="popup-grid">
     <b>Río</b><span>${esc(r.rio||"s/d")}</span>
     <b>Ubicación</b><span>${esc(r.ubicacion||"Guatemala")}</span>
     <b>Nivel</b><span>${fmt(r.nivel_instantaneo_m,2)} m</span>
     <b>Referencia</b><span>Máximo estadístico; no es NAMO ni umbral de inundación</span>
     <b>Referencia máx.</b><span>${maxRef===null?"s/d":fmt(maxRef,2)+" m"}</span>
     <b>Caudal</b><span>${finite(r.caudal_instantaneo_m3s)?fmt(r.caudal_instantaneo_m3s,2)+" m³/s":"s/d"}</span>
     <b>Dato</b><span>${esc(r.ultima_observacion_fuente||"s/d")}</span>
     <b>Nota</b><span>Ubicación geográfica referencial; la referencia máxima no equivale a umbral de inundación.</span>
   </div>`;
   bindObservationPopup(L.marker(p,{icon:levelDot(sev),title:r.estacion+" · INSIVUMEH"}),html).addTo(upstreamLayer);
 }
 // Guatemala: las lluvias >50 mm ya se incorporaron al listado general; conservar los niveles.
 alerts.push(...insLevelRows(insLevels));

 const levelText=x=>x<0?"Sin dato":LEVEL_LABELS[x];
 document.getElementById("rainAlert").textContent=hoyMax?"Precipitación relevante":"Sin lluvia >50 mm";
 document.getElementById("levelAlert").textContent=levelText(maxLevel);
 document.getElementById("combinedAlert").textContent=levelText(maxCombined);
 document.getElementById("rainDetail").textContent=(()=>{const M=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"],[y,m,d]=cycle08().split("-").map(Number),c=window.__corteHoyDR?" (corte "+fhV(new Date(window.__corteHoyDR)).slice(-5)+")":"";return hoyN+" estación(es) >50 mm · día en curso desde las 08:00 del "+d+" "+M[m-1]+c+" · día cerrado anterior: "+shownRain+" punto(s) en mapa"})()+(missingRainGeo?" · "+missingRainGeo+" sin georreferencia":"");
 document.getElementById("levelDetail").textContent=maxLevel>=0?levelCounts[maxLevel]+" estación(es) en "+LEVEL_LABELS[maxLevel].toLowerCase()+" · "+(Array.isArray(levels)?levels.length:0)+" estaciones reportadas":"Sin condición evaluable · "+(Array.isArray(levels)?levels.length:0)+" estaciones reportadas";
 document.getElementById("combinedDetail").textContent="Nivel + tendencia + lluvia >50 mm";

 // Orden de lectura: misma secuencia de sistemas que el Agente de Monitoreo.
 // Dentro de cada sistema: lluvia asociada y después nivel del río.
 // SEMAR Alvarado es una referencia costera del Papaloapan, NO del Tonalá.
 const rainFirst=a=>/lluvia/i.test(a.type||"")?0:1;
 function systemRank(a){
   const n=norm(a.name),type=norm(a.type);
   if(/alvarado/.test(n))return 5; // SEMAR Alvarado: Papaloapan, fuera de Tonalá.
   if(/el porvenir|el tigre/.test(n))return 4; // INSIVUMEH, alto Usumacinta.
   if(/tonala|san jose del carmen|agua dulce|aguadulcita|tancochapa|zanapa/.test(n))return 0;
   if(/samaria|gonzalez|carrizal|mezcalapa|platanar|penitas|ostuacan|juarez pcivilchiapas|impulsora|paso la mina|modesta|malpaso/.test(n))return 1;
   if(/oxolotan|tapijulapa|teapa|puyacatengo|san joaquin|pueblo nuevo|gaviotas|el muelle|porvenir$|amatan|pichucalco|ixhuatan|chapultenango|acala|berriozabal|cipat|reforma pcivilchiapas|san cayetano|villahermosa/.test(n))return 2;
   if(/tulija|puxcatan|chilapa|salto de agua|macuspana|palenque|sinai/.test(n))return 3;
   if(/usumacinta|boca del cerro|san pedro|el tigre|el porvenir|panzos|playa grande|cahabon|peten|chixoy|coban|machaquila|urrutia|yaxha|chil[oó]n|emiliano zapata/.test(n))return 4;
   if(/huimanguillo|inifap/.test(n))return 0;
   // INSIVUMEH se coloca en Usumacinta salvo estaciones identificadas arriba.
   if(type.includes("insivumeh"))return 4;
   return 5; // Referencias externas/sin adscripción validada, sin asociarlas a otra cuenca.
 }
 // En Usumacinta se respeta el tránsito: Guatemala/afluentes aguas arriba,
 // aportación Lacantún, después estaciones de Tabasco. Sin inferir lecturas.
 function usumacintaOrder(a){
   const n=norm(a.name),river=norm(a.river||""),type=norm(a.type||"");
   if(/boca del cerro/.test(n))return 30;
   if(/^san pedro$/.test(n))return 31;
   if(/lacantun/.test(n+" "+river))return 20;
   if(type.includes("insivumeh")||/el tigre|el porvenir|panzos|playa grande|cahabon|peten|chixoy|machaquila|urrutia|yaxha/.test(n))return rainFirst(a)?11:10;
   return 21;
 }
 // 8-dic-2026 (Gilberto): la lluvia va primero y de mayor a menor (mm); los ríos después, en el orden por sistema de siempre.
 alerts.sort((a,b)=>{
   const la=a.type==="Lluvia"&&Number.isFinite(a.mm),lb=b.type==="Lluvia"&&Number.isFinite(b.mm);
   if(la||lb){if(la&&lb)return b.mm-a.mm||String(a.name).localeCompare(String(b.name),"es");return la?-1:1}
   const sa=systemRank(a),sb=systemRank(b);
   return sa-sb||(sa===4?usumacintaOrder(a)-usumacintaOrder(b):rainFirst(a)-rainFirst(b))||
     (b.priority||0)-(a.priority||0)||String(a.name).localeCompare(String(b.name),"es");
 });
 const seen=new Set(),filtered=alerts.filter(a=>{const k=[a.type,a.name,a.detail].join("|");if(seen.has(k))return false;seen.add(k);return true});
 // 10-dic-2026 (Gilberto): una ventana con la lluvia de las 24 h anteriores (día 08-08 cerrado), otra con la de hoy desde las 08:00 y otra con los ríos.
 // 15-dic-2026 (Gilberto): mismo tipo de letra y tamaño en las tres tablas, nombres con el mismo formato (no MAYÚSCULAS de unas fuentes y
 // minúsculas de otras), referencia geográfica bajo cada estación (municipio/localidad; catálogo del Agente) y ríos como «río Pichucalco
 // (San Joaquín)» (regla de nomenclatura del 13-dic). Fuente y periodo abreviados igual en todas las filas.
 const tabla=(tit,L,vacio)=>`<h3 class="dr-tit">${esc(tit)}</h3>`+(L.length?`<table class="dr-tabla"><colgroup><col style="width:14%"><col style="width:28%"><col style="width:14%"><col style="width:44%"></colgroup><thead><tr><th>Tipo</th><th>Estación</th><th>Condición</th><th>Dato relevante</th></tr></thead><tbody>${L.map(a=>{const u=ubicEstDR(a.name);return `<tr><td>${esc(a.type)}</td><td><b>${esc(a.type==="Río"?rioEstDR(a.name):nombreEstDR(a.name))}</b>${u?`<br><small class="muted">${esc(u)}</small>`:""}</td><td>${esc(a.status)}</td><td>${esc(a.detail)}</td></tr>`}).join("")}</tbody></table>`:`<p class="muted">${esc(vacio)}</p>`);
 const hoyIni=(()=>{const c=cycle08();const[y,m,d]=c.split("-").map(Number);return `${d} ${MESES_V[m-1]}`})();
 document.getElementById("alertsTable").innerHTML=
   tabla(`${(+new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',hour:'numeric',hourCycle:'h23'}).format(new Date())<8)?'Lluvia del día en curso (día hidrológico 08:00–08:00), desde las 08:00 del ':'Lluvia de hoy desde las 08:00 del '}${hoyIni}${window.__corteHoyDR?` (corte parcial de las ${fhV(new Date(window.__corteHoyDR)).slice(-5)})`:" (corte parcial)"}`,filtered.filter(a=>a.win==="hoy"),"Sin lluvia muy fuerte (50 mm o más) desde las 08:00.")+
   tabla((()=>{const ts=filtered.filter(a=>a.type!=="Lluvia"&&Number.isFinite(a.tlec)).map(a=>a.tlec);return ts.length?`Ríos (lectura del ${fhV(new Date(Math.max(...ts)))} h)`:"Ríos"})(),filtered.filter(a=>a.type!=="Lluvia"),"Sin ríos con señal de atención.")+
   tabla("Lluvia de "+(window.__RTP||"08:00 a 08:00 (día cerrado)")+" en estaciones de tiempo real (GOES y WeatherLink)",filtered.filter(a=>a.win==="rt"),"Sin lluvia muy fuerte (50 mm o más) de "+(window.__RTP||"08:00 a 08:00")+" en las estaciones de tiempo real.")+
   (filtered.some(a=>a.win==="hoyc")?tabla("CONAGUA sin reporte desde las 18:00 (lluvia mínima; se completa con el reporte de las 6:00)",filtered.filter(a=>a.win==="hoyc"),""):"")+
   tabla("Lluvia de las 24 h anteriores (día cerrado de 08:00 a 08:00)",filtered.filter(a=>a.win==="24"),"Sin lluvia muy fuerte (50 mm o más) en las 24 h anteriores.");
 document.getElementById("statusText").textContent=document.documentElement.classList.contains("en-iframe")?"":"Datos del Modelo Hidrológico AMH-TAB · niveles: "+(()=>{let u="";(Array.isArray(levels)?levels:[]).forEach(r=>{const v=r.ultima_actualizacion_real||r.fecha_hora||"";if(v>u)u=v});return u?u.slice(8,10)+"/"+u.slice(5,7)+" "+u.slice(11,16):"s/d"})()+" (última lectura real) · consultado "+new Date().toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit",timeZone:"America/Mexico_City"});
 // 21-dic-2026 (Gilberto): "recupera la capa del pronóstico SMN de las cuencas": al recargar volvía a «Oculto». Ahora recuerda la ventana
 // elegida y, si nunca se eligió, abre en la ventana con más lluvia del aviso SMN (las zonas sólo se pintan si superan 50 mm).
 try{const sel=document.getElementById("forecastWindow"),g=localStorage.getItem("mapaSMNventana");
  if(sel&&!sel.dataset.auto){sel.dataset.auto="1";
   const V=latestForecastData?.smn96?.ventanas||{},mx=w=>Math.max(0,...Object.values(V[w]||{}).map(v=>Number(v?.max_mm)||0));
   if(g&&[...sel.options].some(o=>o.value===g))sel.value=g;
   else{const w=["0-24","24-48","48-72","72-96"].filter(k=>V[k]).sort((a,b)=>mx(b)-mx(a))[0];if(w&&mx(w)>0)sel.value=w}}}catch(e){}
 await renderForecast();
 }
document.getElementById("showLevels").addEventListener("change",e=>e.target.checked?levelLayer.addTo(map):map.removeLayer(levelLayer));
document.getElementById("showRain").addEventListener("change",e=>e.target.checked?rainLayer.addTo(map):map.removeLayer(rainLayer));
document.getElementById("showUpstream").addEventListener("change",e=>e.target.checked?upstreamLayer.addTo(map):map.removeLayer(upstreamLayer));
document.getElementById("forecastWindow").addEventListener("change",e=>{try{localStorage.setItem("mapaSMNventana",e.target.value)}catch(_){}renderForecast();});
setTimeout(()=>map.invalidateSize(true),250);window.addEventListener("resize",()=>map.invalidateSize(false));

// ---- 15-dic-2026: formato uniforme de "Datos relevantes" ----
let UBIC_DR={};
function nombreEstDR(s){let x=String(s||"").trim();const pc=/pcivilchiapas/i.test(x);x=x.replace(/\s*pcivilchiapas\s*/i," ").trim();
 if(x===x.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]{3}/.test(x))x=x.toLowerCase().replace(/(^|[\s(\-\/])([a-záéíóúñ])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|Y|El)\b/g,w=>w.toLowerCase()).replace(/^(de|del|la|las|los|el)\b/,w=>w[0].toUpperCase()+w.slice(1)).replace(/\bPte\b/,"Puente").replace(/\((Inifap|Cfe|Semar|Obs-Tb)\)/i,m=>m.toUpperCase());
 return pc?x+" (PC Chiapas)":x}
const RIO_DR={"teapa":"río Teapa","puyacatengo":"río Puyacatengo","oxolotan":"río Oxolotán","samaria":"río Samaria","san pedro":"río San Pedro",
 "san joaquin":"río Pichucalco (San Joaquín)","pichucalco":"río Pichucalco (San Joaquín)","tapijulapa":"río Tacotalpa (Tapijulapa)","pueblo nuevo":"río La Sierra (Pueblo Nuevo)",
 "gaviotas":"río Grijalva (Gaviotas)","el muelle":"río Grijalva (El Muelle)","porvenir":"río Grijalva (Porvenir)","gonzalez":"río Carrizal (González)",
 "macuspana":"río Puxcatán (Macuspana)","salto de agua":"río Tulijá (Salto de Agua)","boca del cerro":"río Usumacinta (Boca del Cerro)","penitas":"río Mezcalapa (Peñitas)"};
const nDR=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function rioEstDR(s){return RIO_DR[nDR(s)]||nombreEstDR(s)}
function ubicEstDR(s){s=String(s||"").replace(/\s*\(GOES\)\s*$/i,"");const k=nDR(s).replace(/pte/,"puente").replace(/(pcivilchiapas|pcivil|inifap|obstb|conagua)/g,"").replace(/[^a-z0-9]/g,"");return UBIC_DR[k]?.texto||""}
function fuenteCorta(s){s=String(s||"");return /weatherlink/i.test(s)?"WeatherLink":/goes/i.test(s)?"GOES (CONAGUA)":/ocfs|frontera sur/i.test(s)?"CONAGUA OCFS":/sih/i.test(s)?"CONAGUA SIH":/conagua/i.test(s)?"CONAGUA":s}
function periodoCorto(p){const m=String(p||"").match(/08:00 del (\d+ \w+) a las 08:00 del (\d+ \w+)/);return m?`${m[1]} 08:00 a ${m[2]} 08:00`:String(p||"")}
fetch(MAP_CONFIG.urls.ubicaciones+"?v="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.estaciones){UBIC_DR=j.estaciones;try{load()}catch(e){}}}).catch(()=>{});
load();setInterval(load,15*60*1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)load()});
})();
// 24-dic-2026: la barra de opacidad del mapa también aplica al pronóstico SMN
window.addEventListener('mapa-opacidad',()=>{try{forecastLayer.eachLayer(g=>{(g.eachLayer?g:{eachLayer:f=>f(g)}).eachLayer(l=>{if(l.setStyle&&l.options&&l.options.fill)l.setStyle({fillOpacity:.18*(window.MAPA_OP??.9)/.9})})})}catch(e){}});
