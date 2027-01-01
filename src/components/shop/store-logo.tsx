import { cn } from '@/lib/cn';

/**
 * โลโก้ร้าน = รูปที่อัปโหลดในตั้งค่าร้าน (พี่ต่อ 2026-12-31 — เดิมวาดด้วยโค้ดจากชื่อร้าน "thekritcare" เปลี่ยนต้องแก้โค้ด
 * ไฟล์เริ่มต้น public/seed/brand-logo-2.png คือแบบที่พี่ต่อเลือก: the (Nunito 600) บนตัว K · krit K สูงเท่าตัว r · หัวใจเล็กบนตัว i ไม่ชิดขีด · care ตัวตรง Quicksand 600 — 2027-01-01 แทน care ตัวเขียน)
 * สูงคงที่ (ค่าเริ่มต้น h-8 = หัวเว็บ · ส่ง className ความสูงอื่นแทน — cn ไม่ merge class ซ้ำ) กว้างตามสัดส่วนรูป · `max-w` กันรูปยาวผิดปกติดันเมนู · ไม่มีรูป = ชื่อร้านเป็นตัวหนังสือ
 * ชื่อร้านเป็น alt — โปรแกรมอ่านหน้าจอและ e2e/06 ใช้
 */
export function StoreLogo({ name, logo, className }: { name: string; logo?: string; className?: string }) {
  if (!logo) return <span className={cn('truncate', className)}>{name}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- รูปเล็กมาจาก /seed หรือ Blob · ไม่ผ่าน /_next/image (ประหยัดโควตาย่อรูป + ไม่จาง/ไม่มี skeleton บนหัวเว็บ)
  return <img src={logo} alt={name} className={cn('block w-auto max-w-48 object-contain object-left', className ?? 'h-8')} />;
}
