/**
 * ตรวจข้อมูลใน DB ว่าพร้อมขึ้นเว็บจริงไหม — อ่านอย่างเดียว ไม่แก้อะไร
 *   npm run data:check                       # DB ในเครื่อง
 *   DATABASE_URL=<neon> npm run data:check   # เว็บจริง (ก่อน/หลัง deploy หรือหลังนำเข้า)
 *
 * เกิดจาก 2026-12-11: นำเข้า Giffarine ลง Neon แล้วเว็บจริงไม่ตรงกับในเครื่องหลายจุด
 * (โปรชี้หมวดที่ถูกลบ · ไม่มีสินค้าแนะนำ · แบนเนอร์ชี้รูปชุดเก่า · ไม่มีสติกเกอร์) — ไม่มีอะไรพังให้เห็นตอน build
 * ✗ = ต้องแก้ก่อนเปิดร้าน (exit 1) · ! = ควรดู
 */
import { access } from 'node:fs/promises';
import path from 'node:path';
import { closeDb, db } from '../src/lib/db/client';
import { articles, categories, documents, orders, products, promotions, stamps, users } from '../src/lib/db/schema';
import { verifyPassword } from '../src/lib/auth/password';
import { env, isDemo } from '../src/lib/env';
import type { Homepage } from '../src/lib/types';

const errors: string[] = [];
const warns: string[] = [];
const host = new URL(env().DATABASE_URL).hostname;
const remote = !['localhost', '127.0.0.1', 'db', '0.0.0.0'].includes(host);

const exists = (p: string) => access(p).then(() => true, () => false);

/** รูปที่ DB ชี้ต้องเปิดได้บนเว็บที่ DB นี้เป็นของ — /uploads/ อยู่ในเครื่องเท่านั้น เว็บจริงไม่มี */
async function checkImage(where: string, src: string | null | undefined) {
  if (!src) return;
  if (src.startsWith('/seed/')) {
    if (!(await exists(path.join(process.cwd(), 'public', src)))) errors.push(`${where}: ไม่มีไฟล์ ${src} ใน public/seed`);
  } else if (src.startsWith('/uploads/')) {
    if (remote) errors.push(`${where}: รูป ${src} อยู่ในเครื่อง เว็บจริงเปิดไม่เห็น (ต้องอัปโหลดผ่าน Blob)`);
  } else if (!/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(src)) {
    warns.push(`${where}: รูปจากที่อื่น ${src}`);
  }
}

