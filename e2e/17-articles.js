/** บทความ: เมนูหน้าร้าน · รายการ/หน้าอ่าน · แผงหมวด (แนะนำ/ยอดนิยม/มาใหม่ + หมวดระบบ) · นับยอดอ่าน · ค้นหาเจอ · หลังบ้านสร้าง-แก้-เผยแพร่ */
const { BASE, launch, login, shot, ok, pick, read } = require('./lib');

(async () => {
  const { browser, page } = await launch();
  try {
    /* ---------- หน้าร้าน ---------- */
    await page.goto(BASE);
    const navArticles = page.locator('header nav a[href="/articles"]');
    ok(await navArticles.count() === 1, 'header มีเมนู "บทความ"');
    ok((await navArticles.textContent())?.trim() === 'บทความ', 'ชื่อเมนูถูกต้อง');

    await navArticles.click();
    await page.waitForURL('**/articles');
    // h1 = ชื่อหน้า + จำนวน (มือถือ) · จอใหญ่ซ่อนไว้ให้โปรแกรมอ่านหน้าจอ เหมือนหน้าสินค้า/โปรโมชัน
    ok((await page.locator('main h1').textContent())?.startsWith('บทความทั้งหมด'), 'หัวข้อ = บทความทั้งหมด');

    // ไม่มี dropdown เรียงลำดับ ช่องค้นหาเต็มแถว (พี่ต่อ 2026-12-14)
    ok((await page.getByRole('combobox', { name: 'เรียงลำดับ' }).count()) === 0, 'หน้าบทความไม่มี dropdown เรียงลำดับ');
    const searchW = await page.evaluate(() => [document.querySelector('main input[type=search]').getBoundingClientRect().width, document.querySelector('main article').parentElement.parentElement.getBoundingClientRect().width]);
    ok(Math.abs(searchW[0] - searchW[1]) < 1, `ช่องค้นหากว้างเท่ากริดการ์ด (${searchW.join(' / ')})`);

    /* แผงหมวด: ทั้งหมด | แนะนำ · ยอดนิยม · มาใหม่ | หมวดหมู่ของระบบ (พี่ต่อ 2026-12-14 · คำชุดเดียวกับสินค้า 2026-12-27) */
    const aside = page.getByRole('navigation', { name: 'หมวดหมู่บทความ' });
    // จำนวนคิดจากบทความสาธิตใน DB (ห้ามเขียนตายตัว — ชุดสาธิตเปลี่ยนได้) · ขึ้นหน้าร้าน = เผยแพร่ และถึงเวลาแล้ว
    const now = new Date().toISOString();
    const all = read('articles');
    const live = all.filter((a) => a.published && a.publishedAt <= now);
    const catName = (id) => read('categories').find((c) => c.id === id)?.name;
    const liveIn = (name) => live.filter((a) => catName(a.categoryId) === name).length;
    const scheduled = all.find((a) => a.published && a.publishedAt > now);
    const draft = all.find((a) => !a.published);
    const rows = await aside.locator('a').evaluateAll((as) => as.map((a) => a.textContent.replace(/\s+/g, '')));
    const expectTop = [`ทั้งหมด${live.length}`, `แนะนำ${live.filter((a) => a.featured).length}`, `ยอดนิยม${Math.min(6, live.filter((a) => a.views > 0).length)}`, `มาใหม่${Math.min(6, live.length)}`];
    ok(expectTop.every((t, i) => rows[i] === t), `แผงหมวดเรียง ทั้งหมด → แนะนำ/ยอดนิยม/มาใหม่ (${rows.slice(0, 4).join(' | ')})`);
    const schedCat = catName(scheduled.categoryId);
    ok(rows.includes(`${schedCat}${liveIn(schedCat)}`) && rows.includes(`เครื่องดื่ม${liveIn('เครื่องดื่ม')}`), `ต่อด้วยหมวดหมู่ของระบบ นับเฉพาะบทความที่ขึ้นแล้ว (${schedCat} ไม่นับบทความตั้งเวลา)`);
    await aside.getByRole('link', { name: /^ยอดนิยม/ }).click();
    await page.waitForURL('**/articles?collection=popular');
    // สลับหมวดมีสำเนาการ์ดเดิมรองใต้การ์ดใหม่ ~0.5 วิ (ListingBody) — รอให้ถอดก่อนนับ
    await page.waitForTimeout(1000);
    const popular = [...live].sort((a, b) => b.views - a.views)[0];
    ok((await page.locator('main article h3').first().textContent())?.trim() === popular.title, `ยอดนิยมเรียงยอดอ่านมากสุดก่อน (${popular.title} ${popular.views})`);
    await aside.getByRole('link', { name: new RegExp(`^${schedCat}`) }).click();
    await page.waitForURL(/category=/);
    await page.waitForTimeout(1000);
    ok((await page.locator('main article').count()) === liveIn(schedCat), `หมวด${schedCat}มี ${liveIn(schedCat)} บทความ`);
    const inCat = await page.locator('main article h3').allTextContents();
    ok(inCat.every((t) => live.some((a) => a.title === t.trim() && catName(a.categoryId) === schedCat)), 'เลือกหมวดเห็นเฉพาะบทความในหมวด');
    await page.goto(`${BASE}/articles`);

    const cards = page.locator('main article');
    const count = await cards.count();
    // บทความสาธิต (fixture) มีทั้งเผยแพร่แล้ว · ตั้งเวลาอนาคต · ฉบับร่าง (ยอดนิยม/ใหม่ตัดที่ 6)
    ok(count === live.length, `แสดงเฉพาะบทความที่ถึงเวลาเผยแพร่ (${count} ใบ)`);
    const html = await page.content();
    ok(!html.includes(draft.title) && !html.includes(scheduled.title), 'ฉบับร่างและบทความตั้งเวลาไม่ขึ้นหน้าร้าน');

    const title = (await cards.first().locator('h3').textContent())?.trim();
    const viewsOf = () => read('articles').find((a) => a.title === title).views;
    const before = viewsOf();
    await cards.first().locator('a').first().click();
    await page.waitForURL('**/articles/**');
    ok((await page.locator('main h1').textContent())?.trim() === title, 'กดการ์ดแล้วเข้าหน้าอ่านบทความเดียวกัน');
    await page.waitForTimeout(800);
    ok(viewsOf() === before + 1, `เปิดอ่านแล้วนับยอดอ่าน +1 (${before} → ${viewsOf()})`);
    await page.reload();
    await page.waitForTimeout(800);
    ok(viewsOf() === before + 1, 'รีเฟรชในแท็บเดิมไม่นับซ้ำ');
    ok((await page.locator('main h2').count()) > 0, 'เนื้อหามีหัวข้อย่อยจาก "## "');
    ok((await page.locator('main ul li').count()) > 0, 'เนื้อหามีรายการจาก "- "');
    // เปิดบทความแล้วแผงหมวดยังอยู่ ไฮไลต์หมวดของบทความ · จอใหญ่ไม่มีปุ่มกลับ · เนื้อหาเต็มคอลัมน์ขวา (พี่ต่อ 2026-12-14)
    ok((await page.getByRole('button', { name: 'ย้อนกลับ' }).count()) === 0, 'จอใหญ่ไม่มีปุ่มย้อนกลับ');
    const detailAside = page.getByRole('navigation', { name: 'หมวดหมู่บทความ' });
    ok((await detailAside.count()) === 1, 'หน้าอ่านบทความมีแผงหมวด');
    const cat = read('articles').find((a) => a.title === title).categoryId;
    const ofArticle = catName(cat) ?? 'ทั้งหมด';
    ok((await detailAside.locator('a[aria-current=page]').textContent())?.startsWith(ofArticle), `แผงไฮไลต์หมวดของบทความ (${ofArticle})`);
    const cols = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="หมวดหมู่บทความ"]').getBoundingClientRect();
      const h1 = document.querySelector('main article').getBoundingClientRect(); // การ์ดขาวของบทความ (หัวข้ออยู่ข้างในมี padding)
      const wrap = document.querySelector('header [class*=max-w-6xl]').getBoundingClientRect();
      return { gap: h1.left - nav.right, end: wrap.right - 16 - document.querySelector('main article').getBoundingClientRect().right };
    });
    ok(Math.abs(cols.gap - 16) < 1 && Math.abs(cols.end) < 1, `เนื้อหาอยู่คอลัมน์ขวาของแผง เต็มถึงขอบเว็บ (${JSON.stringify(cols)})`);
    // ท้ายหน้า = สินค้าแนะนำ การ์ดสินค้า (พี่ต่อ 2026-12-14 แทนบทความอื่น/สินค้าในหมวดเดียวกัน) · จอ 1280 (xl) แถวเดียว 4 ใบ · มือถือแถวเลื่อนซ่อนไว้
    const related = page.locator('section:has(h2:text-is("สินค้าแนะนำ"))');
    ok((await page.locator('h2:text-is("บทความอื่น")').count()) === 0, 'ไม่มีส่วนบทความอื่นแล้ว');
    ok((await related.locator('.group:has(h3):visible').count()) === 4, 'ท้ายหน้ามีสินค้าแนะนำ 4 ใบบนจอคอม');
    ok((await related.locator('a:text-is("ดูทั้งหมด")').getAttribute('href'))?.startsWith('/products'), 'ดูทั้งหมด ไปหน้าสินค้า');
    // คำจากชื่อบทความจับชื่อสินค้า: บทความมัทฉะ → สินค้ามัทฉะขึ้นก่อน และดูทั้งหมดค้นคำว่ามัทฉะ
    const matchaSlug = read('articles').find((a) => a.title.includes('มัทฉะ')).slug;
    await page.goto(`${BASE}/articles/${encodeURIComponent(matchaSlug)}`);
    const matchaNames = await related.locator('.group:has(h3):visible h3').allTextContents();
    ok(matchaNames.length > 0 && matchaNames[0].includes('มัทฉะ'), `บทความมัทฉะแนะนำสินค้ามัทฉะก่อน (${matchaNames[0]})`);
    ok((await related.locator('a:text-is("ดูทั้งหมด")').getAttribute('href')) === `/products?q=${encodeURIComponent('มัทฉะ')}`, 'ดูทั้งหมดของบทความมัทฉะ = ค้นหามัทฉะ');
    await shot(page, '17-article');

    // ไม่มีเลื่อนแนวนอน
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok(!wide, 'หน้าอ่านบทความไม่มี horizontal scroll');

    /* ---------- ค้นหา ---------- */
    await page.goto(`${BASE}/search?q=มัทฉะ`);
    await page.locator('#search-articles').waitFor();
    ok((await page.locator('#search-articles').textContent())?.includes('บทความ'), 'หน้าค้นหามีหัวข้อบทความ');
    const order = await page.evaluate(() => [...document.querySelectorAll('main h2, section h2')].map((h) => h.id).filter(Boolean));
    ok(order.indexOf('search-articles') === order.length - 1, 'บทความอยู่ท้ายสุด (โปรโมชัน → สินค้า → บทความ)');

    /* ---------- หลังบ้าน ---------- */
    await login(page);
    ok((await page.locator('aside a[href="/admin/articles"], a[href="/admin/articles"]').count()) > 0, 'เมนูหลังบ้านมี "บทความ"');
    await page.goto(`${BASE}/admin/articles`);
    ok((await page.locator('tbody tr').count()) === all.length, 'ตารางหลังบ้านเห็นทั้งฉบับร่างและตั้งเวลา');
    const badges = await page.locator('tbody tr').allTextContents();
    ok(badges.some((t) => t.includes('ฉบับร่าง')) && badges.some((t) => t.includes('ตั้งเวลา')), 'มีสถานะ ฉบับร่าง/ตั้งเวลา');

    await page.click('a[href="/admin/articles/new"]');
    await page.waitForURL('**/admin/articles/new');
    await page.fill('#title', 'ทดสอบบทความใหม่');
    ok((await page.locator('#slug').count()) === 0, 'ไม่มีช่อง slug (URL มาจากหัวข้อ)');
    await page.fill('#excerpt', 'สรุปสั้นสำหรับทดสอบ');
    await page.fill('#body', 'ย่อหน้าแรกของบทความทดสอบ\n\n## หัวข้อย่อย\n\n- ข้อหนึ่ง\n- ข้อสอง');
    await pick(page, '#categoryId', 'เครื่องดื่ม');
    await page.check('input[name=featured]');
    // รูปปก: ออกแบบเองแบบบทความลูกค้า (ค่าเริ่มต้น) — ปุ่มบันทึกรอจนวาดปกเสร็จ (พี่ต่อ 2026-12-27)
    ok((await page.getByRole('tab', { name: 'ออกแบบปก' }).getAttribute('aria-selected')) === 'true', 'บทความใหม่เริ่มที่โหมดออกแบบปก');
    await page.fill('#coverHeadline', 'ทดสอบ / *ปกบทความ*');
    await page.getByLabel('ค้นหาสินค้าบนปก').fill('มัทฉะ');
    await page.getByRole('listbox', { name: 'ผลค้นหาสินค้าบนปก' }).getByRole('option').first().click();
    ok((await page.locator('[data-cover-product]').count()) === 1, 'เลือกสินค้าบนปกได้');
    // card ผู้ใช้ใน shell ก็มีปุ่ม submit (ออกจากระบบ) → เจาะจงปุ่มของฟอร์มบทความ
    await page.locator('form button[type=submit]', { hasText: 'เพิ่มบทความ' }).click();
    await page.waitForURL('**/admin/articles?saved=1');
    ok((await page.locator('tbody tr').count()) === all.length + 1, 'บันทึกแล้วมีบทความเพิ่ม');
    const saved = read('articles').find((a) => a.title === 'ทดสอบบทความใหม่');
    ok(saved.cover?.startsWith('/uploads/') && saved.coverDesign?.headline === 'ทดสอบ / *ปกบทความ*' && saved.coverDesign.products.length === 1, `บันทึกปกที่วาด (อัปโหลดตอนบันทึก) + ค่าออกแบบ (${saved.cover})`);

    await page.goto(`${BASE}/articles`);
    ok((await page.locator('main article').count()) === live.length + 1, 'บทความใหม่ขึ้นหน้าร้านทันที');
    const after = await page.getByRole('navigation', { name: 'หมวดหมู่บทความ' }).locator('a').evaluateAll((as) => as.map((a) => a.textContent.replace(/\s+/g, '')));
    ok(after.includes(`แนะนำ${live.filter((a) => a.featured).length + 1}`) && after.includes(`เครื่องดื่ม${liveIn('เครื่องดื่ม') + 1}`), 'บันทึกหมวด + แนะนำจากฟอร์มแล้วนับในแผง');

    // พักไว้ (unpublish) แล้วต้องหายจากหน้าร้าน
    await page.goto(`${BASE}/admin/articles`);
    await page.locator('tbody tr', { hasText: 'ทดสอบบทความใหม่' }).getByRole('button', { name: 'ปิด', exact: true }).click();
    await page.waitForTimeout(600);
    await page.goto(`${BASE}/articles`);
    ok((await page.locator('main article').count()) === live.length, 'กดพักไว้แล้วหายจากหน้าร้าน');

    /* ---------- อ้างอิงสินค้าในเนื้อหา (พี่ต่อ 2026-12-14) ---------- */
    const matchaArticle = read('articles').find((a) => a.title.includes('มัทฉะ'));
    await page.goto(`${BASE}/admin/articles/${matchaArticle.id}`);
    // เคอร์เซอร์อยู่ที่หัวข้อย่อยแรก → ตัวอ้างอิงถูกวางถัดจากหัวข้อนั้น
    await page.locator('#body h2').first().click();
    await page.getByRole('button', { name: 'อ้างอิงสินค้า' }).click();
    await page.getByLabel('ค้นหาสินค้าที่จะอ้างอิง').fill('มัทฉะ');
    const hit = page.getByRole('option', { name: /มัทฉะ/ }).first();
    await hit.waitFor();
    const refName = (await hit.locator('span span').first().textContent()).trim();
    await hit.click();
    ok((await page.locator('#body h2 + [data-product]').count()) === 1, 'ตัวแก้ไข: ตัวอ้างอิงอยู่ถัดจากหัวข้อที่เคอร์เซอร์อยู่');
    await page.locator('form button[type=submit]', { hasText: 'บันทึกการแก้ไข' }).click();
    await page.waitForURL('**/admin/articles?saved=1');
    ok(read('articles').find((a) => a.id === matchaArticle.id).body.includes('data-product="'), 'บันทึกตัวอ้างอิงลงเนื้อหาแล้ว');

    await page.goto(`${BASE}/articles/${encodeURIComponent(matchaArticle.slug)}`);
    const ref = page.locator('.article-text > aside.article-product');
    ok((await ref.count()) === 1, 'หน้าร้าน: ตัวอ้างอิงกลายเป็นการ์ดสินค้าในเนื้อหา');
    ok((await ref.locator('h3').textContent())?.trim() === refName, `การ์ดเป็นสินค้าที่เลือก (${refName})`);
    const place = await ref.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const next = el.nextElementSibling.getBoundingClientRect();
      const body = el.parentElement.getBoundingClientRect();
      return { float: getComputedStyle(el).float, prev: el.previousElementSibling.tagName, topGap: r.top - next.top, right: body.right - r.right };
    });
    ok(place.float === 'right' && place.prev === 'H2' && Math.abs(place.topGap) < 1 && Math.abs(place.right) < 1, `การ์ดชิดขวา ขอบบนตรงย่อหน้าแรกของหัวข้อ (${JSON.stringify(place)})`);

    // เคอร์เซอร์ต้นบรรทัดแรกของเนื้อหา → ตัวอ้างอิงเป็นบรรทัดแรก → หน้าร้านลอยขวาระดับหัวข้อบทความ (พี่ต่อ 2026-12-14)
    await page.goto(`${BASE}/admin/articles/${matchaArticle.id}`);
    await page.locator('#body').evaluate((el) => {
      const first = el.firstElementChild;
      const walker = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
      const text = walker.nextNode() ?? first;
      el.focus();
      document.getSelection().setBaseAndExtent(text, 0, text, 0);
    });
    await page.waitForTimeout(100);
    await page.getByRole('button', { name: 'อ้างอิงสินค้า' }).click();
    await page.getByLabel('ค้นหาสินค้าที่จะอ้างอิง').fill('มัทฉะ');
    const leadHit = page.getByRole('option', { name: /มัทฉะ/ }).nth(1);
    await leadHit.waitFor();
    const leadName = (await leadHit.locator('span span').first().textContent()).trim();
    await leadHit.click();
    ok((await page.locator('#body > [data-product]:first-child').count()) === 1, 'ตัวแก้ไข: เคอร์เซอร์ต้นบรรทัด = วางเหนือบรรทัดนั้น (เป็นบรรทัดแรก)');
    await page.locator('form button[type=submit]', { hasText: 'บันทึกการแก้ไข' }).click();
    await page.waitForURL('**/admin/articles?saved=1');

    await page.goto(`${BASE}/articles/${encodeURIComponent(matchaArticle.slug)}`);
    const lead = page.locator('.article-text > aside.article-lead');
    ok((await lead.locator('h3').textContent())?.trim() === leadName, `การ์ดบรรทัดแรกเป็นสินค้าที่เลือก (${leadName})`);
    const top = await lead.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el.parentElement.querySelector('h1'));
      // วัดตัวหนังสือ (กล่อง h1 ยาวเต็มแถวใต้การ์ดลอยเสมอ มีแต่บรรทัดที่หดหลบ)
      const lines = [...range.getClientRects()];
      const h1 = { top: Math.min(...lines.map((l) => l.top)), right: Math.max(...lines.map((l) => l.right)) };
      const box = el.parentElement.parentElement.getBoundingClientRect();
      return { float: getComputedStyle(el).float, top: Math.round(r.top - box.top), right: Math.round(box.right - r.right), h1Top: Math.round(h1.top - r.top), h1Right: Math.round(r.left - h1.right) };
    });
    ok(top.float === 'right' && top.top === top.right && top.top >= 20 && top.h1Top >= 0 && top.h1Top <= 12 && top.h1Right > 0, `การ์ดลอยขวาระดับหัวข้อ ห่างบนเท่าห่างขวา (${JSON.stringify(top)})`);
    ok((await page.locator('.article-text > aside.article-product:visible').count()) === 2, 'การ์ดที่เห็น = บรรทัดแรก 1 + ใต้หัวข้อย่อย 1 (ตัวมือถือซ่อน)');
  } catch (e) {
    console.log('💥', e.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
