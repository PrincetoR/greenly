import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ProductGrid } from './product-card';

/** จำนวนใบที่ทำให้แถวสุดท้ายเต็ม: ปัดขึ้นถ้ามีของพอ ไม่พอก็ตัดลง (ของน้อยกว่าหนึ่งแถวแสดงทั้งหมด) */
function fit(available: number, base: number, cols: number) {
  const up = Math.ceil(Math.min(available, base) / cols) * cols;
  return up <= available ? up : Math.floor(available / cols) * cols || available;
}

/**
 * กริดสินค้าแบบตัวอย่าง (หน้าแรก/สินค้าใกล้เคียง) ที่ไม่มีแถวแหว่ง (พี่ต่อเจอบน iPad 2026-12-09)
 * ส่ง items มาเผื่อ แล้วแต่ละจอแสดงจำนวนที่หารคอลัมน์ลงตัว (2 / 3 / 4 ตาม ProductGrid) ใกล้ base ที่สุด
 * ส่ง rows = จำกัดจำนวนแถวแทน จำนวนใบจึงเปลี่ยนตามความกว้างจอ (หน้าแรก 2 แถว — พี่ต่อ 2026-12-09)
 */
export function FilledGrid({ items, base = 8, rows }: { items: ReactNode[]; base?: number; rows?: number }) {
  const [sm, md, lg] = [2, 3, 4].map((cols) => fit(items.length, rows ? rows * cols : base, cols));
  return (
    <ProductGrid>
      {items.slice(0, Math.max(sm, md, lg)).map((item, i) => (
        <div key={i} className={cn(i < sm ? 'contents' : 'hidden', i < md ? 'md:contents' : 'md:hidden', i < lg ? 'lg:contents' : 'lg:hidden')}>
          {item}
        </div>
      ))}
    </ProductGrid>
  );
}
