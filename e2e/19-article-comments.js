/**
 * คอมเมนต์ใต้บทความแบบ Facebook (พี่ต่อ 2026-12-27): เฉพาะคนที่ login · ขึ้นทันที · ตอบกลับชั้นเดียว · ร้านซ่อน/ลบได้ · เจ้าของลบของตัวเองได้
 */
const { BASE, launch, login, ok, read, shot } = require('./lib');

const count = async (page) => Number((await page.locator('#comments-title span').textContent()).trim());
const send = async (form, text) => {
  await form.locator('textarea').fill(text);
  await form.locator('textarea').press('Enter');
};
// ปุ่มลบกดสองครั้ง — หลัง reload คลิกแรกอาจมาก่อนหน้า hydrate เสร็จ (ปุ่ม type=button ยังไม่มี onClick) จึงกดซ้ำจนคำยืนยันขึ้น
const confirmDelete = async (scope) => {
  const ask = scope.locator('button:has-text("ยืนยันการลบ")').first();
  for (let i = 0; i < 10 && !(await ask.isVisible()); i++) {
    await scope.locator('button:text-is("ลบ")').first().click();
    await ask.waitFor({ timeout: 1000 }).catch(() => {});
  }
  // กดแล้วคอมเมนต์ถูกลบทั้งก้อนระหว่างที่ Playwright ยังรอปุ่ม — ผู้เรียกตรวจผลด้วยการรอให้คอมเมนต์หายไป
  await ask.click({ timeout: 5000 }).catch(() => {});
};

