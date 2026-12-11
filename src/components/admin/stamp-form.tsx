'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { saveStamp } from '@/lib/actions/stamps';
import { type FormState } from '@/lib/validation/common';
import type { Stamp, StampCorner } from '@/lib/types';
import { STAMP_CORNERS, STAMP_SIZES, isFullStamp, stampStyle } from '@/lib/stamps';
import { Button, buttonStyles } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { ImageUploader } from '@/components/admin/image-uploader';
import { cn } from '@/lib/cn';

/** เพิ่ม/แก้ไขสติกเกอร์ — มีตัวอย่างสด: ตราซ้อนบนรูปสินค้าจำลอง ตามมุม/ขนาดที่เลือก */
export function StampForm({ stamp }: { stamp?: Stamp }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveStamp, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const [image, setImage] = useState<string | null>(stamp?.image ?? null);
  const [corner, setCorner] = useState<StampCorner>((v.corner as StampCorner) ?? stamp?.corner ?? 'bottom-right');
  const [size, setSize] = useState<number>(Number(v.size ?? stamp?.size ?? 14));
  const [applyAll, setApplyAll] = useState(state.values ? v.applyAll === 'on' : (stamp?.applyAll ?? false));

  return (
    <form id="stamp-form" action={action} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      {stamp && <input type="hidden" name="id" value={stamp.id} />}
      {/* ซ้าย = ข้อมูลตรา เรียงบนลงล่าง · ขวา = ตัวอย่าง + ตำแหน่ง (เลือกแล้วเห็นผลทันทีข้าง ๆ) — คำอธิบายเท่าที่จำเป็น พี่ต่อไม่ชอบรก */}
      <div className="flex flex-col gap-5">
        <Field label="ชื่อ" htmlFor="stamp-name" error={errors.name} required>
          <input id="stamp-name" name="name" defaultValue={v.name ?? stamp?.name ?? ''} aria-invalid={Boolean(errors.name)} required />
        </Field>

        {/* รูปตรา | ตำแหน่ง · แถวล่าง ขนาด (ลำดับจัดด้วยการลากในหน้ารายการ) */}
        <div className="grid grid-cols-2 items-start gap-4">
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-ink">
              รูปสติกเกอร์<span className="ml-0.5 text-danger-ink">*</span>
            </p>
            <ImageUploader initial={stamp?.image ? [stamp.image] : []} max={1} name="image" fit="contain" hint="PNG พื้นโปร่ง ไม่เกิน 5 MB" onChange={(imgs) => setImage(imgs[0] ?? null)} />
            {errors.image && <p className="text-xs text-danger-ink">{errors.image}</p>}
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium text-ink">ตำแหน่ง</legend>
            <input type="hidden" name="corner" value={corner} />
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="ตำแหน่งที่แสดง">
              {STAMP_CORNERS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={corner === c.value}
                  onClick={() => setCorner(c.value)}
                  className={cn('h-10 rounded-lg border text-sm transition-colors', corner === c.value ? 'border-aqua bg-sea text-white' : 'border-line text-muted hover:bg-surface-alt hover:text-ink')}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {errors.corner && <p className="text-xs text-danger-ink">{errors.corner}</p>}
          </fieldset>
        </div>

        {/* เต็มแถวกว้างเท่ารูปเสมอ ไม่มีขนาดให้เลือก (ยังส่งค่าเดิมไปกับฟอร์ม) */}
        {isFullStamp(corner) ? (
          <input type="hidden" name="size" value={size} />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <Field label="ขนาด" htmlFor="stamp-size" error={errors.size}>
              <Select id="stamp-size" name="size" value={String(size)} onChange={(val) => setSize(Number(val))} options={STAMP_SIZES.map((s) => ({ value: String(s.value), label: s.label }))} />
            </Field>
          </div>
        )}
      </div>

      <aside aria-label="ตัวอย่าง" className="flex flex-col gap-5 lg:col-start-2 lg:row-start-1 lg:sticky lg:top-[calc(65px+var(--bar-h)+16px)] lg:self-start">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-ink">ตัวอย่าง</p>
          <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-surface-alt">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="pointer-events-none absolute h-auto object-contain" style={stampStyle({ corner, size })} />
            ) : (
              <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-muted">อัปโหลดรูปสติกเกอร์เพื่อดูตัวอย่าง</p>
            )}
          </div>
        </div>
      </aside>
      {/* แถวท้ายเต็มความกว้าง: ซ้าย = ติ๊ก [เปิดใช้งาน] [ใช้กับทุกสินค้า] บรรทัดเดียว · ขวาสุด = [ยกเลิก] [บันทึก] (พี่ต่อ 2026-12-11) · มือถืออยู่ท้ายสุดหลังตัวอย่าง (ไม่ให้กดบันทึกก่อนเลือกตำแหน่ง) */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-line pt-5 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="active" defaultChecked={state.values ? v.active === 'on' : (stamp?.active ?? true)} className="size-4" />
            เปิดใช้งาน
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="applyAll" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} className="size-4" />
            ใช้กับทุกสินค้า
          </label>
        </div>
        <div className="ml-auto flex gap-2">
          <Link href="/admin/stamps" className={buttonStyles({ variant: 'secondary' })}>
            ยกเลิก
          </Link>
          <Button type="submit" disabled={pending}>
            {pending ? 'กำลังบันทึก…' : stamp ? 'บันทึกการแก้ไข' : 'เพิ่มสติกเกอร์'}
          </Button>
        </div>
      </div>
    </form>
  );
}
