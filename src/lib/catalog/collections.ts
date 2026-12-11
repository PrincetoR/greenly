import type { CategoryIconName } from '@/lib/types';

/**
 * กลุ่มสินค้าพิเศษในแผงข้างหน้า สินค้าทั้งหมด/โปรโมชัน (พี่ต่อ 2026-12-10) — ต่อจาก "ทั้งหมด" ก่อนรายการหมวด
 * pure module: ใช้ได้ทั้ง server และ client (โครงหน้าตอนโหลด)
 */
export const COLLECTIONS = [
  { key: 'featured', label: 'สินค้าแนะนำ', icon: 'star' },
  { key: 'bestsellers', label: 'สินค้าขายดี', icon: 'crown' },
  { key: 'new', label: 'สินค้าใหม่', icon: 'sparkles' },
] as const satisfies readonly { key: string; label: string; icon: CategoryIconName }[];

export type CollectionKey = (typeof COLLECTIONS)[number]['key'];

export const isCollection = (v: unknown): v is CollectionKey => COLLECTIONS.some((c) => c.key === v);
export const collectionOf = (key: CollectionKey) => COLLECTIONS.find((c) => c.key === key)!;

/** สินค้าขายดี/สินค้าใหม่เป็นอันดับ ไม่ใช่ทั้งร้าน — ตัดที่เท่านี้ (2 ชุดของการโหลดหน้ารายการ) */
export const COLLECTION_SIZE = 24;
