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
