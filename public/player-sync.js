// A browser storage failure must never discard a successful server update.
export async function syncPlaylist({fetchPlaylist, readSaved, save, cacheMedia, current=[], onItems=()=>{}}) {
 let items;
 try {
  const data=await fetchPlaylist();
  if(!Array.isArray(data.items))throw new Error('Ongeldige afspeellijst');
  items=data.items;
 } catch {
  try {const saved=await readSaved();return {items:Array.isArray(saved)?saved:current,offline:true,cacheWarning:false}} catch {return {items:current,offline:true,cacheWarning:false}}
 }
 let cacheWarning=false;
 onItems(items);
 try {await save(items)} catch {cacheWarning=true}
 try {await cacheMedia(items)} catch {cacheWarning=true}
 return {items,offline:false,cacheWarning};
}
