// Anbar, satış və alış hesabı. DOM-dan asılı deyil. Satılan malın mayası FIFO ilə: əvvəl gələn əvvəl satılır.
(function (root) {
  const { calc, num, filled } = root.Maya, IN = 'Anbardadır';
  const nk = c => String(c || '').toUpperCase().replace(/[\s\-_.\/]/g, '');
  const keyOf = i => nk(i.code) || ((i.name || '') + (i.brand || '')).trim().toUpperCase();
  const sum = a => a.reduce((x, y) => x + y, 0);

  function book(list, set, sales) {
    const P = new Map(), lost = [];
    [...list].sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id))).forEach(s => {
      const r = calc(s, set), t = s.tax || set;
      s.items.forEach((i, k) => {
        const l = r.L[k], key = keyOf(i); if (!key || !l.qty) return;
        if (s.status === IN && !(l.good > 0)) lost.push({ date: s.date, cost: l.cost });
        if (!P.has(key)) P.set(key, { key, lots: [], got: 0, way: 0, sold: 0, left: 0, value: 0, miss: 0 });
        const o = P.get(key); o.i = i;
        o.lots.push({ s, i, l, here: s.status === IN, left: s.status === IN ? l.good : 0, g: s.vatPayer ? 1 + num(t.vat) / 100 : 1 });
        if (s.status === IN) o.got += l.good; else o.way += l.good;
      });
    });
    const S = new Map(), byRef = new Map(); // malın kodu sonradan düzəlsə, satış onu sətrin id-si ilə tapır
    P.forEach(o => o.lots.forEach(x => byRef.set(x.i.id, o)));
    [...sales].sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.at || 0) - (b.at || 0)).forEach(s => {
      const gross = sum(s.items.map(i => num(i.qty) * num(i.price))), d = gross ? Math.min(Math.max(num(s.disc), 0), gross) / gross : 0;
      const L = s.items.map(i => {
        const ret = num(i.ret), bad = num(i.retBad), out = Math.max(num(i.qty) - ret, 0), kept = Math.max(out - bad, 0), rev = kept * num(i.price) * (1 - d);
        const o = P.get(i.key) || byRef.get(i.ref); let need = out, cost = 0, net = 0;
        if (o) { for (const x of o.lots) { const q = Math.min(need, x.left); if (q > 0) { x.left -= q; need -= q; cost += q * x.l.unit; net += rev * q / out / x.g; } } }
        if (need > 0) { const x = o && (o.lots.filter(x => x.l.good > 0).at(-1)); cost += need * (x ? x.l.unit : num(i.cost)); net += out ? rev * need / out / (x ? x.g : 1) : 0; if (o) o.miss += need; }
        if (o) o.sold += out;
        return { out, kept, rev, cost, profit: net - cost, miss: need, price: num(i.price) * (1 - d) };
      });
      const total = sum(L.map(l => l.rev)), paid = sum((s.pays || []).map(p => num(p.sum)));
      S.set(s.id, { L, gross, disc: gross * d, total, paid, debt: Math.round((total - paid) * 100) / 100, cost: sum(L.map(l => l.cost)), profit: sum(L.map(l => l.profit)) });
    });
    P.forEach(o => {
      o.left = sum(o.lots.map(x => x.left)); o.value = sum(o.lots.map(x => x.left * x.l.unit));
      const g = o.lots.filter(x => x.l.good > 0), q = sum(g.map(x => x.l.good)); o.avg = q ? sum(g.map(x => x.l.cost)) / q : 0;
      o.last = g.at(-1); o.prev = g.at(-2);
      const p = g.filter(x => x.here).at(-1) || g.at(-1); o.whole = p ? p.l.whole : 0; o.retail = p ? p.l.sale : 0;
    });
    return { P, S, lost };
  }

  // "camry 2015 əyləc": sözlər ad, kod, marka, əvəzedici və uyğun avtomobildə axtarılır, il aralığa düşməlidir
  const norm = t => root.MayaImport.norm(t);
  function match(o, part, q) {
    const words = norm(q).split(/[\s,;]+/).filter(Boolean); if (!words.length) return true;
    const base = norm([o.i.code, nk(o.i.code), o.i.name, o.i.brand, part?.cross, String(part?.cross || '').split(/[,;\n]/).map(nk).join(' ')].join(' '));
    const fits = String(part?.fit || '').split(/[;\n]/).map(norm).filter(Boolean);
    const joined = nk(q).toLowerCase(); if (joined.length > 3 && base.includes(joined)) return true;
    const rest = words.filter(w => !base.includes(w)); if (!rest.length) return true;
    return fits.some(f => rest.every(w => f.includes(w) || /^(19|20)\d\d$/.test(w) && years(f, +w)));
  }
  function years(f, y) {
    for (const m of f.matchAll(/\b((?:19|20)\d\d)(?:\s*(-|–|—|\+)\s*((?:19|20)\d\d)?)?/g)) { const a = +m[1], b = m[3] ? +m[3] : m[2] ? 9999 : a; if (y >= a && y <= b) return true; }
    return false;
  }
  const crosses = p => String(p?.cross || '').split(/[,;\n]/).map(nk).filter(Boolean);

  // XİF MN: ən uzun uyğun gələn başlanğıc
  function dutyFor(hs, table) {
    const c = String(hs || '').replace(/\D/g, ''); if (c.length < 4) return '';
    const m = (table || []).filter(r => filled(r.duty)).map(r => [String(r.code).replace(/\D/g, ''), r.duty]).filter(([k]) => k && c.startsWith(k)).sort((a, b) => b[0].length - a[0].length)[0];
    return m ? String(m[1]) : '';
  }

  // Gətirməyə dəyərmi: maya = ((P(1+pre)+kq*yol)(1+rüsum))(1+ƏDV) + P*yerli;  hamısı AZN
  function buy(a) {
    const r = num(a.rate), F = num(a.kg) * num(a.perKg), d = 1 + num(a.duty) / 100, V = a.payer ? 1 : 1 + num(a.vat) / 100, pre = 1 + num(a.pre) / 100, loc = num(a.local) / 100;
    const cost = p => (p * r * pre + F) * d * V + p * r * loc, net = num(a.market) / (a.payer ? 1 + num(a.vat) / 100 : 1);
    const target = net / (1 + num(a.markup) / 100), k = r * (pre * d * V + loc), max = k ? (target - F * d * V) / k : 0;
    const c = cost(num(a.price));
    return { max, target, cost: c, profit: net - c, markup: c ? (net / c - 1) * 100 : 0, ok: num(a.price) <= max + 1e-9 };
  }
  // keçmiş partiyanın xərc nisbətləri
  function ratios(s, set) {
    const r = calc(s, set), G = r.T.goods, E = r.E.filter(x => x.e.inCost);
    if (!G) return null;
    const kg = x => x.e.basis === 'kg' && r.T.kg > 0, c = E.filter(x => x.e.customs), n = E.filter(x => !x.e.customs), t = s.tax || set;
    return { perKg: r.T.kg ? sum(c.filter(kg).map(x => x.cost)) / r.T.kg : 0, pre: sum(c.filter(x => !kg(x)).map(x => x.cost)) / G * 100, local: (sum(n.map(x => x.cost)) + r.T.fee) / G * 100, payer: !!s.vatPayer, vat: t.vat };
  }

  // Mərkəzi Bankın XML-i -> {USD: 1.7, ...}
  function cbar(xml) {
    const out = {};
    for (const m of String(xml).matchAll(/<Valute\s+Code="([A-Z]{3})"\s*>([\s\S]*?)<\/Valute>/g)) {
      const g = t => (m[2].match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1], n = parseFloat(g('Nominal')) || 1, v = parseFloat(String(g('Value')).replace(',', '.'));
      if (v > 0) out[m[1]] = +(v / n).toPrecision(8);
    }
    return out;
  }
  root.MayaTrade = { IN, nk, keyOf, book, match, crosses, dutyFor, buy, ratios, cbar };
})(typeof window === 'undefined' ? globalThis : window);
