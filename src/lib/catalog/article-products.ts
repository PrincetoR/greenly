/**
 * สินค้าแนะนำท้ายบทความ — จับคำจากชื่อบทความกับชื่อสินค้า (พี่ต่อ 2026-12-14: บทความมัทฉะ → สินค้ามัทฉะ)
 * pure: แตกคำ + ให้คะแนน · ส่วนถาม DB อยู่ `lib/db/products.ts` (nameKeywordCounts / productsMatchingNames)
 *
 * ภาษาไทยไม่มีช่องว่าง ใช้ Intl.Segmenter ตัดคำ แต่คำทับศัพท์ถูกตัดเป็นท่อน (มัท|ฉะ · กรา|โน|ล่า)
 * จึงต่อท่อนที่ติดกันสูงสุด 4 ท่อนเป็นคำค้น แล้วให้ DB บอกว่าแต่ละคำอยู่ในชื่อสินค้ากี่ตัว
 * คำที่ไม่มีสินค้าเลย หรือมีเยอะเกิน (กิฟฟารีน) ทิ้ง — เหลือคำเฉพาะเรื่องของบทความ
 * ท่อนสั้นของคำทับศัพท์ที่ไม่มีสินค้า (กรา|โน|ล่า ของกราโนล่า → "ล่า" ไปเจอ หม่าล่า) คือสัญญาณหลอก จึง:
 * - คำต้องยาว ≥ 4 ตัวอักษร (`MIN_LEN`)
 * - สินค้าหมวดเดียวกับบทความจับได้ทุกคำ · หมวดอื่นต้องเป็นคำยาว ≥ 6 (`OTHER_MIN_LEN` — โปรตีน กันแดด สมุนไพร) และได้คะแนนครึ่งเดียว
 * ลองกับบทความสาธิตทั้ง 10 เรื่องแล้ว (มัทฉะ → สินค้ามัทฉะ · ผมแห้ง → แชมพูผมแห้ง ไม่ใช่น้ำหอมชนิดแห้ง)
 */
export const MIN_LEN = 4;
export const OTHER_MIN_LEN = 6;
const len = (s: string) => [...s].length;

/** คำเชื่อม/คำทั่วไปในชื่อบทความ — ขึ้นต้นหรือลงท้ายคำค้นด้วยคำพวกนี้ = ทิ้ง */
const STOP = new Set(
  'ให้ แบบ ที่ ก็ ได้ ทำ ทำได้ ข้อ ดู ก่อน หลัง ซื้อ จริง ตอน ไหน ดี ที่สุด ถูก วิธี วัน ละ กี่ ถึง พอดี อย่างไร ยังไง ไม่ และ กับ หรือ ของ ใน เป็น การ ความ มี จะ ว่า ช่วย เลือก ทุก ง่าย ตัวเอง ทั้ง สูตร เหมาะ ขึ้น นาน เท่า ตัว เท่าตัว ใช้ ควร ต้อง อย่า เคล็ดลับ บ้าน สัปดาห์ เต็ม เต็มที่ กิน ดื่ม ชง ทา'.split(' '),
);
const MAX_PARTS = 4;

/** คำค้นจากชื่อบทความ: ท่อนคำที่ติดกัน 1–4 ท่อน (ไม่ข้ามช่องว่าง/ตัวเลข) · ยาว ≥ MIN_LEN · ไม่ขึ้นต้น/ลงท้ายด้วยคำทั่วไป */
export function titleKeywords(title: string): string[] {
  const seg = new Intl.Segmenter('th', { granularity: 'word' });
  // แบ่งเป็นช่วงที่ต่อกันได้ (ตัดที่ช่องว่าง/เครื่องหมาย — isWordLike false)
  const runs: string[][] = [[]];
  for (const s of seg.segment(title.toLowerCase())) {
    if (s.isWordLike && !/^\d+$/.test(s.segment)) runs[runs.length - 1].push(s.segment);
    else if (runs[runs.length - 1].length) runs.push([]);
  }
  const out = new Set<string>();
  for (const run of runs) {
    for (let i = 0; i < run.length; i++) {
      if (STOP.has(run[i])) continue;
      for (let n = 1; n <= MAX_PARTS && i + n <= run.length; n++) {
        if (STOP.has(run[i + n - 1])) continue;
        const kw = run.slice(i, i + n).join('');
        if (len(kw) >= MIN_LEN) out.add(kw);
      }
    }
  }
  return [...out];
}

/**
 * เลือกคำที่ใช้: มีสินค้า 1 ตัวขึ้นไป และไม่เกิน `maxShare` ของร้าน (คำกว้างไปไม่บอกเรื่อง)
 * คำที่เป็นท่อนของคำที่ยาวกว่าซึ่งเจอสินค้าเท่ากัน (มัท ⊂ มัทฉะ) ทิ้ง — ตัวยาวบอกเรื่องชัดกว่า นับซ้ำแล้วคะแนนเพี้ยน
 */
export function pickKeywords(counts: Record<string, number>, total: number, maxShare = 0.06): string[] {
  const max = Math.max(3, Math.floor(total * maxShare));
  const ok = Object.keys(counts).filter((k) => counts[k] > 0 && counts[k] <= max);
  return ok.filter((k) => !ok.some((o) => o !== k && o.includes(k) && counts[o] === counts[k]));
}

/** น้ำหนักคำ: ยาว (เฉพาะเจาะจง) × หายาก (idf) */
export function keywordWeight(kw: string, count: number, total: number) {
  return len(kw) * Math.log(1 + total / count);
}

/**
 * เรียงสินค้าตามคะแนนรวมของคำที่อยู่ในชื่อ มากก่อน · เสมอกันคงลำดับเดิม (ใหม่สุดก่อนจาก DB) · ไม่มีคำไหนนับได้ = ตัดออก
 * categoryId = หมวดของบทความ (null = ไม่ระบุ ทุกสินค้านับเป็นหมวดอื่น)
 */
export function rankByKeywords<T extends { id: string; name: string; categoryId: string }>(
  items: T[],
  keywords: string[],
  counts: Record<string, number>,
  total: number,
  categoryId: string | null,
): T[] {
  const scored = items.map((item, i) => {
    const name = item.name.toLowerCase();
    const same = item.categoryId === categoryId;
    const score = keywords.reduce((sum, k) => {
      if (!name.includes(k) || (!same && len(k) < OTHER_MIN_LEN)) return sum;
      return sum + keywordWeight(k, counts[k], total) * (same ? 1 : 0.5);
    }, 0);
    return { item, i, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((s) => s.item);
}

/** เรียงตามยอดขาย (ชิ้น) มากก่อน (พี่ต่อ 2026-12-14 "แนะนำสินค้าขายดีตามลำดับ") · เสมอกัน/ไม่เคยขาย = คงลำดับเดิม (คะแนนคำ) */
export function bySales<T extends { id: string }>(items: T[], sold: Map<string, number>): T[] {
  return items
    .map((item, i) => ({ item, i, n: sold.get(item.id) ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.item);
}
