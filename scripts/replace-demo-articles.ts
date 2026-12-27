/**
 * แทนบทความของร้านด้วยบทความสาธิตชุดปัจจุบัน (scripts/demo-articles.ts) — พี่ต่อ 2026-12-27 "ย้ายบทความพวกนี้ไปให้ลูกค้าดูด้วย"
 * ลบบทความของร้าน (ไม่มี author_key) + คอมเมนต์ของบทความนั้น แล้วใส่ชุดสาธิต · **บทความลูกค้าคงไว้** (ใส่ --with-customer เพื่อลบด้วย)
 * ไม่แตะสินค้า หมวด ออเดอร์ ผู้ใช้ · การ์ดสินค้าในเนื้อหา/สินค้าบนปกจับจากรหัสสินค้าใน DB ปลายทาง · ปกอยู่ public/seed (ต้อง deploy โค้ดก่อน)
 * รัน (เว็บจริง — พี่ต่อใส่ URL เอง ชิเอลไม่ถือ):
 *   read -rs DATABASE_URL && export DATABASE_URL
 *   npm run articles:demo              # ดูว่าจะเปลี่ยนอะไร (ไม่เขียน)
 *   npm run articles:demo -- --apply   # เขียนจริง (transaction เดียว)
 *   unset DATABASE_URL
 * ไม่ตั้ง DATABASE_URL ใน shell = ใช้ DB ในเครื่องจาก .env.local
 */
import { inArray, isNull } from 'drizzle-orm';
import { demoArticles } from './demo-data';
import { exportCollection } from '../src/lib/db/collections';
import { closeDb, db } from '../src/lib/db/client';
import { articleComments, articles } from '../src/lib/db/schema';
import { fromArticle } from '../src/lib/db/mappers';

const apply = process.argv.includes('--apply');
const withCustomer = process.argv.includes('--with-customer');

(async () => {
  const url = process.env.DATABASE_URL ?? '';
  const host = url.replace(/^.*@/, '').replace(/[/?].*$/, '');
  const [categories, products, current] = await Promise.all([exportCollection('categories'), exportCollection('products'), exportCollection('articles')]);
  if (!products.length) throw new Error('DB นี้ยังไม่มีสินค้า — นำเข้าสินค้าก่อน');

  const removing = current.filter((a) => withCustomer || !a.authorKey);
  const keeping = current.filter((a) => !removing.includes(a));
  const next = demoArticles(new Date(), categories, products);
  const clash = next.filter((a) => keeping.some((k) => k.id === a.id));
  if (clash.length) throw new Error(`id ชนกับบทความลูกค้าที่คงไว้: ${clash.map((a) => a.id).join(', ')}`);

  console.log(`DB: ${host || '(ไม่ระบุ)'}`);
  console.log(`ลบบทความ ${removing.length} (ร้าน ${removing.filter((a) => !a.authorKey).length} · ลูกค้า ${removing.filter((a) => a.authorKey).length}) + คอมเมนต์ของบทความเหล่านั้น`);
  for (const a of removing) console.log(`  - ${a.title}`);
  console.log(`คงบทความลูกค้า ${keeping.length}`);
  console.log(`ใส่บทความสาธิต ${next.length} (เผยแพร่ ${next.filter((a) => a.published && a.publishedAt <= new Date().toISOString()).length} · ไม่มีหมวด ${next.filter((a) => !a.categoryId).length} · มีการ์ดสินค้าในเนื้อหา ${next.filter((a) => a.body.includes('data-product')).length})`);

  if (!apply) {
    console.log('\nยังไม่ได้เขียน — ใส่ -- --apply เพื่อเขียนจริง');
  } else {
    await db().transaction(async (tx) => {
      const ids = removing.map((a) => a.id);
      if (ids.length) {
        await tx.delete(articleComments).where(inArray(articleComments.articleId, ids));
        await tx.delete(articles).where(withCustomer ? inArray(articles.id, ids) : isNull(articles.authorKey));
      }
      await tx.insert(articles).values(next.map(fromArticle));
    });
    console.log('\nเขียนแล้ว ✓');
  }
  await closeDb();
})().catch(async (e) => {
  console.error('✗', e instanceof Error ? e.message : e);
  await closeDb();
  process.exit(1);
});
