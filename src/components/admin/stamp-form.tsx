'use client';

import { useActionState, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { parseStampDraft, STAMP_DRAFT_KEY, type StampDraft } from '@/components/admin/sticker-canvas';
import Link from 'next/link';
import { saveStamp } from '@/lib/actions/stamps';
import { type FormState } from '@/lib/validation/common';
import type { Stamp, StampCorner, StickerDesign } from '@/lib/types';
import { isStickerStyle, STICKER_STYLES } from '@/lib/sticker-styles';
import { stickerArt } from '@/lib/sticker-art';
import type { ThemeColors } from '@/lib/theme';
import { StickerSvg } from '@/components/sticker-svg';
import { STAMP_CORNERS, STAMP_IMAGE_SIZES, STAMP_SIZES, isFullStamp, stampStyle } from '@/lib/stamps';
import { Button, buttonStyles } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { ImageUploader } from '@/components/admin/image-uploader';
import { cn } from '@/lib/cn';
import { ProductImage } from '@/components/product-image';

/** เพิ่ม/แก้ไขสติกเกอร์ — มีตัวอย่างสด: ตราซ้อนบนรูปสินค้าจำลอง ตามมุม/ขนาด/ชิดขอบที่เลือก */
const noSubscribe = () => () => {};

/**
 * `draft` = มาจากหน้าออกแบบ: เติมชื่อ/แบบ/ตำแหน่งจากร่าง (ยังไม่บันทึกจนกดบันทึก) · ยกเลิกกลับหน้าออกแบบ
 * ร่างอยู่ใน sessionStorage อ่านได้หลัง hydrate → key เปลี่ยน ฟอร์มเริ่มใหม่ด้วยค่าจากร่าง
 * หน้าแก้ไขรับเฉพาะร่างที่ทำให้สติกเกอร์ตัวนี้ (`stampId`) · หน้าเพิ่มรับเฉพาะร่างที่ไม่ผูกตัวไหน
 */
export function StampForm(props: { stamp?: Stamp; sampleImage?: string | null; draft?: boolean; theme: ThemeColors }) {
  const raw = useSyncExternalStore(noSubscribe, () => (props.draft ? sessionStorage.getItem(STAMP_DRAFT_KEY) : null), () => null);
  const fromDraft = useMemo(() => {
    const d = parseStampDraft(raw);
    return d && (d.stampId ?? null) === (props.stamp?.id ?? null) ? d : null;
  }, [raw, props.stamp?.id]);
  return <StampFormBody key={fromDraft ? 'draft' : 'form'} {...props} fromDraft={fromDraft} />;
}

function StampFormBody({ stamp, sampleImage, draft = false, fromDraft, theme }: { stamp?: Stamp; sampleImage?: string | null; draft?: boolean; fromDraft: StampDraft | null; theme: ThemeColors }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveStamp, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const [image, setImage] = useState<string | null>(stamp?.image ?? fromDraft?.image ?? null);
  const [corner, setCorner] = useState<StampCorner>((v.corner as StampCorner) ?? fromDraft?.corner ?? stamp?.corner ?? 'bottom-right');
  const [size, setSize] = useState<number>(Number(v.size ?? fromDraft?.size ?? stamp?.size ?? 14));
  const [applyAll, setApplyAll] = useState(state.values ? v.applyAll === 'on' : (stamp?.applyAll ?? false));
  // สติกเกอร์ที่ออกแบบในระบบ (วาดสดตามสีเว็บ) — รูปทรง/ข้อความ/โทนสีตั้งที่หน้าออกแบบที่เดียว ฟอร์มนี้แค่แสดง+ส่งต่อ (พี่ต่อ 2026-12-14)
  const design: StickerDesign | null = state.values
    ? v.kind === 'design' && isStickerStyle(v.designStyle ?? '') ? { style: v.designStyle as StickerDesign['style'], text: v.designText ?? '', tone: v.designTone ?? '' } : null
    : (fromDraft?.design ?? stamp?.design ?? null);
  const designed = Boolean(design);
  const spec = design ? STICKER_STYLES[design.style] : null;
  // ตัวอย่างอันดับ = 1 (ของจริงได้อันดับของสินค้าแต่ละตัว)
  const art = design ? stickerArt(design, theme, 1) : null;
  const designHref = stamp ? `/admin/assistant?task=sticker&stamp=${stamp.id}` : '/admin/assistant?task=sticker';
  const full = design ? design.style === 'strip' : isFullStamp(corner);
  // ตัวอย่าง 4:3 เท่ารูปบนการ์ดสินค้าเสมอ · จอ xl สูงพอดีถึงขอบล่างคอลัมน์ซ้าย (dropdown ขนาด) → กว้างขยายไปทางซ้ายเอง (พี่ต่อ 2026-12-12)
  // จอ lg (1024–1279) คงกว้าง 300 — ขยายแล้วคอลัมน์ตำแหน่งแคบจนปุ่ม 4 ช่องอ่านไม่ออก
  // ความสูงของคอลัมน์ซ้ายขึ้นกับฟอนต์/ข้อความ error/ช่องขนาดที่ซ่อนตอนเลือกแถบ จึงวัดจริงแทนเลขตายตัว
  const leftRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewH, setPreviewH] = useState<number | null>(null);
  useLayoutEffect(() => {
    const left = leftRef.current;
    const preview = previewRef.current;
    if (!left || !preview) return;
    const mq = window.matchMedia('(min-width: 80rem)');
    const update = () => setPreviewH(mq.matches ? Math.max(0, left.getBoundingClientRect().bottom - preview.getBoundingClientRect().top) : null);
    const ro = new ResizeObserver(update);
    ro.observe(left);
    mq.addEventListener('change', update);
    update();
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', update);
    };
  }, []);

  return (
    <form id="stamp-form" action={action} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
      {stamp && <input type="hidden" name="id" value={stamp.id} />}
      {/* ซ้าย = ข้อมูลตรา เรียงบนลงล่าง · ขวา = ตัวอย่าง + ตำแหน่ง (เลือกแล้วเห็นผลทันทีข้าง ๆ) — คำอธิบายเท่าที่จำเป็น พี่ต่อไม่ชอบรก */}
      <div ref={leftRef} className="flex flex-col gap-5">
        <Field label="ชื่อ" htmlFor="stamp-name" error={errors.name} required>
          <input id="stamp-name" name="name" defaultValue={v.name ?? stamp?.name ?? fromDraft?.name ?? ''} aria-invalid={Boolean(errors.name)} required />
        </Field>

        {/* รูปตรา | [ตำแหน่ง → ขนาด] ต่อกันในคอลัมน์ขวา (พี่ต่อ 2026-12-12 · ลำดับจัดด้วยการลากในหน้ารายการ) · ออกแบบในระบบ = ภาพแบบในช่องเดียวกัน ไม่มีช่องตั้งค่าแบบ (อยู่หน้าออกแบบ) */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4">
          {design && art ? (
            // ช่องเดียวกับรูปอัปโหลด (กรอบ 8rem) — แก้แบบที่หน้าออกแบบ แล้วกลับมาบันทึกที่นี่
            <div className="flex w-32 flex-col gap-1.5">
              <p className="text-sm font-medium text-ink">รูปสติกเกอร์</p>
              <input type="hidden" name="kind" value="design" />
              <input type="hidden" name="designStyle" value={design.style} />
              <input type="hidden" name="designText" value={design.text} />
              <input type="hidden" name="designTone" value={design.tone} />
              <div className="grid size-32 place-items-center rounded-card border border-line bg-surface-alt p-3">
                <StickerSvg art={art} corner={corner} className="h-auto max-h-full w-full" />
              </div>
              <p className="mt-0.5 text-xs text-muted">ออกแบบในระบบ</p>
              <Link href={designHref} className="text-xs text-aqua-deep hover:underline">แก้แบบในหน้าออกแบบ</Link>
              {(errors.designStyle || errors.designText || errors.designTone) && <p className="text-xs text-danger-ink">{errors.designStyle ?? errors.designText ?? errors.designTone}</p>}
            </div>
          ) : (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-ink">
              <span className="mr-0.5 text-danger-ink">*</span>รูปสติกเกอร์
            </p>
            <ImageUploader initial={stamp?.image ? [stamp.image] : fromDraft ? [fromDraft.image] : []} max={1} name="image" fit="contain" kind="stamp" hint={
                <>
                  PNG พื้นโปร่ง
                  <br />
                  {/* มุม: ใหญ่สุด 30% ของแกลเลอรีหน้าสินค้า (~540px คอม · ~440px มือถือ จอ 3x) ≈ 400px จริง · แถบ: กว้างเต็มแกลเลอรีจอ 2x (สัดส่วนเท่าแถบตัวอย่าง 12.12) */}
                  {isFullStamp(corner) ? `แนะนำ ${STAMP_IMAGE_SIZES.strip.width} × ${STAMP_IMAGE_SIZES.strip.height} px` : `แนะนำกว้าง ${STAMP_IMAGE_SIZES.badge.width} px ขึ้นไป`}
                </>
              } onChange={(imgs) => setImage(imgs[0] ?? null)} />
            {errors.image && <p className="text-xs text-danger-ink">{errors.image}</p>}
          </div>
          )}
          <div className="flex flex-col gap-5">
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-medium text-ink">ตำแหน่ง</legend>
              <input type="hidden" name="corner" value={corner} />
              <div className="grid grid-cols-4 gap-1.5 xl:gap-2" role="radiogroup" aria-label="ตำแหน่งที่แสดง">
                {/* จอแคบกว่า xl ปุ่มเหลือ ~56px — ตัว 13px ให้ "กลางล่าง" อยู่บรรทัดเดียว · ออกแบบในระบบ: ตำแหน่งที่รูปทรงนั้นใช้ไม่ได้ปิดไว้ (ไม่ซ่อน ปุ่มอยู่ที่เดิม) */}
              {STAMP_CORNERS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={corner === c.value}
                    disabled={spec ? !spec.corners.includes(c.value) : false}
                    // ปิดใช้ = จางแค่ตัวหนังสือ เส้นขอบปุ่มคงเดิม (พี่ต่อ 2026-12-14)
                    onClick={() => setCorner(c.value)}
                    className={cn('h-10 rounded-lg border px-0.5 text-[13px] whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:text-muted/40 xl:text-sm', corner === c.value ? 'border-aqua bg-sea text-white' : 'border-line text-muted enabled:hover:bg-surface-alt enabled:hover:text-ink')}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              {errors.corner && <p className="text-xs text-danger-ink">{errors.corner}</p>}
            </fieldset>
            {/* แถบบน/ล่างกว้างเท่ารูปเสมอ ไม่มีขนาดให้เลือก (ยังส่งค่าเดิมไปกับฟอร์ม) · ออกแบบในระบบ = 3 ระดับของรูปทรงนั้น */}
            {full ? (
              <input type="hidden" name="size" value={size} />
            ) : (
              <Field label="ขนาด" htmlFor="stamp-size" error={errors.size}>
                <Select
                  id="stamp-size"
                  name="size"
                  value={String(size)}
                  onChange={(val) => setSize(Number(val))}
                  options={spec ? spec.sizes.map((n, i) => ({ value: String(n), label: ['เล็ก', 'กลาง', 'ใหญ่'][i] })) : STAMP_SIZES.map((s) => ({ value: String(s.value), label: s.label }))}
                />
              </Field>
            )}
          </div>
        </div>
      </div>

      <aside aria-label="ตัวอย่าง" className="flex flex-col gap-5 lg:col-start-2 lg:row-start-1 lg:self-start">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-ink">ตัวอย่าง</p>
          {/* เหมือนรูปบนการ์ดสินค้า: พื้นขาว + รูปสินค้าจริงแบบ contain แล้วสติกเกอร์ซ้อน (พี่ต่อ 2026-12-12) */}
          <div ref={previewRef} className="relative aspect-4/3 overflow-hidden rounded-card border border-line bg-surface lg:w-75" style={previewH ? { width: (previewH * 4) / 3, height: previewH } : undefined}>
            <ProductImage src={sampleImage} alt="" size="card" ratio="landscape" fit="contain" className="absolute inset-0 size-full" />
            {art ? (
              <StickerSvg art={art} corner={corner} className="pointer-events-none absolute h-auto" style={stampStyle({ corner, size })} />
            ) : designed ? null : image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="pointer-events-none absolute h-auto object-contain" style={stampStyle({ corner, size })} />
            ) : (
              <p className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full border border-line bg-surface/90 px-3 py-1 text-xs text-muted">อัปโหลดรูปสติกเกอร์เพื่อดูตัวอย่าง</p>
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
          <Link href={fromDraft ? designHref : draft && !stamp ? '/admin/assistant' : '/admin/stamps'} className={buttonStyles({ variant: 'secondary' })}>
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
