// تطبيق Firebase واحد مشترك بين المنيو ولوحة التحكم وشاشة الطلبات
import { CONFIG } from './config.js';

const V = '10.14.1';
export const FB_URL = n => `https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`;

let appP = null, liteP = null, fullP = null, authP = null;

export const fbApp = () => appP ||= import(FB_URL('app')).then(m => (m.getApps().length ? m.getApp() : m.initializeApp(CONFIG.firebase)));

// قاعدة البيانات الخفيفة: للقراءة والكتابة العادية
export const fbLite = () => liteP ||= Promise.all([import(FB_URL('firestore-lite')), fbApp()]).then(([F, app]) => ({ F, db: F.getFirestore(app) }));

// قاعدة البيانات الكاملة: لشاشة الطلبات، لأنها تسمع للطلبات الجديدة لحظة وصولها
export const fbFull = () => fullP ||= Promise.all([import(FB_URL('firestore')), fbApp()]).then(([F, app]) => ({ F, db: F.getFirestore(app) }));

export const fbAuth = () => authP ||= Promise.all([import(FB_URL('auth')), fbApp()]).then(([A, app]) => ({ A, auth: A.getAuth(app) }));

// تاريخ اليوم بتوقيت الرياض، مثل 2026-12-20
export const riyadhDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

// الدخول بحساب Google: نافذة منبثقة، ولو المتصفح منعها ننتقل لصفحة الدخول
export async function googleSignIn() {
  const { A, auth } = await fbAuth();
  const p = new A.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try { return (await A.signInWithPopup(auth, p)).user; }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { await A.signInWithRedirect(auth, p); return null; }
    throw e;
  }
}

// المستخدم الحالي بعد ما تتأكد حالة الدخول
export async function currentUser() {
  const { A, auth } = await fbAuth();
  await new Promise(res => { const off = A.onAuthStateChanged(auth, () => { off(); res(); }); });
  return auth.currentUser;
}
