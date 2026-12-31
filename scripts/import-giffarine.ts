/**
 * ดึงสินค้าทั้งหมดจาก giffarine.com เข้าร้าน (พี่ต่อ 2026-12-10) — **ล้างสินค้าและหมวดหมู่เดิมทิ้งทั้งหมด** แล้วใส่ใหม่
 *   npm run giffarine:import -- [--stock 10] [--cache .cache/giffarine] [--refresh] [--yes-wipe-remote]
 *
 * ขั้นตอน (ทุกขั้นเก็บแคชไว้ใน --cache รันซ้ำไม่ยิงเว็บต้นทางซ้ำ · --refresh = ดึงรายการและหน้าสินค้าใหม่หมด)
 *   1. รายการรหัส: หน้า /products แยกตาม 6 กลุ่มของต้นทาง + หน้ารวม (สินค้าที่ไม่มีกลุ่ม · ลำดับ "ใหม่ล่าสุด")
 *   2. หน้าสินค้าแต่ละตัว → parseGiffarineProduct (ตัวเดียวกับปุ่มซิงก์ในฟอร์ม)
 *   3. รูป (ไม่เกิน 6 รูป/สินค้า เท่าที่ฟอร์มรับ) → มี BLOB_READ_WRITE_TOKEN = Vercel Blob · ไม่มี = public/uploads/giffarine/
 *   4. หมวด = giffarineCategory() (13 หมวด) · จำนวนคงเหลือเท่ากันทุกตัว (--stock)
 * รันซ้ำได้: สินค้า/หมวดที่มีอยู่แล้วคง id เดิม (จับคู่ด้วยรหัสสินค้า/slug) พร้อมสถานะแนะนำและตราบนรูป — ออเดอร์ โปร ตะกร้าจึงไม่หลุด
 * สินค้าแนะนำเริ่มต้น = FEATURED_SKUS (ใช้เฉพาะตอนร้านยังไม่มีสินค้าแนะนำเลย)
 * ออเดอร์ที่ชี้สินค้าซึ่งไม่มีแล้ว (ออเดอร์สาธิตสมัย mockup) ผูกเข้าสินค้าจริงด้วย planRelink — สินค้าขายดี/ขายแล้วจึงมีข้อมูล (พี่ต่อ 2026-12-10)
 * ไม่แตะโปรโมชัน/บทความ — ลบสินค้าที่หายไปออกจากตะกร้าและรายการโปรดให้ ไม่งั้นค้างเป็นรายการผี
 * ยิงต้นทางทีละ 4 คำขอ เว้นจังหวะ (robots.txt ของ giffarine.com อนุญาตทุกหน้ายกเว้น /member/ และ /login)
 */
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import { eq, notInArray } from 'drizzle-orm';
import { closeDb, db } from '../src/lib/db/client';
import { newId } from '../src/lib/db/ids';
import { carts, categories, orders, products, promotions, wishlistItems } from '../src/lib/db/schema';
import { env } from '../src/lib/env';
import { categoryFromOldName, giffarineCategory, GIFFARINE_CATEGORIES, type GiffarineCategoryKey } from '../src/lib/giffarine/categories';
import { factsHowToUse, factsToDescription, GIFFARINE_ORIGIN, parseGiffarineProduct } from '../src/lib/giffarine/parse';
import { remapScope } from '../src/lib/giffarine/promo-scope';
import { optimizeImage } from '../src/lib/image-optimize';
import { trimFrame } from '../src/lib/giffarine/trim-frame';
import { planRelink, type OrphanProduct } from '../src/lib/giffarine/relink';
import { sanitizeRichText, textToRichText } from '../src/lib/rich-text';
import { slugify } from '../src/lib/validation/common';

/** ไม่ใส่ข้อมูลร้าน/ผู้ใช้ใน header — บอกแค่ว่าเป็นตัวดึงข้อมูลสินค้า (เหมือนปุ่มซิงก์) */
const UA = 'Mozilla/5.0 (compatible; product-sync)';
const GROUPS: Record<string, string> = { 10: 'ของใช้ภายในบ้าน', 8: 'ความงามและของใช้ส่วนตัว', 13: 'อาหาร', 14: 'เกษตร', 9: 'เครื่องสำอาง', 12: 'สุขภาพและคุณภาพชีวิต' };
const MAX_IMAGES = 6;
/** สินค้าแนะนำเริ่มต้น — ตัวดังของ Giffarine คละหมวด 10 ตัว (หน้าแรกแสดง 2 แถว ใช้สูงสุด 8–9 ใบ) */
const FEATURED_SKUS = new Set(['82035', '41039', '41716', '41213', '41024', '15024', '11601', '13801', '37325', '14302']);

