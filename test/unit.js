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
const H={'Qiymət (1 ədəd)':'price','Say':'qty','Say (ədəd)':'qty','Total weight':'kgT','Total Weight (kg)':'kgT','Ümumi çəki':'kgT','ÇƏKİ':'kg','Çəki, kq/ədəd':'kg','Weight/pc':'kg','Unit weight':'kg','Unit price':'price','PRICE USD':'price','Total price':'priceT','Amount':'priceT','Cəmi məbləğ':'priceT','Total':'priceT','Qty':'qty','Total qty':'qty','OEM No':'code','Part number':'code','Part name':'name','Malın adı':'name','ADI':'name','Description':'name','Brand':'brand','Marka':'brand','HS code':'','XİF MN kodu':'','Barkod':'','CBM':'m3','Total CBM':'m3T','Həcm, m³/ədəd':'m3','Rüsum, %':'duty','Кол-во':'qty','Цена за шт':'price','Сумма':'priceT','Вес общий':'kgT','Наименование':'name','Артикул':'code','Adet':'qty','Birim fiyat':'price','Toplam tutar':'priceT','Zay':'bad','№':'','Unit':'','Qty per carton':'','Çəki (qram)':'','1 ədədin qiyməti':'price','Ümumi say':'qty'};
for(const [h,f] of Object.entries(H))a.equal(guess(h),f,h);
const rows=[['INVOICE 77','','','',''],['Date','2026-12-01','','',''],['OEM','Adı','Qiymət (1 ədəd)','Say','Total weight'],['A-1','Filtr',12.5,10,4],['B-2','Disk','1.050,25','1,200','3600'],['','Cəmi','','1210','3604'],['C-3','Kəmər',5,'',2]];
a.equal(findHead(rows),2);const m=mapFor(rows,2);a.deepEqual(m,['code','name','price','qty','kgT']);const b=build(rows,2,m);
a.deepEqual(b.items.map(i=>[i.code,Maya.num(i.price),i.qty,i.kg]),[['A-1',12.5,'10','0.4'],['B-2',1050.25,'1200','3'],['C-3',5,'','']]);a.deepEqual(b.skipped,['Cəmi']);a.equal(b.noQty,1);
a.equal(findHead([['A-1','Filtr','Bosch',10,5]]),-1);a.deepEqual(mapFor([['A','B','C',1,2]],-1),['code','name','brand','qty','price']);
a.equal(build([['x','y',3,10]],-1,['code','name','qty','priceT']).items[0].price,'3.333333333');
console.log('unit OK');
