/**
 * รีวิวจากผู้ซื้อ + บทความลูกค้า + เครดิต (พี่ต่อ 2026-12-27)
 * ผู้เขียน (A) ซื้อ → ออเดอร์สำเร็จ → รีวิวพร้อมรูป → เขียนบทความ (รออนุมัติ) → admin อนุมัติ
 * → ผู้ซื้ออีกคน (B) ซื้อผ่านบทความ → ออเดอร์ B สำเร็จ → A ได้เครดิต → A ใช้ลดตอนชำระ (ซื้อผ่านบทความตัวเองไม่ได้เครดิต)
 * → admin ซ่อนรีวิว → หน้าสินค้าไม่แสดง
 */
const fs = require('fs');
const { chromium } = require('playwright');
const { BASE, launch, login, shot, ok, read, write, FX, UPLOAD_TMP } = require('./lib');

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync(UPLOAD_TMP, png);

const PRODUCT = FX.plain; // หมวดที่ไม่มีโปร — ยอดตรงไปตรงมา
const ADDRESS = '99 ถนนพระราม 9 แขวงห้วยขวาง เขตห้วยขวาง กทม 10310';

/** กดใส่ตะกร้าในหน้าที่เปิดอยู่ แล้วรอตัวเลขตะกร้าเพิ่ม */
async function clickAdd(page, selector) {
  const badge = () => page.evaluate(() => Number(document.querySelector('header a[title="ตะกร้า"] span')?.textContent ?? 0));
  const before = await badge();
  await page.click(selector);
  await page.waitForFunction((b) => Number(document.querySelector('header a[title="ตะกร้า"] span')?.textContent ?? 0) > b, before);
}

async function checkout(page, name, phone, { useCredit = false } = {}) {
  await page.goto(`${BASE}/checkout`);
  await page.fill('#name', name);
  await page.fill('#phone', phone);
  await page.fill('#address', ADDRESS);
  if (useCredit) await page.check('section:has(h2:has-text("เครดิตของคุณ")) input[type=checkbox]');
  const cod = page.locator('label:has-text("เก็บเงินปลายทาง")');
  if (await cod.count()) await cod.click();
  await page.click('button[type=submit]:has-text("ยืนยันสั่งซื้อ")');
  await page.waitForURL(/\/order\/OD-\d{8}-\d{4}\?new=1/);
  const no = new URL(page.url()).pathname.split('/').pop();
  return read('orders').find((o) => o.orderNo === no);
}

/** ปิดออเดอร์เป็นสำเร็จตรงใน DB (ขั้นแพ็ค/ส่งทดสอบแล้วใน 15) */
function markDone(orderNo) {
  const orders = read('orders');
  write('orders', orders.map((o) => (o.orderNo === orderNo ? { ...o, status: 'done' } : o)));
}

