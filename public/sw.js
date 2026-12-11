/*
 * เก็บเฉพาะของที่ไม่เปลี่ยนตามเวลา: โค้ด ฟอนต์ รูป และหน้าออฟไลน์
 * ห้ามเก็บ HTML ข้อมูลหน้า (RSC) หรือ API — ราคา สต็อก ตะกร้า การชำระเงิน ต้องมาจากเซิร์ฟเวอร์เสมอ
 * แก้ offline.html หรือกติกาการเก็บ ให้เลื่อนเลข VERSION เครื่องลูกค้าจะทิ้งของเก่าเอง
 */
const VERSION = 'v1';
const OFFLINE = `offline-${VERSION}`;
const STATIC = `static-${VERSION}`;
const IMAGES = `images-${VERSION}`;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(OFFLINE).then((cache) => cache.add(new Request('/offline.html', { cache: 'reload' }))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => ![OFFLINE, STATIC, IMAGES].includes(n)).map((n) => caches.delete(n)));
      // ไม่ให้การเปิดหน้าต้องรอ service worker ตื่นก่อน
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

async function store(name, request, response, limit) {
  const cache = await caches.open(name);
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map((key) => cache.delete(key)));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return (await event.preloadResponse) || (await fetch(request));
        } catch {
          return (await caches.match('/offline.html')) || Response.error();
        }
      })(),
    );
    return;
  }

  // ชื่อไฟล์มี hash — เนื้อหาไม่มีวันเปลี่ยน ใช้ของในเครื่องได้เลย
  const immutable = url.pathname.startsWith('/_next/static/');
  const image = ['/seed/', '/uploads/', '/icons/'].some((prefix) => url.pathname.startsWith(prefix));
  if (!immutable && !image) return;

  event.respondWith(
    (async () => {
      const hit = await caches.match(request);
      if (hit && immutable) return hit;
      const fresh = fetch(request).then((response) => {
        if (response.status === 200) {
          event.waitUntil(store(immutable ? STATIC : IMAGES, request, response.clone(), immutable ? 200 : 80));
        }
        return response;
      });
      if (!hit) return fresh;
      // รูปที่เคยเห็นแสดงทันที แล้วค่อยเช็คของใหม่เงียบ ๆ ไว้ใช้ครั้งหน้า
      event.waitUntil(fresh.catch(() => {}));
      return hit;
    })(),
  );
});
