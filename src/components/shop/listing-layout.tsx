import type { ReactNode } from 'react';
import { CategoryAside, type CategoryLink } from './category-aside';

/**
 * โครงหน้ารายการ (สินค้า/โปรโมชัน): จอ md+ ไม่แสดงชื่อหน้า — แผงหมวดหมู่เริ่มเสมอช่องค้นหา
 * (พี่ต่อ 2026-12-08: ชื่อหน้าลอยเหนือแผงดูโล่งแปลก ๆ และซ้ำกับเมนูที่ไฮไลต์) · h1 ยังอยู่ให้โปรแกรมอ่านหน้าจอ
 * มือถือแสดงชื่อหน้าเหมือนเดิมเพราะไม่มีแผงข้าง
 */
export function ListingLayout({
  links,
  title,
  description,
  toolbar,
  children,
}: {
  links: CategoryLink[];
  title: string;
  /** มีค่า = รายการถูกกรองจากที่อื่น (เช่นโปรโมชัน) จอใหญ่ต้องบอกให้รู้ */
  description?: string;
  toolbar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 md:grid md:grid-cols-[var(--aside-w)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-4">
      {/* grid-rows auto_1fr: แผงข้างสูงกว่ารายการ (หมวดสินค้าน้อย) ความสูงส่วนเกินต้องไปแถวรายการ ไม่ใช่ยืดแถวค้นหา */}
      {/* ขยายพื้น sticky ให้คลุม ring ของการ์ดที่ล้น 1px */}
      <div className="flex flex-col gap-2 pt-4 pb-3 md:sticky md:top-[calc(65px+var(--bar-h))] md:z-20 md:col-start-2 md:row-start-1 md:-mx-1 md:bg-page md:px-1">
        <h1 className="truncate text-2xl leading-10 font-bold md:sr-only" title={title}>{title}</h1>
        {toolbar}
      </div>
      <CategoryAside links={links} />
      <div className="min-w-0 md:col-start-2 md:row-start-2">
        {description && (
          <p className="mb-3 hidden truncate text-sm md:block">
            <span className="font-semibold">{title}</span> <span className="text-muted">· {description}</span>
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
