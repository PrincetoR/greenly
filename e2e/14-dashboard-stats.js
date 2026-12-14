// แดชบอร์ดยอดขาย (/admin/sales ใต้บัญชี — พี่ต่อ 2026-12-14) = KPI 4 ใบ + การ์ดยอดขายราย วัน/เดือน/ปี (การ์ดโปร/หมวด/สินค้าขายดีเอาออกแล้ว — พี่ต่อ 2026-12-11) — run-all ตั้ง fixture แบบ --history (ประวัติออเดอร์ 24 เดือนจากสินค้าจริง + ป๊อปอัปเปิด)
const { BASE, launch, login, shot, ok, read } = require('./lib');

(async () => {
  const orders = read('orders');
  ok(orders.length > 300, `มีประวัติออเดอร์ (${orders.length})`);

  const { browser, page } = await launch();

  // หน้าแรก: ป๊อปอัปเด้งครั้งแรก (fixture --history เปิดไว้) → ปิด → โหลดใหม่ไม่เด้ง (วันละครั้ง) → ?popup=1 บังคับโชว์
  await page.goto(`${BASE}/`);
  await page.waitForSelector('[role=dialog][aria-labelledby=welcome-popup-title]');
  // ป๊อปอัปเป็นรูปอย่างเดียว (ข้อความอยู่ในภาพ — พี่ต่อ 2026-12-11) ชื่อสำหรับโปรแกรมอ่านหน้าจอเป็นค่าเริ่มต้น "ประกาศ"
  ok((await page.locator('[role=dialog] img[src*="popup-hello"]').count()) === 1, 'ป๊อปอัปตอนเข้าเว็บเด้งครั้งแรก (รูปป๊อปอัป)');
  ok((await page.locator('[role=dialog] a[href="/promotions"]').count()) === 1 && (await page.locator('[role=dialog] button').count()) === 1, 'ป๊อปอัป: คลิกรูป/เนื้อหาไปลิงก์ได้ ไม่มีปุ่ม (มีแค่กากบาท)');
  ok(Math.round((await page.locator('[role=dialog]').boundingBox()).width) === 480, 'ป๊อปอัปกว้าง 480 ตามตั้งค่า');
  await page.click('[role=dialog] button[aria-label="ปิด"]');
  await page.reload();
  await page.waitForTimeout(800);
  ok((await page.locator('[role=dialog]').count()) === 0, 'ปิดแล้วโหลดใหม่ไม่เด้ง (วันละครั้ง)');
  await page.goto(`${BASE}/?popup=1`);
  await page.waitForSelector('[role=dialog]');
  ok(true, '?popup=1 บังคับโชว์ (ดูตัวอย่างจากหลังบ้าน)');
  await page.keyboard.press('Escape');
  ok((await page.locator('[role=dialog]').count()) === 0, 'Esc ปิดป๊อปอัป');

  // สไลด์: กดถัดไปแล้วใบถัดไปแสดง (ไม่มีจุดบอกตำแหน่งแล้ว — พี่ต่อ 2026-12-13) · คลิกสไลด์ไปตามลิงก์
  await page.goto(`${BASE}/`);
  ok((await page.locator('[aria-roledescription=slide]').count()) === 4 && (await page.locator('[role=tab][aria-label^="สไลด์"]').count()) === 0, 'สไลด์แบนเนอร์ 4 ใบ (ใบที่ 5 ปิดไว้) ไม่มีจุด');
  ok((await page.locator('[aria-label="แบนเนอร์เล็ก"] a:not([aria-hidden]):visible').count()) === 2, 'ภาพขวา 4 ภาพ เห็นทีละ 2 ช่อง (เลื่อนขึ้นวน) คลิกได้');
  const hero = await page.evaluate(() => {
    const c = document.querySelector('[aria-roledescription=carousel]').getBoundingClientRect();
    const side = document.querySelector('[aria-label="แบนเนอร์เล็ก"]').getBoundingClientRect();
    const band = document.querySelector('[aria-roledescription=carousel]').closest('.bg-surface').getBoundingClientRect();
    const header = document.querySelector('header').getBoundingClientRect();
    return { left: Math.round(c.left), right: Math.round(side.right), bandLeft: band.left, bandRight: band.right, bandTop: band.top, headerBottom: header.bottom, borderTop: getComputedStyle(document.querySelector('[aria-roledescription=carousel]').closest('.bg-surface')).borderTopWidth };
  });
  const hb = () => page.evaluate(() => getComputedStyle(document.querySelector('header')).borderBottomColor);
  const fade = () => page.evaluate(() => Number(document.querySelector('[data-hero-content]').style.opacity));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => document.querySelector('[data-hero-content]')?.style.opacity === '1'); // รอ HeroHeaderSync ตั้งค่ารอบแรก
  ok((await hb()) === 'rgba(0, 0, 0, 0)' && (await fade()) === 1, 'อยู่บนสุด: เส้นล่าง header โปร่ง · แบนเนอร์ชัด 100%');
  const bandH = await page.evaluate(() => document.querySelector('[data-hero-band]').getBoundingClientRect().height);
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(bandH * 0.15));
  await page.waitForTimeout(150);
  ok(Math.abs((await fade()) - 0.5) < 0.05 && (await hb()) === 'rgba(0, 0, 0, 0)', `เลื่อน 15% ของแถบ: จาง 50% · เส้น header ยังไม่โผล่ (opacity ${await fade()})`);
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(bandH * 0.3) + 2);
  await page.waitForTimeout(150);
  ok((await fade()) === 0 && (await hb()) === 'rgba(0, 0, 0, 0)', 'เลื่อน 30%: จางหมด · เส้น header ยังไม่โผล่ (เส้นล่างของแถบยังทำหน้าที่อยู่)');
  // เส้นล่างของแถบขึ้นมาถึงขอบล่าง header sticky (สูง 65) เมื่อ scrollY = bandBottom(ตอนบนสุด) − 65 → header รับช่วงเส้นต่อ
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  const reach = await page.evaluate(() => Math.round(document.querySelector('[data-hero-band]').getBoundingClientRect().bottom - document.querySelector('header').getBoundingClientRect().bottom)); // header ติดใต้แถบสถานะ sticky (--bar-h) ไม่ใช่ที่ 0
  await page.evaluate((y) => window.scrollTo(0, y - 5), reach);
  await page.waitForTimeout(150);
  ok((await hb()) === 'rgba(0, 0, 0, 0)', 'ก่อนเส้นแถบถึง header 5px: เส้น header ยังโปร่ง');
  await page.evaluate((y) => window.scrollTo(0, y + 2), reach);
  await page.waitForTimeout(150);
  ok((await hb()) !== 'rgba(0, 0, 0, 0)', 'เส้นแถบขึ้นมาถึง header → เส้น header รับช่วงต่อ');
  // เลื่อนจนหัวข้อหมวดหมู่อยู่ใต้ header 16px: เส้นแถบอยู่ใต้ header แล้ว → เส้น header ต้องแสดง
  await page.evaluate(() => { const s = document.querySelector('main h2').closest('section'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 81); });
  await page.waitForTimeout(150);
  ok((await hb()) !== 'rgba(0, 0, 0, 0)', 'หัวข้อหมวดหมู่ใต้ header: เส้น header แสดง');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  ok((await fade()) === 1 && (await hb()) === 'rgba(0, 0, 0, 0)', 'กลับบนสุด: ชัด 100% เส้นโปร่งอีกครั้ง');
  ok(hero.left === 80 && hero.right === 1200 && hero.bandLeft === 0 && hero.bandRight === 1280 && hero.bandTop === hero.headerBottom && hero.borderTop === '0px', `แถบแบนเนอร์ขาวสุดจอ ต่อจาก header ไม่มีเส้นบน · เนื้อหา 80–1200 (${JSON.stringify(hero)})`);
  await page.hover('[aria-roledescription=carousel]');
  // สไลด์เลื่อนเองทุก 5 วิ — เทสต์ด้านบนใช้เวลานานพอให้เลื่อนไปแล้ว จึงเทียบกับใบปัจจุบัน (hover แล้วหยุดเลื่อนเอง)
  const cur = await page.locator('[aria-roledescription=slide]').evaluateAll((els) => els.findIndex((e) => e.getAttribute('aria-hidden') !== 'true'));
  await page.click('button[aria-label="สไลด์ถัดไป"]');
  await page.waitForTimeout(800);
  const nextNo = ((cur + 1) % 4) + 1;
  ok((await page.locator('[aria-roledescription=slide]').nth(nextNo - 1).getAttribute('aria-hidden')) !== 'true', `กดถัดไป → สไลด์ ${nextNo}`);
  ok((await page.locator('[aria-roledescription=slide]').nth(1).locator('a[href="/products/new"]').count()) === 1 && (await page.locator('[aria-roledescription=slide] a button, [aria-roledescription=slide] a span[class*="bg-brand"]').count()) === 0, 'สไลด์ 2 คลิกทั้งภาพไป /products/new ไม่มีปุ่ม');
  ok((await page.locator('h1').count()) === 1, 'หน้าแรกยังมี h1 (ซ่อนไว้)');

  // หน้าแรก: สินค้าขายดีอยู่ระหว่างสินค้าแนะนำกับสินค้าใหม่ (จัดอันดับจากออเดอร์จริง)
  await page.goto(`${BASE}/`);
  const homeH2 = (await page.locator('main h2').allTextContents()).map((t) => t.trim());
  ok(JSON.stringify(homeH2) === JSON.stringify(['หมวดหมู่', 'Flash Sale', 'โปรโมชันตอนนี้', 'สินค้าแนะนำ', 'สินค้าขายดี', 'สินค้าใหม่']), `หน้าแรก: ลำดับ หมวดหมู่ · Flash Sale · โปรโมชันตอนนี้ · สินค้าแนะนำ · สินค้าขายดี · สินค้าใหม่ (${homeH2.join(' · ')})`);
  // ป้ายอันดับ = สติกเกอร์ "สินค้าขายดี" ผูกกลุ่มขายดี ข้อความ {อันดับ} (สินค้าเดียวกันขึ้นได้หลายส่วนของหน้าแรก)
  ok((await page.locator('span.sr-only:text-is("สินค้าขายดี อันดับ 1")').count()) >= 1 && (await page.locator('span.sr-only:text-is("สินค้าขายดี อันดับ 8")').count()) >= 1, 'หน้าแรก: การ์ดขายดีมีสติกเกอร์อันดับ 1–8');

  await login(page, 'admin', 'admin1234');

  // หลังบ้าน › หน้าแรก: แก้ความกว้างป๊อปอัปเป็น 640 → หน้าแรกใช้ค่าใหม่
  await page.goto(`${BASE}/admin/homepage`);
  // หลังบ้านโฆษณาเป็นตาราง (พี่ต่อ 2026-12-11): ค่าเริ่มต้น 1 + สไลด์ใหญ่ 5 (ปิด 1) + ภาพเล็ก 4 + ป๊อปอัป 1
  ok((await page.locator('main tbody tr:has(a[href*="edit="])').count()) === 11, 'หลังบ้าน: รายการ 11 (ค่าเริ่มต้น 1 + สไลด์ใหญ่ 5 + ภาพเล็ก 4 + ป๊อปอัป 1)');
  await page.goto(`${BASE}/admin/homepage?edit=popup`);
  await page.fill('#popup-width', '640');
  await page.click('button:has-text("บันทึกป๊อปอัป")');
  await page.waitForURL(/saved=popup/);
  await page.goto(`${BASE}/?popup=1`);
  await page.waitForSelector('[role=dialog]');
  ok(Math.round((await page.locator('[role=dialog]').boundingBox()).width) === 640, 'ป๊อปอัปกว้าง 640 หลังแก้ในหลังบ้าน');
  await page.keyboard.press('Escape');
  await page.goto(`${BASE}/admin/homepage?edit=popup`);
  await page.fill('#popup-width', '480');
  await page.click('button:has-text("บันทึกป๊อปอัป")');
  await page.waitForURL(/saved=popup/);

  // รายวัน (ค่าเริ่มต้น)
  await page.goto(`${BASE}/admin/sales`);
  ok((await page.locator('main h1:not(.sr-only)').count()) === 0 && (await page.evaluate(() => document.querySelector('main .grid')?.children.length)) === 4, 'KPI 4 ใบ ไม่มีหัวข้อที่มองเห็น');
  ok((await page.locator('main h2').allTextContents()).map((t) => t.trim()).join('|') === 'ยอดขาย', 'การ์ดสถิติใบเดียว: ยอดขาย (พี่ต่อเอาการ์ดโปร/หมวด/สินค้าขายดีออก 2026-12-11)');
  ok((await page.locator('ul[aria-label="ยอดขายต่อช่วง"] > li').count()) === 30, 'รายวัน: กราฟ 30 แท่ง');
  ok((await page.locator('nav[aria-label="ช่วงเวลา"] a[aria-current=page]').textContent()).trim() === 'รายวัน', 'แท็บรายวัน active');
  const revenueText = await page.locator('main h2:has-text("ยอดขาย")').locator('xpath=ancestor::div[contains(@class,"rounded-card")]').locator('p.text-2xl').first().textContent();
  ok(/^฿[\d,]+/.test(revenueText.trim()), `ยอดขาย 30 วัน = ${revenueText.trim()}`);
  await shot(page, 'p14-dashboard-day');

  // รายเดือน / รายปี
  await page.click('nav[aria-label="ช่วงเวลา"] a:has-text("รายเดือน")');
  await page.waitForURL(/range=month/);
  ok((await page.locator('ul[aria-label="ยอดขายต่อช่วง"] > li').count()) === 12, 'รายเดือน: กราฟ 12 แท่ง');
  await shot(page, 'p14-dashboard-month');
  await page.click('nav[aria-label="ช่วงเวลา"] a:has-text("รายปี")');
  await page.waitForURL(/range=year/);
  ok((await page.locator('ul[aria-label="ยอดขายต่อช่วง"] > li').count()) === 5, 'รายปี: กราฟ 5 แท่ง');
  const yearLabels = await page.locator('main figure > ul li').allTextContents();
  ok(yearLabels.every((t) => /^25\d\d$/.test(t.trim())), `รายปี: ป้ายเป็น พ.ศ. (${yearLabels.join(' ')})`);

  // คำสั่งซื้อทยอยโหลด: ชุดแรก 20 แถว เลื่อนแล้วมาเพิ่ม (แทนการแบ่งหน้า — พี่ต่อ 2026-12-10)
  await page.goto(`${BASE}/admin/orders`);
  const orderRowsOnly = page.locator('tbody tr:not([data-bone])');
  ok((await orderRowsOnly.count()) === 20, 'คำสั่งซื้อ: ชุดแรก 20 แถว');
  for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 3000); await page.waitForTimeout(400); }
  ok((await orderRowsOnly.count()) > 20, 'คำสั่งซื้อ: เลื่อนแล้วโหลดเพิ่ม');

  // มือถือไม่มี scroll ข้าง
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/admin/sales`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 375, `มือถือ: ไม่มี scroll แนวนอน (scrollWidth=${sw})`);
  await shot(page, 'p14-dashboard-mobile');
  await browser.close();
})().catch((e) => { console.error('💥', e); process.exit(1); });
