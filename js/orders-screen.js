// شاشة استقبال الطلبات في المقهى (#orders): تفتح على التابلت، وتسمع للطلبات الجديدة لحظة وصولها
import { esc, tr, money, icon, toast, applyTheme } from './util.js';
import { fbFull, fbAuth, googleSignIn, currentUser, riyadhDay, staffSignIn, staffName } from './fb.js';
import { store } from './store.js';
import { CONFIG } from './config.js';

const ST = {
  new: { t: 'جديد', next: 'preparing', btn: 'قبول وتجهيز' },
  preparing: { t: 'يتجهز', next: 'ready', btn: 'جاهز، طالع للسيارة' },
  ready: { t: 'طالع للسيارة', next: 'done', btn: 'تم التسليم' }
};
let R = {}, bound = false;
const stop = () => { R.unsub?.(); R.unsubStatus?.(); clearInterval(R.tick); R.unsub = R.unsubStatus = null; if (AL) { AL.loop = false; AL.pause(); } };
const $ = s => R.app.querySelector(s);

export async function showOrders(app) {
  stop();
  if (!bound) { bound = true; addEventListener('hashchange', () => { if (location.hash !== '#orders') stop(); }); }
  R = { app, started: R.started || false, seen: new Set(), orders: [] };
  document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar';
  document.title = 'طلبات السيارات';
  app.innerHTML = '<p class="boot">جاري التحميل…</p>';
  const u = await currentUser();
  if (!u) return login();
  R.user = u;
  const email = (u.email || '').toLowerCase();
  R.who = staffName(email) || email;
  const admin = !!u.emailVerified && (CONFIG.admins || []).map(e => e.toLowerCase()).includes(email);
  const db = await store();
  const data = await db.load();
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
  if (!R.branches.length) return login(`الحساب «${R.who}» ما له صلاحية على الطلبات. المدير يضيف الحسابات من لوحة التحكم، صفحة «بيانات الفروع».`);
  let saved = null; try { saved = localStorage.getItem('qrmenu-orders-branch'); } catch (e) { }
  R.b = R.branches.find(b => b.id === saved) || R.branches[0];
  frame();
}

function login(err = '') {
  applyTheme({});
  R.app.innerHTML = `<div class="adm"><div class="login">
    <h1>طلبات السيارات</h1>
    <p class="muted">ادخل باسم المستخدم وكلمة السر اللي سواها المدير لهذا الجهاز.</p>
    ${err ? `<p class="warn" id="lerr">${esc(err)}</p>` : '<p class="warn" id="lerr" hidden></p>'}
    ${R.user ? '<button class="btn" id="gout">تسجيل خروج من الحساب الحالي</button>' : `
    <form class="form" id="lf">
      <label class="fld"><span>اسم المستخدم</span><input name="u" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
      <label class="fld"><span>كلمة السر</span><input name="p" type="password" dir="ltr" autocomplete="current-password" required></label>
      <button class="btn pri" id="lgo">دخول</button>
    </form>
    <button class="btn sm" id="gin">دخول المدير بحساب Google</button>`}
  </div></div>`;
  const fail = m => { const e = $('#lerr'); e.textContent = m; e.hidden = false; };
  const lf = $('#lf');
  if (lf) lf.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(lf), b = $('#lgo');
    b.disabled = true; b.textContent = 'جاري الدخول…';
    try { await staffSignIn(fd.get('u'), String(fd.get('p') || '')); showOrders(R.app); }
    catch (x) {
      b.disabled = false; b.textContent = 'دخول';
      fail(/too-many-requests/.test(x.code || '') ? 'محاولات كثيرة، انتظر دقايق وجرب مرة ثانية' : /network/.test(x.code || '') ? 'ما فيه إنترنت، تأكد من الاتصال' : 'اسم المستخدم أو كلمة السر غلط');
    }
  };
  const gin = $('#gin');
  if (gin) gin.onclick = async () => {
    try { const u = await googleSignIn(); if (u) showOrders(R.app); }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code || '')) fail('ما قدرت أسجل الدخول، جرب مرة ثانية'); }
  };
  const o = $('#gout'); if (o) o.onclick = async () => { const { A, auth } = await fbAuth(); await A.signOut(auth); R.user = null; login(); };
}

