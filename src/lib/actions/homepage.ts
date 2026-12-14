'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requirePermission } from '@/lib/auth/session';
import { DEFAULT_FALLBACK_IMAGE, deleteSlide as dbDeleteSlide, reorderSlides as dbReorderSlides, saveAutoplay, saveFallback as dbSaveFallback, savePopup as dbSavePopup, upsertSlide } from '@/lib/db/homepage';
import { storeImage } from '@/lib/image-store';
import type { FocusPoint } from '@/lib/types';
import { UPLOADED_IMAGE, checkbox, fieldErrors, formValues, intInput, type FormState } from '@/lib/validation/common';

/** path ในเว็บ (/…) หรือ URL http(s) · ว่าง = ไม่ลิงก์ */
const hrefInput = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\//.test(v), 'ต้องขึ้นต้นด้วย / หรือ https://');
const imageInput = z.string().trim().regex(UPLOADED_IMAGE, 'กรุณาอัปโหลดรูป');

/**
 * ร่างจากหน้าออกแบบโฆษณา (canvas) ส่งมาเป็น data URL — ตรวจช่องอื่นด้วยที่อยู่สมมติก่อน ผ่านแล้วค่อยเก็บรูปจริง
 * (ยกเลิก/กรอกผิด = ไม่มีไฟล์ค้าง แบบร่างสติกเกอร์) · เพดานตาม bodySizeLimit 4 MB
 */
const DRAFT_IMAGE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+=*)$/;
const DRAFT_PLACEHOLDER = '/uploads/draft.webp';

function readDraft(formData: FormData): { raw: string; draft: RegExpExecArray | null } {
  const raw = String(formData.get('image') ?? '').trim();
  return { raw, draft: raw.length <= 4_000_000 ? DRAFT_IMAGE.exec(raw) : null };
}

/** เก็บรูปร่างตอนบันทึก — ไม่ใช่ร่าง = คืนค่าเดิม */
async function storeDraft(draft: RegExpExecArray | null, image: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  if (!draft) return { ok: true, path: image };
  return storeImage(new Uint8Array(Buffer.from(draft[2], 'base64')), draft[1], 'photo');
}

/** จุดที่ให้เห็นตอนครอป (% 0–100) จากช่องซ่อน <prefix>X/<prefix>Y · กลางภาพหรือค่าเพี้ยน = undefined (ไม่เก็บ) */
function focusInput(formData: FormData, prefix: string): FocusPoint | undefined {
  const read = (k: string) => {
    const n = Number(formData.get(`${prefix}${k}`));
    return Number.isFinite(n) ? Math.round(Math.min(100, Math.max(0, n)) * 10) / 10 : 50;
  };
  const p = { x: read('X'), y: read('Y') };
  return p.x === 50 && p.y === 50 ? undefined : p;
}

const slideSchema = z.object({
  image: imageInput,
  href: hrefInput,
  active: checkbox,
  slot: z.enum(['main', 'side'], { message: 'เลือกตำแหน่ง' }),
});

export async function saveSlide(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('settings.manage');
  const id = String(formData.get('id') ?? '');
  const { raw, draft } = readDraft(formData);
  const parsed = slideSchema.safeParse({
    image: draft ? DRAFT_PLACEHOLDER : raw,
    href: formData.get('href') ?? '',
    active: formData.get('active'),
    slot: formData.get('slot') ?? 'main',
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };
  const focus = focusInput(formData, 'focus');
  // focusMobile มีเฉพาะสไลด์ใหญ่ (ภาพขวาใช้จุดเดียวทุกจอ)
  const focusMobile = parsed.data.slot === 'main' ? focusInput(formData, 'focusMobile') : undefined;
  const stored = await storeDraft(draft, parsed.data.image);
  if (!stored.ok) return { errors: { image: stored.error }, values: formValues(formData) };
  await upsertSlide({ ...parsed.data, image: stored.path, focus, focusMobile, id: id || undefined });
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?saved=slide');
}

/**
 * ภาพค่าตั้งต้น (ลำดับ 0) — ไม่มีช่องเปิด/ปิด ไม่มีลบ (พี่ต่อ 2026-12-11) · ลบรูปออกแล้วบันทึก = กลับไปใช้รูปตั้งต้นของระบบ
 */
export async function saveFallback(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('settings.manage');
  const { raw, draft } = readDraft(formData);
  const image = raw ? imageInput.safeParse(draft ? DRAFT_PLACEHOLDER : raw) : null;
  const href = hrefInput.safeParse(formData.get('href') ?? '');
  const errors: Record<string, string> = {};
  if (image && !image.success) errors.image = 'กรุณาอัปโหลดรูป';
  if (!href.success) errors.href = href.error.issues[0]?.message ?? 'ลิงก์ไม่ถูกต้อง';
  if (Object.keys(errors).length) return { errors, values: formValues(formData) };
  const stored = await storeDraft(draft, image?.success ? image.data : DEFAULT_FALLBACK_IMAGE);
  if (!stored.ok) return { errors: { image: stored.error }, values: formValues(formData) };
  await dbSaveFallback({ image: stored.path, href: href.data!, focus: focusInput(formData, 'focus'), focusMobile: focusInput(formData, 'focusMobile') });
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?saved=default');
}

/** ลากจัดลำดับสไลด์ในรายการ — ไม่ redirect */
export async function reorderSlides(ids: string[]): Promise<void> {
  await requirePermission('settings.manage');
  await dbReorderSlides(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, 200) : []);
  revalidatePath('/', 'layout');
}

export async function deleteSlide(formData: FormData): Promise<void> {
  await requirePermission('settings.manage');
  await dbDeleteSlide(String(formData.get('id') ?? ''));
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?saved=deleted');
}

export async function updateAutoplay(formData: FormData): Promise<void> {
  await requirePermission('settings.manage');
  const sec = Number.parseInt(String(formData.get('autoplaySeconds') ?? ''), 10);
  await saveAutoplay(Number.isInteger(sec) && sec >= 0 && sec <= 60 ? sec : 5);
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?saved=autoplay');
}

const popupSchema = z.object({
  enabled: checkbox,
  free: checkbox,
  image: z.preprocess((v) => (typeof v === 'string' && v.trim() ? v.trim() : null), imageInput.nullable()),
  href: hrefInput,
  width: intInput({ min: 280, max: 1200, label: 'ความกว้าง' }),
  frequency: z.enum(['once', 'daily', 'always'], { message: 'เลือกความถี่' }),
});

export async function savePopup(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('settings.manage');
  const { raw, draft } = readDraft(formData);
  const parsed = popupSchema.safeParse({
    enabled: formData.get('enabled'),
    free: formData.get('free'),
    image: draft ? DRAFT_PLACEHOLDER : raw,
    href: formData.get('href') ?? '',
    width: formData.get('width') ?? '480',
    frequency: formData.get('frequency'),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };
  // ป๊อปอัปเป็นรูปอย่างเดียว (ข้อความอยู่ในรูป) — เปิดใช้ต้องมีรูป
  if (parsed.data.enabled && !parsed.data.image) return { errors: { image: 'อัปโหลดรูปก่อนเปิดป๊อปอัป' }, values: formValues(formData) };
  const stored = parsed.data.image ? await storeDraft(draft, parsed.data.image) : null;
  if (stored && !stored.ok) return { errors: { image: stored.error }, values: formValues(formData) };
  await dbSavePopup({ ...parsed.data, image: stored?.path ?? null, title: '', body: '' });
  revalidatePath('/', 'layout');
  redirect('/admin/homepage?saved=popup');
}
