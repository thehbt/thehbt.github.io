// واجهة المنيو للزبون
import { esc, tr, has, money, imgSrc, icon, allergenName, BADGES, openState, clock12, applyTheme, forBranch, toast } from './util.js';
import { carStart, carStop, carBanner, bindBanner, addArea, addLine, carLang } from './order.js';

const T = {
  ar: { search: 'ابحث في المنيو', cal: 'سعرة', kcal: 'السعرات', price: 'السعر', caf: 'الكافيين', mg: 'ملغ', out: 'نفد',
    open: 'مفتوح الآن', closed: 'مغلق الآن', closes: 'يقفل', opens: 'يفتح', loc: 'الموقع', insta: 'إنستقرام', wa: 'واتساب', call: 'اتصال',
    noMilk: 'بدون حليب', noGluten: 'بدون جلوتين', noNuts: 'بدون مكسرات', light: 'أقل من 300 سعرة', none: 'ما فيه أصناف تطابق بحثك',
    items: 'صنف', alg: 'مسببات الحساسية', algNone: 'لا توجد مسببات حساسية مسجلة لهذا الصنف', algAsk: 'اسأل الكاشير عن مسببات الحساسية لهذا الصنف',
    ingr: 'المكونات', size: 'الحجم', req: 'اختيار إجباري', choose: 'اختر', upto: 'حتى', total: 'السعر مع اختياراتك', from: 'من', per: { '100g': 'لكل 100 غ', '100ml': 'لكل 100 مل' }, salt: 'هذا الصنف عالي الملح', nutr: 'التحليل الغذائي', carb: 'الكربوهيدرات', fat: 'الدهون', prot: 'البروتين', gr: 'غ', freeTag: 'مجاني', freeN: n => n === 1 ? 'الأول مجاني' : 'أول ' + n + ' مجانية',
    vat: 'الأسعار شاملة ضريبة القيمة المضافة 15%', daily: 'يحتاج البالغ في المتوسط 2000 سعرة حرارية يومياً، وقد تختلف الاحتياجات من شخص لآخر.',
    hours: 'أوقات العمل', branch: 'الفرع', deliv: 'اطلب توصيل', more: 'بقية الفروع', lang: 'EN', note: 'السعرات تقريبية وتختلف حسب الإضافات.' },
  en: { search: 'Search the menu', cal: 'kcal', kcal: 'Calories', price: 'Price', caf: 'Caffeine', mg: 'mg', out: 'Sold out',
    open: 'Open now', closed: 'Closed now', closes: 'Closes', opens: 'Opens', loc: 'Location', insta: 'Instagram', wa: 'WhatsApp', call: 'Call',
    noMilk: 'No milk', noGluten: 'No gluten', noNuts: 'No nuts', light: 'Under 300 kcal', none: 'Nothing matches your search',
    items: 'items', alg: 'Allergens', algNone: 'No allergens recorded for this item', algAsk: 'Ask the cashier about allergens in this item',
    ingr: 'Ingredients', size: 'Size', req: 'Required', choose: 'Choose', upto: 'up to', total: 'Price with your choices', from: 'from', per: { '100g': 'per 100 g', '100ml': 'per 100 ml' }, salt: 'This item is high in salt', nutr: 'Nutrition', carb: 'Carbs', fat: 'Fat', prot: 'Protein', gr: 'g', freeTag: 'Free', freeN: n => n === 1 ? 'first one free' : 'first ' + n + ' free',
    vat: 'Prices include 15% VAT', daily: 'Adults need about 2,000 calories a day on average; needs vary from person to person.',
    hours: 'Opening hours', branch: 'Branch', deliv: 'Order delivery', more: 'Other branches', lang: 'ع', note: 'Calories are approximate and change with add-ons.' }
};

const FILTERS = [
  ['noMilk', it => Array.isArray(it.allergens) && !it.allergens.includes('milk')],
  ['noGluten', it => Array.isArray(it.allergens) && !it.allergens.includes('gluten')],
  ['noNuts', it => Array.isArray(it.allergens) && !it.allergens.includes('nuts') && !it.allergens.includes('peanuts')],
  ['light', it => has(it.cal) && +it.cal < 300]
];

let S = {};

// الأصناف الظاهرة في هذا الفرع، مرتبة حسب الأقسام
const shown = () => S.cats.filter(c => c.visible !== false)
  .map(c => ({ c, items: S.items.filter(i => i.cat === c.id) })).filter(g => g.items.length);

