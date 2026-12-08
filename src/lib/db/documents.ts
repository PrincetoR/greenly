import { eq, sql } from 'drizzle-orm';
import { db } from './client';
import { documents } from './schema';

/** เอกสารเดี่ยวทั้งร้าน (settings · homepage) — ไม่มีแถว = คืน fallback */
export async function readDocument<T>(name: string, fallback: T): Promise<T> {
  const rows = await db().select({ data: documents.data }).from(documents).where(eq(documents.name, name));
  return rows.length ? (rows[0].data as T) : fallback;
}

/**
 * แก้ทั้งก้อนแบบ atomic — ล็อกแถวด้วย FOR UPDATE ให้คนที่บันทึกพร้อมกันรอคิว (ไม่ทับกันข้าม instance)
 * แถวยังไม่มีให้สร้างจาก fallback ก่อน แล้วค่อยล็อก
 */
export async function updateDocument<T>(name: string, fallback: T, fn: (doc: T) => T | Promise<T>): Promise<T> {
  return db().transaction(async (tx) => {
    await tx.insert(documents).values({ name, data: fallback }).onConflictDoNothing();
    const [row] = await tx.select({ data: documents.data }).from(documents).where(eq(documents.name, name)).for('update');
    const next = await fn(row.data as T);
    await tx.update(documents).set({ data: next, updatedAt: sql`now()` }).where(eq(documents.name, name));
    return next;
  });
}
