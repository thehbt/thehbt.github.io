// شاشة استقبال الطلبات في المقهى (#orders): تفتح على التابلت، وتسمع للطلبات الجديدة لحظة وصولها
// عربي وإنجليزي: لغة الشاشة يختارها الكاشير، والطلب يتعرض بلغته مهما كانت لغة الزبون
import { esc, tr, money, icon, toast, applyTheme } from './util.js';
import { fbFull, fbAuth, googleSignIn, currentUser, riyadhDay, staffSignIn, staffName } from './fb.js';
import { store } from './store.js';
import { loadWithUpdates } from './updates.js';
import { CONFIG } from './config.js';

const T = {
  ar: {
    title: 'طلبات السيارات', loading: 'جاري التحميل…', switchTo: 'English',
    loginHint: 'ادخل باسم المستخدم وكلمة السر اللي سواها المدير لهذا الجهاز.', user: 'اسم المستخدم', pass: 'كلمة السر',
    enter: 'دخول', entering: 'جاري الدخول…', google: 'دخول المدير بحساب Google', signoutCur: 'تسجيل خروج من الحساب الحالي',
    tooMany: 'محاولات كثيرة، انتظر دقايق وجرب مرة ثانية', noNet: 'ما فيه إنترنت، تأكد من الاتصال', wrong: 'اسم المستخدم أو كلمة السر غلط',
    gFail: 'ما قدرت أسجل الدخول، جرب مرة ثانية',
    noAccess: w => `الحساب «${w}» ما له صلاحية على الطلبات. المدير يضيف الحسابات من لوحة التحكم، صفحة «بيانات الفروع».`,
    branch: 'الفرع', test: 'تجربة الصوت', out: 'خروج',
    col: { new: 'جديد', preparing: 'يتجهز', ready: 'طالع للسيارة' }, doneToday: 'سلّمناها اليوم', none: 'ما فيه',
    startT: 'جاهز تستقبل الطلبات؟', startP: 'اضغط الزر عشان يشتغل صوت التنبيه وتبقى الشاشة صاحية. بيطلع صوت تجربة.',
    tips: ['ارفع صوت التابلت للأخير', 'خل الشاحن موصول', 'خل الصفحة مفتوحة طول الدوام'], go: 'ابدأ استقبال الطلبات',
    outQ: 'تطلع من الحساب؟ الطلبات الجديدة ما بتوصل لهذا الجهاز لين تدخل مرة ثانية.',
    blocked: 'المتصفح منع الصوت، اضغط الزر مرة ثانية', newOrder: 'طلب سيارة جديد',
    noPerm: 'هذا الحساب ما له صلاحية على طلبات هذا الفرع', lost: 'انقطع الاتصال، الشاشة بتحاول ترجع بروحها',
    pause: 'إيقاف استقبال الطلبات', resume: 'تشغيل استقبال الطلبات',
    pauseQ: 'توقف استقبال طلبات السيارات؟ الزبون بيشوف رسالة إن الطلب متوقف.', cantChange: 'ما قدرت أغيّر، تأكد من الإنترنت',
    plate: 'لوحة', now: 'الحين', ago: m => `قبل <span class="num">${m}</span> د`, pay: 'الدفع عند الاستلام',
    cancel: 'إلغاء', cancelled: 'ملغي', delivered: 'تم التسليم', cancelQ: 'تلغي هذا الطلب؟', notSaved: 'ما انحفظ، تأكد من الإنترنت',
    btn: { new: 'قبول وتجهيز', preparing: 'جاهز، طالع للسيارة', ready: 'تم التسليم' }, sep: '، ',
    tabs: { car: 'طلبات السيارات', pager: 'البيجر' }, last: 'آخر رقم', lastHint: 'اكتبه على الفاتورة', lastNone: 'ما أحد صوّر الكود للحين',
    pcol: { wait: 'يتجهز', ready: 'جاهز، ننتظر الزبون' }, pdone: 'استلموها اليوم', pbtn: { wait: 'جاهز، رن جواله', ready: 'استلم' },
    again: 'رن مرة ثانية', rang: n => n === 2 ? 'رن مرتين' : n <= 10 ? `رن <span class="num">${n}</span> مرات` : `رن <span class="num">${n}</span> مرة`, pcancelQ: n => `تلغي الرقم ${n}؟`, picked: 'استلم',
    phelp: 'الزبون يصوّر كود البيجر عند الكاشير ويطلع له رقم هنا مع صوت. اكتب الرقم على الفاتورة، ولما يجهز الطلب اضغط «جاهز» ويرن جواله.',
    newPager: 'رقم بيجر جديد',
    al: { none: 'ما شغّل التنبيه للحين', on: '🔔 التنبيه شغّال', lost: '📵 التنبيه ما يوصله', ring: '🔔 جواله يرن', call: '📢 ناده بصوت', wa: '💬 أرسل له واتساب', hasWa: '💬 رقمه محفوظ' },
    waBtn: 'واتساب', waMode: 'فتح الواتساب في هذا الجهاز:', waApp: 'تطبيق واتساب', waWeb: 'واتساب ويب',
    waMsg: (n, cafe) => `مرحبا 👋 طلبك رقم ${n} جاهز في ${cafe}، تفضل استلمه من الكاونتر.`
  },
  en: {
    title: 'Car orders', loading: 'Loading…', switchTo: 'عربي',
    loginHint: 'Sign in with the username and password the manager created for this device.', user: 'Username', pass: 'Password',
    enter: 'Sign in', entering: 'Signing in…', google: 'Manager sign-in with Google', signoutCur: 'Sign out of the current account',
    tooMany: 'Too many attempts. Wait a few minutes and try again', noNet: 'No internet connection', wrong: 'Wrong username or password',
    gFail: "Couldn't sign in, please try again",
    noAccess: w => `The account “${w}” has no access to orders. The manager adds accounts from the admin panel, on the Branch details page.`,
    branch: 'Branch', test: 'Test sound', out: 'Sign out',
    col: { new: 'New', preparing: 'Preparing', ready: 'Out to the car' }, doneToday: 'Completed today', none: 'None',
    startT: 'Ready to take orders?', startP: 'Tap the button to turn on the alert sound and keep the screen awake. A test sound will play.',
    tips: ['Turn the tablet volume all the way up', 'Keep the charger plugged in', 'Keep this page open during the shift'], go: 'Start taking orders',
    outQ: "Sign out? New orders won't reach this device until you sign in again.",
    blocked: 'The browser blocked the sound. Tap the button again', newOrder: 'New car order',
    noPerm: "This account has no access to this branch's orders", lost: 'Connection lost. The screen will reconnect by itself',
    pause: 'Pause orders', resume: 'Resume orders',
    pauseQ: 'Pause car orders? Customers will see that ordering is paused.', cantChange: "Couldn't change it. Check the internet",
    plate: 'Plate', now: 'just now', ago: m => `<span class="num">${m}</span> min ago`, pay: 'Pay on delivery',
    cancel: 'Cancel', cancelled: 'Cancelled', delivered: 'Delivered', cancelQ: 'Cancel this order?', notSaved: "Didn't save. Check the internet",
    btn: { new: 'Accept & prepare', preparing: 'Ready, take to car', ready: 'Delivered' }, sep: ', ',
    tabs: { car: 'Car orders', pager: 'Pager' }, last: 'Latest number', lastHint: 'Write it on the receipt', lastNone: 'No one has scanned the code yet',
    pcol: { wait: 'Preparing', ready: 'Ready, waiting for pickup' }, pdone: 'Picked up today', pbtn: { wait: 'Ready, ring phone', ready: 'Picked up' },
    again: 'Ring again', rang: n => `Rang <span class="num">${n}</span> times`, pcancelQ: n => `Cancel number ${n}?`, picked: 'Picked up',
    phelp: 'The customer scans the pager code at the counter and their number shows up here with a sound. Write it on the receipt, and tap “Ready” when the order is done to ring their phone.',
    newPager: 'New pager number',
    al: { none: "Alert not turned on yet", on: '🔔 Alert is on', lost: "📵 Alert isn't reaching them", ring: '🔔 Their phone is ringing', call: '📢 Call the number out loud', wa: '💬 Send them a WhatsApp', hasWa: '💬 Number saved' },
    waBtn: 'WhatsApp', waMode: 'Open WhatsApp on this device with:', waApp: 'WhatsApp app', waWeb: 'WhatsApp Web',
    waMsg: (n, cafe) => `مرحبا 👋 طلبك رقم ${n} جاهز في ${cafe}، تفضل استلمه من الكاونتر.`
  }
};
const NEXT = { new: 'preparing', preparing: 'ready', ready: 'done' };

