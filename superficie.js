/* Selector único "Superficie" (29-nov-2026): reemplaza los selectores de isoyetas e isotermas para que sólo haya una superficie a la vez
 * y la barra de controles ocupe menos en el celular. Mueve los selectores originales (ocultos) para no duplicar lógica. */
(()=>{'use strict';
const OPC=[['none','Ninguna'],['h24','Lluvia 24 h'],['d08','Lluvia desde las 8:00'],['temp','Temperatura actual'],['calor','Sensación térmica']];
function armar(){
 const iy=document.getElementById('showIsoyetas'),it=document.getElementById('showIsotermas');if(!iy||!it||document.getElementById('superficieSel'))return !!document.getElementById('superficieSel');
 [iy,it].forEach(x=>x.closest('label').style.display='none');
 const lb=document.createElement('label');lb.className='forecast-control';
 lb.innerHTML='Superficie <select id="superficieSel" aria-label="Superficie del mapa">'+OPC.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>';
 iy.closest('label').before(lb);const sel=lb.querySelector('select');
 const fijar=(el,v)=>{if(el.value!==v){el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}};
 const actual=()=>it.value!=='off'?it.value:iy.value!=='off'?iy.value:'none';
 sel.value=actual();
 sel.addEventListener('change',()=>{const v=sel.value;
  if(v==='temp'||v==='calor'){fijar(iy,'off');fijar(it,v)}else if(v==='none'){fijar(iy,'off');fijar(it,'off')}else{fijar(it,'off');fijar(iy,v)}
  try{localStorage.setItem('mapaIsoyetas',iy.value)}catch(e){}});
 new MutationObserver(()=>{sel.value=actual()});document.addEventListener('change',e=>{if(e.target===iy||e.target===it)sel.value=actual()});
 return true}
const t=setInterval(()=>{if(armar())clearInterval(t)},500);
})();
/* 29-nov-2026: leyenda de la superficie minimizable (se recuerda) y Simbología en columnas en pantallas anchas. */
(()=>{'use strict';
// 21-dic-2026 (Gilberto): en el celular la leyenda abre minimizada (sólo en el celular; en la computadora sigue como antes). Cada uno recuerda lo suyo.
const CEL=innerWidth<700,KEY=CEL?'mapaLeyMinCel':'mapaLeyMin';
let min=CEL;try{const v=localStorage.getItem(KEY);if(v!==null)min=v==='1'}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest('.ley-min');if(!b)return;e.preventDefault();e.stopPropagation();min=!min;
 try{localStorage.setItem(KEY,min?'1':'0')}catch(_){}aplicar()},true);
function aplicar(){document.body.classList.toggle('leyendas-min',min);document.querySelectorAll('.iso-leyenda').forEach(el=>{el.classList.toggle('min',min);const b=el.querySelector('.ley-min');if(b){b.textContent=min?'+':'–';b.title=min?'Mostrar leyenda':'Minimizar'}})}
function simbologia(){const a=document.querySelector('.map-overlay-legend');if(!a||a.dataset.cols)return;a.dataset.cols='1';
 const subs=[...a.querySelectorAll(':scope > .map-overlay-sub')],grids=[...a.querySelectorAll(':scope > .legend-grid')];if(subs.length<2||grids.length<2)return;
 const cols=document.createElement('div');cols.className='simb-cols';
 for(let i=0;i<2;i++){const c=document.createElement('div');c.className='simb-col';
  // cada par (ícono + texto) en una sola pieza para acomodarlos en renglón
  const g=grids[i],k=[...g.children];g.innerHTML='';for(let j=0;j<k.length;j+=2){const it=document.createElement('span');it.className='simb-item';it.append(k[j]);if(k[j+1])it.append(k[j+1]);g.appendChild(it)}
  c.append(subs[i],g);cols.appendChild(c)}
 const extra=document.createElement('div');extra.className='simb-col simb-notas';a.querySelectorAll(':scope > .map-overlay-note, :scope > .map-overlay-row').forEach(n=>extra.appendChild(n));cols.appendChild(extra);
 a.querySelector('.map-overlay-title')?.after(cols)}
setInterval(()=>{aplicar();simbologia()},800);
})();
