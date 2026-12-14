'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { flushSync, useFormStatus } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import { attachStampToMatching, attachStampToProduct, detachStampFromProducts, listStampCandidatesAll, searchStampCandidates, setStampGroup, type StampCandidate } from '@/lib/actions/stamps';
import { COLLECTIONS } from '@/lib/catalog/collections';
import { parseGroupKey } from '@/lib/stamps';
import { SideIcon } from '@/components/side-icons';
import { ProductImage } from '@/components/product-image';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { Select } from '@/components/ui/select';
import { categoryOptionIcon } from '@/components/category-option-icon';
import { cn } from '@/lib/cn';
import type { CategoryIconName } from '@/lib/types';

/** ปุ่มแดงละมุนแบบเดียวกับปุ่มลบในตารางหลังบ้าน */
const DANGER = 'border border-danger/50 text-danger!';

type Panel = 'used' | 'add' | null;
const CARD = { used: 'stamp-products', add: 'stamp-add' } as const;
const BODY = { used: 'stamp-used-body', add: 'stamp-add-body' } as const;

function DetachButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" size="sm" className={DANGER} disabled={pending}>
      {pending ? 'กำลังถอด…' : 'ถอด'}
    </Button>
  );
}

/** หัวการ์ดแบบกดยุบ/กาง — action (ปุ่มถอดทั้งหมด) อยู่นอกปุ่มหัว ไม่ซ้อนปุ่มในปุ่ม */
function PanelHeader({ title, open, showing = open, busy = false, onToggle, controls, action }: { title: string; open: boolean; showing?: boolean; busy?: boolean; onToggle: () => void; controls: string; action?: React.ReactNode }) {
  // showing = เนื้อหายังโผล่อยู่ (รวมตอนกำลังหุบ) — เส้นใต้หัวหายพร้อมเนื้อหา ไม่หายก่อน
  return (
    <div className={cn('flex items-center gap-3 px-5', showing && 'border-b border-line')}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={controls} aria-busy={busy} className={cn('group flex min-w-0 flex-1 items-center gap-2 py-4 text-left', busy && 'cursor-progress')}>
        {/* เครื่องหมายหน้าข้อความ: > ตอนยุบ · หมุนชี้ลงตอนกาง (พี่ต่อ 2026-12-11) */}
        <ChevronRight className={cn('size-4 shrink-0 text-muted transition-transform duration-300', open && 'rotate-90', busy && 'animate-pulse')} aria-hidden />
        <h2 className="truncate font-semibold text-ink group-hover:text-aqua-deep">{title}</h2>
      </button>
      {open && action}
    </div>
  );
}

function Row({ image, name, sku, active, href, eager, children }: { image?: string; name: string; sku: string; active: boolean; href: string; eager?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <ProductImage src={image} alt="" size="thumb" fit="contain" priority={eager} className="size-10 min-w-10 shrink-0 rounded-md border border-line bg-surface" />
      <div className="min-w-0 flex-1">
        <Link href={href} className="block truncate leading-6 font-medium hover:text-aqua-deep" title={name}>
          {name}
        </Link>
        <p className="truncate text-xs text-muted">
          {sku}
          {!active && ' · ปิดขาย'}
        </p>
      </div>
      <div className="shrink-0">{children}</div>
    </li>
  );
}

