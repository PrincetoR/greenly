import 'server-only';
import { cache } from 'react';
import { cleanTheme, type ThemeColors } from '@/lib/theme';
import { readDocument, updateDocument } from './documents';

const NAME = 'theme';

/** ธีมที่ร้านตั้งไว้ (เฉพาะสีที่ต่างจากค่าเริ่มต้น) — cache ต่อ request เพราะ layout กับ viewport อ่านซ้ำ */
export const getTheme = cache(async (): Promise<ThemeColors> => {
  // DB ยังไม่พร้อม (เช่นตอน build ที่ไม่มี DATABASE_URL) ให้ใช้สีใน globals.css ไปก่อน ไม่ให้ทั้งเว็บล้มเพราะธีม
  const stored = await readDocument<Record<string, unknown>>(NAME, {}).catch(() => ({}));
  return cleanTheme(stored);
});

/** เขียนทับทั้งชุด — ธีมเป็นชุดสีที่ต้องเข้ากัน ไม่ผสานกับของเดิมทีละตัว */
export async function saveTheme(theme: ThemeColors): Promise<ThemeColors> {
  const next = cleanTheme(theme);
  await updateDocument<ThemeColors>(NAME, {}, () => next);
  return next;
}
