require('../app/calc.js');require('../app/import.js');
const a=require('assert'),{calc}=Maya,{guess,findHead,mapFor,build}=MayaImport,near=(x,y)=>a(Math.abs(x-y)<1e-6,x+' != '+y);
const set={vat:18,sheet:0,bands:[{to:'',fee:0}]};
// 1. tam zay malın itkisi
let s={cur:'AZN',rates:{},noVat:true,duty:0,mRetail:50,items:[{id:'a',qty:10,price:10},{id:'b',qty:5,bad:5,price:20,sale:99}],exps:[]};
let r=calc(s,set);near(r.T.loss,100);near(r.T.profit,-50);near(r.T.profit,r.T.revenue-r.T.cost);near(r.L[1].profit,0);
near(calc({...s,items:[s.items[0]]},set).T.profit,50);near(calc({...s,items:[{id:'a',qty:10,bad:2,price:10}]},set).T.profit,50);
r=calc({...s,vatPayer:true},set);near(r.T.profit,-50);
// 3. öz dərəcələri
s={...s,noVat:false,tax:{vat:'18',sheet:'30',bands:[{to:'',fee:'60'}]},sheets:1};
const x=calc(s,set).T.cost;near(calc(s,{vat:20,sheet:99,bands:[{to:'',fee:999}]}).T.cost,x);near(x,200*1.18+90);
// 2. sütunlar
const H={'Qiymət (1 ədəd)':'price','Say':'qty','Say (ədəd)':'qty','Total weight':'kgT','Total Weight (kg)':'kgT','Ümumi çəki':'kgT','ÇƏKİ':'kg','Çəki, kq/ədəd':'kg','Weight/pc':'kg','Unit weight':'kg','Unit price':'price','PRICE USD':'price','Total price':'priceT','Amount':'priceT','Cəmi məbləğ':'priceT','Total':'priceT','Qty':'qty','Total qty':'qty','OEM No':'code','Part number':'code','Part name':'name','Malın adı':'name','ADI':'name','Description':'name','Brand':'brand','Marka':'brand','HS code':'hs','XİF MN kodu':'hs','Barkod':'','CBM':'m3','Total CBM':'m3T','Həcm, m³/ədəd':'m3','Rüsum, %':'duty','Кол-во':'qty','Цена за шт':'price','Сумма':'priceT','Вес общий':'kgT','Наименование':'name','Артикул':'code','Adet':'qty','Birim fiyat':'price','Toplam tutar':'priceT','Zay':'bad','№':'','Unit':'','Qty per carton':'','Çəki (qram)':'','1 ədədin qiyməti':'price','Ümumi say':'qty'};
for(const [h,f] of Object.entries(H))a.equal(guess(h),f,h);
const rows=[['INVOICE 77','','','',''],['Date','2026-12-01','','',''],['OEM','Adı','Qiymət (1 ədəd)','Say','Total weight'],['A-1','Filtr',12.5,10,4],['B-2','Disk','1.050,25','1,200','3600'],['','Cəmi','','1210','3604'],['C-3','Kəmər',5,'',2]];
a.equal(findHead(rows),2);const m=mapFor(rows,2);a.deepEqual(m,['code','name','price','qty','kgT']);const b=build(rows,2,m);
a.deepEqual(b.items.map(i=>[i.code,Maya.num(i.price),i.qty,i.kg]),[['A-1',12.5,'10','0.4'],['B-2',1050.25,'1200','3'],['C-3',5,'','']]);a.deepEqual(b.skipped,['Cəmi']);a.equal(b.noQty,1);
a.equal(findHead([['A-1','Filtr','Bosch',10,5]]),-1);a.deepEqual(mapFor([['A','B','C',1,2]],-1),['code','name','brand','qty','price']);
a.equal(build([['x','y',3,10]],-1,['code','name','qty','priceT']).items[0].price,'3.333333333');
console.log('unit OK');
// ---------- 2.0 ----------
require('../app/trade.js');const T=MayaTrade,fs=require('fs'),os=require('os'),path=require('path');
const sh=(id,date,status,items,o={})=>({id,date,status,cur:'AZN',rates:{},noVat:true,duty:0,mWhole:10,mRetail:50,autoFee:false,items,exps:[],sup:id,...o});
const L1=[sh('p1','2026-01-01',T.IN,[{id:'x',code:'A-1',name:'Əyləc',qty:10,price:10}]),sh('p2','2026-02-01',T.IN,[{id:'y',code:'a1',name:'Əyləc',qty:10,price:20}]),sh('p3','2026-03-01','Yoldadır',[{id:'z',code:'A1',name:'Əyləc',qty:5,price:20}])];
const sale=(id,date,items,o={})=>({id,date,at:1,items:items.map(i=>({key:'A1',...i})),pays:[],...o});
let B=T.book(L1,set,[]);let o=B.P.get('A1');a.deepEqual([o.got,o.way,o.left,o.value],[20,5,20,300]);
B=T.book(L1,set,[sale('s1','2026-02-02',[{qty:12,price:30}],{disc:36,pays:[{sum:100}]})]);let z=B.S.get('s1');
near(z.total,324);near(z.cost,10*10+2*20);near(z.profit,324-140);near(z.debt,224);near(B.P.get('A1').left,8);near(B.P.get('A1').value,160);
// yeni partiya köhnə satışın qazancını dəyişmir
near(T.book([...L1,sh('p4','2026-04-01',T.IN,[{id:'q',code:'A1',qty:9,price:99}])],set,[sale('s1','2026-02-02',[{qty:12,price:30}],{disc:36})]).S.get('s1').profit,184);
// qaytarma: 2 sağlam anbara, 1 zay
B=T.book(L1,set,[sale('s1','2026-02-02',[{qty:12,price:30,ret:2,retBad:1}],{disc:36})]);z=B.S.get('s1');near(z.total,9*27);near(z.cost,100);near(B.P.get('A1').left,10);
// qalıqdan çox, tam qaytarma, ƏDV ödəyicisi
near(T.book(L1,set,[sale('s','2026-05-01',[{qty:25,price:30}])]).P.get('A1').miss,5);near(T.book(L1,set,[sale('s','2026-05-01',[{qty:3,price:30,ret:3}])]).S.get('s').profit,0);
near(T.book([sh('v','2026-01-01',T.IN,[{id:'x',code:'A1',qty:1,price:10}],{vatPayer:true})],set,[sale('s','2026-01-02',[{qty:1,price:23.6}])]).S.get('s').profit,10);
near(T.book([sh('b','2026-01-01',T.IN,[{id:'x',code:'A1',qty:2,bad:2,price:10}])],set,[]).lost[0].cost,20);
// axtarış
const O={i:{code:'04465-33471',name:'Ön əyləc kolodkası',brand:'Toyota'}},pt={fit:'Toyota Camry 2012-2017; Lexus ES 2018+',cross:'GDB3426, 0986-494-339'};
for(const [q,v] of [['camry 2015 əyləc',1],['CAMRY 2015 EYLEC',1],['camry 2019',0],['lexus 2020',1],['lexus 2015',0],['0446533471',1],['gdb 3426',1],['0986494339',1],['honda',0],['',1]])a.equal(!!T.match(O,pt,q),!!v,q);
a.equal(T.dutyFor('8708 30 910 9',[{code:'8708',duty:'15'},{code:'8708 30',duty:'5'}]),'5');a.equal(T.dutyFor('8421',[{code:'8421 23',duty:'1'}]),'');
// alış hesabı real partiya ilə eyni nəticə verməlidir
const ps={cur:'USD',rates:{USD:1.7},duty:15,sheets:1,status:T.IN,items:[{id:'a',qty:10,price:20,kg:3}],tax:{vat:18,sheet:30,bands:[{to:'',fee:15}]},exps:[{id:1,plan:60,cur:'USD',mode:'fix',basis:'kg',customs:true,inCost:true},{id:2,plan:10,cur:'USD',mode:'fix',basis:'value',customs:true,inCost:true},{id:3,plan:50,cur:'AZN',mode:'fix',basis:'value',inCost:true}]};
const R1=T.ratios(ps,set),b1=T.buy({...R1,rate:1.7,kg:3,duty:15,price:20,market:80,markup:25});near(b1.cost,calc(ps,set).L[0].unit);near(T.buy({...R1,rate:1.7,kg:3,duty:15,price:b1.max,market:80,markup:25}).markup,25);
a.deepEqual(T.cbar('<ValCurs><ValType Type="x"><Valute Code="USD"><Nominal>1</Nominal><Name>ABŞ</Name><Value>1.7</Value></Valute><Valute Code="JPY"><Nominal>100</Nominal><Value>1.0933</Value></Valute></ValType></ValCurs>'),{USD:1.7,JPY:.010933});
// lisenziya
const mkd=()=>fs.mkdtempSync(path.join(os.tmpdir(),'lic-')),Lz=require('../lisenziya'),D0=mkd(),D1=mkd(),MC='AB12-CD34-EF56';let now=new Date(2026,0,1);
a.equal(Lz({dir:D0,cfg:{publicKey:''},machine:MC}).status().mode,'off');const pk=Lz({dir:D0,cfg:{publicKey:''},machine:MC}).create(),cfg={publicKey:pk,trialDays:30},own=Lz({dir:D0,cfg,machine:MC}),cli=Lz({dir:D1,cfg,machine:MC,now:()=>now});
a.equal(own.status().mode,'owner');a.equal(own.create(),pk);a.equal(cli.status().left,30);now=new Date(2026,1,15);a.equal(cli.status().ok,false);
a(cli.activate('yalan.acar').error);a(cli.activate(own.make({name:'Əli',machine:'0000-0000-0000'}).key).error);a(cli.activate(own.make({name:'Əli',machine:MC,until:'2026-01-10'}).key).error);
const K=own.make({name:'Əli',machine:MC,until:'2026-12-31'}).key;a(cli.activate(K.slice(0,-3)+'AAA').error);a(cli.activate(K.replace(/(.{40})/g,'$1\n')).ok);a.deepEqual([cli.status().ok,cli.status().name],[true,'Əli']);now=new Date(2027,0,1);a.equal(cli.status().ok,false);
a(own.make({name:'',machine:MC}).error);const D2=mkd(),o2=Lz({dir:D2,cfg,machine:MC});a(o2.importOwner(own.exportOwner()).ok);a.equal(o2.status().mode,'owner');a(o2.importOwner({}).error);
// nüsxə
const NX=require('../nusxe'),D3=mkd();a.equal(NX.run(D3,{'config/main':{}},'2026-01-01'),null);for(let i=1;i<=35;i++)NX.run(D3,{'shipments/1':{}},`2026-${i>31?'02':'01'}-${String(i>31?i-31:i).padStart(2,'0')}`);fs.writeFileSync(path.join(D3,'başqa.json'),'1');a.equal(fs.readdirSync(D3).length,31);a.equal(NX.last(D3),'2026-02-04');a.throws(()=>NX.run(path.join(D3,'yox'),{'shipments/1':{}},'2026-01-01'));
// partiya silinəndə və ya kod düzələndə satışın mayası itmir
const sr=[sale('s','2026-02-02',[{key:'KOHNE',ref:'x',qty:2,price:30,cost:10}])];z=T.book(L1,set,sr);near(z.S.get('s').profit,40);near(z.P.get('A1').left,18);near(T.book([],set,sr).S.get('s').profit,40);
console.log('2.0 unit OK');
