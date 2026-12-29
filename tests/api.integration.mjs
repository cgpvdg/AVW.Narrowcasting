// Run against a local wrangler dev server with the generated .dev.vars.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
const password=(await readFile('.dev.vars','utf8')).match(/ADMIN_PASSWORD="([^"]+)"/)[1];
let cookie='';
const req=(path,method='GET',body)=>fetch(origin+'/api/'+path,{method,headers:{Origin:origin,Cookie:cookie,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
assert.equal((await req('items')).status,401);
assert.equal((await fetch(origin+'/api/login',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json'},body:JSON.stringify({password})})).status,403);
const login=await req('login','POST',{password});assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];
assert.equal((await req('session')).status,200);
let id, mediaId;
try {
 const saved=await req('items','POST',{type:'news',title:'Integratietest',body:'Tijdelijk testbericht',published:1,start:'2099-01-01T00:00:00Z'});assert.equal(saved.status,200);id=(await saved.json()).id;
 assert.ok((await (await req('playlist')).json()).items.some(i=>i.id===id));
 assert.equal((await req('items','POST',{id,type:'news',title:'Integratietest',published:0})).status,200);
 for(const layout of ['standard','fullscreen','sponsors','news','weather','news-only','weather-only']){
  assert.equal((await req('items','POST',{id,type:'news',title:'Integratietest',published:0,layout})).status,200);
  const saved=(await (await req('items')).json()).find(item=>item.id===id);assert.equal(saved.layout,layout);
 }
 assert.equal((await req('items','POST',{id,type:'news',title:'Integratietest',layout:'unknown'})).status,400);
 assert.ok(!(await (await req('playlist')).json()).items.some(i=>i.id===id));
 assert.equal((await req('items','POST',{type:'news',title:'Ongeldige planning',start:'2026-11-05',end:'2026-11-04'})).status,400);
 assert.equal((await req('items','POST',{type:'image',title:'Ongeldige media',media:'https://evil.example/image.png'})).status,400);
 const files=await (await req('media')).json();
 for(const m of files){const response=await fetch(origin+'/media/'+m.id);assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),m.type);assert.equal((await response.arrayBuffer()).byteLength,m.size)}
 const config=await (await req('media/config')).json();
 if(process.env.REQUIRE_CLOUDINARY==='1')assert.equal(config.uploads,true,'Cloudinary accountgegevens moeten in de server geladen zijn');
 if(config.uploads){
  const form=new FormData();form.set('file',new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=','base64')],'cloudinary-test.png',{type:'image/png'}));
  const uploaded=await fetch(origin+'/api/media',{method:'POST',headers:{Origin:origin,Cookie:cookie},body:form});assert.equal(uploaded.status,200,await uploaded.clone().text());mediaId=(await uploaded.json()).id;
  const delivered=await fetch(origin+'/media/'+mediaId);assert.equal(delivered.status,200);assert.match(delivered.headers.get('content-type'),/image\/webp/);
  assert.equal((await req('items','POST',{id,type:'news',title:'Integratietest',media:'/media/'+mediaId})).status,200);
  assert.equal((await req('media/'+mediaId,'DELETE')).status,409);
  assert.equal((await req('items','POST',{id,type:'news',title:'Integratietest',media:''})).status,200);
  assert.equal((await req('media/'+mediaId,'DELETE')).status,200);assert.equal((await fetch(origin+'/media/'+mediaId)).status,404);mediaId=undefined;
 }else{assert.equal((await req('media','POST',{})).status,503)}

 const fixed=files.find(file=>file.storage==='static');if(fixed)assert.equal((await req('media/'+fixed.id,'DELETE')).status,409);
 console.log('API integration passed: authentication, origin validation, publish/draft, date and media validation.');
} finally {if(id)assert.equal((await req('items/'+id,'DELETE')).status,200);if(mediaId)await req('media/'+mediaId,'DELETE');await req('logout','POST');assert.equal((await req('session')).status,401)}
