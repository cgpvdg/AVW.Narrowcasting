import {mediaUrl} from './api-client.js';
export const layouts={standard:'Standaard · content met agenda',fullscreen:'Fullscreen · alleen content',sponsors:'Sponsors · Onze sponsors',news:'Content met nieuws · NU.nl',weather:'Content met weer · Buienradar','news-only':'Nieuws · uitgelichte nieuwsfeed','weather-only':'Weer · kaart en vijfdaagse verwachting'};
export const weatherUrl='https://gadgets.buienradar.nl/gadget/zoommap/?lat=52.85083&lng=5.02639&overname=2&zoom=11&naam=wieringerwerf&size=3&voor=1';
export function renderPage(slide,{sponsors,events},esc,activityDate){
 const layout=slide.layout||'standard';
 if(layout==='news-only')return '<main class="tv-body news-only"><section class="featured-news" data-featured-news><p>Nieuws laden…</p></section><aside class="news-panel"><h2>Nieuws van NU.nl</h2><div data-news-headlines></div><small class="feed-credit">Bron: NU.nl · volgend item elke 10 seconden</small></aside></main>';
 if(layout==='weather-only')return `<main class="tv-body weather-only"><section class="weather-map-panel"><h2>Buienradar Wieringerwerf</h2><div class="weather-frame"><iframe src="${weatherUrl.replaceAll('&','&amp;')}" scrolling="no" width="550" height="512" frameborder="0" title="Buienradar Wieringerwerf"></iframe></div></section><section class="forecast-panel"><h2>De komende vijf dagen</h2><div data-weather-forecast><p>Verwachting laden…</p></div></section></main>`;
 const content=['image','video'].includes(slide.type)?slide.type==='video'?`<video class="full-media" src="${esc(mediaUrl(slide.media))}" autoplay muted playsinline></video>`:`<img class="full-media" src="${esc(mediaUrl(slide.media))}" alt="${esc(slide.title)}">`:`<div class="slide-copy"><span class="eyebrow">${slide.type==='event'?'Bij AVW':'Samen in beweging'}</span><h1>${esc(slide.title)}</h1>${slide.event_at?`<div class="event-date">${activityDate(slide.event_at)}</div>`:''}<p>${esc(slide.body)}</p>${slide.location?`<p>⌖ ${esc(slide.location)}</p>`:''}</div>${slide.media?`<img class="slide-photo" src="${esc(mediaUrl(slide.media))}" alt="">`:''}`;
 if(layout==='sponsors'){
  const shuffled=[...sponsors];
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
  const columns=Math.max(1,Math.ceil(Math.sqrt(shuffled.length*2))),rows=Math.max(1,Math.ceil(shuffled.length/columns));
  const align=()=>['start','center','end'][Math.floor(Math.random()*3)];
  return `<main class="tv-body"><section class="sponsor-page" aria-label="Onze sponsoren"><h1 class="sponsor-page-title">Onze sponsoren</h1><div class="sponsor-cloud" style="--sponsor-columns:${columns};--sponsor-rows:${rows}">${shuffled.map((s,index)=>`<figure class="sponsor-bubble" style="justify-self:${align()};align-self:${align()};--bubble-scale:${(shuffled.length===1?1:.60+.40*index/(shuffled.length-1)).toFixed(2)}"><img crossorigin="anonymous" src="${esc(mediaUrl(s.media))}" alt="${esc(s.title)}"></figure>`).join('')||'<p>Er zijn nog geen actieve sponsors.</p>'}</div></section></main>`;
 }

 let sidebar='';
 if(layout==='standard')sidebar=`<aside class="agenda"><h2>Op de agenda</h2>${events.map(e=>`<div class="agenda-entry"><small>${activityDate(e.event_at)}</small><strong>${esc(e.title)}</strong></div>`).join('')||'<p class="agenda-empty">Binnenkort nieuwe activiteiten.</p>'}</aside>`;
 if(layout==='news')sidebar='<aside class="news-panel"><h2>Nieuws van NU.nl</h2><div data-news-feed><p>Nieuws laden…</p></div><small class="feed-credit">Bron: NU.nl</small></aside>';
 if(layout==='weather')sidebar=`<aside class="weather-panel"><h2>Weer in Wieringerwerf</h2><div class="weather-frame"><iframe src="${weatherUrl.replaceAll('&','&amp;')}" scrolling="no" width="550" height="512" frameborder="0" title="Buienradar Wieringerwerf"></iframe></div><p class="weather-note">Actuele buienradar · internetverbinding nodig</p></aside>`;
 return `<main class="tv-body layout-${layout}"><section class="slide ${slide.media&&!['image','video'].includes(slide.type)?'has-media':''}">${content}</section>${sidebar}</main>`;
}
