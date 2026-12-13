// หลังบ้านใช้ header หน้าร้าน + คอลัมน์เมนูกว้างเท่าคอลัมน์หมวดหน้าร้าน
const { BASE, launch, login, shot, ok, pick, read } = require('./lib');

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
  ok(JSON.stringify(labels.map((t) => t.trim())) === JSON.stringify(['แดชบอร์ด', 'สินค้าทั้งหมด', 'หมวดหมู่', 'สติกเกอร์', 'โปรโมชัน', 'โฆษณา', 'บทความ', 'ออกแบบ', 'สีเว็บไซต์', 'ตั้งค่าร้าน']), `เมนู: ${labels.join(' · ')}`);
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
  const assistant = page.getByRole('navigation', { name: 'เมนูหลังบ้าน', exact: true }).getByRole('link', { name: 'ออกแบบ', exact: true });
  await assistant.click();
  await page.waitForURL((u) => u.pathname === '/admin/assistant');
  // ไม่แสดงข้อความคำสั่งบนจอแล้ว (พี่ต่อ 2026-12-14) — อ่านจาก data-prompt ของแถวปุ่มคัดลอก
  const promptRow = page.locator('[data-prompt]');
  const prompt = { inputValue: () => promptRow.getAttribute('data-prompt'), waitFor: () => promptRow.waitFor() };
  await prompt.waitFor();
  ok((await assistant.getAttribute('aria-current')) === 'page', 'หน้าออกแบบเปิดได้และเมนู active');
  const taskMenu = page.getByRole('navigation', { name: 'เลือกประเภทงาน' });
  const taskNames = ['ออกแบบสติ๊กเกอร์', 'ออกแบบโฆษณา'];
  ok(JSON.stringify(await taskMenu.getByRole('link').allTextContents()) === JSON.stringify(taskNames), 'หน้าออกแบบแสดงประเภทงานครบทั้งสองหมวด');
  const stripPrompt = await prompt.inputValue();
  ok(stripPrompt.includes('1200 × 176 px') && stripPrompt.includes('PNG') && await page.getByRole('searchbox', { name: 'เลือกสินค้า' }).count() === 0, 'คำสั่งแถบสติ๊กเกอร์พร้อมใช้โดยไม่ต้องเลือกสินค้า');
  await pick(page, '#sticker-format', 'ป้ายมุมมน');
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์ (ถ้ามี)' }).fill('ยอดนิยมอันดับ 1');
  const badgePrompt = await prompt.inputValue();
  ok(badgePrompt.includes('480 × 480 px') && badgePrompt.includes('ข้อความ: "ยอดนิยมอันดับ 1"'), 'เลือกป้ายติดมุมแล้วอัปเดตขนาดและข้อความ');
  ok(badgePrompt.includes('ห้ามมี: เงา') && badgePrompt.includes('ใช้เฉพาะรหัสสีที่ระบุ'), 'คำสั่งสติ๊กเกอร์เป็นภาพแบนใช้สีที่ระบุ (แบบ 12.12)');
  // ป้ายหลายแนว (พี่ต่อ 2026-12-14): ริบบิ้นเฉียงมุมชิดขอบ ใช้ได้เฉพาะ 4 มุม · คำสั่งหันตามมุมที่เลือก
  await pick(page, '#sticker-format', 'ริบบิ้นเฉียงมุม');
  const corners = page.getByRole('radiogroup', { name: 'ตำแหน่ง' });
  ok(await corners.getByRole('radio', { name: 'กลางบน' }).isDisabled() && await corners.getByRole('radio', { name: 'ซ้ายบน' }).getAttribute('aria-checked') === 'true', 'ริบบิ้นเฉียงมุมปิดตำแหน่งกลาง เริ่มที่ซ้ายบน');
  await corners.getByRole('radio', { name: 'ขวาล่าง' }).click();
  const ribbonPrompt = await prompt.inputValue();
  ok(ribbonPrompt.includes('สติกเกอร์ริบบิ้นเฉียงมุม') && ribbonPrompt.includes('ชิดมุมขวาล่าง'), 'คำสั่งริบบิ้นบอกมุมที่ชิดขอบตามที่เลือก');
  await pick(page, '#sticker-format', 'แถบเต็มความกว้าง');
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์ (ถ้ามี)' }).fill('12.12 / ส่งฟรี / ส่วนลด');
  await pick(page, '#sticker-tone', 'เขียวใบชา — สมุนไพร · เกษตร · มัทฉะ');
  const tonePrompt = await prompt.inputValue();
  ok(tonePrompt.includes('ช่อง 1: "12.12" ตัวอักษร #ffffff บนพื้น #a6cc80') && tonePrompt.includes('ช่อง 2: "ส่งฟรี" ตัวอักษร #ffffff บนพื้น #85cfd1'), 'เลือกโทนสีตามหมวดแล้วคำสั่งระบุสีรายช่อง');
  await taskMenu.getByRole('link', { name: 'ออกแบบโฆษณา' }).click();
  await page.getByRole('heading', { name: 'ออกแบบโฆษณา' }).waitFor();
  ok((await taskMenu.locator('[aria-current="page"]').textContent()) === 'ออกแบบโฆษณา', 'เลือกหมวดแล้วหัวข้อและสถานะเมนูเปลี่ยนตาม');
  await page.getByRole('list', { name: 'รายการสินค้า' }).getByRole('link').first().click();
  await prompt.waitFor();
  const adPrompt = await prompt.inputValue();
  ok(adPrompt.includes('สร้างภาพแบนเนอร์โฆษณา') && adPrompt.includes('ชื่อสินค้า:') && /สีหลัก: #[0-9a-f]{6}/.test(adPrompt), 'คำสั่งใช้ประเภทงาน ข้อมูลสินค้า และสีของร้าน');
  await taskMenu.getByRole('link', { name: 'ออกแบบสติ๊กเกอร์' }).click();
  await page.getByRole('heading', { name: 'ออกแบบสติ๊กเกอร์' }).waitFor();
  const stickerPrompt = await prompt.inputValue();
  ok(stickerPrompt.includes('สร้างภาพสติกเกอร์') && !stickerPrompt.includes('ชื่อสินค้า:'), 'คำสั่งสติ๊กเกอร์สำหรับใช้ซ้ำแสดงได้หลังออกแบบโฆษณา');
  ok(await page.getByRole('button', { name: 'AI Prompt' }).count() === 1 && await page.getByRole('link', { name: 'ChatGPT' }).getAttribute('href') === 'https://chatgpt.com/' && await page.getByRole('link', { name: 'Gemini' }).getAttribute('href') === 'https://gemini.google.com/', 'ลิงก์เปิดเว็บ AI ถูกต้อง');
  // ใช้ภาพตัวอย่างเป็นสติกเกอร์จริง (พี่ต่อ 2026-12-14): ไปหน้าเพิ่มพร้อมค่าเริ่มต้น · ยกเลิก = ไม่บันทึก · เพิ่ม = บันทึก
  const stampCount = read('stamps').length;
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์ (ถ้ามี)' }).fill('12.12 / ส่งฟรี / ส่วนลด');
  const useSketch = page.getByRole('button', { name: 'ใช้ภาพนี้เป็นสติกเกอร์' });
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await useSketch.click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps/new');
  await page.waitForFunction(() => document.querySelector('#stamp-name')?.value === '12.12 / ส่งฟรี / ส่วนลด');
  ok((await page.getAttribute('[role=radio][aria-checked=true]', 'aria-checked')) && (await page.textContent('[role=radio][aria-checked=true]')) === 'แถบล่าง' && (await page.getAttribute('input[name=image]', 'value')).startsWith('data:image/png'), 'ใช้ภาพตัวอย่าง → ฟอร์มเพิ่มสติกเกอร์มีชื่อ รูป และตำแหน่งแถบล่างให้แล้ว');
  await page.getByRole('link', { name: 'ยกเลิก' }).click();
  await page.waitForURL((u) => u.pathname === '/admin/assistant');
  ok(read('stamps').length === stampCount, 'กดยกเลิก → กลับหน้าออกแบบ ไม่บันทึกสติกเกอร์');
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์ (ถ้ามี)' }).fill('12.12 / ส่งฟรี / ส่วนลด');
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await useSketch.click();
  await page.waitForFunction(() => document.querySelector('#stamp-name')?.value === '12.12 / ส่งฟรี / ส่วนลด');
  await page.getByRole('button', { name: 'เพิ่มสติกเกอร์' }).click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps');
  const made = read('stamps').find((x) => x.name === '12.12 / ส่งฟรี / ส่วนลด');
  ok(read('stamps').length === stampCount + 1 && made?.corner === 'bottom-full' && made.image.startsWith('/uploads/'), `กดเพิ่ม → บันทึกสติกเกอร์พร้อมรูปที่อัปโหลดจริง (${made?.image})`);
  await page.goto(`${BASE}/admin/assistant`);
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
  ok(JSON.stringify(staffLabels.map((t) => t.trim())) === JSON.stringify(['แดชบอร์ด', 'สินค้าทั้งหมด', 'หมวดหมู่', 'สติกเกอร์', 'บทความ', 'ออกแบบ']), `staff: ${staffLabels.join(' · ')}`);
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
  await page.locator('#mobile-menu').getByRole('link', { name: 'ออกแบบ', exact: true }).click();
  await page.waitForURL((u) => u.pathname === '/admin/assistant');
  await prompt.waitFor();
  await taskMenu.getByRole('link', { name: 'ออกแบบสติ๊กเกอร์' }).click();
  await page.getByRole('heading', { name: 'ออกแบบสติ๊กเกอร์' }).waitFor();
  ok(await page.getByRole('link', { name: 'เปิดฟอร์มเพิ่มสติกเกอร์' }).isVisible(), 'มือถือ: เลือกงานออกแบบสติ๊กเกอร์และเปิดฟอร์มตามสิทธิ์ได้');
  await page.click('button[aria-label="เปิดเมนู"]');
  ok(await page.locator('#mobile-menu a[href="/admin/assistant"][aria-current=page]').isVisible(), 'มือถือ: พนักงานเปิดหน้าออกแบบจากเมนูได้');
  await page.click('#mobile-menu button:has-text("ออกจากระบบ")');
  await page.waitForURL((u) => u.pathname === '/');
  ok(new URL(page.url()).pathname === '/', 'มือถือ: ออกจากระบบจาก drawer → หน้าแรก');
  await browser.close();
})().catch((e) => { console.error('💥', e); process.exit(1); });
