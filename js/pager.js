// البيجر الرقمي (/p/<الفرع>): الزبون يصوّر الكود عند الكاشير، ياخذ رقم من 001 إلى 100، وجواله يرن أول ما يجهز طلبه
// الرقم ينحفظ في الجوال: لو صوّر الكود مرة ثانية وطلبه ما خلص، يطلع له نفس الرقم
import { esc, tr, icon, applyTheme } from './util.js';
import { fbLite, fbFull, riyadhDay } from './fb.js';
import { CONFIG } from './config.js';

const L = {
  ar: {
    title: 'البيجر', your: 'رقمك', getting: 'جاري أخذ رقمك…', lang: 'EN',
    wait: 'طلبك يتجهز', waitS: 'خل هذي الصفحة مفتوحة، وجوالك يرن أول ما يجهز طلبك',
    on: 'شغّل التنبيه', onS: 'اضغط هنا عشان يرن جوالك لما يجهز طلبك',
    isOn: 'التنبيه شغّال', isOnS: 'تقدر تقفل الجوال أو تفتح سناب وتيك توك، وبيرن لك أول ما يجهز طلبك',
    pipOpen: 'افتح النافذة العائمة', pipHint: 'النافذة العائمة مقفلة، افتحها عشان يوصلك التنبيه وأنت في تطبيق ثاني',
    tipsT: 'عشان توصلك الرنة:', tips: b => ['ارفع صوت الجوال', 'رقمك بيطلع في نافذة صغيرة فوق التطبيقات. لو تبي تخفيها اسحبها لطرف الشاشة، ولا تقفلها بعلامة ×', `خلّ ${b} مفتوح، ولا تقفله من الخلفية`],
    browser: { safari: 'سفاري', chrome: 'كروم', other: 'المتصفح' },
    waT: 'احتياط لو ما وصلك التنبيه', waS: 'لو فتحت سناب أو تيك توك أو قفلت المتصفح، نرسل لك واتساب أول ما يجهز طلبك',
    waPh: 'رقم جوالك 05xxxxxxxx', waSave: 'احفظ رقمي', waOk: n => `بنرسل لك واتساب على <span dir="ltr">${n}</span> لو ما وصلك التنبيه`,
    waEdit: 'تعديل', waBad: 'اكتب رقم جوال سعودي يبدأ بـ 05', waFail: 'ما انحفظ الرقم، جرب مرة ثانية',
    ready: 'طلبك جاهز', readyS: 'تفضل استلمه من الكاونتر', coming: 'جاي', thanks: 'ننتظرك عند الكاونتر',
    done: 'بالعافية', doneS: 'استلمت طلبك، نتمنى يعجبك', cancelled: 'انلغى هذا الرقم', cancelledS: 'لو فيه شي كلّم الكاشير',
    fresh: 'طلب جديد؟ خذ رقم', failed: 'ما قدرت آخذ لك رقم، تأكد من الإنترنت', retry: 'جرب مرة ثانية',
    off: 'البيجر مو شغّال في هذا الفرع الحين', offS: 'الكاشير بينادي على طلبك', menu: 'المنيو', map: 'الخريطة',
    lost: 'انقطع الاتصال، الصفحة بتحاول ترجع بروحها',
    rateT: 'وش رايك بطلبك؟', rateS: 'اضغط على النجوم وقيّمنا في قوقل ماب، رأيك يهمنا', rated: 'شكراً لك! كمّل تقييمك في قوقل ماب', star: n => `${n} من 5`
  },
  en: {
    title: 'Pager', your: 'Your number', getting: 'Getting your number…', lang: 'ع',
    wait: 'Your order is being prepared', waitS: 'Keep this page open. Your phone will ring as soon as your order is ready',
    on: 'Turn on the alert', onS: 'Tap here so your phone rings when your order is ready',
    isOn: 'Alert is on', isOnS: 'You can lock your phone or open Snapchat and TikTok. It will ring as soon as your order is ready',
    pipOpen: 'Open the floating window', pipHint: 'The floating window is closed. Open it so the alert reaches you in other apps',
    tipsT: 'So the ring reaches you:', tips: b => ['Turn your volume up', 'Your number stays in a small floating window over other apps. To hide it, swipe it to the edge of the screen instead of closing it with ×', `Keep ${b} open, and please don't close it from the app switcher`],
    browser: { safari: 'Safari', chrome: 'Chrome', other: 'your browser' },
    waT: "Backup if the alert doesn't reach you", waS: 'If you open Snapchat or TikTok, or close your browser, we will WhatsApp you as soon as your order is ready',
    waPh: 'Your mobile 05xxxxxxxx', waSave: 'Save my number', waOk: n => `We will WhatsApp you on <span dir="ltr">${n}</span> if the alert doesn't reach you`,
    waEdit: 'Edit', waBad: 'Enter a Saudi mobile number starting with 05', waFail: "Couldn't save your number. Try again",
    ready: 'Your order is ready', readyS: 'Please pick it up at the counter', coming: 'On my way', thanks: 'See you at the counter',
    done: 'Enjoy', doneS: 'You picked up your order. Enjoy it', cancelled: 'This number was cancelled', cancelledS: 'Please ask the cashier if anything is wrong',
    fresh: 'New order? Get a number', failed: "Couldn't get you a number. Check your connection", retry: 'Try again',
    off: 'The pager is not running at this branch right now', offS: 'The cashier will call your order', menu: 'Menu', map: 'Map',
    lost: 'Connection lost. The page will reconnect by itself',
    rateT: 'How was your order?', rateS: 'Tap the stars to rate us on Google Maps. Your feedback matters', rated: 'Thank you! Finish your review on Google Maps', star: n => `${n} of 5`
  }
};

