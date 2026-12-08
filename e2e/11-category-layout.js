// หมวดหมู่: จอใหญ่ = card แถบข้าง · มือถือ = dropdown · ไม่มี chip/tag แล้ว
const { BASE, launch, ok, shot, pick } = require('./lib');

(async () => {
  const { browser, page } = await launch();
  await page.goto(`${BASE}/products`);
  ok(await page.locator('main aside nav a:has-text("ธัญพืชและถั่ว")').isVisible(), 'desktop: aside แสดงหมวดหมู่');
  // เลื่อนแล้วแถบค้นหาติดใต้ header และการ์ดหมวดติดใต้แถบค้นหา
  const before = await page.evaluate(() => ({ aside: document.querySelector('main aside nav').getBoundingClientRect().top, tb: document.querySelector('main input[aria-label="ค้นหา"]').getBoundingClientRect().top }));
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ aside: document.querySelector('main aside nav').getBoundingClientRect().top, tb: document.querySelector('main input[aria-label="ค้นหา"]').getBoundingClientRect().top, card: document.querySelector('main .group').getBoundingClientRect().top }));
  ok(after.aside === 105 && after.tb === 105 && after.card < 0, `แถบค้นหา sticky (${before.tb} → ${after.tb}) และหมวดหมู่เริ่มใต้แถบ (${after.aside})`);
  await page.mouse.wheel(0, -800);
  await page.waitForTimeout(300);
  ok((await page.locator('main a.rounded-full').count()) === 0, 'desktop: ไม่มี chip/tag');
  ok(!(await page.locator('main [role=combobox][aria-label="หมวดหมู่"]').isVisible()), 'desktop: ซ่อน dropdown หมวด');
  // เรียงลำดับ = dropdown ของเราเอง 3 ตัวเลือก (ไม่มี ชื่อ ก–ฮ — พี่ต่อสั่ง) ไม่ใช่ <select> ของระบบ
  ok((await page.locator('main select').count()) === 0, 'ไม่มี <select> ของเบราว์เซอร์');
  const sortControl = page.getByRole('combobox', { name: 'เรียงลำดับ' });
  await sortControl.click();
  ok((await page.locator('[role=listbox] [role=option]').allTextContents()).join('|') === 'ใหม่ล่าสุด|ราคาต่ำไปสูง|ราคาสูงไปต่ำ', 'เรียงลำดับ 3 ตัวเลือก');
  const openMenu = await page.getByRole('listbox', { name: 'เรียงลำดับ' }).boundingBox();
  const openControl = await sortControl.boundingBox();
  ok(Math.abs(openMenu.width - openControl.width) < 0.5 && Math.abs(openMenu.x - openControl.x) < 0.5, 'เมนูเรียงลำดับกว้างและเริ่มตรงกับปุ่ม');
  await page.keyboard.press('Escape');
  const categories = page.getByRole('navigation', { name: 'หมวดหมู่สินค้า' });
  ok((await categories.getByText('หมวดหมู่สินค้า', { exact: true }).count()) === 0, 'เมนูหมวดมีชื่อสำหรับโปรแกรมอ่านหน้าจอ');
  ok(await categories.evaluate((nav) => getComputedStyle(nav).borderTopWidth === '1px'), 'หมวดหมู่อยู่ในแผงเดียว');
  // จำนวนสินค้าชิดขวาแถวเดียวกับชื่อหมวด สีจางกว่าชื่อ (พี่ต่อสั่ง 2026-09-15) · ทั้งหมด = 30 (seed)
  const cnt = await categories.getByRole('link').evaluateAll((links) => links.map((link) => {
    const [label, count] = link.querySelectorAll('span');
    const labelBox = label.getBoundingClientRect();
    const countBox = count.getBoundingClientRect();
    return {
      label: label.textContent,
      count: count.textContent,
      sameRow: Math.abs(labelBox.top - countBox.top) < 8,
      right: link.getBoundingClientRect().right - countBox.right,
      lighter: getComputedStyle(count).color !== getComputedStyle(label).color,
      borderless: getComputedStyle(link).borderTopWidth === '0px',
      hasIcon: Boolean(link.querySelector('svg')),
    };
  }));
  const rowsMatch = cnt.every((item) => (
    item.sameRow && Math.abs(item.right - 12) < 0.5 && item.lighter && /^\d+$/.test(item.count) && item.borderless && item.hasIcon
  ));
  ok(cnt[0].label === 'ทั้งหมด' && cnt[0].count === '30' && rowsMatch, `แต่ละหมวดมีไอคอนและจำนวนชิดขวา (ทั้งหมด ${cnt[0].count})`);
  ok((await page.locator('main h1').boundingBox()).width <= 1, 'จอใหญ่: ชื่อหน้าไม่แสดง (เหลือให้โปรแกรมอ่านหน้าจอ)');
  const sortBox = await page.locator('main [role=combobox][aria-label="เรียงลำดับ"]').boundingBox();
  const searchBox = await page.locator('main input[aria-label="ค้นหา"]').boundingBox();
  ok(searchBox.x + searchBox.width < sortBox.x, 'ช่องค้นหาอยู่ซ้ายของปุ่มเรียงลำดับ');
  const row = (await page.locator('main .group').evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect()))).slice(0, 4);
  ok(Math.abs(searchBox.x - row[0].x) < 0.5, `ขอบซ้ายช่องค้นหา = ขอบซ้ายการ์ดใบแรก (${searchBox.x} = ${row[0].x})`);
  ok(Math.abs(searchBox.x + searchBox.width - (row[2].x + row[2].width)) < 0.5, 'ช่องค้นหากว้างเท่าการ์ดใบที่ 1 ถึง 3');
  ok(Math.abs(sortBox.x - row[3].x) < 0.5, 'ปุ่มเรียงลำดับเริ่มตรงขอบซ้ายการ์ดใบที่ 4');
  ok(await page.locator('main [role=combobox][aria-label="เรียงลำดับ"]').evaluate((b) => [...b.querySelectorAll('span span')].every((s) => s.scrollWidth <= s.clientWidth + 1)), 'ข้อความเรียงลำดับไม่ถูกตัด (ปุ่มกว้างตามข้อความยาวสุด)');
  ok(Math.abs(sortBox.x + sortBox.width - (row[3].x + row[3].width)) < 0.5, 'ขอบขวาเรียงลำดับ = ขอบขวาการ์ด 4');
  const headerBottom = await page.locator('header').evaluate((h) => h.getBoundingClientRect().bottom);
  ok(searchBox.y - headerBottom === 16, 'ระยะ header → แถบค้นหา 16px');
  const pill = await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/products"]').boundingBox();
  const cardBox = await page.locator('main aside nav').boundingBox();
  ok(Math.abs(pill.x + pill.width - (cardBox.x + cardBox.width)) < 0.5, `ขอบขวาเมนู "สินค้าทั้งหมด" ตรงกับขอบขวา card หมวดหมู่ (${pill.x + pill.width} = ${cardBox.x + cardBox.width})`);
  ok(await page.locator('header a[href="/"] span.truncate').evaluate((s) => s.scrollWidth <= s.clientWidth), 'ชื่อร้านใน header ไม่ถูกตัด');
  const promoTextLeft = await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/promotions"]').evaluate((a) => { const r = document.createRange(); r.selectNodeContents(a); return r.getBoundingClientRect().left; });
  const firstCard = await page.locator('main .group').first().boundingBox();
  ok(Math.abs(promoTextLeft - firstCard.x) < 0.5, `ข้อความ "โปรโมชัน" เริ่มตรงขอบซ้ายการ์ดสินค้า (${promoTextLeft} = ${firstCard.x})`);
  const nav = await page.locator('main aside nav').boundingBox();
  ok(nav.y === searchBox.y, `ขอบบน card หมวดหมู่ตรงกับช่องค้นหา (${nav.y} = ${searchBox.y})`);
  const firstItem = await page.locator('main aside nav ul a').first().boundingBox();
  ok(firstItem.y - nav.y === 9, 'หมวดแรกเริ่มใต้ขอบแผงตามระยะ padding');
  await page.goto(`${BASE}/products?q=อบ`);
  ok((await page.locator('main h1:has-text("ผลการค้นหา")').count()) === 1, 'หน้าผลค้นหามี h1 บอกบริบท');
  await page.goto(`${BASE}/products`);
  await shot(page, 'p12-aside');
  await page.click('main aside nav a:has-text("ธัญพืชและถั่ว")');
  await page.waitForURL(/\/category\//);
  ok((await page.getAttribute('main aside nav a[aria-current=page]', 'href')).includes('/products/category/'), 'เลือกหมวดจาก aside → active');
  ok((await page.locator('.group').count()) === 4, 'หมวดกรอง 4 สินค้า');

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/products`);
  ok(!(await page.locator('main aside').isVisible()), 'มือถือ: ซ่อน aside');
  const sel = page.locator('main [role=combobox][aria-label="หมวดหมู่"]');
  ok(await sel.isVisible(), 'มือถือ: dropdown หมวดหมู่');
  // dropdown อยู่ใต้หัวข้อ (พี่ต่อสั่ง 2026-09-15) เหนือแถวค้นหา
  const rows = await page.evaluate(() => ({ h1: document.querySelector('main h1').getBoundingClientRect().bottom, sel: document.querySelector('main [role=combobox][aria-label="หมวดหมู่"]').getBoundingClientRect(), search: document.querySelector('main input[aria-label="ค้นหา"]').getBoundingClientRect().top }));
  ok(rows.sel.top >= rows.h1 && rows.sel.bottom <= rows.search && rows.sel.width > 300, `มือถือ: dropdown หมวดอยู่ใต้หัวข้อ เต็มแถว (${rows.h1} ≤ ${rows.sel.top})`);
  await pick(page, 'main [role=combobox][aria-label="หมวดหมู่"]', 'ขนมเพื่อสุขภาพ');
  await page.waitForURL(/\/category\//);
  ok((await sel.textContent()) === 'ขนมเพื่อสุขภาพ' && (await page.locator('.group').count()) === 4, 'มือถือ: เลือกหมวดจาก dropdown → กรอง');
  ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'มือถือไม่ล้น');
  await page.screenshot({ path: `${require('./lib').SHOT}/p12-mobile.png`, caret: 'initial' });
  await browser.close();
})().catch((e) => { console.error('💥', e); process.exit(1); });