const thumb = (it, lang, cls = 'ph') => {
  const src = imgSrc(it.img, true);
  return `<div class="${cls}" data-out="${esc(T[lang].out)}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : `<div class="noimg">${icon(/cold|hot/.test(it.cat) ? 'cup' : 'cake', '')}</div>`}</div>`;
};

// بعض السعرات من تقرير المختبر لكل 100 غ أو 100 مل، فنكتب الأساس جنبها
const per = (it, lang) => it.calBasis && T[lang].per[it.calBasis] ? ' ' + T[lang].per[it.calBasis] : '';

// السعر في البطاقة: لو للصنف أحجام نكتب «من» أقل سعر
const fromPrice = (it, lang) => {
  const ps = (it.sizes || []).map(z => +z.price).filter(n => n > 0);
  return ps.length ? `${T[lang].from} ${money(Math.min(...ps), lang)}` : money(it.price, lang);
};

function card(it, lang) {
  const t = T[lang];
  const badges = (it.badges || []).map(b => { const x = BADGES.find(y => y[0] === b); return x ? `<span class="badge ${b}">${lang === 'en' ? x[2] : x[1]}</span>` : ''; }).join('');
  return `<button class="item${it.soldOut ? ' out' : ''}" data-id="${esc(it.id)}">
    <div class="txt"><b>${esc(tr(it.name, lang))}</b>${tr(it.desc, lang) ? `<p>${esc(tr(it.desc, lang))}</p>` : ''}
    <div class="meta"><span class="price">${fromPrice(it, lang)}</span>${has(it.cal) ? `<span><span class="num">${+it.cal}</span> ${t.cal}${per(it, lang)}</span>` : ''}${badges}${it.soldOut ? `<span class="badge">${t.out}</span>` : ''}</div></div>
    ${thumb(it, lang)}</button>`;
}

function hoursLine(cafe, lang) {
  const st = openState(cafe.hours);
  if (!st) return '';
  const t = T[lang];
  return `<span class="pill ${st.open ? 'open' : 'closed'}">${st.open ? t.open : t.closed}</span><span>${st.open ? t.closes : t.opens} ${clock12(st.open ? st.h.close : st.h.open, lang)}</span>`;
}

function actions(cafe, lang) {
  const t = T[lang], c = cafe.contact || {};
  const a = [];
  if (c.maps) a.push(`<a href="${esc(c.maps)}" target="_blank" rel="noopener">${icon('pin')}${t.loc}</a>`);
  if (c.instagram) a.push(`<a href="https://instagram.com/${esc(c.instagram.replace(/^@/, ''))}" target="_blank" rel="noopener">${icon('insta')}${t.insta}</a>`);
  if (c.whatsapp) a.push(`<a href="https://wa.me/${esc(c.whatsapp.replace(/\D/g, '').replace(/^0/, '966'))}" target="_blank" rel="noopener">${icon('chat')}${t.wa}</a>`);
  if (c.phone) a.push(`<a href="tel:${esc(c.phone)}">${icon('phone')}${t.call} <span class="num">${esc(c.phone)}</span></a>`);
  (cafe.delivery || []).filter(d => d.url).forEach(d => a.push(`<a href="${esc(d.url)}" target="_blank" rel="noopener">${icon('bag')}${esc(d.name)}</a>`));
  return a.length ? `<nav class="acts" aria-label="روابط">${a.join('')}</nav>` : '';
}

function body() {
  const { cafe, lang, q, f } = S, t = T[lang];
  const ql = q.trim().toLowerCase();
  const groups = shown().map(g => ({ ...g, items: g.items.filter(it =>
    (!ql || [tr(it.name, 'ar'), tr(it.name, 'en'), tr(it.desc, lang)].join(' ').toLowerCase().includes(ql)) &&
    FILTERS.every(([k, fn]) => !f.has(k) || fn(it))) })).filter(g => g.items.length);
  if (!groups.length) return `<p class="empty">${t.none}</p>`;
  return groups.map(g => `<section class="sec" id="c-${esc(g.c.id)}"><h2>${esc(tr(g.c.name, lang))}<small><span class="num">${g.items.length}</span> ${t.items}</small></h2>
    <div class="grid">${g.items.map(it => card(it, lang)).join('')}</div></section>`).join('');
}

