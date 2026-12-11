import type { ReactNode } from 'react';
import { CategoryAside, type CategoryLink } from './category-aside';

/**
 * โครงหน้ารายการ (สินค้า/โปรโมชัน): จอ lg+ ไม่แสดงชื่อหน้า — แผงหมวดหมู่เริ่มเสมอช่องค้นหา
 * (พี่ต่อ 2026-12-08: ชื่อหน้าลอยเหนือแผงดูโล่งแปลก ๆ และซ้ำกับเมนูที่ไฮไลต์) · h1 ยังอยู่ให้โปรแกรมอ่านหน้าจอ
 * มือถือและ iPad แนวตั้ง (ต่ำกว่า lg) ไม่มีแผงข้าง ใช้ dropdown หมวดแทน (พี่ต่อ 2026-12-11 — แผง 220 บน 768 บีบการ์ดเหลือ 159 ราคาชนหัวใจ) จึงแสดงชื่อหน้า · เลื่อนลงชื่อหน้าหลบใต้ header ส่วนค้นหา/dropdown ค้างบนจอ (พี่ต่อ 2026-12-09)
 */
export function ListingLayout({
  links,
  title,
  count,
  description,
  toolbar,
  children,
}: {
  links: CategoryLink[];
  title: string;
  /** จำนวนตามที่กรองอยู่ ต่อท้ายชื่อหน้าบนมือถือ (จอใหญ่ดูจากแผงหมวดหมู่) */
  count: number;
  /** มีค่า = รายการถูกกรองจากที่อื่น (เช่นโปรโมชัน) จอใหญ่ต้องบอกให้รู้ */
  description?: string;
  toolbar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 lg:grid lg:grid-cols-[var(--aside-w)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-4">
      {/* grid-rows auto_1fr: แผงข้างสูงกว่ารายการ (หมวดสินค้าน้อย) ความสูงส่วนเกินต้องไปแถวรายการ ไม่ใช่ยืดแถวค้นหา */}
      {/* ขยายพื้น sticky ให้คลุม ring ของการ์ดที่ล้น 1px */}
      {/* มือถือกล่องนี้เป็น contents: sticky ติดได้แค่ภายในกล่องแม่ แถบเครื่องมือจึงต้องเป็นลูกของกล่องทั้งหน้า ไม่ใช่ของกล่องหัว */}
      <div className="contents lg:sticky lg:top-[calc(65px+var(--bar-h))] lg:z-20 lg:col-start-2 lg:row-start-1 lg:-mx-1 lg:block lg:bg-page lg:px-1 lg:pt-4 lg:pb-3">
        {/* ตัดเฉพาะชื่อ — คำค้นยาวต้องไม่ดันจำนวนหายไป */}
        <h1 className="flex items-baseline gap-2 pt-4 text-2xl leading-10 font-bold max-lg:-mb-2 lg:sr-only" title={title}>
          <span className="min-w-0 truncate">{title}</span>
          <span className="shrink-0 text-sm font-medium text-muted lg:hidden">{count.toLocaleString('th-TH')} รายการ</span>
        </h1>
        <div className="sticky top-[calc(65px+var(--bar-h))] z-20 -mx-4 bg-page px-4 pt-4 pb-3 lg:contents">{toolbar}</div>
      </div>
      <CategoryAside links={links} />
      <div className="card-caps min-w-0 lg:col-start-2 lg:row-start-2">
        {description && (
          <p className="mb-3 hidden truncate text-sm lg:block">
            <span className="font-semibold">{title}</span> <span className="text-muted">· {description}</span>
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
