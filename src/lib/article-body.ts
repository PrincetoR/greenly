/**
 * เนื้อหาบทความ — ตั้งแต่ 2026-12-13 เก็บเป็น HTML จากตัวแก้ไขเดียวกับรายละเอียดสินค้า (พี่ต่อสั่ง)
 * บทความเก่าเป็นข้อความล้วน ("## " หัวข้อย่อย · "- " รายการ · บรรทัดว่างคั่นย่อหน้า) แปลงเป็น HTML ตอนอ่าน
 * ไม่ต้อง migrate ข้อมูล — เปิดแก้แล้วบันทึกครั้งหนึ่งก็กลายเป็น HTML เอง
 * pure ไม่พึ่ง DOM: ใช้ได้ทั้งหน้าร้าน (server) และฟอร์มหลังบ้าน (client)
 */
type Block = { type: 'h2' | 'p' | 'ul'; lines: string[] };

/** อ่านทีละบรรทัดแทนทีละย่อหน้า เพราะคนเขียนมักพิมพ์หัวข้อกับรายการติดกันโดยไม่เว้นบรรทัด */
export function parseArticleBody(body: string): Block[] {
  const blocks: Block[] = [];
  // open = บล็อกล่าสุดยังรับบรรทัดต่อได้ (ยังไม่เจอบรรทัดว่างหรือหัวข้อคั่น)
  let open = false;

  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (!line) {
      open = false;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', lines: [line.slice(3).trim()] });
      open = false;
      continue;
    }
    const type = line.startsWith('- ') ? 'ul' : 'p';
    const text = type === 'ul' ? line.slice(2).trim() : line;
    const last = blocks[blocks.length - 1];
    if (open && last?.type === type) last.lines.push(text);
    else {
      blocks.push({ type, lines: [text] });
      open = true;
    }
  }
  return blocks;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** มีแท็กที่ตัวแก้ไขสร้าง = เป็น HTML แล้ว · ไม่มี = ข้อความล้วนแบบเดิม (เครื่องหมาย < ในข้อความธรรมดาไม่ตามด้วยชื่อแท็กเหล่านี้) */
export function isRichArticle(body: string): boolean {
  return /<(p|div|br|b|strong|i|em|u|span|font|img|ul|ol|li|h2)\b[^>]*>/i.test(body);
}

/** เนื้อหาบทความ → HTML (ยังไม่กรอง — ผู้เรียกต้องผ่าน sanitizeRichText ก่อนแสดง) */
export function articleBodyHtml(body: string): string {
  if (!body.trim() || isRichArticle(body)) return body;
  return parseArticleBody(body)
    .map((b) => {
      if (b.type === 'h2') return `<h2>${escape(b.lines[0])}</h2>`;
      if (b.type === 'ul') return `<ul>${b.lines.map((l) => `<li>${escape(l)}</li>`).join('')}</ul>`;
      return `<p>${escape(b.lines.join(' '))}</p>`;
    })
    .join('');
}
