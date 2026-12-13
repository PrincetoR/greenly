// หลังบ้านใช้ header หน้าร้าน + คอลัมน์เมนูกว้างเท่าคอลัมน์หมวดหน้าร้าน
const { BASE, launch, login, shot, ok } = require('./lib');

const box = (page, sel) => page.locator(sel).first().boundingBox();
const near = (a, b) => Math.abs(a - b) < 0.5;

(async () => {
  const { browser, page } = await launch();
  await login(page, 'admin', 'admin1234');

  // เส้นอ้างอิงจากหน้าสินค้าทั้งหมด
  await page.goto(`${BASE}/products`);
  const shopNav = await box(page, 'main aside nav');

  await page.goto(`${BASE}/admin`);
  ok(await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/admin"][aria-current=page]').isVisible(), 'หลังบ้านใช้ header หน้าร้าน · เมนูการจัดการ active');
  const labels = await page.locator('main aside nav ul a').allTextContents();
  ok(JSON.stringify(labels.map((t) => t.trim())) === JSON.stringify(['แดชบอร์ด', 'สินค้าทั้งหมด', 'หมวดหมู่', 'สติกเกอร์', 'โปรโมชัน', 'โฆษณา', 'บทความ', 'สีเว็บไซต์', 'ตั้งค่าร้าน']), `เมนู: ${labels.join(' · ')}`);
  ok((await page.getAttribute('main aside nav ul a[aria-current=page]', 'href')) === '/admin', 'แดชบอร์ด active');

  const card = await box(page, 'main aside nav');
  const first = await box(page, 'main aside nav ul a');
  const pill = await box(page, 'header nav[aria-label="เมนูหลัก"] a[href="/products"]');
  const logo = await box(page, 'header nav[aria-label="เมนูหลัก"] a[href="/"]');
  const promo = await box(page, 'header nav[aria-label="เมนูหลัก"] a[href="/promotions"]');
  const content = await box(page, 'main > div > div.min-w-0');
  const kpi = await box(page, 'main > div > div.min-w-0 .grid > *');

  ok(['x', 'width'].every((k) => near(card[k], shopNav[k])), `card เมนูตำแหน่งแนวนอน/กว้างเท่าคอลัมน์หมวดหมู่ (${card.x},${card.width})`);
  // เมนู header ต่อจากโลโก้ 20px ไม่ผูกกับแนวแผงข้างแล้ว (พี่ต่อ 2026-12-09 — ยกเลิกกฎเส้นแนวตั้งร่วมกับแผงหมวดหมู่)
  ok(near(pill.x - (logo.x + logo.width), 20), `"สินค้าทั้งหมด" ห่างโลโก้ 20px (${pill.x - (logo.x + logo.width)})`);
  ok(promo.x > pill.x + pill.width && near(promo.y, pill.y), `"โปรโมชัน" ต่อจาก "สินค้าทั้งหมด" แถวเดียวกัน (${promo.x} > ${pill.x + pill.width})`);
  ok(near(kpi.y, card.y) && near(kpi.x, content.x), `แดชบอร์ดไม่มีหัวข้อ — card KPI แรกขอบบน/ซ้ายตรง card เมนู (${kpi.x},${kpi.y} / ${content.x},${card.y})`);
  ok((await page.locator('main h1').count()) === 0, 'แดชบอร์ดไม่มี h1');
  // หน้าอื่นไม่มีหัวข้อ: แถวเครื่องมือบรรทัดแรกขอบบนตรงแผงเมนู
  await page.goto(`${BASE}/admin/orders`);
  const chip = await box(page, 'main a[href="/admin/orders"].rounded-full');
  ok(near(chip.y, card.y), `หน้าคำสั่งซื้อ: ชิปแถวแรกขอบบนตรงแผงเมนู (${chip.y} / ${card.y})`);
  // คำสั่งซื้อ · จัดส่ง · การชำระเงิน · ผู้ใช้ อยู่ใต้เมนูบัญชี (พี่ต่อ 2026-12-11)
  const accLabels = await page.locator('main aside nav[aria-label="เมนูบัญชี"] ul a').allTextContents();
  ok(JSON.stringify(accLabels.map((t) => t.trim())) === JSON.stringify(['ภาพรวม', 'เงินเข้า', 'เงินออก', 'คำสั่งซื้อ', 'จัดส่ง', 'การชำระเงิน', 'ผู้ใช้']), `เมนูบัญชี: ${accLabels.join(' · ')}`);
  ok(await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/admin/accounting"][aria-current=page]').isVisible(), 'หน้าคำสั่งซื้อ → header "บัญชี" active');
  await page.goto(`${BASE}/admin`);
  await shot(page, 'p13-admin-aside');

  // sticky เหมือนหน้าสินค้า
  await page.goto(`${BASE}/admin/products`);
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(150);
  ok(near((await box(page, 'main aside nav')).y, 105), 'เลื่อนแล้ว card เมนูติดใต้ header ที่ 105');
  ok((await page.getAttribute('main aside nav ul a[aria-current=page]', 'href')) === '/admin/products', 'หน้าสินค้า → เมนูสินค้า active');

  // staff เห็นเมนูน้อยกว่า
  await page.context().clearCookies();
  await login(page, 'staff', 'staff1234');
  const staffLabels = await page.locator('main aside nav ul a').allTextContents();
  ok(JSON.stringify(staffLabels.map((t) => t.trim())) === JSON.stringify(['แดชบอร์ด', 'สินค้าทั้งหมด', 'หมวดหมู่', 'สติกเกอร์', 'บทความ']), `staff: ${staffLabels.join(' · ')}`);
  ok((await page.textContent('main aside > div')).includes('พนักงาน'), 'card ผู้ใช้แสดง role');
  // staff ไม่มีสิทธิ์การเงิน: เมนูบัญชีพาไปคำสั่งซื้อ ไม่มีภาพรวม/เงินเข้า-ออก
  await page.goto(`${BASE}/admin/orders`);
  const staffAcc = await page.locator('main aside nav[aria-label="เมนูบัญชี"] ul a').allTextContents();
  ok(JSON.stringify(staffAcc.map((t) => t.trim())) === JSON.stringify(['คำสั่งซื้อ', 'จัดส่ง']), `staff เมนูบัญชี: ${staffAcc.join(' · ')}`);
  ok(await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/admin/orders"][aria-current=page]').isVisible(), 'staff: header "บัญชี" ชี้คำสั่งซื้อ');

  // มือถือ: ซ่อน card → เมนูหลังบ้านอยู่ใน drawer ของ header + ออกจากระบบ
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/admin/orders`);
  ok(!(await page.locator('main aside').isVisible()), 'มือถือ: ซ่อน card เมนู');
  await page.click('button[aria-label="เปิดเมนู"]');
  ok(await page.locator('#mobile-menu a[href="/admin/orders"][aria-current=page]').isVisible(), 'มือถือ: เมนูหลังบ้านใน drawer · หน้าปัจจุบัน active');
  await shot(page, 'p13-admin-mobile-drawer');
  await page.click('#mobile-menu button:has-text("ออกจากระบบ")');
  await page.waitForURL((u) => u.pathname === '/');
  ok(new URL(page.url()).pathname === '/', 'มือถือ: ออกจากระบบจาก drawer → หน้าแรก');
  await browser.close();
})().catch((e) => { console.error('💥', e); process.exit(1); });