// أرقام البيجر بخط النقاط (5×7) مثل الشاشات القديمة
const GLYPH = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100']
};
export const pad3 = n => String(n).padStart(3, '0');
export function ledSVG(n) {
  const s = pad3(n), W = 3 * 5 + 2 + 2, H = 7 + 2;
  const lit = new Set();
  [...s].forEach((d, k) => GLYPH[d].forEach((row, y) => [...row].forEach((b, x) => { if (b === '1') lit.add((1 + k * 6 + x) + ',' + (1 + y)); })));
  let dots = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dots += `<circle cx="${x + .5}" cy="${y + .5}" r=".36"${lit.has(x + ',' + y) ? ' class="on"' : ''}/>`;
  return `<svg class="ledsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${s}">${dots}</svg>`;
}

let P = null;
const DEBUG = new URLSearchParams(location.search).has('log'), LOG = [], T0 = Date.now();
const dlog = m => { if (!DEBUG) return; LOG.unshift(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's  ' + m); LOG.length = Math.min(LOG.length, 80); const el = document.getElementById('pglog'); if (el) el.textContent = LOG.join('\n'); };
const t = () => L[P.lang];
// اسم المتصفح اللي فاتح فيه الزبون، عشان التنبيه يقول له «سفاري» أو «كروم» بالضبط
const browserName = () => { const u = navigator.userAgent; return /CriOS|Chrome\//.test(u) && !/Edg/.test(u) ? t().browser.chrome : /iPhone|iPad|Macintosh/.test(u) && /Safari/.test(u) ? t().browser.safari : t().browser.other; };
const KEY = () => 'qrmenu-pager-' + P.cafe.id;
const RK = id => 'qrmenu-rated-' + id;
const rec = () => { try { return JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch (e) { return null; } };
const keep = r => { try { localStorage.setItem(KEY(), JSON.stringify(r)); } catch (e) { } };

export function pagerStop() {
  if (!P) return;
  P.unsub?.(); P.unsub = null; P.gone = true;
  release();
  if (PV) { PV.remove(); PV = null; }
  document.getElementById('pgpill')?.remove();
  document.body.classList.remove('pgready');
  try { P.lock?.release(); } catch (e) { }
  P = null;
}

// لو فتح المنيو وهو ينتظر، الرقم يبقى شغّال ويطلع له شريط صغير فوق المنيو، ويرن عادي
export const pagerCafe = () => P?.cafe?.id || null;
export function pagerPill() { if (P) paint(); }
const onPage = () => /\/pager$/.test(decodeURIComponent(location.hash).toLowerCase());

export async function showPager(app, cafe) {
  if (P && P.cafe.id === cafe.id && P.cur) { P.app = app; return paint(); }
  pagerStop();
  let lang = 'ar'; try { lang = localStorage.getItem('qrmenu-lang') || 'ar'; } catch (e) { }
  P = { app, cafe, lang: lang === 'en' ? 'en' : 'ar', st: null, armed: false };
  applyTheme(cafe.theme);
  if (!cafe.pager) return paint();
  const r = rec();
  // نفس الرقم لو الطلب ما خلص، أو خلص قبل شوي (عشان التقييم)
  if (r && r.id && Date.now() - r.at < 8 * 3600e3) { P.cur = r; return follow(); }
  take();
}

async function take() {
  P.cur = null; P.st = 'getting'; P.err = ''; paint();
  try {
    const { F, db } = await fbLite();
    const seq = F.doc(db, 'pagerSeq', P.cafe.id), ref = F.doc(F.collection(db, 'pagers'));
    const n = await F.runTransaction(db, async tx => {
      const s = await tx.get(seq);
      const n = s.exists() ? (s.data().n % 100) + 1 : 1;
      tx.set(ref, { branch: P.cafe.id, day: riyadhDay(), num: n, status: 'wait', at: F.serverTimestamp() });
      tx.set(seq, { n, last: ref.id, at: F.serverTimestamp() });
      return n;
    });
    if (!P || P.gone) return;
    P.cur = { id: ref.id, num: n, at: Date.now() };
    keep(P.cur);
    follow();
  } catch (e) {
    console.warn('pager', e);
    if (!P) return;
    P.st = 'failed'; paint();
  }
}

async function follow() {
  P.st = P.st === 'getting' ? 'wait' : (P.st || 'wait');
  paint();
  const { F, db } = await fbFull();
  if (!P || P.gone) return;
  P.unsub?.();
  P.first = true;
  P.unsub = F.onSnapshot(F.doc(db, 'pagers', P.cur.id), s => {
    if (!P) return;
    P.err = '';
    if (!s.exists()) { P.st = 'cancelled'; release(); return paint(); }
    const d = s.data();
    onData({ status: d.status, num: d.num, rings: d.rings || 0, at: d.at?.toMillis?.() || Date.now(), statusAt: d.statusAt?.toMillis?.() || 0 });
  }, e => { console.warn('pager', e); if (P) { P.err = 'lost'; paint(); } });
}

function onData(d) {
  if (!P) return;
  dlog('data ' + d.status + ' rings=' + d.rings + (document.visibilityState === 'visible' ? '' : ' (hidden)'));
  const was = P.st;
  // رقم قديم ما انقفل (الكاشير نسى يضغط استلم): رقم جديد
  if (P.first && ['wait', 'ready'].includes(d.status) && Date.now() - d.at > 3 * 3600e3) { P.first = false; P.unsub?.(); return take(); }
  P.first = false;
  // الرقم خلص من زمان: الزبون جاي بطلب جديد
  if (['done', 'cancelled'].includes(d.status) && was !== d.status && Date.now() - d.statusAt > 15 * 60e3) { P.unsub?.(); return take(); }
  if (d.status === was && d.rings === P.rings && d.num === P.num) return;
  P.st = d.status; P.num = d.num;
  if (d.status === 'ready' && (was !== 'ready' || d.rings > (P.rings || 0))) { P.ack = false; ring(); }
  if (d.status !== 'ready') hush();
  if (['done', 'cancelled'].includes(d.status)) release();
  P.rings = d.rings;
  meta(); paint();
}

// احتياط: لما الجوال مقفل، نسأل عن الحالة كل 15 ثانية بطلب عادي غير الاتصال المباشر
const REST = id => `https://firestore.googleapis.com/v1/projects/${CONFIG.firebase.projectId}/databases/(default)/documents/pagers/${id}?key=${CONFIG.firebase.apiKey}`;
async function poll() {
  if (!P?.cur || !['wait', 'ready'].includes(P.st) || document.visibilityState === 'visible') return;
  try {
    const r = await fetch(REST(P.cur.id), { cache: 'no-store' });
    if (!r.ok) return;
    const f = (await r.json()).fields || {}, n = v => +(v?.integerValue ?? v?.doubleValue ?? 0), ts = v => v?.timestampValue ? Date.parse(v.timestampValue) : 0;
    onData({ status: f.status?.stringValue, num: n(f.num), rings: n(f.rings), at: ts(f.at) || Date.now(), statusAt: ts(f.statusAt) });
  } catch (e) { }
}

// ===== الصوت =====
// ملف واحد: ساعة همس منخفض جداً ما ينسمع تقريباً، وفي آخره رنة 45 ثانية.
// بعد ضغطة الزبون يشتغل الهمس من أول الملف، فيعتبر الجوال إن الصفحة تشغّل صوت ويخليها شغالة حتى لو انقفلت الشاشة،
// ولما يجهز الطلب نقفز لآخر الملف فيرن. الملف m4a عشان القفز يكون دقيق في الآيفون، وما نبدّل الملف أبداً
const RING_START = 3600, RING_LEN = 45;
let KA = null, buzz = null, flash = null, pollT = null, beatT = null;

// ===== النافذة العائمة =====
// فيديو صغير فيه رقم الزبون يطفو فوق سناب وتيك توك. وهو شغّال تبقى الصفحة صاحية، فنقدر نرن حتى لو تطبيق ثاني أخذ الصوت.
// الفيديو (p/pip/027.mp4): أول 4 ثواني انتظار، وآخر 4 جاهز يومض. ما ننقله في الصفحة أبداً عشان ما تنقفل النافذة
let PV = null, RG = null, rgT = null;
const pipOn = () => !!PV && (PV.webkitPresentationMode === 'picture-in-picture' || document.pictureInPictureElement === PV);
const alive = () => !!((KA && !KA.paused) || pipOn());
function pipHold() { let h = document.getElementById('pgpiphold'); if (!h) { h = document.createElement('div'); h.id = 'pgpiphold'; document.body.append(h); } return h; }
function pipVideo() {
  const src = `p/pip/${pad3(P.num || P.cur?.num || 1)}.mp4`;
  if (PV) { if (!PV.src.endsWith(src)) PV.src = src; return PV; }
  PV = document.createElement('video');
  PV.muted = true; PV.playsInline = true; PV.preload = 'auto';
  PV.setAttribute('muted', ''); PV.setAttribute('playsinline', ''); PV.src = src;
  PV.addEventListener('timeupdate', () => {
    const r = P?.st === 'ready';
    if (!r && PV.currentTime >= 3.85) PV.currentTime = 0;
    else if (r && (PV.currentTime >= 7.85 || PV.currentTime < 4)) PV.currentTime = 4;
  });
  PV.addEventListener('ended', () => { PV.currentTime = P?.st === 'ready' ? 4 : 0; PV.play().catch(() => { }); });
  const onMode = () => {
    const on = pipOn(); dlog('pip ' + (on ? 'on' : 'off'));
    document.body.classList.toggle('pgpipon', on);
    if (!P || P.releasing) return;
    P.armed = alive(); beat(); paint();
  };
  ['webkitpresentationmodechanged', 'enterpictureinpicture', 'leavepictureinpicture'].forEach(e => PV.addEventListener(e, onMode));
  pipHold().append(PV);
  return PV;
}
// في الآيفون تنفتح بعد ما يشتغل الفيديو وبالطريقة القديمة (webkit)، لأن الطريقة الجديدة ترفض بعد الانتظار
function openPip() {
  const v = pipVideo();
  return v.play().then(() => {
    if (v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode('picture-in-picture')) { if (v.webkitPresentationMode !== 'picture-in-picture') v.webkitSetPresentationMode('picture-in-picture'); dlog('pip webkit'); }
    else if (v.requestPictureInPicture && document.pictureInPictureEnabled && document.pictureInPictureElement !== v) return v.requestPictureInPicture().then(() => dlog('pip std'));
  }).catch(e => dlog('pip FAILED ' + e.name));
}
function closePip() {
  if (!PV) return;
  try { if (PV.webkitPresentationMode === 'picture-in-picture') PV.webkitSetPresentationMode('inline'); else if (document.pictureInPictureElement === PV) document.exitPictureInPicture().catch(() => { }); } catch (e) { }
  PV.pause();
  document.body.classList.remove('pgpipon');
}
async function beat() {
  if (!P?.cur || !['wait', 'ready'].includes(P.st)) return;
  try { const { F, db } = await fbFull(); await F.updateDoc(F.doc(db, 'pagers', P.cur.id), { seen: F.serverTimestamp(), alert: alive() }); dlog('beat alert=' + alive()); }
  catch (e) { dlog('beat FAILED ' + (e.code || e.name)); }
}
function audio() {
  if (KA) return KA;
  KA = new Audio('snd/pager-alert.m4a');
  KA.preload = 'auto';
  KA.addEventListener('timeupdate', () => {
    if (!P) return;
    const c = KA.currentTime;
    if (P.ringing && c >= RING_START + RING_LEN - 0.4) { if (++P.loops < 3) KA.currentTime = RING_START; else { P.ringing = false; KA.currentTime = 0; } }
    else if (!P.ringing && c >= RING_START - 1) KA.currentTime = 0; // ما يرن بالغلط
  });
  KA.addEventListener('ended', () => {
    if (!P || !P.armed) return;
    if (P.ringing && ++P.loops < 3) KA.currentTime = RING_START; else { P.ringing = false; KA.currentTime = 0; }
    KA.play().catch(() => { });
  });
  KA.addEventListener('pause', () => { dlog('audio pause t=' + KA.currentTime.toFixed(1) + ' pip=' + pipOn()); if (P && P.armed && !P.releasing && !KA.ended) { P.armed = alive(); beat(); paint(); } });
  KA.addEventListener('playing', () => { if (P && !P.armed && P.wasArmed && !P.releasing && ['wait', 'ready'].includes(P.st)) { P.armed = true; beat(); meta(); paint(); } });
  if (DEBUG) ['play', 'playing', 'seeked', 'waiting', 'stalled', 'ended', 'error'].forEach(e => KA.addEventListener(e, () => dlog('audio ' + e + ' t=' + KA.currentTime.toFixed(1) + (e === 'error' ? ' code=' + KA.error?.code : ''))));
  return KA;
}
async function arm() {
  const a = audio();
  P.releasing = false;
  if (!P.ringing && a.currentTime >= RING_START - 1) a.currentTime = 0;
  const pHum = a.play(), pPip = openPip();
  if (!RG) { RG = new Audio('snd/ring.mp3'); RG.preload = 'auto'; RG.loop = true; }
  RG.muted = true; const pRg = RG.play();
  try { await pHum; dlog('arm play OK'); } catch (e) { console.warn('pager audio', e); dlog('arm play FAILED ' + e.name); }
  try { await pRg; RG.pause(); RG.currentTime = 0; dlog('ring2 unlocked'); } catch (e) { dlog('ring2 unlock FAILED ' + e.name); }
  RG.muted = false;
  await pPip;
  await wake();
  if (!P.visBound) {
    P.visBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!P) return;
      if (document.visibilityState === 'visible') {
        wake();
        if (P.wasArmed && KA && KA.paused && ['wait', 'ready'].includes(P.st)) KA.play().then(() => dlog('resumed'), e => dlog('resume FAILED ' + e.name));
        if (P.wasArmed && PV && !pipOn() && ['wait', 'ready'].includes(P.st)) setTimeout(() => { if (P && !pipOn() && document.visibilityState === 'visible') { dlog('pip reopen'); openPip(); } }, 600);
        if (P.st === 'ready' && !P.ack && !P.ringing) ring();
      }
      else poll();
    });
  }
  clearInterval(pollT); pollT = setInterval(poll, 15000);
  clearInterval(beatT); beatT = setInterval(beat, 45000);
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', () => { audio().play().catch(() => { }); });
      navigator.mediaSession.setActionHandler('pause', () => { audio().pause(); });
    } catch (e) { }
  }
  if (navigator.vibrate) navigator.vibrate(60);
  P.armed = alive(); if (P.armed) P.wasArmed = true; meta(); paint(); beat();
}
async function wake() { try { if ('wakeLock' in navigator && !(P.lock && !P.lock.released)) P.lock = await navigator.wakeLock.request('screen'); } catch (e) { } }
// اسم المقهى ورقم الزبون على شاشة القفل (مكان اسم الأغنية)
function meta() {
  if (!P || !('mediaSession' in navigator) || !window.MediaMetadata) return;
  const x = t(), n = pad3(P.num || P.cur?.num || 0), c = P.cafe;
  if (!P.armed || !['wait', 'ready'].includes(P.st)) { navigator.mediaSession.metadata = null; return; }
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: P.st === 'ready' ? `🔔 ${x.ready} · ${n}` : `${x.your} ${n} · ${x.wait}`,
      artist: tr(c.name, P.lang), album: x.title,
      artwork: c.logo && !String(c.logo).startsWith('data:') ? [{ src: new URL(c.logo, location.href).href, sizes: '512x512' }] : []
    });
  } catch (e) { }
}
function ring() {
  const a = audio();
  dlog('ring paused=' + a.paused + ' t=' + a.currentTime.toFixed(1));
  P.ringing = true; P.loops = 0;
  if (PV) PV.currentTime = 4;
  if (!a.paused || !RG) { a.currentTime = RING_START; if (a.paused) a.play().catch(() => { }); }
  else {
    RG.currentTime = 0;
    RG.play().then(() => dlog('ring2 OK'), e => { dlog('ring2 FAILED ' + e.name); a.currentTime = RING_START; a.play().catch(() => { }); });
    clearTimeout(rgT); rgT = setTimeout(() => RG && RG.pause(), 40000);
  }
  clearInterval(buzz); clearInterval(flash);
  if (navigator.vibrate) { navigator.vibrate([400, 200, 400, 200, 400]); buzz = setInterval(() => navigator.vibrate([400, 200, 400, 200, 400]), 2400); }
  let f = false; flash = setInterval(() => { f = !f; document.title = f ? '🔔 ' + t().ready : t().title; }, 900);
}
// يوقف الرنة بس يخلي الهمس شغّال عشان الصفحة تبقى صاحية
function hush() {
  if (P) P.ringing = false;
  if (RG) { RG.pause(); clearTimeout(rgT); }
  if (KA && KA.currentTime >= RING_START - 1) KA.currentTime = 0;
  if (buzz) { clearInterval(buzz); buzz = null; try { navigator.vibrate?.(0); } catch (e) { } }
  clearInterval(flash);
  if (P) document.title = t().title;
}
function release() {
  hush();
  clearInterval(pollT); clearInterval(beatT);
  if (KA && P) { P.releasing = true; KA.pause(); P.armed = false; P.wasArmed = false; }
  closePip();
  meta();
}

