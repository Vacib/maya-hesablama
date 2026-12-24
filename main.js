const {app,BrowserWindow,Menu,dialog,ipcMain,shell}=require('electron'),fs=require('fs'),path=require('path');
if(process.env.MAYA_DATA)app.setPath('userData',process.env.MAYA_DATA);
if(!app.requestSingleInstanceLock())app.quit();
const dir=()=>app.getPath('userData'),file=()=>path.join(dir(),'maya-data.json');
let win,data={};
const valid=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>/^(shipments|config)\//.test(k)&&o[k]&&typeof o[k]==='object');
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
ipcMain.handle('save',async(e,name,buf)=>{
  const r=await dialog.showSaveDialog(win,{title:'Excel faylını saxla',defaultPath:path.join(app.getPath('documents'),path.basename(name)),filters:[{name:'Excel',extensions:['xlsx']}]});
  if(r.canceled)return false;fs.writeFileSync(r.filePath,Buffer.from(buf));shell.showItemInFolder(r.filePath);return true});
const wait=()=>new Promise(r=>setTimeout(r,1100)); // səhifənin son yazdığı da fayla düşsün
async function backup(){await wait();const d=new Date(),s=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
  const r=await dialog.showSaveDialog(win,{title:'Ehtiyat nüsxə',defaultPath:path.join(app.getPath('documents'),`Maya ehtiyat nüsxə ${s}.json`),filters:[{name:'Ehtiyat nüsxə',extensions:['json']}]});
  if(r.canceled)return;try{fs.writeFileSync(r.filePath,JSON.stringify(data));dialog.showMessageBox(win,{message:'Ehtiyat nüsxə saxlanıldı.'})}catch(x){dialog.showErrorBox('Saxlanmadı',x.message)}}
async function restore(){
  const r=await dialog.showOpenDialog(win,{title:'Ehtiyat nüsxəni seçin',filters:[{name:'Ehtiyat nüsxə',extensions:['json']}],properties:['openFile']});if(r.canceled)return;
  let o;try{o=JSON.parse(fs.readFileSync(r.filePaths[0],'utf8'))}catch(e){}
  if(!valid(o))return dialog.showErrorBox('Bərpa olunmadı','Bu fayl proqramın ehtiyat nüsxəsi deyil.');
  const a=await dialog.showMessageBox(win,{type:'warning',message:'Hazırkı bütün partiyalar nüsxədəkilərlə əvəz olunsun?',buttons:['Əvəz et','Ləğv et'],defaultId:1,cancelId:1});
  if(a.response)return;await wait();try{write(o);win.reload()}catch(x){dialog.showErrorBox('Bərpa olunmadı',x.message)}}
function open(){
  win=new BrowserWindow({width:1280,height:860,minWidth:420,minHeight:500,backgroundColor:'#ffffff',webPreferences:{spellcheck:false,preload:path.join(__dirname,'preload.js')}});
  win.maximize();win.loadFile(path.join(__dirname,'app','index.html'));
  win.webContents.on('will-navigate',e=>e.preventDefault());win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  let done=false;win.on('close',e=>{if(done)return;e.preventDefault();done=true;win.hide();setTimeout(()=>win.destroy(),1300)});
}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{load();Menu.setApplicationMenu(Menu.buildFromTemplate([
  {label:'Fayl',submenu:[{label:'Ehtiyat nüsxə saxla…',click:backup},{label:'Ehtiyat nüsxədən bərpa et…',click:restore},{label:'Məlumat qovluğunu aç',click:()=>shell.openPath(dir())},{type:'separator'},{label:'Çıxış',role:'quit'}]},
  {label:'Düzəliş',submenu:[{label:'Kəs',role:'cut'},{label:'Kopyala',role:'copy'},{label:'Yapışdır',role:'paste'},{label:'Hamısını seç',role:'selectAll'}]},
  {label:'Görünüş',submenu:[{label:'Böyüt',role:'zoomIn',accelerator:'CmdOrCtrl+='},{label:'Kiçilt',role:'zoomOut'},{label:'Adi ölçü',role:'resetZoom'},{label:'Tam ekran',role:'togglefullscreen'}]}]));open()});
app.on('window-all-closed',()=>app.quit());
