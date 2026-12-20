// يوجّه الصفحة حسب الرابط: #admin للوحة التحكم، #اسم-المقهى للمنيو، وبدونها صفحة اختيار الفرع
import { store } from './store.js';
import { showMenu, showPicker } from './menu.js';
import { carStop } from './order.js';
import { loadWithUpdates } from './updates.js';

const app = document.getElementById('app');

async function route() {
  const h = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase();
  if (h.startsWith('c-')) return; // روابط الأقسام داخل الصفحة
  document.getElementById('sheet')?.close();
  if (h === 'admin' || h === 'orders') carStop();
  if (h === 'admin') {
    const { showAdmin } = await import('./admin.js');
    return showAdmin(app);
  }
  if (h === 'orders') {
    const { showOrders } = await import('./orders-screen.js');
    return showOrders(app);
  }
  const [slug, mode] = h.split('/');
  const db = await store();
  const { data } = await loadWithUpdates(db);
  const cafes = data.branches || [];
  const cafe = cafes.find(c => c.slug === slug && c.active !== false) || (cafes.filter(c => c.active !== false).length === 1 && !slug ? cafes[0] : null);
  if (cafe) showMenu(app, cafe, data, { car: mode === 'car' });
  else showPicker(app, cafes);
}

addEventListener('hashchange', route);
route().catch(e => { app.innerHTML = '<p class="boot">صار خطأ في تحميل المنيو، حدّث الصفحة.</p>'; console.error(e); });
