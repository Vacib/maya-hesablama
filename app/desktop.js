// Veb versiyanın yaddaş və yükləmə əmrlərini kompüterdəki fayla yönəldir.
{const subs=[],M=window.maya;
const snap=(o,p)=>({docs:Object.keys(o).filter(k=>k.startsWith(p+'/')).map(k=>({data:()=>o[k]})),metadata:{fromCache:false}});
const tell=async()=>{const o=await M.all();subs.forEach(([p,f])=>f(snap(o,p)))};
const db={doc:k=>({get:async()=>{const o=await M.all();return{exists:k in o,data:()=>o[k]}},set:async v=>{await M.set(k,v);tell()},delete:async()=>{await M.del(k);tell()}}),
 collection:p=>({onSnapshot:(f,err)=>{subs.push([p,f]);M.all().then(o=>f(snap(o,p)),err)}})};
const downloads={save:async({filename,data})=>{if(!await M.save(filename,new Uint8Array(data)))throw{code:'declined'};return{status:'saved'}}};
window.claude={use:async n=>({db,downloads})[n]||null}}
