// การ์ดสินค้า: แถวราคามีหัวใจ + ใส่ตะกร้า กดได้เลยไม่ต้องเข้าหน้าสินค้า
const { BASE, launch, ok, shot, read, write, FX } = require('./lib');
const fs = require('fs');

const CAT = `/products/category/${encodeURIComponent(FX.categories.snacks.slug)}`;

(async () => {
  write('carts', '{}');
  write('wishlists', '{}');
  const { browser, page } = await launch();
  await page.goto(`${BASE}${CAT}`);
  await page.waitForLoadState('networkidle'); // รอ hydrate — แถวเลื่อนข้างเพิ่มจุดบอกหน้าหลัง mount ทำให้ตำแหน่งขยับ

  // .group:has(h3) = การ์ดสินค้า (สไลด์หน้าแรกก็เป็น .group)
  const card = page.locator('.group:has(h3)', { hasText: FX.snack.name }).first();
  // หัวใจกับตะกร้าอยู่แถวเดียวกับราคา (แนวตั้งใกล้กัน) และเรียง หัวใจ → ตะกร้า
  const priceBox = await card.locator('span.font-bold').first().boundingBox();
  const heartBox = await card.locator('button[aria-label="เพิ่มในรายการโปรด"]').boundingBox();
  const cartBox = await card.locator('button[aria-label="ใส่ตะกร้า"]').boundingBox();
  ok(Math.abs(priceBox.y + priceBox.height / 2 - (heartBox.y + heartBox.height / 2)) < 20, 'หัวใจอยู่ระดับเดียวกับราคา');
  ok(heartBox.x < cartBox.x && Math.abs(heartBox.y - cartBox.y) < 2, 'ตะกร้าอยู่ถัดจากหัวใจ');

  // ใส่ตะกร้าจากหน้ารายการ 2 ครั้ง → badge 2, ยังอยู่หน้าเดิม
  await card.locator('button[aria-label="ใส่ตะกร้า"]').click();
  await page.waitForSelector('button[aria-label="ใส่ตะกร้าแล้ว"]');
  ok(true, 'กดแล้วโชว์เครื่องหมายถูก');
  await page.waitForFunction(() => document.querySelector('header a[title="ตะกร้า"] span')?.textContent === '1');
  await page.waitForSelector('button[aria-label="ใส่ตะกร้าแล้ว"]', { state: 'detached' });
  await card.locator('button[aria-label="ใส่ตะกร้า"]').click();
  await page.waitForFunction(() => document.querySelector('header a[title="ตะกร้า"] span')?.textContent === '2');
  ok(new URL(page.url()).pathname === CAT, 'ยังอยู่หน้ารายการ ไม่ต้องเข้าหน้าสินค้า');
  const cartItems = Object.values(read('carts'))[0].items;
  ok(cartItems.length === 1 && cartItems[0].qty === 2, 'ตะกร้า server มี 2 ชิ้น');
  await shot(page, 'p11-card-actions');

  // สินค้าหมด → ปุ่มตะกร้ากดไม่ได้
  const products = read('products');
  const target = products.find((p) => p.id === FX.plain.id);
  const stock = target.stock;
  target.stock = 0;
  write('products', products);
  await page.goto(`${BASE}/products?q=${encodeURIComponent(FX.plain.name)}`);
  const dead = page.locator('.group:has(h3)', { hasText: FX.plain.name }).first().locator('button[aria-label="สินค้าหมด"]');
  ok(await dead.isDisabled(), 'สินค้าหมด → ปุ่มใส่ตะกร้า disabled');
  target.stock = stock;
  write('products', products);

  // มือถือ 2 คอลัมน์ไม่ล้น
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/products`);
  ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'mobile no h-scroll');
  const c = page.locator('.group').first();
  const cb = await c.boundingBox();
  const bb = await c.locator('button[aria-label="ใส่ตะกร้า"]').boundingBox();
  ok(bb.x + bb.width <= cb.x + cb.width + 1, 'ปุ่มไม่ล้นขอบการ์ดบนมือถือ');
  await page.screenshot({ path: `${require('./lib').SHOT}/p11-mobile-cards.png`, caret: 'initial' });
  await browser.close();
  write('carts', '{}');
})().catch((e) => { console.error('💥', e); process.exit(1); });
