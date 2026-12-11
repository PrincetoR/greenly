import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** แท่งเทากะพริบเบา ๆ (ท่าอยู่ใน globals.css) */
export function Bone({ className }: { className?: string }) {
  return <div className={cn('bone rounded-card', className)} />;
}

export const times = (n: number, render: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => render(i));

/** การ์ดมีกรอบเหมือนของจริง เนื้อในเป็นแท่ง */
export function BoneCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('overflow-hidden rounded-card border border-line bg-surface', className)}>{children}</div>;
}

/** การ์ดสินค้าโครง — ใช้ทั้งตอนเปลี่ยนหน้าและตอนโหลดชุดถัดไป · cell = class ต่อใบ (ซ่อนตามจอ) */
export const productCards = (n: number, cell?: (i: number) => string | undefined) =>
  times(n, (i) => (
    <BoneCard key={i} className={cell?.(i)}>
      <Bone className="aspect-[4/3] rounded-none" />
      <div className="px-3 pt-3">
        <div className="flex h-6 items-center">
          <Bone className="h-3.5 w-3/4" />
        </div>
      </div>
      <div className="flex items-end justify-between px-3 pt-2 pb-3">
        <Bone className="mb-1 h-5 w-16" />
        <Bone className="size-9 rounded-full" />
      </div>
    </BoneCard>
  ));

/** ซ่อนใบที่เกินแถวแรกของ ProductGrid แบบ aside (2 · md 3 · xl 4 คอลัมน์) — โครงตอนโหลดต่อจึงเป็นแถวเดียวเต็มพอดีทุกจอ */
export const oneGridRow = (i: number) => (i >= 3 ? 'hidden xl:block' : i >= 2 ? 'hidden md:block' : undefined);
