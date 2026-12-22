// لوحة التحكم: منيو واحد للفروع، وكل صنف تحدد وين يظهر
import { esc, tr, has, num, uid, clone, imgSrc, icon, ALLERGENS, BADGES, LIBRARY, applyTheme, toast, shrinkImage } from './util.js';
import { store } from './store.js';
import { CONFIG } from './config.js';
import { loadWithUpdates } from './updates.js';
import { fbLite, createStaffAccount, cleanUser, validUser } from './fb.js';

let A = {};
const TABS = [['items', 'الأصناف'], ['cats', 'الأقسام'], ['groups', 'الإضافات والصوصات'], ['branch', 'بيانات الفروع'], ['qr', 'رمز QR'], ['review', 'يحتاج مراجعة'], ['more', 'فرع جديد والنسخ']];
const $ = s => A.app.querySelector(s);
const C = () => A.data.catalog;
const BR = () => A.data.branches;
const branch = () => BR().find(b => b.id === A.bid) || BR()[0];
const av = (it, bid) => (it.avail = it.avail || {}, it.avail[bid] = it.avail[bid] || { on: false, out: false });
const onAny = it => BR().some(b => av(it, b.id).on);

async function persist(msg = 'انحفظ') {
  const ok = await A.db.save(A.data);
  toast(ok === false ? (A.db.mode === 'demo' ? 'ما انحفظ: مساحة المتصفح ممتلئة، صغّر الصور' : 'ما انحفظ، تأكد من الإنترنت وجرب مرة ثانية') : msg);
}

// الأشياء الناقصة في الصنف
function issues(it) {
  const out = [];
  const noPrice = BR().filter(b => av(it, b.id).on && !has(av(it, b.id).price) && !has(it.price));
  if (!has(it.price) && !BR().some(b => has(av(it, b.id).price))) out.push('السعر ناقص، والصنف ما يظهر للزبون بدونه');
  else if (noPrice.length) out.push('ما له سعر في ' + noPrice.map(b => tr(b.name, 'ar')).join(' و'));
  if (!has(it.cal)) out.push('السعرات الحرارية ناقصة');
  if (!Array.isArray(it.allergens)) out.push('مسببات الحساسية ما تحددت');
  if (!it.img) out.push('ما له صورة');
  if (!tr(it.desc, 'ar')) out.push('ما له وصف');
  if (it.review) out.push(it.review);
  return out;
}
const reviewCount = () => C().items.filter(it => issues(it).length).length;

export async function showAdmin(app) {
  A.app = app;
  A.db = await store();
  document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar';
  document.title = 'لوحة التحكم';
  A.user = await A.db.user();
  if (!A.user) return loginView();
  const { data, applied } = await loadWithUpdates(A.db);
  A.data = data;
  A.bid = A.bid || BR()[0]?.id;
  if (applied.length) {
    const ok = await A.db.save(A.data);
    if (ok !== false) setTimeout(() => toast('انحفظ تحديث من مساعدك: ' + applied.map(u => u.title).join('، ')), 400);
  }
  A.tab = A.tab || 'items'; A.q = A.q || ''; A.filter = A.filter || 'all';
  frame();
}

