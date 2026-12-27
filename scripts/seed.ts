/**
 * รีเซ็ตข้อมูลสาธิต (โปร ออเดอร์ย้อนหลัง 24 เดือน โฆษณา บทความ ผู้ใช้ ตั้งค่า ตะกร้า) บนสินค้าที่มีในร้านอยู่แล้ว
 *   npm run seed
 * **ไม่แตะหมวดหมู่/สินค้า** — สินค้ามาจาก `npm run giffarine:import` เท่านั้น (พี่ต่อ 2026-12-13 เลิกใช้สินค้า/รูป mockup)
 * ตารางอื่นที่เขียนถูกลบแล้วใส่ใหม่ทั้งตาราง — DB ที่ไม่ใช่ localhost ต้องใส่ --yes-wipe-remote ยืนยันเอง
 * ร้านยังไม่มีสินค้า = ได้แค่โปรทั้งร้าน ไม่มีออเดอร์ (นำเข้าสินค้าแล้วรันใหม่)
 * `--no-history` = orders ว่าง
 *
 * รันด้วย tsx จึง import โมดูลที่มี 'server-only' ไม่ได้ — เขียนผ่าน lib/db/collections.ts (ไม่มี server-only)
 */
import { closeDb } from '../src/lib/db/client';
import { exportCollection, replaceCollection } from '../src/lib/db/collections';
import { env } from '../src/lib/env';
import type { Category, Order, Payment, Product } from '../src/lib/types';
import { demoArticles, demoHomepage, demoOrders, demoPromotions, demoRefs, demoUsers, settings, stamps } from './demo-data';

const WITH_HISTORY = !process.argv.includes('--no-history');

/** กันพลาดล้าง DB จริง: host ที่ไม่ใช่เครื่องตัวเองต้องยืนยันด้วย flag */
function assertSafeTarget() {
  const host = new URL(env().DATABASE_URL).hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === 'db';
  if (!local && !process.argv.includes('--yes-wipe-remote')) {
    console.error(`ไม่ seed: DATABASE_URL ชี้ไปที่ ${host} (ไม่ใช่เครื่องนี้) — seed จะลบโปร/ออเดอร์/บทความ/ผู้ใช้ทั้งหมด\nถ้าตั้งใจ reset เว็บสาธิตจริง ๆ ให้รันใหม่พร้อม --yes-wipe-remote`);
    process.exit(1);
  }
}

async function main() {
  assertSafeTarget();
  const now = new Date();
  const catalog = {
    categories: (await exportCollection('categories')) as Category[],
    products: (await exportCollection('products')) as Product[],
  };
  if (!catalog.products.length) console.warn('ร้านยังไม่มีสินค้า — รัน npm run giffarine:import ก่อน แล้ว seed ใหม่ให้ได้โปร/ออเดอร์สาธิตครบ');

  const promotions = demoPromotions(now, demoRefs(catalog));
  const { orders, payments } = WITH_HISTORY ? demoOrders(now, catalog, promotions) : { orders: [] as Order[], payments: [] as Payment[] };
  const articles = demoArticles(now, catalog.categories, catalog.products);
  const users = await demoUsers(now);

  // ทีละตาราง (แต่ละตัวเป็น transaction ของตัวเอง) — pool เล็ก ยิงพร้อมกันไม่ได้เร็วขึ้น
  // สติกเกอร์เขียนทับด้วยชุดสาธิต (id เดิม) — สินค้าที่ผูกไว้ยังชี้ id เดิมได้
  await replaceCollection('stamps', stamps);
  await replaceCollection('promotions', promotions);
  await replaceCollection('articles', articles);
  await replaceCollection('orders', orders);
  await replaceCollection('payments', payments);
  await replaceCollection('homepage', demoHomepage(now, WITH_HISTORY));
  await replaceCollection('reviews', []);
  await replaceCollection('comments', []);
  await replaceCollection('carts', {});
  await replaceCollection('wishlists', {});
  await replaceCollection('users', users);
  await replaceCollection('settings', settings);

  console.log(
    `seeded: ${catalog.products.length} products (คงเดิม) · ${promotions.length} promotions · ${articles.length} articles · ${orders.length} orders · ${payments.length} payments · ${users.length} users${WITH_HISTORY ? '' : ' (no history)'}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
