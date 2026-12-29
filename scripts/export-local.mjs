import fs from 'node:fs/promises';
const root='http://127.0.0.1:8787';
const password=(await fs.readFile('.dev.vars','utf8')).match(/ADMIN_PASSWORD="([^"]+)"/)[1];
const login=await fetch(root+'/api/login',{method:'POST',headers:{Origin:root,'Content-Type':'application/json'},body:JSON.stringify({password})});if(!login.ok)throw Error('Local login failed');
const cookie=login.headers.get('set-cookie').split(';')[0];
const get=async path=>{const r=await fetch(root+'/api/'+path,{headers:{Cookie:cookie}});if(!r.ok)throw Error(path);return r.json()};
const items=await get('items'),media=await get('media');
await fs.mkdir('public/assets/library',{recursive:true});
for(const m of media){const r=await fetch(root+'/media/'+m.id);if(!r.ok)throw Error(m.name);await fs.writeFile('public/assets/library/'+m.id,Buffer.from(await r.arrayBuffer()))}
const sql=v=>v===null?'NULL':typeof v==='number'?String(v):"'"+String(v).replaceAll("'","''")+"'";
let statements=[];
for(const m of media)statements.push('INSERT OR IGNORE INTO media (id,name,type,size) VALUES ('+[m.id,m.name,m.type,m.size].map(sql).join(',')+');');
for(const i of items){const keys=['id','type','title','body','media','start','end','event_at','location','duration','published','position','updated'];statements.push('INSERT OR IGNORE INTO items ('+keys.join(',')+') VALUES ('+keys.map(k=>sql(i[k])).join(',')+');')}
await fs.mkdir('.wrangler/export',{recursive:true});await fs.writeFile('.wrangler/export/seed.sql',statements.join('\n'));
await fs.writeFile('public/assets/library-manifest.json',JSON.stringify(media.map(m=>({id:m.id,type:m.type})),null,2));
await fetch(root+'/api/logout',{method:'POST',headers:{Origin:root,Cookie:cookie}});
console.log(`Exported ${items.length} items and ${media.length} media files.`);
