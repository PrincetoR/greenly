/**
 * แก้คำอธิบายสินค้าที่นำเข้าจาก Giffarine ก่อนมีตัวจัดรูปเลขที่จดแจ้ง (พี่ต่อ 2026-12-11)
 * "เลขที่ อย. / จดแจ้ง: 13-1-6300033165" → "เลขที่จดแจ้ง: 13-1-63000-3-3165" — แตะเฉพาะบรรทัดนี้ (fixFdaInDescription)
 * รันซ้ำได้และไม่ลบข้อมูล จึงอยู่ใน vercel-build ได้ถาวร: DB ไหนมีแถวรูปแบบเดิมก็ถูกแก้ตอน deploy · ไม่มีก็ไม่ทำอะไร
 */
import { eq, like } from 'drizzle-orm';
import { closeDb, db } from '../src/lib/db/client';
import { products } from '../src/lib/db/schema';
import { fixFdaInDescription } from '../src/lib/giffarine/fda';

async function main() {
  const rows = await db().select({ id: products.id, description: products.description }).from(products).where(like(products.description, '%เลขที่ อย.%'));
  let changed = 0;
  for (const r of rows) {
    const next = fixFdaInDescription(r.description);
    if (next === r.description) continue;
    await db().update(products).set({ description: next }).where(eq(products.id, r.id));
    changed++;
  }
  console.log(`fix-fda-numbers: แก้ ${changed} จาก ${rows.length} สินค้าที่มีหัวข้อเลขที่ อย.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
