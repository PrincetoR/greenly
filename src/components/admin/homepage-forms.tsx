'use client';

import { useActionState, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { saveFallback, savePopup, saveSlide } from '@/lib/actions/homepage';
import type { FormState } from '@/lib/validation/common';
import type { HeroFallback, HeroSlide, HomePopup } from '@/lib/types';
import { Button, buttonStyles } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { ImageUploader } from '@/components/admin/image-uploader';
import { FocusPicker, SLIDE_SIZE_GUIDE } from '@/components/admin/focus-picker';
import { AD_DRAFT_KEY, parseAdDraft, type AdDraft } from '@/lib/ad-draft';

/** มาจาก "ใช้ภาพนี้เป็นโฆษณา" ในหน้าออกแบบ — ยกเลิกแล้วกลับไปออกแบบต่อ */
const DESIGN_HREF = '/admin/assistant?task=advertisement';

/** ฟอร์มสไลด์ (เพิ่ม/แก้ไข) — key ที่ผู้เรียกเปลี่ยนตาม id เพื่อรีเซ็ต state ตอนสลับรายการ */
export function SlideForm({ slide, slot, cancelHref, draft }: { slide?: HeroSlide; slot: 'main' | 'side'; cancelHref: string; draft?: AdDraft | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSlide, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const initialImage = slide?.image ?? v.image ?? draft?.image;
  const [images, setImages] = useState<string[]>(initialImage ? [initialImage] : []);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {slide && <input type="hidden" name="id" value={slide.id} />}
      {/* ตำแหน่งมาจากช่อง "ชนิด" ของตัวแก้ไขรวม */}
      <input type="hidden" name="slot" value={slot} />
      <div className="sm:col-span-2">
        <p className="text-sm font-medium">
          <span className="mr-0.5 text-danger-ink">*</span>รูปแบนเนอร์
        </p>
        {/* ข้อความ/กราฟิกอยู่ในรูปเลย ไม่มีช่องหัวข้อ/ข้อความรอง (พี่ต่อ 2026-12-11) · บอกสัดส่วนทุกช่องที่รูปไปแสดง */}
        <p className="text-xs text-muted">{SLIDE_SIZE_GUIDE[slot]}</p>
        <div className="mt-2">
          <ImageUploader initial={initialImage ? [initialImage] : []} max={1} name="image" onChange={setImages} />
        </div>
        {errors.image && <p className="mt-1 text-xs text-danger-ink">{errors.image}</p>}
      </div>
      <div className="sm:col-span-2">
        <p className="mb-2 text-sm font-medium">ส่วนที่แสดงในแต่ละจอ</p>
        {/* key ตามชนิด: สลับใหญ่/เล็ก กรอบตัวอย่างเปลี่ยนสัดส่วน */}
        <FocusPicker key={slot} image={images[0] ?? null} slot={slot} focus={slide?.focus ?? draft?.focus} focusMobile={slide?.focusMobile} />
      </div>
      <Field label="คลิกภาพแล้วไปที่" htmlFor="slide-href" error={errors.href} hint="คลิกได้ทั้งภาพ ไม่มีปุ่ม · เช่น /promotions · /products/category/… · /product/… · https://… (ว่าง = คลิกไม่ได้)" className="sm:col-span-2">
        <input id="slide-href" name="href" defaultValue={v.href ?? slide?.href ?? ''} placeholder="/promotions" />
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="active" defaultChecked={state.values ? v.active === 'on' : (slide?.active ?? true)} className="size-4" />
        แสดงบนหน้าแรก
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'กำลังบันทึก…' : slide ? 'บันทึกสไลด์' : 'เพิ่มสไลด์'}
        </Button>
        <Link href={draft ? DESIGN_HREF : cancelHref} className={buttonStyles({ variant: 'secondary' })}>
          ยกเลิก
        </Link>
      </div>
    </form>
  );
}

/**
 * ภาพค่าเริ่มต้น (ลำดับ 0 — พี่ต่อ 2026-12-11): ขึ้นเต็มแถวเมื่อไม่มีสไลด์ใหญ่ที่เปิดอยู่ · ไม่ใช่โฆษณา
 * ไม่มีช่องเปิด/ปิด ไม่มีปุ่มลบ · ลบรูปออกแล้วบันทึก = กลับไปใช้รูปตั้งต้นของระบบ
 */
