import {apiFetch} from './api-client.js';
function plainText(html){const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('script,style').forEach(el=>el.remove());return doc.body.textContent?.trim()||''}
function safeImage(url){try{const parsed=new URL(url);return parsed.protocol==='https:'&&parsed.hostname==='images.nu.nl'?parsed.href:''}catch{return ''}}
let saved=[],lastFetch=0,pending;
export async function showNews(container){
 if(!container)return;
 if(!saved.length){try{saved=JSON.parse(localStorage.getItem('avw-news')||'[]')}catch{}}
 const render=(stale=false)=>{container.replaceChildren();for(const article of saved.slice(0,5)){const row=document.createElement('article');row.className='news-entry';const title=document.createElement('strong');title.textContent=article.title;row.append(title);if(article.date){const time=document.createElement('small');const d=new Date(article.date);if(Number.isFinite(+d))time.textContent=new Intl.DateTimeFormat('nl-NL',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Amsterdam'}).format(d);row.append(time)}container.append(row)}if(stale||!saved.length){const note=document.createElement('p');note.className='feed-note';note.textContent=saved.length?'Bewaard nieuws · verbinding tijdelijk niet beschikbaar':'Nieuws is tijdelijk niet beschikbaar.';container.append(note)}};
 if(saved.length)render();
 if(Date.now()-lastFetch<300000)return;
 try{pending??=apiFetch('/api/news',{signal:AbortSignal.timeout(12000)}).then(async response=>{if(!response.ok)throw Error('RSS');const doc=new DOMParser().parseFromString(await response.text(),'application/xml');if(doc.querySelector('parsererror'))throw Error('XML');const result=Array.from(doc.querySelectorAll('item')).slice(0,10).map(item=>({title:item.querySelector('title')?.textContent||'',date:item.querySelector('pubDate')?.textContent||'',description:plainText(item.querySelector('description')?.textContent||''),image:safeImage(item.querySelector('enclosure')?.getAttribute('url')||'')})).filter(i=>i.title);if(!result.length)throw Error('Empty feed');return result});saved=await pending;lastFetch=Date.now();try{localStorage.setItem('avw-news',JSON.stringify(saved))}catch{}render()}catch{render(true)}finally{pending=null}
}
export function fitWeather(root){const frame=root.querySelector('.weather-frame');if(!frame)return()=>{};const resize=()=>{const scale=frame.clientWidth/550;frame.style.height=`${512*scale}px`;frame.querySelector('iframe').style.transform=`scale(${scale})`};const observer=new ResizeObserver(resize);observer.observe(frame);resize();return()=>observer.disconnect()}

export function startFeaturedNews(root){
 const feature=root.querySelector('[data-featured-news]'),headlines=root.querySelector('[data-news-headlines]');
 if(!feature||!headlines)return()=>{};
 let stopped=false,timer,index=0;
 const render=()=>{
  if(stopped||!root.isConnected)return;
  if(!saved.length){feature.textContent='Nieuws is tijdelijk niet beschikbaar.';return}
  const article=saved[index%saved.length];feature.replaceChildren();feature.classList.toggle('has-image',Boolean(article.image));headlines.replaceChildren();
  if(article.image){const image=document.createElement('img');image.src=article.image;image.alt='';image.className='featured-news-image';image.onerror=()=>{image.remove();feature.classList.remove('has-image')};feature.append(image)}
  const copy=document.createElement('div');copy.className='featured-news-copy';
  const source=document.createElement('span');source.className='eyebrow';source.textContent='NU.nl · Uitgelicht';
  const title=document.createElement('h1');title.textContent=article.title;
  copy.append(source,title);
  if(article.description){const description=document.createElement('p');description.textContent=article.description;copy.append(description)}
  feature.append(copy);
  const first=Math.floor((index%saved.length)/5)*5;
  saved.slice(first,first+5).forEach((item,offset)=>{const row=document.createElement('article');row.className='news-entry'+(first+offset===index%saved.length?' is-current':'');const heading=document.createElement('strong');heading.textContent=item.title;row.append(heading);if(first+offset===index%saved.length){row.setAttribute('aria-current','true');const label=document.createElement('small');label.textContent='Nu uitgelicht';row.append(label)}headlines.append(row)});
 };
 // Reuse the shared feed cache and fetch path, including the offline fallback.
 const loader=document.createElement('div');
 showNews(loader).then(()=>{if(stopped)return;render();timer=setInterval(()=>{index++;render()},10000)});
 return()=>{stopped=true;clearInterval(timer)};
}
