// الطلب من السيارة (كود الباب): سلة الزبون، بيانات السيارة، إرسال الطلب، ومتابعة حالته
import { esc, tr, money, icon, toast, openState } from './util.js';
import { fbLite, riyadhDay } from './fb.js';

const L = {
  ar: {
    title: 'اطلب وأنت بسيارتك', sub: 'اختر أصنافك ونجيب طلبك لسيارتك عند الباب. الدفع عند الاستلام.',
    add: 'أضف للطلب', added: 'انضاف لطلبك', cart: 'طلبك', view: 'عرض الطلب', empty: 'طلبك فاضي، اختر من المنيو',
    car: 'وين نلقاك؟', carHint: 'يكفي واحد منها عشان نعرف سيارتك', plate: 'رقم اللوحة', phone: 'رقم الجوال', color: 'لون السيارة', model: 'نوع السيارة',
    note: 'ملاحظة على الطلب (اختياري)', pay: 'الدفع عند الاستلام بالشبكة أو كاش', send: 'أرسل الطلب', sending: 'جاري الإرسال…',
    needCar: 'اكتب رقم اللوحة أو الجوال أو لون السيارة أو نوعها', total: 'المجموع', closed: 'المقهى مغلق الحين، وما نستقبل طلبات',
    paused: 'استقبال الطلبات من السيارة متوقف الحين، تقدر تطلب من الكاشير', failed: 'ما وصل الطلب، تأكد من الإنترنت وجرب مرة ثانية',
    track: 'تابع طلبك', no: 'رقم طلبك', again: 'طلب جديد', close: 'إغلاق', remove: 'حذف', pick: 'اختر', more: 'رجوع للمنيو',
    st: { new: 'وصل طلبك للمقهى', preparing: 'طلبك يتجهز', ready: 'طلبك جاهز وطالع لسيارتك', done: 'تم التسليم، بالعافية', cancelled: 'انلغى الطلب، كلّم الكاشير' },
    steps: ['وصل', 'يتجهز', 'طالع لك', 'تم'], keep: 'خل الصفحة مفتوحة، والحالة تتحدث بروحها',
    rateT: 'وش رايك بطلبك؟', rateS: 'اضغط على النجوم وقيّمنا في قوقل ماب، رأيك يهمنا', rateBtn: 'قيّم طلبك', rated: 'شكراً لك! كمّل تقييمك في قوقل ماب', star: n => `${n} من 5`,
    pausedT: 'الطلب من السيارة متوقف مؤقتاً', pausedS: 'تقدر تطلب من الكاشير، أو ارجع بعد شوي', closedT: 'المقهى مقفل الحين', closedS: 'الطلب من السيارة يرجع مع فتح المقهى', stopped: 'الطلب متوقف'
  },
  en: {
    title: 'Order from your car', sub: 'Pick your items and we bring them to your car at the door. Pay on delivery.',
    add: 'Add to order', added: 'Added to your order', cart: 'Your order', view: 'View order', empty: 'Your order is empty, pick from the menu',
    car: 'How do we find you?', carHint: 'One of these is enough to spot your car', plate: 'Plate number', phone: 'Mobile number', color: 'Car colour', model: 'Car model',
    note: 'Note (optional)', pay: 'Pay on delivery by card or cash', send: 'Send order', sending: 'Sending…',
    needCar: 'Add your plate, mobile, car colour or model', total: 'Total', closed: 'We are closed now and not taking orders',
    paused: 'Car orders are paused right now, please order at the counter', failed: 'The order did not go through, check your connection and try again',
    track: 'Track your order', no: 'Your order number', again: 'New order', close: 'Close', remove: 'Remove', pick: 'Choose', more: 'Back to menu',
    st: { new: 'The café got your order', preparing: 'Your order is being prepared', ready: 'Your order is ready and on its way', done: 'Delivered, enjoy', cancelled: 'Order cancelled, please ask the cashier' },
    steps: ['Received', 'Preparing', 'On its way', 'Done'], keep: 'Keep this page open, the status updates by itself',
    rateT: 'How was your order?', rateS: 'Tap the stars to rate us on Google Maps. Your feedback matters', rateBtn: 'Rate your order', rated: 'Thank you! Finish your review on Google Maps', star: n => `${n} of 5`,
    pausedT: 'Car orders are paused', pausedS: 'Please order at the counter, or check back shortly', closedT: 'We are closed now', closedS: 'Car orders open again when we open', stopped: 'Orders paused'
  }
};
const STEP = { new: 0, preparing: 1, ready: 2, done: 3 };

