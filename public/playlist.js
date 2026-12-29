export function eventDay(value) {
 if (!value) return '';
 if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
}
export function activeItems(items, now = new Date()) {
 const time=now.getTime();
 return items.filter(i=>i.published && (!i.start || Date.parse(i.start)<=time) && (!i.end || Date.parse(i.end)>time) && (i.type!=='event'||!i.event_at||i.end||eventDay(i.event_at)>=eventDay(now))).sort((a,b)=>a.position-b.position);
}
export function splitPlaylist(items, now=new Date()) {
 const active=activeItems(items,now);
 return {slides:active.filter(i=>i.type!=='sponsor'&&!(i.type==='event'&&(i.show_as_slide===0||i.show_as_slide===false))), sponsors:active.filter(i=>i.type==='sponsor'),events:active.filter(i=>i.type==='event'&&i.event_at&&eventDay(i.event_at)>=eventDay(now)).sort((a,b)=>eventDay(a.event_at).localeCompare(eventDay(b.event_at))).slice(0,4)};
}
