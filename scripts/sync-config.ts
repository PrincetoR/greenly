/**
 * คัดลอก "การตั้งค่า" จาก DB ในเครื่อง (dev) ไป DB ปลายทาง (เว็บจริง) — พี่ต่อ 2026-12-14 "ปรับการกำหนดค่าให้เหมือนเครื่อง dev"
 *
 *   read -rs TARGET_DATABASE_URL && export TARGET_DATABASE_URL
 *   npm run config:sync              # ดูว่าจะเปลี่ยนอะไร (ไม่เขียน)
 *   npm run config:sync -- --apply   # เขียนจริง (transaction เดียว)
 *   npm run config:sync -- --apply --prune   # + ลบสติกเกอร์ที่มีเฉพาะปลายทาง
 *
 * สิ่งที่คัดลอก: สติกเกอร์ทั้งหมด (id เดียวกัน) · documents homepage (โฆษณา) / settings (ตั้งค่าร้าน) / theme (สีเว็บไซต์)
 *   · หมวดหมู่ (ไอคอน · ลำดับ · เปิดปิด · รูป จับด้วย slug · ไม่เจอ = จับจากสินค้าในหมวด แล้วเปลี่ยนชื่อ/slug ตามเครื่อง) · สินค้า (สินค้าแนะนำ + สติกเกอร์รายสินค้า จับด้วยรหัสสินค้า)
 * ไม่แตะ: สินค้า/ราคา/สต็อก · โปรโมชัน · บทความ · ออเดอร์ · ผู้ใช้ · env ของ Vercel
 * รูปที่ชี้ /uploads/ อยู่ในเครื่องเท่านั้น เว็บจริงเปิดไม่เห็น → ไม่คัดลอกช่องนั้น (แจ้งให้อัปโหลดผ่านหลังบ้าน)
 */
import { Pool } from 'pg';

const apply = process.argv.includes('--apply');
const prune = process.argv.includes('--prune');
const source = process.env.DATABASE_URL;
const target = process.env.TARGET_DATABASE_URL;

const LOCAL = ['localhost', '127.0.0.1', '0.0.0.0', 'db'];
const hostOf = (url: string) => new URL(url).hostname;

if (!source || !target) {
  console.error('ต้องมี DATABASE_URL (ในเครื่อง จาก .env.local) และ TARGET_DATABASE_URL (ปลายทาง)');
  process.exit(1);
}
if (!LOCAL.includes(hostOf(source))) {
  console.error(`ต้นทางต้องเป็น DB ในเครื่อง (ตอนนี้ ${hostOf(source)}) — อย่า export DATABASE_URL ของเว็บจริงไว้ใน shell`);
  process.exit(1);
}
if (source === target) {
  console.error('ต้นทางกับปลายทางเป็น DB เดียวกัน');
  process.exit(1);
}

const local = (s: unknown) => JSON.stringify(s ?? null).includes('/uploads/');
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const changes: string[] = [];
const warns: string[] = [];

type Row = Record<string, unknown>;

