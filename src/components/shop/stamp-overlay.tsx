import { stampStyle } from '@/lib/stamps';
import type { ShownStamp } from '@/lib/sticker-art';
import { StickerSvg } from '@/components/sticker-svg';

/**
 * สติกเกอร์สินค้า — วางใน container ที่เป็น relative ครอบรูป (ไม่รับคลิก) · ไม่ตั้ง z-index
 * ป้ายโปรบนการ์ดมี z-[2] จึงอยู่เหนือสติกเกอร์เสมอ ไม่ว่าลำดับใน DOM (พี่ต่อ 2026-12-11)
 * ซ้อนกัน: เลขลำดับน้อยอยู่หน้า (พี่ต่อ 2026-12-11) — วาดจากเลขมากไปน้อย ตัวที่วาดทีหลังทับตัวก่อน
 * แบบออกแบบในระบบ (`art`) วาดเป็น SVG + ข้อความให้เครื่องอ่านหน้าจอ (ป้ายขายดีมีความหมาย ไม่ใช่ลวดลาย)
 */
export function StampOverlay({ stamps }: { stamps: ShownStamp[] }) {
  if (stamps.length === 0) return null;
  return (
    <>
      {[...stamps].sort((a, b) => b.sortOrder - a.sortOrder).map((s) =>
        s.art ? (
          <span key={s.id} className="pointer-events-none absolute block" style={stampStyle(s)}>
            <span className="sr-only">{s.name.includes(s.art.text) ? s.name : `${s.name} ${s.art.text}`}</span>
            <StickerSvg art={s.art} corner={s.corner} className="block h-auto w-full" />
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s.id} src={s.image} alt="" aria-hidden decoding="async" draggable={false} className="pointer-events-none absolute h-auto object-contain" style={stampStyle(s)} />
        ),
      )}
    </>
  );
}
