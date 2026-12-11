import type { FocusPoint } from '@/lib/types';

/** จุดที่ให้เห็นตอนรูปถูกครอป → ค่า object-position (ไม่มี = กลางภาพ) */
export function focusPosition(p?: FocusPoint): string {
  return p ? `${p.x}% ${p.y}%` : '50% 50%';
}
