'use client';

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ImageDown } from 'lucide-react';
import { copyProductSheet, renderAd } from '@/components/admin/ad-canvas';
import { AdProducts, type AdCategory } from '@/components/admin/ad-products';
import { AssistantPrompt } from '@/components/admin/assistant-prompt';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import type { AdCandidate } from '@/lib/actions/assistant';
import { AD_DRAFT_KEY, type AdDraft } from '@/lib/ad-draft';
import { AD_BACKGROUNDS, AD_BADGE_OPTIONS, AD_BADGE_STYLES, AD_MAX_PRODUCTS, AD_KIND_OPTIONS, AD_KINDS, AD_LAYOUT_LABEL, adPalette, adSize, buildAdPrompt, isAdBackground, isAdBadgeStyle, isAdKind, type AdBackground, type AdBadgeStyle, type AdKind, type AdLayout, type AdText, type PopupShape, type SideHalf } from '@/lib/ad-designs';
import { cn } from '@/lib/cn';
import { MEDIA_COLOR_TOKENS, resolveTheme, type MediaKey, type ThemeColors } from '@/lib/theme';
import type { FocusPoint } from '@/lib/types';

const OPTION = 'h-10 rounded-lg border px-3 text-sm whitespace-nowrap transition-colors';
const optionTone = (on: boolean) => (on ? 'border-aqua bg-sea text-white' : 'border-line bg-surface text-muted hover:text-ink');

function Choice<T extends string>({ id, label, value, options, onChange }: { id: string; label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <p id={id} className="text-sm font-medium text-ink">{label}</p>
      <div role="radiogroup" aria-labelledby={id} className="grid auto-cols-fr grid-flow-col gap-1.5">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cn(OPTION, optionTone(value === o.value))}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** ภาพเล็กภาพเดียวเห็นครึ่งไหน → object-position x (ข้อความซ้าย: ครึ่งข้อความ = 0) */
function sideFocus(layout: AdLayout, half: SideHalf): FocusPoint {
  const textLeft = layout !== 'right';
  return { x: (half === 'text') === textLeft ? 0 : 100, y: 50 };
}

const EDITOR_PATH: Record<AdKind, string> = {
  default: '/admin/homepage?edit=default&draft=1#home-editor',
  slide: '/admin/homepage?new=main&draft=1#home-editor',
  side: '/admin/homepage?new=side&draft=1#home-editor',
  popup: '/admin/homepage?edit=popup&draft=1#home-editor',
};

const noSubscribe = () => () => {};

type Step = 1 | 2 | 3;
const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: 'เลือกสินค้า' },
  { n: 2, label: 'ปรับแต่ง' },
  { n: 3, label: 'ภาพโฆษณา' },
];

