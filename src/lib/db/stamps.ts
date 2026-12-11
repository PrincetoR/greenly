import 'server-only';
import { cache } from 'react';
import { eq } from 'drizzle-orm';
import type { Stamp } from '@/lib/types';
import { db } from './client';
import { newId } from './ids';
import { mergeOrder, nextOrder, orderValue } from '@/lib/reorder';
import { fromStamp, toStamp } from './mappers';
import { stamps } from './schema';

export async function listStamps(opts: { activeOnly?: boolean } = {}): Promise<Stamp[]> {
  const q = db().select().from(stamps);
  const rows = opts.activeOnly ? await q.where(eq(stamps.active, true)) : await q;
  return rows.map(toStamp).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'th'));
}

/** ตราที่เปิดใช้ทั้งหมด — หน้าร้านเรียกจากหลายการ์ดในคำขอเดียว cache() ให้ query ครั้งเดียวต่อคำขอ */
export const loadStamps = cache(() => listStamps({ activeOnly: true }));

export async function findStamp(id: string): Promise<Stamp | undefined> {
  const [r] = await db().select().from(stamps).where(eq(stamps.id, id));
  return r && toStamp(r);
}

/** ตราใหม่ต่อท้ายสุด — ลำดับจัดด้วยการลากในหน้ารายการ */
export async function createStamp(input: Omit<Stamp, 'id' | 'sortOrder'>): Promise<Stamp> {
  const orders = (await db().select({ o: stamps.sortOrder }).from(stamps)).map((r) => r.o);
  const stamp: Stamp = { id: newId('s'), ...input, sortOrder: nextOrder(orders) };
  await db().insert(stamps).values(fromStamp(stamp));
  return stamp;
}

export async function updateStamp(id: string, patch: Partial<Omit<Stamp, 'id'>>): Promise<Stamp | undefined> {
  const [r] = await db().update(stamps).set(patch).where(eq(stamps.id, id)).returning();
  return r && toStamp(r);
}

export async function deleteStamp(id: string): Promise<void> {
  await db().delete(stamps).where(eq(stamps.id, id));
}

/** ลากจัดลำดับ: เขียนเลขใหม่ทั้งชุดใน transaction เดียว */
export async function reorderStamps(ids: string[]): Promise<void> {
  const all = await listStamps();
  const order = mergeOrder(all.map((s) => s.id), ids);
  await db().transaction(async (tx) => {
    for (const [i, id] of order.entries()) {
      if (all.find((s) => s.id === id)?.sortOrder !== orderValue(i)) await tx.update(stamps).set({ sortOrder: orderValue(i) }).where(eq(stamps.id, id));
    }
  });
}
