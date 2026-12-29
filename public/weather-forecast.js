import {apiFetch} from './api-client.js';
export function forecastDays(data){
 if(!Array.isArray(data?.days))return [];
 return data.days.filter(day=>/^\d{4}-\d{2}-\d{2}$/.test(day.date)&&Number.isFinite(Date.parse(day.date))).slice(0,5).map(day=>({...day,icon:typeof day.icon==='string'&&day.icon.startsWith('https://cdn.buienradar.nl/')?day.icon:'',rain:typeof day.rain==='number'?Math.max(0,Math.min(100,day.rain)):null}));
}
export function startForecast(root){
 const target=root.querySelector('[data-weather-forecast]');if(!target)return()=>{};
 let stopped=false;
 const render=(data,stale=false)=>{
  if(stopped)return;target.replaceChildren();const days=forecastDays(data);
  if(!days.length){target.textContent='De weersverwachting is tijdelijk niet beschikbaar.';return}
  for(const day of days){
   const row=document.createElement('article');row.className='forecast-day';
   const date=document.createElement('div');date.className='forecast-date';
   const weekday=document.createElement('strong');weekday.textContent=new Intl.DateTimeFormat('nl-NL',{weekday:'long',timeZone:'Europe/Amsterdam'}).format(new Date(day.date+'T12:00:00Z'));
   const label=document.createElement('small');label.textContent=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',timeZone:'Europe/Amsterdam'}).format(new Date(day.date+'T12:00:00Z'));date.append(weekday,label);
   const weather=document.createElement('div');weather.className='forecast-condition';
   if(day.icon){const icon=document.createElement('img');icon.src=day.icon;icon.alt='';icon.onerror=()=>icon.remove();weather.append(icon)}
   const description=document.createElement('span');description.textContent=day.description;weather.append(description);
   const temperature=document.createElement('div');temperature.className='forecast-temperature';
   const maximum=document.createElement('strong');maximum.textContent=day.max+'°';const minimum=document.createElement('small');minimum.textContent=day.min+'°';temperature.append(maximum,minimum);
   const rain=document.createElement('div');rain.className='forecast-rain';const chance=document.createElement('strong');chance.textContent=day.rain===null?'–':day.rain+'%';const caption=document.createElement('small');caption.textContent='regenkans';rain.append(chance,caption);
   row.append(date,weather,temperature,rain);target.append(row);
  }
  const credit=document.createElement('p');credit.className='forecast-credit';credit.textContent='Bron: Buienradar · landelijke verwachting'+(stale?' · bewaarde gegevens':'');target.append(credit);
 };
 const refresh=async()=>{try{const response=await apiFetch('/api/weather',{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error();const data=await response.json();if(!forecastDays(data).length)throw Error();render(data);try{localStorage.setItem('avw-forecast',JSON.stringify(data))}catch{}}catch{try{render(JSON.parse(localStorage.getItem('avw-forecast')||'null'),true)}catch{render(null)}}};
 try{const data=JSON.parse(localStorage.getItem('avw-forecast')||'null');if(data)render(data,true)}catch{}
 refresh();const timer=setInterval(refresh,900000);return()=>{stopped=true;clearInterval(timer)};
}
