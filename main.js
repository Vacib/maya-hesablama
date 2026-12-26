const {app,BrowserWindow,Menu,dialog,ipcMain,shell,net,session}=require('electron'),fs=require('fs'),path=require('path'),NX=require('./nusxe');
require('./app/calc.js');require('./app/import.js');require('./app/trade.js');
const today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
if(process.env.MAYA_DATA)app.setPath('userData',process.env.MAYA_DATA);
if(!app.requestSingleInstanceLock())app.quit();
const dir=()=>app.getPath('userData'),file=()=>path.join(dir(),'maya-data.json');
let win,data={},done=false;
const valid=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>/^(shipments|config|sales|parts)\//.test(k)&&o[k]&&typeof o[k]==='object');
// nüsxə başqasından gələ bilər: id və tarixlər yalnız proqramın yazdığı şəkildə qəbul olunur
const RULE={id:/^[\w-]{0,60}$/,target:/^[\w-]{0,60}$/,ref:/^[\w-]{0,60}$/,date:/^(\d{4,6}-\d\d-\d\d)?$/,arr:/^(\d{4,6}-\d\d-\d\d)?$/,no:/^\d{0,12}$/,cur:/^[A-Z]{0,3}$/};
const clean=o=>Object.entries(o).every(([k,v])=>v===null||(typeof v==='object'?clean(v):!Object.hasOwn(RULE,k)||RULE[k].test(String(v))));
function load(){
  if(!fs.existsSync(file()))return;
  for(const p of [file(),file()+'.bak'])try{const o=JSON.parse(fs.readFileSync(p,'utf8'));if(valid(o)){data=o;keepOld();return}}catch(e){}
  const keep=file()+'.xarab-'+Date.now();try{fs.copyFileSync(file(),keep)}catch(e){}
  dialog.showErrorBox('Məlumat faylı oxunmadı','Fayl zədələnib, surəti burada saxlanıldı:\n'+keep+'\n\n"Fayl" menyusundan ehtiyat nüsxəni bərpa edə bilərsiniz.');
}
// 1.0.0-da yazılan məlumatın dəyişdirilməmiş surəti bir dəfə saxlanılır
function keepOld(){const c=path.join(dir(),'maya-data-1.0.0.json');try{if(!fs.existsSync(c)&&Object.keys(data).some(k=>k.startsWith('shipments/')&&!data[k].tax))fs.writeFileSync(c,JSON.stringify(data))}catch(e){}}
function write(next){ // əvvəl müvəqqəti fayla yazılır ki, işıq sönəndə məlumat itməsin
  const t=file()+'.tmp',h=fs.openSync(t,'w');try{fs.writeSync(h,JSON.stringify(next));fs.fsyncSync(h)}finally{fs.closeSync(h)}
  if(fs.existsSync(file()))fs.copyFileSync(file(),file()+'.bak');
  fs.renameSync(t,file());data=next;
}
ipcMain.handle('all',()=>data);
ipcMain.handle('set',(e,k,v)=>{const n={...data,[k]:v};if(!valid(n))throw Error('bad');write(n)});
ipcMain.handle('del',(e,k)=>{const n={...data};delete n[k];write(n)});
async function saveAs(name,buf){const ext=path.extname(name).slice(1);
  const r=await dialog.showSaveDialog(win,{title:'Faylı saxla',defaultPath:path.join(app.getPath('documents'),path.basename(name)),filters:[{name:ext==='pdf'?'PDF':'Excel',extensions:[ext]}]});
  if(r.canceled)return'';fs.writeFileSync(r.filePath,Buffer.from(buf));return r.filePath}