export function FallbackForm({ fallback, cancelHref, draft }: { fallback: HeroFallback; cancelHref: string; draft?: AdDraft | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveFallback, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const first = draft?.image ?? fallback.image;
  const [images, setImages] = useState<string[]>([first]);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <p className="text-sm font-medium">รูปค่าเริ่มต้น</p>
        <p className="text-xs text-muted">{SLIDE_SIZE_GUIDE.default} · ลบรูปออกแล้วบันทึก = กลับไปใช้รูปตั้งต้นของระบบ</p>
        <div className="mt-2">
          <ImageUploader initial={[first]} max={1} name="image" onChange={setImages} />
        </div>
        {errors.image && <p className="mt-1 text-xs text-danger-ink">{errors.image}</p>}
      </div>
      <div className="sm:col-span-2">
        <p className="mb-2 text-sm font-medium">ส่วนที่แสดงในแต่ละจอ</p>
        <FocusPicker image={images[0] ?? null} slot="default" focus={draft ? undefined : fallback.focus} focusMobile={draft ? undefined : fallback.focusMobile} />
      </div>
      <Field label="คลิกภาพแล้วไปที่" htmlFor="fallback-href" error={errors.href} hint="เช่น /products · ว่าง = คลิกไม่ได้" className="sm:col-span-2">
        <input id="fallback-href" name="href" defaultValue={v.href ?? fallback.href} placeholder="/products" />
      </Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'กำลังบันทึก…' : 'บันทึกค่าเริ่มต้น'}
        </Button>
        <Link href={draft ? DESIGN_HREF : cancelHref} className={buttonStyles({ variant: 'secondary' })}>
          ยกเลิก
        </Link>
      </div>
    </form>
  );
}

const WIDTHS = [
  { value: 360, label: 'เล็ก 360' },
  { value: 480, label: 'กลาง 480' },
  { value: 640, label: 'ใหญ่ 640' },
  { value: 800, label: 'กว้าง 800' },
  { value: 960, label: 'กว้างมาก 960' },
];

export function PopupForm({ popup, cancelHref, draft }: { popup: HomePopup; cancelHref: string; draft?: AdDraft | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePopup, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const width = Number(v.width ?? popup.width);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
        <input type="checkbox" name="enabled" defaultChecked={state.values ? v.enabled === 'on' : draft ? true : popup.enabled} className="size-4" />
        เปิดป๊อปอัปตอนเข้าหน้าแรก
      </label>
      <div className="sm:col-span-2">
        <p className="text-sm font-medium">
          <span className="mr-0.5 text-danger-ink">*</span>รูปป๊อปอัป
        </p>
        <p className="text-xs text-muted">ข้อความอยู่ในรูปเลย · แสดงเต็มภาพไม่ครอป กว้างตามช่องความกว้างด้านล่าง · แนะนำ 1600×600 (8:3) หรือสัดส่วนไหนก็ได้</p>
        <div className="mt-2">
          <ImageUploader initial={draft ? [draft.image] : popup.image ? [popup.image] : v.image ? [v.image] : []} max={1} name="image" />
        </div>
        {errors.image && <p className="mt-1 text-xs text-danger-ink">{errors.image}</p>}
      </div>
      {/* อิสระ = PNG พื้นโปร่ง แสดงลอยบนหน้าเว็บ ไม่มีกรอบขาว/เงาการ์ด สินค้า/ป้ายล้นขอบได้ (พี่ต่อ 2026-12-14) */}
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="free" defaultChecked={state.values ? v.free === 'on' : (draft?.free ?? popup.free ?? false)} className="size-4" />
        รูปทรงอิสระ (PNG พื้นโปร่ง ไม่มีกรอบ)
      </label>
      <Field label="คลิกรูปแล้วไปที่" htmlFor="popup-href" error={errors.href} hint="คลิกได้ทั้งป๊อปอัป ไม่มีปุ่ม · ว่าง = แค่แสดง (ปิดด้วยกากบาท)">
        <input id="popup-href" name="href" defaultValue={v.href ?? popup.href} placeholder="/promotions" />
      </Field>
      <Field label="ความกว้าง (px)" htmlFor="popup-width" error={errors.width} hint="จอเล็กกว่านี้จะย่อให้พอดีเอง · พิมพ์เองได้ 280–1200">
        <div className="flex gap-2">
          <Select
            aria-label="ความกว้างสำเร็จรูป"
            defaultValue={WIDTHS.some((w) => w.value === width) ? String(width) : ''}
            onChange={(val) => {
              const el = document.getElementById('popup-width') as HTMLInputElement | null;
              if (el && val) el.value = val;
            }}
            className="w-40 shrink-0"
            options={[{ value: '', label: 'กำหนดเอง' }, ...WIDTHS.map((w) => ({ value: String(w.value), label: w.label }))]}
          />
          <input id="popup-width" name="width" type="number" min={280} max={1200} step={10} defaultValue={width} className="min-w-0 flex-1" />
        </div>
      </Field>
      <Field label="แสดงบ่อยแค่ไหน" htmlFor="popup-frequency" error={errors.frequency}>
        <Select
          id="popup-frequency"
          name="frequency"
          defaultValue={v.frequency ?? popup.frequency}
          options={[
            { value: 'once', label: 'ครั้งเดียว (จนกว่าจะแก้ป๊อปอัป)' },
            { value: 'daily', label: 'วันละครั้ง' },
            { value: 'always', label: 'ทุกครั้งที่เปิดหน้าแรก' },
          ]}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'กำลังบันทึก…' : 'บันทึกป๊อปอัป'}
        </Button>
        <Link href={draft ? DESIGN_HREF : cancelHref} className={buttonStyles({ variant: 'secondary' })}>
          ยกเลิก
        </Link>
        <a href="/?popup=1" target="_blank" rel="noreferrer" className={buttonStyles({ variant: 'secondary' })}>
          ดูตัวอย่างบนหน้าแรก
        </a>
        <p className="text-xs text-muted">บันทึกแล้วลูกค้าที่เคยปิดจะเห็นป๊อปอัปใหม่อีกครั้ง</p>
      </div>
    </form>
  );
}

