function backgroundColor(image){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 context.drawImage(image,0,0,32,32);
 const points=[[0,0],[16,0],[31,0],[31,16],[31,31],[16,31],[0,31],[0,16]];
 const colors=points.map(([x,y])=>Array.from(context.getImageData(x,y,1,1).data));
 if(colors.some(color=>color[3]<240))return null;
 const similar=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<35;
 const groups=colors.map(color=>colors.filter(other=>similar(color,other)));
 const dominant=groups.sort((a,b)=>b.length-a.length)[0];
 if(dominant.length<6)return null;
 return `rgb(${[0,1,2].map(channel=>Math.round(dominant.reduce((sum,color)=>sum+color[channel],0)/dominant.length)).join(',')})`;
}
export function colorSponsorCircles(root){
 root.querySelectorAll('.sponsor-bubble img').forEach(image=>{
  const apply=()=>{try{const color=backgroundColor(image);if(color)image.closest('.sponsor-bubble').style.backgroundColor=color}catch{/* Keep white when pixels are unavailable. */}};
  if(image.complete&&image.naturalWidth)apply();else image.addEventListener('load',apply,{once:true});
 });
}
