// Quraşdırılmış proqramın özünü yeniləməsini yoxlayır: node test/update.js <exe> <yeni versiyanın qovluğu> <yeni versiya>
const {_electron}=require('playwright-core'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),{execFileSync,execSync}=require('child_process');
const [,,exe,next,ver]=process.argv,sleep=t=>new Promise(r=>setTimeout(r,t));
const got=[],srv=http.createServer((q,s)=>{const f=path.join(next,path.basename(decodeURIComponent(q.url.split('?')[0])));got.push(path.basename(f));if(!fs.existsSync(f)){s.statusCode=404;return s.end()}
 const n=fs.statSync(f).size,m=/bytes=(\d+)-(\d+)?$/.exec(q.headers.range||'');if(m){const a=+m[1],b=m[2]?+m[2]:n-1;s.writeHead(206,{'Content-Range':`bytes ${a}-${b}/${n}`,'Content-Length':b-a+1});return fs.createReadStream(f,{start:a,end:b}).pipe(s)}
 s.writeHead(200,{'Content-Length':n});fs.createReadStream(f).pipe(s)});
const version=()=>{try{return execFileSync('powershell',['-NoProfile','-Command',`(Get-Item '${exe}').VersionInfo.ProductVersion`]).toString().trim()}catch(e){return ''}};
const go=async(feed,answer)=>{const a=await _electron.launch({executablePath:exe,env:{...process.env,MAYA_FEED:feed}});
 await a.evaluate(({dialog},r)=>{global.asked=[];dialog.showMessageBox=async(w,o)=>{global.asked.push(o.message);return{response:r}}},answer);
 const p=await a.firstWindow();await p.waitForSelector('#app:not([hidden])');return[a,p]};
const asked=a=>a.evaluate(()=>global.asked);
const close=async a=>{const end=new Promise(r=>a.process().once('exit',r));await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await end};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const feed=`http://127.0.0.1:${srv.address().port}`,was=version();
 // internet yoxdur: səssiz açılır
 let [a,p]=await go('http://127.0.0.1:9',0);await sleep(6000);assert.deepEqual(await asked(a),[]);const cost=await p.textContent('.big'),n=await p.locator('#pick option').count();await close(a);
 // "Sonra": heç nə dəyişmir
 [a,p]=await go(feed,1);await sleep(6000);assert.deepEqual(await asked(a),[`Yeni versiya var: ${ver}`]);assert(!got.some(x=>x.endsWith('.exe')));await close(a);assert.equal(version(),was);
 // "İndi yenilə": son düzəliş də qalmalıdır
 [a,p]=await go(feed,0);await p.fill('[id="s.name"]','Yeniləmədən əvvəl');const end=new Promise(r=>a.process().once('exit',r));await end;
 for(let i=0;i<60&&!version().startsWith(ver);i++)await sleep(1000);assert(version().startsWith(ver),version());
 let run='';for(let i=0;i<30&&!run.includes('Maya');i++){await sleep(1000);run=execSync('tasklist /FI "IMAGENAME eq Maya Hesablama.exe"').toString()}assert(run.includes('Maya'),'yenidən açılmadı');
 await sleep(6000);execSync('taskkill /F /IM "Maya Hesablama.exe"');await sleep(2000);
 [a,p]=await go(feed,0);assert.equal(await a.evaluate(({app})=>app.getVersion()),ver);assert.equal(await p.inputValue('[id="s.name"]'),'Yeniləmədən əvvəl');assert.equal(await p.textContent('.big'),cost);assert.equal(await p.locator('#pick option').count(),n);
 await sleep(6000);assert.deepEqual(await asked(a),[]);await close(a);console.log('Avtomatik yeniləmə OK',was,'->',ver);process.exit(0)})().catch(e=>{console.error(e,got);process.exit(1)});