ipcMain.handle('save',async(e,name,buf)=>{const f=await saveAs(String(name).replace(/(\.xlsx)?$/i,'.xlsx'),buf);if(f)shell.showItemInFolder(f);return !!f});
ipcMain.handle('template',async()=>{const f=await saveAs('Mallar-sablonu.xlsx',fs.readFileSync(path.join(__dirname,'app','Mallar-sablonu.xlsx')));if(f)shell.openPath(f);return !!f});
// Sənəd səhifədə HTML kimi hazırlanır, skriptsiz gizli pəncərədə PDF-ə çevrilir
ipcMain.handle('pdf',async(e,name,html)=>{const t=path.join(dir(),'cap.html'),ses=session.fromPartition('maya-pdf');ses.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!/^(file|data):/.test(d.url)})); // sənəd internetə çıxa bilməz
  const w=new BrowserWindow({show:false,webPreferences:{javascript:false,sandbox:true,session:ses}});
  try{fs.writeFileSync(t,`<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">`+String(html).replace(/^<!DOCTYPE html>/i,''));await w.loadFile(t);const b=await w.webContents.printToPDF({preferCSSPageSize:true,printBackground:true});const f=await saveAs(String(name).replace(/(\.pdf)?$/i,'.pdf'),b);if(f)shell.openPath(f);return !!f}finally{w.destroy();fs.rmSync(t,{force:true})}});
// Mərkəzi Bank: həmin gün yoxdursa, əvvəlki iş gününə baxır
ipcMain.handle('cbar',async(e,date)=>{const now=new Date(),m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(date||'');let d=m?new Date(+m[1],m[2]-1,+m[3]):now;if(d>now)d=now;let err;
  for(let k=0;k<8;k++){const s=[String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),d.getFullYear()].join('.');
    try{const r=await net.fetch(`https://www.cbar.az/currencies/${s}.xml`,{signal:AbortSignal.timeout(8000)});if(r.ok){const rates=globalThis.MayaTrade.cbar(await r.text());if(rates.USD)return{date:s,rates}}}catch(x){err=x;if(k>1)break}
    d=new Date(d.getFullYear(),d.getMonth(),d.getDate()-1)}
  return{error:err?String(err.message):'tapılmadı'}});
// gündəlik nüsxə
const conf=()=>{try{return JSON.parse(fs.readFileSync(path.join(dir(),'ayar.json'),'utf8'))}catch(e){return{}}},setConf=o=>fs.writeFileSync(path.join(dir(),'ayar.json'),JSON.stringify({...conf(),...o}));
let bkErr='';const bk=onlyNew=>{try{NX.run(conf().backupDir,data,today(),onlyNew);bkErr=''}catch(e){bkErr=e.message}return bkInfo()};
const bkInfo=()=>({dir:conf().backupDir||'',last:conf().backupDir?NX.last(conf().backupDir):'',error:bkErr});
ipcMain.handle('bkInfo',bkInfo);ipcMain.handle('bkNow',()=>bk(false));ipcMain.handle('bkOff',()=>{setConf({backupDir:''});bkErr='';return bkInfo()});
ipcMain.handle('bkPick',async()=>{const r=await dialog.showOpenDialog(win,{title:'Ehtiyat nüsxə qovluğunu seçin',properties:['openDirectory','createDirectory']});if(!r.canceled){setConf({backupDir:r.filePaths[0]});bk(false)}return bkInfo()});
// lisenziya
let LC;const lic=()=>LC||=require('./lisenziya')({dir:dir(),cfg:require('./lisenziya.json'),machine:machine(),mem});
const REG='HKCU\\Software\\MayaHesablama',reg=a=>process.platform==='win32'?require('child_process').execFileSync('reg',a,{windowsHide:true,stdio:['ignore','pipe','ignore']}).toString():'';
const mem={get:()=>{try{return +/REG_SZ\s+(\d+)/.exec(reg(['query',REG,'/v','s']))[1]}catch(e){return 0}},set:n=>{try{reg(['add',REG,'/v','s','/t','REG_SZ','/d',String(+n),'/f'])}catch(e){}}};
function machine(){let id='';try{id=/MachineGuid\s+REG_SZ\s+(\S+)/.exec(require('child_process').execFileSync('reg',['query','HKLM\\SOFTWARE\\Microsoft\\Cryptography','/v','MachineGuid','/reg:64'],{windowsHide:true}).toString())[1]}catch(e){id=require('os').hostname()}
  return require('crypto').createHash('sha256').update('maya:'+id).digest('hex').slice(0,12).toUpperCase().match(/.{4}/g).join('-')}