type CodeRec = { code: string; group: string | null; newIdx?: number };

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const STOCK = Number(arg('--stock') ?? 10);
const CACHE = path.resolve(arg('--cache') ?? '.cache/giffarine');
const REFRESH = process.argv.includes('--refresh');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const exists = (f: string) =>
  access(f).then(
    () => true,
    () => false,
  );

async function fetchText(url: string): Promise<string | null> {
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) });
      if (r.ok) return await r.text();
      if (r.status === 404) return null;
    } catch {
      /* ลองใหม่ */
    }
    await sleep(1500 * (t + 1));
  }
  throw new Error(`ดึงไม่ได้: ${url}`);
}

/** ทำงานพร้อมกันไม่เกิน n ตัว — สุภาพกับเว็บต้นทาง */
async function pool<T>(items: T[], n: number, fn: (item: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < items.length) {
        const i = next++;
        await fn(items[i], i);
        await sleep(150);
      }
    }),
  );
}

const codesIn = (html: string) => [...new Set([...html.matchAll(/href="\/product\/([0-9A-Za-z_-]+)"/g)].map((m) => m[1]))];
const lastPage = (html: string) => Math.max(1, ...[...html.matchAll(/[?&](?:amp;)?page=(\d+)/g)].map((m) => Number(m[1])));

async function listCodes(): Promise<CodeRec[]> {
  const file = path.join(CACHE, 'codes.json');
  if (!REFRESH && (await exists(file))) return JSON.parse(await readFile(file, 'utf8'));
  const byCode = new Map<string, CodeRec>();
  for (const [g, label] of Object.entries(GROUPS)) {
    for (let page = 1, last = 1; page <= last; page++) {
      const html = (await fetchText(`${GIFFARINE_ORIGIN}/products?sortby=new&group=${g}&page=${page}`)) ?? '';
      if (page === 1) last = lastPage(html);
      for (const code of codesIn(html)) if (!byCode.has(code)) byCode.set(code, { code, group: label });
      process.stdout.write(`\rรายการ ${label} ${page}/${last} · รวม ${byCode.size}   `);
      await sleep(250);
    }
  }
  // หน้ารวม: เก็บตัวที่ไม่มีกลุ่ม + ลำดับ "ใหม่ล่าสุด" ไว้ตั้งวันที่เพิ่มสินค้า
  for (let page = 1, last = 1, idx = 0; page <= last; page++) {
    const html = (await fetchText(`${GIFFARINE_ORIGIN}/products?sortby=new&page=${page}`)) ?? '';
    if (page === 1) last = lastPage(html);
    for (const code of codesIn(html)) {
      const rec = byCode.get(code) ?? { code, group: null };
      rec.newIdx ??= idx++;
      byCode.set(code, rec);
    }
    process.stdout.write(`\rรายการ หน้ารวม ${page}/${last} · รวม ${byCode.size}   `);
    await sleep(250);
  }
  console.log();
  const out = [...byCode.values()];
  await writeFile(file, JSON.stringify(out));
  return out;
}

async function loadPages(codes: CodeRec[]) {
  await mkdir(path.join(CACHE, 'pages'), { recursive: true });
  let done = 0;
  await pool(codes, 4, async ({ code }) => {
    const f = path.join(CACHE, 'pages', `${code}.html`);
    if (REFRESH || !(await exists(f))) {
      const html = await fetchText(`${GIFFARINE_ORIGIN}/product/${code}`);
      if (html) await writeFile(f, html);
    }
    if (++done % 50 === 0) process.stdout.write(`\rหน้าสินค้า ${done}/${codes.length}   `);
  });
  console.log(`\rหน้าสินค้า ${codes.length}/${codes.length}   `);
}

