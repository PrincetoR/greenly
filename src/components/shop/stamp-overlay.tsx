import type { Stamp } from '@/lib/types';
import { stampStyle } from '@/lib/stamps';

/**
 * สติกเกอร์สินค้า — วางใน container ที่เป็น relative ครอบรูป (ไม่รับคลิก) · ไม่ตั้ง z-index
 * ป้ายโปร/ขายดีบนการ์ดมี z-[2] จึงอยู่เหนือสติกเกอร์เสมอ ไม่ว่าลำดับใน DOM (พี่ต่อ 2026-12-11)
 * ซ้อนกัน: เลขลำดับน้อยอยู่หน้า (พี่ต่อ 2026-12-11) — วาดจากเลขมากไปน้อย ตัวที่วาดทีหลังทับตัวก่อน
 */
export function StampOverlay({ stamps }: { stamps: Stamp[] }) {
  if (stamps.length === 0) return null;
  return (
    <>
      {[...stamps].sort((a, b) => b.sortOrder - a.sortOrder).map((s) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s.id} src={s.image} alt="" aria-hidden decoding="async" draggable={false} className="pointer-events-none absolute h-auto object-contain" style={stampStyle(s)} />
      ))}
    </>
  );
}
