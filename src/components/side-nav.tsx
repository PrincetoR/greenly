import { cn } from '@/lib/cn';
import { SideIcon } from './side-icons';

/** แถวของแผงข้าง — หมวดหมู่หน้าร้านกับเมนูหลังบ้านใช้ชุดเดียวกัน แก้ที่นี่ที่เดียว */
export const sideNavRow = (active: boolean) =>
  cn(
    'flex items-center gap-2.5 rounded-card py-[5px] pr-3 pl-1 text-sm text-ink transition-colors hover:text-aqua-deep motion-reduce:transition-none',
    active ? 'font-bold' : 'font-medium',
  );

/**
 * ไอคอนในวงกลม — แถวที่เลือกเด่นที่วงกลม ไม่ถมพื้นทั้งแถว
 * วงกลมต้องเป็นกรอบครอบ ห้ามใส่ rounded-full ที่ตัว svg: เบราว์เซอร์จะตัดเส้นมุมของไอคอนเป็นวงกลมตาม
 * ใช้ <i> ไม่ใช่ <span> เพราะ e2e อ่านชื่อ/จำนวนของแถวจาก span
 */
export function SideNavIcon({ active, icon }: { active: boolean; icon: string }) {
  return (
    <i aria-hidden className={cn('side-nav-icon flex size-[30px] shrink-0 items-center justify-center rounded-full [&>svg]:size-4', active ? 'bg-aqua text-white' : 'bg-surface-alt text-muted')}>
      <SideIcon name={icon} />
    </i>
  );
}