let R = {}, bound = false, LANG = 'ar';
try { LANG = localStorage.getItem('qrmenu-orders-lang') === 'en' ? 'en' : 'ar'; } catch (e) { }
const t = () => T[LANG];
const stop = () => { R.unsub?.(); R.unsubStatus?.(); R.unsubPager?.(); R.unsubPhones?.(); clearInterval(R.tick); R.unsub = R.unsubStatus = R.unsubPager = R.unsubPhones = null; if (AL) { AL.loop = false; AL.pause(); } };
const $ = s => R.app.querySelector(s);
function setDoc() { document.documentElement.dir = LANG === 'en' ? 'ltr' : 'rtl'; document.documentElement.lang = LANG; }
function switchLang() {
  LANG = LANG === 'en' ? 'ar' : 'en';
  try { localStorage.setItem('qrmenu-orders-lang', LANG); } catch (e) { }
  setDoc();
  if (R.b) { frame(); } else login(R.err || '');
}

export async function showOrders(app) {
  stop();
  if (!bound) { bound = true; addEventListener('hashchange', () => { if (location.hash !== '#orders') stop(); }); }
  R = { app, started: R.started || false, seen: new Set(), orders: [], pagers: [], phones: {} };
  setDoc();
  document.title = t().title;
  app.innerHTML = `<p class="boot">${t().loading}</p>`;
  const u = await currentUser();
  if (!u) return login();
  R.user = u;
  const email = (u.email || '').toLowerCase();
  R.who = staffName(email) || email;
  const admin = !!u.emailVerified && (CONFIG.admins || []).map(e => e.toLowerCase()).includes(email);
  const db = await store();
  let data;
  try { data = (await loadWithUpdates(db)).data; } catch (e) { data = await db.load(); }
  R.dict = dictionary(data);
  // فروع الحساب: المدير يشوف الكل، وحساب الجهاز يشوف الفروع اللي أضافه لها المدير
  let mine = [];
  if (!admin) {
    try {
      const { F, db: fdb } = await fbFull();
      const s = await F.getDoc(F.doc(fdb, 'staff', u.uid));
      if (s.exists()) mine = s.data().branches || [];
      if (!mine.length && u.emailVerified) {
        const c = await F.getDoc(F.doc(fdb, 'config', 'staff'));
        if (c.exists()) mine = Object.keys(c.data()).filter(k => (c.data()[k] || []).map(x => String(x).toLowerCase()).includes(email));
      }
    } catch (e) { console.warn('staff', e); }
  }
  R.branches = (data.branches || []).filter(b => admin || mine.includes(b.id));
  if (!R.branches.length) return login('noAccess');
  let saved = null; try { saved = localStorage.getItem('qrmenu-orders-branch'); } catch (e) { }
  R.b = R.branches.find(b => b.id === saved) || R.branches[0];
  frame();
}

