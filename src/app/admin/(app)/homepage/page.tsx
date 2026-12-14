import Link from 'next/link';
import { GripVertical, ImageIcon, Plus } from 'lucide-react';
import { requirePermission } from '@/lib/auth/session';
import { getHomepage } from '@/lib/db/homepage';
import { deleteSlide, reorderSlides, updateAutoplay } from '@/lib/actions/homepage';
import { DragHandle, SortNumber, Sortable } from '@/components/admin/sortable';
import { HomepageEditor, type EditorKind } from '@/components/admin/homepage-forms';
import { FilterChip } from '@/components/admin/filter-chip';
import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { StickyMeasure } from '@/components/admin/sticky-measure';
import { ProductImage } from '@/components/product-image';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, Td, Th } from '@/components/ui/table';
import { Alert } from '@/components/ui/alert';
import { Button, buttonStyles } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { ACTIONS_BOX, ACTIONS_TD, ACTIONS_TH, STATUS_BOX, STATUS_TD, STATUS_TH } from '@/components/admin/table-cols';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTime } from '@/lib/datetime';

export const metadata = { title: 'โฆษณา' };

const SAVED: Record<string, string> = { default: 'บันทึกค่าเริ่มต้นแล้ว', slide: 'บันทึกสไลด์แล้ว', deleted: 'ลบสไลด์แล้ว', autoplay: 'บันทึกเวลาเลื่อนสไลด์แล้ว', popup: 'บันทึกป๊อปอัปแล้ว' };
const FREQ = { once: 'ครั้งเดียว', daily: 'วันละครั้ง', always: 'ทุกครั้ง' } as const;
type Filter = 'default' | 'main' | 'side' | 'popup';

/**
 * หน้าแรก = สไลด์ใหญ่ + ภาพเล็กขวา + ป๊อปอัปตอนเข้าเว็บ — ทั้งหมดมีผลทันทีที่บันทึก
 * แถวบนสุดติดใต้ header: ชิปกรองชนิด (ทั้งหมดเป็นค่าเริ่มต้น) + ปุ่มเพิ่ม · เพิ่ม/แก้ไขใช้ตัวแก้ไขอันเดียว (เลือกชนิดในฟอร์ม)
 */
