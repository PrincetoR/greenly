import 'server-only';
import { cache } from 'react';
import { readGuestId } from '@/lib/guest';
import { listOrdersByGuest } from '@/lib/db/orders';
import { normalizeCustomerKey } from '@/lib/pricing/usage';
import type { Order } from '@/lib/types';

/**
 * ลูกค้าบนเครื่องนี้ (ไม่มีบัญชี — พี่ต่อ 2026-12-27 เลือกผูกเครดิต/รีวิว/บทความกับเบอร์โทร)
 * เครื่องเป็น "ของเบอร์ไหน" ได้ด้วยออเดอร์ที่สั่งจากเครื่องนี้ หรือที่ดึงมาด้วยเลขที่ + เบอร์ (claimOrder)
 * → คนที่รู้แค่เบอร์คนอื่นใช้เครดิต/แก้บทความของเขาไม่ได้
 */
export const myOrders = cache(async (): Promise<Order[]> => {
  const guestId = await readGuestId();
  return guestId ? listOrdersByGuest(guestId) : [];
});

/** เลขลูกค้าที่เครื่องนี้พิสูจน์แล้ว (ล่าสุดก่อน) */
export function customerKeysOf(orders: Order[]): string[] {
  const keys: string[] = [];
  for (const o of orders) {
    const k = normalizeCustomerKey(o.customer.phone);
    if (k && !keys.includes(k)) keys.push(k);
  }
  return keys;
}

export interface PurchasedItem {
  orderId: string;
  orderNo: string;
  productId: string;
  name: string;
  image: string | null;
  customerKey: string;
  customerName: string;
  /** วันที่ออเดอร์สำเร็จ (ISO) */
  doneAt: string;
}

/**
 * สินค้าที่ซื้อสำเร็จแล้ว (ออเดอร์ done) — รีวิวได้ตัวละครั้งต่อออเดอร์ · เขียนบทความได้ตัวละบทความ
 * ของแถมไม่นับ (ไม่ได้ตั้งใจซื้อ) · สินค้าเดียวกันหลายออเดอร์แยกแถวตามออเดอร์ ใหม่สุดก่อน
 */
export function purchasedItems(orders: Order[]): PurchasedItem[] {
  const out: PurchasedItem[] = [];
  for (const o of orders) {
    if (o.status !== 'done') continue;
    const key = normalizeCustomerKey(o.customer.phone);
    if (!key) continue;
    const doneAt = [...o.history].reverse().find((e) => e.type === 'done')?.at ?? o.updatedAt;
    const seen = new Set<string>();
    for (const l of o.lines) {
      if (l.isGift || seen.has(l.productId)) continue;
      seen.add(l.productId);
      out.push({ orderId: o.id, orderNo: o.orderNo, productId: l.productId, name: l.name, image: l.image, customerKey: key, customerName: o.customer.name, doneAt });
    }
  }
  return out.sort((a, b) => b.doneAt.localeCompare(a.doneAt));
}