function render() {
  const { cafe, lang, all } = S, t = T[lang];
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = tr(cafe.name, lang);
  const others = all.filter(c => c.id !== cafe.id && c.active !== false);
  const hasSalt = S.items.some(i => i.highSalt);
  S.app.innerHTML = `
  <header class="hero">
    ${cafe.cover ? `<img class="cover" src="${esc(imgSrc(cafe.cover))}" alt="" fetchpriority="high">` : ''}
    <div class="top"><span></span><button class="btn sm" id="lang" aria-label="Language">${icon('globe')}${t.lang}</button></div>
    <div class="wrap">
      ${cafe.logo ? `<img class="logo" src="${esc(cafe.logo)}" alt="${esc(tr(cafe.name, lang))}">` : `<div class="mark">${esc(cafe.logoText || tr(cafe.name, 'en'))}</div>`}
      <h1>${esc(tr(cafe.name, lang))}</h1>
      <div class="sub">${tr(cafe.city, lang) ? `<span>${esc(tr(cafe.city, lang))}</span>` : ''}${hoursLine(cafe, lang)}</div>
    </div>
  </header>
  ${actions(cafe, lang)}
  ${S.car ? carBanner() : ''}
  <div class="bar"><div class="wrap">
    <label class="search">${icon('search')}<input id="q" type="search" placeholder="${t.search}" value="${esc(S.q)}" autocomplete="off"></label>
    <nav class="tabs" id="tabs">${shown().map((g, i) => `<a href="#c-${esc(g.c.id)}" data-c="${esc(g.c.id)}" class="${i ? '' : 'on'}">${esc(tr(g.c.name, lang))}</a>`).join('')}</nav>
    <div class="chips">${FILTERS.map(([k]) => `<button data-f="${k}" aria-pressed="${S.f.has(k)}">${t[k]}</button>`).join('')}</div>
  </div></div>
  <main class="wrap" id="list">${body()}</main>
  <footer class="foot"><div class="wrap">
    <div><h3>${esc(tr(cafe.name, lang))}</h3><p>${esc(tr(cafe.city, lang))}</p>${(cafe.hours || []).map(h => `<p>${esc(tr(h.days, lang))}: ${clock12(h.open, lang)} – ${clock12(h.close, lang)}</p>`).join('')}</div>
    <div><h3>${t.kcal}</h3><ul><li>${t.daily}</li><li>${t.note}</li><li>${t.vat}</li>${hasSalt ? `<li>${t.salt}</li>` : ''}</ul></div>
    ${others.length ? `<div><h3>${t.more}</h3><ul>${others.map(o => `<li><a href="#${esc(o.slug)}">${esc(tr(o.name, lang))}</a> · ${esc(tr(o.city, lang))}</li>`).join('')}</ul></div>` : ''}
  </div></footer>`;
  bind();
}

function bind() {
  const $ = s => S.app.querySelector(s);
  $('#lang').onclick = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('qrmenu-lang', S.lang); } catch (e) { } carLang(S.lang); render(); };
  if (S.car) bindBanner(S.app);
  $('#q').oninput = e => { S.q = e.target.value; $('#list').innerHTML = body(); spy(); };
  S.app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
    const k = b.dataset.f; S.f.has(k) ? S.f.delete(k) : S.f.add(k);
    b.setAttribute('aria-pressed', S.f.has(k)); $('#list').innerHTML = body(); spy();
  });
  $('#tabs').onclick = e => {
    const a = e.target.closest('a'); if (!a) return; e.preventDefault();
    document.getElementById('c-' + a.dataset.c)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('#list').onclick = e => { const b = e.target.closest('.item'); if (b) openItem(b.dataset.id); };
  spy();
}

// يعلّم القسم الظاهر في الشريط
function spy() {
  S.io?.disconnect();
  const tabs = [...S.app.querySelectorAll('#tabs a')];
  const bar = S.app.querySelector('#tabs');
  let cur = null;
  S.io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const id = en.target.id.slice(2);
    if (id === cur) return;
    cur = id;
    tabs.forEach(a => {
      const on = a.dataset.c === id; a.classList.toggle('on', on);
      // نحرك شريط الأقسام بالعرض بس. scrollIntoView كان يحرك الصفحة كلها في آيفون ويرجعها لفوق وهي تنزل
      if (on && bar) {
        const r = a.getBoundingClientRect(), b = bar.getBoundingClientRect();
        const dx = (r.left + r.width / 2) - (b.left + b.width / 2);
        if (Math.abs(dx) > 4) bar.scrollBy({ left: dx, behavior: 'smooth' });
      }
    });
  }), { rootMargin: '-140px 0px -60% 0px' });
  S.app.querySelectorAll('.sec').forEach(s => S.io.observe(s));
}