// ===== احتياط الواتساب =====
// الزبون يحفظ رقمه مرة، ولو ما وصله التنبيه يفتح للكاشير واتساب برسالة جاهزة. مجاني، بدون أي خدمة مدفوعة
const WAK = 'qrmenu-wa-phone';
export const waNorm = v => { const d = String(v || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '').replace(/^00/, ''); const m = d.match(/^(?:966|0)?(5\d{8})$/); return m ? '966' + m[1] : null; };
const waShow = p => p ? '0' + p.slice(3) : '';
const waSaved = () => { try { return JSON.parse(localStorage.getItem(WAK + '-' + P.cur.id) || 'null'); } catch (e) { return null; } };
function waHTML() {
  const x = t(), saved = waSaved();
  if (saved && !P.waEdit) return `<div class="pgwa ok">${icon('check')}<div><b>${x.waOk(waShow(saved))}</b><button class="lnk" id="waedit">${x.waEdit}</button></div></div>`;
  let last = ''; try { last = localStorage.getItem(WAK) || ''; } catch (e) { }
  return `<form class="pgwa" id="waf"><b>💬 ${x.waT}</b><small>${x.waS}</small>
    <div class="row"><input id="wan" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="${x.waPh}" value="${esc(last ? waShow(last) : '')}" required>
    <button class="btn pri" type="submit">${x.waSave}</button></div>${P.waErr ? `<small class="warn">${x[P.waErr]}</small>` : ''}</form>`;
}
async function waSave(e) {
  e.preventDefault();
  const ph = waNorm(P.app.querySelector('#wan').value);
  if (!ph) { P.waErr = 'waBad'; return paint(); }
  const btn = P.app.querySelector('#waf button'); if (btn) btn.disabled = true;
  try {
    const { F, db } = await fbFull();
    await F.setDoc(F.doc(db, 'pagerPhones', P.cur.id), { phone: ph, branch: P.cafe.id, day: riyadhDay(), at: F.serverTimestamp() });
    try { localStorage.setItem(WAK, ph); localStorage.setItem(WAK + '-' + P.cur.id, JSON.stringify(ph)); } catch (x) { }
    P.waErr = ''; P.waEdit = false; dlog('wa saved');
  } catch (x) { console.warn('wa', x); P.waErr = 'waFail'; dlog('wa FAILED ' + (x.code || x.name)); }
  paint();
}