function login(err = '') {
  applyTheme({});
  R.err = err;
  const x = t(), msg = err === 'noAccess' ? x.noAccess(R.who) : (err && x[err]) || err;
  R.app.innerHTML = `<div class="adm"><div class="login">
    <div class="olang"><button class="btn sm" id="lng">${x.switchTo}</button></div>
    <h1>${x.title}</h1>
    <p class="muted">${x.loginHint}</p>
    ${msg ? `<p class="warn" id="lerr">${esc(msg)}</p>` : '<p class="warn" id="lerr" hidden></p>'}
    ${R.user ? `<button class="btn" id="gout">${x.signoutCur}</button>` : `
    <form class="form" id="lf">
      <label class="fld"><span>${x.user}</span><input name="u" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
      <label class="fld"><span>${x.pass}</span><input name="p" type="password" dir="ltr" autocomplete="current-password" required></label>
      <button class="btn pri" id="lgo">${x.enter}</button>
    </form>
    <button class="btn sm" id="gin">${x.google}</button>`}
  </div></div>`;
  $('#lng').onclick = switchLang;
  const fail = k => { R.err = k; const e = $('#lerr'); e.textContent = t()[k] || k; e.hidden = false; };
  const lf = $('#lf');
  if (lf) lf.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(lf), b = $('#lgo');
    b.disabled = true; b.textContent = t().entering;
    try { await staffSignIn(fd.get('u'), String(fd.get('p') || '')); showOrders(R.app); }
    catch (er) {
      b.disabled = false; b.textContent = t().enter;
      fail(/too-many-requests/.test(er.code || '') ? 'tooMany' : /network/.test(er.code || '') ? 'noNet' : 'wrong');
    }
  };
  const gin = $('#gin');
  if (gin) gin.onclick = async () => {
    try { const u = await googleSignIn(); if (u) showOrders(R.app); }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code || '')) fail('gFail'); }
  };
  const o = $('#gout'); if (o) o.onclick = async () => { const { A, auth } = await fbAuth(); await A.signOut(auth); R.user = null; login(); };
}

