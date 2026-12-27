// หลังบ้านใช้ header หน้าร้าน + คอลัมน์เมนูกว้างเท่าคอลัมน์หมวดหน้าร้าน
const { BASE, FX, launch, login, shot, ok, pick, read } = require('./lib');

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
  // การจัดการไม่มีแดชบอร์ดแล้ว (พี่ต่อ 2026-12-14) — /admin เด้งไปเมนูแรก · แดชบอร์ดยอดขายอยู่ใต้บัญชี
  ok(new URL(page.url()).pathname === '/admin/products', `/admin → สินค้าทั้งหมด (${page.url()})`);
  ok(JSON.stringify(labels.map((t) => t.trim())) === JSON.stringify(['สินค้าทั้งหมด', 'หมวดหมู่', 'สติกเกอร์', 'โปรโมชัน', 'โฆษณา', 'บทความ', 'รีวิว', 'ออกแบบ', 'สีเว็บไซต์', 'ตั้งค่าร้าน']), `เมนู: ${labels.join(' · ')}`);
  ok((await page.getAttribute('main aside nav ul a[aria-current=page]', 'href')) === '/admin/products', 'สินค้าทั้งหมด active');

  const card = await box(page, 'main aside nav');
  const first = await box(page, 'main aside nav ul a');
  const pill = await box(page, 'header nav[aria-label="เมนูหลัก"] a[href="/products"]');
  const logo = await box(page, 'header nav[aria-label="เมนูหลัก"] a[href="/"]');
  const promo = await box(page, 'header nav[aria-label="เมนูหลัก"] a[href="/promotions"]');

  ok(['x', 'width'].every((k) => near(card[k], shopNav[k])), `card เมนูตำแหน่งแนวนอน/กว้างเท่าคอลัมน์หมวดหมู่ (${card.x},${card.width})`);
  // เมนู header ต่อจากโลโก้ 20px ไม่ผูกกับแนวแผงข้างแล้ว (พี่ต่อ 2026-12-09 — ยกเลิกกฎเส้นแนวตั้งร่วมกับแผงหมวดหมู่)
  ok(near(pill.x - (logo.x + logo.width), 20), `"สินค้าทั้งหมด" ห่างโลโก้ 20px (${pill.x - (logo.x + logo.width)})`);
  ok(promo.x > pill.x + pill.width && near(promo.y, pill.y), `"โปรโมชัน" ต่อจาก "สินค้าทั้งหมด" แถวเดียวกัน (${promo.x} > ${pill.x + pill.width})`);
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
  await pick(page, '#sticker-format', 'เหรียญรางวัล');
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์' }).fill('ยอดนิยมอันดับ 1');
  const badgePrompt = await prompt.inputValue();
  ok(badgePrompt.includes('480 × 570 px') && badgePrompt.includes('ข้อความ: "ยอดนิยมอันดับ 1"'), 'เลือกป้ายติดมุมแล้วอัปเดตขนาดและข้อความ');
  ok(badgePrompt.includes('ห้ามมี: เงา') && badgePrompt.includes('ใช้เฉพาะรหัสสีที่ระบุ'), 'คำสั่งสติ๊กเกอร์เป็นภาพแบนใช้สีที่ระบุ (แบบ 12.12)');
  // ป้ายหลายแนว (พี่ต่อ 2026-12-14): ริบบิ้นเฉียงมุมชิดขอบ ใช้ได้เฉพาะ 4 มุม · คำสั่งหันตามมุมที่เลือก
  await pick(page, '#sticker-format', 'ริบบิ้นเฉียงมุม');
  ok(await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์' }).inputValue() === 'ใหม่', 'เปลี่ยนแบบแล้วได้ข้อความตัวอย่างของแบบนั้น');
  const corners = page.getByRole('radiogroup', { name: 'ตำแหน่ง' });
  ok(await corners.getByRole('radio', { name: 'กลางบน' }).isDisabled() && await corners.getByRole('radio', { name: 'ซ้ายบน' }).getAttribute('aria-checked') === 'true', 'ริบบิ้นเฉียงมุมปิดตำแหน่งกลาง เริ่มที่ซ้ายบน');
  await corners.getByRole('radio', { name: 'ขวาล่าง' }).click();
  const ribbonPrompt = await prompt.inputValue();
  ok(ribbonPrompt.includes('สติกเกอร์ริบบิ้นเฉียงมุม') && ribbonPrompt.includes('ชิดมุมขวาล่าง'), 'คำสั่งริบบิ้นบอกมุมที่ชิดขอบตามที่เลือก');
  await pick(page, '#sticker-format', 'แถบเต็มความกว้าง');
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์' }).fill('12.12 / ส่งฟรี / ส่วนลด');
  await pick(page, '#sticker-tone', 'เขียวใบชา — สมุนไพร · เกษตร · มัทฉะ');
  const tonePrompt = await prompt.inputValue();
  ok(tonePrompt.includes('ช่อง 1: "12.12" ตัวอักษร #ffffff บนพื้น #a6cc80') && tonePrompt.includes('ช่อง 2: "ส่งฟรี" ตัวอักษร #ffffff บนพื้น #85cfd1'), 'เลือกโทนสีตามหมวดแล้วคำสั่งระบุสีรายช่อง');
  await taskMenu.getByRole('link', { name: 'ออกแบบโฆษณา' }).click();
  await page.getByRole('heading', { name: 'ออกแบบโฆษณา' }).waitFor();
  ok((await taskMenu.locator('[aria-current="page"]').textContent()) === 'ออกแบบโฆษณา', 'เลือกหมวดแล้วหัวข้อและสถานะเมนูเปลี่ยนตาม');
  // ออกแบบโฆษณา (พี่ต่อ 2026-12-14): 3 ขั้น เลือกสินค้า → ปรับแต่ง (มีคำสั่ง AI) → ภาพโฆษณา · ภาพเล็กขวา 50:50
  ok(await page.locator('[aria-current="step"]').textContent() === '1เลือกสินค้า' && await promptRow.count() === 0, 'ขั้นแรกเลือกสินค้า ยังไม่มีคำสั่ง AI');
  await page.getByRole('button', { name: /^2\s*ปรับแต่ง$/ }).click();
  await prompt.waitFor();
  const adPrompt = await prompt.inputValue();
  ok(adPrompt.startsWith('สร้างภาพโฆษณา "สไลด์') && /^1\. .+ — https?:\/\/\S+$/m.test(adPrompt) && /x 89–1511/.test(adPrompt), 'ค่าเริ่มต้นเป็นสไลด์ · คำสั่งบอกกรอบปลอดภัยและลิงก์รูปสินค้า');
  await pick(page, '#ad-kind', 'ภาพเล็กด้านขวา');
  await page.getByRole('radio', { name: 'ฝั่งสินค้า' }).click();
  const sidePrompt = await prompt.inputValue();
  ok(sidePrompt.includes('800 × 400') && sidePrompt.includes('50:50') && sidePrompt.includes('แสดงเฉพาะครึ่งสินค้า'), 'ภาพเล็กขวา: คำสั่งแบ่งครึ่ง 50:50 และบอกครึ่งที่ภาพเดียวแสดง');
  const sideCount = (read('homepage')?.slides ?? []).filter((x) => x.slot === 'side').length;
  ok(await page.locator('img[alt="ตัวอย่างโฆษณา"]').count() === 0, 'ขั้นปรับแต่งยังไม่สร้างภาพ');
  await page.getByRole('button', { name: /^3\s*ภาพโฆษณา$/ }).click();
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างโฆษณา"]')?.getAttribute('src')?.startsWith('data:image/'));
  await page.getByRole('button', { name: 'ใช้ภาพนี้เป็นโฆษณา' }).click();
  await page.waitForURL((u) => u.pathname === '/admin/homepage' && u.searchParams.get('new') === 'side');
  await page.getByRole('button', { name: 'เพิ่มสไลด์' }).click();
  await page.waitForURL((u) => u.pathname === '/admin/homepage' && !u.searchParams.has('new'));
  const sides = (read('homepage')?.slides ?? []).filter((x) => x.slot === 'side');
  const added = sides.at(-1);
  ok(sides.length === sideCount + 1 && /^\/uploads\//.test(added?.image ?? '') && added?.focus?.x === 100, 'ใช้ภาพโฆษณาแล้วบันทึกเป็นภาพเล็กขวา รูปเก็บตอนบันทึก + ภาพเดียวแสดงฝั่งสินค้า');
  await page.goto(`${BASE}/admin/assistant?task=advertisement`);
  await taskMenu.getByRole('link', { name: 'ออกแบบสติ๊กเกอร์' }).click();
  await page.getByRole('heading', { name: 'ออกแบบสติ๊กเกอร์' }).waitFor();
  const stickerPrompt = await prompt.inputValue();
  ok(stickerPrompt.includes('สร้างภาพสติกเกอร์') && !stickerPrompt.includes('ชื่อสินค้า:'), 'คำสั่งสติ๊กเกอร์สำหรับใช้ซ้ำแสดงได้หลังออกแบบโฆษณา');
  ok(await page.getByRole('button', { name: 'AI Prompt' }).count() === 1 && await page.getByRole('link', { name: 'ChatGPT' }).getAttribute('href') === 'https://chatgpt.com/' && await page.getByRole('link', { name: 'Gemini' }).getAttribute('href') === 'https://gemini.google.com/', 'ลิงก์เปิดเว็บ AI ถูกต้อง');
  // ใช้ภาพตัวอย่างเป็นสติกเกอร์จริง (พี่ต่อ 2026-12-14): ไปหน้าเพิ่มพร้อมค่าเริ่มต้น · ยกเลิก = ไม่บันทึก · เพิ่ม = บันทึก
  const stampCount = read('stamps').length;
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์' }).fill('12.12 / ส่งฟรี / ส่วนลด');
  const useSketch = page.getByRole('button', { name: 'ใช้ภาพนี้เป็นสติกเกอร์' });
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await useSketch.click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps/new');
  await page.waitForFunction(() => document.querySelector('#stamp-name')?.value === '12.12 / ส่งฟรี / ส่วนลด');
  ok((await page.textContent('[aria-label="ตำแหน่งที่แสดง"] [role=radio][aria-checked=true]')) === 'แถบล่าง' && (await page.getAttribute('input[name=designText]', 'value')) === '12.12 / ส่งฟรี / ส่วนลด' && (await page.locator('input[name=designStyle]').getAttribute('value')) === 'strip' && (await page.locator('input[name=image]').count()) === 0, 'ใช้ภาพตัวอย่าง → ฟอร์มเพิ่มสติกเกอร์มีชื่อ แบบ (ไม่มีช่องอัปโหลด/ตั้งค่าแบบ) และตำแหน่งแถบล่างให้แล้ว');
  await page.getByRole('link', { name: 'ยกเลิก' }).click();
  await page.waitForURL((u) => u.pathname === '/admin/assistant');
  ok(read('stamps').length === stampCount, 'กดยกเลิก → กลับหน้าออกแบบ ไม่บันทึกสติกเกอร์');
  await page.getByRole('textbox', { name: 'ข้อความบนสติ๊กเกอร์' }).fill('12.12 / ส่งฟรี / ส่วนลด');
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await useSketch.click();
  await page.waitForFunction(() => document.querySelector('#stamp-name')?.value === '12.12 / ส่งฟรี / ส่วนลด');
  await page.getByRole('button', { name: 'เพิ่มสติกเกอร์' }).click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps');
  const made = read('stamps').find((x) => x.name === '12.12 / ส่งฟรี / ส่วนลด');
  ok(read('stamps').length === stampCount + 1 && made?.corner === 'bottom-full' && made.image === '' && made.design?.style === 'strip' && made.design.text === '12.12 / ส่งฟรี / ส่วนลด', `กดเพิ่ม → บันทึกเป็นสติกเกอร์ออกแบบในระบบ (วาดสด ไม่อัปโหลดรูป)`);

  // สติกเกอร์ออกแบบในระบบ + ผูกทั้งหมวด (พี่ต่อ 2026-12-14): "เพิ่มทั้งหมด" ตอนเลือกหมวดไม่มีคำค้น = ผูกหมวด ไม่ใช่ทีละสินค้า
  // ตั้งค่าแบบอยู่หน้าออกแบบที่เดียว (พี่ต่อ 2026-12-14) — ฟอร์มสติกเกอร์ไม่มีช่องรูปแบบ/ข้อความ/โทนสี
  await page.goto(`${BASE}/admin/assistant?task=sticker`);
  await pick(page, '#sticker-format', 'ริบบิ้นห้อย 3 ดาว');
  await page.waitForFunction(() => document.querySelector('#sticker-text')?.value === 'ขายดี / No.1');
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await useSketch.click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps/new');
  await page.waitForFunction(() => document.querySelector('input[name=designStyle]')?.value === 'hang-ribbon');
  await page.fill('#stamp-name', 'ทดสอบสติกเกอร์ออกแบบ');
  ok((await page.locator('#stamp-style, #stamp-text, #stamp-tone').count()) === 0 && (await page.locator('aside[aria-label="ตัวอย่าง"] svg[viewBox]').count()) === 1, 'ฟอร์มสติกเกอร์ไม่มีช่องตั้งค่าแบบ · ตัวอย่างวาดเป็น SVG');
  ok(await page.getByRole('radio', { name: 'แถบบน' }).isDisabled(), 'ริบบิ้นห้อยใช้ตำแหน่งแถบไม่ได้ (ปุ่มปิด)');
  await page.locator('#stamp-add button[aria-expanded]').click();
  await pick(page, '[aria-label="กรองหมวดหมู่"]', FX.drink.categoryName);
  await page.getByRole('button', { name: 'เพิ่มทั้งหมด' }).click();
  await page.locator('[role=status]:has-text("ทั้งหมวดแล้ว")').waitFor();
  ok((await page.locator('#stamp-add').getByText('ทั้งหมวดนี้ใช้สติกเกอร์นี้อยู่แล้ว').count()) === 1, 'ผูกหมวดแล้ว การ์ดเพิ่มสินค้าบอกว่าทั้งกลุ่มใช้อยู่แล้ว');
  ok((await page.getByText('สินค้าที่ใช้ (1 หมวดหมู่)', { exact: true }).count()) === 1, 'หัวการ์ดบอก "สินค้าที่ใช้ (1 หมวดหมู่)"');
  await page.locator('form#stamp-form button[type=submit]').click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps');
  const designed = read('stamps').find((x) => x.name === 'ทดสอบสติกเกอร์ออกแบบ');
  ok(designed?.design?.style === 'hang-ribbon' && designed.image === '' && JSON.stringify(designed.groups.categoryIds) === JSON.stringify([FX.drink.categoryId]), `บันทึกแบบออกแบบในระบบ ผูกหมวด ${FX.drink.categoryName} ทั้งหมวด`);
  ok(!read('products').some((p) => p.stampIds.includes(designed?.id)), 'ไม่ผูกทีละสินค้า');
  // แก้แบบ: หน้าแก้ไข → หน้าออกแบบ (เปิดพร้อมแบบเดิม) → ใช้แบบนี้ → กลับหน้าแก้ไขตัวเดิม ยังไม่บันทึกจนกดบันทึก
  await page.goto(`${BASE}/admin/stamps/${designed.id}`);
  await page.getByRole('link', { name: 'แก้แบบในหน้าออกแบบ' }).click();
  await page.waitForFunction(() => document.querySelector('#sticker-text')?.value === 'ขายดี / No.1');
  await page.fill('#sticker-text', 'ขายดี / ประจำร้าน');
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await page.getByRole('button', { name: 'ใช้แบบนี้กับสติกเกอร์' }).click();
  await page.waitForURL((u) => u.pathname === `/admin/stamps/${designed.id}`);
  await page.waitForFunction(() => document.querySelector('input[name=designText]')?.value === 'ขายดี / ประจำร้าน');
  ok((await page.inputValue('#stamp-name')) === 'ทดสอบสติกเกอร์ออกแบบ' && read('stamps').find((x) => x.id === designed.id)?.design?.text === 'ขายดี / No.1', 'กลับมาหน้าแก้ไขตัวเดิม ชื่อเดิม แบบใหม่ยังไม่บันทึก');
  await page.locator('form#stamp-form button[type=submit]').click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps');
  ok(read('stamps').find((x) => x.id === designed.id)?.design?.text === 'ขายดี / ประจำร้าน', 'กดบันทึก → แบบใหม่ถูกบันทึก');
  await page.goto(`${BASE}/admin/stamps/${designed.id}`);
  await page.getByRole('link', { name: 'แก้แบบในหน้าออกแบบ' }).click();
  await page.fill('#sticker-text', 'ขายดี / No.1');
  await page.waitForFunction(() => document.querySelector('img[alt="ตัวอย่างสติกเกอร์"]')?.getAttribute('src')?.startsWith('data:image/png'));
  await page.getByRole('button', { name: 'ใช้แบบนี้กับสติกเกอร์' }).click();
  await page.waitForFunction(() => document.querySelector('input[name=designText]')?.value === 'ขายดี / No.1');
  await page.locator('form#stamp-form button[type=submit]').click();
  await page.waitForURL((u) => u.pathname === '/admin/stamps');
  await page.goto(`${BASE}${FX.drink.path}`);
  ok((await page.locator('span.sr-only:text-is("ทดสอบสติกเกอร์ออกแบบ ขายดี No.1")').count()) >= 1, 'สินค้าในหมวดได้สติกเกอร์บนแกลเลอรี');
  await page.goto(`${BASE}${FX.snack.path}`);
  ok((await page.locator('span.sr-only:text-is("ทดสอบสติกเกอร์ออกแบบ ขายดี No.1")').count()) === 0, 'สินค้าหมวดอื่นไม่ได้');
  await page.goto(`${BASE}/admin/assistant`);
  // หน้าอื่นไม่มีหัวข้อ: แถวเครื่องมือบรรทัดแรกขอบบนตรงแผงเมนู
  await page.goto(`${BASE}/admin/orders`);
  const chip = await box(page, 'main a[href="/admin/orders"].rounded-full');
  ok(near(chip.y, card.y), `หน้าคำสั่งซื้อ: ชิปแถวแรกขอบบนตรงแผงเมนู (${chip.y} / ${card.y})`);
  // คำสั่งซื้อ · จัดส่ง · การชำระเงิน · ผู้ใช้ อยู่ใต้เมนูบัญชี (พี่ต่อ 2026-12-11)
  const accLabels = await page.locator('main aside nav[aria-label="เมนูบัญชี"] ul a').allTextContents();
  ok(JSON.stringify(accLabels.map((t) => t.trim())) === JSON.stringify(['แดชบอร์ด', 'ภาพรวม', 'เงินเข้า', 'เงินออก', 'คำสั่งซื้อ', 'จัดส่ง', 'การชำระเงิน', 'ผู้ใช้']), `เมนูบัญชี: ${accLabels.join(' · ')}`);
  ok(await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/admin/sales"][aria-current=page]').isVisible(), 'หน้าคำสั่งซื้อ → header "บัญชี" active (ชี้แดชบอร์ดยอดขาย)');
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
  ok(JSON.stringify(staffLabels.map((t) => t.trim())) === JSON.stringify(['สินค้าทั้งหมด', 'หมวดหมู่', 'สติกเกอร์', 'บทความ', 'รีวิว', 'ออกแบบ']), `staff: ${staffLabels.join(' · ')}`);
  ok((await page.textContent('main aside > div')).includes('พนักงาน'), 'card ผู้ใช้แสดง role');
  // staff ไม่มีสิทธิ์การเงิน: เมนูบัญชีพาไปแดชบอร์ดยอดขาย ไม่มีภาพรวม/เงินเข้า-ออก
  await page.goto(`${BASE}/admin/orders`);
  const staffAcc = await page.locator('main aside nav[aria-label="เมนูบัญชี"] ul a').allTextContents();
  ok(JSON.stringify(staffAcc.map((t) => t.trim())) === JSON.stringify(['แดชบอร์ด', 'คำสั่งซื้อ', 'จัดส่ง']), `staff เมนูบัญชี: ${staffAcc.join(' · ')}`);
  ok(await page.locator('header nav[aria-label="เมนูหลัก"] a[href="/admin/sales"][aria-current=page]').isVisible(), 'staff: header "บัญชี" ชี้แดชบอร์ดยอดขาย');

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
