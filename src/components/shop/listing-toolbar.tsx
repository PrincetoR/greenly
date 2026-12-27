'use client';

import { categoryOptionIcon } from '@/components/category-option-icon';
import type { CategoryIconName } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Search, X } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/cn';
import { announceNavigation } from '@/components/skeleton/slow-navigation';
import { SORT_OPTIONS } from './sort-options';
import { announceResort } from './listing-body';

/**
 * ช่องค้นหาเริ่มตรงขอบซ้ายของกริดสินค้า ปุ่มเรียงลำดับอยู่ขอบขวา
 * ค้นหาแบบพิมพ์แล้วมีผลทันที (หน่วง 300ms) ไม่มีปุ่มค้นหา
 * เรียงลำดับ/หมวดหมู่ (มือถือ) เป็น dropdown `Select` ของเราเอง (ปุ่มมีพื้นหลังตอนเปิด) แทน <select> ของเบราว์เซอร์
 * ทุกอย่างยังลงท้ายที่ URL query (q, sort) → แชร์ลิงก์/กด back ได้เหมือนเดิม
 */
export function ListingToolbar({
  basePath,
  q,
  sort,
  sortOptions = SORT_OPTIONS,
  params,
  placeholder = 'ค้นหาสินค้า',
  categoryOptions,
  currentCategoryHref,
}: {
  basePath: string;
  q: string;
  sort: string;
  /** ตัวแรกคือค่าเริ่มต้น (ไม่ใส่ใน URL) · null = ไม่มี dropdown เรียงลำดับ (หน้าบทความ — พี่ต่อ 2026-12-14) ช่องค้นหาเต็มแถว */
  sortOptions?: readonly { value: string; label: string }[] | null;
  /** query อื่นที่ต้องคงไว้ตอนค้น/เรียง เช่นหมวดของหน้าโปรโมชัน */
  params?: Record<string, string>;
  placeholder?: string;
  categoryOptions: { href: string; label: string; icon?: CategoryIconName | null }[];
  currentCategoryHref: string;
}) {
  const router = useRouter();
  const [, start] = useTransition();
  // หมวดที่เพิ่งเลือก แสดงบนปุ่มทันที (ชื่อ+ไอคอน) ไม่รอข้อมูลหน้าใหม่ — หน้าโปรโมชันเปลี่ยนแค่ query ไม่มีโครงมาบัง
  // เดิมปุ่มค้างหมวดเก่าจนโหลดเสร็จ (พี่ต่อ 2026-12-13) · server ส่งหมวดใหม่มาเมื่อไหร่ใช้ค่านั้น
  const [picked, setPicked] = useState<{ href: string; from: string } | null>(null);
  const shownCategory = picked && picked.from === currentCategoryHref ? picked.href : currentCategoryHref;
  const [term, setTerm] = useState(q);

  const navigate = (nextQ: string, nextSort: string) => {
    const p = new URLSearchParams(params);
    if (nextQ.trim()) p.set('q', nextQ.trim());
    if (sortOptions && nextSort !== sortOptions[0].value) p.set('sort', nextSort);
    const s = p.toString();
    start(() => router.replace(`${basePath}${s ? `?${s}` : ''}`, { scroll: false }));
  };

  // พิมพ์แล้วค้นทันที — หน่วงเล็กน้อยไม่ให้ยิงทุกตัวอักษร
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onType = (value: string) => {
    setTerm(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(value, sort), 300);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    // มือถือ/iPad แนวตั้ง (ต่ำกว่า lg): ใต้ชื่อหน้า = ค้นหา → [หมวดหมู่ · เรียงลำดับ] · จอ lg+ แถวเดียว [ค้นหา · เรียงลำดับ]
    <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-3 lg:items-center lg:gap-3 xl:grid-cols-4">
      <div className={cn('relative min-w-0', sortOptions ? 'lg:col-span-2 xl:col-span-3' : 'lg:col-span-3 xl:col-span-4')}>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
        {/* iPhone ซูมจอเองถ้าช่องที่โฟกัสตัวเล็กกว่า 16px — ขยายเฉพาะตอนพิมพ์ ตอนปกติเท่า dropdown */}
        <input
          type="search"
          value={term}
          onChange={(e) => onType(e.target.value)}
          placeholder={placeholder}
          aria-label="ค้นหา"
          className="h-10 pr-9! pl-9! text-sm font-medium focus:text-base md:focus:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {term && (
          <button
            type="button"
            onClick={() => {
              setTerm('');
              if (timer.current) clearTimeout(timer.current);
              navigate('', sort);
            }}
            aria-label="ล้างคำค้น"
            className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-ink"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      {/* แนวเดียวกับคอลัมน์การ์ดข้างล่าง (gap 12 เท่าการ์ด · พี่ต่อ 2026-12-13): มือถือ [หมวด | เรียง] 50:50 · iPad แนวตั้ง หมวด 2 ช่อง เรียง 1 ช่อง */}
      <div className={cn('grid min-w-0 gap-3 lg:contents', sortOptions ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-1')}>
        {/* จอ lg+ หมวดหมู่เป็นการ์ดแถบซ้าย */}
        <div className={cn('min-w-0 lg:hidden', sortOptions && 'md:col-span-2')}>
          <Select
            size="bar"
            aria-label="หมวดหมู่"
            options={categoryOptions.map((o) => ({ value: o.href, label: o.label, icon: categoryOptionIcon(o.icon) }))}
            value={shownCategory}
            onChange={(href) => {
              setPicked({ href, from: currentCategoryHref });
              announceNavigation(href);
              router.push(href);
            }}
          />
        </div>
        {/* กว้างหนึ่งช่องการ์ดทุกจอ */}
        {sortOptions && (
          <Select size="bar" align="end" aria-label="เรียงลำดับ" options={[...sortOptions]} value={sort} onChange={(v) => {
              if (v === sort) return;
              announceResort();
              navigate(term, v);
            }} className="w-full min-w-0" />
        )}
      </div>
    </div>
  );
}