ipcMain.handle('lic',()=>lic().status());ipcMain.handle('licSet',(e,t)=>lic().activate(t));ipcMain.handle('licCreate',()=>lic().create());ipcMain.handle('licMake',(e,o)=>lic().make(o));
ipcMain.handle('licExport',async()=>{const o=lic().exportOwner();if(!o)return false;const r=await dialog.showSaveDialog(win,{title:'Satıcı açarını saxla (heç kimə verməyin)',defaultPath:path.join(app.getPath('documents'),'Maya-satici-acari-GIZLI.json'),filters:[{name:'Açar',extensions:['json']}]});if(r.canceled)return false;fs.writeFileSync(r.filePath,JSON.stringify(o));return true});
ipcMain.handle('licImport',async()=>{const r=await dialog.showOpenDialog(win,{title:'Satıcı açarı faylı',filters:[{name:'Açar',extensions:['json']}],properties:['openFile']});if(r.canceled)return{};let o;try{o=JSON.parse(fs.readFileSync(r.filePaths[0],'utf8'))}catch(e){}return lic().importOwner(o||{})});
const wait=()=>new Promise(r=>setTimeout(r,1100)); // səhifənin son yazdığı da fayla düşsün
async function backup(){await wait();const d=new Date(),s=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
  const r=await dialog.showSaveDialog(win,{title:'Ehtiyat nüsxə',defaultPath:path.join(app.getPath('documents'),`Maya ehtiyat nüsxə ${s}.json`),filters:[{name:'Ehtiyat nüsxə',extensions:['json']}]});
  if(r.canceled)return;try{fs.writeFileSync(r.filePath,JSON.stringify(data));dialog.showMessageBox(win,{message:'Ehtiyat nüsxə saxlanıldı.'})}catch(x){dialog.showErrorBox('Saxlanmadı',x.message)}}
async function restore(){
  const r=await dialog.showOpenDialog(win,{title:'Ehtiyat nüsxəni seçin',filters:[{name:'Ehtiyat nüsxə',extensions:['json']}],properties:['openFile']});if(r.canceled)return;
  let o;try{o=JSON.parse(fs.readFileSync(r.filePaths[0],'utf8'))}catch(e){}
  if(!valid(o)||!clean(o))return dialog.showErrorBox('Bərpa olunmadı','Bu fayl proqramın ehtiyat nüsxəsi deyil.');
  const a=await dialog.showMessageBox(win,{type:'warning',message:'Hazırkı bütün partiyalar nüsxədəkilərlə əvəz olunsun?',buttons:['Əvəz et','Ləğv et'],defaultId:1,cancelId:1});
  if(a.response)return;await wait();try{write(o);win.reload()}catch(x){dialog.showErrorBox('Bərpa olunmadı',x.message)}}
// ---------- yeniləmə ----------
let up=null,busy=false;
function updater(){
  if(up)return up;up=require('electron-updater').autoUpdater;up.autoDownload=false;up.autoInstallOnAppQuit=false;up.logger=null;
  const t=process.env.MAYA_FEED;if(t&&/^http:\/\/127\.0\.0\.1:\d+\/?$/.test(t))up.setFeedURL({provider:'generic',url:t}); // yalnız sınaq üçün
  up.on('error',()=>{});up.on('download-progress',p=>{if(win&&!win.isDestroyed()){win.setProgressBar(p.percent/100);win.setTitle(`Yeniləmə endirilir: ${Math.round(p.percent)}%`)}});
  return up}
