export interface CloudinaryEnv {
 CLOUDINARY_CLOUD_NAME?:string;
 CLOUDINARY_API_KEY?:string;
 CLOUDINARY_API_SECRET?:string;
}
export const configured=(env:CloudinaryEnv)=>Boolean(env.CLOUDINARY_CLOUD_NAME&&env.CLOUDINARY_API_KEY&&env.CLOUDINARY_API_SECRET);
export async function signature(params:Record<string,string>,secret:string){
 const input=Object.keys(params).sort().map(key=>`${key}=${params[key]}`).join('&')+secret;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input)))).map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function signedForm(env:CloudinaryEnv,params:Record<string,string>){
 const form=new FormData();
 for(const [key,value] of Object.entries(params))form.set(key,value);
 form.set('api_key',env.CLOUDINARY_API_KEY!);form.set('signature',await signature(params,env.CLOUDINARY_API_SECRET!));return form;
}
export async function uploadImage(env:CloudinaryEnv,file:File,id:string){
 const params={public_id:`avw-narrowcasting/${id}`,timestamp:String(Math.floor(Date.now()/1000)),overwrite:'false',format:'webp',transformation:'c_limit,w_1920,h_1920/q_auto'};
 const form=await signedForm(env,params);form.set('file',file);
 const response=await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME!)}/image/upload`,{method:'POST',body:form,signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw new Error('Cloudinary-upload mislukt. Controleer de accountinstellingen en beschikbare ruimte.');
 const data=await response.json() as {public_id:string;secure_url:string;bytes:number;format:string};
 if(data.public_id!==params.public_id||!data.secure_url?.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`))throw new Error('Ongeldig uploadantwoord.');
 return data;
}
export async function destroyImage(env:CloudinaryEnv,publicId:string){
 const form=await signedForm(env,{public_id:publicId,invalidate:'true',timestamp:String(Math.floor(Date.now()/1000))});
 const response=await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME!)}/image/destroy`,{method:'POST',body:form,signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('Verwijderen bij Cloudinary mislukt. Probeer opnieuw.');
 const data=await response.json() as {result:string};
 if(!['ok','not found'].includes(data.result))throw new Error('Cloudinary kon het bestand niet verwijderen.');
}
