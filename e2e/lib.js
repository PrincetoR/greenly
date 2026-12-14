/**
 * E2E ด้วย Playwright + Chrome ที่ติดตั้งในเครื่อง (channel: 'chrome') — ไม่ต้องดาวน์โหลด browser
 *   npm run dev            (อีก terminal)
 *   npm run e2e            (รันทุกไฟล์เรียงลำดับบน DB เดียวกับ dev · ตั้งข้อมูลทดสอบก่อนแต่ละไฟล์ แล้วคืนข้อมูล dev — ดู run-all.js)
 *   npm run e2e -- 05      (เฉพาะไฟล์ที่ขึ้นต้นด้วย 05) · ห้ามรันไฟล์ตรง ๆ ด้วย node — ข้อมูลทดสอบจะค้างใน DB dev
 * สินค้าที่เทสต์ใช้เป็นสินค้า Giffarine จริงที่ fixture เลือกให้ → อ่านจาก FX (ชื่อ ลิงก์ id หมวด) ห้ามเขียนชื่อ/รหัสสินค้าตายตัว
 * เซิร์ฟเวอร์ต้องปิด OPEN_ADMIN
 * ผลลัพธ์: ✅/❌ ต่อข้อ · ภาพหน้าจออยู่ใน e2e/shots/ (ไม่ commit)
 */
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const BASE = process.env.BASE ?? 'http://localhost:3000';
const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const SHOT = path.join(__dirname, 'shots');
const UPLOAD_TMP = path.join(os.tmpdir(), 'ec-test-upload.png');
fs.mkdirSync(SHOT, { recursive: true });

async function launch(viewport = { width: 1280, height: 900 }) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport, locale: 'th-TH' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('  [console.error]', m.text().slice(0, 200));
  });
  return { browser, ctx, page };
}

async function login(page, user = 'admin', pass = 'admin1234') {
  await page.goto(`${BASE}/admin/login`);
  await page.fill('#username', user);
  await page.fill('#password', pass);
  await page.click('button[type=submit]');
  await page.waitForURL((u) => u.pathname.startsWith('/admin/') && !u.pathname.startsWith('/admin/login'));
  // login พาไปตารางสินค้า (มีรูปย่อ /_next/image) — รอรูปในจอโหลดครบก่อนให้เทสต์ goto ต่อ
  // ตัดรูปที่กำลังย่อกลางคันบน next dev แล้ว image optimizer ค้างทั้งเซิร์ฟเวอร์ หน้าถัด ๆ ไปโหลดไม่จบ (2026-12-14)
  // เฉพาะรูปที่อยู่ในจอ — รูป lazy นอกจอไม่โหลดเลย complete เป็น false ตลอด
  await page.waitForFunction(() => [...document.querySelectorAll('main img')].filter((i) => { const r = i.getBoundingClientRect(); return i.offsetParent && r.top < innerHeight && r.bottom > 0; }).every((i) => i.complete), null, { timeout: 30000 });
}

/** เลือกค่าใน dropdown `Select` ของเรา (ไม่ใช่ <select>): กดปุ่ม (combobox) แล้วกดตัวเลือกตามข้อความ */
async function pick(page, selector, label) {
  await page.locator(selector).click();
  await page.locator('[role=listbox]').waitFor();
  await page.getByRole('option', { name: label, exact: true }).click();
  await page.locator('[role=listbox]').waitFor({ state: 'detached' });
}

const shot = (page, name) => page.screenshot({ path: `${SHOT}/${name}.png`, fullPage: true, caret: 'initial' });
const ok = (cond, msg) => {
  console.log(`${cond ? '✅' : '❌'} ${msg}`);
  if (!cond) process.exitCode = 1;
};

/**
 * อ่าน/เขียนข้อมูลทั้ง collection ใน DB (รูปแบบเดียวกับไฟล์ data/*.json สมัยก่อน) ผ่าน scripts/db-collection.ts
 * sync ให้เทสต์เดิมใช้ได้แบบไม่ต้อง await · write = ลบทั้งตารางแล้วใส่ใหม่ (ใช้กับ DB ในเครื่องเท่านั้น)
 */
const TSX = path.join(ROOT, 'node_modules', '.bin', 'tsx');
const dbCli = (args, input) =>
  execFileSync(TSX, ['--env-file-if-exists=.env.local', 'scripts/db-collection.ts', ...args], { cwd: ROOT, input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const read = (name) => JSON.parse(dbCli(['read', name]));
const write = (name, value) => {
  dbCli(['write', name], typeof value === 'string' ? value : JSON.stringify(value));
};

/** สินค้า/หมวดที่ fixture เลือก (scripts/e2e-fixture.ts → .cache/e2e-fixture.json) */
const FX = JSON.parse(fs.readFileSync(path.join(ROOT, '.cache', 'e2e-fixture.json'), 'utf8'));
/** สินค้าเปิดขายที่ช่องค้นหาหน้าร้านจะเจอ (ชื่อ · รหัส · คำอธิบาย ไม่สนตัวพิมพ์ — ตรงกับ ILIKE ใน lib/db/products.ts) */
const searchHits = (q, products = read('products')) => products.filter((p) => p.active && [p.name, p.sku, p.description].some((t) => t.toLowerCase().includes(q.toLowerCase())));

/** หน้ารายการส่งทีละ 12 — เลื่อนจนโหลดครบ ([data-load-more] หาย) ก่อนนับการ์ด */
async function loadAll(page) {
  await page.waitForLoadState('networkidle');
  for (let i = 0; i < 100 && (await page.locator('[data-load-more]').count()); i++) {
    await page.locator('[data-load-more]').scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(300);
  }
}

module.exports = { FX, searchHits, loadAll, BASE, PUBLIC, SHOT, UPLOAD_TMP, launch, login, shot, ok, pick, read, write };