function frame() {
  applyTheme(R.b.theme);
  R.app.innerHTML = `<div class="adm ord">
    <div class="atop"><div class="wrap">
      <h1>طلبات السيارات · ${esc(tr(R.b.name, 'ar'))}</h1>
      <span class="muted" dir="ltr" style="font-size:14px">${esc(R.who || '')}</span>
      ${R.branches.length > 1 ? `<select id="bsel" aria-label="الفرع">${R.branches.map(b => `<option value="${esc(b.id)}" ${b.id === R.b.id ? 'selected' : ''}>${esc(tr(b.name, 'ar'))}</option>`).join('')}</select>` : ''}
      <button class="btn sm" id="tst">تجربة الصوت</button>
      <button class="btn sm" id="tgl">…</button>
      <button class="btn sm" id="out">خروج</button>
    </div></div>
    <div class="wrap"><p class="warn" id="net" hidden></p></div>
    <main class="wrap ocols">
      <section><h2>جديد <span class="num" id="n-new">0</span></h2><div id="c-new"></div></section>
      <section><h2>يتجهز <span class="num" id="n-preparing">0</span></h2><div id="c-preparing"></div></section>
      <section><h2>طالع للسيارة <span class="num" id="n-ready">0</span></h2><div id="c-ready"></div></section>
    </main>
    <div class="wrap"><details class="odone"><summary>سلّمناها اليوم <span class="num" id="n-done">0</span></summary><div id="c-done"></div></details></div>
    ${R.started ? '' : `<div class="ostart"><div><h2>جاهز تستقبل الطلبات؟</h2><p>اضغط الزر عشان يشتغل صوت التنبيه وتبقى الشاشة صاحية. بيطلع صوت تجربة.</p>
      <ul><li>ارفع صوت التابلت للأخير</li><li>خل الشاحن موصول</li><li>خل الصفحة مفتوحة طول الدوام</li></ul>
      <button class="btn pri" id="go">ابدأ استقبال الطلبات</button></div></div>`}
  </div>`;
  const bs = $('#bsel'); if (bs) bs.onchange = () => { R.b = R.branches.find(b => b.id === bs.value); try { localStorage.setItem('qrmenu-orders-branch', R.b.id); } catch (e) { } frame(); };
  $('#out').onclick = async () => { if (!confirm('تطلع من الحساب؟ الطلبات الجديدة ما بتوصل لهذا الجهاز لين تدخل مرة ثانية.')) return; stop(); const { A, auth } = await fbAuth(); await A.signOut(auth); R.user = null; showOrders(R.app); };
  const go = $('#go'); if (go) go.onclick = start;
  $('#tst').onclick = () => { if (!R.started) return start(); test(); };
  R.app.querySelector('.ocols').onclick = act;
  R.app.querySelector('.odone').onclick = act;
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
  try { await a.play(); } catch (e) { toast('المتصفح منع الصوت، اضغط الزر مرة ثانية'); }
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
        if ('Notification' in window && Notification.permission === 'granted') fresh.forEach(o => new Notification('طلب سيارة جديد #' + o.num, { body: carLine(o.car) + '\n' + (o.items || []).map(i => i.qty + '× ' + i.name).join('، '), tag: 'order-' + o.id, requireInteraction: true }));
      } catch (e) { }
    }
    first = false;
    ring();
    draw();
  }, e => { console.warn('orders', e); net(e.code === 'permission-denied' ? 'هذا الحساب ما له صلاحية على طلبات هذا الفرع' : 'انقطع الاتصال، الشاشة بتحاول ترجع بروحها'); });
  R.unsubStatus = F.onSnapshot(F.doc(db, 'status', R.b.id), s => {
    R.open = !s.exists() || s.data().open !== false;
    const b = $('#tgl'); if (!b) return;
    b.textContent = R.open ? 'إيقاف استقبال الطلبات' : 'تشغيل استقبال الطلبات';
    b.className = 'btn sm ' + (R.open ? 'danger' : 'pri');
    b.onclick = async () => {
      if (R.open && !confirm('توقف استقبال طلبات السيارات؟ الزبون بيشوف رسالة إن الطلب متوقف.')) return;
      try { await F.setDoc(F.doc(db, 'status', R.b.id), { open: !R.open, at: F.serverTimestamp() }); }
      catch (e) { toast('ما قدرت أغيّر، تأكد من الإنترنت'); }
    };
  }, () => { });
  // يرن كل 6 ثواني لين يقبلون الطلبات الجديدة، ويحدّث الأوقات كل دقيقة، ويبدل اليوم بعد منتصف الليل
  R.tick = setInterval(() => { if (riyadhDay() !== R.day) listen(); else draw(); }, 60000);
}

