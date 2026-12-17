// طبقة البيانات: في المعاينة تنحفظ في المتصفح، وبعد ربط Firebase تنحفظ في السحابة
import { CONFIG } from './config.js';

const KEY = 'qrmenu-data-v2';
let backend = null;
let demoUser = null;

async function demoBackend() {
  return {
    mode: 'demo',
    async load() {
      try {
        const s = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (s && s.version === 2 && s.catalog) return s;
      } catch (e) { /* المتصفح يمنع التخزين */ }
      const r = await fetch('seed.json');
      return r.json();
    },
    async save(data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
      catch (e) { return false; }
    },
    async reset() { try { localStorage.removeItem(KEY); } catch (e) { } },
    // في المعاينة الدخول بدون كلمة مرور، ويبقى لين تقفل الصفحة
    async user() { return demoUser; },
    async signIn(email) { demoUser = { demo: true, role: 'owner', email: email || 'demo' }; return demoUser; },
    async signOut() { demoUser = null; }
  };
}

export async function store() {
  if (backend) return backend;
  if (CONFIG.firebase) {
    const m = await import('./firebase-store.js');
    backend = await m.firebaseBackend(CONFIG.firebase);
  } else backend = await demoBackend();
  return backend;
}
