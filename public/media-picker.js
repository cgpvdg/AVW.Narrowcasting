import {mediaUrl} from './api-client.js';
export function bindMediaPicker({form,media,escapeHtml}) {
 const field=form.elements.namedItem('media'), chosen=form.querySelector('#chosen-media');
 const all=media.map(m=>({...m,url:'/media/'+m.id}));
 const preview=m=>m.type.startsWith('video')?`<video src="${escapeHtml(mediaUrl(m.url))}" controls preload="metadata" aria-label="${escapeHtml(m.name)}"></video>`:`<img src="${escapeHtml(mediaUrl(m.url))}" alt="${escapeHtml(m.name)}" loading="lazy">`;
 function update(){const m=all.find(m=>m.url===field.value);chosen.innerHTML=m?`<div class="selected-media">${preview(m)}<span>${escapeHtml(m.name)}</span></div>`:'<p class="muted">Nog geen afbeelding of video gekozen.</p>';form.querySelector('#clear-media').hidden=!field.value}
 form.querySelector('#clear-media').onclick=()=>{field.value='';update()};
 form.querySelector('#choose-media').onclick=()=>{
  const dialog=document.createElement('dialog');dialog.className='media-picker';dialog.setAttribute('aria-labelledby','picker-title');
  dialog.innerHTML=`<div class="panel-head"><h2 id="picker-title">Kies een afbeelding of video</h2><button type="button" class="secondary" data-close>Sluiten</button></div><p class="muted">Bekijk het bestand en klik op Kiezen. Upload nieuwe afbeeldingen via de mediabibliotheek.</p><label>Zoeken<input type="search" placeholder="Bestandsnaam…"></label><div class="library"></div>`;
  const render=()=>{const query=dialog.querySelector('input').value.toLocaleLowerCase('nl');const matching=all.filter(m=>m.name.toLocaleLowerCase('nl').includes(query));dialog.querySelector('.library').innerHTML=matching.map(m=>`<article class="media-card ${field.value===m.url?'is-selected':''}">${preview(m)}<p>${escapeHtml(m.name)}</p><button type="button" data-url="${escapeHtml(mediaUrl(m.url))}">${field.value===m.url?'✓ Geselecteerd':'Kiezen'}</button></article>`).join('')||'<p class="empty">Geen bestanden gevonden.</p>';dialog.querySelectorAll('[data-url]').forEach(b=>b.onclick=()=>{field.value=new URL(b.dataset.url,location.origin).pathname;update();dialog.close()})};
  document.body.append(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.querySelector('input').oninput=render;dialog.onclose=()=>dialog.remove();render();dialog.showModal();
 };
 update();
}
