import sharp from 'sharp';

/**
 * ลบเส้นกรอบบาง ๆ รอบรูปจาก Giffarine (พี่ต่อ 2026-12-31 — บางรูปมีเส้นเทา/ดำ 1–3 px ที่ขอบ เช่นฉลาก 82035 รูปสุดท้าย บนการ์ดพื้นขาวเห็นเป็นกรอบ)
 * · เส้นกรอบ = แถว/คอลัมน์นอกสุดที่มืดติดกันไม่เกิน ~0.5% ของด้าน แล้วถัดเข้าไปเป็นพื้นสว่าง
 *   รูปที่สีเต็มถึงขอบ (พื้นเข้ม ภาพถ่ายเต็มกรอบ) มืดลึกกว่านั้นมาก จึงไม่โดนตัด
 * · เจอด้านไหนก็ตัดเท่ากันทั้ง 4 ด้าน (เส้นที่หนาสุด + 2 px) — รูปยังจัตุรัส สินค้าอยู่กลางเท่าเดิม ตัดแค่เล็กน้อย
 * · ไม่เจอ = คืนไฟล์เดิม · ใช้ทั้งปุ่มซิงก์และ giffarine:import (ไม่มี 'server-only' เพราะสคริปต์ใช้)
 */
const DARK = 245; // ค่าเฉลี่ยความสว่างของแถวที่นับว่าเป็นเส้น (พื้นขาวของ JPEG ต้นทาง 252–255)
const LIGHT_ROWS = 6; // ถัดจากเส้นต้องสว่างกี่แถว ถึงนับว่าเป็นกรอบ ไม่ใช่ภาพเต็มขอบ
const EXTRA = 2; // ตัดเผื่อเงาจาง ๆ ของเส้น (ขอบ anti-alias)

/** ระยะจากขอบถึงด้านในของเส้นกรอบแต่ละด้าน [บน, ล่าง, ซ้าย, ขวา] จากความสว่างเฉลี่ยรายแถว/คอลัมน์ (0 = ไม่มีกรอบด้านนั้น) — pure ให้ทดสอบได้ */
export function frameWidths(rows: number[], cols: number[]): [number, number, number, number] {
  const side = (line: number[]) => {
    const max = Math.max(4, Math.round(line.length * 0.005));
    // เส้นอาจไม่ชิดขอบพอดี (มีขาว 1–2 px ก่อนเส้น เช่น 82052 รูป 4) — หาเส้นแรกภายในระยะ max
    let k = 0;
    while (k < max && line[k] >= DARK) k++;
    if (k === max) return 0;
    while (k < line.length && line[k] < DARK) k++;
    if (k > max) return 0;
    for (let i = k; i < k + LIGHT_ROWS; i++) if (i >= line.length || line[i] < DARK) return 0;
    return k;
  };
  return [side(rows), side([...rows].reverse()), side(cols), side([...cols].reverse())];
}

export async function trimFrame(bytes: Uint8Array, contentType: string): Promise<{ bytes: Uint8Array; contentType: string }> {
  if (contentType === 'image/gif') return { bytes, contentType };
  const { data, info } = await sharp(bytes, { failOn: 'error' }).rotate().flatten({ background: '#ffffff' }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const rows = new Array<number>(h).fill(0);
  const cols = new Array<number>(w).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = data[y * w + x];
      rows[y] += v;
      cols[x] += v;
    }
  }
  const widths = frameWidths(rows.map((s) => s / w), cols.map((s) => s / h));
  const cut = Math.max(...widths);
  if (cut === 0) return { bytes, contentType };
  const inset = cut + EXTRA;
  if (w <= inset * 4 || h <= inset * 4) return { bytes, contentType };
  const out = await sharp(bytes, { failOn: 'error' })
    .rotate()
    .extract({ left: inset, top: inset, width: w - inset * 2, height: h - inset * 2 })
    .png({ compressionLevel: 6 }) // ไม่เสียคุณภาพซ้ำ — optimizeImage ย่อ/แปลงเป็น webp ต่ออีกที
    .toBuffer();
  return { bytes: new Uint8Array(out), contentType: 'image/png' };
}