/** รูปต้นทาง → path ที่เก็บในระบบเรา · ชื่อไฟล์คงที่ตามต้นทาง รันซ้ำจึงเขียนทับ ไม่งอกไฟล์ใหม่ */
async function storeImages(urls: string[]): Promise<string[]> {
  const token = env().BLOB_READ_WRITE_TOKEN;
  const out: string[] = [];
  for (const url of urls.slice(0, MAX_IMAGES)) {
    if (!url.startsWith(`${GIFFARINE_ORIGIN}/image/goods/`)) continue;
    const name = path.basename(new URL(url).pathname).replace(/[^A-Za-z0-9._-]/g, '');
    const cached = path.join(CACHE, 'img', name);
    if (!(await exists(cached))) {
      let ok = false;
      for (let t = 0; t < 3 && !ok; t++) {
        try {
          const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) });
          const type = r.headers.get('content-type') ?? '';
          if (r.ok && type.startsWith('image/')) {
            await writeFile(cached, new Uint8Array(await r.arrayBuffer()));
            ok = true;
          } else if (r.status === 404) break;
        } catch {
          await sleep(1000 * (t + 1));
        }
      }
      if (!ok) continue;
    }
    // ย่อแบบเดียวกับที่อัปจากหลังบ้าน (ต้นทาง 2000×2000 → 1600 webp) — Blob ใช้พื้นที่น้อยลงมาก (โควตา Hobby 1 GB)
    // ลบเส้นกรอบบาง ๆ ที่ขอบรูปบางตัวก่อน (ฉลาก/กล่องคลี่ ~30 รูป) แล้วค่อยย่อ
    const clean = await trimFrame(new Uint8Array(await readFile(cached)), 'image/jpeg');
    const img = await optimizeImage(clean.bytes, clean.contentType);
    // รูปที่ตัดกรอบแล้วต่อท้าย -c = URL ใหม่ — ชื่อเดิมถูกจำไว้ทั้งเบราว์เซอร์ (1 วัน) CDN ของ Blob และ /_next/image (31 วัน) จะเห็นรูปมีกรอบต่อ
    const base = clean.contentType === 'image/jpeg' ? name : name.replace(/(\.[^.]+)$/, '-c$1');
    const stored = img.contentType === 'image/webp' ? base.replace(/\.[^.]+$/, '.webp') : base;
    if (token) {
      const blob = await put(`uploads/giffarine/${stored}`, Buffer.from(img.bytes), { access: 'public', token, addRandomSuffix: false, allowOverwrite: true, contentType: img.contentType });
      out.push(blob.url);
    } else {
      await writeFile(path.join(process.cwd(), 'public', 'uploads', 'giffarine', stored), img.bytes);
      out.push(`/uploads/giffarine/${stored}`);
    }
  }
  return out;
}

/** กันพลาดล้าง DB จริง: host ที่ไม่ใช่เครื่องตัวเองต้องยืนยันด้วย flag (แบบเดียวกับ seed) */
function assertSafeTarget() {
  const host = new URL(env().DATABASE_URL).hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === 'db';
  if (!local && !process.argv.includes('--yes-wipe-remote')) {
    console.error(`ไม่นำเข้า: DATABASE_URL ชี้ไปที่ ${host} (ไม่ใช่เครื่องนี้) — สคริปต์นี้ลบสินค้าและหมวดหมู่ทั้งหมด\nถ้าตั้งใจจริงให้รันใหม่พร้อม --yes-wipe-remote`);
    process.exit(1);
  }
  // DB จริงแต่ไม่มี BLOB token → รูปจะถูกเขียนลง public/uploads ของเครื่องนี้ ซึ่งเว็บจริงไม่มี = รูปเสียทั้งร้าน (กันพลาด 2026-12-11)
  if (!local && !env().BLOB_READ_WRITE_TOKEN) {
    console.error(`ไม่นำเข้า: DATABASE_URL ชี้ไปที่ ${host} แต่ไม่มี BLOB_READ_WRITE_TOKEN — รูปจะไปอยู่ในเครื่องนี้ เว็บจริงเปิดไม่เห็น`);
    process.exit(1);
  }
}