let O = null; // { cafe, lang, lines }
const K = () => 'qrmenu-cart-' + O.cafe.id;
const KO = () => 'qrmenu-order-' + O.cafe.id;
const save = () => { try { localStorage.setItem(K(), JSON.stringify(O.lines)); } catch (e) { } };
const lastOrder = () => { try { return JSON.parse(localStorage.getItem(KO()) || 'null'); } catch (e) { return null; } };
const sum = () => O.lines.reduce((s, l) => s + l.unit * l.qty, 0);
const count = () => O.lines.reduce((s, l) => s + l.qty, 0);
const t = () => L[O.lang];

export function carStart(cafe, lang) {
  let lines = [];
  try { lines = JSON.parse(localStorage.getItem('qrmenu-cart-' + cafe.id) || '[]'); } catch (e) { }
  O = { cafe, lang, lines: Array.isArray(lines) ? lines : [] };
  let bar = document.getElementById('cartbar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'cartbar'; bar.className = 'cartbar'; document.body.append(bar); }
  bar.onclick = () => openCart();
  drawBar();
  checkStatus();
  clearInterval(poller); poller = setInterval(() => { if (!document.hidden) checkStatus(); }, 20000);
  if (!visBound) { visBound = true; document.addEventListener('visibilitychange', () => { if (!document.hidden && O) checkStatus(); }); }
}

export function carStop() { O = null; clearInterval(poller); document.getElementById('cartbar')?.remove(); }

// هل الطلب من السيارة شغال؟ يتوقف إذا الكاشير وقفه من التابلت أو المقهى مقفل
let poller = null, visBound = false;
const closedNow = () => { const st = openState(O.cafe.hours); return !!(st && !st.open); };
const blocked = () => (O.paused ? 'paused' : closedNow() ? 'closed' : '');
async function readPaused() {
  const { F, db } = await fbLite();
  const s = await F.getDoc(F.doc(db, 'status', O.cafe.id));
  return s.exists() && s.data().open === false;
}
async function checkStatus() {
  if (!O) return;
  const was = blocked();
  try { O.paused = await readPaused(); } catch (e) { return; }
  if (O && blocked() !== was) refresh();
}
// يحدّث الشريط والسلة إذا تغيرت الحالة
function refresh() {
  const ban = document.querySelector('.carban'); if (ban) { ban.outerHTML = carBanner(); bindBanner(document); }
  drawBar();
  const d = sheet();
  if (d?.open && d.querySelector('#carf')) openCart();
  else if (d?.open && d.querySelector('#addc') && blocked()) { const b = d.querySelector('#addc'); b.disabled = true; b.textContent = t().stopped; }
}
export const carLang = lang => { if (O) { O.lang = lang; drawBar(); } };
export const carText = () => (O ? t() : null);

// الشريط اللي فوق المنيو
export function carBanner() {
  if (!O) return '';
  const x = t(), o = lastOrder(), why = blocked();
  const live = o && Date.now() - o.at < 3 * 3600e3 && !['done', 'cancelled'].includes(o.status);
  const rate = o && O.cafe.reviewUrl && o.status === 'done' && Date.now() - o.at < 6 * 3600e3 && !isRated(o.id);
  const head = why === 'paused' ? [x.pausedT, x.pausedS] : why === 'closed' ? [x.closedT, x.closedS] : [x.title, x.sub];
  return `<section class="carban wrap${why ? ' off' : ''}"><div>${icon(why ? 'clock' : 'bag')}<div><b>${head[0]}</b><p>${head[1]}</p></div></div>
    ${live ? `<button class="btn sm pri" id="trackbtn">${x.track} <span class="num">#${esc(o.num)}</span></button>` : rate ? `<button class="btn sm pri" id="trackbtn">★ ${x.rateBtn}</button>` : ''}</section>`;
}
export function bindBanner(root) { const b = root.querySelector('#trackbtn'); if (b) b.onclick = () => openStatus(lastOrder()); }

function drawBar() {
  const bar = document.getElementById('cartbar'); if (!bar || !O) return;
  const n = count(), x = t();
  bar.hidden = !n;
  bar.innerHTML = `<button class="btn pri${blocked() ? ' off' : ''}"><span>${icon('bag')}${blocked() ? x.stopped : x.view} <span class="num cnt">${n}</span></span><span>${money(sum(), O.lang)}</span></button>`;
}

// زر «أضف للطلب» أسفل نافذة الصنف
export function addArea() {
  const x = t();
  return `<div class="addrow"><div class="qty" role="group"><button type="button" data-q="-1" aria-label="-">−</button><span class="num" id="aq">1</span><button type="button" data-q="1" aria-label="+">+</button></div>
    <button type="button" class="btn pri" id="addc" ${blocked() ? 'disabled' : ''}>${blocked() ? x.stopped : `${x.add} · <span id="addp"></span>`}</button></div>`;
}

export function addLine(line) {
  if (blocked()) return refresh();
  const key = [line.id, line.size?.ar || '', ...line.opts.map(o => o.ar).sort()].join('|');
  const ex = O.lines.find(l => l.key === key);
  if (ex) ex.qty = Math.min(ex.qty + line.qty, 30); else O.lines.push({ ...line, key });
  save(); drawBar(); toast(t().added);
}

const sheet = () => document.getElementById('sheet');

function lineHTML(l, i) {
  const lang = O.lang, extra = [l.size ? tr(l.size, lang) : '', ...l.opts.map(o => tr(o, lang))].filter(Boolean).join('، ');
  return `<div class="cline"><div><b>${esc(tr(l.name, lang))}</b>${extra ? `<small>${esc(extra)}</small>` : ''}<span class="price">${money(l.unit * l.qty, lang)}</span></div>
    <div class="qty"><button type="button" data-i="${i}" data-d="-1" aria-label="-">${l.qty > 1 ? '−' : icon('x')}</button><span class="num">${l.qty}</span><button type="button" data-i="${i}" data-d="1" aria-label="+">+</button></div></div>`;
}

export function openCart() {
  if (!O) return;
  const x = t(), lang = O.lang, d = sheet();
  let car = {};
  try { car = JSON.parse(localStorage.getItem('qrmenu-car') || '{}'); } catch (e) { }
  const prev = d.open && d.querySelector('#carf');
  if (prev) { const fd = new FormData(prev); car = { plate: fd.get('plate'), phone: fd.get('phone'), color: fd.get('color'), model: fd.get('model'), note: fd.get('note') }; }
  const f = (k, type = 'text', mode = '') => `<label class="fld"><span>${x[k]}</span><input name="${k}" type="${type}" ${mode} maxlength="40" value="${esc(car[k] || '')}" autocomplete="off"></label>`;
  d.innerHTML = `<div class="scroll"><div class="body">
    <div class="shead"><h2>${x.cart}</h2><button class="x" style="position:static;background:var(--line);color:var(--ink)" id="close" aria-label="${x.close}">${icon('x')}</button></div>
    ${blocked() ? `<div class="cstop">${icon('clock')}<div><b>${blocked() === 'paused' ? x.pausedT : x.closedT}</b><p>${blocked() === 'paused' ? x.pausedS : x.closedS}</p></div></div>` : ''}
    <div id="lines">${O.lines.length ? O.lines.map(lineHTML).join('') : `<p class="note">${x.empty}</p>`}</div>
    <form id="carf" class="form" novalidate>
      <div class="box"><h3>${x.car}</h3><p class="note">${x.carHint}</p>
        <div class="f2">${f('plate')}${f('phone', 'tel', 'inputmode="tel" dir="ltr"')}${f('color')}${f('model')}</div></div>
      <label class="fld"><span>${x.note}</span><textarea name="note" maxlength="300" rows="2">${esc(car.note || '')}</textarea></label>
      <p class="warn">${x.pay}</p>
    </form></div></div>
    <p class="cmsg" id="cmsg" role="alert" hidden></p>
    <div class="total"><div><small>${x.total}</small><br><b id="ctot">${money(sum(), lang)}</b></div><button class="btn pri" id="send" ${O.lines.length && !blocked() ? '' : 'disabled'}>${blocked() ? x.stopped : x.send}</button></div>`;
  d.querySelector('#close').onclick = () => d.close();
  d.onclick = e => { if (e.target === d) d.close(); };
  d.onchange = null;
  d.querySelector('#lines').onclick = e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const l = O.lines[+b.dataset.i]; l.qty += +b.dataset.d;
    if (l.qty < 1) O.lines.splice(+b.dataset.i, 1); else if (l.qty > 30) l.qty = 30;
    save(); drawBar();
    d.querySelector('#lines').innerHTML = O.lines.length ? O.lines.map(lineHTML).join('') : `<p class="note">${x.empty}</p>`;
    d.querySelector('#ctot').innerHTML = money(sum(), lang);
    d.querySelector('#send').disabled = !O.lines.length || !!blocked();
  };
  d.querySelector('#send').onclick = () => send(d);
  if (!d.open) { d.showModal(); d.querySelector('.scroll').scrollTop = 0; }
}