export default async function HomepageAdminPage({ searchParams }: PageProps<'/admin/homepage'>) {
  await requirePermission('settings.manage');
  const sp = await searchParams;
  const home = await getHomepage();
  const filter: Filter | undefined = sp.type === 'default' || sp.type === 'main' || sp.type === 'side' || sp.type === 'popup' ? sp.type : undefined;
  const qs = (extra = '') => `/admin/homepage${filter || extra ? `?${[filter && `type=${filter}`, extra].filter(Boolean).join('&')}` : ''}`;

  const slides = home.slides.filter((s) => !filter || s.slot === filter);
  const showPopup = !filter || filter === 'popup';
  const showDefault = !filter || filter === 'default';
  // ค่าเริ่มต้นขึ้นหน้าแรกเมื่อไม่มีสไลด์ใหญ่ที่เปิดอยู่ (เงื่อนไขเดียวกับหน้าแรก)
  const fallbackLive = !home.slides.some((s) => s.active && s.slot === 'main');
  const count = { main: home.slides.filter((s) => s.slot === 'main').length, side: home.slides.filter((s) => s.slot === 'side').length };

  // ตัวแก้ไขเปิดเมื่อมี ?new=<ชนิด> หรือ ?edit=<id สไลด์ | popup>
  const editId = typeof sp.edit === 'string' ? sp.edit : undefined;
  const editingSlide = editId && editId !== 'popup' && editId !== 'default' ? home.slides.find((s) => s.id === editId) : undefined;
  const editingPopup = editId === 'popup';
  const editingDefault = editId === 'default';
  const newKind = sp.new === 'main' || sp.new === 'side' || sp.new === 'popup' ? (sp.new as EditorKind) : undefined;
  const editorKind: EditorKind | undefined = editingDefault ? 'default' : editingPopup ? 'popup' : editingSlide ? editingSlide.slot : newKind;
  // ค่าเริ่มต้นมีอันเดียว เพิ่มไม่ได้ — กดเพิ่มตอนกรองค่าเริ่มต้นอยู่ = สไลด์ใหญ่
  const addKind: EditorKind = !filter || filter === 'default' ? 'main' : filter;
  const editorKey = `${editId ?? `new-${newKind}`}`;

  return (
    <div>
      <h1 className="sr-only">โฆษณา</h1>
      {/* ไม่มีหัวข้อข้อความ · ชิป + ปุ่มเพิ่มอยู่แถวเดียว ติดใต้ header ตอนเลื่อน (พี่ต่อสั่ง 2026-12-09) */}
      <div className={`flex flex-wrap items-center gap-3 md:flex-nowrap ${STICKY_BAR}`}>
        <StickyMeasure />
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <FilterChip href="/admin/homepage" active={!filter}>
            ทั้งหมด ({home.slides.length + 2})
          </FilterChip>
          <FilterChip href="/admin/homepage?type=default" active={filter === 'default'}>
            ค่าเริ่มต้น (1)
          </FilterChip>
          <FilterChip href="/admin/homepage?type=main" active={filter === 'main'}>
            สไลด์ใหญ่ ({count.main})
          </FilterChip>
          <FilterChip href="/admin/homepage?type=side" active={filter === 'side'}>
            ภาพขวา ({count.side})
          </FilterChip>
          <FilterChip href="/admin/homepage?type=popup" active={filter === 'popup'}>
            ป๊อปอัป (1)
          </FilterChip>
        </div>
        {/* กว้างเท่าปุ่มเพิ่มหน้าหมวดหมู่/สติกเกอร์/โฆษณา/โปรโมชัน (8.75rem = "สร้างโปรโมชัน" ที่ยาวสุด) สลับหน้าแล้วปุ่มไม่ขยับ — พี่ต่อ 2026-12-13 */}
        <Link href={`${qs(`new=${addKind}`)}#home-editor`} className={buttonStyles({ className: 'sm:min-w-[8.75rem] sm:justify-start' })}>
          <Plus className="size-4" aria-hidden />
          สร้างโฆษณา
        </Link>
      </div>
      {typeof sp.saved === 'string' && SAVED[sp.saved] && (
        <Alert tone="ok" className="mb-3">
          {SAVED[sp.saved]}
        </Alert>
      )}

      <div className="flex flex-col gap-3">
        {/*
         * ตารางจริงแบบหน้าสติกเกอร์/หมวดหมู่ (พี่ต่อ 2026-12-11: เอาตั้งค่าออกจากหัวตาราง ใส่หัวคอลัมน์ · ป้ายอยู่กลางคอลัมน์)
         * ลำดับ 0 = ค่าเริ่มต้น (ลาก/ลบไม่ได้) · ถัดมาสไลด์/ภาพขวาที่ลากจัดลำดับได้ · ป๊อปอัปท้ายสุด (มีใบเดียว ไม่มีลำดับ)
         */}
        {slides.length === 0 && !showPopup && !showDefault ? (
          <EmptyState icon={<ImageIcon />} title="ยังไม่มีรายการ" description="กด เพิ่ม ด้านบนเพื่อสร้างรายการแรก" />
        ) : (
          // มือถือ: ตารางกว้างขั้นต่ำแล้วเลื่อนข้างในกล่อง (ไม่งั้นช่องโฆษณาถูกบีบจนป้ายชนิดทับรูป) · md+ พอดีการ์ด
          <Table stickyHead className="min-w-[38rem] md:min-w-0">
            <thead>
              <tr>
                <Th className="w-px pr-0 pl-2 lg:pl-3" />
                <Th className="w-px px-1.5! text-right! lg:px-3!">ลำดับ</Th>
                <Th className="w-full pl-6">โฆษณา</Th>
                {/* ชนิดแยกคอลัมน์ตั้งแต่ lg · จอแคบกว่านั้นป้ายอยู่ใต้ลิงก์ (ตารางต้องพอดีการ์ด — หัวตารางติดจอเลื่อนข้างไม่ได้) */}
                <Th className="hidden w-px text-center! lg:table-cell lg:pl-10">
                  <span className="inline-block w-24">ชนิด</span>
                </Th>
                <Th className={STATUS_TH}>
                  <span className={STATUS_BOX}>สถานะ</span>
                </Th>
                <Th className={ACTIONS_TH}>
                <span className={ACTIONS_BOX}>จัดการ</span>
              </Th>
              </tr>
            </thead>
            <Sortable
                as="tbody"
                onReorder={reorderSlides}
                items={slides.map((s) => ({
                  id: s.id,
                  node: (
                    <tr data-sort-row={s.id} className="hover:bg-surface-alt/50">
                      <Td className="py-1.5 pr-0 pl-2 lg:pl-3">
                        <DragHandle id={s.id} label={s.slot === 'side' ? 'ภาพขวา' : 'สไลด์'} number={false} />
                      </Td>
                      <Td className="px-1.5! text-right lg:px-3!">
                        <SortNumber id={s.id} />
                      </Td>
                      <Td className="max-w-0 pl-6">
                        <AdCell image={s.image} href={s.href} kind={<Badge tone={s.slot === 'side' ? 'danger' : 'ok'}>{s.slot === 'side' ? 'ภาพเล็ก' : 'สไลด์ใหญ่'}</Badge>} />
                      </Td>
                      <Td className="hidden text-center lg:table-cell lg:pl-10">
                        <span className="inline-block w-24">
                          <Badge tone={s.slot === 'side' ? 'danger' : 'ok'}>{s.slot === 'side' ? 'ภาพเล็ก' : 'สไลด์ใหญ่'}</Badge>
                        </span>
                      </Td>
                      <Td className={STATUS_TD}>
                        <span className={STATUS_BOX}>{s.active ? <Badge tone="ok">แสดง</Badge> : <Badge>ซ่อน</Badge>}</span>
                      </Td>
                      <Td className={ACTIONS_TD}>
                        <div className={ACTIONS_BOX}>
                          <RowActions editHref={`${qs(`edit=${s.id}`)}#home-editor`} deleteId={s.id} />
                        </div>
                      </Td>
                    </tr>
                  ),
                }))}
                header={showDefault ? (
<tr className="hover:bg-surface-alt/50">
                  <Td className="py-1.5 pr-0 pl-2 lg:pl-3">
                    {/* หน้าตาเดียวกับด้ามลากของแถวอื่น แต่จางและลากไม่ได้ */}
                    <span className="flex h-9 cursor-not-allowed items-center px-1.5 text-muted" title="ลำดับ 0 — อยู่บนสุดเสมอ ลากไม่ได้">
                      <GripVertical className="size-4 opacity-40" aria-hidden />
                    </span>
                  </Td>
                  <Td className="px-1.5! text-right lg:px-3!">
                    <span className="text-sm font-medium text-muted tabular-nums">0</span>
                  </Td>
                  <Td className="max-w-0 pl-6">
                    <AdCell image={home.fallback.image} href={home.fallback.href} kind={<Badge tone="brand">ค่าเริ่มต้น</Badge>} />
                  </Td>
                  <Td className="hidden text-center lg:table-cell lg:pl-10">
                    <span className="inline-block w-24">
                      <Badge tone="brand">ค่าเริ่มต้น</Badge>
                    </span>
                  </Td>
                  <Td className={STATUS_TD}>
                    {/* แสดง = ตอนนี้ขึ้นหน้าแรกจริง (ไม่มีสไลด์ใหญ่ที่เปิดอยู่) */}
                    <span className={STATUS_BOX}>{fallbackLive ? <Badge tone="ok">แสดง</Badge> : <Badge title="มีสไลด์ใหญ่ที่เปิดอยู่ ค่าเริ่มต้นจึงไม่แสดง">ซ่อน</Badge>}</span>
                  </Td>
                  <Td className={ACTIONS_TD}>
                    <div className={ACTIONS_BOX}>
                      <RowActions editHref={`${qs('edit=default')}#home-editor`} lockedTitle="ค่าเริ่มต้นลบไม่ได้" />
                    </div>
                  </Td>
                </tr>
                ) : null}
                footer={showPopup ? (
<tr className="hover:bg-surface-alt/50">
                  <Td className="pr-0 pl-2 lg:pl-3" />
                  <Td className="px-1.5! text-right lg:px-3!">
                    <span className="text-sm text-muted">–</span>
                  </Td>
                  <Td className="max-w-0 pl-6">
                    <AdCell image={home.popup.image} href={home.popup.href} kind={<Badge tone="warn">ป๊อปอัป</Badge>} note={`กว้าง ${home.popup.width}px · ${FREQ[home.popup.frequency]}${home.popup.version ? ` · แก้ล่าสุด ${formatDateTime(home.popup.version)}` : ''}`} />
                  </Td>
                  <Td className="hidden text-center lg:table-cell lg:pl-10">
                    <span className="inline-block w-24">
                      <Badge tone="warn">ป๊อปอัป</Badge>
                    </span>
                  </Td>
                  <Td className={STATUS_TD}>
                    <span className={STATUS_BOX}>{home.popup.enabled ? <Badge tone="ok">เปิด</Badge> : <Badge>ปิด</Badge>}</span>
                  </Td>
                  <Td className={ACTIONS_TD}>
                    <div className={ACTIONS_BOX}>
                      <RowActions editHref={`${qs('edit=popup')}#home-editor`} lockedTitle="ป๊อปอัปมีใบเดียว ลบไม่ได้ (ปิดได้ในหน้าแก้ไข)" />
                    </div>
                  </Td>
                </tr>
                ) : null}
              />
          </Table>
        )}

        {/* เวลาเลื่อนสไลด์ — ย้ายออกจากหัวตาราง (พี่ต่อ 2026-12-11) */}
        <Card>
          <form action={updateAutoplay} className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm">
            <label htmlFor="autoplaySeconds" className="whitespace-nowrap text-muted">
              เลื่อนสไลด์ทุก
            </label>
            <input id="autoplaySeconds" name="autoplaySeconds" type="number" min={0} max={60} defaultValue={home.autoplaySeconds} className="h-9! w-20!" />
            <span className="text-muted">วินาที (0 = ไม่เลื่อนเอง)</span>
            <Button type="submit" variant="secondary" size="sm">
              บันทึก
            </Button>
            <Link href="/" target="_blank" className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'ml-auto' })}>
              เปิดหน้าแรก
            </Link>
          </form>
        </Card>

        {editorKind && (editingDefault || editingPopup || editingSlide || newKind) && (
          /* #home-editor: กดเพิ่ม/แก้ไขแล้วเลื่อนการ์ดนี้ขึ้นมาให้ปรับเลย (scroll-mt เว้นใต้ header ที่ติดบนจอ) */
          <Card id="home-editor" className="scroll-mt-[calc(65px+var(--bar-h)+16px)]">
            <CardHeader title={editingDefault ? 'แก้ไขค่าเริ่มต้น' : editingPopup ? 'แก้ไขป๊อปอัป' : editingSlide ? (editingSlide.slot === 'side' ? 'แก้ไขภาพขวา' : 'แก้ไขสไลด์') : 'เพิ่มรายการใหม่'} />
            <div className="p-5">
              <HomepageEditor key={editorKey} kind={editorKind} slide={editingSlide} popup={home.popup} fallback={home.fallback} editingPopup={editingPopup} cancelHref={qs()} draft={sp.draft === '1'} />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

/** รูปย่อ + ปลายทางลิงก์ (ไม่มีหัวข้อแล้ว — ข้อความอยู่ในรูป) · บรรทัดเดียว ย่อ … */
function AdCell({ image, href, note, kind }: { image: string | null; href: string; note?: string; kind: React.ReactNode }) {
  return (
    <span className="flex items-center gap-3">
      {image ? (
        <ProductImage src={image} alt="" size="thumb" className="h-10 w-20 shrink-0 rounded-md aspect-auto!" />
      ) : (
        <span className="flex h-10 w-20 shrink-0 items-center justify-center rounded-md bg-surface-alt text-xs text-muted">ไม่มีรูป</span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-sm leading-6" title={href || undefined}>
          {href ? (
            <>
              คลิกไป <span className="font-mono">{href}</span>
            </>
          ) : (
            <span className="text-muted">ไม่มีลิงก์</span>
          )}
        </span>
        {note && <span className="block truncate text-xs text-muted">{note}</span>}
        <span className="mt-1 block lg:hidden">{kind}</span>
      </span>
    </span>
  );
}

/** แก้ไข + ลบ (แดงละมุนแบบตารางอื่น) · ไม่มี deleteId = ปุ่มลบกดไม่ได้ (ค่าเริ่มต้น/ป๊อปอัป) */
function RowActions({ editHref, deleteId, lockedTitle }: { editHref: string; deleteId?: string; lockedTitle?: string }) {
  const danger = 'border border-danger/50 text-danger!';
  return (
    <div className="flex gap-1">
      <Link href={editHref} className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
        แก้ไข
      </Link>
      {deleteId ? (
        <form action={deleteSlide}>
          <input type="hidden" name="id" value={deleteId} />
          <ConfirmButton variant="danger" size="sm" className={danger} message="ลบภาพนี้ออกจากหน้าแรก?">
            ลบ
          </ConfirmButton>
        </form>
      ) : (
        <span title={lockedTitle}>
          <Button type="button" variant="danger" size="sm" className={danger} disabled aria-label={`ลบ (${lockedTitle})`}>
            ลบ
          </Button>
        </span>
      )}
    </div>
  );
}
