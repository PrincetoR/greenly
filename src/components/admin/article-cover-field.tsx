'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { searchArticleProducts, type ArticleProductHit } from '@/lib/actions/articles';
import { AD_BACKGROUNDS, adPalette, isAdBackground, type AdBackground } from '@/lib/ad-designs';
import { coverToneFor } from '@/lib/customer-content';
import { BackdropSwatch, useCoverImage } from '@/components/admin/cover-draw';
import { ImageUploader } from '@/components/admin/image-uploader';
import { ProductImage } from '@/components/product-image';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import type { Article } from '@/lib/types';
import type { ThemeColors } from '@/lib/theme';

export type CoverProduct = Pick<ArticleProductHit, 'id' | 'name' | 'image'>;
const MAX_PRODUCTS = 3;

/**
 * รูปปกบทความหลังบ้าน (พี่ต่อ 2026-12-27 "แต่งบทความเหมือนของลูกค้า แบบมินิมอล ใช้งานง่าย")
 * ออกแบบปก = ตัววาดเดียวกับปกบทความลูกค้า: พื้นหลัง · ข้อความบนปก (ว่าง = หัวข้อ) · ข้อความรอง · สินค้าบนปก ≤3 · โทนสีตามหมวดของบทความ
 * อัปโหลดรูป = แบบเดิม · ภาพที่วาดส่งเป็น data URL ไปกับฟอร์ม อัปโหลดตอนบันทึกเท่านั้น
 */
export function ArticleCoverField({
  article,
  title,
  categoryName,
  theme,
  initialProducts,
  values,
  error,
  onBusy,
}: {
  article?: Article;
  /** หัวข้อบทความตอนนี้ (ใช้เป็นข้อความบนปกเมื่อไม่ได้ตั้งเอง) */
  title: string;
  categoryName: string | null;
  theme: ThemeColors;
  initialProducts: CoverProduct[];
  /** ค่าที่ผู้ใช้กรอกไว้ตอนบันทึกไม่ผ่าน (React รีเซ็ตฟอร์ม) */
  values: Record<string, string>;
  error?: string;
  /** กำลังวาดปก — ฟอร์มปิดปุ่มบันทึกไว้ก่อน ไม่งั้นได้ปกเก่า/ไม่มีปก */
  onBusy?: (busy: boolean) => void;
}) {
  const design = article?.coverDesign ?? null;
  // บทความที่มีรูปอัปโหลดอยู่แล้ว (ไม่ได้วาด) เปิดมาที่โหมดอัปโหลด ไม่วาดทับรูปเดิม
  const [mode, setMode] = useState<'design' | 'upload'>((values.coverMode ?? (article?.cover && !design ? 'upload' : 'design')) as 'design' | 'upload');
  const [background, setBackground] = useState<AdBackground>(isAdBackground(values.coverBackground ?? '') ? (values.coverBackground as AdBackground) : (design?.background ?? 'sea'));
  const [headline, setHeadline] = useState(values.coverHeadline ?? design?.headline ?? '');
  const [sub, setSub] = useState(values.coverSub ?? design?.sub ?? '');
  const [products, setProducts] = useState<CoverProduct[]>(initialProducts);
  const [touched, setTouched] = useState(false);

  const tone = coverToneFor(categoryName);
  const palette = useMemo(() => adPalette(theme, tone), [theme, tone]);
  const coverHeadline = headline.trim() || title.trim() || 'หัวข้อบทความ';
  // วาดใหม่เมื่อแตะค่าปก · ไม่มีปกที่วาดไว้ · หรือสิ่งที่ปกใช้เปลี่ยน (หมวด → โทนสี · หัวข้อเมื่อไม่ได้ตั้งข้อความเอง)
  const [startTone] = useState(tone);
  const [startTitle] = useState(title);
  const dirty = mode === 'design' && (touched || !design || !article?.cover || tone !== startTone || (!headline.trim() && title !== startTitle));
  const images = useMemo(() => products.map((p) => p.image).filter((s): s is string => Boolean(s)), [products]);
  const { cover, drawing } = useCoverImage({ dirty, background, headline: coverHeadline, sub, palette, images }, design ? (article?.cover ?? null) : null);

  const busy = dirty && (drawing || !cover?.startsWith('data:'));
  useEffect(() => onBusy?.(busy), [busy, onBusy]);

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setTouched(true);
  };
  const backgroundOptions = AD_BACKGROUNDS.map((b) => ({ ...b, icon: <BackdropSwatch bg={b.value} palette={palette} /> }));

  // ซ้อนแนวตั้งด้วย flex ไม่ใช่ grid — grid ถ่างตามชื่อสินค้ายาว (truncate ไม่ช่วย) ล้นการ์ด 320 ออกไปทางขวา (พี่ต่อ 2026-12-31)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 rounded-md border border-line p-0.5 text-sm" role="tablist" aria-label="รูปปก">
        {(['design', 'upload'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn('rounded-[calc(var(--radius)-2px)] py-1.5 font-medium', mode === m ? 'bg-aqua text-white' : 'text-muted hover:text-aqua-deep')}
          >
            {m === 'design' ? 'ออกแบบปก' : 'อัปโหลดรูป'}
          </button>
        ))}
      </div>
      <input type="hidden" name="coverMode" value={mode} />

      {mode === 'upload' ? (
        <ImageUploader initial={article?.cover ? [article.cover] : []} max={1} name="cover" hint="แนะนำสัดส่วน 16:9" />
      ) : (
        <>
          <input type="hidden" name="cover" value={dirty ? (cover?.startsWith('data:') ? cover : '') : (article?.cover ?? '')} />
          <input type="hidden" name="coverBackground" value={background} />
          <input type="hidden" name="coverProducts" value={products.map((p) => p.id).join(',')} />
          {/* แสดงแบบที่การ์ดบทความครอป (16:9) */}
          <div className="relative overflow-hidden rounded-md border border-line bg-surface-alt">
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
          <Field label="ข้อความบนปก" htmlFor="coverHeadline" hint="ว่าง = ใช้หัวข้อ · / ขึ้นบรรทัด · *คำ* เน้นสี">
            <input id="coverHeadline" name="coverHeadline" value={headline} maxLength={60} onChange={(e) => touch(setHeadline)(e.target.value)} placeholder="มัทฉะลาเต้ / *แก้วโปรด*" />
          </Field>
          <Field label="ข้อความรอง" htmlFor="coverSub">
            <input id="coverSub" name="coverSub" value={sub} maxLength={80} onChange={(e) => touch(setSub)(e.target.value)} placeholder="ชงง่าย หอม อร่อยทุกเช้า" />
          </Field>
          <Field label="พื้นหลัง" htmlFor="coverBackgroundSelect">
            <Select id="coverBackgroundSelect" grow options={backgroundOptions} value={background} onChange={(x) => isAdBackground(x) && touch(setBackground)(x)} />
          </Field>
          <CoverProducts products={products} onChange={touch(setProducts)} />
        </>
      )}
      {error && <p className="text-xs text-danger-ink">{error}</p>}
    </div>
  );
}

