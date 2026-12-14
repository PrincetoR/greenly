'use client';

import { useSyncExternalStore } from 'react';

/**
 * pathname ปลายทางที่กำลังโหลดอยู่ (null = ไม่มี) — TopLine เป็นคนตั้ง/ล้าง (รู้ว่าเมื่อไรหน้าใหม่ + รูปในจอมาครบ)
 * เมนู header อ่านค่านี้ ให้เส้นใต้เมนูย้ายไปวิ่งใต้เมนูปลายทางทันทีที่กด แล้วค่อยขึ้นจุดตอนโหลดเสร็จ (พี่ต่อ 2026-12-13)
 */
let pending: string | null = null;
const listeners = new Set<() => void>();

export function setPendingPath(path: string | null) {
  if (pending === path) return;
  pending = path;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function usePendingPath() {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => null,
  );
}

/**
 * สลับหมวดในหน้ารายการเดิม (สินค้า/โปรโมชัน) — ช่องค้นหา dropdown แผงหมวดอยู่กับที่ ไม่ถูกแทนด้วยโครงทั้งหน้า (พี่ต่อ 2026-12-13 "ทำไมทำเหมือนโหลดใหม่")
 * key = listingKey ของปลายทาง: แผงหมวด/ชื่อหน้า/จำนวน ย้ายไปปลายทางทันทีที่กด · skeleton = หน้ายังไม่มาเกินเวลาหน่วง ให้แทนเฉพาะการ์ดด้วยโครง
 * SlowNavigation ตั้ง · หน้ารายการที่ key ตรงกันมาถึงแล้วเป็นคนล้าง (ListingBody)
 */
export type ListingPending = { key: string; skeleton: boolean } | null;
let listing: ListingPending = null;
const listingListeners = new Set<() => void>();

export function setListingPending(next: ListingPending) {
  if (listing?.key === next?.key && listing?.skeleton === next?.skeleton) return;
  listing = next;
  listingListeners.forEach((l) => l());
}

export const getListingPending = () => listing;

const subscribeListing = (l: () => void) => {
  listingListeners.add(l);
  return () => listingListeners.delete(l);
};

export function useListingPending() {
  return useSyncExternalStore(
    subscribeListing,
    () => listing,
    () => null,
  );
}

/**
 * การ์ดชุดแรกของหน้ารายการที่เพิ่งสลับหมวดมาจะทยอยขึ้นครบเมื่อไร (performance.now) — ListingBody ตั้ง
 * ชื่อหน้าใช้เริ่มนับจำนวนรายการหลังการ์ดขึ้นครบ (พี่ต่อ 2026-12-14)
 */
export type ListingReveal = { key: string; doneAt: number } | null;
let reveal: ListingReveal = null;
const revealListeners = new Set<() => void>();

export function setListingReveal(next: ListingReveal) {
  reveal = next;
  revealListeners.forEach((l) => l());
}

export function useListingReveal() {
  return useSyncExternalStore(
    (l) => {
      revealListeners.add(l);
      return () => revealListeners.delete(l);
    },
    () => reveal,
    () => null,
  );
}
