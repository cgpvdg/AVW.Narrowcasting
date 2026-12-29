import {configured,uploadImage,destroyImage,type CloudinaryEnv} from './cloudinary';
interface Env extends CloudinaryEnv { DB: D1Database; ASSETS: Fetcher; ADMIN_PASSWORD?: string }
const json = (data: unknown, status = 200) => Response.json(data, {status, headers: {'Cache-Control':'no-store'}});
const digest = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))).map(b=>b.toString(16).padStart(2,'0')).join('');
const FRONTEND='https://narrowcasting.avwatletiek.nl';
function allowedOrigin(request:Request){const origin=request.headers.get('Origin');return origin===new URL(request.url).origin||origin===FRONTEND}
export default {
 async fetch(request: Request, env: Env): Promise<Response> {
  let response:Response;
  if(request.method==='OPTIONS')response=new Response(null,{status:allowedOrigin(request)?204:403});
  else try { response=await handle(request, env); }
  catch (e) { console.error(e); response=json({error:'Er ging iets mis. Probeer het opnieuw.'},500); }
  const headers=new Headers(response.headers);
  if(allowedOrigin(request)){
   headers.set('Access-Control-Allow-Origin',request.headers.get('Origin')!);
   headers.set('Access-Control-Allow-Methods','GET,HEAD,POST,DELETE,OPTIONS');
   headers.set('Access-Control-Allow-Headers','Content-Type,Authorization,Range');
   headers.set('Access-Control-Expose-Headers','Content-Length,Content-Range');
   headers.append('Vary','Origin');
  }
  return new Response(response.body,{status:response.status,headers});
 }
};
async function handle(request: Request, env: Env): Promise<Response> {
 const url = new URL(request.url), path = url.pathname;
 if (!path.startsWith('/api/') && !path.startsWith('/media/')) return env.ASSETS.fetch(request);
 if (!['GET','HEAD'].includes(request.method) && !allowedOrigin(request)) return json({error:'Ongeldige herkomst.'},403);
 if (path === '/api/login' && request.method === 'POST') {
  if (!env.ADMIN_PASSWORD) return json({error:'Stel eerst het beheerderswachtwoord in op de server.'},503);
  const ip = request.headers.get('CF-Connecting-IP') || 'local', now = Date.now();
  const attempt = await env.DB.prepare('SELECT * FROM login_attempts WHERE ip=?').bind(ip).first<{attempts:number;reset_at:number}>();
  if (attempt && attempt.reset_at > now && attempt.attempts >= 5) return json({error:'Te veel pogingen. Probeer over 15 minuten opnieuw.'},429);
  const {password} = await request.json() as {password?:string};
  if (typeof password !== 'string' || await digest(password) !== await digest(env.ADMIN_PASSWORD)) {
   await env.DB.prepare('INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET attempts=CASE WHEN reset_at<? THEN 1 ELSE attempts+1 END, reset_at=CASE WHEN reset_at<? THEN ? ELSE reset_at END').bind(ip,now+900000,now,now,now+900000).run();
   return json({error:'Het wachtwoord klopt niet.'},401);
  }
  await env.DB.batch([env.DB.prepare('DELETE FROM login_attempts WHERE ip=? OR reset_at<?').bind(ip,now),env.DB.prepare('DELETE FROM sessions WHERE expires<?').bind(now)]);
  const token = crypto.randomUUID()+crypto.randomUUID();
  await env.DB.prepare('INSERT INTO sessions VALUES (?,?)').bind(await digest(token),now+86400000).run();
  if(request.headers.get('Origin')!==url.origin)return json({token});
  return new Response('{}',{headers:{'Content-Type':'application/json','Set-Cookie':`session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${url.protocol==='https:'?'; Secure':''}`}});
 }
 if (path === '/api/playlist' && request.method==='GET') {
  const {results} = await env.DB.prepare('SELECT * FROM items WHERE published=1 ORDER BY position, updated DESC').all();
  return json({items:results, fetchedAt:new Date().toISOString()});
 }
 if(path==='/api/weather'&&request.method==='GET'){
  const key=new Request(url.origin+'/api/weather'),cache=caches.default;
  const cached=await cache.match(key);if(cached)return cached;
  try{
   const response=await fetch('https://data.buienradar.nl/2.0/feed/json',{signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('Forecast unavailable');
   const data=await response.json() as {forecast?:{fivedayforecast?:Record<string,unknown>[];weatherreport?:{published?:string}}};
   const days=data.forecast?.fivedayforecast?.slice(0,5).map(day=>({date:String(day.day||'').slice(0,10),min:String(day.mintemperature??'–').slice(0,20),max:String(day.maxtemperature??'–').slice(0,20),rain:typeof day.rainChance==='number'?Math.max(0,Math.min(100,day.rainChance)):null,description:String(day.weatherdescription||'').slice(0,200),icon:String(day.fullIconUrl||day.iconurl||'')}));
   if(!days?.length)throw Error('Empty forecast');
   const result=Response.json({days,updated:data.forecast?.weatherreport?.published||null},{headers:{'Cache-Control':'public, max-age=900'}});
   await cache.put(key,result.clone());return result;
  }catch{return json({error:'De weersverwachting is tijdelijk niet beschikbaar.'},502)}
 }
 if (path==='/api/news' && request.method==='GET') {
  const cache=caches.default;
  const key=new Request(url.origin+'/api/news');
  const cached=await cache.match(key);
  if(cached)return cached;
  try {
   const feed=await fetch('https://www.nu.nl/rss',{headers:{Accept:'application/rss+xml,application/xml,text/xml'},signal:AbortSignal.timeout(10000)});
   if(!feed.ok)throw new Error('RSS unavailable');
   const xml=await feed.text();
   if(!xml.includes('<rss')||xml.length>2000000)throw new Error('Invalid RSS');
   const response=new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
   await cache.put(key,response.clone());return response;
  }catch{return json({error:'NU.nl-nieuws is tijdelijk niet beschikbaar.'},502)}
 }
 if (path.startsWith('/media/') && ['GET','HEAD'].includes(request.method)) {
  const id = path.slice(7);
  const exists = await env.DB.prepare('SELECT id FROM media WHERE id=? AND deleting=0').bind(id).first();
  if (!exists) return new Response('Niet gevonden',{status:404});
  const file=await env.DB.prepare('SELECT type,storage,url FROM media WHERE id=?').bind(id).first<{type:string;storage:string;url:string}>();
  if(file!.storage==='cloudinary'){
   if(!file!.url.startsWith('https://res.cloudinary.com/'))return new Response('Ongeldige media',{status:502});
   const response=await fetch(file!.url,{method:request.method,headers:request.headers.has('Range')?{Range:request.headers.get('Range')!}:{},signal:AbortSignal.timeout(20000)});
   const headers=new Headers(response.headers);headers.set('Cache-Control','public,max-age=86400');headers.set('X-Content-Type-Options','nosniff');
   return new Response(response.body,{status:response.status,headers});
  }
  const assetUrl=new URL('/assets/library/'+id,url.origin);
  const response=await env.ASSETS.fetch(new Request(assetUrl,request));
  if(response.headers.get('Content-Type')?.includes('text/html'))return new Response('Niet gevonden',{status:404});
  const headers=new Headers(response.headers);headers.set('Content-Type',file!.type);headers.set('X-Content-Type-Options','nosniff');
  return new Response(response.body,{status:response.status,headers});
 }
 const cookie = request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1]||request.headers.get('Cookie')?.match(/(?:^|;\s*)session=([^;]+)/)?.[1];
 const session = cookie && await env.DB.prepare('SELECT token FROM sessions WHERE token=? AND expires>?').bind(await digest(cookie),Date.now()).first();
 if (!session) return json({error:'Log in om verder te gaan.'},401);
 if (path==='/api/session') return json({authenticated:true});
 if (path==='/api/media/config' && request.method==='GET')return json({uploads:configured(env),maxBytes:8*1024*1024});
 if (path==='/api/logout' && request.method==='POST') { await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(await digest(cookie!)).run(); return new Response('{}',{headers:{'Set-Cookie':'session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'}}); }
 if (path==='/api/items' && request.method==='GET') return json((await env.DB.prepare('SELECT * FROM items ORDER BY position,updated DESC').all()).results);
 if (path==='/api/items' && request.method==='POST') {
  const item = await request.json() as Record<string,unknown>;
  const str=(key:string,max=2000)=>typeof item[key]==='string'?(item[key] as string).trim().slice(0,max):'';
  const type=str('type'), title=str('title',140), start=str('start'), end=str('end'), event=str('event_at');
  const layout=str('layout')||'standard';
  if(!['standard','fullscreen','sponsors','news','weather','news-only','weather-only'].includes(layout))return json({error:'Kies een geldige paginalay-out.'},400);
  if (!['news','event','sponsor'].includes(type)||!title) return json({error:'Vul een titel en geldig berichttype in.'},400);
  if ([start,end,event].some(d=>d&&!Number.isFinite(Date.parse(d))) || (start&&end&&start>=end)) return json({error:'Controleer de datums. De einddatum moet na de begindatum liggen.'},400);
  const media=str('media');
  if (media && !/^\/assets\/[\w.-]+$|^\/media\/[\w.-]+$/.test(media)) return json({error:'Kies media uit de bibliotheek.'},400);
  if (media.startsWith('/media/') && !await env.DB.prepare('SELECT id FROM media WHERE id=? AND deleting=0').bind(media.slice(7)).first()) return json({error:'Dit bestand is verwijderd. Kies andere media.'},400);
  if (['sponsor'].includes(type)&&!media) return json({error:'Voeg een afbeelding of video toe.'},400);
  const id=str('id',80)||crypto.randomUUID();
  const existing=await env.DB.prepare('SELECT type FROM items WHERE id=?').bind(id).first<{type:string}>();
  if(existing&&['news','event','sponsor'].includes(existing.type)&&existing.type!==type)return json({error:'Het inhoudstype van een bestaand item kan niet worden gewijzigd.'},409);
  await env.DB.prepare('INSERT INTO items (id,type,title,body,media,start,end,event_at,location,duration,published,position,updated,layout,show_as_slide) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET type=excluded.type,title=excluded.title,body=excluded.body,media=excluded.media,start=excluded.start,end=excluded.end,event_at=excluded.event_at,location=excluded.location,duration=excluded.duration,published=excluded.published,position=excluded.position,updated=excluded.updated,layout=excluded.layout,show_as_slide=excluded.show_as_slide').bind(id,type,title,str('body'),media,start,end,event,str('location',200),Math.min(120,Math.max(5,Number(item.duration)||12)),item.published?1:0,Math.max(0,Math.min(9999,Number(item.position)||0)),new Date().toISOString(),layout,item.show_as_slide===false||item.show_as_slide===0?0:1).run();
  return json({id});
 }
 if (path.startsWith('/api/items/') && request.method==='DELETE') { await env.DB.prepare('DELETE FROM items WHERE id=?').bind(path.slice(11)).run(); return json({ok:true}); }
 if (path==='/api/media' && request.method==='GET') return json((await env.DB.prepare('SELECT * FROM media WHERE deleting=0 ORDER BY rowid DESC').all()).results);
 if(path==='/api/media'&&request.method==='POST'){
  if(!configured(env))return json({error:'De Cloudinary-accountgegevens zijn nog niet ingesteld.'},503);
  if(Number(request.headers.get('Content-Length'))>9*1024*1024)return json({error:'Maximaal 8 MB per afbeelding.'},413);
  const form=await request.formData(),file=form.get('file');
  if(!file||typeof file==='string'||!['image/jpeg','image/png','image/webp'].includes(file.type))return json({error:'Kies een JPG, PNG of WebP-afbeelding.'},400);
  if(!file.size||file.size>8*1024*1024)return json({error:'Kies een afbeelding van maximaal 8 MB.'},413);
  const id=crypto.randomUUID();
  try{
   const asset=await uploadImage(env,file,id);
   const mime=asset.format==='jpg'?'image/jpeg':`image/${asset.format}`;
   try{await env.DB.prepare('INSERT INTO media (id,name,type,size,storage,url,public_id) VALUES (?,?,?,?,?,?,?)').bind(id,file.name.slice(0,200),mime,asset.bytes,'cloudinary',asset.secure_url,asset.public_id).run()}
   catch(error){await destroyImage(env,asset.public_id);throw error}
   return json({id});
  }catch{return json({error:'Uploaden naar Cloudinary mislukt. Controleer de koppeling en probeer opnieuw.'},502)}
 }
 if(path.startsWith('/api/media/')&&request.method==='DELETE'){
  const id=path.slice(11);
  const file=await env.DB.prepare('SELECT * FROM media WHERE id=?').bind(id).first<{storage:string;public_id:string}>();
  if(!file)return json({error:'Bestand niet gevonden.'},404);
  if(file.storage!=='cloudinary')return json({error:'Dit bestand is meegeleverd met de app en wordt bij een publicatie verwijderd.'},409);
  if(!configured(env))return json({error:'Cloudinary is nog niet ingesteld.'},503);
  const locked=await env.DB.prepare('UPDATE media SET deleting=1 WHERE id=? AND deleting=0 AND NOT EXISTS (SELECT 1 FROM items WHERE media=?) RETURNING id').bind(id,'/media/'+id).first();
  if(!locked){const used=await env.DB.prepare('SELECT title FROM items WHERE media=?').bind('/media/'+id).all<{title:string}>();return json({error:used.results.length?'Nog in gebruik bij: '+used.results.map(i=>i.title).join(', ')+'. Verwijder eerst de koppeling.':'Het bestand wordt al verwijderd.'},409)}
  try{await destroyImage(env,file.public_id);await env.DB.prepare('DELETE FROM media WHERE id=?').bind(id).run();return json({ok:true})}
  catch{await env.DB.prepare('UPDATE media SET deleting=0 WHERE id=?').bind(id).run();return json({error:'Verwijderen mislukt. Probeer opnieuw.'},502)}
 }
 return json({error:'Niet gevonden.'},404);
}
