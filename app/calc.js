// Maya dəyəri hesablama mühərriki. DOM-dan asılı deyil: calc(partiya, ayarlar) -> nəticə (hamısı AZN).
(function (root) {
  // "1 234,56", "1.234,56", "1,234.56", "12,5" -> ədəd
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let t = String(v ?? '').replace(/[^\d.,\-]/g, '');
    const c = t.lastIndexOf(','), d = t.lastIndexOf('.');
    if (c > -1 && d > -1) t = c > d ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (c > -1) t = t.split(',').length > 2 ? t.replace(/,/g, '') : t.replace(',', '.');
    else if (t.split('.').length > 2) t = t.replace(/\./g, '');
    const n = parseFloat(t);
    return isFinite(n) ? n : 0;
  }
  const filled = v => String(v ?? '').trim() !== '';
  const sum = a => a.reduce((x, y) => x + y, 0);

  // s.tax: partiyanın öz dərəcələri. Köhnə partiyada yoxdursa, ümumi ayarlar işlənir.
  function calc(s, common) {
    const set = s.tax || common;
    const warn = [];
    const rate = c => c === 'AZN' ? 1 : num((s.rates || {})[c]);
    const noRate = new Set();
    const toAzn = (a, c) => { if (a && !rate(c)) noRate.add(c); return a * rate(c); };
    const payer = !!s.vatPayer, vat = num(set.vat) / 100;

    const L = (s.items || []).map(i => {
      const qty = num(i.qty), bad = Math.min(Math.max(num(i.bad), 0), qty);
      return { id: i.id, qty, good: qty - bad, bad, kg: num(i.kg) * qty, m3: num(i.m3) * qty,
        goods: toAzn(num(i.price) * qty * (1 - num(s.discount) / 100), s.cur),
        dutyRate: (filled(i.duty) ? num(i.duty) : num(s.duty)) / 100, exp: {}, cv: 0, duty: 0, vat: 0, cost: 0 };
    });
    const T = { goods: sum(L.map(l => l.goods)), kg: sum(L.map(l => l.kg)), m3: sum(L.map(l => l.m3)), qty: sum(L.map(l => l.qty)) };
    const missing = new Set();

    // məbləği seçilmiş üsulla mallara böl
    function split(amount, basis, target) {
      let pool = L.map((l, k) => k);
      if (target) { const p = pool.filter(k => L[k].id === target); if (p.length) pool = p; }
      const w = { value: l => l.goods, kg: l => l.kg, m3: l => l.m3, qty: l => l.qty, equal: l => l.qty > 0 ? 1 : 0, duty: l => l.duty };
      let f = w[basis] || w.value, ws = pool.map(k => f(L[k]));
      if (amount && pool.length > 1 && (basis === 'kg' || basis === 'm3') && ws.some((x, j) => !x && L[pool[j]].qty)) missing.add(basis);
      if (!sum(ws)) ws = pool.map(k => w.value(L[k]));
      if (!sum(ws)) ws = pool.map(k => L[k].qty);
      if (!sum(ws)) ws = pool.map(() => 1);
      const t = sum(ws), out = L.map(() => 0);
      pool.forEach((k, j) => { out[k] = amount * ws[j] / t; });
      return out;
    }
    // xərcin ümumi məbləği (AZN)
    function gross(e, raw) {
      const a = num(raw), one = e.target && L.find(l => l.id === e.target);
      const b = one || T;
      if (e.mode === 'pct') return a / 100 * b.goods;
      const k = e.mode === 'kg' ? b.kg : e.mode === 'm3' ? b.m3 : e.mode === 'unit' ? b.qty : 1;
      return toAzn(a * k, e.cur);
    }
    const E = (s.exps || []).map(e => {
      const plan = gross(e, e.plan), act = filled(e.act) ? gross(e, e.act) : null;
      const g = act ?? plan, net = g / (1 + num(e.vat) / 100);
      return { e, plan, act, gross: g, net, recover: payer ? g - net : 0, cost: payer ? net : g };
    });
    const put = (x, basis) => {
      if (!L.length || !x.cost) return;
      const sh = split(1, basis, x.e.target);
      L.forEach((l, k) => { x.sh = sh; if (x.e.inCost) l.exp[x.e.id] = x.cost * sh[k]; });
    };
    // 1) rüsumdan asılı olmayan bütün xərclər
    E.filter(x => x.e.basis !== 'duty' || x.e.customs).forEach(x => put(x, x.e.basis === 'duty' ? 'value' : x.e.basis));
    // 2) gömrük dəyəri = mal + sərhədə qədər xərclər
    L.forEach((l, k) => { l.cv = l.goods + sum(E.filter(x => x.e.customs && x.sh).map(x => x.net * x.sh[k])); });
    const cvCalc = sum(L.map(l => l.cv));
    if (filled(s.cvOver) && cvCalc) { const f = num(s.cvOver) / cvCalc; L.forEach(l => { l.cv *= f; }); }
    T.cv = sum(L.map(l => l.cv));
    // 3) rüsum, ƏDV, yığım
    L.forEach(l => { l.duty = l.cv * l.dutyRate; });
    const scale = (key, over) => {
      if (!filled(over)) return;
      const t = sum(L.map(l => l[key])), v = num(over);
      if (t) L.forEach(l => { l[key] *= v / t; });
      else { const sh = split(v, 'value'); L.forEach((l, k) => { l[key] = sh[k]; }); }
    };
    scale('duty', s.dutyOver);
    L.forEach(l => { l.vat = s.noVat ? 0 : (l.cv + l.duty) * vat; });
    scale('vat', s.vatOver);
    const band = (set.bands || []).find(b => !filled(b.to) || T.cv <= num(b.to));
    let fee = T.cv > 0 && s.autoFee !== false ? num(band && band.fee) + num(set.sheet) * num(s.sheets) : 0;
    if (filled(s.feeOver)) fee = num(s.feeOver);
    split(fee, 'value').forEach((v, k) => { L[k].fee = v; });
    // 4) rüsuma görə bölünən xərclər
    E.filter(x => x.e.basis === 'duty' && !x.e.customs).forEach(x => put(x, 'duty'));

    L.forEach(l => {
      l.expSum = sum(Object.values(l.exp));
      l.cost = l.goods + l.expSum + l.duty + l.fee + (payer ? 0 : l.vat);
      l.unit = l.good > 0 ? l.cost / l.good : 0;
      l.buy = l.qty > 0 ? l.goods / l.qty : 0;
      l.k = l.buy ? l.unit / l.buy : 0;
    });
    T.duty = sum(L.map(l => l.duty)); T.vat = sum(L.map(l => l.vat)); T.fee = fee; T.good = sum(L.map(l => l.good));
    T.exp = sum(E.filter(x => x.e.inCost).map(x => x.cost));
    T.out = sum(E.filter(x => !x.e.inCost).map(x => x.gross));
    T.cost = T.goods + T.exp + T.duty + T.fee + (payer ? 0 : T.vat);
    T.recover = (payer ? T.vat : 0) + sum(E.map(x => x.recover));
    T.k = T.goods ? T.cost / T.goods : 0;
    T.plan = sum(E.map(x => x.plan)); T.fact = sum(E.map(x => x.gross));

    // satış qiyməti
    const step = num(s.round), up = p => step > 0 ? Math.ceil(p / step - 1e-9) * step : p;
    (s.items || []).forEach((i, k) => {
      const l = L[k], g = payer ? 1 + vat : 1;
      l.whole = up(l.unit * (1 + num(s.mWhole) / 100) * g);
      l.retail = up(l.unit * (1 + num(filled(i.m) ? i.m : s.mRetail) / 100) * g);
      l.sale = filled(i.sale) ? num(i.sale) : l.retail;
      l.profit = l.good > 0 ? l.sale / g - l.unit : 0;
      l.margin = l.good > 0 && l.sale ? l.profit / (l.sale / g) * 100 : 0;
    });
    T.revenue = sum(L.map(l => l.sale * l.good)); 
    // hamısı zay olan malın xərci heç bir satışla qayıtmır, ona görə mənfəətdən çıxılır
    T.loss = sum(L.filter(l => !(l.good > 0)).map(l => l.cost));
    T.profit = sum(L.map(l => l.profit * l.good)) - T.loss;

    noRate.forEach(c => warn.push(`${c} məzənnəsi yazılmayıb. Bu valyutadakı məbləğlər hələ hesaba daxil deyil.`));
    if (missing.has('kg')) warn.push('Bəzi malların çəkisi yazılmayıb. Çəkiyə görə bölünən xərclər həmin mallara düşmür.');
    if (missing.has('m3')) warn.push('Bəzi malların həcmi yazılmayıb. Həcmə görə bölünən xərclər həmin mallara düşmür.');
    E.forEach(x => {
      if ((x.e.mode === 'kg' && !T.kg || x.e.mode === 'm3' && !T.m3) && num(filled(x.e.act) ? x.e.act : x.e.plan))
        warn.push(`"${x.e.name}" xərci ${x.e.mode === 'kg' ? 'çəkiyə' : 'həcmə'} görə hesablanır, amma mallarda bu göstərici yoxdur.`);
    });
    if (L.some(l => l.qty > 0 && !l.good && l.cost)) warn.push('Bütün sayı zay olan mal var. Onun xərci başqa malların mayasına düşmür, bütövlükdə mənfəətdən çıxılır.');
    if (s.items.some((i, k) => num(i.price) && !L[k].qty)) warn.push('Qiyməti olan, amma sayı yazılmayan mal var.');
    return { L, E, T, warn };
  }
  root.Maya = { calc, num, filled };
})(typeof window === 'undefined' ? globalThis : window);
