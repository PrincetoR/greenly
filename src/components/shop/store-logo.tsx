import { cn } from '@/lib/cn';

/* ชื่อร้านที่มีโลโก้วาดแล้ว — ชื่ออื่นที่ตั้งในหลังบ้าน (ตั้งค่าร้าน) ยังแสดงเป็นตัวหนังสือธรรมดา ให้เปลี่ยนชื่อร้านได้เหมือนเดิม */
const BRAND = 'thekritcare';

/**
 * โลโก้ร้าน (พี่ต่อเลือก 2026-12-31 แบบ 01 จากหน้าออกแบบ): the · krit · care คำละสี จุดตัว i เป็นหัวใจชมพู
 * ใช้ ı (i ไม่มีจุด) แล้ววางหัวใจตรงตำแหน่งจุด — ฟอนต์ Nunito 800 (`font-logo`) โหลด latin-ext ไว้ให้ตัวนี้
 * กล่องหัวใจ `leading-none` ตำแหน่งจึงอิงความสูงตัวอักษร ไม่ขยับตาม line-height ของที่วาง
 */
export function StoreLogo({ name, className }: { name: string; className?: string }) {
  if (name.trim().toLowerCase() !== BRAND) return <span className={cn('truncate', className)}>{name}</span>;
  return (
    <span className={cn('truncate font-logo font-extrabold tracking-[-0.02em]', className)}>
      <span className="sr-only">{name}</span>
      <span aria-hidden>
        <span className="text-aqua-deep">the</span>
        <span className="text-brand">
          kr
          <span className="relative inline-block leading-none">
            ı
            <svg viewBox="0 0 24 21" className="absolute top-[0.02em] left-1/2 h-[0.32em] w-[0.36em] -translate-x-1/2 overflow-visible">
              <path
                d="M12 21C4 15 1 11 1 7c0-3.5 2.8-6 6-6 2.2 0 4 1.2 5 3 1-1.8 2.8-3 5-3 3.2 0 6 2.5 6 6 0 4-3 8-11 14Z"
                className="fill-accent"
              />
            </svg>
          </span>
          t
        </span>
        <span className="text-accent">care</span>
      </span>
    </span>
  );
}
