import Link from 'next/link';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import type { CategoryIconName } from '@/lib/types';

export interface CategoryLink {
  href: string;
  label: string;
  icon?: CategoryIconName | null;
  /** ตัวเลขชิดขวาแถวเดียวกับชื่อ (จำนวนสินค้า/โปรในหมวด) */
  count: number;
  active: boolean;
}

/**
 * แผงหมวดหมู่คอลัมน์ซ้าย (จอ md+) เริ่มเสมอช่องค้นหา และติดใต้ header เมื่อเลื่อน
 */
export function CategoryAside({ links }: { links: CategoryLink[] }) {
  return (
    <aside className="sticky top-[calc(81px+var(--bar-h))] hidden md:col-start-1 md:row-span-2 md:row-start-1 md:mt-4 md:block">
      <nav aria-label="หมวดหมู่สินค้า" className="rounded-card border border-line bg-surface p-2">
        <ul className="flex flex-col">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={l.active ? 'page' : undefined} className={sideNavRow(l.active)}>
                <SideNavIcon active={l.active} icon={l.icon === undefined ? 'grid' : (l.icon ?? 'shopping-bag')} />
                <span className="min-w-0 flex-1 truncate">{l.label}</span>
                <span className="shrink-0 text-xs font-normal text-muted tabular-nums">{l.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