/** สินค้าบนปก: รายการที่เลือก (× ถอด) + ช่องค้นหาเพิ่ม จนครบ 3 */
function CoverProducts({ products, onChange }: { products: CoverProduct[]; onChange: (p: CoverProduct[]) => void }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<ArticleProductHit[] | null>(null);

  useEffect(() => {
    const query = q.trim();
    let live = true;
    const t = setTimeout(() => {
      if (!query) return setHits(null);
      searchArticleProducts(query)
        .then((r) => live && setHits(r))
        .catch(() => live && setHits([]));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const chosen = new Set(products.map((p) => p.id));
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium">สินค้าบนปก</p>
      {products.map((p) => (
        <div key={p.id} className="flex items-center gap-2 rounded-md border border-line p-1.5 text-sm" data-cover-product={p.id}>
          <ProductImage src={p.image} alt="" size="thumb" className="size-8 rounded-sm bg-surface" />
          <span className="min-w-0 flex-1 truncate leading-6" title={p.name}>
            {p.name}
          </span>
          <button type="button" onClick={() => onChange(products.filter((x) => x.id !== p.id))} className="rounded-sm p-1 text-muted hover:text-ink" aria-label={`เอา ${p.name} ออกจากปก`}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
      {products.length < MAX_PRODUCTS && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`ค้นหาสินค้า (เลือกได้อีก ${MAX_PRODUCTS - products.length})`} aria-label="ค้นหาสินค้าบนปก" className="h-10 pl-9" />
          {hits && (
            <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-md border border-line bg-surface py-1 shadow-lg" role="listbox" aria-label="ผลค้นหาสินค้าบนปก">
              {hits.filter((h) => !chosen.has(h.id)).length === 0 ? (
                <li className="px-3 py-2 text-sm text-muted">ไม่พบสินค้า</li>
              ) : (
                hits
                  .filter((h) => !chosen.has(h.id))
                  .map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => {
                          onChange([...products, { id: h.id, name: h.name, image: h.image }]);
                          setQ('');
                          setHits(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-surface-alt"
                      >
                        <ProductImage src={h.image} alt="" size="thumb" className="size-8 rounded-sm" />
                        <span className="min-w-0 flex-1 truncate leading-6">{h.name}</span>
                      </button>
                    </li>
                  ))
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
