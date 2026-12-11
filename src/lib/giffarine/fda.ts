/**
 * เลขที่จดแจ้ง/ทะเบียนจากหน้า Giffarine → รูปแบบมาตรฐาน (pure · พี่ต่อ 2026-12-11)
 * หน้าเว็บต้นทางพิมพ์เองหลายแบบ: เลข 13 หลักไม่มีขีดคั่นกลาง · มีคำนำหน้า "เลขอย." "เลขจดแจ้ง" · สระลอยหน้าเลข · ช่องว่างใน "G 110/ 52"
 * สำรวจทั้ง 929 หน้า (ธ.ค. 2569) เจอ:
 *   - 13 หลัก (อาหาร/เครื่องสำอางแบบใหม่) → XX-X-XXXXX-X-XXXX เช่น 13-1-6300033165 → 13-1-63000-3-3165 (พี่ต่อกำหนด)
 *   - 10 หลัก (เครื่องสำอางแบบเก่า)       → XX-X-XXXXXXX เช่น 10-1-5933098
 *   - ทะเบียนยา                          → G 110/52 (อักษร + เลข/ปี)
 *   - วัตถุอันตราย                        → วอส. 538/2564 · ปท 128/2564
 *   - ทะเบียนปุ๋ย และเลขอื่นที่มี "/"       → ตัดช่องว่างรอบ "/" เช่น 2083185/2566
 * ข้อความที่ไม่เกี่ยวข้อง (คำนำหน้า เลขเดี่ยวอย่าง "2") ตัดทิ้ง · ชื่อรสชาติหน้าเลข (หลายรสหลายเลข) คงไว้ เพราะบอกว่าเลขไหนของรสอะไร
 */

/** ป้ายหัวข้อนี้ในหน้าต้นทาง "เลขที่ อย. / จดแจ้ง" — ในร้านเรียก "เลขที่จดแจ้ง" */
export const FDA_LABEL = 'เลขที่จดแจ้ง';
export const isFdaLabel = (label: string) => /อย\.?|จดแจ้ง/.test(label);

// คำนำหน้าที่ร้านพิมพ์ซ้ำกับหัวข้อ (เลขอย. / เลข อย. / เลขจดแจ้ง / เลขที่จดแจ้ง / เลขทะเบียน)
const LEAD_LABEL = /(?:เลข(?:ที่)?\s*(?:อย\.?|จดแจ้ง|ทะเบียน)\s*[:.]?\s*)+/g;
// สระ/วรรณยุกต์ลอยและเครื่องหมายที่หลงมาหน้าเลข (เจอ "์ 13-1-…")
const STRAY = /^[\sัิ-ฺ็-๎:.,\-/]+/;

function formatOne(raw: string): string | null {
  const s = raw.replace(LEAD_LABEL, ' ').replace(/\s+/g, ' ').trim();

  // อาหาร/เครื่องสำอาง: เลข 10 หรือ 13 หลัก คั่นขีด/ช่องว่างแบบไหนก็ได้
  const code = /\d[\d -]{8,}\d/.exec(s);
  if (code) {
    const digits = code[0].replace(/\D/g, '');
    const formatted =
      digits.length === 13
        ? `${digits.slice(0, 2)}-${digits[2]}-${digits.slice(3, 8)}-${digits[8]}-${digits.slice(9)}`
        : digits.length === 10
          ? `${digits.slice(0, 2)}-${digits[2]}-${digits.slice(3)}`
          : null;
    if (formatted) return withPrefix(s.slice(0, code.index), formatted);
  }

  // วัตถุอันตราย: วอส. 538/2564 · ปท 128/2564
  const hazard = /(วอส|ปท)\.?\s*(\d+)\s*\/\s*(\d{4})/.exec(s);
  if (hazard) return withPrefix(s.slice(0, hazard.index), `${hazard[1] === 'วอส' ? 'วอส.' : 'ปท'} ${hazard[2]}/${hazard[3]}`);

  // ทะเบียนยา: G 110/52 · 1A 123/45
  const drug = /\b([A-Z]{1,2}|\d[A-Z])\s*(\d+)\s*\/\s*(\d{2,4})\b/.exec(s);
  if (drug) return withPrefix(s.slice(0, drug.index), `${drug[1]} ${drug[2]}/${drug[3]}`);

  // เลขอื่นที่มี "/" (ทะเบียนปุ๋ย · ใบอนุญาต) — คงตัวเลข ตัดช่องว่างรอบขีด
  const other = /[ก-ฮA-Za-z]{0,3}\.?\s*\d[\d-]*\s*\/\s*\d+/.exec(s);
  if (other) return withPrefix(s.slice(0, other.index), other[0].replace(/\s*([/-])\s*/g, '$1').replace(/^([ก-ฮA-Za-z.]+)(\d)/, '$1 $2'));

  // ไม่ใช่เลขจดแจ้ง (เช่น "2" ที่หลงมา) → ตัดทิ้ง
  return null;
}

/** ข้อความหน้าเลขที่เหลือหลังตัดคำนำหน้า = ชื่อรสชาติ/รุ่น → คงไว้ · เศษสระ/เครื่องหมายตัดทิ้ง */
function withPrefix(before: string, num: string): string {
  const label = before.replace(STRAY, '').trim();
  return label ? `${label} ${num}` : num;
}

/** ค่าทั้งช่อง (อาจมีหลายเลขคั่น " / ") → เลขที่จัดรูปแล้ว · ไม่เหลือเลขที่ใช้ได้ = '' */
export function formatFdaNumber(value: string): string {
  return value
    .split(/\s+\/\s+|\n/)
    .map(formatOne)
    .filter((x): x is string => Boolean(x))
    .join(' / ');
}

/**
 * คำอธิบายสินค้าที่นำเข้าก่อนมีตัวจัดรูป: แก้เฉพาะบรรทัด "เลขที่ อย. / จดแจ้ง: …" → "เลขที่จดแจ้ง: <เลขที่จัดรูป>"
 * บรรทัดอื่น (รวมที่แอดมินแก้เอง) ไม่แตะ · ไม่เหลือเลขที่ใช้ได้ = ลบบรรทัดนั้น · รันซ้ำได้ (บรรทัดที่แก้แล้วไม่ตรงรูปแบบเดิม)
 */
export function fixFdaInDescription(description: string): string {
  return description
    .split('\n')
    .flatMap((line) => {
      // [^\n] ไม่ใช่ . — ต้นทางบางหน้าลงท้ายด้วย \r (เจอที่ 12862) ซึ่ง . ไม่จับ
      const m = /^\s*เลขที่\s*อย\.?\s*\/\s*จดแจ้ง\s*:\s*([^\n]*)$/.exec(line);
      if (!m) return [line];
      const fda = formatFdaNumber(m[1]);
      return fda ? [`${FDA_LABEL}: ${fda}`] : [];
    })
    .join('\n');
}
