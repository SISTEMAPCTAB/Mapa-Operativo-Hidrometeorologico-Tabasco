/* 8-dic-2026 (Gilberto): "que este cuadro tenga la opción de copiar como imagen". Botón sobre "Datos relevantes o de preocupación":
   copia al portapapeles un PNG con el título, la tabla, la hora del corte y la fuente; si el navegador no deja copiar imágenes
   (algunos celulares), descarga el PNG. Mismo método que las tablas del portal (html2canvas, fuente que existe igual en pantalla y lienzo). */
(function(){
 const FUENTE='"Helvetica Neue",Helvetica,Arial,sans-serif';
 function nombre(){const d=new Date();return 'datos-relevantes-'+d.toISOString().slice(0,16).replace(/[:T]/g,'-')+'.png'}
 function bajar(b){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nombre();document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
 function imagen(sec){
  if(typeof window.html2canvas!=='function')return Promise.reject(new Error('sin html2canvas'));
  const tabla=sec.querySelector('#alertsTable');const ancho=Math.ceil(Math.max(tabla.scrollWidth,tabla.getBoundingClientRect().width,520))+24;
  const st=document.createElement('div');st.style.cssText='position:absolute;left:0;top:0;z-index:-99999;pointer-events:none;background:#fff;padding:14px 12px;width:'+ancho+'px;font-family:'+FUENTE+';color:#173a66';
  const corte=(document.getElementById('statusText')?.textContent||document.querySelector('.update-note')?.textContent||'').trim();
  st.innerHTML='<div style="font-size:18px;font-weight:700;margin-bottom:6px"><b>Datos relevantes o de preocupación</b></div>';
  const t=tabla.cloneNode(true);t.removeAttribute('id');t.className='';t.style.cssText='max-width:none;max-height:none;overflow:visible;height:auto';t.querySelectorAll('*').forEach(e=>{e.style.fontFamily=FUENTE});st.appendChild(t);
  const pie=document.createElement('div');pie.style.cssText='margin-top:8px;font:11px '+FUENTE+';color:#5e646a';
  pie.textContent=(corte||'Modelo Hidrológico AMH-TAB')+' · modhidrologicotabrsamh.tech';st.appendChild(pie);
  document.body.appendChild(st);
  return window.html2canvas(st,{backgroundColor:'#ffffff',scale:2,logging:false,width:Math.ceil(st.getBoundingClientRect().width),height:Math.ceil(st.getBoundingClientRect().height*1.15)+40,windowWidth:Math.max(innerWidth,st.scrollWidth+30),windowHeight:Math.max(innerHeight,Math.ceil(st.getBoundingClientRect().height)+30)})
   .then(c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('PNG')),'image/png'))).finally(()=>st.remove());
 }
 function aviso(btn,t){const o=btn.textContent;btn.textContent=t;btn.disabled=true;setTimeout(()=>{btn.textContent=o;btn.disabled=false},2200)}
 async function copiar(btn){const sec=btn.closest('section.panel');let p;
  try{p=imagen(sec);
   if(navigator.clipboard?.write&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'image/png':p})]);aviso(btn,'Imagen copiada');return}
   bajar(await p);aviso(btn,'PNG descargado')}
  catch(e){try{if(p){bajar(await p);aviso(btn,'PNG descargado');return}}catch(_){}console.warn('copiar tabla',e);aviso(btn,'No disponible')}}
 function poner(){const tabla=document.getElementById('alertsTable');if(!tabla||document.getElementById('copiarRelevantes'))return;
  const b=document.createElement('button');b.type='button';b.id='copiarRelevantes';b.textContent='Copiar como imagen';
  b.style.cssText='margin:0 0 8px;padding:6px 12px;border-radius:8px;border:1px solid #2b6a8a;background:#fff;color:#2b6a8a;font:600 13px sans-serif;cursor:pointer';
  b.addEventListener('click',()=>copiar(b));tabla.parentNode.insertBefore(b,tabla)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poner);else poner();
})();