/** แท็บขั้นด้านบน = ทางเดียวที่เปลี่ยนขั้น (พี่ต่อ 2026-12-14: ไม่เอาปุ่ม ถัดไป/ย้อนกลับ/สร้างรูป) · ข้ามได้ทุกขั้น (มีค่าเริ่มต้นอยู่แล้ว) */
function Steps({ step, onStep }: { step: Step; onStep: (s: Step) => void }) {
  return (
    <ol aria-label="ขั้นตอนออกแบบโฆษณา" className="flex gap-2">
      {STEPS.map(({ n, label }) => (
        // มือถือ: ขั้นอื่นเหลือแค่เลข ให้ชื่อขั้นปัจจุบันไม่โดนตัด
        <li key={n} className={step === n ? 'min-w-0 flex-1' : 'sm:flex-1'}>
          <button
            type="button"
            aria-current={step === n ? 'step' : undefined}
            onClick={() => onStep(n)}
            className={cn('flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm', step === n ? 'border-aqua bg-brand-soft font-semibold text-ink' : 'border-line bg-surface text-muted hover:text-aqua-deep')}
          >
            <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', step === n || n < step ? 'bg-aqua text-white' : 'bg-surface-alt text-muted')}>{n}</span>
            <span className={cn('truncate', step !== n && 'max-sm:sr-only')}>{label}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

const Dot = ({ color }: { color: string }) => <span className="size-4 rounded-full border border-line" style={{ background: color }} />;

/**
 * ออกแบบโฆษณา (พี่ต่อ 2026-12-14): เลือกชนิด → จุดเด่น/รูปทรง → ข้อความ 2 สี → โทน → สินค้าจริง
 * หน้าวาดภาพเองแบบภาพชุดปัจจุบัน + ดูที่ถูกครอปทุกจอ · ใช้ภาพนี้ได้เลย หรือคัดลอกคำสั่ง+รูปสินค้ารวมไปให้ AI
 */
export function AdAssistant({ theme, categories, initial, canCreate, formLink }: { theme: ThemeColors; categories: AdCategory[]; initial: Record<AdKind, AdCandidate[]>; canCreate: boolean; formLink?: ReactNode }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  // จอ xl: การ์ดสูงเท่าหน้าออกแบบสติ๊กเกอร์ เนื้อหาขั้นเลื่อนในกล่องนี้ (แถบขั้น/ปุ่มล่างอยู่กับที่)
  const scrollRef = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<AdKind>('slide');
  const [shape, setShape] = useState<PopupShape>('rect');
  const [layouts, setLayouts] = useState<Record<AdKind, AdLayout>>({ default: 'left', slide: 'left', side: 'left', popup: 'left' });
  const [half, setHalf] = useState<SideHalf>('text');
  const [background, setBackground] = useState<AdBackground>('sea');
  // รูปทรงป้ายจำแยกต่อชนิดภาพ เหมือนข้อความ — สลับชนิดแล้วรูปทรงกับข้อความป้ายมาคู่กันเสมอ
  const [badgeStyles, setBadgeStyles] = useState<Partial<Record<AdKind, AdBadgeStyle>>>({});
  // ข้อความป้ายจำแยกต่อชนิดภาพ × รูปทรง — เปลี่ยนรูปทรงแล้วได้ข้อความตัวอย่างของแบบนั้น (คูปองมีโค้ดฝั่งขวา) · กลับมาแบบเดิมได้ข้อความที่แก้ไว้
  const [badgeMemo, setBadgeMemo] = useState<Partial<Record<string, string>>>({});
  // ข้อความจำแยกต่อชนิด เริ่มจากตัวอย่างของชนิดนั้น — สลับไปมาแล้วที่แก้ไว้ไม่หาย
  const [texts, setTexts] = useState(() => Object.fromEntries(Object.entries(AD_KINDS).map(([k, s]) => [k, s.text])) as Record<AdKind, AdText>);
  const [tone, setTone] = useState<MediaKey>('media-aqua');
  // ยังไม่แตะรายการสินค้า = ใช้ชุดตัวอย่างของชนิดนั้น (เข้ากับข้อความตัวอย่าง — เปลี่ยนชนิดแล้วเปลี่ยนตาม) · เลือก/ถอด/จัดลำดับเองแล้ว = คงชุดนั้นทุกชนิด
  const [picked, setProducts] = useState<AdCandidate[] | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);

  const spec = AD_KINDS[kind];
  const layout = layouts[kind];
  const text = texts[kind];
  const badgeStyle = badgeStyles[kind] ?? 'circle';
  const setText = (patch: Partial<AdText>) => setTexts((prev) => ({ ...prev, [kind]: { ...prev[kind], ...patch } }));
  const free = kind === 'popup' && shape === 'free';
  const size = adSize(kind, shape);
  const pickBadge = (next: AdBadgeStyle) => {
    if (next === badgeStyle) return;
    setBadgeMemo((m) => ({ ...m, [`${kind}:${badgeStyle}`]: text.badge }));
    setText({ badge: badgeMemo[`${kind}:${next}`] ?? AD_BADGE_STYLES[next].text });
    setBadgeStyles((prev) => ({ ...prev, [kind]: next }));
  };
  const palette = adPalette(theme, tone);
  const colors = resolveTheme(theme);
  const products = picked ?? initial[kind];
  const shown = products.slice(0, spec.products);

  // วาดใหม่เมื่ออะไรเปลี่ยน (หน่วงสั้น ๆ ระหว่างพิมพ์) · รูปสินค้าตัดพื้นแล้วแคชไว้ วาดซ้ำเร็ว
  const drawKey = JSON.stringify({ kind, shape, layout, background, badgeStyle, text, palette, images: shown.map((p) => p.image) });
  const drawing = step === 3;
  useEffect(() => {
    if (!drawing) return;
    let live = true;
    const t = setTimeout(() => {
      const { kind: k, shape: s, layout: l, background: bg, badgeStyle: bs, text: tx, palette: p, images } = JSON.parse(drawKey);
      renderAd({ kind: k, shape: s, layout: l, background: bg, badgeStyle: bs, text: tx, palette: p, images }).then((url) => live && setImage(url)).catch(() => undefined);
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [drawKey, drawing]);

  // URL เต็มของรูปในคำสั่ง — server ไม่รู้ origin จริง ใช้ค่าว่างตอน hydrate แล้วค่อยเติม (กัน hydration mismatch)
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => '');
  const prompt = buildAdPrompt({ kind, shape, layout, half, background, badgeStyle, text, tone, theme, products: shown.map((p) => ({ name: p.name, url: new URL(p.image, origin || 'http://localhost').href })) });

  // ป้าย "คัดลอกรูปแล้ว" กลับเป็นปุ่มเดิมเองแบบปุ่ม AI Prompt (CopyButton 1.5 วิ) · ไม่สำเร็จค้างนานกว่าให้ทันอ่าน
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), copied === 'ok' ? 1500 : 3000);
    return () => clearTimeout(t);
  }, [copied]);

  const copyImages = async () => {
    setCopied(null);
    try {
      await copyProductSheet(shown.map((p) => p.image));
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
  };

  // ยังไม่อัปโหลด — ส่งภาพไปกับฟอร์มในหน้าโฆษณา server เก็บรูปตอนกดบันทึกเท่านั้น (ยกเลิก = ไม่มีไฟล์ค้าง) แบบสติกเกอร์
  const apply = () => {
    if (!image) return;
    const draft: AdDraft = { image, ...(kind === 'side' ? { focus: sideFocus(layout, half) } : {}), ...(kind === 'popup' ? { free } : {}) };
    sessionStorage.setItem(AD_DRAFT_KEY, JSON.stringify(draft));
    router.push(EDITOR_PATH[kind]);
  };

  // เข้าขั้นภาพ = สร้างใหม่ตามค่าล่าสุด ไม่โชว์ภาพเก่าค้าง
  const goStep = (n: Step) => {
    if (n === 3 && step !== 3) setImage(null);
    setStep(n);
    window.scrollTo({ top: 0 });
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const tones = MEDIA_COLOR_TOKENS.map(({ key, label, use }) => ({ value: key, label: `${label} — ${use}`, icon: <Dot color={colors[key]} /> }));
  const sideX = kind === 'side' ? sideFocus(layout, half).x : 50;

  return (
    <div className="mt-5 flex min-h-0 flex-1 flex-col gap-4">
      <Steps step={step} onStep={goStep} />

      {/* -mx/px: เผื่อเส้นโฟกัส/ขอบการ์ดลูกไม่โดนกล่องเลื่อนตัด */}
      <div ref={scrollRef} data-ad-scroll className="-mx-1 min-h-0 flex-1 space-y-4 px-1 py-0.5 xl:overflow-y-auto">

        {step === 1 && (
          <>
            <AdProducts categories={categories} selected={products} onChange={setProducts} max={AD_MAX_PRODUCTS} />
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
              <Field label="ใช้เป็น" htmlFor="ad-kind" className="sm:col-span-2">
                <Select id="ad-kind" value={kind} onChange={(v) => isAdKind(v) && setKind(v)} options={AD_KIND_OPTIONS} />
              </Field>
              <Field label="พื้นหลัง" htmlFor="ad-background" className="sm:col-span-2">
                <Select id="ad-background" value={background} onChange={(v) => isAdBackground(v) && setBackground(v)} options={AD_BACKGROUNDS} />
              </Field>
              {/* รูปทรงป้ายเลือกได้หลายแบบเหมือนสติ๊กเกอร์ (พี่ต่อ 2026-12-14 — เดิมวงกลมอย่างเดียว) · อยู่คอลัมน์เดียวกับ "ข้อความบนป้าย" ข้างล่าง */}
              <Field label="ป้าย" htmlFor="ad-badge-style" className="sm:col-span-2">
                <Select id="ad-badge-style" value={badgeStyle} onChange={(v) => isAdBadgeStyle(v) && pickBadge(v)} options={AD_BADGE_OPTIONS} />
              </Field>
              {/* ชื่อโทนยาว (สี — หมวดที่ใช้) ให้บรรทัดเต็ม (พี่ต่อ 2026-12-14) */}
              <Field label="โทนสี" htmlFor="ad-tone" className="sm:col-span-6">
                <Select id="ad-tone" grow value={tone} onChange={(v) => setTone(v as MediaKey)} options={tones} />
              </Field>
              {/* ตัวเลือกแบบปุ่มมี 1–2 ชุดตามชนิด อยู่แถวเดียวกันเสมอ ไม่มีช่องโดดครึ่งแถว */}
              <div className="grid gap-3 sm:col-span-6 sm:auto-cols-fr sm:grid-flow-col">
                {kind === 'popup' && (
                  <Choice id="ad-shape" label="รูปทรง" value={shape} onChange={setShape} options={[{ value: 'rect', label: 'สี่เหลี่ยม' }, { value: 'free', label: 'อิสระ (PNG)' }]} />
                )}
                <Choice id="ad-layout" label="จุดเด่น" value={layout} onChange={(v) => setLayouts((prev) => ({ ...prev, [kind]: v }))} options={spec.layouts.map((l) => ({ value: l, label: AD_LAYOUT_LABEL[l] }))} />
                {kind === 'side' && (
                  <Choice id="ad-half" label="ภาพเดียวแสดง" value={half} onChange={setHalf} options={[{ value: 'text', label: 'ฝั่งข้อความ' }, { value: 'products', label: 'ฝั่งสินค้า' }]} />
                )}
              </div>
              <Field label="หัวเรื่อง" htmlFor="ad-headline" className="sm:col-span-6">
                <input id="ad-headline" value={text.headline} onChange={(e) => setText({ headline: e.target.value })} maxLength={80} placeholder="คั่นบรรทัดด้วย / · ใส่ *คำ* เพื่อเน้นสี" />
              </Field>
              <Field label="ข้อความรอง" htmlFor="ad-sub" className="sm:col-span-2">
                <input id="ad-sub" value={text.sub} onChange={(e) => setText({ sub: e.target.value })} maxLength={80} placeholder="ว่าง = ไม่มี" />
              </Field>
              <Field label="ชิป" htmlFor="ad-chip" className="sm:col-span-2">
                <input id="ad-chip" value={text.chip} onChange={(e) => setText({ chip: e.target.value })} maxLength={40} placeholder="ว่าง = ไม่มี" />
              </Field>
              <Field label="ข้อความบนป้าย" htmlFor="ad-badge" className="sm:col-span-2">
                <input id="ad-badge" value={text.badge} onChange={(e) => setText({ badge: e.target.value })} maxLength={30} placeholder={AD_BADGE_STYLES[badgeStyle].placeholder} />
              </Field>
            </div>

            <AssistantPrompt
              text={prompt}
              action={formLink}
              extra={
                <Button type="button" variant="secondary" onClick={copyImages} disabled={!shown.length} title="รวมรูปสินค้าในภาพเป็นภาพเดียว แล้วกด ⌘V ในแชท AI">
                  {copied === 'ok' ? <Check className="size-4 text-ok-ink" aria-hidden /> : <ImageDown className="size-4" aria-hidden />}
                  {copied === 'ok' ? 'คัดลอกรูปแล้ว' : copied === 'fail' ? 'คัดลอกรูปไม่สำเร็จ' : 'รูปสินค้า'}
                </Button>
              }
            />
          </>
        )}

        {step === 3 && (
          <>
            {/* ภาพเต็ม (เส้นประ = กรอบที่เห็นทุกจอ) + ช่องจริงบนหน้าแรกแต่ละจอ ครอปแบบเดียวกับหน้าเว็บ (object-cover + จุดที่จะบันทึก) */}
            <div className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-line bg-surface-alt p-4">
              <div className="flex items-baseline justify-between gap-3 text-xs text-muted">
                <p>ภาพโฆษณา</p>
                <p>{size.width} × {size.height} px{free ? ' · PNG พื้นโปร่ง' : ''}</p>
              </div>
              <div
                className={cn('relative mx-auto max-w-full overflow-hidden rounded-lg border border-line', free ? 'bg-ink/60' : 'bg-surface')}
                // สูงไม่เกิน 15.5rem (ย่อทั้งภาพตามสัดส่วน) — การ์ดใหญ่สูงคงที่ 700 บนจอ xl ขั้นนี้จะได้ไม่ต้องเลื่อน
                style={{ aspectRatio: `${size.width} / ${size.height}`, width: `min(100%, calc(15.5rem * ${size.width / size.height}))` }}
              >
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="ตัวอย่างโฆษณา" className="absolute inset-0 size-full" />
                ) : (
                  <p role="status" className="absolute inset-0 flex items-center justify-center text-sm text-muted">กำลังสร้างภาพ…</p>
                )}
                {(kind === 'slide' || kind === 'default') && (
                  <span
                    aria-hidden
                    className="absolute border-2 border-dashed border-white/90 mix-blend-difference"
                    style={{ left: `${(spec.safe.x0 / size.width) * 100}%`, right: `${100 - (spec.safe.x1 / size.width) * 100}%`, top: `${(spec.safe.y0 / size.height) * 100}%`, bottom: `${100 - (spec.safe.y1 / size.height) * 100}%` }}
                  />
                )}
                {kind === 'side' && <span aria-hidden className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-white/90 mix-blend-difference" />}
              </div>
              {spec.frames.length > 0 && (
                // กว้างตามสัดส่วนของช่อง (flex-grow = ratio) → ทุกช่องสูงเท่ากัน ช่อง ≈1:1 ไม่สูงโด่งกว่าเพื่อน · มือถือเรียงลงทีละช่อง
                <div className="grid gap-3 sm:flex">
                  {spec.frames.map((f) => (
                    <figure key={f.label} className="grid min-w-0 content-start gap-1" style={{ flex: `${f.ratio} 1 0%` }}>
                      <div className="overflow-hidden rounded-md border border-line bg-surface" style={{ aspectRatio: f.ratio }}>
                        {image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image} alt="" className="size-full object-cover" style={{ objectPosition: `${sideX}% 50%` }} />
                        )}
                      </div>
                      <figcaption className="text-xs text-muted">{f.label} · {f.ratioText}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              {canCreate && (
                <Button type="button" variant="secondary" className="justify-self-end" onClick={apply} disabled={!image}>
                  ใช้ภาพนี้เป็นโฆษณา
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
