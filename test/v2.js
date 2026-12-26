// 2.0: anbar, satış, nisyə, qaytarma, PDF, nüsxə, lisenziya.  node test/v2.js <exe>
const {_electron}=require('playwright-core'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const exe=process.argv[2],args=(process.env.MAYA_ARGS||'').split(' ').filter(Boolean),D=fs.mkdtempSync(path.join(os.tmpdir(),'maya2-')),B=path.join(D,'nusxe');fs.mkdirSync(B);
const go=async()=>{const a=await _electron.launch({executablePath:exe,args,env:{...process.env,MAYA_DATA:D}}),p=await a.firstWindow();p.setDefaultTimeout(10000);p.on('pageerror',e=>{console.error(e);process.exit(1)});await p.waitForSelector('#app:not([hidden])');
 await a.evaluate(({dialog,shell},[D,B])=>{dialog.showSaveDialog=async(w,o)=>({canceled:false,filePath:D+'/'+o.defaultPath.split(/[\\/]/).pop()});dialog.showOpenDialog=async()=>({canceled:false,filePaths:[B]});shell.openPath=async()=>'';shell.showItemInFolder=()=>{}},[D,B]);return[a,p]};
const close=async a=>{const end=new Promise(r=>a.process().once('exit',r));await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await end};
const has=async n=>{for(let i=0;i<150;i++){const f=fs.readdirSync(D).find(x=>x.startsWith(n));if(f&&fs.statSync(path.join(D,f)).size>800)return path.join(D,f);await new Promise(r=>setTimeout(r,100))}throw Error('fayl yoxdur: '+n)};
const fig=(p,t)=>p.$$eval('#sum .figs>div',(d,t)=>d.find(x=>x.textContent.startsWith(t)).querySelector('b,.big').textContent,t);
(async()=>{let [a,p]=await go();const T=t=>p.click('#t-'+t),shot=n=>p.screenshot({path:`screen-${n}.png`,fullPage:true}),toast=async t=>p.waitForFunction(t=>document.getElementById('toast').textContent.includes(t),t);
 await T('ayar');await p.fill('[id="g-co.name"]','Avto Sınaq');await p.fill('[id="g-co.phone"]','+994 50 000 00 00');await p.click('#hsd summary');await p.fill('[id="g-hs.0.duty"]','5');
 await p.setInputFiles('#logo',path.join(__dirname,'..','icon.png'));await p.waitForSelector('#brand img');assert.match(await p.textContent('#brand'),/Avto Sınaq/);
 await p.click('[data-a=bkPick]');await p.waitForSelector('[data-a=bkOff]');await shot('ayar');
 // XİF MN rüsumu, partiya
 await p.click('#newS');await p.fill('[id="s.name"]','P1');await p.fill('[id="s.sup"]','Dubay MMC');
 await p.click('[data-a=paste]');await p.fill('#ptext','Kod\tAd\tMarka\tSay\tQiymət\tXİF MN\n04465-33471\tÖn əyləc kolodkası\tToyota\t10\t10\t8708 30 910\nGDB3426\tÖn əyləc kolodkası\tTRW\t5\t8\t8421');await p.click('[data-a=doPaste]');await p.click('[data-a=doImp]');
 assert.deepEqual(await p.$$eval('[aria-label="Rüsum"]',e=>e.map(x=>x.value)),['5','']);
 await shot('mal');await T('kat');assert.equal(await fig(p,'Yolda'),'15 ədəd');
 await T('mal');await p.selectOption('[id="s.status"]','Anbardadır');await T('kat');assert.equal(await fig(p,'Qalıq'),'15 ədəd');
 // uyğun avtomobil və əvəzedici
 await p.click('.ln:has-text("Ön əyləc") >> nth=0');await p.fill('#pf','Toyota Camry 2012-2017');await p.fill('#pc','GDB3426');await p.waitForTimeout(900);
 await p.fill('#q','camry 2015 əyləc');assert.equal(await p.locator('#katl tbody>tr>td:first-child>.ln').count(),1);await p.fill('#q','camry 2020');assert.match(await p.textContent('#katl'),/tapılmadı/);await p.fill('#q','');
 assert.match(await p.textContent('#katl .det'),/əvəzediciləri:.*GDB3426/);assert.match(await p.textContent('#katl .cmp'),/Dubay MMC/);await shot('anbar');
 await p.click('[data-a=plist]');await has('Qiymət siyahısı');await p.click('[data-a=labs]');await p.selectOption('[id="g-lb.n"]','all');await p.click('[data-a=labpdf]');const e1=await has('Etiketlər');
 const pages=f=>(fs.readFileSync(f,'latin1').match(/\/Type\s*\/Page\b/g)||[]).length;assert.equal(pages(e1),15);fs.renameSync(e1,path.join(D,'x58.pdf'));await p.selectOption('[id="g-lb.size"]','a4');await p.click('[data-a=labpdf]');const e4=await has('Etiketlər');assert.equal(pages(e4),1);fs.renameSync(e4,path.join(D,'xa4.pdf'));await p.selectOption('[id="g-lb.size"]','40x30');await p.click('[data-a=labpdf]');assert.equal(pages(await has('Etiketlər')),15);
 // satış
 await T('satis');await p.fill('#sq','camry 2015');await shot('axtar');await p.press('#sq','Enter');await p.fill('[id="g-ci.0.qty"]','11');await p.fill('[id="g-ci.0.price"]','50');await p.click('[data-a=sell]');await toast('anbarda 10 ədəd');
 await p.fill('[id="g-ci.0.qty"]','4');await p.fill('[id="g-ct.disc"]','20');assert.equal((await p.textContent('#csum')).trim(),'180,00');await p.selectOption('[id="g-ct.pay"]','nisye');await p.fill('[id="g-ct.paid"]','100');
 await p.click('[data-a=sell]');await toast('müştərinin adını');await p.fill('[id="g-ct.customer"]','Əli usta');await shot('satis');await p.click('[data-a=offer]');await has('Qiymət təklifi');await p.click('[data-a=sell]');await toast('yazıldı');
 assert.equal(await fig(p,'Müştərilərin'),'80,00 ₼');const n=t=>parseFloat(t.replace(/[\s\u00a0₼]/g,'').replace('−','-').replace(',','.')),c4=n(await fig(p,'Satılan'));assert(Math.abs(n(await fig(p,'Real'))-(180-c4))<.02);assert(c4>40*1.7);
 await p.fill('#r-0','1');await p.fill('#z-0','1');await p.click('[data-a=ret]');await toast('Qaytarma');assert.equal(await fig(p,'Satış'),'90,00 ₼');assert.equal(await fig(p,'Müştərilərin'),'0,00 ₼');assert(Math.abs(n(await fig(p,'Satılan'))-c4*.75)<.02);
 await p.click('[data-a=refund]');await toast('qaytarılması');assert.equal(await p.locator('[data-a=refund]').count(),0);await shot('satildi');await p.click('[data-a=salepdf]');await has('Satış 1');await T('kat');assert.equal(await fig(p,'Qalıq'),'12 ədəd');
 // alış hesabı
 await T('alis');await p.fill('[id="g-al.market"]','100');await p.fill('[id="g-al.price"]','20');const f1=await p.locator('[id="g-al.from"] option:has-text("P1")').getAttribute('value');await p.selectOption('[id="g-al.from"]',f1);assert.match(await p.textContent('#alr'),/Gətirməyə dəyər/);await shot('alis');
 await T('mal');await p.click('[data-a=template]');await has('Mallar-sablonu');
 await p.click('[data-a=cbar]');await p.waitForFunction(()=>/Mərkəzi Bank,|Məzənnə gəlmədi/.test(document.getElementById('toast').textContent),null,{timeout:40000});console.log('Məzənnə:',await p.textContent('#toast'));
 // yenidən açılış, nüsxə
 await p.waitForTimeout(1200);await close(a);const F=JSON.parse(fs.readFileSync(path.join(B,fs.readdirSync(B)[0])));assert.equal(Object.keys(F).filter(k=>k.startsWith('sales/')).length,1);
 [a,p]=await go();await T('satis');assert.equal(await fig(p,'Satış'),'90,00 ₼');assert.match(await p.textContent('#brand'),/Avto/);
 // lisenziya: açar yaradılır, müştəriyə açar verilir
 await T('ayar');assert.match(await p.textContent('#lic'),/tələb olunmur/);assert.match(await p.textContent('#mcode'),/^[0-9A-F]{4}(-[0-9A-F]{4}){2}$/);await p.click('#lic summary');await p.click('[data-a=licCreate]');await p.fill('#ln','Əli');await p.fill('#lm','AB12-CD34-EF56');await p.click('[data-a=licMake]');assert((await p.inputValue('#lout')).length>80);
 // 2.0.1
 const count=async()=>fig(p,'Qalıq'),val=k=>p.inputValue(`[id="${k}"]`),st=()=>p.evaluate(()=>window.maya.all());
 await T('mal');await p.click('[data-a=copy]');await toast('Surət');assert.equal(await val('s.status'),'Sifariş verilib');await T('kat');assert.equal(await count(),'12 ədəd');
 await p.waitForTimeout(900);{const o=Object.entries(await st()).filter(([k])=>k.startsWith('shipments/')).map(([,v])=>v);assert.equal(new Set(o.flatMap(s=>s.items.map(i=>i.id))).size,4);assert(o.find(s=>s.name==='P1').arr)}
 // rüsum: kod dəyişəndə köhnə faiz qalmır, əl ilə yazılan qalır
 await T('mal');const hs=p.locator('[aria-label="XİF MN kodu"]').first(),du=p.locator('[aria-label="Rüsum"]').first();assert.equal(await du.inputValue(),'5');await hs.fill('8421 23');await hs.press('Tab');assert.equal(await du.inputValue(),'');await du.fill('7');await hs.fill('8708 30');await hs.press('Tab');assert.equal(await du.inputValue(),'7');await toast('7% qaldı');
 // məzənnə gələnə qədər partiya dəyişir
 await a.evaluate(({ipcMain})=>{ipcMain.removeHandler('cbar');ipcMain.handle('cbar',async()=>{await new Promise(r=>setTimeout(r,700));return{date:'x',rates:{USD:9}}})});
 const opt=async t=>p.selectOption('#pick',await p.$$eval('#pick option',(o,t)=>o.find(x=>x.textContent.startsWith(t)).value,t));await p.waitForTimeout(900);await p.click('[data-a=cbar]');await opt('P1, ');await toast('yazılmadı');assert.notEqual(await val('rate.USD'),'9');
 await opt('P1 (surət)');await p.click('[data-a=dels]');await p.click('[data-a=dels]');await p.waitForFunction(()=>document.getElementById('pick').options.length===1);
 // kod düzələndə uyğun avtomobil qalır, satış da
 await p.locator('[aria-label="OEM kod"]').first().fill('04465-99999');await p.locator('[aria-label="OEM kod"]').first().press('Tab');await T('kat');await p.fill('#q','camry 2015');assert.match(await p.textContent('#katl'),/04465-99999/);await p.fill('#q','');assert.equal(await count(),'12 ədəd');
 // geri al satışda görünmür; mənfi endirim; iki dəfə basmaq
 await T('satis');assert.equal(await p.isVisible('#undo'),false);await p.fill('#sq','GDB3426');await p.press('#sq','Enter');await p.fill('[id="g-ct.disc"]','-20');await p.click('[data-a=sell]');await toast('mənfi ola bilməz');await p.fill('[id="g-ct.disc"]','');
 await p.dblclick('[data-a=sell]');await toast('№2');await p.waitForTimeout(300);assert.equal(Object.keys(await st()).filter(k=>k.startsWith('sales/')).length,2);await p.evaluate(()=>{});
 // axtarış
 await p.selectOption('#g-per','gun');await p.fill('#ss','əli');assert.equal(await p.locator('#salel [data-a=opens]').count(),1);await p.fill('#ss','№2');assert.equal(await p.locator('#salel [data-a=opens]').count(),1);await shot('axtaris');await p.click('[data-a=dsale]');await p.click('[data-a=dsale]');await toast('silindi');await p.fill('#ss','');
 // PDF internetə çıxmır, səhifədə yad skript işləmir
 {const http=require('http');let hit=0;const s=http.createServer((q,r)=>{hit++;r.end()});await new Promise(r=>s.listen(0,'127.0.0.1',r));const u=`http://127.0.0.1:${s.address().port}/x`;await p.evaluate(u=>window.maya.pdf('yad.exe',`<img src="${u}"><style>body{background:url(${u})}</style>salam`),u);await has('yad.exe.pdf');assert.equal(hit,0);s.close();
  await p.evaluate(()=>{const d=document.createElement('div');d.innerHTML='<img src=x onerror="window.pis=1">';document.body.append(d)});await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>window.pis),undefined)}
 // satış silinir, mal qayıdır
 await T('satis');await p.click('[data-a=opens]');await p.click('[data-a=dsale]');await p.click('[data-a=dsale]');await toast('silindi');await T('kat');assert.equal(await fig(p,'Qalıq'),'15 ədəd');
 await close(a);console.log('2.0 OK',D)})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
