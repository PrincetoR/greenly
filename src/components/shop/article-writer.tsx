'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { saveCustomerArticle, uploadCustomerImage, type ArticleDraftState } from '@/lib/actions/customer';
import { AD_BACKGROUNDS, adPalette, isAdBackground, type AdBackground } from '@/lib/ad-designs';
import { drawBackdropSwatch, renderAd, type AdPalette } from '@/components/admin/ad-canvas';
import { RichTextEditor } from '@/components/admin/rich-text-editor';
import { ProductImage } from '@/components/product-image';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Alert } from '@/components/ui/alert';
import type { ArticleCoverDesign } from '@/lib/types';
import type { MediaKey, ThemeColors } from '@/lib/theme';

export interface ArticleWriterProps {
  /** แก้บทความเดิม · ไม่มี = เขียนใหม่จากออเดอร์ */
  articleId?: string;
  orderId?: string;
  product: { id: string; name: string; image: string | null; category: string | null };
  initial: { title: string; body: string; design: ArticleCoverDesign; cover: string | null };
  theme: ThemeColors;
  /** โทนภาพปก เลือกให้ตามหมวดสินค้า (ลูกค้าไม่ต้องเลือก) */
  tone: MediaKey;
}

/**
 * เขียนบทความของลูกค้า จบในหน้าเดียว (พี่ต่อ 2026-12-27): หัวข้อ → ภาพปก → เนื้อหา → ส่ง
 * ภาพปกวาดด้วยตัววาดภาพโฆษณาเดียวกับหลังบ้าน (สไลด์ 2:1 กรอบปลอดภัยรองรับครอป 16:9 ของการ์ดบทความ)
 * ลูกค้าเลือกได้แค่พื้นหลัง + ข้อความ — ไม่มีชิป/ป้าย ไม่เลือกสินค้า โทนสีตามหมวดสินค้าให้เอง · สินค้าในภาพ = ตัวที่ซื้อ
 * ภาพปกอัปโหลดตอนกดส่งเท่านั้น (data URL ไปกับฟอร์ม) · ไม่ได้แก้ปก = คงรูปเดิม
 */
