import type { CategoryIconName } from '@/lib/types';

/**
 * กลุ่มสินค้าพิเศษในแผงข้างหน้า สินค้าทั้งหมด/โปรโมชัน (พี่ต่อ 2026-12-10) — ต่อจาก "ทั้งหมด" ก่อนรายการหมวด
 * pure module: ใช้ได้ทั้ง server และ client (โครงหน้าตอนโหลด)
 * label = คำในแผง/dropdown ชุดเดียวกับหน้าบทความ (พี่ต่อ 2026-12-27 "ใช้คำเดียวกัน") — "ยอดนิยม" เพราะบทความไม่ได้ขาย
 * title = ชื่อหน้า มีคำนำหน้าแบบ "สินค้าทั้งหมด" · หลังบ้านใช้ title เพราะอยู่ปนกับชื่อหมวด
 */
export const COLLECTIONS = [
  { key: 'featured', label: 'แนะนำ', title: 'สินค้าแนะนำ', icon: 'star' },
  { key: 'bestsellers', label: 'ยอดนิยม', title: 'สินค้ายอดนิยม', icon: 'crown' },
  { key: 'new', label: 'มาใหม่', title: 'สินค้ามาใหม่', icon: 'sparkles' },
] as const satisfies readonly { key: string; label: string; title: string; icon: CategoryIconName }[];

export type CollectionKey = (typeof COLLECTIONS)[number]['key'];

export const isCollection = (v: unknown): v is CollectionKey => COLLECTIONS.some((c) => c.key === v);
export const collectionOf = (key: CollectionKey) => COLLECTIONS.find((c) => c.key === key)!;

/** สินค้าขายดี/สินค้าใหม่เป็นอันดับ ไม่ใช่ทั้งร้าน — ตัดที่เท่านี้ (2 ชุดของการโหลดหน้ารายการ) */
export const COLLECTION_SIZE = 24;
