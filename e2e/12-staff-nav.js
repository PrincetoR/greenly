// เมนู "การจัดการ" ใน header หน้าร้าน: login หลังบ้าน (admin/staff) หรือ guest ในโหมดพัฒนา (DEMO_MODE)
const { BASE, launch, login, ok } = require('./lib');

(async () => {
  const { browser, page } = await launch();
  await page.goto(`${BASE}/`);
  ok(await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/admin"]').isVisible(), 'ไม่ได้ login (DEMO_MODE): เห็นเมนูการจัดการ');

  for (const [user, pass] of [['staff', 'staff1234'], ['admin', 'admin1234']]) {
    await page.context().clearCookies();
    await login(page, user, pass);
    await page.goto(`${BASE}/`);
    const items = await page.locator('header nav[aria-label="เมนูหลัก"] a:not([href="/"])').allTextContents();
    ok(JSON.stringify(items.map((t) => t.trim())) === JSON.stringify(['สินค้าทั้งหมด', 'โปรโมชัน', 'บทความ', 'การจัดการ', ...(user === 'admin' ? ['บัญชี'] : [])]), `${user}: เมนู ${items.join(' · ')}`);
    // แถบสถานะโชว์ชื่อที่แสดงของบัญชี (ไม่ใช่ username — พี่ต่อสั่ง 2026-09-15)
    ok((await page.locator('nav[aria-label="แถบสถานะ"] a[href="/account"]').textContent()).trim() === { admin: 'ผู้ดูแลระบบ', staff: 'พนักงานร้าน' }[user], `${user}: แถบสถานะแสดงชื่อบัญชี`);
    // "| ออกจากระบบ" ต่อท้ายชื่อ (พี่ต่อสั่ง 2026-09-15)
    const tail = await page.evaluate(() => { const nav = document.querySelector('nav[aria-label="แถบสถานะ"]'); const items = [...nav.children].slice(-3); return items.map((el) => el.textContent.trim()); });
    ok(tail[1] === '|' && tail[2] === 'ออกจากระบบ' && (await page.locator('nav[aria-label="แถบสถานะ"] form button:has-text("ออกจากระบบ")').isVisible()), `${user}: แถบสถานะ ${tail.join(' ')}`);
    await page.click('header nav[aria-label="เมนูหลัก"] a[href="/admin"]');
    await page.waitForURL(/\/admin$/);
    ok(await page.locator('main aside nav ul a[aria-current=page][href="/admin"]').isVisible(), `${user}: กดการจัดการ → แดชบอร์ด`);
  }

  // logout แล้วเมนูหาย
  await page.click('main button:has-text("ออกจากระบบ")');
  await page.waitForURL((u) => u.pathname === '/');
  ok(await page.locator('nav[aria-label="แถบสถานะ"] a[href="/account?login=1"]').isVisible(), 'logout → หน้าแรก · กลับเป็น guest');

  // มือถือ: staff login → แถบเมนูล่างช่องขวาสุดเป็น การจัดการ (แทนโปรไฟล์) · header หน้าร้านไม่มี hamburger (พี่ต่อสั่ง 2026-09-15)
  await login(page, 'staff', 'staff1234');
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/`);
  await page.waitForLoadState('networkidle');
  ok(!(await page.locator('button[aria-label="เปิดเมนู"]').isVisible()) && (await page.locator('nav[aria-label="เมนูมือถือ"] a[href="/admin"][aria-label="การจัดการ"]').isVisible()), 'มือถือ: staff เห็นแท็บ การจัดการ ที่แถบล่าง · ไม่มี hamburger หน้าร้าน');
  await page.click('nav[aria-label="เมนูมือถือ"] a[href="/admin"]');
  await page.waitForURL(/\/admin$/);
  ok((await page.locator('button[aria-label="เปิดเมนู"]').isVisible()) && (await page.locator('header a[href="/cart"]').isVisible()), 'มือถือหลังบ้าน: ตะกร้า + hamburger');
  await browser.close();
})().catch((e) => { console.error('💥', e); process.exit(1); });
