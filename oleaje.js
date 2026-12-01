/* Oleaje en el Mapa operativo (29-nov-2026). Lee data/oleaje/latest.json y referencias.json del Agente (NOAA WAVEWATCH III, ERDDAP,
 * cada 6 h), igual que el modelo (V111bq/V111fa): por tramo de costa, altura significante (Hs) máxima de las próximas 72 h comparada con
 * el Frente Frío No. 2 (IPCET, 19-oct-2026): ≥ 100 % del FF2 rojo, ≥ 75 % naranja, menos gris. Celda de 0.5°: aviso regional. */
(()=>{'use strict';
const BASE=(window.MAP_CONFIG?.sourceBase||'/Agente-Hidrometeorologico-Cloud')+'/data/oleaje/';
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hora=t=>{const d=new Date(t);return isNaN(d)?'s/d':d.toLocaleString('es-MX',{timeZone:'America/Mexico_City',weekday:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})};
let map=null,capa=null,activo=true,D=null,R=null;
async function cargar(){const J=u=>fetch(u+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
 [D,R]=await Promise.all([J(BASE+'latest.json'),J(BASE+'referencias.json')]);pintar()}
function pintar(){if(!map||!window.L)return;if(capa){map.removeLayer(capa);capa=null}if(!activo||!D?.tramos)return;
 const ref=R?Object.values(R)[0]||{}:{},g=[];
 // 1-dic-2026 (Gilberto): con zoom los círculos quedaban en tierra (el punto de referencia es la costa o la barra). Se dibujan ~3 km mar adentro.
 const MAR={'Tonalá':[18.245,-94.14],'Sánchez Magallanes':[18.33,-93.86],'Barra de Tupilco':[18.45,-93.44],'Chiltepec':[18.465,-93.1],'Frontera':[18.67,-92.66]};
 for(const [n,p] of Object.entries(D.tramos)){const k=Object.keys(MAR).find(x=>n.startsWith(x));const c=k?MAR[k]:(Array.isArray(p.costa)?[p.costa[0]+0.03,p.costa[1]]:null);if(!Array.isArray(c))continue;const mx=p.max72,rf=ref[n],q=(mx&&rf)?mx.Hs/rf.Hs_max:NaN;
  const col=q>=1?'#c00000':q>=0.75?'#ff9500':'#607d8b',txt=q>=1?'como el FF2 o más':q>=0.75?'cerca del FF2 ('+Math.round(100*q)+' %)':Number.isFinite(q)?Math.round(100*q)+' % del FF2':'';
  const pop='<b>'+esc(n)+'</b><br>Oleaje (Hs) ahora: '+(p.actual?p.actual.Hs.toFixed(1)+' m':'s/d')+'<br>Máximo 72 h: <b>'+(mx?mx.Hs.toFixed(1)+' m</b> ('+esc(hora(mx.t))+')':'s/d</b>')+(txt?'<br>'+esc(txt):'')+
   (rf?'<br>Frente Frío No. 2: '+rf.Hs_max.toFixed(1)+' m':'')+'<br><small>NOAA WAVEWATCH III, celda de 0.5°: aviso regional, no resuelve la rompiente. Pronóstico descargado el '+esc(hora(D.generado_utc))+'.</small>';
  g.push(L.circleMarker(c,{radius:8,color:'#fff',weight:2,fillColor:col,fillOpacity:.95}).bindPopup(pop).bindTooltip(mx?mx.Hs.toFixed(1)+' m':'s/d',{permanent:true,direction:'right',offset:[8,0],className:'ola-et'}))}
 capa=L.layerGroup(g).addTo(map)}
function controles(){const ctl=document.querySelector('.controls');if(!ctl||document.getElementById('showOleaje'))return!!document.getElementById('showOleaje');
 const lb=document.createElement('label');lb.innerHTML='<input type="checkbox" id="showOleaje" checked> Oleaje';
 const ref=document.getElementById('showUpstream')?.closest('label');ref?ref.after(lb):ctl.prepend(lb);
 lb.querySelector('input').addEventListener('change',e=>{activo=e.target.checked;pintar()});
 const simb=document.querySelector('.map-overlay-legend');if(simb&&!simb.querySelector('.ola-simb')){const d=document.createElement('div');d.className='map-overlay-row ola-simb';
  d.innerHTML='<span><b>Oleaje (círculo, máximo 72 h):</b> <i class="ola-c" style="background:#c00000"></i> como el Frente Frío No. 2 o más · <i class="ola-c" style="background:#ff9500"></i> cerca (≥ 75 %) · <i class="ola-c" style="background:#607d8b"></i> menor</span>';simb.appendChild(d)}
 return true}
function inicio(){map=window.TONALA_MAP;if(!map||!window.L)return false;if(!controles())return false;pintar();return true}
const t=setInterval(()=>{if(inicio())clearInterval(t)},700);cargar();setInterval(cargar,30*60e3);
})();
