// Lisenziya: Ed25519 imzası. Gizli açar yalnız satıcının kompüterindədir, proqramda yalnız açıq açar olur.
// lisenziya.json-da publicKey boşdursa, məhdudiyyət işləmir.
const crypto=require('crypto'),fs=require('fs'),path=require('path');
const pub=k=>crypto.createPublicKey({key:Buffer.from(k,'base64url'),format:'der',type:'spki'});
const pack=(p,key)=>{const b=Buffer.from(JSON.stringify(p)).toString('base64url');return b+'.'+crypto.sign(null,Buffer.from(b),key).toString('base64url')};
function open(text,publicKey){try{const [b,s]=String(text).replace(/\s/g,'').split('.');if(!crypto.verify(null,Buffer.from(b),pub(publicKey),Buffer.from(s,'base64url')))return null;return JSON.parse(Buffer.from(b,'base64url'))}catch(e){return null}}
const day=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
module.exports=({dir,cfg,machine,now=()=>new Date(),mem={get:()=>0,set(){}}})=>{
  const F=n=>path.join(dir,n),read=n=>{try{return JSON.parse(fs.readFileSync(F(n),'utf8'))}catch(e){return null}},write=(n,o)=>fs.writeFileSync(F(n),JSON.stringify(o));
  const owner=()=>{const o=read('satici-acari.json');try{return o&&{key:crypto.createPrivateKey(o.privateKey),publicKey:o.publicKey,privateKey:o.privateKey}}catch(e){return null}};
  const check=t=>{const p=open(t,cfg.publicKey);if(!p)return'Açar səhvdir. Onu tam kopyaladığınızı yoxlayın.';if(p.m&&p.m!==machine)return'Bu açar başqa kompüter üçündür.';if(p.u&&p.u<day(now()))return'Açarın müddəti bitib.';return p};
  return{
    status(){const o=owner(),base={machine,owner:o?{publicKey:o.publicKey,active:o.publicKey===cfg.publicKey}:null};
      if(!cfg.publicKey)return{...base,mode:'off',ok:true};
      if(base.owner?.active)return{...base,mode:'owner',ok:true};
      const st=read('lisenziya.json')||{};if(st.key){const p=check(st.key);if(typeof p==='object')return{...base,mode:'licensed',ok:true,name:p.n,until:p.u||''}}
      // sınağın başlanğıcı iki yerdədir, erkən olan götürülür
      const kept=mem.get(),start=Math.min(...[st.start,kept,now().getTime()].filter(x=>x>0));if(st.start!==start){st.start=start;write('lisenziya.json',st)}if(kept!==start)mem.set(start);
      const left=Math.ceil((cfg.trialDays||30)-(now().getTime()-st.start)/864e5);return{...base,mode:'trial',left:Math.max(left,0),ok:left>0}},
    activate(t){const p=check(t);if(typeof p==='string')return{error:p};write('lisenziya.json',{...(read('lisenziya.json')||{}),key:String(t).replace(/\s/g,'')});return{ok:true}},
    create(){if(!owner()){if(fs.existsSync(F('satici-acari.json')))throw Error('Satıcı açarı faylı oxunmur');const k=crypto.generateKeyPairSync('ed25519');write('satici-acari.json',{publicKey:k.publicKey.export({format:'der',type:'spki'}).toString('base64url'),privateKey:k.privateKey.export({format:'pem',type:'pkcs8'})})}return owner().publicKey},
    make({name,machine:m,until}){const o=owner();if(!o)return{error:'Satıcı açarı yoxdur.'};m=String(m||'').trim().toUpperCase();if(!name||!/^[0-9A-F]{4}(-[0-9A-F]{4}){2}$/.test(m))return{error:'Müştərinin adını və kompüter kodunu (XXXX-XXXX-XXXX) yazın.'};return{key:pack({n:name,m,u:until||''},o.key)}},
    exportOwner:()=>read('satici-acari.json'),
    importOwner(o){try{const k=crypto.createPrivateKey(o.privateKey),p=crypto.createPublicKey(k).export({format:'der',type:'spki'}).toString('base64url');if(owner()&&owner().publicKey!==p)return{error:'Bu kompüterdə başqa satıcı açarı var.'};write('satici-acari.json',{publicKey:p,privateKey:o.privateKey});return{ok:true}}catch(e){return{error:'Bu, satıcı açarı faylı deyil.'}}}
  }};
