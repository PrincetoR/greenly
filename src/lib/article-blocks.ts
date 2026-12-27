/**
 * แตกเนื้อหาบทความ (HTML ที่ผ่าน sanitizeRichText แล้ว) เป็นบล็อกระดับบนสุด ให้หน้าร้านวางการ์ดสินค้าแทนตัวอ้างอิงได้ (พี่ต่อ 2026-12-14)
 * ทุกบล็อกเป็นลูกตรงของ .article-text เหมือนเดิม — กติการะยะใน globals.css (`> * + *`) ยังใช้ได้ ไม่มีกล่องห่อแทรก
 * pure ไม่พึ่ง DOM · รับเฉพาะผลของ sanitizeRichText (แท็กชุดเล็ก ปิดครบ ไม่มี attribute นอกจาก img/span สี/ตัวอ้างอิง)
 */
export type ArticleBlock =
  | { kind: 'html'; tag: 'p' | 'div' | 'h2' | 'ul' | 'ol'; inner: string }
  | { kind: 'raw'; html: string }
  | { kind: 'product'; id: string };

const BLOCKS = new Set(['p', 'div', 'h2', 'ul', 'ol']);
const VOID = new Set(['br', 'img']);
const MARKER = /^<div data-product="([\w-]{1,64})"[^>]*><\/div>/;

export function splitArticleBlocks(html: string): ArticleBlock[] {
  const out: ArticleBlock[] = [];
  let inline = '';
  const flushInline = () => {
    // ข้อความ/ตัวหนาที่ไม่อยู่ในย่อหน้า (ตัวแก้ไขบางทีไม่ห่อบรรทัดแรก) — รวมเป็นบล็อกเดียว
    if (inline.replace(/<br>/g, '').trim()) out.push({ kind: 'html', tag: 'div', inner: inline });
    inline = '';
  };
  let i = 0;
  while (i < html.length) {
    const marker = MARKER.exec(html.slice(i));
    if (marker) {
      flushInline();
      out.push({ kind: 'product', id: marker[1] });
      i += marker[0].length;
      continue;
    }
    const open = /^<([a-z0-9]+)(?:\s[^>]*)?>/.exec(html.slice(i));
    if (open && BLOCKS.has(open[1])) {
      // หาแท็กปิดคู่กัน (นับชั้นของแท็กชื่อเดียวกัน)
      const tag = open[1] as 'p' | 'div' | 'h2' | 'ul' | 'ol';
      const re = new RegExp(`<(/?)${tag}(?:\\s[^>]*)?>`, 'g');
      re.lastIndex = i + open[0].length;
      let depth = 1;
      let end = html.length;
      let closeLen = 0;
      for (let m = re.exec(html); m; m = re.exec(html)) {
        depth += m[1] ? -1 : 1;
        if (!depth) {
          end = m.index;
          closeLen = m[0].length;
          break;
        }
      }
      flushInline();
      const inner = html.slice(i + open[0].length, end);
      // div ห่อตัวอ้างอิงไว้ (เนื้อหาเก่าที่ตัวแก้ไขห่อบรรทัดด้วย div) — แตกออกให้การ์ดอยู่ระดับบนสุด
      if (tag === 'div' && inner.includes('<div data-product="')) out.push(...splitArticleBlocks(inner));
      else out.push({ kind: 'html', tag, inner });
      i = end + closeLen;
      continue;
    }
    if (open && open[1] === 'img') {
      flushInline();
      out.push({ kind: 'raw', html: open[0] });
      i += open[0].length;
      continue;
    }
    // ข้อความหรือแท็ก inline — ไปถึงแท็กถัดไป (หรือทั้งแท็ก inline)
    const next = open && !VOID.has(open[1]) ? open[0] : (/^(<[^>]*>|[^<]+)/.exec(html.slice(i))?.[0] ?? html[i]);
    inline += next;
    i += next.length;
  }
  flushInline();
  return out;
}

/** id สินค้าที่บทความอ้างอิง ตามลำดับที่เจอ ไม่ซ้ำ */
export function articleProductIds(html: string): string[] {
  return [...new Set([...html.matchAll(/<div data-product="([\w-]{1,64})"/g)].map((m) => m[1]))];
}