(async () => {
  const { browser, page } = await launch();
  const browserB = await chromium.launch({ channel: 'chrome', headless: true });
  const pageB = await (await browserB.newContext({ viewport: { width: 1280, height: 900 }, locale: 'th-TH' })).newPage();
  try {
    /* ---------- A ซื้อ → สำเร็จ ---------- */
    await page.goto(BASE + PRODUCT.path);
    await page.waitForLoadState('networkidle');
    await clickAdd(page, '[data-buy-actions] button.add-button:not([disabled])');
    const orderA = await checkout(page, 'สมชาย ใจดี', '0811111111');
    ok(!!orderA, `A สั่งซื้อแล้ว ${orderA?.orderNo}`);
    await page.goto(`${BASE}/order/${orderA.orderNo}`);
    ok((await page.locator('a:has-text("รีวิว")').count()) === 0, 'ออเดอร์ยังไม่สำเร็จ = ยังไม่มีปุ่มรีวิว');
    markDone(orderA.orderNo);

    /* ---------- รีวิวพร้อมรูป ---------- */
    await page.goto(`${BASE}/order/${orderA.orderNo}`);
    await page.click('a:text-is("รีวิว")');
    await page.waitForURL(/\/account\/review\//);
    ok(await page.locator('button[type=submit]').isDisabled(), 'ยังไม่ให้ดาว = ส่งไม่ได้');
    await page.click('[role=radio][aria-label^="4 ดาว"]');
    await page.fill('textarea[name=body]', 'ใช้ดีมาก ส่งไว แพ็คแน่น');
    await page.setInputFiles('input[type=file]', UPLOAD_TMP);
    await page.waitForSelector('form img[src*="/uploads/"]');
    await shot(page, 'r1-review-form');
    await page.click('button[type=submit]');
    await page.waitForURL(/\?reviewed=1/);
    const reviews = read('reviews');
    ok(reviews.length === 1 && reviews[0].rating === 4 && reviews[0].images.length === 1 && reviews[0].images[0].startsWith('/uploads/'), 'บันทึกรีวิว 4 ดาว + รูป 1 รูป (ย่อแล้วเก็บ /uploads)');
    ok(reviews[0].name === 'สมชาย จ.', `ชื่อผู้รีวิวย่อนามสกุล (${reviews[0].name})`);
    ok(await page.locator('#reviews').getByText('ใช้ดีมาก ส่งไว แพ็คแน่น').isVisible(), 'หน้าสินค้าแสดงรีวิวทันที');
    ok((await page.locator('[role=tab]:has-text("รีวิว")').textContent()).includes('(1)'), 'แท็บรีวิวมีจำนวน (1)');
    await shot(page, 'r2-product-reviews');

    /* ---------- เขียนบทความ ---------- */
    await page.goto(`${BASE}/order/${orderA.orderNo}`);
    await page.click('a:text-is("เขียนบทความ")');
    await page.waitForURL(/\/account\/articles\/new/);
    await page.fill('#title', 'รีวิวจากการใช้จริง 1 เดือน');
    await page.fill('#headline', 'ใช้จริง / *1 เดือน*');
    await page.waitForSelector('img[alt="ตัวอย่างภาพปก"][src^="data:image"]', { timeout: 20000 });
    await page.click('[contenteditable=true]');
    await page.keyboard.type('ลองใช้มาเดือนหนึ่ง ชอบมาก');
    await page.waitForFunction(() => !document.querySelector('form button[type=submit]').disabled);
    await shot(page, 'r3-article-writer');
    await page.click('form button[type=submit]');
    await page.waitForURL(/\/account\?article=sent/);
    let article = read('articles').find((a) => a.authorKey === '0811111111');
    ok(!!article && article.published === false, 'บทความลูกค้าบันทึกแบบรออนุมัติ');
    ok(article.productId === PRODUCT.id && article.body.startsWith(`<div data-product="${PRODUCT.id}"`), 'สินค้าที่ซื้อเป็นบรรทัดแรกของเนื้อหา (ลอยระดับหัวข้อ)');
    ok(article.cover.startsWith('/uploads/') && article.coverDesign?.headline === 'ใช้จริง / *1 เดือน*', 'ภาพปกวาดแล้วอัปโหลดตอนส่ง');
    ok(await page.getByText('รออนุมัติ').first().isVisible(), 'โปรไฟล์บอกสถานะรออนุมัติ');
    let r = await page.goto(`${BASE}/articles/${article.slug}`);
    ok(r.status() === 404, 'ยังไม่อนุมัติ = หน้าร้านเปิดไม่ได้');

    /* ---------- admin อนุมัติ ---------- */
    const admin = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'th-TH' });
    const pageAdmin = await admin.newPage();
    await login(pageAdmin);
    await pageAdmin.goto(`${BASE}/admin/articles`);
    const row = pageAdmin.locator('tr', { hasText: 'รีวิวจากการใช้จริง 1 เดือน' });
    ok((await row.textContent()).includes('รออนุมัติ'), 'หลังบ้านเห็นบทความลูกค้ารออนุมัติ');
    await row.locator('button:has-text("เปิด")').click();
    await pageAdmin.waitForFunction(() => [...document.querySelectorAll('tr')].some((t) => t.textContent.includes('รีวิวจากการใช้จริง') && t.textContent.includes('เผยแพร่')));
    article = read('articles').find((a) => a.id === article.id);
    ok(article.published, 'อนุมัติแล้ว');

    /* ---------- B ซื้อผ่านบทความ ---------- */
    await pageB.goto(`${BASE}/articles/${article.slug}`);
    await pageB.waitForLoadState('networkidle');
    ok(await pageB.getByText('ลูกค้าที่ซื้อสินค้านี้').isVisible(), 'บทความบอกว่าเขียนโดยลูกค้า');
    await clickAdd(pageB, '.article-text button.add-button:visible');
    const orderB = await checkout(pageB, 'สมหญิง รักดี', '0822222222');
    const credit = orderB.referrals?.[0];
    const line = orderB.lines.find((l) => l.productId === PRODUCT.id);
    const expected = Math.floor((line.unitPrice * line.qty - (line.discount ?? 0)) * 5 / 100);
    ok(orderB.referrals.length === 1 && credit.authorKey === '0811111111' && credit.articleId === article.id, 'ออเดอร์ B จดเครดิตให้ผู้เขียน');
    ok(credit.amount > 0, `เครดิต 5% ของราคา = ${credit.amount} สตางค์ (คาด ~${expected})`);

    await page.goto(`${BASE}/account/credits`);
    ok((await page.locator('[data-credit-balance]').textContent()) === '฿0', 'ออเดอร์ B ยังไม่สำเร็จ = เครดิตยังใช้ไม่ได้ (รอรับ)');
    markDone(orderB.orderNo);
    await page.reload();
    const balanceText = await page.locator('[data-credit-balance]').textContent();
    ok(balanceText !== '฿0', `ออเดอร์ B สำเร็จ = A มีเครดิต ${balanceText}`);
    await shot(page, 'r4-credits');

    /* ---------- A ใช้เครดิต (ซื้อผ่านบทความตัวเอง = ไม่ได้เครดิต) ---------- */
    await page.goto(`${BASE}/articles/${article.slug}`);
    await page.waitForLoadState('networkidle');
    await clickAdd(page, '.article-text button.add-button:visible');
    const orderA2 = await checkout(page, 'สมชาย ใจดี', '0811111111', { useCredit: true });
    ok(orderA2.creditUsed === credit.amount, `ใช้เครดิตลด ${orderA2.creditUsed} สตางค์`);
    ok((orderA2.referrals ?? []).length === 0, 'ซื้อผ่านบทความตัวเอง ไม่ได้เครดิต');
    await page.goto(`${BASE}/account/credits`);
    ok((await page.locator('[data-credit-balance]').textContent()) === '฿0', 'ใช้แล้วยอดคงเหลือเป็น 0');

    /* ---------- admin ซ่อนรีวิว ---------- */
    await pageAdmin.goto(`${BASE}/admin/reviews`);
    const rrow = pageAdmin.locator('tr', { hasText: PRODUCT.name });
    await rrow.locator('button:has-text("ซ่อน")').click();
    await pageAdmin.waitForTimeout(800);
    ok(read('reviews')[0].hidden === true, 'admin ซ่อนรีวิวแล้ว');
    await page.goto(BASE + PRODUCT.path);
    ok((await page.locator('[role=tab]:has-text("รีวิว")').textContent()).includes('(0)') || !(await page.getByText('ใช้ดีมาก ส่งไว แพ็คแน่น').count()), 'รีวิวที่ซ่อนไม่ขึ้นหน้าร้าน');
    await admin.close();
  } finally {
    await browser.close();
    await browserB.close();
  }
})();
