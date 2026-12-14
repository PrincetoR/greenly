'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { renderSticker, STAMP_DRAFT_KEY, type StampDraft } from '@/components/admin/sticker-canvas';
import { ProductCard } from '@/components/shop/product-card';
import { StampOverlay } from '@/components/shop/stamp-overlay';
import type { Product, StampCorner, StickerDesign } from '@/lib/types';
import { RANK_TOKEN } from '@/lib/sticker-art';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { AssistantPrompt } from '@/components/admin/assistant-prompt';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { buildStickerPrompt, stickerBlocks, stickerPalette, stickerSegments, type StickerTone } from '@/lib/assistant';
import { isFullStamp, STAMP_CORNERS } from '@/lib/stamps';
import { isStickerStyle, STICKER_STYLE_OPTIONS, STICKER_STYLES, type StickerStyle } from '@/lib/sticker-styles';
import { MEDIA_COLOR_TOKENS, resolveTheme, type ThemeColors } from '@/lib/theme';

// ปุ่มตำแหน่ง: แถบ = บน/ล่าง · แบบอื่น = 6 ช่องเสมอ ตำแหน่งที่แบบนั้นใช้ไม่ได้ปิดไว้ (ปุ่มไม่ย้ายที่เมื่อเปลี่ยนแบบ)
const STRIP_CORNERS = STAMP_CORNERS.filter((c) => isFullStamp(c.value));
const BADGE_CORNERS = STAMP_CORNERS.filter((c) => !isFullStamp(c.value));
// ขนาดรวมขอบโปร่งใสในภาพ — ชื่อในฟอร์มสติกเกอร์ (ใหญ่/ใหญ่มาก) ไม่ตรงกับป้ายที่เห็น จึงเรียกตามระดับของแบบนั้นเสมอ
const SIZE_TIERS = ['เล็ก', 'กลาง', 'ใหญ่'];
const OPTION = 'h-10 rounded-lg border text-sm whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:text-muted/40';
const optionTone = (on: boolean) => (on ? 'border-aqua bg-sea text-white' : 'border-line bg-surface text-muted enabled:hover:text-ink');