/** สินค้าที่ใช้อยู่ — ค้นหาในเครื่อง (ได้มาครบแล้ว) เกิน 8 ตัวมีช่องค้นหา · ปุ่มถอดต่างกันระหว่างหน้าแก้ไข (server) กับหน้าเพิ่ม (ในหน้า) */
function UsedList({ items, remove, groups, removeGroup }: { items: StampCandidate[]; remove: (item: StampCandidate) => React.ReactNode; groups: GroupInfo[]; removeGroup: (g: GroupInfo) => React.ReactNode }) {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const shown = needle ? items.filter((p) => p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle)) : items;
  if (items.length === 0 && groups.length === 0) return <p className="px-5 py-4 text-sm text-muted">ยังไม่มีสินค้าที่ใช้ — เพิ่มได้จากการ์ด &quot;เพิ่มสินค้า&quot; ด้านล่าง</p>;
  return (
    <div className="flex flex-col">
      {/* ผูกทั้งกลุ่มอยู่บนสุด — สินค้าในกลุ่มเปลี่ยนเองตามหมวด/ยอดขาย/ของใหม่ ไม่ได้ล็อกที่ตัวสินค้า (พี่ต่อ 2026-12-14) */}
      {groups.length > 0 && (
        <ul className="divide-y divide-line border-b border-line">
          {groups.map((g) => (
            <li key={g.key} className="flex items-center gap-3 px-5 py-3">
              <span className="flex size-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface-alt text-muted" aria-hidden>
                <span className="flex [&_svg]:size-5"><SideIcon name={g.icon} /></span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate leading-6 font-medium">{g.label}</p>
                <p className="truncate text-xs text-muted">ทั้งหมวด · สินค้าที่เข้าหมวดทีหลังได้สติกเกอร์ด้วย</p>
              </div>
              <div className="shrink-0">{removeGroup(g)}</div>
            </li>
          ))}
        </ul>
      )}
      {items.length === 0 && <p className="px-5 py-4 text-sm text-muted">ยังไม่มีสินค้าที่เลือกเป็นรายตัว</p>}
      {items.length > 8 && (
        <div className="border-b border-line px-5 py-3">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาสินค้า หรือรหัสสินค้า" aria-label="ค้นหาสินค้าที่ใช้สติกเกอร์นี้" className="h-10" />
        </div>
      )}
      {items.length === 0 ? null : shown.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">ไม่พบสินค้า</p>
      ) : (
        <ul className="divide-y divide-line">
          {shown.map((p) => (
            <Row key={p.id} image={p.image} name={p.name} sku={p.sku} active={p.active} href={`/admin/products/${p.id}`}>
              {remove(p)}
            </Row>
          ))}
        </ul>
      )}
    </div>
  );
}

type Candidates = { items: StampCandidate[]; more: boolean; total: number };
/** หมวด/กลุ่มที่ผูกทั้งกลุ่ม — ป้ายและไอคอนสำหรับแสดง */
type GroupInfo = { key: string; label: string; icon: CategoryIconName };
type Filter = { q: string; cat: string };
export type StampCategory = { id: string; name: string; icon?: CategoryIconName | null };

/**
 * เพิ่มสินค้า — สินค้ามีเป็นพันตัว ค้นจาก server ทีละ 20 (หน่วง 300ms ตอนพิมพ์ · เปลี่ยนหมวดยิงทันที) · เพิ่มแล้วแถวหายจากผลค้นทันที
 * แถวบน = [ช่องค้นหา · dropdown หมวดหมู่] บรรทัดเดียว (พี่ต่อ 2026-12-11) · ตัวกรองอยู่ที่ parent เพราะปุ่ม "เพิ่มทั้งหมด" บนหัวการ์ดใช้ชุดเดียวกัน
 * ชุดแรก (ยังไม่พิมพ์) parent ดึงมาให้ก่อนกาง — การ์ดกางมาพร้อมรายการ ไม่มีจังหวะ "กำลังค้นหา" ที่ทำให้ความสูงเด้งสองที
 * reload เปลี่ยน = ดึงชุดเดิมใหม่ (หลังเพิ่มทั้งหมด)
 */