async function main() {
  const src = new Pool({ connectionString: source });
  const dst = new Pool({ connectionString: target });
  console.log(`ต้นทาง ${hostOf(source!)} → ปลายทาง ${hostOf(target!)} · ${apply ? 'เขียนจริง' : 'ดูอย่างเดียว (ใส่ --apply เพื่อเขียน)'}\n`);

  const q = async (p: Pool, sql: string) => (await p.query(sql)).rows as Row[];
  const [sCats, dCats, sStamps, dStamps, sDocs, dDocs, sProds, dProds] = await Promise.all([
    q(src, 'select id, slug, name, sort_order, active, image, icon from categories'),
    q(dst, 'select id, slug, name, sort_order, active, image, icon from categories'),
    q(src, 'select * from stamps order by sort_order'),
    q(dst, 'select * from stamps order by sort_order'),
    q(src, "select name, data from documents where name in ('homepage', 'settings', 'theme')"),
    q(dst, "select name, data from documents where name in ('homepage', 'settings', 'theme')"),
    q(src, 'select sku, featured, stamp_ids, category_id from products'),
    q(dst, 'select id, sku, name, featured, stamp_ids, category_id from products'),
  ]);

  const client = await dst.connect();
  const write = async (sql: string, params: unknown[]) => {
    if (apply) await client.query(sql, params);
  };
  try {
    if (apply) await client.query('begin');

    // ---------- หมวดหมู่ (จับด้วย slug — id ในเครื่องกับเว็บจริงอาจไม่ตรงกัน) ----------
    const dCatBySlug = new Map(dCats.map((c) => [c.slug, c]));
    const catId = new Map<string, string>(); // id ในเครื่อง → id ปลายทาง
    // หมวดที่เปลี่ยนชื่อในเครื่อง (slug เปลี่ยนตาม) จับคู่ด้วยสินค้าที่อยู่ในหมวด — ต้องตรงกันเกินครึ่ง
    const skusOf = (rows: Row[], id: unknown) => new Set(rows.filter((p) => p.category_id === id).map((p) => p.sku));
    const bySlug = new Set(sCats.map((c) => c.slug));
    const byProducts = (c: Row) => {
      const mine = skusOf(sProds, c.id);
      let best: Row | undefined;
      let hit = 0;
      for (const d of dCats) {
        if (bySlug.has(d.slug)) continue;
        const n = [...skusOf(dProds, d.id)].filter((sku) => mine.has(sku)).length;
        if (n > hit) [best, hit] = [d, n];
      }
      return best && hit * 2 > mine.size ? best : undefined;
    };
    for (const c of sCats) {
      const d = dCatBySlug.get(c.slug) ?? byProducts(c);
      if (!d) {
        warns.push(`หมวด "${c.name}" ไม่มีบนปลายทาง — ข้าม`);
        continue;
      }
      if (d.slug !== c.slug) {
        changes.push(`หมวด "${d.name}": เปลี่ยนชื่อเป็น "${c.name}" (URL หมวดเปลี่ยนตาม)`);
        await write('update categories set name = $2, slug = $3 where id = $1', [d.id, c.name, c.slug]);
      }
      catId.set(c.id as string, d.id as string);
      const image = local(c.image) ? d.image : c.image;
      if (local(c.image)) warns.push(`หมวด "${c.name}": รูปอยู่ในเครื่อง (${c.image}) — คงรูปเดิมของปลายทาง`);
      const diff = (['sort_order', 'active', 'icon'] as const).filter((k) => !same(c[k], d[k]));
      if (!same(image, d.image)) diff.push('image' as never);
      if (!diff.length) continue;
      changes.push(`หมวด "${c.name}": ${diff.join(', ')}`);
      await write('update categories set sort_order = $2, active = $3, icon = $4, image = $5 where id = $1', [d.id, c.sort_order, c.active, c.icon, image]);
    }

    // ---------- สติกเกอร์ ----------
    const dStampById = new Map(dStamps.map((s) => [s.id, s]));
    const synced = new Set<string>();
    for (const s of sStamps) {
      if (local(s.image)) {
        warns.push(`สติกเกอร์ "${s.name}": รูปอยู่ในเครื่อง (${s.image}) — ไม่คัดลอก ให้อัปโหลดที่ /admin/stamps บนเว็บจริง`);
        continue;
      }
      const g = s.groups as { categoryIds: string[]; collections: string[] };
      const groups = { ...g, categoryIds: g.categoryIds.map((id) => catId.get(id)).filter((id): id is string => Boolean(id)) };
      if (groups.categoryIds.length < g.categoryIds.length) warns.push(`สติกเกอร์ "${s.name}": ผูกหมวดที่ปลายทางไม่มี — ตัดออก`);
      synced.add(s.id as string);
      const d = dStampById.get(s.id);
      const next = { name: s.name, image: s.image, corner: s.corner, size: s.size, apply_all: s.apply_all, active: s.active, sort_order: s.sort_order, design: s.design, groups };
      if (d) {
        const diff = Object.keys(next).filter((k) => !same(next[k as keyof typeof next], d[k]));
        if (!diff.length) continue;
        changes.push(`สติกเกอร์ "${s.name}": ${diff.join(', ')}`);
      } else {
        changes.push(`สติกเกอร์ "${s.name}": เพิ่มใหม่`);
      }
      await write(
        `insert into stamps (id, name, image, corner, size, apply_all, active, sort_order, design, groups)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         on conflict (id) do update set name = $2, image = $3, corner = $4, size = $5, apply_all = $6, active = $7, sort_order = $8, design = $9, groups = $10`,
        [s.id, next.name, next.image, next.corner, next.size, next.apply_all, next.active, next.sort_order, next.design === null ? null : JSON.stringify(next.design), JSON.stringify(groups)],
      );
    }
    const extra = dStamps.filter((s) => !sStamps.some((x) => x.id === s.id));
    for (const s of extra) {
      if (prune) {
        changes.push(`สติกเกอร์ "${s.name}": ลบ (มีเฉพาะปลายทาง)`);
        await write('delete from stamps where id = $1', [s.id]);
      } else {
        warns.push(`สติกเกอร์ "${s.name}" มีเฉพาะปลายทาง — คงไว้ (ใส่ --prune เพื่อลบ)`);
      }
    }
    const removed = new Set(prune ? extra.map((s) => s.id as string) : []);

    // ---------- documents: โฆษณา · ตั้งค่าร้าน · สีเว็บไซต์ ----------
    const dDoc = new Map(dDocs.map((d) => [d.name, d.data]));
    for (const d of sDocs) {
      if (local(d.data)) {
        warns.push(`${d.name}: มีรูปที่อยู่ในเครื่อง (/uploads/) — ไม่คัดลอกทั้งชุด แก้ในหลังบ้านเว็บจริงแทน`);
        continue;
      }
      if (same(d.data, dDoc.get(d.name))) continue;
      changes.push(`${d.name === 'homepage' ? 'โฆษณา (homepage)' : d.name === 'settings' ? 'ตั้งค่าร้าน (settings)' : 'สีเว็บไซต์ (theme)'}: แทนด้วยของในเครื่อง`);
      await write(
        `insert into documents (name, data, updated_at) values ($1, $2, now())
         on conflict (name) do update set data = $2, updated_at = now()`,
        [d.name, JSON.stringify(d.data)],
      );
    }

    // ---------- สินค้า: สินค้าแนะนำ + สติกเกอร์รายสินค้า (จับด้วยรหัสสินค้า) ----------
    const sProdBySku = new Map(sProds.map((p) => [p.sku, p]));
    let featuredOn = 0;
    let featuredOff = 0;
    let stampChanged = 0;
    let missing = 0;
    for (const d of dProds) {
      const s = sProdBySku.get(d.sku);
      if (!s) {
        missing++;
        continue;
      }
      // สติกเกอร์ที่คัดลอกมาใช้ค่าของเครื่อง · สติกเกอร์ที่มีเฉพาะปลายทาง (ไม่ได้ลบ) คงไว้
      const keep = (d.stamp_ids as string[]).filter((id) => !synced.has(id) && !removed.has(id));
      const stampIds = [...(s.stamp_ids as string[]).filter((id) => synced.has(id)), ...keep];
      const featured = s.featured as boolean;
      if (featured !== d.featured) featured ? featuredOn++ : featuredOff++;
      if (!same(stampIds, d.stamp_ids)) stampChanged++;
      if (featured === d.featured && same(stampIds, d.stamp_ids)) continue;
      await write('update products set featured = $2, stamp_ids = $3 where id = $1', [d.id, featured, JSON.stringify(stampIds)]);
    }
    if (featuredOn || featuredOff) changes.push(`สินค้าแนะนำ: เพิ่ม ${featuredOn} · เอาออก ${featuredOff}`);
    if (stampChanged) changes.push(`สติกเกอร์รายสินค้า: เปลี่ยน ${stampChanged} สินค้า`);
    if (missing) warns.push(`สินค้าบนปลายทาง ${missing} ตัวไม่มีในเครื่อง — ไม่แตะ`);
    const onlyLocal = sProds.filter((p) => !dProds.some((d) => d.sku === p.sku)).length;
    if (onlyLocal) warns.push(`สินค้าในเครื่อง ${onlyLocal} ตัวไม่มีบนปลายทาง — ข้าม`);

    if (apply) await client.query('commit');
  } catch (e) {
    if (apply) await client.query('rollback');
    throw e;
  } finally {
    client.release();
    await Promise.all([src.end(), dst.end()]);
  }

  console.log(changes.length ? `${apply ? 'เปลี่ยนแล้ว' : 'จะเปลี่ยน'} ${changes.length} รายการ:\n${changes.map((c) => `  • ${c}`).join('\n')}` : 'ตรงกันอยู่แล้ว ไม่มีอะไรต้องเปลี่ยน');
  if (warns.length) console.log(`\nข้อควรรู้:\n${warns.map((w) => `  ! ${w}`).join('\n')}`);
  if (!apply && changes.length) console.log('\nตรวจแล้วโอเค รันซ้ำพร้อม -- --apply');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