function loginView(err = '') {
  applyTheme({});
  const demo = A.db.mode === 'demo';
  A.app.innerHTML = `<div class="adm"><form class="login" id="lf">
    <h1>لوحة تحكم المنيو</h1>
    ${demo ? `<p class="muted">هذي نسخة معاينة: اضغط دخول بدون كلمة مرور، والتعديلات تنحفظ في متصفحك فقط.</p>
    <label class="fld"><span>الإيميل</span><input id="le" type="email" autocomplete="username"></label>
    <label class="fld"><span>كلمة المرور</span><input id="lp" type="password" autocomplete="current-password"></label>`
    : `<p class="muted">ادخل بحساب Google المسموح له بتعديل المنيو.</p>`}
    ${err ? `<p class="warn">${esc(err)}</p>` : ''}
    <button class="btn pri">${demo ? 'دخول' : 'الدخول بحساب Google'}</button>
    <a class="btn" href="#">الرجوع للمنيو</a>
  </form></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try {
      A.user = demo ? await A.db.signIn($('#le').value.trim(), $('#lp').value) : await A.db.signIn();
      if (A.user) showAdmin(A.app);
    } catch (x) {
      if (x.code === 'not-admin') loginView(`الحساب ${x.email || ''} ما له صلاحية تعديل المنيو`);
      else if (x.code === 'auth/popup-closed-by-user' || x.code === 'auth/cancelled-popup-request') loginView();
      else loginView(demo ? 'الإيميل أو كلمة المرور غلط' : 'ما قدرت أسجل الدخول، جرب مرة ثانية');
    }
  };
}

function frame() {
  applyTheme(BR()[0]?.theme);
  const rc = reviewCount();
  A.app.innerHTML = `<div class="adm">
    ${A.db.mode === 'demo' ? '<div class="demo">نسخة معاينة: التعديلات تنحفظ في هذا المتصفح فقط. بعد ربط Firebase تنحفظ للكل وتظهر للزبائن.</div>' : ''}
    <div class="atop"><div class="wrap">
      <h1>لوحة التحكم</h1>
      ${BR().map(b => `<a class="btn sm" href="#${esc(b.slug)}">${icon('eye')}${esc(tr(b.name, 'ar'))}</a>`).join('')}
      <button class="btn sm" id="out">خروج</button>
    </div>
    <nav class="atabs">${TABS.map(([k, n]) => `<button data-tab="${k}" class="${A.tab === k ? 'on' : ''}">${n}${k === 'review' && rc ? `<span class="cnt num">${rc}</span>` : ''}</button>`).join('')}</nav></div>
    <main class="wrap panel" id="panel"></main></div>`;
  $('#out').onclick = async () => { await A.db.signOut(); location.hash = ''; };
  A.app.querySelector('.atabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { A.tab = b.dataset.tab; frame(); } };
  ({ items, cats, groups, branch: branchTab, qr, review, more })[A.tab]();
}

const refreshTabs = () => {
  const n = reviewCount(), b = A.app.querySelector('[data-tab=review]');
  if (b) b.innerHTML = `يحتاج مراجعة${n ? `<span class="cnt num">${n}</span>` : ''}`;
};

const ph = (img, cat) => { const s = imgSrc(img, true); return `<div class="ph">${s ? `<img src="${esc(s)}" alt="" loading="lazy">` : `<div class="noimg">${icon(/cold|hot/.test(cat || '') ? 'cup' : 'cake', '')}</div>`}</div>`; };

// اختيار الفرع داخل التبويبات اللي تخص فرع واحد
const branchPicker = () => `<div class="seg" role="radiogroup" aria-label="الفرع">${BR().map(b => `<button class="btn sm ${b.id === A.bid ? 'pri' : ''}" data-bid="${esc(b.id)}">${esc(tr(b.name, 'ar'))}</button>`).join('')}</div>`;
const bindPicker = redraw => A.app.querySelectorAll('[data-bid]').forEach(x => x.onclick = () => { A.bid = x.dataset.bid; redraw(); });

// ===== الأصناف =====
function items() {
  const P = $('#panel');
  const F = [['all', 'الكل'], ...BR().map(b => ['in:' + b.id, 'يظهر في ' + tr(b.name, 'ar')]), ['off', 'مخفي من الكل'], ['out', 'نافد'], ['bad', 'ناقص']];
  P.innerHTML = `<h2>الأصناف</h2><p class="lead">منيو واحد للفرعين. علّم الفرع اللي يظهر فيه الصنف، وغيّر السعر من الخانة، وعلّم «نفد» للفرع اللي خلص فيه.</p>
    <div class="tools"><label class="search">${icon('search')}<input id="aq" type="search" placeholder="ابحث عن صنف" value="${esc(A.q)}"></label>
      <select id="af" class="btn" aria-label="فلتر">${F.map(([k, n]) => `<option value="${k}" ${A.filter === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <button class="btn pri" data-act="add">${icon('plus')}صنف جديد</button></div>
    <div id="rows"></div>`;
  const ok = it => {
    const q = A.q.trim().toLowerCase();
    if (q && !(tr(it.name, 'ar') + ' ' + tr(it.name, 'en')).toLowerCase().includes(q)) return false;
    const f = A.filter;
    if (f.startsWith('in:')) return av(it, f.slice(3)).on;
    return ({ all: true, off: !onAny(it), out: BR().some(b => av(it, b.id).out), bad: issues(it).length > 0 })[f];
  };
  const row = it => {
    const n = issues(it);
    return `<div class="row ${onAny(it) ? '' : 'hid'}">${ph(it.img, it.cat)}
      <div><b>${esc(tr(it.name, 'ar'))}</b><small>${has(it.cal) ? `<span class="num">${it.cal}</span> سعرة${it.calBasis ? ' / 100' + (it.calBasis === '100ml' ? ' مل' : ' غ') : ''}` : 'بدون سعرات'}${n.length ? ` · <span style="color:#b26a00">${n.length} ناقص</span>` : ''}</small></div>
      <div class="ctl"><input class="pin num" type="number" inputmode="decimal" min="0" step="0.5" placeholder="السعر" aria-label="السعر" data-price="${esc(it.id)}" value="${has(it.price) ? it.price : ''}">
        ${BR().map(b => { const a = av(it, b.id); return `<span class="bset"><label class="tg"><input type="checkbox" data-on="${esc(it.id)}" data-b="${esc(b.id)}" ${a.on ? 'checked' : ''}>${esc(tr(b.name, 'ar'))}${has(a.price) ? ` <small class="num">(${a.price})</small>` : ''}</label><label class="tg out"><input type="checkbox" data-out="${esc(it.id)}" data-b="${esc(b.id)}" ${a.out ? 'checked' : ''}>نفد</label></span>`; }).join('')}
        <button class="btn sm" data-edit="${esc(it.id)}">${icon('edit')}تعديل</button></div></div>`;
  };
  const draw = () => {
    $('#rows').innerHTML = C().categories.map(cat => {
      const list = C().items.filter(it => it.cat === cat.id && ok(it));
      if (!list.length) return '';
      return `<div class="cat-h">${esc(tr(cat.name, 'ar'))}${cat.visible === false ? ' · القسم مخفي' : ''} · <span class="num">${list.length}</span></div><div class="list">${list.map(row).join('')}</div>`;
    }).join('') || '<p class="empty">ما فيه أصناف</p>';
  };
  draw();
  $('#aq').oninput = e => { A.q = e.target.value; draw(); };
  $('#af').onchange = e => { A.filter = e.target.value; draw(); };
  P.onchange = e => {
    const t = e.target, it = C().items.find(i => i.id === (t.dataset.price || t.dataset.on || t.dataset.out));
    if (!it) return;
    const bn = t.dataset.b ? tr(BR().find(b => b.id === t.dataset.b).name, 'ar') : '';
    if (t.dataset.price) { it.price = num(t.value); persist('انحفظ السعر'); }
    if (t.dataset.on) {
      av(it, t.dataset.b).on = t.checked;
      t.closest('.row').classList.toggle('hid', !onAny(it));
      const priced = has(it.price) || has(av(it, t.dataset.b).price);
      persist(t.checked ? (priced ? `صار يظهر في ${bn}` : `انعلّم لـ ${bn}، بس حط له سعر عشان يبان`) : `انخفى من ${bn}`);
    }
    if (t.dataset.out) { av(it, t.dataset.b).out = t.checked; persist(t.checked ? `تعلّم إنه نفد في ${bn}` : `رجع متوفر في ${bn}`); }
    refreshTabs();
  };
  P.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.edit) editItem(b.dataset.edit);
    if (b.dataset.act === 'add') editItem(null);
  };
}

