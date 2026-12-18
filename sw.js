// The Nexus service worker: shows phone alerts. Upload this file next to index.html.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
function openDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('nx', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cfg');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function readCfg() {
  try {
    const db = await openDb();
    return await new Promise((res) => {
      const q = db.transaction('cfg').objectStore('cfg').get('c');
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch (e) { return null; }
}
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let body = 'You have a new notification on The Nexus.';
    const c = await readCfg();
    if (c) {
      try {
        const r = await fetch(c.core + '/notifs', { headers: { Authorization: 'Bearer ' + c.soul, 'X-User': c.user } });
        const d = await r.json();
        const n = (d.list || []).find((x) => !x.read);
        if (n) body = n.text;
      } catch (x) { /* offline: keep the generic text */ }
    }
    await self.registration.showNotification('The Nexus', { body, icon: 'icon-512.png', badge: 'icon-512.png', tag: 'nexus', renotify: true, data: { url: self.registration.scope } });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow(e.notification.data.url);
  })());
});
