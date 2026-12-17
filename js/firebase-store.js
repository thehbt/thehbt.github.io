// حفظ المنيو في Firebase (مجاني): الزبون يقرأ، والمسموح لهم فقط يعدّلون
// المنيو كله في وثيقة وحدة menu/main، والصور المرفوعة كل وحدة في وثيقة images/{id}
import { CONFIG } from './config.js';

const V = '10.14.1';
const URL_ = n => `https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`;
const IMG = 'fs:'; // بداية رمز الصورة المحفوظة في Firebase

export async function firebaseBackend(cfg) {
  const { initializeApp } = await import(URL_('app'));
  const app = initializeApp(cfg);
  const admins = (CONFIG.admins || []).map(e => e.toLowerCase());
  const allowed = u => !!u && !!u.email && admins.includes(u.email.toLowerCase());

  // قاعدة البيانات تتجهز أول ما تنطلب: في لوحة التحكم بعد الدخول، عشان تاخذ صلاحية المستخدم
  let fs = null, db = null;
  const store = async () => {
    if (!db) { fs = await import(URL_('firestore-lite')); db = fs.getFirestore(app); }
    return fs;
  };

  let A = null, auth = null, ready = null;
  const authMod = async () => {
    if (!A) {
      A = await import(URL_('auth'));
      auth = A.getAuth(app);
      ready = new Promise(res => { const off = A.onAuthStateChanged(auth, u => { off(); res(u); }); });
    }
    return A;
  };

  const known = new Set(); // صور محفوظة من قبل، ما نعيد رفعها

  async function hash(s) {
    const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  }

  // يمر على كل القيم النصية في البيانات
  function walk(o, fn) {
    if (Array.isArray(o)) o.forEach((v, i) => typeof v === 'string' ? (o[i] = fn(v)) : walk(v, fn));
    else if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = o[k]; typeof v === 'string' ? (o[k] = fn(v)) : walk(v, fn); }
  }

  return {
    mode: 'firebase',

    async load() {
      try {
        const F = await store();
        const snap = await F.getDoc(F.doc(db, 'menu', 'main'));
        if (!snap.exists()) throw new Error('empty');
        const data = JSON.parse(snap.data().json);
        // نجيب الصور المرفوعة
        const ids = new Set();
        walk(data, v => (v.startsWith(IMG) && ids.add(v.slice(IMG.length)), v));
        const imgs = {};
        await Promise.all([...ids].map(async id => {
          try { const d = await F.getDoc(F.doc(db, 'images', id)); if (d.exists()) { imgs[id] = d.data().d; known.add(id); } } catch (e) { }
        }));
        walk(data, v => v.startsWith(IMG) ? (imgs[v.slice(IMG.length)] || '') : v);
        return data;
      } catch (e) {
        // أول مرة، أو ما فيه اتصال: نعرض المنيو الأساسي
        if (e.message !== 'empty') console.warn('Firebase', e);
        const r = await fetch('seed.json', { cache: 'no-cache' });
        return r.json();
      }
    },

    async save(data) {
      try {
        const F = await store();
        const copy = JSON.parse(JSON.stringify(data));
        const uploads = [];
        const pending = [];
        walk(copy, v => { if (v.startsWith('data:image')) pending.push(v); return v; });
        const map = {};
        for (const v of pending) {
          if (map[v]) continue;
          const id = await hash(v);
          map[v] = IMG + id;
          if (!known.has(id)) uploads.push(F.setDoc(F.doc(db, 'images', id), { d: v }).then(() => known.add(id)));
        }
        await Promise.all(uploads);
        walk(copy, v => map[v] || v);
        await F.setDoc(F.doc(db, 'menu', 'main'), { json: JSON.stringify(copy), at: Date.now() });
        return true;
      } catch (e) {
        console.warn('Firebase save', e);
        return false;
      }
    },

    async reset() { },

    async user() {
      await authMod();
      const u = await ready;
      const cur = auth.currentUser || u;
      if (cur && !allowed(cur)) { await A.signOut(auth); return null; }
      return cur ? { email: cur.email, role: 'owner' } : null;
    },

    // الدخول بحساب Google
    async signIn() {
      const M = await authMod();
      const p = new M.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      let r;
      try { r = await M.signInWithPopup(auth, p); }
      catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { await M.signInWithRedirect(auth, p); return null; }
        throw e;
      }
      if (!allowed(r.user)) { await M.signOut(auth); const x = new Error('not-admin'); x.code = 'not-admin'; x.email = r.user.email; throw x; }
      return { email: r.user.email, role: 'owner' };
    },

    async signOut() { await authMod(); await A.signOut(auth); }
  };
}