// ===== نافذة تعديل الصنف =====
function editItem(id) {
  const orig = id ? C().items.find(i => i.id === id) : null;
  const it = orig ? clone(orig) : { id: uid(), cat: C().categories[0]?.id, name: { ar: '', en: '' }, desc: { ar: '', en: '' }, price: null, cal: null, caffeine: null,
    allergens: null, ingredients: { ar: '', en: '' }, sizes: [], groups: [], badges: [], highSalt: false, img: null, avail: {} };
  BR().forEach(b => av(it, b.id));
  let dlg = document.getElementById('editor');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'editor'; dlg.className = 'edit'; document.body.append(dlg); }
  const algOn = Array.isArray(it.allergens);
  const libOpts = sel => LIBRARY.map(k => `<option value="${k}" ${sel === k ? 'selected' : ''}>${k}</option>`).join('');
  dlg.innerHTML = `<header><h2>${orig ? 'تعديل: ' + esc(tr(it.name, 'ar')) : 'صنف جديد'}</h2><button class="btn sm" data-x aria-label="إغلاق">${icon('x')}</button></header>
  <form class="scroll form" id="ef">
    ${it.review ? `<div class="warn">${esc(it.review)} <button type="button" class="btn sm" data-clear>تمت المراجعة</button></div>` : ''}
    <div class="box"><h3>وين يظهر</h3>
      ${BR().map(b => { const a = it.avail[b.id]; return `<div class="f2 bbox">
        <div class="checks"><label class="tg"><input type="checkbox" name="on_${esc(b.id)}" ${a.on ? 'checked' : ''}>يظهر في ${esc(tr(b.name, 'ar'))}</label>
          <label class="tg"><input type="checkbox" name="out_${esc(b.id)}" ${a.out ? 'checked' : ''}>نفد</label></div>
        <label class="fld"><span>سعر خاص في ${esc(tr(b.name, 'ar'))} (اختياري)</span><input name="pr_${esc(b.id)}" type="number" step="0.5" min="0" inputmode="decimal" placeholder="نفس السعر الأساسي" value="${has(a.price) ? a.price : ''}"></label>
        <label class="fld"><span>صورة خاصة في ${esc(tr(b.name, 'ar'))}</span><select name="im_${esc(b.id)}"><option value="">نفس الصورة الأساسية</option><option value="-" ${a.img === '-' ? 'selected' : ''}>بدون صورة في هذا الفرع</option>${libOpts(a.img)}</select></label></div>`; }).join('')}</div>
    <div class="f2"><label class="fld"><span>الاسم بالعربي</span><input name="name_ar" required value="${esc(it.name.ar)}"></label>
      <label class="fld"><span>الاسم بالإنجليزي</span><input name="name_en" dir="ltr" value="${esc(it.name.en)}"></label></div>
    <div class="f2"><label class="fld"><span>القسم</span><select name="cat">${C().categories.map(x => `<option value="${esc(x.id)}" ${x.id === it.cat ? 'selected' : ''}>${esc(tr(x.name, 'ar'))}</option>`).join('')}</select></label>
      <label class="fld"><span>السعر الأساسي (ريال، شامل الضريبة)</span><input name="price" type="number" step="0.5" min="0" inputmode="decimal" value="${has(it.price) ? it.price : ''}"></label></div>
    <div class="f2"><label class="fld"><span>السعرات الحرارية</span><input name="cal" type="number" min="0" inputmode="numeric" value="${has(it.cal) ? it.cal : ''}"></label>
      <label class="fld"><span>الكافيين (ملغ)</span><input name="caffeine" type="number" min="0" inputmode="numeric" value="${has(it.caffeine) ? it.caffeine : ''}"></label></div>
    <label class="fld"><span>السعرات محسوبة لكل</span><select name="calBasis">${[['', 'الحصة كاملة (الصحيح للزبون)'], ['100g', '100 غرام'], ['100ml', '100 مل']].map(([v, n]) => `<option value="${v}" ${(it.calBasis || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="box"><h3>التحليل الغذائي (غرام، بنفس أساس السعرات)</h3><div class="f2">${[['carb', 'الكربوهيدرات'], ['fat', 'الدهون'], ['protein', 'البروتين']].map(([k, n]) => `<label class="fld"><span>${n}</span><input name="n_${k}" type="number" step="0.1" min="0" inputmode="decimal" value="${has(it.nutr?.[k]) ? it.nutr[k] : ''}"></label>`).join('')}</div></div>
    <label class="fld"><span>الوصف بالعربي</span><textarea name="desc_ar">${esc(it.desc?.ar)}</textarea></label>
    <label class="fld"><span>الوصف بالإنجليزي</span><textarea name="desc_en" dir="ltr">${esc(it.desc?.en)}</textarea></label>
    <div class="box"><h3>الصورة الأساسية</h3><div class="imgpick"><div class="ph" id="eimg"></div><div class="checks">
      <label class="btn sm">رفع صورة<input type="file" accept="image/*" id="efile" hidden></label>
      <select class="btn sm" id="elib" aria-label="من الصور الجاهزة"><option value="">من الصور الجاهزة</option>${libOpts()}</select>
      <button type="button" class="btn sm danger" data-noimg>بدون صورة</button></div></div></div>
    <div class="box"><h3>مسببات الحساسية</h3>
      <label class="tg"><input type="checkbox" id="algon" ${algOn ? 'checked' : ''}>حددت مسببات الحساسية لهذا الصنف</label>
      <div class="checks" id="algs" ${algOn ? '' : 'hidden'}>${ALLERGENS.map(([k, n]) => `<label class="tg"><input type="checkbox" name="alg" value="${k}" ${algOn && it.allergens.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div>
      <p class="muted" style="margin:0;font-size:14px">إذا ما فيه ولا شي، فعّل الخيار الأول واترك الباقي فاضي. وإذا ما تحددت، يطلع للزبون «اسأل الكاشير».</p></div>
    <div class="f2"><label class="fld"><span>المكونات بالعربي</span><textarea name="ing_ar">${esc(it.ingredients?.ar)}</textarea></label>
      <label class="fld"><span>المكونات بالإنجليزي</span><textarea name="ing_en" dir="ltr">${esc(it.ingredients?.en)}</textarea></label></div>
    <div class="box"><h3>الأحجام (اختياري)</h3><div id="sizes" class="list"></div><button type="button" class="btn sm" data-addsize>${icon('plus')}حجم</button>
      <p class="muted" style="margin:0;font-size:14px">إذا حطيت أحجام، سعر كل حجم يحل محل السعر الأساسي.</p></div>
    <div class="box"><h3>الإضافات والصوصات</h3><div class="checks">${C().groups.map(g => `<label class="tg"><input type="checkbox" name="grp" value="${esc(g.id)}" ${it.groups.includes(g.id) ? 'checked' : ''}>${esc(tr(g.name, 'ar'))}</label>`).join('') || '<span class="muted">ما فيه مجموعات، أضفها من تبويب الإضافات</span>'}</div></div>
    <div class="box"><h3>علامات</h3><div class="checks">
      <label class="tg"><input type="checkbox" name="highSalt" ${it.highSalt ? 'checked' : ''}>عالي الملح</label>
      ${BADGES.map(([k, n]) => `<label class="tg"><input type="checkbox" name="badge" value="${k}" ${it.badges.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
  </form>
  <footer><button class="btn pri" data-save>حفظ</button><button class="btn" data-x>إلغاء</button>
    ${orig ? `<button class="btn sm" data-dup>${icon('copy')}تكرار</button><button class="btn sm danger" data-del>${icon('trash')}حذف</button>` : ''}</footer>`;
  const F = dlg.querySelector('#ef');
  const drawImg = () => { const s = imgSrc(it.img, true); dlg.querySelector('#eimg').innerHTML = s ? `<img src="${esc(s)}" alt="">` : `<div class="noimg">${icon('cake', '')}</div>`; };
  const drawSizes = () => {
    dlg.querySelector('#sizes').innerHTML = it.sizes.map((s, i) => `<div class="mini"><input data-s="${i}" data-k="name" placeholder="اسم الحجم" value="${esc(s.name?.ar)}"><input data-s="${i}" data-k="price" type="number" step="0.5" placeholder="السعر" value="${has(s.price) ? s.price : ''}"><input data-s="${i}" data-k="cal" type="number" placeholder="السعرات" value="${has(s.cal) ? s.cal : ''}"><button type="button" class="btn sm danger" data-rms="${i}" aria-label="حذف">${icon('trash')}</button></div>`).join('');
  };
  drawImg(); drawSizes();
  dlg.querySelector('#algon').onchange = e => { dlg.querySelector('#algs').hidden = !e.target.checked; };
  dlg.querySelector('#efile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { it.img = await shrinkImage(f, 900); drawImg(); toast('انضافت الصورة، اضغط حفظ'); } catch (x) { toast('ما قدرت أقرأ الصورة'); }
  };
  dlg.querySelector('#elib').onchange = e => { if (e.target.value) { it.img = e.target.value; drawImg(); } };
  dlg.querySelector('#sizes').oninput = e => {
    const i = e.target.dataset.s; if (i === undefined) return;
    const s = it.sizes[i], k = e.target.dataset.k;
    if (k === 'name') s.name = { ar: e.target.value, en: s.name?.en || '' }; else s[k] = num(e.target.value);
  };
  let delArmed = false;
  dlg.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-x')) dlg.close();
    if (b.hasAttribute('data-clear')) { delete it.review; b.parentElement.remove(); }
    if (b.hasAttribute('data-noimg')) { it.img = null; drawImg(); }
    if (b.hasAttribute('data-addsize')) { it.sizes.push({ id: uid(), name: { ar: '', en: '' }, price: null, cal: null }); drawSizes(); }
    if (b.dataset.rms !== undefined) { it.sizes.splice(+b.dataset.rms, 1); drawSizes(); }
    if (b.hasAttribute('data-save')) {
      if (!F.reportValidity()) return;
      read(); if (orig) Object.assign(orig, it); else C().items.push(it);
      dlg.close(); await persist(); items(); refreshTabs();
    }
    if (b.hasAttribute('data-dup')) {
      read(); const cp = clone(it); cp.id = uid(); cp.name.ar += ' (نسخة)';
      Object.values(cp.avail).forEach(a => a.on = false);
      C().items.splice(C().items.indexOf(orig) + 1, 0, cp); dlg.close(); await persist('انضافت نسخة مخفية'); items();
    }
    if (b.hasAttribute('data-del')) {
      if (!delArmed) { delArmed = true; b.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
      C().items.splice(C().items.indexOf(orig), 1); dlg.close(); await persist('انحذف الصنف'); items(); refreshTabs();
    }
  };
  function read() {
    const fd = new FormData(F), g = k => fd.get(k) ?? '';
    it.name = { ar: g('name_ar').trim(), en: g('name_en').trim() };
    it.desc = { ar: g('desc_ar').trim(), en: g('desc_en').trim() };
    it.ingredients = { ar: g('ing_ar').trim(), en: g('ing_en').trim() };
    it.cat = g('cat'); it.price = num(g('price')); it.cal = num(g('cal')); it.caffeine = num(g('caffeine')); it.calBasis = g('calBasis') || null;
    const nu = { carb: num(g('n_carb')), fat: num(g('n_fat')), protein: num(g('n_protein')) };
    it.nutr = Object.values(nu).some(v => v !== null) ? nu : null;
    it.allergens = dlg.querySelector('#algon').checked ? fd.getAll('alg') : null;
    it.groups = fd.getAll('grp'); it.badges = fd.getAll('badge'); it.highSalt = fd.has('highSalt');
    it.sizes = it.sizes.filter(s => s.name?.ar);
    BR().forEach(b => {
      const a = { on: fd.has('on_' + b.id), out: fd.has('out_' + b.id) };
      const p = num(g('pr_' + b.id)), im = g('im_' + b.id);
      if (has(p)) a.price = p;
      if (im) a.img = im;
      it.avail[b.id] = a;
    });
  }
  dlg.showModal();
}

// ===== الأقسام =====
function cats() {
  const P = $('#panel'), L = C().categories;
  const draw = () => {
    P.innerHTML = `<h2>الأقسام</h2><p class="lead">الأقسام نفسها للفرعين. رتّبها بالأسهم، والقسم المخفي ينخفي بكل أصنافه. القسم اللي ما فيه أصناف لفرع ما يطلع فيه.</p>
    <div class="list">${L.map((x, i) => `<div class="row"><div class="ph"><div class="noimg"><span class="num">${C().items.filter(it => it.cat === x.id).length}</span></div></div>
      <div class="f2"><input class="pin" style="width:100%" data-i="${i}" data-k="ar" value="${esc(x.name.ar)}" aria-label="الاسم بالعربي"><input class="pin" style="width:100%" dir="ltr" data-i="${i}" data-k="en" value="${esc(x.name.en)}" aria-label="الاسم بالإنجليزي"></div>
      <div class="ctl"><label class="tg"><input type="checkbox" data-vis="${i}" ${x.visible !== false ? 'checked' : ''}>ظاهر</label>
        <button class="btn sm" data-up="${i}" aria-label="فوق">${icon('up')}</button><button class="btn sm" data-down="${i}" aria-label="تحت">${icon('down')}</button>
        <button class="btn sm danger" data-del="${i}" aria-label="حذف">${icon('trash')}</button></div></div>`).join('')}</div>
    <p><button class="btn pri" data-add>${icon('plus')}قسم جديد</button></p>`;
  };
  draw();
  P.onchange = e => {
    const t = e.target;
    if (t.dataset.k) { L[t.dataset.i].name[t.dataset.k] = t.value.trim(); persist(); }
    if (t.dataset.vis) { L[t.dataset.vis].visible = t.checked; persist(t.checked ? 'القسم ظاهر' : 'القسم مخفي'); }
  };
  P.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.up) { const i = +b.dataset.up; if (i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; persist(); draw(); } }
    if (b.dataset.down) { const i = +b.dataset.down; if (i < L.length - 1) { [L[i + 1], L[i]] = [L[i], L[i + 1]]; persist(); draw(); } }
    if (b.dataset.del) {
      const x = L[+b.dataset.del];
      if (C().items.some(it => it.cat === x.id)) return toast('انقل أصناف القسم أو احذفها أول');
      L.splice(+b.dataset.del, 1); persist('انحذف القسم'); draw();
    }
    if (b.hasAttribute('data-add')) { L.push({ id: uid(), name: { ar: 'قسم جديد', en: '' }, visible: true }); persist('انضاف القسم'); draw(); }
  };
}

// ===== الإضافات =====
function groups() {
  const P = $('#panel'), G = C().groups;
  const draw = () => {
    P.innerHTML = `<h2>الإضافات والصوصات</h2><p class="lead">كل مجموعة تقدر تربطها بأي صنف من نافذة تعديله. «أقل عدد» 1 يعني الاختيار إجباري. «كم اختيار مجاني» 1 يعني أول اختيار ببلاش والباقي بسعره.</p>
    <div class="list">${G.map((g, gi) => `<div class="box">
      <div class="f2"><label class="fld"><span>اسم المجموعة</span><input data-g="${gi}" data-k="name" value="${esc(g.name.ar)}"></label>
        <label class="fld"><span>أقل عدد</span><input type="number" min="0" data-g="${gi}" data-k="min" value="${g.min || 0}"></label>
        <label class="fld"><span>أكثر عدد</span><input type="number" min="1" data-g="${gi}" data-k="max" value="${g.max || g.options.length}"></label>
        <label class="fld"><span>كم اختيار مجاني</span><input type="number" min="0" data-g="${gi}" data-k="free" value="${g.free || 0}"></label></div>
      <p class="muted" style="margin:0;font-size:14px">مربوطة بـ: ${C().items.filter(it => it.groups.includes(g.id)).map(it => esc(tr(it.name, 'ar'))).join('، ') || 'ولا صنف'}</p>
      <div class="list">${g.options.map((o, oi) => `<div class="mini"><input data-g="${gi}" data-o="${oi}" data-k="name" value="${esc(o.name.ar)}" aria-label="الخيار"><input type="number" step="0.5" data-g="${gi}" data-o="${oi}" data-k="price" value="${has(o.price) ? o.price : ''}" placeholder="+السعر" aria-label="السعر"><input type="number" data-g="${gi}" data-o="${oi}" data-k="cal" value="${has(o.cal) ? o.cal : ''}" placeholder="السعرات" aria-label="السعرات"><button class="btn sm danger" data-rmo="${gi}:${oi}" aria-label="حذف">${icon('trash')}</button></div>`).join('')}</div>
      <div class="checks"><button class="btn sm" data-addo="${gi}">${icon('plus')}خيار</button><button class="btn sm danger" data-rmg="${gi}">حذف المجموعة</button></div></div>`).join('')}</div>
    <p><button class="btn pri" data-addg>${icon('plus')}مجموعة جديدة</button></p>`;
  };
  draw();
  P.onchange = e => {
    const t = e.target; if (t.dataset.g === undefined) return;
    const g = G[t.dataset.g], k = t.dataset.k;
    if (t.dataset.o !== undefined) { const o = g.options[t.dataset.o]; if (k === 'name') o.name.ar = t.value.trim(); else o[k] = num(t.value); }
    else if (k === 'name') g.name.ar = t.value.trim(); else g[k] = num(t.value) ?? 0;
    persist();
  };
  P.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.addo) { G[b.dataset.addo].options.push({ id: uid(), name: { ar: 'خيار جديد', en: '' }, price: 0, cal: null, visible: true }); persist(); draw(); }
    if (b.dataset.rmo) { const [gi, oi] = b.dataset.rmo.split(':'); G[gi].options.splice(oi, 1); persist(); draw(); }
    if (b.dataset.rmg) { const g = G[b.dataset.rmg]; C().items.forEach(it => it.groups = it.groups.filter(x => x !== g.id)); G.splice(b.dataset.rmg, 1); persist('انحذفت المجموعة'); draw(); }
    if (b.hasAttribute('data-addg')) { G.push({ id: uid(), name: { ar: 'مجموعة جديدة', en: '' }, min: 0, max: 1, options: [] }); persist(); draw(); }
  };
}

// ===== بيانات الفروع =====
function branchTab() {
  const c = branch(), P = $('#panel'), t = c.theme || {}, ct = c.contact || {};
  P.innerHTML = `<h2>بيانات الفروع</h2><p class="lead">اللي هنا يطلع في رأس منيو الفرع وأسفله.</p>${branchPicker()}
  <form class="form" id="cf" style="margin-top:14px">
    <div class="box"><h3>الاسم والمكان</h3>
      <div class="f2"><label class="fld"><span>الاسم بالعربي</span><input name="name_ar" value="${esc(c.name.ar)}"></label><label class="fld"><span>الاسم بالإنجليزي</span><input name="name_en" dir="ltr" value="${esc(c.name.en)}"></label></div>
      <div class="f2"><label class="fld"><span>المدينة والحي</span><input name="city_ar" value="${esc(c.city?.ar)}"></label><label class="fld"><span>بالإنجليزي</span><input name="city_en" dir="ltr" value="${esc(c.city?.en)}"></label></div>
      <div class="f2"><label class="fld"><span>الشعار النصي (إذا ما فيه صورة شعار)</span><input name="logoText" dir="ltr" value="${esc(c.logoText)}"></label>
        <label class="fld"><span>رابط المنيو (حروف إنجليزية)</span><input name="slug" dir="ltr" pattern="[a-z0-9\\-]+" value="${esc(c.slug)}"></label></div>
      <label class="tg"><input type="checkbox" name="active" ${c.active !== false ? 'checked' : ''}>الفرع ظاهر في صفحة اختيار الفروع</label></div>
    <div class="box"><h3>الصور</h3><div class="imgpick"><div class="ph" id="ccov"></div><div class="checks">
      <label class="btn sm">صورة الغلاف<input type="file" accept="image/*" id="fcov" hidden></label>
      <select class="btn sm" id="lcov" aria-label="غلاف من الصور الجاهزة"><option value="">غلاف من الصور الجاهزة</option>${LIBRARY.map(k => `<option value="img/${k}.webp">${k}</option>`).join('')}</select></div></div>
      <div class="imgpick"><div class="ph" id="clogo"></div><div class="checks"><label class="btn sm">صورة الشعار (PNG شفاف)<input type="file" accept="image/*" id="flogo" hidden></label><button type="button" class="btn sm danger" id="nologo">بدون شعار</button></div></div></div>
    <div class="box"><h3>الألوان</h3><div class="f2">
      <label class="fld"><span>اللون الأساسي</span><input type="color" name="brand" value="${esc(t.brand || '#0d7f84')}"></label>
      <label class="fld"><span>اللون المساعد</span><input type="color" name="accent" value="${esc(t.accent || '#9ab79d')}"></label>
      <label class="fld"><span>لون الخلفية</span><input type="color" name="bg" value="${esc(t.bg || '#f4f5f2')}"></label>
      <label class="fld"><span>لون النص</span><input type="color" name="ink" value="${esc(t.ink || '#1c2524')}"></label></div></div>
    <div class="box"><h3>التواصل</h3><div class="f2">
      <label class="fld"><span>رقم الاتصال</span><input name="phone" dir="ltr" inputmode="tel" value="${esc(ct.phone)}"></label>
      <label class="fld"><span>رقم الواتساب</span><input name="whatsapp" dir="ltr" inputmode="tel" value="${esc(ct.whatsapp)}"></label>
      <label class="fld"><span>حساب إنستقرام</span><input name="instagram" dir="ltr" value="${esc(ct.instagram)}"></label>
      <label class="fld"><span>رابط الموقع في قوقل ماب</span><input name="maps" dir="ltr" value="${esc(ct.maps)}"></label>
      <label class="fld"><span>رابط التقييم في قوقل ماب (يفتح للزبون بعد تسليم طلب السيارة)</span><input name="reviewUrl" dir="ltr" value="${esc(c.reviewUrl || '')}" placeholder="https://search.google.com/local/writereview?placeid=…"></label></div></div>
    <div class="box"><h3>أوقات العمل</h3><div class="f2">
      <label class="fld"><span>الأيام</span><input name="days" value="${esc(c.hours?.[0]?.days?.ar || 'يومياً')}"></label>
      <label class="fld"><span>يفتح</span><input type="time" name="open" value="${esc(c.hours?.[0]?.open || '')}"></label>
      <label class="fld"><span>يقفل</span><input type="time" name="close" value="${esc(c.hours?.[0]?.close || '')}"></label></div></div>
    <div class="box"><h3>تطبيقات التوصيل</h3><div class="list" id="dlist">${(c.delivery || []).map(delivRow).join('')}</div>
      <p><button type="button" class="btn sm" id="addapp">+ إضافة تطبيق</button></p>
      <p class="muted" style="margin:0;font-size:14px">التطبيق بدون رابط ما يطلع للزبون. والاسم الفاضي ينحذف لما تحفظ.</p></div>
    <div class="box"><h3>الطلب من السيارة</h3>
      <label class="tg"><input type="checkbox" name="carOrders" ${c.carOrders ? 'checked' : ''}>شغّال: الزبون يطلب من كود الباب ويوصله الطلب لسيارته</label>
      <p class="muted" style="margin:0;font-size:14px">حسابك يقدر يفتح الطلبات دايماً. أجهزة الكاشير تدخل بحسابات خاصة فيها، تضيفها تحت.</p>
      <p style="margin:0" class="num" dir="ltr">${esc(siteBase())}#orders</p>
      <div class="checks"><a class="btn sm" href="#orders" target="_blank" rel="noopener">${icon('eye')}فتح شاشة الطلبات</a><a class="btn sm" href="#${esc(c.slug)}/car" target="_blank" rel="noopener">${icon('eye')}تجربة كود الباب</a></div></div>
    <div class="box"><h3>البيجر الرقمي</h3>
      <label class="tg"><input type="checkbox" name="pager" ${c.pager ? 'checked' : ''}>شغّال: الزبون يصوّر كود البيجر عند الكاشير ويطلع له رقم، وجواله يرن لما يجهز طلبه</label>
      <p class="muted" style="margin:0;font-size:14px">الأرقام من 001 إلى 100 وترجع تبدأ من جديد. تطلع في شاشة الطلبات، تبويب «البيجر»، والكاشير يكتب الرقم على الفاتورة. زر التجربة ياخذ رقم حقيقي، ألغه من الشاشة بعدها.</p>
      <p style="margin:0" class="num" dir="ltr">${esc(siteBase())}p/${esc(c.slug)}/</p>
      <div class="checks"><a class="btn sm" href="#${esc(c.slug)}/pager" target="_blank" rel="noopener">${icon('eye')}تجربة البيجر</a></div></div>
    <p><button class="btn pri">حفظ بيانات ${esc(tr(c.name, 'ar'))}</button></p>
  </form>
  ${A.db.mode === 'firebase' ? `<form class="form box" id="sf" style="margin-top:14px" autocomplete="off">
    <h3>حسابات أجهزة الطلبات · ${esc(tr(c.name, 'ar'))}</h3>
    <p class="muted" style="margin:0;font-size:14px">كل جهاز كاشير يدخل شاشة الطلبات باسم مستخدم وكلمة سر. الحساب يشوف طلبات هذا الفرع ويغيّر حالتها ويوقف الطلبات بس، وما يقدر يعدّل المنيو.</p>
    <div class="list" id="slist"><p class="muted">جاري التحميل…</p></div>
    <div class="f2"><label class="fld"><span>اسم المستخدم (حروف إنجليزية وأرقام)</span><input name="su" dir="ltr" autocapitalize="off" spellcheck="false" placeholder="${esc(c.slug)}-cashier" required></label>
      <label class="fld"><span>كلمة السر (6 خانات أو أكثر)</span><input name="sp" type="password" dir="ltr" autocomplete="new-password" minlength="6" required></label></div>
    <p style="margin:0"><button class="btn pri" id="sadd">إضافة الحساب</button></p>
    <p class="muted" style="margin:0;font-size:14px">لتغيير كلمة السر: أوقف الحساب وأضف اسم جديد. احفظ الاسم وكلمة السر عندك، ما تنعرض مرة ثانية.</p>
  </form>` : ''}`;
  bindPicker(branchTab);
  if (A.db.mode === 'firebase') staffBox(c);
  $('#addapp').onclick = () => { const n = $('#dlist').children.length; $('#dlist').insertAdjacentHTML('beforeend', delivRow({ name: '', url: '' }, n)); $('#dlist').lastElementChild.querySelector('input').focus(); };
  const drawPics = () => {
    $('#ccov').innerHTML = c.cover ? `<img src="${esc(imgSrc(c.cover))}" alt="">` : '';
    $('#clogo').innerHTML = c.logo ? `<img src="${esc(c.logo)}" alt="" style="object-fit:contain">` : `<div class="noimg" style="font-family:Jost;font-size:13px">${esc(c.logoText || '')}</div>`;
  };
  drawPics();
  $('#fcov').onchange = async e => { const f = e.target.files[0]; if (f) { c.cover = await shrinkImage(f, 1400, .8); drawPics(); persist('انحفظ الغلاف'); } };
  $('#lcov').onchange = e => { if (e.target.value) { c.cover = e.target.value; drawPics(); persist('انحفظ الغلاف'); } };
  $('#flogo').onchange = async e => { const f = e.target.files[0]; if (!f) return; c.logo = await shrinkImage(f, 500, .9); drawPics(); persist('انحفظ الشعار'); };
  $('#nologo').onclick = () => { c.logo = null; drawPics(); persist(); };
  $('#cf').onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target), g = k => (fd.get(k) ?? '').trim();
    const slug = g('slug').toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug) || slug === 'admin' || BR().some(x => x.id !== c.id && x.slug === slug)) return toast('رابط المنيو لازم يكون حروف إنجليزية وما يتكرر');
    Object.assign(c, { slug, logoText: g('logoText'), active: fd.has('active'),
      name: { ar: g('name_ar'), en: g('name_en') }, city: { ar: g('city_ar'), en: g('city_en') },
      theme: { ...t, brand: g('brand'), accent: g('accent'), bg: g('bg'), ink: g('ink') },
      contact: { phone: g('phone'), whatsapp: g('whatsapp'), instagram: g('instagram').replace(/^@/, ''), maps: g('maps') }, reviewUrl: g('reviewUrl'),
      hours: [{ days: { ar: g('days'), en: c.hours?.[0]?.days?.en || 'Daily' }, open: g('open'), close: g('close') }],
      delivery: [...$('#dlist').children].map((_, i) => ({ name: g('dn' + i), url: g('du' + i) })).filter(d => d.name), carOrders: fd.has('carOrders'), pager: fd.has('pager') });
    persist('انحفظت بيانات الفرع'); frame();
  };
}

// حسابات أجهزة الطلبات: كل حساب له وثيقة staff/{uid} فيها اسمه والفروع المسموحة له
async function staffBox(c) {
  const { F, db } = await fbLite();
  const list = async () => {
    const box = $('#slist'); if (!box || branch() !== c) return;
    try {
      const q = await F.getDocs(F.query(F.collection(db, 'staff'), F.where('branches', 'array-contains', c.id)));
      box.innerHTML = q.empty ? '<p class="muted">ما فيه حسابات للحين.</p>' : q.docs.map(d => `<div class="srow"><b dir="ltr">${esc(d.data().username)}</b><button type="button" class="btn sm danger" data-stop="${esc(d.id)}" data-name="${esc(d.data().username)}">إيقاف الحساب</button></div>`).join('');
    } catch (e) { console.warn(e); box.innerHTML = '<p class="warn">ما قدرت أجيب الحسابات، حدّث الصفحة</p>'; }
  };
  list();
  const sf = $('#sf');
  sf.onclick = async e => {
    const b = e.target.closest('[data-stop]'); if (!b) return;
    if (!confirm(`توقف حساب «${b.dataset.name}»؟ الجهاز اللي داخل فيه يوقف يستقبل طلبات ${tr(c.name, 'ar')} فوراً.`)) return;
    b.disabled = true;
    try {
      const ref = F.doc(db, 'staff', b.dataset.stop), d = await F.getDoc(ref);
      const left = (d.data()?.branches || []).filter(x => x !== c.id);
      if (left.length) await F.updateDoc(ref, { branches: left }); else await F.deleteDoc(ref);
      toast('انوقف الحساب'); list();
    } catch (x) { console.warn(x); toast('ما انوقف، جرب مرة ثانية'); b.disabled = false; }
  };
  sf.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(sf), u = cleanUser(fd.get('su')), p = String(fd.get('sp') || ''), btn = $('#sadd');
    if (!validUser(u)) return toast('اسم المستخدم: حروف إنجليزية وأرقام، من 3 إلى 20');
    if (p.length < 6) return toast('كلمة السر لازم 6 خانات أو أكثر');
    btn.disabled = true; btn.textContent = 'جاري الإضافة…';
    try {
      const ex = await F.getDocs(F.query(F.collection(db, 'staff'), F.where('username', '==', u)));
      if (!ex.empty) {
        await F.updateDoc(ex.docs[0].ref, { branches: F.arrayUnion(c.id) });
        toast(`الحساب «${u}» موجود من قبل، وصار يقدر يستقبل طلبات هذا الفرع بكلمة سره القديمة`);
      } else {
        const uid = await createStaffAccount(u, p);
        await F.setDoc(F.doc(db, 'staff', uid), { username: u, branches: [c.id], at: F.serverTimestamp() });
        toast(`انضاف الحساب «${u}»`);
      }
      sf.reset(); list();
    } catch (x) {
      console.warn(x);
      toast(x.code === 'auth/email-already-in-use' ? 'الاسم مستخدم من قبل، اختر اسم ثاني' : x.code === 'auth/weak-password' ? 'كلمة السر ضعيفة، خلها 6 خانات أو أكثر' : 'ما انضاف الحساب، جرب مرة ثانية');
    }
    btn.disabled = false; btn.textContent = 'إضافة الحساب';
  };
}

const delivRow = (d, i) => `<div class="f2"><input class="pin" style="width:100%" name="dn${i}" value="${esc(d.name)}" aria-label="اسم التطبيق"><input class="pin" style="width:100%" dir="ltr" name="du${i}" value="${esc(d.url)}" placeholder="رابط الفرع في التطبيق" aria-label="الرابط"></div>`;

// ===== رمز QR =====
const siteBase = () => (A.data.settings?.siteUrl || CONFIG.siteUrl || (location.origin + location.pathname)).replace(/#.*$/, '');
function qrSvg(text) {
  /* global qrcode */
  if (typeof qrcode === 'undefined') return '<p class="warn">مكتبة QR ما تحملت، حدّث الصفحة</p>';
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
}
function qr() {
  const c = branch(), P = $('#panel'), car = A.qrKind === 'car', pg = A.qrKind === 'pager';
  const url = pg ? siteBase() + 'p/' + c.slug + '/' : siteBase() + '#' + c.slug + (car ? '/car' : '');
  applyTheme(c.theme);
  P.innerHTML = `<h2>رمز QR</h2><p class="lead">كود الكاشير يفتح المنيو بس. كود الباب يفتح المنيو ومعه الطلب من السيارة. كود البيجر يعطي الزبون رقم ويرن جواله لما يجهز طلبه.</p>${branchPicker()}
  <div class="seg" style="margin-top:10px"><button class="btn sm ${car || pg ? '' : 'pri'}" data-k="menu">كود الكاشير (المنيو)</button><button class="btn sm ${car ? 'pri' : ''}" data-k="car">كود الباب (اطلب وأنت بسيارتك)</button><button class="btn sm ${pg ? 'pri' : ''}" data-k="pager">كود البيجر</button></div>
  ${car && !c.carOrders ? '<p class="warn" style="margin-top:10px">الطلب من السيارة مطفي في هذا الفرع. شغّله من «بيانات الفروع»، وإلا الكود يفتح المنيو بدون طلب.</p>' : ''}
  ${pg && !c.pager ? '<p class="warn" style="margin-top:10px">البيجر مطفي في هذا الفرع. شغّله من «بيانات الفروع»، وإلا الزبون يشوف إن البيجر مو شغّال.</p>' : ''}
  <div class="box" style="margin:14px 0 16px"><label class="fld"><span>رابط الموقع</span><input id="base" dir="ltr" value="${esc(siteBase())}"></label>
    <p class="muted" style="margin:0;font-size:14px">هذا الرابط اللي داخل الرمز. لو غيرته، الرموز المطبوعة ما تفتح المنيو.</p>
    <p style="margin:0" dir="ltr" class="num">${esc(url)}</p></div>
  <div class="qrbox">
    <div class="stand" id="stand"><div class="mark">${esc(c.logoText || tr(c.name, 'en'))}</div><div class="q">${qrSvg(url)}</div><div>${pg ? '<b>صوّر الكود وجوالك يرن لما يجهز طلبك</b><br><small>Scan, and your phone rings when your order is ready</small>' : car ? '<b>اطلب وأنت بسيارتك</b><br><small>امسح الكود، ونجيب طلبك لسيارتك · Order from your car</small>' : '<b>امسح الكود وتصفح المنيو</b><br><small>Scan to view our menu</small>'}</div><small>${esc(tr(c.name, 'ar'))} · ${esc(tr(c.city, 'ar'))}</small></div>
    <div class="box" id="dlbox"><h3>التحميل والطباعة</h3>
      <button class="btn" id="cp">${icon('copy')}نسخ الرابط</button>
      <button class="btn" id="png">${icon('qr')}تحميل الرمز PNG</button>
      <button class="btn" id="svg">${icon('qr')}تحميل الرمز SVG للمطبعة</button>
      <button class="btn pri" id="pr">طباعة الستاند A5</button>
      <p class="muted" style="margin:0;font-size:14px">في نسخة المعاينة التحميل والطباعة ممكن ما يشتغلون، وفي الموقع الحقيقي يشتغلون.</p></div></div>`;
  bindPicker(qr);
  P.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { A.qrKind = b.dataset.k; qr(); });
  $('#base').onchange = e => { A.data.settings = { ...(A.data.settings || {}), siteUrl: e.target.value.trim() }; persist('انحفظ الرابط'); qr(); };
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('انتسخ الرابط'); } catch (e) { toast(url); } };
  const dl = (href, name) => { const a = document.createElement('a'); a.href = href; a.download = name; document.body.append(a); a.click(); a.remove(); };
  $('#svg').onclick = () => { const s = $('#stand .q svg')?.outerHTML; if (s) dl(URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })), `qr-${c.slug}${car ? '-car' : pg ? '-pager' : ''}.svg`); };
  $('#png').onclick = () => {
    if (typeof qrcode === 'undefined') return;
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    const n = q.getModuleCount(), cell = 24, pad = cell * 4, cv = document.createElement('canvas');
    cv.width = cv.height = n * cell + pad * 2;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(pad + k * cell, pad + r * cell, cell, cell);
    dl(cv.toDataURL('image/png'), `qr-${c.slug}${car ? '-car' : pg ? '-pager' : ''}.png`);
  };
  $('#pr').onclick = () => { try { window.print(); } catch (e) { toast('الطباعة تشتغل في الموقع الحقيقي'); } };
  // تصميم الفرع الجاهز A4 (ملف PDF في مجلد qr) يطلع زر له لو موجود
  const a4 = car ? `qr/${c.slug}-car-a3.pdf` : pg ? `qr/${c.slug}-pager-a5.pdf` : `qr/${c.slug}-a4.pdf`;
  fetch(a4, { method: 'HEAD', cache: 'no-store' }).then(r => {
    if (!r.ok || !$('#dlbox') || branch() !== c) return;
    $('#pr').classList.remove('pri');
    $('#dlbox h3').insertAdjacentHTML('afterend', `<a class="btn pri" href="${a4}" target="_blank" rel="noopener">${icon('qr')}تصميم ${car ? 'A3' : pg ? 'A5' : 'A4'} للطباعة</a>`);
  }).catch(() => {});
}

// ===== يحتاج مراجعة =====
function review() {
  const P = $('#panel');
  const list = C().items.map(it => ({ it, n: issues(it) })).filter(x => x.n.length).sort((a, b) => onAny(b.it) - onAny(a.it));
  P.innerHTML = `<h2>يحتاج مراجعة</h2><p class="lead">الأصناف اللي ناقصها شي. الظاهرة للزبون فوق. السعرات ومسببات الحساسية مطلوبة من هيئة الغذاء والدواء.</p>
    <div class="list">${list.map(({ it, n }) => `<div class="rv"><div><b>${esc(tr(it.name, 'ar'))}</b> <small class="muted">${BR().filter(b => av(it, b.id).on).map(b => tr(b.name, 'ar')).join(' و') || 'مخفي من الكل'}</small><ul>${n.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <button class="btn sm" data-edit="${esc(it.id)}">${icon('edit')}تعديل</button></div>`).join('') || '<p class="empty">كل الأصناف مكتملة</p>'}</div>`;
  P.onclick = e => { const b = e.target.closest('[data-edit]'); if (b) editItem(b.dataset.edit); };
  P.onchange = null;
}

// ===== فرع جديد والنسخ الاحتياطي =====
function more() {
  const P = $('#panel');
  P.innerHTML = `<h2>فرع جديد والنسخ الاحتياطي</h2><p class="lead">الفرع الجديد يشوف نفس المنيو، وتختار من «الأصناف» وش يظهر فيه.</p>
  <form class="box" id="nf"><h3>فرع جديد</h3><div class="f2">
    <label class="fld"><span>الاسم بالعربي</span><input name="ar" required></label>
    <label class="fld"><span>الاسم بالإنجليزي</span><input name="en" dir="ltr" required></label>
    <label class="fld"><span>رابط المنيو (حروف إنجليزية)</span><input name="slug" dir="ltr" pattern="[a-z0-9\\-]+" required placeholder="dammam"></label>
    <label class="fld"><span>الأصناف الظاهرة فيه</span><select name="from"><option value="">ولا صنف (أختار بنفسي)</option>${BR().map(b => `<option value="${esc(b.id)}">نفس ${esc(tr(b.name, 'ar'))}</option>`).join('')}</select></label></div>
    <p style="margin:0"><button class="btn pri">${icon('plus')}إضافة الفرع</button></p></form>
  <div class="box" style="margin-top:16px"><h3>نسخة احتياطية</h3>
    <p class="muted" style="margin:0">انسخ النص واحفظه عندك. وإذا تبي ترجع نسخة قديمة الصقها واضغط استيراد.</p>
    <label class="fld"><span>بيانات المنيو</span><textarea id="bk" dir="ltr" style="min-height:140px"></textarea></label>
    <div class="checks"><button class="btn" id="exp">${icon('copy')}نسخ البيانات</button><button class="btn" id="imp">استيراد</button>
    ${A.db.mode === 'demo' ? '<button class="btn danger" id="rst">إرجاع بيانات المعاينة الأصلية</button>' : ''}</div></div>`;
  $('#nf').onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target), slug = fd.get('slug').trim().toLowerCase(), from = fd.get('from');
    if (!/^[a-z0-9-]+$/.test(slug) || slug === 'admin' || BR().some(b => b.slug === slug || b.id === slug)) return toast('الرابط مستخدم أو غلط');
    BR().push({ id: slug, slug, active: true, name: { ar: fd.get('ar').trim(), en: fd.get('en').trim() }, tagline: { ar: '', en: '' }, city: { ar: '', en: '' },
      theme: clone(BR()[0].theme), cover: BR()[0].cover, logoText: fd.get('en').trim(), logo: null,
      contact: { phone: '', whatsapp: '', instagram: '', maps: '' }, hours: [{ days: { ar: 'يومياً', en: 'Daily' }, open: '', close: '' }], delivery: [] });
    C().items.forEach(it => { it.avail = it.avail || {}; it.avail[slug] = from ? { ...clone(av(it, from)), out: false } : { on: false, out: false }; });
    A.bid = slug; A.tab = 'branch'; persist('انضاف الفرع'); frame();
  };
  $('#exp').onclick = async () => { const s = JSON.stringify(A.data); $('#bk').value = s; try { await navigator.clipboard.writeText(s); toast('انتسخت البيانات'); } catch (e) { toast('انسخ النص من المربع'); } };
  $('#imp').onclick = () => {
    try { const d = JSON.parse($('#bk').value); if (d.version !== 2 || !d.catalog || !Array.isArray(d.branches)) throw 0; A.data = d; A.bid = d.branches[0].id; persist('رجعت النسخة'); frame(); }
    catch (e) { toast('النص مو صحيح'); }
  };
  $('#rst') && ($('#rst').onclick = async () => { await A.db.reset(); A.data = await A.db.load(); A.bid = BR()[0].id; toast('رجعت البيانات الأصلية'); frame(); });
}