// الشاشة فيها قسمين: طلبات السيارات والبيجر، حسب المشغّل في الفرع
const modes = () => { const m = []; if (R.b.carOrders || !R.b.pager) m.push('car'); if (R.b.pager) m.push('pager'); return m; };
function frame() {
  applyTheme(R.b.theme);
  const x = t(), ms = modes();
  let saved = null; try { saved = localStorage.getItem('qrmenu-orders-mode'); } catch (e) { }
  R.mode = ms.includes(R.mode) ? R.mode : ms.includes(saved) ? saved : ms[0];
  document.title = x.tabs[R.mode];
  R.app.innerHTML = `<div class="adm ord">
    <div class="atop"><div class="wrap">
      <h1>${ms.length > 1 ? esc(tr(R.b.name, LANG)) : `${x.tabs[R.mode]} · ${esc(tr(R.b.name, LANG))}`}</h1>
      ${ms.length > 1 ? `<div class="otabs" role="tablist">${ms.map(m => `<button role="tab" class="btn sm${m === R.mode ? ' pri' : ''}" data-mode="${m}" aria-selected="${m === R.mode}">${x.tabs[m]} <span class="num otc" id="tc-${m}"></span></button>`).join('')}</div>` : ''}
      <span class="muted" dir="ltr" style="font-size:14px">${esc(R.who || '')}</span>
      ${R.branches.length > 1 ? `<select id="bsel" aria-label="${x.branch}">${R.branches.map(b => `<option value="${esc(b.id)}" ${b.id === R.b.id ? 'selected' : ''}>${esc(tr(b.name, LANG))}</option>`).join('')}</select>` : ''}
      <button class="btn sm" id="lng">${x.switchTo}</button>
      <button class="btn sm" id="tst">${x.test}</button>
      <button class="btn sm" id="tgl" ${R.mode === 'pager' ? 'hidden' : ''}>…</button>
      <button class="btn sm" id="out">${x.out}</button>
    </div></div>
    <div class="wrap"><p class="warn" id="net" hidden></p></div>
    <div id="v-car" ${R.mode === 'car' ? '' : 'hidden'}>
    <main class="wrap ocols">
      ${['new', 'preparing', 'ready'].map(s => `<section><h2>${x.col[s]} <span class="num" id="n-${s}">0</span></h2><div id="c-${s}"></div></section>`).join('')}
    </main>
    <div class="wrap"><details class="odone"><summary>${x.doneToday} <span class="num" id="n-done">0</span></summary><div id="c-done"></div></details></div>
    </div>
    ${R.b.pager ? `<div id="v-pager" class="wrap pgr" ${R.mode === 'pager' ? '' : 'hidden'}>
      <div class="pglast" id="plast"></div>
      <div class="pgcols">${['wait', 'ready'].map(s => `<section><h2>${x.pcol[s]} <span class="num" id="pn-${s}">0</span></h2><div class="pgrid" id="pc-${s}"></div></section>`).join('')}</div>
      <details class="odone"><summary>${x.pdone} <span class="num" id="pn-done">0</span></summary><div class="pgrid" id="pc-done"></div></details>
      <p class="muted" style="font-size:14px">${x.phelp}</p>
      <div class="waopt" id="waopt"></div>
    </div>` : ''}
    ${R.started ? '' : `<div class="ostart"><div><h2>${x.startT}</h2><p>${x.startP}</p>
      <ul>${x.tips.map(s => `<li>${s}</li>`).join('')}</ul>
      <button class="btn pri" id="go">${x.go}</button></div></div>`}
  </div>`;
  const bs = $('#bsel'); if (bs) bs.onchange = () => { R.b = R.branches.find(b => b.id === bs.value); try { localStorage.setItem('qrmenu-orders-branch', R.b.id); } catch (e) { } frame(); };
  $('#lng').onclick = switchLang;
  $('#out').onclick = async () => { if (!confirm(t().outQ)) return; stop(); const { A, auth } = await fbAuth(); await A.signOut(auth); R.user = null; R.b = null; showOrders(R.app); };
  const go = $('#go'); if (go) go.onclick = start;
  $('#tst').onclick = () => { if (!R.started) return start(); test(); };
  R.app.querySelector('.ocols').onclick = act;
  R.app.querySelector('.odone').onclick = act;
  R.app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { R.mode = b.dataset.mode; try { localStorage.setItem('qrmenu-orders-mode', R.mode); } catch (e) { } frame(); });
  const vp = $('#v-pager'); if (vp) vp.onclick = actPager;
  listen();
}

// الصوت والشاشة الصاحية والإشعارات تحتاج ضغطة من الموظف أول مرة
async function start() {
  R.started = true;
  alarm(); await test();
  await wake();
  if (!R.visBound) { R.visBound = true; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); }); }
  try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); } catch (e) { }
  $('.ostart')?.remove();
  ring();
}
async function wake() { try { if ('wakeLock' in navigator && !(R.lock && !R.lock.released)) R.lock = await navigator.wakeLock.request('screen'); } catch (e) { } }

// صوت التنبيه: ملف إنذار عالي، يتكرر بدون توقف لين يقبلون كل الطلبات الجديدة
let AL = null;
function alarm() {
  if (!AL) { AL = new Audio('snd/alarm.mp3'); AL.preload = 'auto'; AL.volume = 1; AL.onended = () => ring(); }
  return AL;
}
async function test() {
  const a = alarm(); a.loop = false; a.currentTime = 0;
  try { await a.play(); } catch (e) { toast(t().blocked); }
}
function ring() {
  const a = alarm(), on = R.started && R.orders.some(o => o.status === 'new');
  if (on) { a.loop = true; if (a.paused) { a.currentTime = 0; a.play().catch(() => { }); } }
  else if (a.loop) { a.loop = false; a.pause(); a.currentTime = 0; }
}

async function listen() {
  stop();
  const { F, db } = await fbFull();
  R.day = riyadhDay();
  let first = true;
  const q = F.query(F.collection(db, 'orders'), F.where('branch', '==', R.b.id), F.where('day', '==', R.day));
  R.unsub = F.onSnapshot(q, snap => {
    net('');
    R.orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const fresh = R.orders.filter(o => o.status === 'new' && !R.seen.has(o.id));
    fresh.forEach(o => R.seen.add(o.id));
    if (!first && fresh.length) {
      try {
        if ('Notification' in window && Notification.permission === 'granted') fresh.forEach(o => new Notification(t().newOrder + ' #' + o.num, { body: carText(o.car) + '\n' + (o.items || []).map(i => i.qty + '× ' + item(i).name).join(t().sep), tag: 'order-' + o.id, requireInteraction: true }));
      } catch (e) { }
    }
    first = false;
    ring();
    draw();
  }, e => { console.warn('orders', e); net(e.code === 'permission-denied' ? 'noPerm' : 'lost'); });
  R.unsubStatus = F.onSnapshot(F.doc(db, 'status', R.b.id), s => {
    R.open = !s.exists() || s.data().open !== false;
    paintToggle();
  }, () => { });
  if (R.b.pager) listenPager(F, db);
  // يحدّث الأوقات كل دقيقة، ويبدل اليوم بعد منتصف الليل
  R.tick = setInterval(() => { if (riyadhDay() !== R.day) listen(); else { draw(); drawPager(); } }, 60000);
}
function paintToggle() {
  const b = $('#tgl'); if (!b || R.open === undefined) return;
  b.textContent = R.open ? t().pause : t().resume;
  b.className = 'btn sm ' + (R.open ? 'danger' : 'pri');
  b.onclick = async () => {
    if (R.open && !confirm(t().pauseQ)) return;
    try { const { F, db } = await fbFull(); await F.setDoc(F.doc(db, 'status', R.b.id), { open: !R.open, at: F.serverTimestamp() }); }
    catch (e) { toast(t().cantChange); }
  };
}

