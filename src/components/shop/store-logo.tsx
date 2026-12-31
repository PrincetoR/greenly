import { cn } from '@/lib/cn';

/* ชื่อร้านที่มีโลโก้วาดแล้ว — ชื่ออื่นที่ตั้งในหลังบ้าน (ตั้งค่าร้าน) ยังแสดงเป็นตัวหนังสือธรรมดา ให้เปลี่ยนชื่อร้านได้เหมือนเดิม */
const BRAND = 'thekritcare';

/**
 * โลโก้ร้าน (พี่ต่อ 2026-12-31 — ลอง THE ตั้ง 90° ข้างคำ / THE เป็นก้าน / the วางบน KRIT ตัวใหญ่ แล้ว "แข็งไป"):
 * Krit ตัวเล็ก แต่ K ตัวใหญ่ถูกบีบให้สูงเท่าตัว r (พี่ต่อว่าสวย) · the (สีเข้ม) แนวนอนตัวจิ๋ววางบนหัวตัว K (ลอง the ตั้ง 90° ต่อจากก้าน K เป็นทรง k แล้วไม่สวย)
 * จุดตัว i เป็นหัวใจชมพู · care ตัวเขียน (Pacifico `font-script`) ชมพู
 * the ล้นเหนือความสูงบรรทัด และ care ที่เอียงยื่นเลยขอบขวา ~3px — เผื่อที่บน/ขวาด้วย padding แล้วดึงกลับด้วย margin ติดลบ ไม่ให้ overflow ของ truncate ตัด (e2e/11) และ layout เท่าเดิม
 */
export function StoreLogo({ name, className }: { name: string; className?: string }) {
  if (name.trim().toLowerCase() !== BRAND) return <span className={cn('truncate', className)}>{name}</span>;
  return (
    <span className={cn('-mt-[0.4em] -mr-[0.1em] truncate pt-[0.4em] pr-[0.1em] font-logo font-extrabold tracking-[-0.02em]', className)}>
      <span className="sr-only">{name}</span>
      {/* ยกทั้งโลโก้ขึ้น 0.05em (พี่ต่อ 2026-12-31 ลอง 0.1 แล้วสูงไป) — ตัว krit ดูต่ำกว่าเมนูข้าง ๆ เพราะ the/หัวใจอยู่บน care ห้อยลงล่าง · relative ไม่กระทบ layout */}
      <span aria-hidden className="relative -top-[0.05em]">
        <span className="text-aqua-deep">
          {/* ตัวเลขจากขนาดตัวอักษร Nunito 800: หัวตัวใหญ่ 0.714em · ตัว r สูง 0.503em · ฐานอยู่ 0.829em จากบนในกล่อง leading-none
              K บีบแนวตั้งอย่างเดียว (0.503/0.714) ก้านจึงหนาเท่าตัวเล็กข้าง ๆ */}
          <span className="relative inline-block leading-none">
            <span className="inline-block scale-y-[0.704] [transform-origin:50%_82.9%]">K</span>
            {/* the แนวนอนวางบนหัวตัว K ที่บีบแล้ว · ฐานตัว the สูงกว่าหัวตัว r 0.06em · em ของ bottom นับตามขนาดตัว the เอง (0.36) */}
            <span className="absolute bottom-[1.86em] left-1/2 -translate-x-1/2 text-[0.36em] leading-none tracking-[0.02em] text-brand">
              the
            </span>
          </span>
          r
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
        {/* care ตัวเขียนลายมือ เอียงขึ้นนิด (แบบ 06 บอร์ดหัวใจ) — Pacifico มีน้ำหนักเดียว */}
        <span className="ml-[0.1em] inline-block translate-y-[0.06em] -rotate-6 font-script text-[0.92em] font-normal tracking-normal text-accent">
          care
        </span>
      </span>
    </span>
  );
}
