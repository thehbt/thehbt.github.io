// أدوات مشتركة بين المنيو ولوحة التحكم

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const tr = (o, lang) => (o && (o[lang] || o.ar || o.en)) || '';

export const has = v => v !== null && v !== undefined && v !== '';

export const num = v => (has(v) && !isNaN(+v) ? +v : null);

export const money = (v, lang) => (has(v) ? `<span class="num">${+v % 1 ? (+v).toFixed(2) : +v}</span> ${lang === 'en' ? 'SAR' : 'ر.س'}` : '');

export const uid = () => Math.random().toString(36).slice(2, 9);

export const clone = o => JSON.parse(JSON.stringify(o));

export const imgSrc = (img, small) => {
  if (!img) return '';
  if (img.startsWith('data:') || img.includes('/')) return img;
  return `img/${img}${small ? '-s' : ''}.webp`;
};

// الصور الجاهزة من مجلدات الدرايف
export const LIBRARY = ['banana-pudding', 'berry-cheesecake', 'chewy-cookies', 'choco-dip', 'coffee-of-day', 'creme-caramel', 'crepe-roll',
  'espresso', 'fettuccine-crepe', 'fondant', 'french-toast', 'gold-dessert', 'hand-cup', 'hbt-bag', 'honey-cake', 'iced-coffee', 'iced-latte',
  'latte', 'lemon-iced', 'london-cake', 'milk-cake', 'mini-pancake', 'mojito-blue', 'mojito-red', 'nutella-cookies', 'pecan', 'pink-drink',
  'pistachio-cookies', 'saudi-coffee', 'souffle', 'drip-tea', 'waffle'];

export const ALLERGENS = [
  ['milk', 'حليب', 'Milk'], ['eggs', 'بيض', 'Eggs'], ['gluten', 'قمح (جلوتين)', 'Wheat (gluten)'], ['nuts', 'مكسرات', 'Tree nuts'],
  ['peanuts', 'فول سوداني', 'Peanuts'], ['soy', 'صويا', 'Soy'], ['sesame', 'سمسم', 'Sesame'], ['fish', 'أسماك', 'Fish'],
  ['shellfish', 'قشريات', 'Shellfish'], ['sulphites', 'كبريتيت', 'Sulphites'], ['mustard', 'خردل', 'Mustard']
];
export const allergenName = (id, lang) => { const a = ALLERGENS.find(x => x[0] === id); return a ? (lang === 'en' ? a[2] : a[1]) : id; };

export const BADGES = [['best', 'الأكثر طلباً', 'Best seller'], ['new', 'جديد', 'New']];

const P = {
  check: '<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>',
  book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8"/>',
  chat: '<path d="M4 19.5l1.3-4A8 8 0 1 1 8.6 19z"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
  cup: '<path d="M5 8h11v5a5.5 5.5 0 0 1-11 0z"/><path d="M16 9.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c0 1.2 1 1.3 1 2.5M11.5 3.5c0 1.2 1 1.3 1 2.5"/>',
  cake: '<path d="M4 20h16v-7H4z"/><path d="M4 15.5c2 1.3 4 1.3 6 0s4-1.3 6 0 3 1 4 0"/><path d="M12 13V9.5"/><path d="M12 6.5c-.9 0-1.3-.9-.6-1.7L12 4l.6.8c.7.8.3 1.7-.6 1.7z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>'
};
export const icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

// الصنف كما يظهر في فرع معيّن: سعره وصورته وحالته في هذا الفرع
// avail[branch] = { on: يظهر, out: نفد, price: سعر خاص (اختياري), img: صورة خاصة (اختياري، '-' يعني بدون صورة) }
export function forBranch(it, bid) {
  const a = (it.avail || {})[bid] || {};
  return { ...it, price: has(a.price) ? a.price : it.price, img: a.img === '-' ? null : (a.img || it.img), soldOut: !!a.out, on: !!a.on };
}

// يحط ألوان المقهى على الصفحة
export function applyTheme(t = {}) {
  const r = document.documentElement.style;
  r.setProperty('--brand', t.brand || '#0d7f84');
  r.setProperty('--accent', t.accent || '#9ab79d');
  r.setProperty('--ink-l', t.ink || '#1c2524');
  r.setProperty('--bg-l', t.bg || '#f4f5f2');
  r.setProperty('--card-l', t.card || '#ffffff');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.brand || '#0d7f84');
}

// الوقت الحالي في الرياض بالدقائق
const riyadhNow = () => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const g = t => +p.find(x => x.type === t).value;
  return g('hour') * 60 + g('minute');
};
const mins = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return (h % 24) * 60 + (m || 0); };
export const clock12 = (s, lang) => {
  let [h, m] = String(s || '0:0').split(':').map(Number); h = h % 24;
  const ap = lang === 'en' ? (h < 12 ? 'AM' : 'PM') : (h < 12 ? 'ص' : 'م');
  const hh = h % 12 || 12;
  return `<span class="num">${hh}:${String(m || 0).padStart(2, '0')}</span> ${ap}`;
};
export function openState(hours) {
  const h = (hours || [])[0];
  if (!h || !h.open || !h.close) return null;
  const now = riyadhNow(), o = mins(h.open), c = mins(h.close);
  const open = c > o ? now >= o && now < c : now >= o || now < c;
  return { open, h };
}

export function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  // يطلع فوق النوافذ المفتوحة (السلة وتفاصيل الصنف)، مو خلفها
  if (t.showPopover) { try { t.hidePopover(); } catch (e) { } try { t.showPopover(); } catch (e) { } }
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toast.t); clearTimeout(toast.h);
  toast.t = setTimeout(() => { t.classList.remove('on'); toast.h = setTimeout(() => { try { t.hidePopover?.(); } catch (e) { } }, 300); }, 2400);
}

// يصغّر الصورة ويحولها WebP قبل الحفظ
export function shrinkImage(file, max = 900, q = 0.78) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      let out = c.toDataURL('image/webp', q);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q);
      URL.revokeObjectURL(img.src); res(out);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
