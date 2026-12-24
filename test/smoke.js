// Quraşdırılmış proqramı yoxlayır.  node test/smoke.js <exe> old|new|fresh [məlumat qovluğu]
// old: 1.0.0 ilə partiyalar yazır. new: üstündən 1.1.0 qurulandan sonra həmin məlumatı yoxlayır. fresh: sıfırdan.
const {_electron}=require('playwright-core'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const [,,exe,mode,dir]=process.argv,args=(process.env.MAYA_ARGS||'').split(' ').filter(Boolean);
const D=dir||(mode==='fresh'?fs.mkdtempSync(path.join(os.tmpdir(),'maya-')):null);
const go=async()=>{const env={...process.env};if(D)env.MAYA_DATA=D;const a=await _electron.launch({executablePath:exe,args,env});const p=await a.firstWindow();p.setDefaultTimeout(10000);p.on('pageerror',e=>{console.error(e);process.exit(1)});await p.waitForSelector('#app:not([hidden])');return[a,p]};
const close=async a=>{const end=new Promise(r=>a.process().once('exit',r));await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await end};
const big=p=>p.textContent('.big'),val=(p,id)=>p.inputValue(`[id="${id}"]`);
const paste=async(p,t)=>{await p.click('[data-a=paste]');await p.fill('#ptext',t);await p.click('[data-a=doPaste]')};
const pick=async(p,n)=>{const v=await p.$$eval('#pick option',(o,n)=>o.find(x=>x.textContent.startsWith(n)).value,n);await p.selectOption('#pick',v);await p.waitForFunction(n=>document.getElementById('s.name')?.value===n||!document.getElementById('s.name'),n)};
const ROW='Kod\tAd\tSay\tQiymət\nA-1\tFiltr\t10\t12,5';
const old=async()=>{const [a,p]=await go();for(const n of ['Birinci','İkinci']){await p.click('#newS');await p.fill('[id="s.name"]',n);await paste(p,ROW);await p.click('#t-xerc');await p.click('[data-a=own]');await p.fill('#n-name','Öz xərc');await p.fill('#n-plan',n==='Birinci'?'100':'200');await p.click('[data-a=addown]');await p.waitForTimeout(1200)}
 assert.equal(await big(p),'533,36 ₼');await close(a);console.log('1.0.0 ilə 2 partiya yazıldı')};
// köhnə 2 partiya durur, ayar dəyişəndə dəyişmir, yeni partiya yeni dərəcəni alır
const upgrade=async()=>{let [a,p]=await go();const cost={Birinci:'433,36 ₼',İkinci:'533,36 ₼'};
 const same=async()=>{await p.click('#t-mal');for(const n in cost){await pick(p,n);assert.equal(await big(p),cost[n],n);assert.equal(await p.locator('.items tbody tr').count(),1)}};
 assert.equal(await p.locator('#pick option').count(),2);await same();
 await p.click('#t-ayar');await p.fill('[id="c.vat"]','20');await p.fill('[id="b.0.fee"]','115');await p.fill('[id="c.sheet"]','50');await p.waitForTimeout(1500);await same();
 await close(a);[a,p]=await go();await same();
 await p.click('#newS');await p.fill('[id="s.name"]','Üçüncü');await paste(p,ROW);if(await p.$('[data-a=doImp]'))await p.click('[data-a=doImp]');
 assert.equal(await big(p),'458,25 ₼'); // 244,375*1,2 + 115 + 50
 await p.click('#t-gomruk');assert.equal(await p.locator('[data-a=tax]').count(),0);
 await p.click('#t-mal');await pick(p,'Birinci');await p.click('#t-gomruk');await p.click('[data-a=tax]');assert.equal(await big(p),'558,25 ₼');await p.click('#undo');assert.equal(await big(p),cost.Birinci);
 await p.waitForTimeout(1200);await same();await close(a);console.log('Köhnə partiyalar və dərəcələr OK')};
const fresh=async()=>{let [a,p]=await go();await p.click('#newS');await p.fill('[id="s.name"]','Sınaq');
 await paste(p,'Faktura 15\t\t\t\t\nOEM\tAdı\tQiymət (1 ədəd)\tSay\tTotal weight\nA-1\tFiltr\t12,5\t10\t4\nB-2\tDisk\t50\t4\t12\n\tCəmi\t\t14\t16');
 assert.deepEqual(await p.$$eval('[data-im]',e=>e.map(x=>x.value)),['code','name','price','qty','kgT']);
 await p.screenshot({path:'screen-idxal.png',fullPage:true});
 const cells=()=>p.$$eval('#impres tbody tr:first-child td',t=>t.map(x=>x.textContent.trim()));assert.deepEqual(await cells(),['A-1','Filtr','','10','—','12,50','0,40','—','—']);
 await p.selectOption('#im-4','kg');assert.equal((await cells())[6],'4,00');await p.selectOption('#im-2','qty');assert.equal(await p.inputValue('#im-3'),''); // eyni sahə iki sütunda ola bilməz
 await p.selectOption('#im-2','price');await p.selectOption('#im-3','qty');await p.selectOption('#im-4','kgT');assert.equal(await p.locator('.items input[aria-label="OEM kod"]').count(),1);
 await p.click('[data-a=doImp]');assert.deepEqual(await p.$$eval('.items tbody tr',t=>t.map(r=>[...r.querySelectorAll('input')].map(i=>i.value).join('|'))),['A-1|Filtr||10||12,5|0.4|||','B-2|Disk||4||50|3|||']);
 // eyni cədvəl Excel faylından
 const X=require('../app/xlsx.full.min.js'),wb=X.utils.book_new();X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Qiymət (1 ədəd)','Say','Total weight','OEM','Adı'],[7.25,20,50,'C-3','Kəmər']]),'a');const f=path.join(os.tmpdir(),'maya-in.xlsx');fs.writeFileSync(f,X.write(wb,{type:'buffer',bookType:'xlsx'}));
 await p.click('[data-a=paste]');await p.setInputFiles('#file',f);await p.click('[data-a=doImp]');assert.equal(await p.locator('.items tbody tr').count(),3);assert.equal(await p.locator('.items tbody tr:last-child input').nth(6).inputValue(),'2.5');
 // tam zay mal
 const num=async()=>{const t=await p.$$eval('.figs b',b=>b.at(-1).textContent);return parseFloat(t.replace(/[\s\u00a0₼]/g,'').replace('−','-').replace(',','.'))};
 const before=await num(),cost=await big(p);await p.locator('.items tbody tr:last-child input').nth(4).fill('20');assert.equal(await big(p),cost);const after=await num();assert(after<before-145*1.3,`${before} -> ${after}`);
 await p.click('#t-netice');assert.match(await p.textContent('.res tbody tr:last-child'),/−.*itki/);await p.click('.res tbody tr:last-child [data-a=det]');assert.match(await p.textContent('.det'),/Satıla bilən mal yoxdur/);await p.screenshot({path:'screen.png',fullPage:true});
 const out=path.join(D,'out.xlsx');await a.evaluate(({dialog,shell},f)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:f});shell.showItemInFolder=()=>{}},out);await p.click('[data-a=xlsx]');for(let i=0;i<50&&!fs.existsSync(out);i++)await p.waitForTimeout(100);
 await p.waitForTimeout(300);const W=X.read(fs.readFileSync(out)),y=Object.fromEntries(X.utils.sheet_to_json(W.Sheets.Yekun,{header:1}));assert(y['Tam zay malın itkisi, AZN']>145);assert(Math.abs(y['Gözlənilən mənfəət, AZN']-after)<.02);
 await p.waitForTimeout(1000);await close(a);[a,p]=await go();assert.equal(await val(p,'s.name'),'Sınaq');assert.equal(await big(p),cost);await close(a);console.log('Yeni versiya OK')};
({old,new:upgrade,fresh})[mode]().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
