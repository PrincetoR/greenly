import 'server-only';
import type { HeroFallback, HeroSlide, HomePopup, Homepage } from '@/lib/types';
import { readDocument, updateDocument } from './documents';
import { newId, nowIso } from './ids';
import { mergeOrder, nextOrder, orderValue } from '@/lib/reorder';

const NAME = 'homepage';

export const DEFAULT_POPUP: HomePopup = { enabled: false, image: null, title: '', body: '', href: '', width: 480, frequency: 'daily', version: '' };
/** รูปตั้งต้นของระบบ (public/seed — commit) · DB ที่ยังไม่เคยตั้ง (รวมเว็บที่ deploy แล้ว) ได้ภาพนี้เอง */
export const DEFAULT_FALLBACK_IMAGE = '/seed/hero-default-1.jpg';
export const DEFAULT_FALLBACK: HeroFallback = { image: DEFAULT_FALLBACK_IMAGE, href: '/products' };
export const DEFAULT_HOMEPAGE: Homepage = { slides: [], fallback: DEFAULT_FALLBACK, autoplaySeconds: 5, popup: DEFAULT_POPUP };

/** ผสาน default เผื่อไฟล์ยังไม่มี/ขาด field */
function merge(doc: Partial<Homepage>): Homepage {
  return {
    slides: (doc.slides ?? []).map((s) => ({ ...s, active: s.active ?? true, sortOrder: s.sortOrder ?? 0, slot: s.slot ?? 'main' })).sort((a, b) => a.sortOrder - b.sortOrder),
    fallback: { ...DEFAULT_FALLBACK, ...doc.fallback, image: doc.fallback?.image || DEFAULT_FALLBACK_IMAGE },
    autoplaySeconds: doc.autoplaySeconds ?? DEFAULT_HOMEPAGE.autoplaySeconds,
    popup: { ...DEFAULT_POPUP, ...doc.popup },
  };
}

export async function getHomepage(): Promise<Homepage> {
  return merge(await readDocument<Partial<Homepage>>(NAME, DEFAULT_HOMEPAGE));
}

/** แก้ไข = คงลำดับเดิม · ใหม่ = ต่อท้ายสุด (ลำดับจัดด้วยการลากในรายการ) */
export async function upsertSlide(input: Omit<HeroSlide, 'id' | 'sortOrder'> & { id?: string }): Promise<HeroSlide> {
  let saved!: HeroSlide;
  await updateDocument<Homepage>(NAME, DEFAULT_HOMEPAGE, (doc) => {
    const d = merge(doc);
    const old = input.id ? d.slides.find((s) => s.id === input.id) : undefined;
    if (old) {
      // คง title/subtitle เดิมไว้เป็น alt ของรูป (ฟอร์มไม่มีช่องนี้แล้ว) · focus ที่ส่งมาเป็น undefined = กลับกลางภาพ
      saved = { ...old, ...input, id: old.id, sortOrder: old.sortOrder };
      return { ...d, slides: d.slides.map((s) => (s.id === old.id ? saved : s)) };
    }
    saved = { ...input, id: newId('slide'), sortOrder: nextOrder(d.slides.map((s) => s.sortOrder)) };
    return { ...d, slides: [...d.slides, saved] };
  });
  return saved;
}

export async function deleteSlide(id: string): Promise<void> {
  await updateDocument<Homepage>(NAME, DEFAULT_HOMEPAGE, (doc) => {
    const d = merge(doc);
    return { ...d, slides: d.slides.filter((s) => s.id !== id) };
  });
}

/** ภาพค่าตั้งต้น — แทนทั้งก้อน (focus ที่ไม่ส่ง = กลางภาพ) */
export async function saveFallback(fallback: HeroFallback): Promise<void> {
  await updateDocument<Homepage>(NAME, DEFAULT_HOMEPAGE, (doc) => ({ ...merge(doc), fallback }));
}

export async function saveAutoplay(seconds: number): Promise<void> {
  await updateDocument<Homepage>(NAME, DEFAULT_HOMEPAGE, (doc) => ({ ...merge(doc), autoplaySeconds: seconds }));
}

/** บันทึกป๊อปอัป — version ใหม่ทุกครั้ง ให้ลูกค้าที่เคยปิดเห็นอีกรอบ */
export async function savePopup(popup: Omit<HomePopup, 'version'>): Promise<void> {
  await updateDocument<Homepage>(NAME, DEFAULT_HOMEPAGE, (doc) => ({ ...merge(doc), popup: { ...popup, version: nowIso() } }));
}

/** ลากจัดลำดับสไลด์ (ส่งมาเฉพาะที่แสดงตามชิปได้) → เขียนเลขใหม่ทั้งชุด */
export async function reorderSlides(ids: string[]): Promise<void> {
  await updateDocument<Homepage>(NAME, DEFAULT_HOMEPAGE, (doc) => {
    const d = merge(doc);
    const order = mergeOrder(d.slides.map((s) => s.id), ids);
    const byId = new Map(d.slides.map((s) => [s.id, s]));
    return { ...d, slides: order.map((id, i) => ({ ...byId.get(id)!, sortOrder: orderValue(i) })) };
  });
}
