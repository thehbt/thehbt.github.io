// تحديثات جاهزة يجهزها المساعد في updates.json
// الزبون يشوفها على طول، ولما يدخل صاحب المقهى لوحة التحكم تنحفظ في قاعدة البيانات مرة وحدة
// كل تحديث له رقم، وما يتطبق مرتين

export async function pendingUpdates(data) {
  try {
    const r = await fetch('updates.json', { cache: 'no-cache' });
    if (!r.ok) return [];
    const list = await r.json();
    const done = new Set(data.settings?.applied || []);
    return Array.isArray(list) ? list.filter(u => u && u.id && !done.has(u.id)) : [];
  } catch (e) { return []; }
}

export function applyUpdates(data, list) {
  const C = data.catalog;
  for (const u of list) {
    for (const g of u.groups || []) {
      const i = C.groups.findIndex(x => x.id === g.id);
      if (i >= 0) Object.assign(C.groups[i], g); else C.groups.push(g);
    }
    for (const p of u.items || []) {
      const it = C.items.find(x => x.id === p.id);
      if (it) Object.assign(it, p);
      else C.items.push({ sizes: [], groups: [], badges: [], allergens: null, ingredients: { ar: '', en: '' }, avail: {}, ...p });
    }
    data.settings = { ...(data.settings || {}), applied: [...(data.settings?.applied || []), u.id] };
  }
  return data;
}

// يحمّل البيانات ويطبق التحديثات الجديدة عليها
export async function loadWithUpdates(db) {
  const data = await db.load();
  const list = await pendingUpdates(data);
  if (list.length) applyUpdates(data, list);
  return { data, applied: list };
}
