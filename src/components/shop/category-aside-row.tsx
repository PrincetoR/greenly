'use client';

import Link from 'next/link';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import { listingKey } from '@/lib/catalog/listing-key';
import { useListingPending } from './nav-progress';
import type { CategoryLink } from './category-aside';

/** แถวในแผงหมวด — กดแล้วไฮไลต์ย้ายมาแถวนี้ทันที ไม่รอหน้าใหม่ (พี่ต่อ 2026-12-13 แผงต้องนิ่ง ไม่ทำเหมือนโหลดใหม่) */
export function AsideRow({ l }: { l: CategoryLink }) {
  const pending = useListingPending();
  const active = pending ? listingKey(l.href) === pending.key : l.active;
  return (
    <li>
      <Link href={l.href} aria-current={active ? 'page' : undefined} className={sideNavRow(active)}>
        <SideNavIcon active={active} icon={l.icon === undefined ? 'grid' : (l.icon ?? 'shopping-bag')} />
        <span className="min-w-0 flex-1 truncate">{l.label}</span>
        {/* แถวเว้นขวา 12 แต่ซ้าย 4 — ดึงตัวเลขให้ห่างขอบเท่าวงกลมไอคอน */}
        <span className="-mr-2 shrink-0 text-xs font-normal text-muted tabular-nums">{l.count}</span>
      </Link>
    </li>
  );
}