(async () => {
  const article = read('articles').find((a) => a.title.includes('มัทฉะ'));
  const url = `${BASE}/articles/${encodeURIComponent(article.slug)}`;

  // guest อ่านได้ แต่เขียนไม่ได้
  const guest = await launch({ width: 1280, height: 900 });
  await guest.page.goto(url);
  ok((await guest.page.locator('#comments').getByText('เข้าสู่ระบบเพื่อแสดงความคิดเห็น').isVisible()) && (await guest.page.locator('[data-comment-form]').count()) === 0, 'guest: เห็นชวนเข้าสู่ระบบ ไม่มีช่องพิมพ์');
  ok((await count(guest.page)) === 0, 'ยังไม่มีความคิดเห็น (0)');

  // ลูกค้า login จากโปรไฟล์ แล้วคอมเมนต์ (Enter = ส่ง)
  const cust = await launch({ width: 1280, height: 900 });
  const p = cust.page;
  await p.goto(`${BASE}/account?login=1`);
  await p.fill('#username', 'customer');
  await p.fill('#password', 'customer1234');
  await p.click('form button[type=submit]:has-text("เข้าสู่ระบบ")');
  await p.waitForSelector('main form button:has-text("ออกจากระบบ")');
  await p.goto(url);
  await send(p.locator('[data-comment-form="top"]'), 'ชงตามแล้วอร่อยมากค่ะ');
  await p.locator('[data-comment] >> text=ชงตามแล้วอร่อยมากค่ะ').waitFor();
  const top = read('comments').find((c) => c.body === 'ชงตามแล้วอร่อยมากค่ะ');
  ok(top && top.parentId === null && top.articleId === article.id && top.name === 'สมชาย ใจดี' && !top.staff, 'ลูกค้าคอมเมนต์ได้ทันที เก็บชื่อบัญชี');
  ok((await count(p)) === 1 && (await p.locator('[data-comment-form="top"] textarea').inputValue()) === '', 'นับ 1 · ช่องพิมพ์ว่างหลังส่ง');

  // ตอบกลับ → อยู่ใต้คอมเมนต์ · ตอบที่คำตอบ → ยังอยู่กระทู้เดิม (ชั้นเดียว)
  await p.locator(`[data-comment="${top.id}"] button:has-text("ตอบกลับ")`).first().click();
  await send(p.locator('[data-comment-form="reply"]'), 'ใช้น้ำ 80 องศาค่ะ');
  await p.locator('text=ใช้น้ำ 80 องศาค่ะ').waitFor();
  const reply = read('comments').find((c) => c.body === 'ใช้น้ำ 80 องศาค่ะ');
  await p.locator(`[data-comment="${reply.id}"] button:has-text("ตอบกลับ")`).click();
  await send(p.locator('[data-comment-form="reply"]'), 'ขอบคุณค่ะ');
  await p.locator('text=ขอบคุณค่ะ').waitFor();
  const nested = read('comments').find((c) => c.body === 'ขอบคุณค่ะ');
  ok(reply.parentId === top.id && nested.parentId === top.id, 'ตอบกลับชั้นเดียว: ตอบคำตอบก็ผูกกับคอมเมนต์บนสุด');
  ok((await p.locator(`[data-comment="${top.id}"] [data-comment]`).count()) === 2 && (await count(p)) === 3, 'คำตอบ 2 อันอยู่ใต้คอมเมนต์ · นับ 3');
  await shot(p, 'p19-comments-customer');

  // ร้าน (admin) ตอบ → ป้าย "ร้านค้า" · ซ่อนคอมเมนต์บน → คนอื่นไม่เห็นทั้งกระทู้
  const admin = await launch({ width: 1280, height: 900 });
  await login(admin.page);
  await admin.page.goto(url);
  await admin.page.locator(`[data-comment="${top.id}"] button:has-text("ตอบกลับ")`).first().click();
  await send(admin.page.locator('[data-comment-form="reply"]'), 'ขอบคุณที่รีวิวค่ะ');
  await admin.page.locator('text=ขอบคุณที่รีวิวค่ะ').waitFor();
  const shopReply = read('comments').find((c) => c.body === 'ขอบคุณที่รีวิวค่ะ');
  ok(shopReply.staff && (await admin.page.locator(`[data-comment="${shopReply.id}"]`).getByText('ร้านค้า', { exact: true }).isVisible()), 'พนักงานตอบได้ ขึ้นป้ายร้านค้า');
  await admin.page.locator(`[data-comment="${top.id}"] > div > div button:has-text("ซ่อน")`).click();
  await admin.page.locator(`[data-comment="${top.id}"]`).getByText('ซ่อนอยู่').first().waitFor();
  ok(read('comments').find((c) => c.id === top.id).hidden && (await count(admin.page)) === 0, 'ร้านซ่อนคอมเมนต์ได้ · ไม่นับที่ซ่อน');
  await guest.page.reload();
  ok((await guest.page.locator('[data-comment]').count()) === 0 && (await count(guest.page)) === 0, 'คนอื่นไม่เห็นกระทู้ที่ซ่อน (รวมคำตอบ)');
  await admin.page.locator(`[data-comment="${top.id}"] > div > div button:has-text("แสดง")`).click();
  await admin.page.waitForFunction(() => !document.body.textContent.includes('ซ่อนอยู่'));

  // เจ้าของลบคำตอบของตัวเอง (กดสองครั้ง) · ลบของคนอื่นไม่ได้ (ไม่มีปุ่ม)
  await p.reload();
  ok((await p.locator(`[data-comment="${shopReply.id}"] button:has-text("ลบ")`).count()) === 0, 'ลูกค้าไม่มีปุ่มลบคำตอบของร้าน');
  await confirmDelete(p.locator(`[data-comment="${nested.id}"]`));
  await p.locator(`[data-comment="${nested.id}"]`).waitFor({ state: 'detached' });
  ok(!read('comments').some((c) => c.id === nested.id) && (await count(p)) === 3, 'เจ้าของลบคำตอบตัวเองได้ (กดสองครั้ง) · นับใหม่');

  // ร้านลบคอมเมนต์บน → คำตอบหายทั้งกระทู้
  await admin.page.reload();
  await confirmDelete(admin.page.locator(`[data-comment="${top.id}"] > div > div`));
  await admin.page.locator(`[data-comment="${top.id}"]`).waitFor({ state: 'detached' });
  ok(read('comments').filter((c) => c.articleId === article.id).length === 0, 'ร้านลบคอมเมนต์บน = คำตอบหายทั้งกระทู้');

  await Promise.all([guest.browser.close(), cust.browser.close(), admin.browser.close()]);
})().catch((e) => { console.error('💥', e); process.exit(1); });
