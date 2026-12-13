'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/auth/session';
import { saveTheme } from '@/lib/db/theme';
import { normalizeHex, THEME_TOKENS } from '@/lib/theme';
import type { FormState } from '@/lib/validation/common';

export async function updateTheme(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission('settings.manage');
  const values: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const t of THEME_TOKENS) {
    const raw = String(formData.get(t.key) ?? '');
    values[t.key] = raw;
    const hex = normalizeHex(raw);
    if (hex) values[t.key] = hex;
    else errors[t.key] = 'ใส่รหัสสีแบบ #RRGGBB';
  }
  if (Object.keys(errors).length) return { errors, values };

  await saveTheme(values);
  // สีอยู่ที่ root layout — ล้างทุกหน้า (รวมหน้าที่จำไว้ 3 นาที) ให้เห็นสีใหม่ทันที
  revalidatePath('/', 'layout');
  return { ok: true, message: 'บันทึกสีเว็บไซต์แล้ว — มีผลทั้งเว็บ', values };
}