function cmsg(d, text) {
  const m = d.querySelector('#cmsg'); if (!m) return toast(text);
  m.textContent = text; m.hidden = !text;
  if (text) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

async function send(d) {
  const x = t(), btn = d.querySelector('#send');
  const fd = new FormData(d.querySelector('#carf')), g = k => String(fd.get(k) || '').trim().slice(0, 40);
  const car = { plate: g('plate'), phone: g('phone'), color: g('color'), model: g('model') };
  cmsg(d, '');
  if (!Object.values(car).some(Boolean)) { cmsg(d, x.needCar); d.querySelector('[name=plate]').focus(); return; }
  if (closedNow()) { refresh(); return; }
  btn.disabled = true; btn.textContent = x.sending;
  try {
    const { F, db } = await fbLite();
    O.paused = await readPaused().catch(() => O.paused);
    if (O.paused) { refresh(); return; }
    const order = {
      branch: O.cafe.id, day: riyadhDay(), num: 100 + Math.floor(Math.random() * 900),
      items: O.lines.map(l => ({ id: l.id, name: tr(l.name, 'ar'), en: tr(l.name, 'en'), size: l.size ? tr(l.size, 'ar') : '', sizeEn: l.size ? tr(l.size, 'en') : '', opts: l.opts.map(o => tr(o, 'ar')), optsEn: l.opts.map(o => tr(o, 'en')), qty: l.qty, price: l.unit })),
      total: sum(), car, note: String(fd.get('note') || '').trim().slice(0, 300), status: 'new', at: F.serverTimestamp()
    };
    const ref = await F.addDoc(F.collection(db, 'orders'), order);
    const rec = { id: ref.id, num: order.num, at: Date.now(), status: 'new' };
    try { localStorage.setItem(KO(), JSON.stringify(rec)); localStorage.setItem('qrmenu-car', JSON.stringify(car)); } catch (e) { }
    O.lines = []; save(); drawBar();
    openStatus(rec);
    const ban = document.querySelector('.carban'); if (ban) { ban.outerHTML = carBanner(); bindBanner(document); }
  } catch (e) {
    console.warn('order', e);
    cmsg(d, x.failed); btn.disabled = false; btn.textContent = x.send;
  }
}

// صفحة متابعة الطلب: تتحدث كل 8 ثواني وهي مفتوحة
let timer = null;
// التقييم بعد التسليم: أي نجمة تودّي لصفحة التقييم في قوقل ماب للفرع نفسه
const RK = id => 'qrmenu-rated-' + id;
const isRated = id => { try { return !!localStorage.getItem(RK(id)); } catch (e) { return false; } };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.84 5.76 6.36.92-4.6 4.49 1.09 6.33L12 17.31l-5.69 2.99 1.09-6.33-4.6-4.49 6.36-.92z"/></svg>';
function rateHTML(r) {
  const x = t(), url = O.cafe.reviewUrl;
  if (!url || r.status !== 'done') return '';
  const done = isRated(r.id);
  return `<div class="rate${done ? ' done' : ''}"><b>${done ? x.rated : x.rateT}</b>${done ? '' : `<p>${x.rateS}</p>`}
    <div class="stars">${[1, 2, 3, 4, 5].map(n => `<a class="star" href="${esc(url)}" target="_blank" rel="noopener" data-n="${n}" aria-label="${x.star(n)}">${STAR}</a>`).join('')}</div></div>`;
}
function bindRate(d, r) {
  const box = d.querySelector('.stars'); if (!box) return;
  const all = [...box.querySelectorAll('.star')];
  const fill = n => all.forEach(a => a.classList.toggle('on', +a.dataset.n <= n));
  all.forEach(a => {
    a.onmouseenter = () => fill(+a.dataset.n);
    a.onclick = () => {
      fill(+a.dataset.n);
      try { localStorage.setItem(RK(r.id), a.dataset.n); } catch (e) { }
      setTimeout(() => { const b = d.querySelector('.rate'); if (b) { b.classList.add('done'); b.querySelector('b').textContent = t().rated; b.querySelector('p')?.remove(); } const ban = document.querySelector('.carban'); if (ban) { ban.outerHTML = carBanner(); bindBanner(document); } }, 300);
    };
  });
  box.onmouseleave = () => fill(isRated(r.id) ? 5 : 0);
  if (isRated(r.id)) fill(5);
}
export function openStatus(rec) {
  if (!O || !rec) return;
  const x = t(), d = sheet();
  const draw = r => {
    const i = STEP[r.status] ?? -1;
    d.innerHTML = `<div class="scroll"><div class="body ostat">
      <button class="x" style="position:absolute;background:var(--line);color:var(--ink)" id="close" aria-label="${x.close}">${icon('x')}</button>
      <small>${x.no}</small><div class="onum num">#${esc(r.num)}</div>
      <h2>${x.st[r.status] || x.st.new}</h2>
      ${r.status === 'cancelled' ? '' : `<ol class="steps">${x.steps.map((s, k) => `<li class="${k <= i ? 'on' : ''}">${s}</li>`).join('')}</ol>`}
      ${['done', 'cancelled'].includes(r.status) ? '' : `<p class="note">${x.keep}</p>`}
      ${rateHTML(r)}
    </div></div>
    <div class="total"><button class="btn" id="more">${x.more}</button></div>`;
    d.querySelector('#close').onclick = () => d.close();
    d.querySelector('#more').onclick = () => d.close();
    bindRate(d, r);
  };
  draw(rec);
  d.onclick = e => { if (e.target === d) d.close(); };
  d.onchange = null;
  if (!d.open) d.showModal();
  clearInterval(timer);
  const poll = async () => {
    if (!d.open || !d.querySelector('.ostat')) return clearInterval(timer);
    try {
      const { F, db } = await fbLite();
      const s = await F.getDoc(F.doc(db, 'orders', rec.id));
      if (!s.exists()) return;
      const st = s.data().status;
      if (st !== rec.status) {
        rec.status = st;
        try { const o = lastOrder(); if (o && o.id === rec.id) localStorage.setItem(KO(), JSON.stringify({ ...o, status: st })); } catch (e) { }
        draw(rec);
        if (navigator.vibrate) navigator.vibrate(200);
      }
      if (['done', 'cancelled'].includes(st)) clearInterval(timer);
    } catch (e) { }
  };
  poll();
  timer = setInterval(poll, 8000);
}
