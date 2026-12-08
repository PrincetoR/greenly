import { randomBytes } from 'node:crypto';

/** id อ่านง่าย: "p-3f9a1c07" — hex ล้วนให้ความยาวคงที่เสมอ (base64url ตัดทิ้งแล้วความยาวไม่แน่นอน เคยทำ regex พังแบบสุ่ม) */
export function newId(prefix: string): string {
  return `${prefix}-${randomBytes(4).toString('hex')}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