const idle=()=>{if(win&&!win.isDestroyed()){win.setProgressBar(-1);win.setTitle('Maya Hesablama')}};
async function update(manual){
  if(busy)return;if(!app.isPackaged){if(manual)dialog.showMessageBox(win,{message:'Yeniləmə yalnız quraşdırılmış proqramda işləyir.'});return}
  busy=true;let stage='check';
  try{const u=updater(),r=await u.checkForUpdates(),v=r?.updateInfo?.version;
    if(!r?.isUpdateAvailable){if(manual)await dialog.showMessageBox(win,{message:`Sizdə ən son versiyadır: ${app.getVersion()}`});return}
    const a=await dialog.showMessageBox(win,{type:'info',title:'Yeniləmə',message:`Yeni versiya var: ${v}`,detail:`Sizdəki versiya: ${app.getVersion()}\n\nProqram yeniləməni özü endirib quraşdıracaq və yenidən açılacaq. Partiyalarınız qalır.`,buttons:['İndi yenilə','Sonra'],defaultId:0,cancelId:1,noLink:true});
    if(a.response)return;
    stage='download';await u.downloadUpdate();
    stage='install';await wait(); // son yazılan fayla düşsün
    if(Object.keys(data).length)fs.writeFileSync(path.join(dir(),'maya-data-yenilemeden-evvel.json'),JSON.stringify(data));
    done=true;u.quitAndInstall(true,true);
  }catch(e){done=false;if(manual||stage!=='check')dialog.showMessageBox(win,{type:'warning',message:stage==='check'?'Yeniləmə yoxlanmadı':'Yeniləmə alınmadı',detail:'İnterneti yoxlayıb "Kömək → Yeniləməni yoxla" ilə yenidən cəhd edin. Proqram və partiyalarınız olduğu kimi qalır.'})}
  finally{busy=false;idle()}}
function open(){
  win=new BrowserWindow({width:1280,height:860,minWidth:420,minHeight:500,backgroundColor:'#ffffff',webPreferences:{spellcheck:false,preload:path.join(__dirname,'preload.js')}});
  win.webContents.once('did-finish-load',()=>setTimeout(()=>update(false),3000));win.on('page-title-updated',e=>e.preventDefault());win.setTitle('Maya Hesablama');win.maximize();win.loadFile(path.join(__dirname,'app','index.html'));
  win.webContents.on('will-navigate',e=>e.preventDefault());win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.on('close',e=>{if(done)return;e.preventDefault();done=true;win.hide();setTimeout(()=>{bk(false);win.destroy()},1300)});
}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{load();bk(true);setInterval(()=>bk(true),36e5);Menu.setApplicationMenu(Menu.buildFromTemplate([
  {label:'Fayl',submenu:[{label:'Ehtiyat nüsxə saxla…',click:backup},{label:'Ehtiyat nüsxədən bərpa et…',click:restore},{label:'Məlumat qovluğunu aç',click:()=>shell.openPath(dir())},{type:'separator'},{label:'Çıxış',role:'quit'}]},
  {label:'Düzəliş',submenu:[{label:'Kəs',role:'cut'},{label:'Kopyala',role:'copy'},{label:'Yapışdır',role:'paste'},{label:'Hamısını seç',role:'selectAll'}]},
  {label:'Görünüş',submenu:[{label:'Böyüt',role:'zoomIn',accelerator:'CmdOrCtrl+='},{label:'Kiçilt',role:'zoomOut'},{label:'Adi ölçü',role:'resetZoom'},{label:'Tam ekran',role:'togglefullscreen'}]},
  {label:'Kömək',submenu:[{label:'Yeniləməni yoxla',click:()=>update(true)},{label:'Versiya '+app.getVersion(),enabled:false}]}]));open()});
app.on('window-all-closed',()=>app.quit());