async function main() {
  assertSafeTarget();
  if (!Number.isInteger(STOCK) || STOCK < 0) throw new Error('--stock ต้องเป็นจำนวนเต็มตั้งแต่ 0');
  await mkdir(path.join(CACHE, 'img'), { recursive: true });
  await mkdir(path.join(process.cwd(), 'public', 'uploads', 'giffarine'), { recursive: true });

  const codes = await listCodes();
  await loadPages(codes);

  // ของเดิมในร้าน — คง id/สถานะไว้ให้ออเดอร์ โปร ตะกร้า รายการโปรด ยังชี้ถูกตัว
  const oldProductRows = await db().select({ id: products.id, sku: products.sku, name: products.name, price: products.price, featured: products.featured, stampIds: products.stampIds }).from(products);
  const oldProducts = new Map(oldProductRows.map((r) => [r.sku, r]));
  const oldCatRows = await db().select({ id: categories.id, slug: categories.slug, name: categories.name }).from(categories);
  const oldCats = new Map(oldCatRows.map((r) => [r.slug, r.id]));
  // นับเฉพาะของเดิมที่ยังอยู่ในชุดใหม่ — สินค้าแนะนำของ mockup ที่ถูกลบไม่นับ (เคยทำให้ร้านไม่มีสินค้าแนะนำเลยหลังนำเข้าทับ mockup)
  const newSkus = new Set(codes.map((c) => c.code.replace(/_N1$/i, '').replace('_', '-')));
  const anyFeatured = oldProductRows.some((r) => r.featured && newSkus.has(r.sku));

  const cats = GIFFARINE_CATEGORIES.map((c, i) => ({ id: oldCats.get(slugify(c.name)) ?? (c.formerly && oldCats.get(slugify(c.formerly))) ?? newId('c'), slug: slugify(c.name), name: c.name, icon: c.icon, sortOrder: (i + 1) * 10, active: true, image: null }));
  const catId = Object.fromEntries(GIFFARINE_CATEGORIES.map((c, i) => [c.key, cats[i].id]));
  const now = Date.now();
  const rows: (typeof products.$inferInsert)[] = [];
  const skipped: string[] = [];
  const seenSlug = new Set<string>();

  let done = 0;
  for (const rec of codes) {
    const f = path.join(CACHE, 'pages', `${rec.code}.html`);
    const p = (await exists(f)) ? parseGiffarineProduct(await readFile(f, 'utf8'), rec.code) : null;
    if (!p?.name || p.price === null) {
      skipped.push(rec.code);
      continue;
    }
    // รหัสชนิดหลัก (_N1) ใช้เลขล้วนแบบที่พิมพ์ในฟอร์ม · ชนิดอื่นต่อท้าย เช่น 41218-n2
    const sku = rec.code.replace(/_N1$/i, '').replace('_', '-');
    const slug = slugify(sku);
    if (seenSlug.has(slug)) continue;
    seenSlug.add(slug);
    const images = await storeImages(p.images);
    const details = sanitizeRichText(textToRichText(p.details));
    const old = oldProducts.get(sku);
    rows.push({
      id: old?.id ?? newId('p'),
      sku,
      slug,
      name: p.name.slice(0, 120),
      description: factsToDescription(p.facts).slice(0, 2000),
      details,
      howToUse: factsHowToUse(p.facts).slice(0, 5000),
      categoryId: catId[giffarineCategory(p.name, rec.group)],
      price: Math.round(p.price * 100),
      stock: STOCK,
      images,
      stampIds: old?.stampIds ?? [],
      active: true,
      featured: anyFeatured ? (old?.featured ?? false) : FEATURED_SKUS.has(sku),
      // ลำดับ "ใหม่ล่าสุด" ของต้นทาง → ตัวบนสุดของต้นทางเป็นตัวใหม่สุดในร้านเรา
      createdAt: new Date(now - (rec.newIdx ?? codes.length) * 60_000),
      updatedAt: new Date(now),
    });
    if (++done % 50 === 0) process.stdout.write(`\rเตรียมสินค้า+รูป ${done}/${codes.length}   `);
  }
  console.log(`\rเตรียมสินค้า+รูป ${rows.length}/${codes.length}   `);

  await db().transaction(async (tx) => {
    await tx.delete(products);
    await tx.delete(categories);
    await tx.insert(categories).values(cats);
    for (let i = 0; i < rows.length; i += 200) await tx.insert(products).values(rows.slice(i, i + 200));
    const ids = rows.map((r) => r.id!);
    const live = new Set(ids);
    // รายการโปรด/ตะกร้าที่ชี้สินค้าซึ่งไม่มีแล้ว — ทิ้งเฉพาะตัวนั้น ไม่งั้นค้างเป็นรายการผี
    await tx.delete(wishlistItems).where(notInArray(wishlistItems.productId, ids));
    for (const c of await tx.select({ guestId: carts.guestId, items: carts.items }).from(carts)) {
      const items = c.items.filter((i) => live.has(i.productId));
      if (items.length !== c.items.length) await tx.update(carts).set({ items }).where(eq(carts.guestId, c.guestId));
    }

    // ออเดอร์ที่ชี้สินค้าซึ่งไม่มีแล้ว → ผูกเข้าสินค้าจริง (ราคา/ยอดในออเดอร์คงเดิม เปลี่ยนแค่ตัวสินค้า ชื่อ รูป)
    const all = await tx.select({ id: orders.id, lines: orders.lines }).from(orders);
    const orphans = new Map<string, OrphanProduct>();
    for (const o of all) for (const l of o.lines) if (!live.has(l.productId)) orphans.set(l.productId, { productId: l.productId, name: l.name, unitPrice: Math.max(l.unitPrice, orphans.get(l.productId)?.unitPrice ?? 0) });
    // สินค้าที่โปรชี้แต่ไม่มีแล้ว ใช้แผนเดียวกับออเดอร์ — โปรกับประวัติขายจึงชี้สินค้าจริงตัวเดียวกัน
    const promoRows = await tx.select({ id: promotions.id, name: promotions.name, scope: promotions.scope, active: promotions.active }).from(promotions);
    const oldById = new Map(oldProductRows.map((r) => [r.id, r]));
    for (const pr of promoRows) {
      if (pr.scope.kind !== 'products') continue;
      for (const id of pr.scope.ids) {
        const old = oldById.get(id);
        if (!live.has(id) && old && !orphans.has(id)) orphans.set(id, { productId: id, name: old.name, unitPrice: old.price });
      }
    }
    const keyOf = Object.fromEntries(GIFFARINE_CATEGORIES.map((c, i) => [cats[i].id, c.key])) as Record<string, GiffarineCategoryKey>;
    const plan = planRelink(
      [...orphans.values()],
      rows.map((r) => ({ id: r.id!, name: r.name, image: r.images?.[0] ?? null, price: r.price, category: keyOf[r.categoryId] })),
    );
    let relinked = 0;
    for (const o of all) {
      if (!o.lines.some((l) => plan.has(l.productId))) continue;
      const lines = o.lines.map((l) => {
        const to = plan.get(l.productId);
        return to ? { ...l, productId: to.id, name: to.name, image: to.image } : l;
      });
      await tx.update(orders).set({ lines }).where(eq(orders.id, o.id));
      relinked++;
    }
    if (plan.size) console.log(`ผูกออเดอร์ ${relinked} ใบ เข้าสินค้าจริง ${plan.size} ตัว (เดิมชี้สินค้าที่ไม่มีแล้ว)`);

    // โปรที่ชี้หมวด/สินค้าซึ่งถูกลบ → ผูกเข้าของใหม่ (2026-12-11 เจอบน Neon: การ์ดโปรขึ้น "สินค้าในหมวด ?")
    // หมวดจับจากชื่อหมวดเดิม · ผูกไม่ได้เลยสักตัว = ปิดโปร ให้แอดมินเลือกใหม่ ดีกว่าโชว์โปรที่ไม่มีผล
    const catIdByKey = Object.fromEntries(GIFFARINE_CATEGORIES.map((c, i) => [c.key, cats[i].id])) as Record<GiffarineCategoryKey, string>;
    const catReplace = new Map<string, string>();
    for (const c of oldCatRows) {
      const key = categoryFromOldName(c.name);
      if (key) catReplace.set(c.id, catIdByKey[key]);
    }
    const productReplace = new Map([...plan].map(([from, to]) => [from, to.id]));
    const liveSets = { categories: new Set(cats.map((c) => c.id)), products: live };
    for (const pr of promoRows) {
      const r = remapScope(pr.scope, liveSets, { categories: catReplace, products: productReplace });
      if (!r.changed) continue;
      await tx.update(promotions).set({ scope: r.scope, active: r.empty ? false : pr.active, updatedAt: new Date() }).where(eq(promotions.id, pr.id));
      // บอกชื่อปลายทาง ให้แอดมินตรวจว่าผูกถูกไหม (สินค้าเลือกจากหมวด+ราคาใกล้ อาจไม่ใช่ตัวที่ตั้งใจ)
      const label = (id: string) => cats.find((c) => c.id === id)?.name ?? rows.find((x) => x.id === id)?.name ?? id;
      console.log(r.empty ? `  ปิดโปร "${pr.name}" — หมวด/สินค้าเดิมไม่มีแล้ว ผูกใหม่ไม่ได้ ต้องเลือกในหลังบ้าน` : `  ผูกโปร "${pr.name}" → ${r.scope.ids.map(label).join(', ')} (ตรวจในหลังบ้านอีกที)`);
    }
  });

  const count: Record<string, number> = {};
  for (const r of rows) count[r.categoryId] = (count[r.categoryId] ?? 0) + 1;
  console.log(`นำเข้า ${rows.length} สินค้า · ${cats.length} หมวด · ข้าม ${skipped.length}${skipped.length ? ` (${skipped.slice(0, 10).join(', ')})` : ''}`);
  for (const c of cats) console.log(`  ${c.name}: ${count[c.id] ?? 0}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
