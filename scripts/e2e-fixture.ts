/**
 * เตรียมข้อมูลให้ e2e บน DB เดียวกับ dev โดยใช้สินค้า Giffarine จริง (พี่ต่อ 2026-12-13 — ไม่ล้างสินค้าแล้วใส่ mockup อีก)
 *   tsx scripts/e2e-fixture.ts [--history]
 * run-all เรียกก่อนทุกไฟล์ หลังคืนข้อมูล dev จาก snapshot — จบแล้ว run-all คืน snapshot ให้ ข้อมูล dev ไม่เปลี่ยน
 *
 * สิ่งที่ทำ (สินค้า/หมวด/รูปไม่สร้างใหม่ ไม่ลบ):
 *  - เลือกสินค้าจริงตามบทบาทที่เทสต์ใช้ (deterministic: เรียงรหัส) แล้ว**ตั้งราคา/คงเหลือชั่วคราว**ให้เลขในเทสต์คงที่
 *    drink = เครื่องดื่ม ฿95 (โปรลด 20% จำกัด 5 ชิ้น/สินค้า) · snack = อาหารและขนม ฿189 (ซื้อ 2 แถม 1)
 *    matcha = เครื่องดื่ม ฿350 (คูปอง MATCHA50) · plain = สินค้าที่ไม่มีโปรใดใช้ · gallery = สินค้าที่มี 3 รูป (ไม่แก้ราคา)
 *  - โปร/บทความ/ผู้ใช้/ตั้งค่า/สติกเกอร์/โฆษณา = ชุดสาธิตจาก demo-data.ts (ป๊อปอัปปิด ยกเว้น --history)
 *  - ออเดอร์/ชำระเงิน/ตะกร้า/รายการโปรด ว่าง (--history = ออเดอร์ย้อนหลัง 24 เดือนจากสินค้าจริง ให้แดชบอร์ดมีข้อมูล)
 *  - เขียน .cache/e2e-fixture.json ให้เทสต์อ่านผ่าน FX ใน e2e/lib.js
 * ใช้ได้กับ DB ในเครื่องเท่านั้น
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { closeDb } from '../src/lib/db/client';
import { exportCollection, replaceCollection } from '../src/lib/db/collections';
import { env } from '../src/lib/env';
import type { Category, Product } from '../src/lib/types';
import { demoArticles, demoHomepage, demoOrders, demoPromotions, demoRefs, demoUsers, settings, stamps } from './demo-data';

const HISTORY = process.argv.includes('--history');
const OUT = path.join(process.cwd(), '.cache', 'e2e-fixture.json');

function assertLocal() {
  const host = new URL(env().DATABASE_URL).hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') {
    console.error(`e2e-fixture: DATABASE_URL ชี้ไปที่ ${host} — ใช้ได้กับ DB ในเครื่องเท่านั้น`);
    process.exit(1);
  }
}

async function main() {
  assertLocal();
  const now = new Date();
  const categories = (await exportCollection('categories')) as Category[];
  const products = (await exportCollection('products')) as Product[];
  const catalog = { categories, products };
  const refs = demoRefs(catalog);
  if (!refs.drinks || !refs.snacks || !refs.supplement || !refs.matcha) {
    throw new Error('ไม่มีหมวด เครื่องดื่ม/อาหารและขนม/อาหารเสริม หรือสินค้ามัทฉะ — รัน npm run giffarine:import ก่อน');
  }

  // ชื่อที่ไม่ซ้อนกับชื่อสินค้าอื่น (เทสต์หาการ์ดด้วย hasText) และไม่ยาวจนแถวการ์ดต้องตัด
  const active = products.filter((p) => p.active && p.images.length > 0);
  const unique = (p: Product) => p.name.length <= 40 && !products.some((o) => o.id !== p.id && (o.name.includes(p.name) || p.name.includes(o.name)));
  const pickIn = (cat: Category, skip: string[] = []) => {
    const found = active.filter((p) => p.categoryId === cat.id && !skip.includes(p.id) && unique(p)).sort((a, b) => a.sku.localeCompare(b.sku))[0];
    if (!found) throw new Error(`ไม่มีสินค้าให้เลือกในหมวด ${cat.name}`);
    return found;
  };
  const matcha = refs.matcha;
  const drink = pickIn(refs.drinks, [matcha.id]);
  const snack = pickIn(refs.snacks);
  const promoCats = new Set([refs.drinks.id, refs.snacks.id, refs.supplement.id, refs.herbs?.id]);
  const plainCat = categories.find((c) => !promoCats.has(c.id) && active.some((p) => p.categoryId === c.id && unique(p)))!;
  const plain = pickIn(plainCat);
  // แกลเลอรีมือถือ (ปัดดูรูป · ตัวนับ 1/3)
  const gallery = active.filter((p) => p.images.length === 3 && unique(p) && ![drink.id, snack.id, matcha.id, plain.id].includes(p.id)).sort((a, b) => a.sku.localeCompare(b.sku))[0];
  if (!gallery) throw new Error('ไม่มีสินค้าที่มี 3 รูป');

  const set: Record<string, { price: number; stock: number }> = {
    [drink.id]: { price: 9500, stock: 80 },
    [snack.id]: { price: 18900, stock: 100 },
    [matcha.id]: { price: 35000, stock: 40 },
    [plain.id]: { price: plain.price, stock: 50 },
  };
  for (const p of products) if (set[p.id]) Object.assign(p, set[p.id]);

  const promotions = demoPromotions(now, refs);
  const { orders, payments } = HISTORY ? demoOrders(now, catalog, promotions) : { orders: [], payments: [] };

  await replaceCollection('products', products);
  await replaceCollection('stamps', stamps);
  await replaceCollection('promotions', promotions);
  await replaceCollection('articles', demoArticles(now, catalog.categories, catalog.products));
  await replaceCollection('orders', orders);
  await replaceCollection('payments', payments);
  await replaceCollection('homepage', demoHomepage(now, HISTORY));
  await replaceCollection('reviews', []);
  await replaceCollection('comments', []);
  await replaceCollection('carts', {});
  await replaceCollection('wishlists', {});
  await replaceCollection('users', await demoUsers(now));
  await replaceCollection('settings', settings);

  const catOf = new Map(categories.map((c) => [c.id, c]));
  const info = (p: Product) => {
    const c = catOf.get(p.categoryId)!;
    return { id: p.id, sku: p.sku, slug: p.slug, name: p.name, path: `/product/${p.slug}`, price: p.price, stock: p.stock, categoryId: c.id, categoryName: c.name, categorySlug: c.slug };
  };
  const cat = (c: Category) => ({ id: c.id, name: c.name, slug: c.slug });
  const fixture = {
    drink: info(drink),
    snack: info(snack),
    matcha: info(matcha),
    plain: info(plain),
    gallery: info(gallery),
    categories: { drinks: cat(refs.drinks), snacks: cat(refs.snacks), supplement: cat(refs.supplement), herbs: refs.herbs ? cat(refs.herbs) : null, plain: cat(plainCat) },
    orders: orders.length,
  };
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(fixture, null, 2));
  console.log(`e2e-fixture: drink ${drink.sku} · snack ${snack.sku} · matcha ${matcha.sku} · plain ${plain.sku} · ${orders.length} orders`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
