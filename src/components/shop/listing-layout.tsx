import type { ReactNode } from 'react';
import { CategoryAside, type CategoryLink } from './category-aside';
import { ListingHeading, type ListingTarget } from './listing-heading';
import { ListingBody } from './listing-body';
import { listingKey } from '@/lib/catalog/listing-key';
import type { ListingKind } from '@/components/skeleton/shop-skeleton';

/**
 * โครงหน้ารายการ (สินค้า/โปรโมชัน/บทความ): จอ lg+ ไม่แสดงชื่อหน้า — แผงหมวดหมู่เริ่มเสมอช่องค้นหา
 * (พี่ต่อ 2026-12-08: ชื่อหน้าลอยเหนือแผงดูโล่งแปลก ๆ และซ้ำกับเมนูที่ไฮไลต์) · h1 ยังอยู่ให้โปรแกรมอ่านหน้าจอ
 * มือถือและ iPad แนวตั้ง (ต่ำกว่า lg) ไม่มีแผงข้าง ใช้ dropdown หมวดแทน (พี่ต่อ 2026-12-11 — แผง 220 บน 768 บีบการ์ดเหลือ 159 ราคาชนหัวใจ) จึงแสดงชื่อหน้า · เลื่อนลงชื่อหน้าหลบใต้ header ส่วนค้นหา/dropdown ค้างบนจอ (พี่ต่อ 2026-12-09)
 */
export function ListingLayout({
  links,
  title,
  count,
  description,
  toolbar,
  here,
  sort,
  kind = 'product',
  asideLabel,
  children,
}: {
  links: CategoryLink[];
  title: string;
  /** จำนวนตามที่กรองอยู่ ต่อท้ายชื่อหน้าบนมือถือ (จอใหญ่ดูจากแผงหมวดหมู่) */
  count: number;
  /** มีค่า = รายการถูกกรองจากที่อื่น (เช่นโปรโมชัน) จอใหญ่ต้องบอกให้รู้ */
  description?: string;
  toolbar: ReactNode;
  /** listingKey ของหน้านี้ (ไม่ใส่ = ของแถวที่ active ในแผง) — หน้าสินค้า ?promo= ต้องส่งเอง */
  here?: string;
  /** การเรียงที่ใช้อยู่ — เปลี่ยนแล้วการ์ดจางเป็นลำดับใหม่แบบสลับหมวด */
  sort?: string;
  /** ชนิดการ์ดของโครงตอนสลับหมวด */
  kind?: ListingKind;
  /** ชื่อแผงหมวดสำหรับโปรแกรมอ่านหน้าจอ (ค่าเริ่มต้น หมวดหมู่สินค้า) */
  asideLabel?: string;
  children: ReactNode;
}) {
  const self = here ?? listingKey(links.find((l) => l.active)?.href ?? links[0].href) ?? '';
  const targets: Record<string, ListingTarget> = {};
  for (const l of links) {
    const key = listingKey(l.href);
    if (key && l.heading) targets[key] = l.heading;
  }
  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 lg:grid lg:grid-cols-[var(--aside-w)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-4">
      {/* grid-rows auto_1fr: แผงข้างสูงกว่ารายการ (หมวดสินค้าน้อย) ความสูงส่วนเกินต้องไปแถวรายการ ไม่ใช่ยืดแถวค้นหา */}
      {/* ขยายพื้น sticky ให้คลุม ring ของการ์ดที่ล้น 1px */}
      {/* มือถือกล่องนี้เป็น contents: sticky ติดได้แค่ภายในกล่องแม่ แถบเครื่องมือจึงต้องเป็นลูกของกล่องทั้งหน้า ไม่ใช่ของกล่องหัว */}
      <div className="contents lg:sticky lg:top-[calc(65px+var(--bar-h))] lg:z-20 lg:col-start-2 lg:row-start-1 lg:-mx-1 lg:block lg:bg-page lg:px-1 lg:pt-4 lg:pb-3">
        {/* ตัดเฉพาะชื่อ — คำค้นยาวต้องไม่ดันจำนวนหายไป */}
        <h1 className="flex items-baseline gap-2 pt-4 text-2xl leading-10 font-bold max-lg:-mb-2 lg:sr-only" title={title}>
          <ListingHeading here={self} title={title} count={count} targets={targets} />
        </h1>
        {/* ชื่อหน้าดึงขึ้นมาซ้อนขอบบนแถบนี้ 8px (-mb-2) — พื้นทึบเต็มแถบทับสระล่างของชื่อ (ดู ู จม · พี่ต่อ 2026-12-13 iPad mini)
            จึงเว้น 8px บนให้โปร่ง · ตอนติดจอ 8px นี้อยู่ใต้แถบช่องว่างของ header (.site-header::after 16px) อยู่แล้ว */}
        <div className="sticky top-[calc(65px+var(--bar-h))] z-20 -mx-4 bg-[linear-gradient(transparent_8px,var(--bg)_8px)] px-4 pt-4 pb-3 lg:contents">{toolbar}</div>
      </div>
      <CategoryAside links={links} label={asideLabel} />
      <div className="card-caps min-w-0 lg:col-start-2 lg:row-start-2">
        {description && (
          <p className="mb-3 hidden truncate text-sm lg:block">
            <span className="font-semibold">{title}</span> <span className="text-muted">· {description}</span>
          </p>
        )}
        <ListingBody here={self} variant={sort} kind={kind}>
          {children}
        </ListingBody>
      </div>
    </div>
  );
}