// ===== الصفحة =====
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.84 5.76 6.36.92-4.6 4.49 1.09 6.33L12 17.31l-5.69 2.99 1.09-6.33-4.6-4.49 6.36-.92z"/></svg>';
const rated = () => { try { return !!localStorage.getItem(RK('p-' + P.cur.id)); } catch (e) { return false; } };
function rateHTML() {
  const x = t(), url = P.cafe.reviewUrl;
  if (!url) return '';
  const r = rated();
  return `<div class="rate${r ? ' done' : ''}"><b>${r ? x.rated : x.rateT}</b>${r ? '' : `<p>${x.rateS}</p>`}
    <div class="stars">${[1, 2, 3, 4, 5].map(n => `<a class="star${r ? ' on' : ''}" href="${esc(url)}" target="_blank" rel="noopener" data-n="${n}" aria-label="${x.star(n)}">${STAR}</a>`).join('')}</div></div>`;
}

function pill() {
  document.body.classList.remove('pgready');
  const num = P.num || P.cur?.num, st = P.st;
  let el = document.getElementById('pgpill');
  if (!num || !['wait', 'ready'].includes(st)) return el?.remove();
  if (!el) { el = document.createElement('a'); el.id = 'pgpill'; document.body.append(el); }
  el.className = 'pgpill' + (st === 'ready' ? ' on' : '');
  el.href = '#' + P.cafe.slug + '/pager';
  el.innerHTML = `${icon('bell')}<span>${st === 'ready' ? t().ready : t().wait}</span><b class="num" dir="ltr">${pad3(num)}</b>`;
}