async function main() {
  console.log(`ตรวจข้อมูลใน ${host}${remote ? ' (เว็บจริง)' : ''} · โหมด${isDemo() ? 'สาธิต' : 'ร้านจริง'}`);

  const cats = await db().select({ id: categories.id, name: categories.name, image: categories.image, active: categories.active }).from(categories);
  const prods = await db()
    .select({ id: products.id, sku: products.sku, name: products.name, images: products.images, categoryId: products.categoryId, active: products.active, featured: products.featured, stampIds: products.stampIds, price: products.price })
    .from(products);
  const stampRows = await db().select().from(stamps);
  const catIds = new Set(cats.map((c) => c.id));
  const prodIds = new Set(prods.map((p) => p.id));
  const stampIds = new Set(stampRows.map((s) => s.id));

  // สินค้า
  const live = prods.filter((p) => p.active);
  if (live.length === 0) errors.push('ไม่มีสินค้าเปิดขายเลย');
  const noCat = prods.filter((p) => !catIds.has(p.categoryId));
  if (noCat.length) errors.push(`สินค้า ${noCat.length} ตัวชี้หมวดที่ไม่มี (${noCat.slice(0, 5).map((p) => p.sku).join(', ')})`);
  const noImg = live.filter((p) => p.images.length === 0);
  if (noImg.length) warns.push(`สินค้าเปิดขาย ${noImg.length} ตัวไม่มีรูป (${noImg.slice(0, 5).map((p) => p.sku).join(', ')})`);
  const zero = live.filter((p) => p.price <= 0);
  if (zero.length) errors.push(`สินค้าเปิดขาย ${zero.length} ตัวราคา 0 (${zero.slice(0, 5).map((p) => p.sku).join(', ')})`);
  for (const p of live) for (const src of p.images.slice(0, 1)) await checkImage(`สินค้า ${p.sku}`, src);
  if (!live.some((p) => p.featured)) warns.push('ไม่มีสินค้าแนะนำ — หน้าแรก/แผงข้างกลุ่ม "สินค้าแนะนำ" ว่าง');
  const badStamp = prods.filter((p) => p.stampIds.some((id) => !stampIds.has(id)));
  if (badStamp.length) warns.push(`สินค้า ${badStamp.length} ตัวชี้สติกเกอร์ที่ไม่มีแล้ว (ไม่แสดง ล้างเองตอนบันทึกสินค้า)`);

  // หมวด
  for (const c of cats) await checkImage(`หมวด ${c.name}`, c.image);
  const emptyCats = cats.filter((c) => c.active && !live.some((p) => p.categoryId === c.id));
  if (emptyCats.length) warns.push(`หมวดเปิดอยู่แต่ไม่มีสินค้า: ${emptyCats.map((c) => c.name).join(', ')}`);

  // สติกเกอร์
  // แบบออกแบบในระบบไม่มีรูป (วาดสดเป็น SVG)
  for (const s of stampRows) if (!s.design) await checkImage(`สติกเกอร์ ${s.name}`, s.image);
  if (!stampRows.some((s) => s.active)) warns.push('ไม่มีสติกเกอร์ที่เปิดใช้ (โลโก้บนรูปสินค้าไม่ขึ้น)');

  // โปรโมชัน — ชี้หมวด/สินค้าที่ไม่มี = การ์ดขึ้น "?" และโปรไม่ลดให้ใคร
  const now = Date.now();
  for (const pr of await db().select().from(promotions)) {
    if (pr.scope.kind === 'all') continue;
    const pool = pr.scope.kind === 'categories' ? catIds : prodIds;
    const missing = pr.scope.ids.filter((id) => !pool.has(id));
    const running = pr.active && pr.endsAt.getTime() > now;
    if (missing.length || pr.scope.ids.length === 0) {
      (running ? errors : warns).push(`โปร "${pr.name}" ชี้${pr.scope.kind === 'categories' ? 'หมวด' : 'สินค้า'}ที่ไม่มี ${missing.length || 'ทั้งหมด'} รายการ${running ? '' : ' (หมดเวลา/ปิดแล้ว)'}`);
    }
  }

  // หน้าแรก (โฆษณา)
  const doc = (await db().select().from(documents)).find((d) => d.name === 'homepage');
  const home = doc?.data as Homepage | undefined;
  if (!home) warns.push('ยังไม่ได้ตั้งโฆษณาหน้าแรก (ใช้ภาพค่าเริ่มต้น)');
  else {
    for (const s of home.slides ?? []) await checkImage(`โฆษณา ${s.title || s.id}`, s.image);
    await checkImage('โฆษณา ค่าเริ่มต้น', home.fallback?.image);
    if (home.popup?.enabled) await checkImage('ป๊อปอัป', home.popup.image);
    const old = (home.slides ?? []).filter((s) => s.active && s.image?.endsWith('.svg'));
    if (old.length) warns.push(`โฆษณา ${old.length} ใบยังเป็นรูป svg ชุดตัวอย่างเดิม`);
  }

  // บทความ
  for (const a of await db().select({ title: articles.title, cover: articles.cover }).from(articles)) await checkImage(`บทความ ${a.title}`, a.cover);

  // ออเดอร์ที่ชี้สินค้าซึ่งไม่มีแล้ว — ประวัติยังอ่านได้ (เก็บชื่อ/ราคาไว้ในออเดอร์) แต่ยอดขายดีจะไม่นับ
  const orphanLines = (await db().select({ lines: orders.lines }).from(orders)).flatMap((o) => o.lines).filter((l) => !prodIds.has(l.productId));
  if (orphanLines.length) warns.push(`รายการในออเดอร์ ${orphanLines.length} รายการชี้สินค้าที่ไม่มีแล้ว (สินค้าขายดี/ขายแล้วไม่นับ)`);

  // บัญชี — ร้านจริงห้ามมีบัญชีสาธิตรหัสเดิม (รหัสโชว์อยู่ในโค้ด/เอกสาร ใครก็เข้าหลังบ้านได้)
  const demo: Record<string, string> = { admin: 'admin1234', staff: 'staff1234', customer: 'customer1234' };
  const userRows = await db().select({ username: users.username, passwordHash: users.passwordHash, role: users.role }).from(users);
  for (const u of userRows) {
    const pw = demo[u.username.toLowerCase()];
    if (pw && (await verifyPassword(pw, u.passwordHash))) (isDemo() ? warns : errors).push(`บัญชีสาธิต "${u.username}" ยังใช้รหัสเดิม${isDemo() ? ' (ปิดก่อนเปิดร้าน)' : ''}`);
  }
  if (!userRows.some((u) => u.role === 'admin')) errors.push('ไม่มีบัญชีผู้ดูแลระบบ (npm run admin:create)');

  console.log(`\nสินค้าเปิดขาย ${live.length} · หมวด ${cats.length} · สติกเกอร์ ${stampRows.length} · โฆษณา ${home?.slides?.length ?? 0} · ผู้ใช้หลังบ้าน ${userRows.length}`);
  for (const e of errors) console.log(`✗ ${e}`);
  for (const w of warns) console.log(`! ${w}`);
  if (!errors.length && !warns.length) console.log('✓ ไม่พบปัญหา');
  else console.log(`\n${errors.length ? `ต้องแก้ ${errors.length} ข้อ` : 'ไม่มีข้อที่ต้องแก้'} · ควรดู ${warns.length} ข้อ`);
  if (errors.length) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
