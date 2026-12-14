/**
 * โลโก้ Giffarine ไฟล์เดิม (ไม่มีขอบในภาพ) → ไฟล์ `-2.png` ที่เว้นขอบมาในตัว + ขยายขนาดให้โลโก้เท่าเดิม (พี่ต่อ 2026-12-14)
 * เพราะระบบเลิกเว้นขอบ 3% ตอนวางสติกเกอร์แล้ว — ไม่แก้ = โลโก้ชนมุมรูปทุกสินค้า
 * รันซ้ำได้ (แก้เฉพาะแถวที่ยังชี้ไฟล์เดิม) จึงอยู่ใน vercel-build ได้ถาวร · สติกเกอร์ที่อัปโหลดเองไม่แตะ แค่บอกให้ตรวจ
 */
import { eq } from 'drizzle-orm';
import { closeDb, db } from '../src/lib/db/client';
import { stamps } from '../src/lib/db/schema';
import { isFullStamp } from '../src/lib/stamps';
import { PADDED_SEED_STAMPS, planStampMargin } from '../src/lib/stamp-margin';

async function main() {
  const rows = await db().select({ id: stamps.id, name: stamps.name, image: stamps.image, corner: stamps.corner, size: stamps.size }).from(stamps);
  const padded = new Set(Object.values(PADDED_SEED_STAMPS));
  let changed = 0;
  for (const s of rows) {
    const plan = planStampMargin(s);
    if (plan) {
      await db().update(stamps).set(plan).where(eq(stamps.id, s.id));
      console.log(`stamp-margin: ${s.name} ${s.image} ${s.size}% → ${plan.image} ${plan.size}%`);
      changed++;
    } else if (s.image && !isFullStamp(s.corner) && !padded.has(s.image) && !s.image.startsWith('/seed/stamp-promo')) {
      console.log(`stamp-margin: ! ${s.name} — วางชิดขอบรูปแล้ว ถ้าภาพไม่มีขอบโปร่งใสจะชนมุม ตรวจที่ /admin/stamps`);
    }
  }
  console.log(`stamp-margin: เปลี่ยน ${changed} จาก ${rows.length} สติกเกอร์`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
