import type { FocusPoint } from './types';

/**
 * ร่างโฆษณาจากหน้าออกแบบ → ฟอร์มในหน้าโฆษณา (sessionStorage แบบร่างสติกเกอร์)
 * รูปเป็น data URL ยังไม่อัปโหลด — server เก็บไฟล์ตอนกดบันทึกเท่านั้น
 */
export const AD_DRAFT_KEY = 'ad-draft';

export interface AdDraft {
  image: string;
  /** ภาพเล็กด้านขวา: ครึ่งที่เห็นตอนแสดงภาพเดียว */
  focus?: FocusPoint;
  /** ป๊อปอัปรูปทรงอิสระ (PNG พื้นโปร่ง ไม่มีกรอบ) */
  free?: boolean;
}

const point = (v: unknown): FocusPoint | undefined => {
  const p = v as FocusPoint | undefined;
  return p && typeof p.x === 'number' && typeof p.y === 'number' ? { x: p.x, y: p.y } : undefined;
};

export function parseAdDraft(raw: string | null): AdDraft | null {
  try {
    const d = JSON.parse(raw ?? 'null') as Partial<AdDraft> | null;
    if (!d || typeof d.image !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(d.image)) return null;
    return { image: d.image, focus: point(d.focus), free: d.free === true };
  } catch {
    return null;
  }
}