function net(k) { const n = $('#net'); if (n) { n.hidden = !k; n.textContent = k ? t()[k] : ''; } }

// ===== ترجمة الطلب للغة الشاشة =====
const norm = s => String(s || '').normalize('NFKC').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
// أسماء الأصناف والأحجام والإضافات من المنيو نفسه، للطلبات اللي انحفظت بالعربي بس
function dictionary(data) {
  const d = new Map(), add = n => { if (n?.ar && n?.en) d.set(norm(n.ar), n.en); };
  const C = data.catalog || {};
  (C.items || []).forEach(i => { add(i.name); (i.sizes || []).forEach(s => add(s.name)); });
  (C.groups || []).forEach(g => (g.options || []).forEach(o => add(o.name)));
  return d;
}
const en = s => (s && R.dict?.get(norm(s))) || s;
function item(i) {
  if (LANG !== 'en') return { name: i.name, size: i.size, opts: i.opts || [] };
  return { name: i.en || en(i.name), size: i.sizeEn || en(i.size), opts: i.optsEn && i.optsEn.length ? i.optsEn : (i.opts || []).map(en) };
}
// اللوحة: الحروف العربية على لوحات السعودية ومقابلها الإنجليزي الرسمي (المرور)
const PLATE = { 'ا': 'A', 'أ': 'A', 'إ': 'A', 'آ': 'A', 'ب': 'B', 'ح': 'J', 'د': 'D', 'ر': 'R', 'س': 'S', 'ص': 'X', 'ط': 'T', 'ع': 'E', 'ق': 'G', 'ك': 'K', 'ل': 'L', 'م': 'Z', 'ن': 'N', 'ه': 'H', 'ة': 'H', 'و': 'U', 'ى': 'V', 'ي': 'V' };
const digits = s => String(s || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
// على اللوحة الحروف الإنجليزية مكتوبة بعكس ترتيب العربية (من اليسار لليمين)، والأرقام قبلها
const plateEn = p => {
  const s = digits(p).replace(/\u0640/g, ''), ar = [...s].filter(c => PLATE[c]);
  if (!ar.length) return s.trim();
  const nums = (s.match(/\d+/g) || []).join(''), rest = s.replace(/[\u0600-\u06FF\d\s]/g, '');
  return [nums, ar.map(c => PLATE[c]).reverse().join(' '), rest].filter(Boolean).join(' ');
};
// ألوان وأنواع السيارات الشائعة: الكلمة اللي ما نعرفها تبقى بالعربي بين قوسين
const WORDS = {
  'ابيض': 'White', 'بيضاء': 'White', 'بيضا': 'White', 'اسود': 'Black', 'سوداء': 'Black', 'سودا': 'Black', 'رمادي': 'Gray', 'رصاصي': 'Gray', 'فضي': 'Silver',
  'احمر': 'Red', 'حمراء': 'Red', 'حمرا': 'Red', 'ازرق': 'Blue', 'زرقاء': 'Blue', 'زرقا': 'Blue', 'كحلي': 'Navy', 'اخضر': 'Green', 'خضراء': 'Green', 'خضرا': 'Green',
  'بني': 'Brown', 'بيج': 'Beige', 'ذهبي': 'Gold', 'عنابي': 'Maroon', 'خمري': 'Maroon', 'برتقالي': 'Orange', 'اصفر': 'Yellow', 'صفراء': 'Yellow', 'صفرا': 'Yellow',
  'بنفسجي': 'Purple', 'شامبين': 'Champagne', 'شمباني': 'Champagne', 'لولوي': 'Pearl', 'لؤلؤي': 'Pearl', 'موديل': 'model', 'غامق': 'dark', 'فاتح': 'light',
  'تويوتا': 'Toyota', 'لكزس': 'Lexus', 'كامري': 'Camry', 'كورولا': 'Corolla', 'يارس': 'Yaris', 'لاندكروزر': 'Land Cruiser', 'برادو': 'Prado',
  'هايلكس': 'Hilux', 'هايلوكس': 'Hilux', 'فورتشنر': 'Fortuner', 'افالون': 'Avalon', 'هونداي': 'Hyundai', 'هيونداي': 'Hyundai', 'النترا': 'Elantra',
  'سوناتا': 'Sonata', 'اكسنت': 'Accent', 'توسان': 'Tucson', 'سنتافي': 'Santa Fe', 'سانتافي': 'Santa Fe', 'كريتا': 'Creta', 'ازيرا': 'Azera', 'كيا': 'Kia', 'سيراتو': 'Cerato',
  'سبورتاج': 'Sportage', 'سورينتو': 'Sorento', 'بيجاس': 'Pegas', 'كادينزا': 'Cadenza', 'نيسان': 'Nissan', 'باترول': 'Patrol', 'صني': 'Sunny', 'التيما': 'Altima',
  'ماكسيما': 'Maxima', 'شيفروليه': 'Chevrolet', 'شفروليه': 'Chevrolet', 'شفر': 'Chevrolet', 'تاهو': 'Tahoe', 'سوبربان': 'Suburban', 'كابرس': 'Caprice', 'ماليبو': 'Malibu',
  'جمس': 'GMC', 'يوكن': 'Yukon', 'سييرا': 'Sierra', 'فورد': 'Ford', 'اكسبلورر': 'Explorer', 'تورس': 'Taurus', 'اكسبدشن': 'Expedition', 'موستنج': 'Mustang', 'مازدا': 'Mazda',
  'هوندا': 'Honda', 'اكورد': 'Accord', 'سيفيك': 'Civic', 'مرسيدس': 'Mercedes', 'اودي': 'Audi', 'جيب': 'Jeep', 'رانجلر': 'Wrangler', 'شيري': 'Chery', 'جيلي': 'Geely',
  'هافال': 'Haval', 'شانجان': 'Changan', 'ميتسوبيشي': 'Mitsubishi', 'باجيرو': 'Pajero', 'سوزوكي': 'Suzuki', 'دودج': 'Dodge', 'رام': 'Ram', 'تشارجر': 'Charger',
  'كرايسلر': 'Chrysler', 'كاديلاك': 'Cadillac', 'اسكاليد': 'Escalade', 'لينكولن': 'Lincoln', 'انفنيتي': 'Infiniti', 'بورش': 'Porsche', 'تسلا': 'Tesla', 'لوسد': 'Lucid',
  'جينيسيس': 'Genesis', 'جنسس': 'Genesis', 'فولكس': 'Volkswagen', 'بيجو': 'Peugeot', 'رينو': 'Renault', 'سوبارو': 'Subaru', 'ايسوزو': 'Isuzu', 'جيتور': 'Jetour', 'تانك': 'Tank'
};
const PAIRS = [['بي ام دبليو', 'BMW'], ['جي ام سي', 'GMC'], ['لاند كروزر', 'Land Cruiser'], ['رنج روفر', 'Range Rover'], ['رينج روفر', 'Range Rover'], ['لاند روفر', 'Land Rover'], ['فولكس واجن', 'Volkswagen'], ['اكس تريل', 'X-Trail'], ['راف فور', 'RAV4'], ['بي ام', 'BMW'], ['ام جي', 'MG']];
function words(s) {
  if (!s || !/[\u0600-\u06FF]/.test(s)) return digits(s);
  let out = ' ' + norm(digits(s)) + ' ';
  for (const [k, v] of PAIRS) out = out.split(' ' + norm(k) + ' ').join(' ' + v + ' ');
  out = out.trim().split(' ').map(w => WORDS[w] || WORDS[w.replace(/^ال(?=..)/, '')] || w).join(' ');
  return /[\u0600-\u06FF]/.test(out) ? `${s}` : out;
}
const car = c => LANG !== 'en' ? { plate: c.plate, color: c.color, model: c.model, phone: c.phone }
  : { plate: c.plate && plateEn(c.plate), color: c.color && words(c.color), model: c.model && words(c.model), phone: c.phone && digits(c.phone) };
const carText = c0 => { const c = car(c0 || {}); return [c.plate && t().plate + ' ' + c.plate, c.color, c.model, c.phone].filter(Boolean).join(' · '); };

const ago = o => { const ms = o.at?.toMillis ? Date.now() - o.at.toMillis() : 0; const m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? t().now : t().ago(m); };

function cardHTML(o) {
  const x = t(), next = NEXT[o.status], c = car(o.car || {});
  return `<article class="ocard ${esc(o.status)}">
    <header><b class="num">#${esc(o.num)}</b><small>${ago(o)}</small></header>
    <div class="ocar">${c.plate ? `<span class="plate num" dir="${LANG === 'en' ? 'ltr' : 'rtl'}">${esc(c.plate)}</span>` : ''}${[c.color, c.model].filter(Boolean).map(v => `<span dir="auto">${esc(v)}</span>`).join('')}${c.phone ? `<a class="num" dir="ltr" href="tel:${esc(c.phone)}">${icon('phone')}${esc(c.phone)}</a>` : ''}</div>
    <ul>${(o.items || []).map(i0 => { const i = item(i0); return `<li><b class="num">${+i0.qty}×</b> ${esc(i.name)}${i.size ? ` <small>(${esc(i.size)})</small>` : ''}${i.opts.length ? `<small>${esc(i.opts.join(x.sep))}</small>` : ''}</li>`; }).join('')}</ul>
    ${o.note ? `<p class="onote" dir="auto">${esc(o.note)}${LANG === 'en' && /[\u0600-\u06FF]/.test(o.note) ? ` <a class="otr" dir="ltr" target="_blank" rel="noopener" href="https://translate.google.com/?sl=ar&tl=en&op=translate&text=${encodeURIComponent(o.note)}">Translate</a>` : ''}</p>` : ''}
    <footer><span>${money(o.total, LANG)} · ${x.pay}</span>
      ${next ? `<div class="obtns">${o.status !== 'ready' ? `<button class="btn sm danger" data-id="${esc(o.id)}" data-st="cancelled">${x.cancel}</button>` : ''}<button class="btn pri" data-id="${esc(o.id)}" data-st="${next}">${x.btn[o.status]}</button></div>` : `<small>${o.status === 'cancelled' ? x.cancelled : x.delivered}</small>`}
    </footer></article>`;
}

function draw() {
  if (!R.b) return;
  const by = st => R.orders.filter(o => st.includes(o.status)).sort((a, b) => (a.at?.toMillis?.() || 0) - (b.at?.toMillis?.() || 0));
  for (const st of ['new', 'preparing', 'ready']) {
    const list = by([st]), box = $('#c-' + st); if (!box) return;
    $('#n-' + st).textContent = list.length;
    box.innerHTML = list.length ? list.map(cardHTML).join('') : `<p class="muted">${t().none}</p>`;
  }
  const done = by(['done', 'cancelled']).reverse();
  $('#n-done').textContent = done.length;
  $('#c-done').innerHTML = done.map(cardHTML).join('');
  document.title = (R.orders.some(o => o.status === 'new') ? '🔔 ' : '') + t().tabs[R.mode || 'car'];
  const tc = $('#tc-car'); if (tc) { const n = R.orders.filter(o => o.status === 'new').length; tc.textContent = n ? '· ' + n : ''; }
}

async function act(e) {
  const b = e.target.closest('[data-st]'); if (!b) return;
  if (b.dataset.st === 'cancelled' && !confirm(t().cancelQ)) return;
  b.disabled = true;
  try {
    const { F, db } = await fbFull();
    await F.updateDoc(F.doc(db, 'orders', b.dataset.id), { status: b.dataset.st, statusAt: F.serverTimestamp() });
  } catch (x) { console.warn(x); toast(t().notSaved); b.disabled = false; }
}

// ===== البيجر =====
// الأرقام من 001 إلى 100: الزبون ياخذ الرقم لما يصوّر الكود، ويطلع هنا لحظتها
const pad3 = n => String(n).padStart(3, '0');
let DING = null;
function ding() { if (!R.started) return; if (!DING) { DING = new Audio('snd/ding.mp3'); DING.volume = 1; } DING.currentTime = 0; DING.play().catch(() => { }); }
function listenPager(F, db) {
  // أرقام اليوم وأمس (عشان اللي أخذ رقم قبل منتصف الليل). لو القاعدة طلبت فهرس، نكتفي باليوم
  const days = [riyadhDay(new Date(Date.now() - 86400000)), R.day];
  let first = true;
  const q = F.query(F.collection(db, 'pagers'), F.where('branch', '==', R.b.id), R.pOneDay ? F.where('day', '==', R.day) : F.where('day', 'in', days));
  R.unsubPhones?.();
  const qp = F.query(F.collection(db, 'pagerPhones'), F.where('branch', '==', R.b.id), R.pOneDay ? F.where('day', '==', R.day) : F.where('day', 'in', days));
  R.unsubPhones = F.onSnapshot(qp, snap => { R.phones = {}; snap.docs.forEach(d => { R.phones[d.id] = d.data().phone; }); drawPager(); }, e => console.warn('pagerPhones', e));
  R.unsubPager = F.onSnapshot(q, snap => {
    net('');
    const fresh = snap.docChanges().filter(c => c.type === 'added' && c.doc.data().status === 'wait');
    R.pagers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (!first && fresh.length) {
      R.flash = fresh[fresh.length - 1].doc.id;
      ding();
      try { if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') new Notification(t().newPager + ' ' + pad3(fresh[fresh.length - 1].doc.data().num), { tag: 'pager' }); } catch (e) { }
    }
    first = false;
    drawPager();
  }, e => {
    console.warn('pagers', e);
    if (e.code === 'failed-precondition' && !R.pOneDay) { R.pOneDay = true; R.unsubPhones?.(); return listenPager(F, db); }
    net(e.code === 'permission-denied' ? 'noPerm' : 'lost');
  });
}
const ms = v => v?.toMillis?.() || 0;
// حالة جوال الزبون: النبضة تجي كل 45 ثانية، ولو تأخرت أكثر من 100 ثانية يعني قفل سفاري أو الجوال طفى
const alertOk = p => { const seen = ms(p.seen); return !!seen && p.alert !== false && Date.now() - seen < 100000; };
function alertLine(p) {
  const x = t().al, ok = alertOk(p), wa = !!R.phones[p.id];
  if (p.status === 'ready') return ok ? `<span class="pal ok">${x.ring}</span>` : `<span class="pal bad">${wa ? x.wa : x.call}</span>`;
  if (p.status !== 'wait') return '';
  const extra = wa ? `<span class="pal">${x.hasWa}</span>` : '';
  return (!ms(p.seen) ? `<span class="pal">${x.none}</span>` : ok ? `<span class="pal ok">${x.on}</span>` : `<span class="pal bad">${x.lost}</span>`) + extra;
}
// يفتح واتساب على رقم الزبون برسالة جاهزة، والكاشير يضغط إرسال. لازم ينادى من داخل الضغطة نفسها
function openWA(p) {
  const ph = R.phones[p.id]; if (!ph) return false;
  const txt = encodeURIComponent(t().waMsg(pad3(p.num), tr(R.b.name, 'ar')) + '\n' + `Your order ${pad3(p.num)} is ready at ${tr(R.b.name, 'en')}. Please pick it up at the counter.`);
  let mode = 'app'; try { mode = localStorage.getItem('qrmenu-wa-mode') || 'app'; } catch (e) { }
  if (mode === 'web') window.open(`https://web.whatsapp.com/send?phone=${ph}&text=${txt}`, 'qrmenu-wa');
  else location.href = `whatsapp://send?phone=${ph}&text=${txt}`;
  return true;
}
function pcard(p) {
  const x = t(), age = ago(p);
  return `<article class="pgc ${esc(p.status)}${R.flash === p.id ? ' flash' : ''}">
    <b class="num pgn" dir="ltr">${pad3(p.num)}</b>
    <small>${age}${p.rings > 1 ? ' · ' + x.rang(p.rings) : ''}</small>
    ${alertLine(p)}
    ${p.status === 'wait' ? `<button class="btn pri" data-pid="${esc(p.id)}" data-pst="ready">${icon('bell')}${x.pbtn.wait}</button><button class="btn sm danger" data-pid="${esc(p.id)}" data-pst="cancelled" data-pnum="${pad3(p.num)}">${x.cancel}</button>`
      : p.status === 'ready' ? `<button class="btn pri" data-pid="${esc(p.id)}" data-pst="done">${x.pbtn.ready}</button><button class="btn sm" data-pid="${esc(p.id)}" data-pst="again">${x.again}</button>${R.phones[p.id] ? `<button class="btn sm wa" data-pid="${esc(p.id)}" data-pst="wa">💬 ${x.waBtn}</button>` : ''}`
      : `<small>${p.status === 'cancelled' ? x.cancelled : x.picked}</small>`}
  </article>`;
}
function drawPager() {
  if (!R.b?.pager || !$('#v-pager')) return;
  const x = t(), live = R.pagers.filter(p => Date.now() - ms(p.at) < 12 * 3600e3 || !ms(p.at));
  const by = sts => live.filter(p => sts.includes(p.status)).sort((a, b) => ms(a.at) - ms(b.at));
  for (const st of ['wait', 'ready']) {
    const list = by([st]);
    $('#pn-' + st).textContent = list.length;
    $('#pc-' + st).innerHTML = list.length ? list.map(pcard).join('') : `<p class="muted">${x.none}</p>`;
  }
  const done = by(['done', 'cancelled']).reverse();
  $('#pn-done').textContent = done.length;
  $('#pc-done').innerHTML = done.map(pcard).join('');
  const last = [...live].sort((a, b) => ms(b.at) - ms(a.at))[0];
  $('#plast').innerHTML = last ? `<small>${x.last}</small><b class="num" dir="ltr">${pad3(last.num)}</b><span>${x.lastHint} · ${ago(last)}</span>` : `<small>${x.last}</small><span>${x.lastNone}</span>`;
  $('#plast').classList.toggle('flash', !!last && R.flash === last.id && Date.now() - ms(last.at) < 60000);
  let mode = 'app'; try { mode = localStorage.getItem('qrmenu-wa-mode') || 'app'; } catch (e) { }
  const wo = $('#waopt'); if (wo) wo.innerHTML = `${x.waMode} ${['app', 'web'].map(k => `<button class="btn sm${mode === k ? ' pri' : ''}" data-wamode="${k}">${k === 'app' ? x.waApp : x.waWeb}</button>`).join('')}`;
  const tc = $('#tc-pager'); if (tc) { const n = by(['wait']).length; tc.textContent = n ? '· ' + n : ''; }
}
async function actPager(e) {
  const m = e.target.closest('[data-wamode]');
  if (m) { try { localStorage.setItem('qrmenu-wa-mode', m.dataset.wamode); } catch (x) { } return drawPager(); }
  const b = e.target.closest('[data-pst]'); if (!b) return;
  const st = b.dataset.pst, p = R.pagers.find(x => x.id === b.dataset.pid);
  if (st === 'wa') { if (p) openWA(p); return; }
  // جاهز والتنبيه ما يوصل للزبون: نفتح الواتساب على طول بنفس الضغطة
  if (st === 'ready' && p && !alertOk(p)) openWA(p);
  if (st === 'cancelled' && !confirm(t().pcancelQ(b.dataset.pnum))) return;
  b.disabled = true;
  try {
    const { F, db } = await fbFull();
    const ref = F.doc(db, 'pagers', b.dataset.pid);
    if (st === 'again' || st === 'ready') await F.updateDoc(ref, { status: 'ready', statusAt: F.serverTimestamp(), rings: F.increment(1) });
    else await F.updateDoc(ref, { status: st, statusAt: F.serverTimestamp() });
    if (st === 'again') setTimeout(() => { b.disabled = false; }, 1500);
  } catch (x) { console.warn(x); toast(t().notSaved); b.disabled = false; }
}