function AddList({
  initial,
  categories,
  filter,
  setFilter,
  reload,
  onTotal,
  search,
  onAdd,
  bound,
}: {
  /** ตัวกรองตอนนี้ (หมวด/กลุ่ม) ผูกทั้งกลุ่มไว้แล้ว — ไม่ต้องเพิ่มทีละตัว */
  bound: boolean;
  initial: Candidates;
  categories: StampCategory[];
  filter: Filter;
  setFilter: (f: Filter) => void;
  reload: number;
  onTotal: (total: number) => void;
  search: (q: string, categoryId: string) => Promise<Candidates>;
  onAdd: (item: StampCandidate) => void | Promise<void>;
}) {
  const { q, cat } = filter;
  // ผลชุดล่าสุดผูกกับคำค้น+หมวด+รอบโหลดที่ใช้ค้น — ไม่ตรงกับปัจจุบัน = กำลังโหลด
  const key = `${q}\u0000${cat}\u0000${reload}`;
  const [result, setResult] = useState<{ key: string } & Candidates>({ key, ...initial });
  const [adding, setAdding] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // ตัวกรองของผลที่ได้มาล่าสุด — ตรงอยู่แล้วไม่ต้องยิงซ้ำ (ชุดแรกมาจาก parent)
  const fetched = useRef({ q, cat, reload });
  // search/onTotal เปลี่ยนทุก render (ปิดค่าตัวที่เลือกไว้) — อ่านผ่าน ref ไม่ให้ effect ยิงใหม่ทุกครั้งที่เลือก
  const searchRef = useRef(search);
  const totalRef = useRef(onTotal);
  useEffect(() => {
    searchRef.current = search;
    totalRef.current = onTotal;
  });

  useEffect(() => {
    const last = fetched.current;
    if (q === last.q && cat === last.cat && reload === last.reload) return;
    let alive = true;
    // พิมพ์ = รอหยุดพิมพ์ · เลือกหมวด/โหลดใหม่ = ค้นทันที
    const t = setTimeout(
      () => {
        searchRef.current(q, cat).then((r) => {
          if (!alive) return;
          fetched.current = { q, cat, reload };
          setResult({ key: `${q}\u0000${cat}\u0000${reload}`, ...r });
          totalRef.current(r.total);
        });
      },
      q === last.q ? 0 : 300,
    );
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, cat, reload]);

  const add = (item: StampCandidate) => {
    setAdding(item.id);
    startTransition(async () => {
      await onAdd(item);
      setResult((r) => ({ ...r, items: r.items.filter((x) => x.id !== item.id), total: Math.max(0, r.total - 1) }));
      totalRef.current(Math.max(0, result.total - 1));
      setAdding(null);
    });
  };

  const loading = result.key !== key;
  return (
    <div className="flex flex-col">
      <div className="flex gap-3 border-b border-line px-5 py-3">
        <input type="search" value={q} onChange={(e) => setFilter({ q: e.target.value, cat })} placeholder="ค้นหาสินค้า หรือรหัสสินค้า" aria-label="ค้นหาสินค้าที่จะเพิ่ม" className="h-10 min-w-0 flex-1" />
        <Select
          size="bar"
          value={cat}
          onChange={(v) => setFilter({ q, cat: v })}
          aria-label="กรองหมวดหมู่"
          className="w-40 shrink-0 sm:w-56"
          options={[
            { value: '', label: 'ทุกหมวดหมู่', icon: categoryOptionIcon() },
            // กลุ่มพิเศษแบบแผงข้างหน้าร้าน — เลือกแล้ว "เพิ่มทั้งหมด" = ผูกทั้งกลุ่ม (พี่ต่อ 2026-12-14)
            ...COLLECTIONS.map((c) => ({ value: `col:${c.key}`, label: c.label, icon: categoryOptionIcon(c.icon) })),
            ...categories.map((c) => ({ value: `cat:${c.id}`, label: c.name, icon: categoryOptionIcon(c.icon) })),
          ]}
        />
      </div>
      {bound && !q.trim() ? (
        <p className="px-5 py-4 text-sm text-muted">ทั้งหมวดนี้ใช้สติกเกอร์นี้อยู่แล้ว — ดู/ถอดได้ในการ์ด &quot;สินค้าที่ใช้&quot;</p>
      ) : result.items.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">{loading ? 'กำลังค้นหา…' : q.trim() || cat ? 'ไม่พบสินค้าที่ยังไม่มีสติกเกอร์นี้' : 'สินค้าทุกตัวมีสติกเกอร์นี้แล้ว'}</p>
      ) : (
        <ul className={cn('divide-y divide-line transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
          {result.items.map((p) => (
            <Row key={p.id} eager image={p.image} name={p.name} sku={p.sku} active={p.active} href={`/admin/products/${p.id}`}>
              <Button type="button" size="sm" variant="ok" disabled={adding !== null} onClick={() => add(p)}>
                {adding === p.id ? 'กำลังเพิ่ม…' : 'เพิ่ม'}
              </Button>
            </Row>
          ))}
        </ul>
      )}
      {result.more && <p className="border-t border-line px-5 py-3 text-xs text-muted">แสดง 20 จาก {result.total.toLocaleString('th-TH')} รายการล่าสุด — พิมพ์ชื่อ รหัส หรือเลือกหมวดหมู่เพื่อหาตัวอื่น</p>}
    </div>
  );
}

/**
 * การ์ดใต้ฟอร์มสติกเกอร์ (พี่ต่อ 2026-12-11): "สินค้าที่ใช้" ดู/ถอด · "เพิ่มสินค้า" ค้นแล้วแปะ
 * ยุบไว้ทั้งคู่ตอนเปิดหน้า เปิดได้ทีละใบ (เปิดใบหนึ่ง อีกใบปิด) · ลิงก์ "N สินค้า" จากตาราง (`?show=products`) กางใบแรกให้
 */
export function StampProducts({
  stampId,
  formId,
  applyAll = false,
  products = [],
  total = 0,
  initialOpen = null,
  categories = [],
  groups,
}: {
  /** หมวด/กลุ่มที่ผูกไว้ (หน้าแก้ไข) — หน้าเพิ่มเก็บในหน้าแล้วส่งไปกับฟอร์ม */
  groups?: string[];
  /** ไม่มี = หน้าเพิ่มสติกเกอร์: เลือกเก็บไว้ในหน้า ส่งไปพร้อมฟอร์ม (input name=productIds form={formId}) แล้วผูกตอนบันทึก */
  stampId?: string;
  formId?: string;
  applyAll?: boolean;
  products?: StampCandidate[];
  total?: number;
  initialOpen?: Panel;
  /** ตัวเลือก dropdown หมวดหมู่ในการ์ดเพิ่มสินค้า */
  categories?: StampCategory[];
}) {
  const [open, setOpen] = useState<Panel>(initialOpen);
  // หน้าเพิ่ม: สินค้าที่เลือกไว้ (ยังไม่บันทึก)
  const [picked, setPicked] = useState<StampCandidate[]>([]);
  const [pickedGroups, setPickedGroups] = useState<string[]>([]);
  const isNew = !stampId;
  const used = isNew ? picked : products;
  const groupList = (isNew ? pickedGroups : (groups ?? [])).flatMap((key): GroupInfo[] => {
    const ref = parseGroupKey(key);
    if (!ref) return [];
    if (ref.kind === 'col') {
      const c = COLLECTIONS.find((x) => x.key === ref.key)!;
      return [{ key, label: c.label, icon: c.icon }];
    }
    const cat = categories.find((c) => c.id === ref.id);
    return [{ key, label: cat ? `หมวด ${cat.name}` : 'หมวดที่ถูกลบไปแล้ว', icon: cat?.icon ?? 'shopping-bag' }];
  });
  // หัวการ์ดบอกตามที่ผูกจริง (พี่ต่อ 2026-12-14): "(1 หมวดหมู่)" · "(3 สินค้า)" · ผูกทั้งสองแบบต่อกันด้วย ·
  // สินค้าแนะนำ/ขายดี/ใหม่ก็นับเป็นหมวดหมู่ (เลือกจาก dropdown หมวดหมู่เดียวกัน — พี่ต่อไม่เอาคำว่า "กลุ่ม")
  const usedParts = [groupList.length && `${groupList.length} หมวดหมู่`, used.length && `${used.length.toLocaleString('th-TH')} สินค้า`].filter(Boolean);
  const usedTitle = `สินค้าที่ใช้ (${usedParts.length ? usedParts.join(' · ') : '0 สินค้า'})`;
  const removeGroupLocal = (key: string) => setPickedGroups((cur) => cur.filter((x) => x !== key));
  const search = (q: string, categoryId = '') => searchStampCandidates(stampId ?? '', q, isNew ? picked.map((p) => p.id) : [], categoryId);
  const onAdd = isNew ? (item: StampCandidate) => setPicked((cur) => [item, ...cur]) : (item: StampCandidate) => attachStampToProduct(stampId, item.id);
  // ใบที่กำลังหุบ — ยังต้องวาดเนื้อหาไว้จนหุบเสร็จ
  const [closing, setClosing] = useState<Panel>(null);
  const [addInitial, setAddInitial] = useState<Candidates | null>(null);
  const [busy, setBusy] = useState(false);
  // ตัวกรองของการ์ดเพิ่มสินค้า + จำนวนทั้งชุดที่ตรง — ใช้ร่วมกับปุ่ม "เพิ่มทั้งหมด" บนหัวการ์ด
  const [filter, setFilter] = useState<Filter>({ q: '', cat: '' });
  const [matchCount, setMatchCount] = useState(0);
  const [reload, setReload] = useState(0);
  const [addingAll, setAddingAll] = useState(false);
  const [note, setNote] = useState('');
  const filtered = Boolean(filter.q.trim() || filter.cat);
  // เลือกหมวด/กลุ่มโดยไม่มีคำค้น = "เพิ่มทั้งหมด" ผูกทั้งกลุ่ม (ไม่ผูกทีละสินค้า)
  const wholeGroup = Boolean(filter.cat && !filter.q.trim());
  const bound = wholeGroup && groupList.some((g) => g.key === filter.cat);

  /**
   * เพิ่มทั้งหมด (พี่ต่อ 2026-12-11): กรองอยู่ = ทั้งชุดที่กรอง (ไม่ใช่แค่ 20 ตัวที่เห็น)
   * ไม่ได้กรอง = ทุกสินค้า → ติ๊ก "ใช้กับทุกสินค้า" ในฟอร์มให้ (ยังไม่บันทึก) แล้วเลื่อนไปให้เห็น
   */
  const addAll = async () => {
    setNote('');
    if (!filtered) {
      const box = document.querySelector<HTMLInputElement>(`#${formId ?? 'stamp-form'} input[name=applyAll]`);
      if (!box) return;
      if (!box.checked) box.click(); // ผ่าน onChange ของ React (state ของฟอร์ม)
      box.focus({ preventScroll: true });
      box.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setNote('ติ๊ก "ใช้กับทุกสินค้า" ให้แล้ว — กดบันทึกเพื่อใช้กับสินค้าทุกตัว');
      return;
    }
    if (wholeGroup) {
      // ผูกทั้งกลุ่มทันที ไม่มีป๊อปอัปยืนยัน (พี่ต่อ 2026-12-14) — ถอดได้จากแถวกลุ่มในสินค้าที่ใช้
      const label = groupLabel(filter.cat);
      setAddingAll(true);
      try {
        if (isNew) setPickedGroups((cur) => (cur.includes(filter.cat) ? cur : [...cur, filter.cat]));
        else await setStampGroup(stampId, filter.cat, true);
        setNote(`ผูก "${label}" ทั้งหมวดแล้ว${isNew ? ' — กดเพิ่มสติกเกอร์เพื่อบันทึก' : ''}`);
      } finally {
        setAddingAll(false);
      }
      return;
    }
    if (!isNew && !window.confirm(`เพิ่มสติกเกอร์นี้ให้สินค้าที่กรองอยู่ทั้ง ${matchCount.toLocaleString('th-TH')} ตัว?`)) return;
    setAddingAll(true);
    try {
      if (isNew) {
        const all = await listStampCandidatesAll(filter.q, filter.cat, picked.map((p) => p.id));
        setPicked((cur) => [...all.filter((x) => !cur.some((c) => c.id === x.id)), ...cur]);
      } else {
        await attachStampToMatching(stampId, filter.q, filter.cat);
      }
      setReload((n) => n + 1);
    } finally {
      setAddingAll(false);
    }
  };

  const groupLabel = (key: string) => {
    const ref = parseGroupKey(key);
    if (!ref) return '';
    return ref.kind === 'col' ? COLLECTIONS.find((c) => c.key === ref.key)!.label : `หมวด ${categories.find((c) => c.id === ref.id)?.name ?? ''}`;
  };

  /**
   * สลับการ์ดให้เนียน (พี่ต่อ 2026-12-11: "เพิ่มสินค้าตอนยืดแล้วดันขึ้น ส่วนสินค้าที่ใช้ต้องหุบแบบเนียน ๆ")
   * ใบเดิมหุบ ใบใหม่ยืด พร้อมกันในจังหวะเดียว (ความสูงจริงทีละเฟรม) และหัวการ์ดใบใหม่เลื่อนจากที่เดิมขึ้นไปชิดใต้ header
   * → ข้อมูลเพิ่มสินค้าต้องมาครบก่อนเริ่ม (toggle ดึงให้) ความสูงปลายทางจึงรู้ตั้งแต่ต้น ไม่เด้งกลางทาง
   * เลื่อนหน้าเฉพาะช่วง ~0.4 วิหลังกด ไม่แย่งการเลื่อนของผู้ใช้ · ลดการเคลื่อนไหว = เปลี่ยนทันที
   */
  const swap = (next: Panel, initial?: Candidates) => {
    const prev = open;
    const focus = next ?? prev;
    if (!focus) return;
    const card = document.getElementById(CARD[focus]);
    if (!card) return;
    const y0 = card.getBoundingClientRect().top;
    const prevBody = prev && prev !== next ? document.getElementById(BODY[prev]) : null;
    const hPrev = prevBody?.offsetHeight ?? 0;

    flushSync(() => {
      if (initial) setAddInitial(initial);
      setClosing(prev && prev !== next ? prev : null);
      setOpen(next);
    });

    const nextBody = next ? document.getElementById(BODY[next]) : null;
    const hNext = nextBody?.scrollHeight ?? 0;
    // scroll-mt ของการ์ด = header + แถบสถานะ + ช่องว่างใต้ header 16 → หัวการ์ดหยุดพอดีใต้ header · หุบอย่างเดียว = หัวการ์ดอยู่ที่เดิม
    const yT = next ? parseFloat(getComputedStyle(card).scrollMarginTop) || 0 : y0;
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const D = reduce ? 0 : 420;

    const set = (e: number) => {
      if (prevBody) prevBody.style.height = `${hPrev * (1 - e)}px`;
      if (nextBody) nextBody.style.height = `${hNext * e}px`;
      // เลื่อนหน้าให้หัวการ์ดอยู่ตรงตำแหน่งที่ควรเป็นในเฟรมนี้ (ใบบนหุบ/ใบล่างยืด = ความสูงหน้าเปลี่ยนทุกเฟรม)
      window.scrollBy(0, card.getBoundingClientRect().top - (y0 + (yT - y0) * e));
    };
    const finish = () => {
      for (const el of [prevBody, nextBody]) if (el) el.style.removeProperty('height');
      for (const el of [prevBody, nextBody]) if (el) el.style.removeProperty('overflow');
      flushSync(() => setClosing(null));
      // เส้นใต้หัวใบที่หุบหาย + เศษพิกเซลของความสูง → ปิดท้ายให้หัวการ์ดตรงตำแหน่งพอดี
      window.scrollBy(0, card.getBoundingClientRect().top - yT);
      root.style.removeProperty('overflow-anchor');
    };

    // ตัด scroll anchoring ของเบราว์เซอร์ระหว่างทาง — มันจะเลื่อนชดเชยซ้อนกับเรา
    root.style.overflowAnchor = 'none';
    for (const el of [prevBody, nextBody]) if (el) el.style.overflow = 'hidden';
    set(0);
    if (D === 0) {
      set(1);
      return finish();
    }
    // นับเวลาจากเฟรมแรกจริง — timestamp ของ rAF เป็นเวลาต้นเฟรม อาจก่อน performance.now() ตอนกด → t ติดลบ ใบที่หุบพองขึ้นก่อน (เด้ง)
    let start = -1;
    const step = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min(1, (now - start) / D);
      set(1 - Math.pow(1 - t, 4)); // ease-out quart
      if (t < 1) requestAnimationFrame(step);
      else finish();
    };
    requestAnimationFrame(step);
  };

  const toggle = async (p: Exclude<Panel, null>) => {
    if (busy) return;
    if (open === p) return swap(null);
    if (p === 'used') return swap('used');
    // ดึงผลชุดแรกใหม่ทุกครั้งที่กาง (เพิ่งถอด/เพิ่มไปจากที่อื่น รายการต้องตรง)
    setBusy(true);
    try {
      const r = await search(filter.q, filter.cat);
      setMatchCount(r.total);
      // โหลดรูปย่อให้เสร็จก่อนสลับ (รอไม่เกิน 0.4 วิ) — ภาพของ View Transition ถ่ายทันที รูปที่ยังไม่มาจะเป็นช่องว่างแล้วค่อยโผล่ทีหลัง
      await Promise.race([
        Promise.all(r.items.flatMap((x) => (x.image ? [Object.assign(new Image(), { src: x.image }).decode().catch(() => {})] : []))),
        new Promise((done) => setTimeout(done, 400)),
      ]);
      swap('add', r);
    } finally {
      setBusy(false);
    }
  };

  if (applyAll) {
    return (
      <Card id="stamp-products" className="scroll-mt-[calc(65px+var(--bar-h)+16px)]">
        <CardHeader title="ใช้กับทุกสินค้า" />
        <p className="px-5 py-4 text-sm text-muted">
          แสดงบนสินค้าทั้ง {total.toLocaleString('th-TH')} ตัว — ถ้าอยากเลือกเป็นรายสินค้า ให้เอาติ๊ก &quot;ใช้กับทุกสินค้า&quot; ออกแล้วบันทึกก่อน
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card id="stamp-products" className="scroll-mt-[calc(65px+var(--bar-h)+16px)]">
        <PanelHeader
          title={usedTitle}
          open={open === 'used'}
          showing={open === 'used' || closing === 'used'}
          onToggle={() => toggle('used')}
          controls="stamp-used-body"
          action={
            used.length + groupList.length < 2 ? undefined : isNew ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                className={DANGER}
                onClick={() => {
                  setPicked([]);
                  setPickedGroups([]);
                }}
              >
                ถอดทั้งหมด
              </Button>
            ) : (
              <form action={detachStampFromProducts}>
                <input type="hidden" name="stampId" value={stampId} />
                <ConfirmButton variant="danger" size="sm" className={DANGER} message={groupList.length ? `ถอดสติกเกอร์นี้ออกจากสินค้าทั้ง ${used.length} ตัว และ ${groupList.length} หมวดหมู่?` : `ถอดสติกเกอร์นี้ออกจากสินค้าทั้ง ${used.length} ตัว?`}>
                  ถอดทั้งหมด
                </ConfirmButton>
              </form>
            )
          }
        />
        <div id="stamp-used-body" hidden={open !== 'used' && closing !== 'used'}>
          {(open === 'used' || closing === 'used') && (
            <UsedList
              items={used}
              groups={groupList}
              removeGroup={(g) =>
                isNew ? (
                  <Button type="button" variant="danger" size="sm" className={DANGER} onClick={() => removeGroupLocal(g.key)}>
                    ถอด
                  </Button>
                ) : (
                  <form action={setStampGroup.bind(null, stampId, g.key, false)}>
                    <DetachButton />
                  </form>
                )
              }
              remove={(p) =>
                isNew ? (
                  <Button type="button" variant="danger" size="sm" className={DANGER} onClick={() => setPicked((cur) => cur.filter((x) => x.id !== p.id))}>
                    ถอด
                  </Button>
                ) : (
                  <form action={detachStampFromProducts}>
                    <input type="hidden" name="stampId" value={stampId} />
                    <input type="hidden" name="productId" value={p.id} />
                    <DetachButton />
                  </form>
                )
              }
            />
          )}
        </div>
      </Card>
      <Card id="stamp-add" className="scroll-mt-[calc(65px+var(--bar-h)+16px)]">
        <PanelHeader
          title="เพิ่มสินค้า"
          open={open === 'add'}
          showing={open === 'add' || closing === 'add'}
          busy={busy}
          onToggle={() => toggle('add')}
          controls="stamp-add-body"
          action={
            bound ? undefined : !filtered || wholeGroup || matchCount > 0 ? (
              <Button type="button" variant="ok" size="sm" disabled={addingAll} onClick={addAll}>
                {addingAll ? 'กำลังเพิ่ม…' : 'เพิ่มทั้งหมด'}
              </Button>
            ) : undefined
          }
        />
        {note && (
          <p role="status" className="border-b border-line bg-brand-soft/50 px-5 py-2 text-sm text-ink">
            {note}
          </p>
        )}
        <div id="stamp-add-body" hidden={open !== 'add' && closing !== 'add'}>
          {(open === 'add' || closing === 'add') && addInitial && <AddList initial={addInitial} categories={categories} filter={filter} setFilter={setFilter} reload={reload} onTotal={setMatchCount} search={search} onAdd={onAdd} bound={bound} />}
        </div>
      </Card>
      {/* หน้าเพิ่ม: ส่งตัวที่เลือกไปกับฟอร์มสติกเกอร์ (การ์ดนี้อยู่นอก <form>) */}
      {isNew && picked.map((p) => <input key={p.id} type="hidden" name="productIds" value={p.id} form={formId} />)}
      {isNew && pickedGroups.map((g) => <input key={g} type="hidden" name="groups" value={g} form={formId} />)}
    </>
  );
}
