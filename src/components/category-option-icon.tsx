import type { CategoryIconName } from '@/lib/types';
import { SideIcon } from './side-icons';

/** ไอคอนหน้าตัวเลือกใน dropdown หมวดหมู่ — ชุดเดียวกับแผงข้าง · undefined = ตัวเลือก "ทั้งหมด" · null = หมวดที่ไม่ได้ตั้งไอคอน */
export function categoryOptionIcon(icon?: CategoryIconName | null) {
  return <SideIcon name={icon === undefined ? 'grid' : (icon ?? 'shopping-bag')} />;
}
