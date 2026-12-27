/**
 * รายละเอียดสินค้าแบบจัดรูปแบบ (ตัวหนา/เอียง/ขีดเส้นใต้/สี/รูป) — เก็บเป็น HTML จึงต้องกรองทุกครั้งก่อนเก็บและก่อนแสดง
 * pure ไม่พึ่ง DOM (รันได้ทั้ง server action / หน้าร้าน / เทสต์) · แนวคิด allowlist: แท็กและ attribute ที่ไม่รู้จักทิ้งหมด
 * ข้อความนอกแท็กถูก escape ใหม่ทั้งหมด ไม่มีทางเหลือ <script>, on*=, javascript: หลุดไปถึงหน้าร้าน
 */

/** แท็กที่ตัวแก้ไขสร้างได้ — div/p มาจากการกด Enter ใน contenteditable · font มาจาก execCommand('foreColor') บางเบราว์เซอร์
 *  h2 = หัวข้อย่อยของบทความเก่าที่แปลงจาก "## " (lib/article-body.ts) */
const ALLOWED = new Set(['b', 'strong', 'i', 'em', 'u', 'br', 'p', 'div', 'span', 'font', 'img', 'ul', 'ol', 'li', 'h2']);
const VOID = new Set(['br', 'img']);
/** บล็อกที่อยู่ใน <p> ไม่ได้ — Chrome สร้าง <p><ul>…</ul></p> ตอนกดรายการ · เบราว์เซอร์ปิด p ให้เองเหลือ <p></p> ว่างดันระยะ จึงปิด p ก่อนเหมือนเบราว์เซอร์ */
const CLOSES_P = new Set(['p', 'div', 'ul', 'ol', 'h2']);
/** ทิ้งทั้งแท็กและเนื้อหาข้างใน (ไม่ใช่แค่แท็ก) */
const DROP_WITH_CONTENT = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math', 'head', 'title', 'textarea', 'select']);

/** รูปในรายละเอียดต้องเป็นรูปที่ระบบเราเก็บเอง — /uploads (ในเครื่อง) /seed หรือ Vercel Blob · ไม่ hotlink เว็บอื่น */
const IMG_SRC = /^(\/uploads\/[\w.-]+|\/seed\/[\w./-]+|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[\w./-]+)$/i;
/** สีที่รับ: #rgb #rrggbb หรือ rgb(r, g, b) — กันการยัด url()/expression ผ่าน style */
const COLOR = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i;

/** ตัวอ้างอิงสินค้าในบทความ (พี่ต่อ 2026-12-14): <div data-product="<id>" data-name="<ชื่อ>"></div> บล็อกว่าง
 *  หน้าร้านแทนด้วยการ์ดสินค้า (lib/article-blocks.ts) · ตัวแก้ไขโชว์ชื่อจาก data-name · id ต้องเป็นรูปแบบ id ของระบบเท่านั้น */
export const PRODUCT_ID = /^[\w-]{1,64}$/;

const escapeText = (s: string) => s.replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** ค่า attribute ที่อ่านจาก HTML ยังเป็น entity — ถอดก่อน escape ใหม่ ไม่งั้นกรองซ้ำทุกครั้งที่บันทึก/แสดง &amp; จะงอกเรื่อย ๆ */
const decodeEntities = (s: string) =>
  s.replace(/&(quot|amp|lt|gt|#39|#x27);/g, (_, e: string) => ({ quot: '"', amp: '&', lt: '<', gt: '>', '#39': "'", '#x27': "'" })[e] ?? _);
const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function readAttrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z_:][-\w:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (let m = re.exec(raw); m; m = re.exec(raw)) out[m[1].toLowerCase()] = (m[2] ?? m[3] ?? m[4] ?? '').trim();
  return out;
}

function colorOf(attrs: Record<string, string>): string | null {
  if (attrs.color && COLOR.test(attrs.color)) return attrs.color;
  const m = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(attrs.style ?? '');
  const c = m?.[1].trim();
  return c && COLOR.test(c) ? c : null;
}

const styleProp = (attrs: Record<string, string>, prop: string) => new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'i').exec(attrs.style ?? '')?.[1].trim().toLowerCase() ?? '';

/**
 * สร้างแท็กเปิดใหม่จาก attribute ที่อนุญาตเท่านั้น → [แท็กเปิด, แท็กปิดตามลำดับ] · ว่าง = ทิ้งแท็กนี้ (เก็บเนื้อหาข้างใน)
 * span/font: สี → span style color · ตัวหนา/เอียง/ขีดเส้นใต้ที่มาเป็น style (Safari/บางคำสั่งของเบราว์เซอร์) → b/i/u
 */
