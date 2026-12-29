export const BACKEND='https://avw-narrowcasting.avw-narrowcasting.workers.dev';
export const API_ORIGIN=typeof location!=='undefined'&&location.hostname==='narrowcasting.avwatletiek.nl'?BACKEND:'';
export function mediaUrl(value){return typeof value==='string'&&value.startsWith('/media/')?API_ORIGIN+value:value}
export async function apiFetch(path,options={}){
 const headers=new Headers(options.headers);
 if(API_ORIGIN){try{const token=sessionStorage.getItem('avw-session');if(token)headers.set('Authorization','Bearer '+token)}catch{}}
 return fetch(API_ORIGIN+path,{...options,headers});
}
export function rememberSession(data){if(API_ORIGIN&&data.token)sessionStorage.setItem('avw-session',data.token)}
export function forgetSession(){try{sessionStorage.removeItem('avw-session')}catch{}}
