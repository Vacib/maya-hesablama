// Excel cədvəlini tanımaq: hansı sətir başlıqdır, hansı sütun nədir. DOM-dan asılı deyil.
(function (root) {
  const { num, filled } = root.Maya;
  const FIELDS = [['', 'Köçürmə'], ['code', 'OEM kod'], ['name', 'Malın adı'], ['brand', 'Marka'], ['qty', 'Say'], ['bad', 'Zay və ya əskik'],
    ['price', 'Qiymət, 1 ədəd'], ['priceT', 'Qiymət, sətrin cəmi'], ['kg', 'Çəki (kq), 1 ədəd'], ['kgT', 'Çəki (kq), sətrin cəmi'],
    ['m3', 'Həcm (m³), 1 ədəd'], ['m3T', 'Həcm (m³), sətrin cəmi'], ['duty', 'Rüsum, %'], ['hs', 'XİF MN kodu']];
  const ORDER = ['code', 'name', 'brand', 'qty', 'price', 'kg', 'm3', 'duty'];
  const norm = v => String(v ?? '').replace(/[İIı]/g, 'i').toLowerCase().replace(/ё/g, 'е')
    .replace(/[əçşöüğ]/g, c => ({ ə: 'e', ç: 'c', ş: 's', ö: 'o', ü: 'u', ğ: 'g' })[c]).replace(/\s+/g, ' ').trim();
  const TOTAL = /total|cemi|umumi|yekun|toplam|tutar|amount|mebleg|сумм|общ|итог|всего|стоимость/;
  const UNIT = /(^|[^a-z])(1 ?(ed|pc|шт)|unit|per|each|birim)|\/ ?(ed|pc|шт|adet|1)|за (ед|шт|1)/;

  // başlığın mətni -> sahə ('' = tanınmadı)
  function guess(h) {
    const t = norm(h), all = TOTAL.test(t) && !/unit|birim|1 ?(ed|pc|шт)|за (ед|шт|1)/.test(t) ? 'T' : '';
    if (!t || t.length > 60) return '';
    if (/xif|hs.?code|тн ?вэд|gtip|gomruk kod/.test(t)) return 'hs';
    if (/barcod|barkod|штрих|per (ctn|carton|box)|qutuda/.test(t)) return '';
    if (/hecm|m3|m³|м3|м³|cbm|volum|об[ъь]?ем|hacim/.test(t)) return 'm3' + all;
    if (/ceki|weight|вес|(^|[^a-z])k[gq]s?([^a-z]|$)|(^|[^а-я])кг|agirl|масса/.test(t)) return /qram|gram|(^|[^a-z])(gr?|qr)([^a-z]|$)|грамм/.test(t.replace(/k[gq]/g, '')) && !/k[gq]/.test(t) ? '' : 'kg' + all;
    if (/rusum|duty|пошлин|vergi oran/.test(t)) return 'duty';
    if (/(^|[^a-z])zay|eskik|defect|damage|брак/.test(t)) return 'bad';
    if (/marka|brand|бренд|марка|(^|[^a-z])make([^a-z]|$)|manufactur|istehsalc|производ/.test(t)) return 'brand';
    if (/qiymet|price|цена|fiyat|mebleg|amount|сумма|стоимость|tutar|deyer|cost/.test(t)) return 'price' + all;
    if (/oem|(^|[^a-z])(kod|code)|артикул|(^|[^а-я])код|sku|part ?(no|num|#|№)|parca no|item no|каталож/.test(t)) return 'code';
    if (/(^|[^a-z])say(i|lar)?([^a-z]|$)|miqdar|qty|quant|кол-?во|количеств|(^|[^a-z])(adet|eded|pcs|pieces|count)|(^|[^а-я])шт/.test(t)) return 'qty';
    if (/(^|[^a-z])adi?([^a-z]|$)|name|desc|наим|назв|mehsul|(^|[^a-z])mal([^a-z]|$)|товар|item|product|hisse|part|urun|parca/.test(t)) return 'name';
    if (all && /^(total|cemi|umumi|toplam|yekun|итого|всего)( ?[(,]?[$€₼a-z]*\)?)?$/.test(t)) return 'priceT';
    return '';
  }
  const row = r => { const used = new Set(); return r.map(c => { const g = typeof c === 'number' ? '' : guess(c); if (!g || used.has(g)) return ''; used.add(g); return g; }); };

  // başlıq sətrini tap (fakturada yuxarıda ünvan, tarix və s. ola bilər); -1 = başlıq yoxdur
  function findHead(rows) {
    let best = -1, n = 1;
    rows.slice(0, 25).forEach((r, k) => { const c = row(r).filter(Boolean).length; if (c > n) { n = c; best = k; } });
    return best;
  }
  function mapFor(rows, head) {
    const w = Math.max(0, ...rows.map(r => r.length));
    const m = head >= 0 ? row(rows[head]) : ORDER.slice(0, w);
    return Array.from({ length: w }, (_, k) => m[k] || '');
  }
  const text = v => typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(9)).replace(/^(-?\d(?:\.\d+)?)e-.*$/, '0')) : String(v ?? '').trim();
  const each = x => String(+(+x.toPrecision(12)).toFixed(9)).replace(/^.*e-.*$/, '0');

  // seçilmiş sütunlara görə malları qur
  function build(rows, head, map) {
    const at = f => map.indexOf(f), items = [], skipped = []; let noQty = 0;
    rows.slice(head + 1).forEach(r => {
      const g = f => at(f) < 0 ? '' : text(r[at(f)]);
      const i = { code: g('code'), name: g('name'), brand: g('brand'), qty: g('qty'), bad: g('bad'), price: g('price'), kg: g('kg'), m3: g('m3'), duty: g('duty'), hs: g('hs') };
      if (!i.code && !i.name) return;
      if ([i.code, i.name].some(v => /^(grand total|sub ?total|total|cemi|umumi cemi|yekun|toplam|итого|всего)\s*:?$/.test(norm(v)))) { skipped.push(i.name || i.code); return; }
      if (/^\d{1,3}([.,]\d{3})+$/.test(i.qty) && typeof r[at('qty')] === 'string') i.qty = i.qty.replace(/[.,]/g, ''); // "1,200" ədəd = 1200
      const q = num(i.qty); let lost = false;
      ['price', 'kg', 'm3'].forEach(f => { const t = g(f + 'T'); if (filled(i[f]) || !filled(t)) return; if (q > 0) i[f] = each(num(t) / q); else lost = true; });
      if (lost) noQty++;
      items.push(i);
    });
    return { items, skipped, noQty };
  }
  root.MayaImport = { norm, FIELDS, guess, findHead, mapFor, build };
})(typeof window === 'undefined' ? globalThis : window);
