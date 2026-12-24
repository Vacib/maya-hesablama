// Gündəlik ehtiyat nüsxə: seçilmiş qovluqda hər günə bir fayl, son 30 gün saxlanılır.
const fs=require('fs'),path=require('path'),RE=/^Maya-nusxe-\d{4}-\d\d-\d\d\.json$/;
exports.run=(dir,data,today,onlyNew)=>{
  if(!dir||!Object.keys(data).some(k=>k.startsWith('shipments/')||k.startsWith('sales/')))return null;
  if(!fs.existsSync(dir))throw Error('Qovluq tapılmadı: '+dir);
  const f=path.join(dir,`Maya-nusxe-${today}.json`);if(onlyNew&&fs.existsSync(f))return f;
  fs.writeFileSync(f+'.tmp',JSON.stringify(data));fs.renameSync(f+'.tmp',f);
  fs.readdirSync(dir).filter(x=>RE.test(x)).sort().slice(0,-30).forEach(x=>fs.unlinkSync(path.join(dir,x)));return f};
exports.last=dir=>{try{return fs.readdirSync(dir).filter(x=>RE.test(x)).sort().at(-1)?.slice(11,21)||''}catch(e){return''}};