export type EditorKind = 'main' | 'side' | 'popup' | 'default';

/** ค่าเริ่มต้นไม่อยู่ในรายการนี้ — รายการอื่นเลือกเป็นชนิดนี้ไม่ได้ (พี่ต่อ 2026-12-11) */
const KINDS: { value: EditorKind; label: string }[] = [
  { value: 'main', label: 'สไลด์ใหญ่ด้านซ้าย (เลื่อน)' },
  { value: 'side', label: 'ภาพเล็กด้านขวา' },
  { value: 'popup', label: 'ป๊อปอัปตอนเข้าเว็บ' },
];

/**
 * ตัวเพิ่ม/แก้ไขอันเดียวของหน้าแรก (พี่ต่อสั่ง 2026-12-09: รวมฟอร์มเพิ่มสไลด์กับป๊อปอัป) — เลือกชนิดแล้วฟอร์มเปลี่ยนตาม
 * แก้ไขสไลด์ = สลับได้เฉพาะใหญ่/เล็ก · แก้ไขป๊อปอัป = ชนิดคงที่ · สลับระหว่างสไลด์ใหญ่/เล็กไม่ล้างสิ่งที่กรอกไว้
 */
export function HomepageEditor(props: { kind: EditorKind; slide?: HeroSlide; popup: HomePopup; fallback: HeroFallback; editingPopup?: boolean; cancelHref: string; draft?: boolean }) {
  // ?draft=1 = มาจากหน้าออกแบบ: รูป (data URL) อยู่ใน sessionStorage อ่านได้หลัง hydrate → key เปลี่ยน ฟอร์มเริ่มใหม่ด้วยรูปร่าง
  const raw = useSyncExternalStore(noSubscribe, () => (props.draft && !props.slide ? sessionStorage.getItem(AD_DRAFT_KEY) : null), () => null);
  const draft = useMemo(() => parseAdDraft(raw), [raw]);
  return <EditorBody key={draft ? 'draft' : 'form'} {...props} draft={draft} />;
}

const noSubscribe = () => () => {};

function EditorBody({ kind: initial, slide, popup, fallback, editingPopup, cancelHref, draft }: { kind: EditorKind; slide?: HeroSlide; popup: HomePopup; fallback: HeroFallback; editingPopup?: boolean; cancelHref: string; draft: AdDraft | null }) {
  const [kind, setKind] = useState<EditorKind>(initial);
  if (initial === 'default') {
    // ชนิดคงที่ เปลี่ยนไม่ได้
    return (
      <div className="grid gap-4">
        <Field label="ชนิด" htmlFor="home-kind" hint="แสดงเต็มแถวเมื่อไม่มีสไลด์ใหญ่ที่เปิดอยู่ · มีสไลด์ใหญ่ = ไม่แสดง · ลบ/ปิดไม่ได้">
          <Select id="home-kind" value="default" options={[{ value: 'default', label: 'ค่าเริ่มต้น' }]} disabled />
        </Field>
        <FallbackForm fallback={fallback} cancelHref={cancelHref} draft={draft} />
      </div>
    );
  }
  const options = slide ? KINDS.filter((k) => k.value !== 'popup') : editingPopup ? KINDS.filter((k) => k.value === 'popup') : KINDS;
  return (
    <div className="grid gap-4">
      <Field
        label="ชนิด"
        htmlFor="home-kind"
        hint={kind === 'popup' ? 'ป๊อปอัปมีได้ใบเดียว — บันทึกจะแทนของเดิม' : 'ภาพขวา: 1 ภาพ = เต็มคอลัมน์ · 2 ภาพ = นิ่ง · เกิน 2 = เลื่อนขึ้นวน · ไม่มี = สไลด์เต็มแถว'}
      >
        <Select id="home-kind" value={kind} onChange={(v) => setKind(v as EditorKind)} options={options} disabled={options.length === 1} />
      </Field>
      {kind === 'popup' ? <PopupForm popup={popup} cancelHref={cancelHref} draft={draft} /> : <SlideForm slide={slide} slot={kind === 'side' ? 'side' : 'main'} cancelHref={cancelHref} draft={draft} />}
    </div>
  );
}
