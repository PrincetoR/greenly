const { BASE, launch, login, shot, ok, pick, PUBLIC, UPLOAD_TMP, read, FX } = require('./lib');
const fs = require('fs');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync(UPLOAD_TMP, png);

(async () => {
  const { browser, page } = await launch();
  // login flow จริง
  await login(page, 'admin');
  ok(new URL(page.url()).pathname === '/admin/products', `login admin → ${page.url()}`);
  ok(await page.locator('text=ผู้ดูแลระบบ').first().isVisible(), 'admin shows role');
  await shot(page, 'p2-dashboard');

  // wrong password
  await page.context().clearCookies();
  await page.goto(`${BASE}/admin/login`);
  await page.fill('#username', 'admin'); await page.fill('#password', 'wrong');
  await page.click('button[type=submit]');
  await page.waitForSelector('form [role=alert]');
  ok((await page.textContent('form [role=alert]')).includes('ไม่ถูกต้อง'), 'wrong password shows error');

  await login(page, 'admin');

  // categories: add (ฟอร์มอยู่หน้าแยก)
  await page.goto(`${BASE}/admin/categories`);
  await page.click('main a[href="/admin/categories/new"]');
  await page.fill('#cat-name', 'ทดสอบหมวด');
  ok((await page.locator('#cat-slug').count()) === 0, 'ไม่มีช่อง slug ของหมวด');
  await page.click('button[role=radio][title="ของขวัญ"]');
  await page.click('button:has-text("เพิ่มหมวดหมู่")');
  await page.waitForURL(/\/admin\/categories\?saved=1/);
  ok(await page.locator('td:has-text("ทดสอบหมวด")').first().isVisible(), 'category added appears in table');
  ok(read('categories').find((c) => c.name === 'ทดสอบหมวด').icon === 'gift', 'category icon saved (gift)');
  // categories: edit
  const row = page.locator('tr', { hasText: 'ทดสอบหมวด' });
  await row.locator('a:has-text("แก้ไข")').click();
  await page.waitForURL(/\/admin\/categories\/(?!new)[^?]+$/);
  ok(await page.locator('button[role=radio][title="ของขวัญ"][aria-checked=true]').isVisible(), 'edit form: icon preselected');
  await page.fill('#cat-name', 'ทดสอบหมวด 2');
  await page.setInputFiles('input[type=file]', UPLOAD_TMP);
  await page.waitForSelector('input[type=hidden][name=image]', { state: 'attached' });
  await page.click('button:has-text("บันทึกการแก้ไข")');
  await page.waitForURL(/\/admin\/categories\?saved=1/);
  ok(await page.locator('td:has-text("ทดสอบหมวด 2")').first().isVisible(), 'category edited');
  const editedCat = read('categories').find((c) => c.name === 'ทดสอบหมวด 2');
  const catImg = editedCat.image;
  ok(typeof catImg === 'string' && catImg.startsWith('/uploads/'), `category image uploaded (${catImg})`);
  // หน้าแรก: การ์ดหมวดใช้รูปที่อัปโหลด
  await page.goto(`${BASE}/`);
  // หน้าแรกมี 2 ลิสต์ (มือถือแบบเลื่อนข้าง + จอใหญ่ grid) — นับเฉพาะที่มองเห็น
  // เปลี่ยนชื่อหมวด = slug/URL เปลี่ยนตาม (พี่ต่อ 2026-12-08) · รูปผ่าน /_next/image (src มี path เดิมแบบ encode — 2026-12-13)
  ok((await page.locator(`main a[href="/products/category/${editedCat.slug}"]:visible img[src*="${encodeURIComponent(catImg)}"]`).count()) === 1, 'home: category card shows uploaded image');
  const catCount = read('categories').filter((c) => c.active).length; // หมวดจริงในร้าน + หมวดที่เทสต์สร้าง
  ok((await page.locator('main h2:has-text("หมวดหมู่")').locator('xpath=ancestor::section').locator('a[href^="/products/category/"]:visible').count()) === catCount, `home: ${catCount} category cards`);
  await page.goto(`${BASE}/admin/categories`);
  await shot(page, 'p2-categories');

  // products: create with upload
  await page.goto(`${BASE}/admin/products/new`);
  await page.fill('#name', 'สินค้าทดสอบ E2E');
  await page.fill('#sku', 'SKU-E2E');
  await page.fill('#price', '1,234.50');
  await page.fill('#stock', '7');
  await pick(page, '#categoryId', 'ทดสอบหมวด 2');
  await page.fill('#description', 'คำอธิบายทดสอบ');
  await page.setInputFiles('input[type=file][multiple]', UPLOAD_TMP); // ช่องรูปสินค้า — input แรกในฟอร์มเป็นปุ่มใส่รูปของช่องรายละเอียด (rich text)
  await page.waitForSelector('input[name=images]', { state: 'attached' });
  const imgPath = await page.getAttribute('input[name=images]', 'value');
  ok(imgPath && imgPath.startsWith('/uploads/'), `image uploaded → ${imgPath}`);
  ok(fs.existsSync(PUBLIC + imgPath), 'uploaded file exists on disk');
  await shot(page, 'p2-product-form');
  await page.click('button:has-text("เพิ่มสินค้า")');
  await page.waitForURL(/\/admin\/products\?saved=1/);
  ok(await page.locator('text=สินค้าทดสอบ E2E').first().isVisible(), 'product appears in list');
  const products = read('products');
  const created = products.find((p) => p.sku === 'SKU-E2E');
  ok(created && created.price === 123450, `price stored as satang = ${created?.price}`);
  ok(created && created.images[0] === imgPath, 'image path stored');
  ok(created && created.slug === 'sku-e2e', `URL สินค้ามาจาก SKU = ${created?.slug}`);

  // validation error: duplicate SKU (URL มาจาก SKU)
  await page.goto(`${BASE}/admin/products/new`);
  await page.fill('#name', 'อีกชิ้น'); await page.fill('#sku', 'sku-e2e'); await page.fill('#price', '10'); await page.fill('#stock', '1');
  await page.click('#categoryId');
  await page.locator('[role=listbox] [role=option]').first().click();
  await page.click('button:has-text("เพิ่มสินค้า")');
  await page.waitForSelector('form p[role=alert]');
  ok((await page.textContent('form p[role=alert]')).includes('รหัสสินค้า'), 'duplicate SKU error shown under field (ป้ายเรียกว่า รหัสสินค้า)');

  // toggle active + delete
  await page.goto(`${BASE}/admin/products?q=SKU-E2E`);
  await page.locator('tr', { hasText: 'SKU-E2E' }).locator('button:has-text("ปิด")').click();
  await page.waitForLoadState('networkidle');
  ok(await page.locator('tr', { hasText: 'SKU-E2E' }).locator('text=ปิดขาย').first().isVisible(), 'toggle active works');
  await page.goto(`${BASE}/admin/products/${created.id}`);
  // ลบกดสองครั้ง: ครั้งแรกขึ้น "ยืนยันการลบ ?" ครั้งที่สองลบจริง (พี่ต่อ 2026-12-13)
  await page.click('button:has-text("ลบสินค้า")');
  ok(await page.locator('button:has-text("ยืนยันการลบ ?")').isVisible(), 'กดลบครั้งแรกขึ้นยืนยันการลบ');
  await page.click('button:has-text("ยืนยันการลบ ?")');
  await page.waitForURL(/\/admin\/products$/);
  ok(!(await page.locator('text=SKU-E2E').count()), 'product deleted');

  // delete category (now empty)
  await page.goto(`${BASE}/admin/categories`);
  page.once('dialog', (d) => d.accept());
  await page.locator('tr', { hasText: 'ทดสอบหมวด 2' }).locator('button:has-text("ลบ")').click();
  await page.waitForLoadState('networkidle');
  ok(!(await page.locator('td:has-text("ทดสอบหมวด 2")').count()), 'category deleted');
  // delete category in use → warning
  page.once('dialog', (d) => d.accept());
  const busy = page.locator('tr', { hasText: FX.categories.drinks.name }).locator('button:has-text("ลบ")');
  ok(await busy.isDisabled(), 'delete disabled for category in use');

  // staff cannot see promotions menu, but can reach products
  await page.context().clearCookies();
  await login(page, 'staff', 'staff1234');
  ok(!(await page.locator('nav a[href="/admin/promotions"]').count()), 'staff: no promotions menu');
  await page.goto(`${BASE}/admin/products`);
  ok(page.url().endsWith('/admin/products'), 'staff can open products');

  // mobile shell
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/admin/products`);
  // มือถือหลังบ้าน: ตะกร้า + hamburger (พี่ต่อสั่ง 2026-12-08)
  ok((await page.locator('header a[href="/cart"]').isVisible()) && (await page.locator('button[aria-label="เปิดเมนู"]').isVisible()), 'mobile admin: ตะกร้า + hamburger');
  ok((await page.locator('nav[aria-label="เมนูมือถือ"] a').count()) === 5, 'mobile admin: มีแถบเมนูล่าง 5 ปุ่ม');
  await page.click('button[aria-label="เปิดเมนู"]');
  ok(await page.locator('#mobile-menu a[href="/admin/orders"]').isVisible(), 'mobile drawer opens with menu');
  // staff login → ทางเข้าการจัดการอยู่บน header มือถือ
  await page.goto(`${BASE}/`);
  await page.waitForLoadState('networkidle');
  ok((await page.locator('header a[aria-label="การจัดการ"]').isVisible()) && (await page.locator('header a[aria-label="โปรไฟล์"]').isVisible()), 'mobile: staff เห็นการจัดการและโปรไฟล์บน header');
  await page.goto(`${BASE}/admin/products`);
  await shot(page, 'p2-mobile-products');
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 375, `no horizontal scroll on mobile (scrollWidth=${sw})`);

  fs.rmSync(PUBLIC + imgPath, { force: true });
  await browser.close();
})().catch((e) => { console.error('💥', e); process.exit(1); });
