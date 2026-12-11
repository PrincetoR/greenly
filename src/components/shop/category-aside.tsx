import Link from 'next/link';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import type { CategoryIconName } from '@/lib/types';
import { KeepActiveInView } from './keep-active-in-view';
import { FitAside } from './fit-aside';

export interface CategoryLink {
  href: string;
  label: string;
  icon?: CategoryIconName | null;
  /** ตัวเลขชิดขวาแถวเดียวกับชื่อ (จำนวนสินค้า/โปรในหมวด) */
  count: number;
  active: boolean;
  /** แถวบนสุดที่อยู่กับที่ ("ทั้งหมด") — ที่เหลือเลื่อนอยู่ข้างใต้ */
  pinned?: boolean;
  /** สินค้าแนะนำ/ขายดี/ใหม่ — ต้นรายการที่เลื่อน คั่นจากหมวดด้วยเส้น */
  group?: boolean;
}

function Row({ l }: { l: CategoryLink }) {
  return (
    <li>
      <Link href={l.href} aria-current={l.active ? 'page' : undefined} className={sideNavRow(l.active)}>
        <SideNavIcon active={l.active} icon={l.icon === undefined ? 'grid' : (l.icon ?? 'shopping-bag')} />
        <span className="min-w-0 flex-1 truncate">{l.label}</span>
        {/* แถวเว้นขวา 12 แต่ซ้าย 4 — ดึงตัวเลขให้ห่างขอบเท่าวงกลมไอคอน */}
        <span className="-mr-2 shrink-0 text-xs font-normal text-muted tabular-nums">{l.count}</span>
      </Link>
    </li>
  );
}

/**
 * แผงหมวดหมู่คอลัมน์ซ้าย (จอ md+) เริ่มเสมอช่องค้นหา และติดใต้ header เมื่อเลื่อน
 * ทั้งแผงอยู่กับที่ตอนเลื่อนหน้า สูงไม่เกินจอ · ถึงก้นหน้าแผงหดขอบล่างแทนการถูกดันขึ้น (FitAside: fixed + กล่องจองที่) นิ่งเหมือนช่องค้นหา (พี่ต่อ 2026-12-10)
 * แถวบนสุด ("ทั้งหมด" ทั้งหน้าสินค้าและโปรโมชัน — พี่ต่อ 2026-12-11) นิ่ง ระยะเหมือนแถวอื่น (ลองให้ตรงบรรทัดกับช่องค้นหาแล้วพี่ต่อว่าไม่สวย)
 * ที่เหลือ (สินค้าแนะนำ/ขายดี/ใหม่ แล้วหมวด) เลื่อนในแผงเอง — overflow ของเบราว์เซอร์ล้วน สุดแผงแล้วล้อเมาส์ไปเลื่อนหน้าต่อตามปกติ
 */
export function CategoryAside({ links }: { links: CategoryLink[] }) {
  const pinned = links.filter((l) => l.pinned);
  const groups = links.filter((l) => !l.pinned && l.group);
  const rest = links.filter((l) => !l.pinned && !l.group);
  return (
    <FitAside
      // จองที่ในคอลัมน์: ค่าเริ่มเท่าจอ (รายการหมวดมักยาวเกินจอ) JS ปรับเป็นความสูงจริงหลังโหลด
      spacerClassName="hidden h-[calc(100dvh-97px-var(--bar-h))] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-4 lg:block"
      className="fixed top-[calc(81px+var(--bar-h))] z-10 flex max-h-[calc(100dvh-97px-var(--bar-h))] flex-col"
    >
      <nav aria-label="หมวดหมู่สินค้า" className="flex min-h-0 flex-col rounded-card border border-line bg-surface">
        <ul className="flex shrink-0 flex-col p-2">
          {pinned.map((l) => (
            <Row key={l.href} l={l} />
          ))}
        </ul>
        {/* เส้นคั่นแบบเดียวกับใต้กลุ่มพิเศษ: เว้นขอบข้างละ 8 สีจาง (พี่ต่อ 2026-12-10) */}
        <div aria-hidden className="mx-2 shrink-0 border-b border-line/70" />
        <KeepActiveInView className="min-h-0 overflow-y-auto p-2 [scrollbar-width:thin]" data-aside-scroll>
          {groups.length > 0 && (
            // กลุ่มพิเศษคั่นจากหมวดด้วยเส้นจาง ๆ ให้รู้ว่าเป็นคนละชุด
            <ul className="mb-2 flex flex-col border-b border-line/70 pb-2">
              {groups.map((l) => (
                <Row key={l.href} l={l} />
              ))}
            </ul>
          )}
          <ul className="flex flex-col">
            {rest.map((l) => (
              <Row key={l.href} l={l} />
            ))}
          </ul>
        </KeepActiveInView>
      </nav>
    </FitAside>
  );
}