function paint() {
  if (!P) return;
  if (!onPage()) return pill();
  document.getElementById('pgpill')?.remove();
  const x = t(), c = P.cafe, st = P.st, lang = P.lang;
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  if (st !== 'ready') document.title = x.title + ' · ' + tr(c.name, lang);
  document.body.classList.toggle('pgready', st === 'ready');
  const num = P.num || P.cur?.num;
  let main;
  if (!c.pager) main = `<div class="pgcard"><h1>${x.off}</h1><p>${x.offS}</p></div>`;
  else if (st === 'getting' || (!num && st !== 'failed')) main = `<div class="pgcard"><p class="pgwait">${x.getting}</p></div>`;
  else if (st === 'failed') main = `<div class="pgcard"><h1>${x.failed}</h1><button class="btn pri" id="again">${x.retry}</button></div>`;
  else {
    const head = { wait: x.wait, ready: x.ready, done: x.done, cancelled: x.cancelled }[st] || x.wait;
    const sub = { wait: x.waitS, ready: P.ack ? x.thanks : x.readyS, done: x.doneS, cancelled: x.cancelledS }[st] || x.waitS;
    main = `<div class="pgcard">
      <small class="pglbl">${x.your}</small>
      <div class="led ${st === 'done' || st === 'cancelled' ? 'dim' : ''}" dir="ltr">${ledSVG(num)}</div>
      <h1>${head}</h1><p>${sub}</p>
      ${st === 'wait' ? (P.armed ? `<div class="pgon">${icon('check')}<div><b>${x.isOn}</b><small>${x.isOnS}</small></div></div>
        ${PV && !pipOn() ? `<div class="pgpipoff"><small>${x.pipHint}</small><button class="btn sm" id="pipbtn">${x.pipOpen}</button></div>` : ''}
        <div class="pgtips"><b>${x.tipsT}</b><ul>${x.tips(browserName()).map(s => `<li>${s}</li>`).join('')}</ul></div>`
        : `<button class="pgarm" id="arm"><span class="bell">🔔</span><span><b>${x.on}</b><small>${x.onS}</small></span></button>`) : ''}
      ${c.waBackup && (st === 'wait' || (st === 'ready' && !P.ack)) ? waHTML() : ''}
      ${st === 'ready' && !P.ack ? `<button class="btn pgcome" id="come">${x.coming} 🏃</button>` : ''}
      ${st === 'done' ? rateHTML() : ''}
      ${st === 'done' || st === 'cancelled' ? `<button class="btn" id="fresh">${x.fresh}</button>` : ''}
      ${P.err ? `<p class="warn">${x[P.err]}</p>` : ''}
    </div>`;
  }
  const maps = c.contact?.maps;
  P.app.innerHTML = `<div class="pg">
    <header class="pgtop">
      ${c.logo ? `<img class="logo" src="${esc(c.logo)}" alt="${esc(tr(c.name, lang))}">` : `<div class="mark">${esc(c.logoText || tr(c.name, 'en'))}</div>`}
      <b>${esc(tr(c.name, lang))}</b>
      <button class="btn sm" id="lng">${x.lang}</button>
    </header>
    ${main}
    ${DEBUG ? `<pre id="pglog" style="direction:ltr;text-align:left;font:11px/1.4 ui-monospace,Menlo,monospace;background:#111;color:#cfc;padding:8px;border-radius:10px;white-space:pre-wrap;max-height:35vh;overflow:auto;margin:0">${esc(LOG.join('\n'))}</pre>` : ''}
    <nav class="pgacts">
      <a class="btn" href="#${esc(c.slug)}">${icon('book')}${x.menu}</a>
      ${maps ? `<a class="btn" href="${esc(maps)}" target="_blank" rel="noopener">${icon('pin')}${x.map}</a>` : ''}
    </nav>
  </div>`;
  const $ = s => P.app.querySelector(s);
  $('#lng').onclick = () => { P.lang = P.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('qrmenu-lang', P.lang); } catch (e) { } paint(); };
  const a = $('#arm'); if (a) a.onclick = arm;
  const pb = $('#pipbtn'); if (pb) pb.onclick = () => openPip();
  const g = $('#again'); if (g) g.onclick = take;
  const f = $('#fresh'); if (f) f.onclick = () => { P.unsub?.(); hush(); take(); };
  const cm = $('#come'); if (cm) cm.onclick = () => { P.ack = true; hush(); paint(); };
  const wf = $('#waf'); if (wf) wf.onsubmit = waSave;
  const we = $('#waedit'); if (we) we.onclick = () => { P.waEdit = true; paint(); };
  P.app.querySelectorAll('.stars .star').forEach(s => s.onclick = () => {
    try { localStorage.setItem(RK('p-' + P.cur.id), s.dataset.n); } catch (e) { }
    setTimeout(paint, 300);
  });
}