const Dot = ({ colors }: { colors: string[] }) => (
  <span className="flex size-4 overflow-hidden rounded-full border border-line">
    {colors.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
  </span>
);

type Place = { corner: StampCorner; size: number };
const INITIAL_PLACE = Object.fromEntries(Object.entries(STICKER_STYLES).map(([k, v]) => [k, { corner: v.corner, size: v.size }])) as Record<StickerStyle, Place>;

/**
 * `canCreate` = มีสิทธิ์เพิ่มสติกเกอร์ — ปุ่มใช้ภาพตัวอย่างพาไปฟอร์มเพิ่มพร้อมค่าเริ่มต้น
 * `sample` = สินค้าจริงไว้แสดงตัวอย่างสติกเกอร์บนการ์ด (พี่ต่อ 2026-12-14)
 * `formLink` = ปุ่มเปิดฟอร์มเพิ่มสติกเกอร์ ชิดขวาในแถวปุ่มคำสั่ง
 * `editing` = แก้แบบของสติกเกอร์ที่ออกแบบไว้ (เปิดจากหน้าแก้ไขสติกเกอร์) — ตั้งค่าแบบอยู่หน้านี้ที่เดียว ฟอร์มสติกเกอร์ไม่มีช่องเหล่านี้ (พี่ต่อ 2026-12-14)
 */
export function StickerAssistant({ theme, canCreate = false, sample, formLink, editing }: { theme: ThemeColors; canCreate?: boolean; sample?: Product | null; formLink?: ReactNode; editing?: { id: string; name: string; design: StickerDesign; corner: StampCorner; size: number } }) {
  const router = useRouter();
  const start = editing && isStickerStyle(editing.design.style) ? editing.design.style : null;
  const [style, setStyle] = useState<StickerStyle>(start ?? 'strip');
  const [tone, setTone] = useState<StickerTone>(() => (editing && MEDIA_COLOR_TOKENS.some((t) => t.key === editing.design.tone) ? (editing.design.tone as StickerTone) : 'media-sakura'));
  // ข้อความจำแยกต่อแบบ เริ่มจากข้อความตัวอย่างของแบบนั้น (พี่ต่อ 2026-12-14) — สลับแบบแล้วได้ตัวอย่างที่เหมาะกับแบบ ที่แก้ไว้ไม่หาย
  const [texts, setTexts] = useState(() => ({ ...(Object.fromEntries(Object.entries(STICKER_STYLES).map(([k, s]) => [k, s.text])) as Record<StickerStyle, string>), ...(start && editing ? { [start]: editing.design.text } : {}) }));
  const text = texts[style];
  const setText = (value: string) => setTexts((prev) => ({ ...prev, [style]: value }));
  // ตำแหน่ง/ขนาดจำแยกต่อแบบ — สลับแบบไปมาแล้วไม่หาย
  const [places, setPlaces] = useState(() => {
    if (!start || !editing) return INITIAL_PLACE;
    const spec = STICKER_STYLES[start];
    return { ...INITIAL_PLACE, [start]: { corner: spec.corners.includes(editing.corner) ? editing.corner : spec.corner, size: spec.sizes.includes(editing.size) ? editing.size : spec.size } };
  });
  const spec = STICKER_STYLES[style];
  const strip = style === 'strip';
  const { corner, size } = places[style];
  const setPlace = (patch: Partial<Place>) => setPlaces((prev) => ({ ...prev, [style]: { ...prev[style], ...patch } }));
  const placement = { corner, size };
  const colors = resolveTheme(theme);
  // โทนสีเลือกตามหมวดสินค้า — ชื่อหมวดอยู่ในตัวเลือกเลย ไม่ต้องไปเปิดหน้าสีเว็บไซต์ดู
  // ลำดับตามสีสื่อโฆษณา (ฟ้าอควาก่อน) แต่ค่าเริ่มต้นเป็นชมพูซากุระ (พี่ต่อ 2026-12-14)
  const tones = MEDIA_COLOR_TOKENS.map(({ key, label, use }) => ({ value: key, label: `${label} — ${use}`, icon: <Dot colors={[colors[key]]} /> }));
  // {อันดับ} = อันดับขายดีของสินค้าแต่ละตัว — ตัวอย่างแสดงเป็นอันดับ 1 (ของจริงวาดสดต่อสินค้า)
  const shown = text.split(RANK_TOKEN).join('1');
  const segments = stickerSegments(shown, style);
  const blocks = stickerBlocks(theme, tone, segments);
  const { main } = stickerPalette(theme, tone);
  // ขนาดไม่มีผลกับภาพ (ย่อตอนแสดง) — วาดใหม่เฉพาะเมื่อแบบ/ข้อความ/สี/ตำแหน่งเปลี่ยน
  const drawKey = JSON.stringify([style, blocks, main, corner]);
  const [sketch, setSketch] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const [st, b, m, c] = JSON.parse(drawKey) as [StickerStyle, typeof blocks, typeof main, StampCorner];
    renderSticker(st, b, m, c).then((url) => live && setSketch(url));
    return () => {
      live = false;
    };
  }, [drawKey]);

  // ยังไม่อัปโหลด — ส่งภาพไปกับฟอร์มเพิ่มสติกเกอร์ server เก็บรูปตอนกดเพิ่มเท่านั้น (ยกเลิก = ไม่มีไฟล์ค้าง)
  const applySketch = () => {
    if (!sketch || !segments.length) return;
    // ส่งแบบ (รูปทรง ข้อความ โทนสี) ไปด้วย → บันทึกเป็นสติกเกอร์วาดสด สีตามสีเว็บไซต์ · ภาพ canvas ใช้แค่ตอนร่าง
    const draft: StampDraft = { name: editing?.name ?? text.trim().replace(/\s+/g, ' ').slice(0, 60), image: sketch, ...placement, design: { style, text: text.trim(), tone }, stampId: editing?.id };
    sessionStorage.setItem(STAMP_DRAFT_KEY, JSON.stringify(draft));
    router.push(editing ? `/admin/stamps/${editing.id}?draft=1` : '/admin/stamps/new?draft=1');
  };

  return (
    <div className="mt-5 space-y-4">
      {/* แบบสติกเกอร์ทั้งหมดอยู่ในช่องรูปแบบช่องเดียว — เปลี่ยนแบบแล้วฟอร์มไม่ขยับ (พี่ต่อ 2026-12-14) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="รูปแบบสติ๊กเกอร์" htmlFor="sticker-format">
          <Select id="sticker-format" grow value={style} onChange={(value) => isStickerStyle(value) && setStyle(value)} options={STICKER_STYLE_OPTIONS} />
        </Field>
        <Field label="ข้อความบนสติ๊กเกอร์" htmlFor="sticker-text">
          <input
            id="sticker-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={80}
            placeholder={spec.lines === 1 ? 'ข้อความสั้น ๆ 1 บรรทัด' : `คั่นข้อความด้วย / ได้จำนวน ${spec.lines} ${strip || style === 'coupon' ? 'ช่อง' : 'บรรทัด'}`}
          />
        </Field>
        <Field label="โทนสี" htmlFor="sticker-tone" className="sm:col-span-2">
          <Select id="sticker-tone" grow value={tone} onChange={(value) => setTone(value as StickerTone)} options={tones} />
        </Field>
      </div>

      {/* ภาพตัวอย่างวาดจริงด้วย canvas (ย่อเล็ก) + การ์ดสินค้าจริงที่ติดสติกเกอร์ ตำแหน่ง/ขนาดเท่าที่จะบันทึก — เห็นก่อนว่าบนการ์ดอ่านออกไหม
          ซ้าย = ภาพบนพื้นขาว + ตำแหน่ง/ขนาด · ขวา = การ์ดชิดขวา + ปุ่มใช้ภาพใต้การ์ด (พี่ต่อ 2026-12-14) */}
      <div className="flex flex-wrap items-stretch gap-x-6 gap-y-5 rounded-lg border border-line bg-surface-alt p-4 text-sm">
        {/* ซ้ายยืดเต็มความสูงเท่าการ์ด: เวทีภาพบนพื้นขาวกินที่เหลือ ปุ่มตำแหน่งชิดล่างตรงปุ่มใช้ภาพฝั่งขวา */}
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-xs text-muted">
            <p>ภาพสติกเกอร์</p>
            <p>{spec.width} × {spec.height} px · PNG พื้นโปร่งใส</p>
          </div>
          <div className="grid min-h-24 flex-1 place-items-center rounded-lg border border-line bg-surface p-3">
            {sketch ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sketch} alt="ตัวอย่างสติกเกอร์" className={strip ? 'h-auto w-full max-w-72' : 'h-20 w-auto max-w-full'} />
            ) : (
              <span className={strip ? 'aspect-[1200/176] w-full max-w-72' : 'h-20'} />
            )}
          </div>
          <p id="sticker-corner" className="mt-2 text-xs text-muted">ตำแหน่ง</p>
          <div className={cn('grid gap-1.5', strip ? 'grid-cols-2' : 'grid-cols-3')} role="radiogroup" aria-labelledby="sticker-corner">
            {(strip ? STRIP_CORNERS : BADGE_CORNERS).map((c) => (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={corner === c.value}
                disabled={!spec.corners.includes(c.value)}
                onClick={() => setPlace({ corner: c.value })}
                className={cn(OPTION, optionTone(corner === c.value))}
              >
                {c.label}
              </button>
            ))}
          </div>
          {!strip && (
            <>
              <p id="sticker-size" className="mt-2 text-xs text-muted">ขนาด</p>
              <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-labelledby="sticker-size">
                {spec.sizes.map((n, i) => (
                  <button key={n} type="button" role="radio" aria-checked={size === n} onClick={() => setPlace({ size: n })} className={cn(OPTION, optionTone(size === n))}>
                    {SIZE_TIERS[i]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {(sample || canCreate) && (
          <div className="ml-auto flex w-56 flex-col gap-1.5">
            {sample && (
              <>
                <p className="text-xs text-muted">บนการ์ดสินค้า</p>
                {/* inert: การ์ดตัวอย่างกดไม่ได้ (ไม่เปิดหน้าสินค้า/ไม่ใส่ตะกร้า) */}
                <div inert className="select-none">
                  <ProductCard
                    product={sample}
                    stamps={sketch && <StampOverlay stamps={[{ id: 'preview', name: '', image: sketch, ...placement, applyAll: false, active: true, sortOrder: 0, design: null, groups: { categoryIds: [], collections: [] } }]} />}
                  />
                </div>
              </>
            )}
            {/* ไม่มีสินค้าตัวอย่าง = ปุ่มลงไปชิดล่างแทนการ์ด */}
            {canCreate && (
              <Button type="button" variant="secondary" className={cn('w-full', !sample && 'mt-auto')} onClick={applySketch} disabled={!sketch || !segments.length} title={segments.length ? undefined : 'พิมพ์ข้อความบนสติ๊กเกอร์ก่อน'}>
                {editing ? 'ใช้แบบนี้กับสติกเกอร์' : 'ใช้ภาพนี้เป็นสติกเกอร์'}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* ปุ่มเปิดฟอร์มเพิ่มสติกเกอร์ (จากหน้า) อยู่แถวเดียวกับปุ่มคำสั่ง ชิดขวาสุด (พี่ต่อ 2026-12-14) */}
      <AssistantPrompt text={buildStickerPrompt(style, shown, theme, tone, corner, size)} action={formLink} />
    </div>
  );
}
