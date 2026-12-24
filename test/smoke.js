// Quraşdırılmış proqramı açır, partiya yazır, bağlayır və məlumatın qaldığını yoxlayır.
const {_electron}=require('playwright-core'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const D=fs.mkdtempSync(path.join(os.tmpdir(),'maya-')),exe=process.argv[2];
const go=async()=>{const a=await _electron.launch({executablePath:exe,env:{...process.env,MAYA_DATA:D}});const p=await a.firstWindow();p.on('pageerror',e=>{console.error(e);process.exit(1)});await p.waitForSelector('#app:not([hidden])');return[a,p]};
(async()=>{let [a,p]=await go();await p.click('#newS');await p.fill('[id="s.name"]','Sınaq');await p.click('[data-a=paste]');
await p.fill('#ptext','Kod\tAd\tSay\tQiymət\nA-1\tFiltr\t10\t12,5');await p.click('[data-a=doPaste]');
await p.click('#t-xerc');await p.click('[data-a=own]');await p.fill('#n-name','Öz xərc');await p.fill('#n-plan','100');await p.click('[data-a=addown]');
// 212,50 mal + 31,88 rüsum + 43,99 ƏDV + 45 yığım + 100 öz xərc
const cost=await p.textContent('.big');assert.equal(cost,'433,36 ₼');
const out=path.join(D,'out.xlsx');await a.evaluate(({dialog,shell},f)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:f});shell.showItemInFolder=()=>{}},out);
await p.click('#t-netice');await p.click('[data-a=xlsx]');for(let i=0;i<50&&!fs.existsSync(out);i++)await p.waitForTimeout(100);assert(fs.statSync(out).size>5000);
const end=new Promise(r=>a.process().once('exit',r));await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await end;
[a,p]=await go();assert.equal(await p.inputValue('[id="s.name"]'),'Sınaq');assert.equal(await p.textContent('.big'),cost);
await p.screenshot({path:'screen.png'});console.log('OK',cost);await a.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