export function ArticleWriter({ articleId, orderId, product, initial, theme, tone }: ArticleWriterProps) {
  const [state, action, pending] = useActionState<ArticleDraftState, FormData>(saveCustomerArticle, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const [title, setTitle] = useState(v.title ?? initial.title);
  const [background, setBackground] = useState<AdBackground>(isAdBackground(v.background ?? '') ? (v.background as AdBackground) : initial.design.background);
  const [headline, setHeadline] = useState(v.headline ?? initial.design.headline);
  const [sub, setSub] = useState(v.sub ?? initial.design.sub);
  // ภาพปก: รูปเดิม (แก้บทความ) จนกว่าจะเปลี่ยนค่าใดค่าหนึ่ง แล้ววาดใหม่ — dirty = ส่งรูปใหม่ไปกับฟอร์ม
  const [cover, setCover] = useState<string | null>(initial.cover);
  const [dirty, setDirty] = useState(!initial.cover);
  const [drawing, setDrawing] = useState(false);
  const seq = useRef(0);

  const palette = useMemo(() => adPalette(theme, tone), [theme, tone]);
  const backgroundOptions = AD_BACKGROUNDS.map((b) => ({ ...b, icon: <BackdropSwatch bg={b.value} palette={palette} /> }));

  // ข้อความบนปกว่าง = ใช้หัวข้อบทความ
  const coverHeadline = headline.trim() || title.trim() || product.name;
  useEffect(() => {
    if (!dirty) return;
    const my = ++seq.current;
    // หน่วงตอนพิมพ์ ไม่วาดทุกตัวอักษร
    const t = setTimeout(() => {
      setDrawing(true);
      renderAd({
        kind: 'slide',
        shape: 'rect',
        layout: 'left',
        background,
        text: { headline: coverHeadline, sub, chip: '', badge: '' },
        palette,
        images: product.image ? [product.image] : [],
      })
        .then((url) => {
          if (my === seq.current) setCover(url);
        })
        .catch(() => undefined)
        .finally(() => {
          if (my === seq.current) setDrawing(false);
        });
    }, 300);
    return () => clearTimeout(t);
  }, [dirty, background, coverHeadline, sub, palette, product.image]);

  const touch = <T,>(set: (v: T) => void) => (value: T) => {
    set(value);
    setDirty(true);
  };

  return (
    <form action={action} className="flex flex-col gap-5">
      {articleId && <input type="hidden" name="id" value={articleId} />}
      {orderId && <input type="hidden" name="orderId" value={orderId} />}
      <input type="hidden" name="productId" value={product.id} />
      <input type="hidden" name="background" value={background} />
      <input type="hidden" name="cover" value={dirty && cover?.startsWith('data:') ? cover : ''} />
      {state.message && <Alert tone="danger">{state.message}</Alert>}

      <Field label="หัวข้อ" htmlFor="title" error={errors.title} required>
        <input
          id="title"
          name="title"
          value={title}
          maxLength={120}
          onChange={(e) => {
            setTitle(e.target.value);
            // ปกใช้หัวข้อเมื่อไม่ได้ตั้งข้อความบนปกเอง → วาดใหม่ตาม
            if (!headline.trim()) setDirty(true);
          }}
          placeholder="เช่น มัทฉะลาเต้แก้วโปรด ชงง่ายใน 1 นาที"
          aria-invalid={Boolean(errors.title)}
        />
      </Field>

      {/* หัวข้อ "ภาพปก" กับ "พื้นหลัง" อยู่แถวเดียวกัน (พี่ต่อ 2026-12-27) — สองคอลัมน์ต่างมีหัวของตัวเอง */}
      <section aria-labelledby="cover-h" className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="flex flex-col gap-1.5">
          <h2 id="cover-h" className="text-sm font-medium text-ink">
            ภาพปก
          </h2>
          {/* แสดงแบบที่การ์ดบทความครอป (16:9) */}
          <div className="relative overflow-hidden rounded-card border border-line bg-surface-alt">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="ตัวอย่างภาพปก" className="aspect-[16/9] w-full object-cover" />
            ) : (
              <div className="aspect-[16/9] w-full" />
            )}
            {drawing && (
              <span className="absolute top-2 right-2 rounded-full bg-surface/90 p-1.5 text-muted" aria-label="กำลังวาดภาพปก">
                <Loader2 className="size-4 animate-spin" aria-hidden />
              </span>
            )}
          </div>
        </div>
          <div className="flex flex-col gap-4">
            <Field label="พื้นหลัง" htmlFor="background">
              {/* ตัวเลือกมีภาพตัวอย่างลายในโทนของปกนี้ — ลายเยอะ ชื่ออย่างเดียวนึกภาพไม่ออก */}
              <Select id="background" grow options={backgroundOptions} value={background} onChange={(x) => isAdBackground(x) && touch(setBackground)(x)} />
            </Field>
            <Field label="ข้อความบนภาพปก" htmlFor="headline" hint="ว่าง = ใช้หัวข้อ · / ขึ้นบรรทัดใหม่ · *คำ* เน้นสี">
              <input id="headline" name="headline" value={headline} maxLength={60} onChange={(e) => touch(setHeadline)(e.target.value)} placeholder="มัทฉะลาเต้ / *แก้วโปรด*" />
            </Field>
            <Field label="ข้อความรอง" htmlFor="sub">
              <input id="sub" name="sub" value={sub} maxLength={80} onChange={(e) => touch(setSub)(e.target.value)} placeholder="ชงง่าย หอม อร่อยทุกเช้า" />
            </Field>
          </div>
      </section>

      <div>
        <p className="text-sm font-medium">เนื้อหา</p>
        {/* สินค้าในบทความ = ตัวที่ซื้อ ลอยข้างหัวข้อบนหน้าร้าน — ลูกค้าเพิ่ม/ลด/ย้ายไม่ได้ (ตัวแก้ไขไม่มีปุ่มอ้างอิงสินค้า) */}
        <div className="mt-2 mb-3 flex items-center gap-3 rounded-card border border-line bg-surface-alt p-3 text-sm">
          <ProductImage src={product.image} alt="" size="thumb" className="size-10 rounded-md bg-surface" />
          <span className="min-w-0">
            <span className="block truncate leading-6 font-medium" title={product.name}>
              {product.name}
            </span>
            <span className="text-xs text-muted">สินค้าที่คุณซื้อจะแสดงข้างหัวข้อบทความ</span>
          </span>
        </div>
        <RichTextEditor name="body" initial={v.body ?? initial.body} placeholder="เล่าประสบการณ์ใช้จริง วิธีใช้ เคล็ดลับ…" upload={uploadCustomerImage} />
        {errors.body && <p className="mt-1 text-xs text-danger-ink">{errors.body}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={pending || drawing}>
          {pending ? 'กำลังส่ง…' : articleId ? 'ส่งบทความที่แก้แล้ว' : 'ส่งบทความ'}
        </Button>
        <p className="text-xs text-muted">ร้านจะตรวจก่อนเผยแพร่{articleId ? ' · แก้แล้วบทความจะรอตรวจอีกครั้ง' : ''}</p>
      </div>
    </form>
  );
}

/** ภาพตัวอย่างลายพื้นหลังในตัวเลือก (ฝั่งสินค้าของภาพปก 11:8) */
function BackdropSwatch({ bg, palette }: { bg: AdBackground; palette: AdPalette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawBackdropSwatch(ref.current, bg, palette);
  }, [bg, palette]);
  return <canvas ref={ref} width={132} height={96} className="h-8 w-11 rounded-sm border border-line" />;
}