// نافذة تفاصيل الصنف
function openItem(id) {
  const { cafe, lang } = S, t = T[lang];
  const it = S.items.find(i => i.id === id); if (!it) return;
  const groups = (it.groups || []).map(g => S.groups.find(x => x.id === g)).filter(Boolean)
    .map(g => ({ ...g, options: g.options.filter(o => o.visible !== false) })).filter(g => g.options.length);
  const sizes = it.sizes || [];
  const sel = { size: sizes[0]?.id, opts: {} };
  const dlg = document.getElementById('sheet');
  const src = imgSrc(it.img);
  const alg = Array.isArray(it.allergens)
    ? (it.allergens.length ? `<div class="alg">${it.allergens.map(a => `<span>${esc(allergenName(a, lang))}</span>`).join('')}</div>` : `<p class="note">${t.algNone}</p>`)
    : `<p class="note">${t.algAsk}</p>`;
  const nk = [['carb', t.carb], ['fat', t.fat], ['protein', t.prot]].filter(([k]) => has(it.nutr?.[k]));
  const nutr = nk.length ? `<div><h3 style="margin:0 0 8px;font-size:16px">${t.nutr}${per(it, lang)}</h3><div class="facts">${nk.map(([k, n]) => `<div><small>${n}</small><b><span class="num">${+it.nutr[k]}</span></b> <small style="display:inline">${t.gr}</small></div>`).join('')}</div></div>` : '';
  dlg.innerHTML = `<div class="scroll">
    <div class="pic">${src ? `<img src="${esc(src)}" alt="${esc(tr(it.name, lang))}">` : `<div class="noimg">${icon(/cold|hot/.test(it.cat) ? 'cup' : 'cake', '')}</div>`}
      <button class="x" id="close" aria-label="إغلاق">${icon('x')}</button></div>
    <div class="body">
      <div><h2>${esc(tr(it.name, lang))}</h2>${tr(it.desc, lang) ? `<p class="desc">${esc(tr(it.desc, lang))}</p>` : ''}</div>
      ${it.soldOut ? `<p class="warn">${t.out}</p>` : ''}
      ${sizes.length ? `<div class="opt" data-g="size"><h3>${t.size}</h3>${sizes.map((s, i) => `<label><input type="radio" name="size" value="${esc(s.id)}" ${i ? '' : 'checked'}><span>${esc(tr(s.name, lang))}</span><em>${money(s.price, lang)}${has(s.cal) ? ` · <span class="num">${+s.cal}</span> ${t.cal}` : ''}</em></label>`).join('')}</div>` : ''}
      ${groups.map(g => `<div class="opt" data-g="${esc(g.id)}"><h3>${esc(tr(g.name, lang))}<small>${g.min ? t.req + ' · ' : ''}${g.free ? t.freeN(+g.free) + ' · ' : ''}${t.upto} <span class="num">${g.max || g.options.length}</span></small></h3>
        ${g.options.map(o => `<label><input type="checkbox" data-g="${esc(g.id)}" value="${esc(o.id)}"><span>${esc(tr(o.name, lang))}</span><em><span class="op" data-p="${+o.price || 0}">${has(o.price) && +o.price ? '+' + money(o.price, lang) : ''}</span>${has(o.cal) ? ` · <span class="num">${+o.cal}</span> ${t.cal}` : ''}</em></label>`).join('')}</div>`).join('')}
      <div class="facts">
        <div><small>${t.price}</small><b>${fromPrice(it, lang)}</b></div>
        ${has(it.cal) ? `<div><small>${t.kcal}</small><b><span class="num">${+it.cal}</span></b> <small style="display:inline">${t.cal}${per(it, lang)}</small></div>` : ''}
        ${has(it.caffeine) ? `<div><small>${t.caf}</small><b><span class="num">${+it.caffeine}</span></b> <small style="display:inline">${t.mg}</small></div>` : ''}
      </div>
      ${nutr}
      <div><h3 style="margin:0 0 8px;font-size:16px">${t.alg}</h3>${alg}</div>
      ${tr(it.ingredients, lang) ? `<div><h3 style="margin:0 0 6px;font-size:16px">${t.ingr}</h3><p class="note">${esc(tr(it.ingredients, lang))}</p></div>` : ''}
      ${it.highSalt ? `<p class="warn">${t.salt}</p>` : ''}
    </div></div>
    <div class="total">${S.car && !it.soldOut ? addArea() : `<small>${t.total}</small><b id="tot"></b>`}</div>`;
  let unit = 0, qty = 1;
  const calc = () => {
    const sz = sizes.find(s => s.id === sel.size);
    let p = +(sz ? sz.price : it.price) || 0, cal = has(sz ? sz.cal : it.cal) ? +(sz ? sz.cal : it.cal) : null;
    const freeIds = g => new Set((sel.opts[g.id] || []).map(id => g.options.find(x => x.id === id)).filter(Boolean)
      .sort((a, b) => (+b.price || 0) - (+a.price || 0)).slice(0, +g.free || 0).map(o => o.id));
    groups.forEach(g => { const fr = freeIds(g); (sel.opts[g.id] || []).forEach(oid => {
      const o = g.options.find(x => x.id === oid); if (!o) return;
      if (!fr.has(oid)) p += +o.price || 0; cal = cal !== null && has(o.cal) ? cal + +o.cal : (has(o.cal) ? cal : null);
    }); });
    unit = p;
    const tot = dlg.querySelector('#tot');
    if (tot) tot.innerHTML = money(p, lang) + (cal !== null ? ` · <span class="num">${cal}</span> ${t.cal}${sz ? '' : per(it, lang)}` : '');
    const ap = dlg.querySelector('#addp');
    if (ap) ap.innerHTML = money(p * qty, lang);
    groups.forEach(g => {
      const n = (sel.opts[g.id] || []).length, box = dlg.querySelector(`.opt[data-g="${CSS.escape(g.id)}"]`);
      box.classList.toggle('bad', n < (g.min || 0));
      box.querySelectorAll('input').forEach(i => { i.disabled = !i.checked && g.max && n >= g.max; });
      if (+g.free) {
        const fr = freeIds(g);
        box.querySelectorAll('label').forEach(l => {
          const i = l.querySelector('input'), sp = l.querySelector('.op'), pr = +sp.dataset.p;
          const free = i.checked ? fr.has(i.value) : n < +g.free;
          sp.innerHTML = free ? t.freeTag : (pr ? '+' + money(pr, lang) : '');
        });
      }
    });
  };
  dlg.onchange = e => {
    const i = e.target;
    if (i.name === 'size') sel.size = i.value;
    else if (i.dataset.g) sel.opts[i.dataset.g] = [...dlg.querySelectorAll(`input[data-g="${CSS.escape(i.dataset.g)}"]:checked`)].map(x => x.value);
    calc();
  };
  dlg.querySelector('#close').onclick = () => dlg.close();
  dlg.onclick = e => {
    if (e.target === dlg) return dlg.close();
    const q = e.target.closest('[data-q]');
    if (q) { qty = Math.max(1, Math.min(30, qty + +q.dataset.q)); dlg.querySelector('#aq').textContent = qty; calc(); }
  };
  const add = dlg.querySelector('#addc');
  if (add) add.onclick = () => {
    const miss = groups.find(g => (sel.opts[g.id] || []).length < (g.min || 0));
    if (miss) { const gn = tr(miss.name, lang); toast(/^(اختر|choose)/i.test(gn) ? gn : (lang === 'en' ? 'Choose: ' : 'اختر: ') + gn); dlg.querySelector(`.opt[data-g="${CSS.escape(miss.id)}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const sz = sizes.find(z => z.id === sel.size);
    const opts = groups.flatMap(g => (sel.opts[g.id] || []).map(id => g.options.find(o => o.id === id)).filter(Boolean).map(o => o.name));
    addLine({ id: it.id, name: it.name, size: sz ? sz.name : null, opts, unit, qty });
    dlg.close();
  };
  calc();
  dlg.showModal();
  dlg.querySelector('.scroll').scrollTop = 0;
}

export function showMenu(app, cafe, data, opts = {}) {
  let lang = 'ar';
  try { lang = localStorage.getItem('qrmenu-lang') || 'ar'; } catch (e) { }
  const cat = data.catalog;
  const items = cat.items.map(it => forBranch(it, cafe.id)).filter(it => it.on && has(it.price));
  S = { app, cafe, all: data.branches, lang, q: '', f: new Set(), cats: cat.categories, groups: cat.groups, items, car: !!opts.car && cafe.carOrders === true };
  if (S.car) carStart(cafe, lang); else carStop();
  applyTheme(cafe.theme);
  render();
  window.scrollTo(0, 0);
}

export function showPicker(app, all) {
  carStop();
  applyTheme(all[0]?.theme);
  document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar';
  document.title = 'المنيو الإلكتروني';
  const live = all.filter(c => c.active !== false);
  app.innerHTML = `<main class="pick"><div><h1>اختر الفرع</h1><p>امسح الكود عند الكاشير أو اختر الفرع من هنا</p></div>
    <div class="cards">${live.map(c => `<a class="pcard" href="#${esc(c.slug)}">${c.cover ? `<img src="${esc(imgSrc(c.cover))}" alt="">` : ''}<div><b>${esc(tr(c.name, 'ar'))}</b><span>${esc(tr(c.city, 'ar'))}</span></div></a>`).join('')}</div></main>`;
}