function openTag(tag: string, attrs: Record<string, string>): [string, string[]] | null {
  if (tag === 'img') {
    if (!IMG_SRC.test(attrs.src ?? '')) return null;
    return [`<img src="${escapeAttr(attrs.src)}" alt="${escapeAttr(attrs.alt ?? '')}">`, []];
  }
  if (tag === 'span' || tag === 'font') {
    const wrap: string[] = [];
    const weight = styleProp(attrs, 'font-weight');
    if (weight === 'bold' || weight === 'bolder' || Number(weight) >= 600) wrap.push('b');
    if (styleProp(attrs, 'font-style') === 'italic') wrap.push('i');
    if (/underline/.test(styleProp(attrs, 'text-decoration') + styleProp(attrs, 'text-decoration-line'))) wrap.push('u');
    const c = colorOf(attrs);
    const open = wrap.map((t) => `<${t}>`).join('') + (c ? `<span style="color: ${c}">` : '');
    if (!open) return null;
    return [open, [...(c ? ['span'] : []), ...wrap.reverse()]];
  }
  // Chrome ชอบใส่สีไว้บนแท็กเดิมตรง ๆ เช่น <b style="color: …"> — แยกเป็น <b><span style="color">
  const c = colorOf(attrs);
  return c ? [`<${tag}><span style="color: ${c}">`, ['span', tag]] : [`<${tag}>`, [tag]];
}

export function sanitizeRichText(html: string): string {
  const out: string[] = [];
  /** แท็กที่เปิดค้าง: name = ชื่อในต้นฉบับ (ใช้จับคู่กับแท็กปิด) · close = แท็กที่ต้องปิดในผลลัพธ์ (ว่าง = แท็กที่ถูกทิ้ง)
   *  ปิดให้ครบตอนจบ กัน HTML ค้างไปทำหน้าร้านพัง */
  const stack: { name: string; close: string[] }[] = [];
  const closeTo = (depth: number) => {
    while (stack.length > depth) for (const t of stack.pop()!.close) out.push(`</${t}>`);
  };
  let drop = 0;
  let dropTag = '';
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)|</g;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const [whole, rawTag, rawAttrs, text] = m;
    if (whole.startsWith('<!--')) continue;
    if (rawTag === undefined) {
      if (!drop) out.push(text === undefined ? '&lt;' : escapeText(text));
      continue;
    }
    const tag = rawTag.toLowerCase();
    const closing = whole.startsWith('</');
    if (drop) {
      if (tag === dropTag) drop += closing ? -1 : 1;
      continue;
    }
    if (DROP_WITH_CONTENT.has(tag)) {
      if (!closing && !/\/\s*>$/.test(whole)) {
        drop = 1;
        dropTag = tag;
      }
      continue;
    }
    if (!ALLOWED.has(tag)) continue;
    // ตัวอ้างอิงสินค้า: เก็บแค่ id + ชื่อ ทิ้งทุกอย่างข้างใน (ตัวแก้ไขอาจมีข้อความ/แท็กค้างอยู่ในกล่อง)
    if (tag === 'div' && !closing) {
      const attrs = readAttrs(rawAttrs);
      if (attrs['data-product'] !== undefined) {
        const at = stack.findLastIndex((s) => s.name === 'p');
        if (at >= 0) closeTo(at);
        if (PRODUCT_ID.test(attrs['data-product'])) out.push(`<div data-product="${escapeAttr(attrs['data-product'])}" data-name="${escapeAttr(decodeEntities(attrs['data-name'] ?? '').slice(0, 200))}"></div>`);
        if (!/\/\s*>$/.test(whole)) {
          drop = 1;
          dropTag = 'div';
        }
        continue;
      }
    }
    if (closing) {
      if (VOID.has(tag)) continue;
      // ปิดเฉพาะแท็กที่เปิดค้างอยู่จริง — ปิดเกิน/ปิดผิดลำดับถูกมองข้าม
      let at = stack.length - 1;
      while (at >= 0 && stack[at].name !== tag) at--;
      if (at >= 0) closeTo(at);
      continue;
    }
    if (CLOSES_P.has(tag)) {
      const at = stack.findLastIndex((s) => s.name === 'p');
      if (at >= 0) closeTo(at);
    }
    const opened = openTag(tag, readAttrs(rawAttrs));
    if (opened) out.push(opened[0]);
    if (!VOID.has(tag)) stack.push({ name: tag, close: opened?.[1] ?? [] });
  }
  closeTo(0);
  // p ว่างที่เหลือจากการปิดก่อนบล็อก (ไม่ใช่ <p><br></p> ที่ผู้ใช้กด Enter เว้นบรรทัด)
  return out.join('').replace(/<p><\/p>/g, '').trim();
}

/** ไม่มีข้อความและไม่มีรูป (ตัวแก้ไขว่างมักเหลือ <br> หรือ <div><br></div>) — ไม่ต้องแสดงหัวข้อ "รายละเอียด" */
export function richTextIsEmpty(html: string): boolean {
  if (/<img\b/i.test(html)) return false;
  return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() === '';
}

/** ข้อความล้วน (หลายบรรทัด) → HTML ย่อหน้า — ใช้กับข้อมูลที่ดึงจากเว็บต้นทาง */
export function textToRichText(paragraphs: string[]): string {
  return paragraphs
    .map((p) =>
      p
        .split('\n')
        .map((l) => escapeText(l.trim()))
        .filter(Boolean)
        .join('<br>'),
    )
    .filter(Boolean)
    .map((p) => `<p>${p}</p>`)
    .join('');
}