function net(msg) { const n = $('#net'); if (n) { n.hidden = !msg; n.textContent = msg; } }

const carLine = c => [c?.plate && 'لوحة ' + c.plate, c?.color, c?.model, c?.phone].filter(Boolean).join(' · ');
const ago = o => { const ms = o.at?.toMillis ? Date.now() - o.at.toMillis() : 0; const m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? 'الحين' : `قبل <span class="num">${m}</span> د`; };

function cardHTML(o) {
  const s = ST[o.status], c = o.car || {};
  return `<article class="ocard ${esc(o.status)}">
    <header><b class="num">#${esc(o.num)}</b><small>${ago(o)}</small></header>
    <div class="ocar">${c.plate ? `<span class="plate num">${esc(c.plate)}</span>` : ''}${[c.color, c.model].filter(Boolean).map(v => `<span>${esc(v)}</span>`).join('')}${c.phone ? `<a class="num" href="tel:${esc(c.phone)}">${icon('phone')}${esc(c.phone)}</a>` : ''}</div>
    <ul>${(o.items || []).map(i => `<li><b class="num">${+i.qty}×</b> ${esc(i.name)}${i.size ? ` <small>(${esc(i.size)})</small>` : ''}${i.opts?.length ? `<small>${esc(i.opts.join('، '))}</small>` : ''}</li>`).join('')}</ul>
    ${o.note ? `<p class="onote">${esc(o.note)}</p>` : ''}
    <footer><span>${money(o.total, 'ar')} · الدفع عند الاستلام</span>
      ${s ? `<div class="obtns">${o.status !== 'ready' ? `<button class="btn sm danger" data-id="${esc(o.id)}" data-st="cancelled">إلغاء</button>` : ''}<button class="btn pri" data-id="${esc(o.id)}" data-st="${s.next}">${s.btn}</button></div>` : `<small>${o.status === 'cancelled' ? 'ملغي' : 'تم التسليم'}</small>`}
    </footer></article>`;
}

function draw() {
  const by = st => R.orders.filter(o => st.includes(o.status)).sort((a, b) => (a.at?.toMillis?.() || 0) - (b.at?.toMillis?.() || 0));
  for (const st of ['new', 'preparing', 'ready']) {
    const list = by([st]), box = $('#c-' + st); if (!box) return;
    $('#n-' + st).textContent = list.length;
    box.innerHTML = list.length ? list.map(cardHTML).join('') : '<p class="muted">ما فيه</p>';
  }
  const done = by(['done', 'cancelled']).reverse();
  $('#n-done').textContent = done.length;
  $('#c-done').innerHTML = done.map(cardHTML).join('');
  document.title = (R.orders.some(o => o.status === 'new') ? '🔔 ' : '') + 'طلبات السيارات';
}

async function act(e) {
  const b = e.target.closest('[data-st]'); if (!b) return;
  if (b.dataset.st === 'cancelled' && !confirm('تلغي هذا الطلب؟')) return;
  b.disabled = true;
  try {
    const { F, db } = await fbFull();
    await F.updateDoc(F.doc(db, 'orders', b.dataset.id), { status: b.dataset.st, statusAt: F.serverTimestamp() });
  } catch (x) { console.warn(x); toast('ما انحفظ، تأكد من الإنترنت'); b.disabled = false; }
}
