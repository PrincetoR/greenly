import 'server-only';
import { eq } from 'drizzle-orm';
import type { Category } from '@/lib/types';
import { db } from './client';
import { newId } from './ids';
import { mergeOrder, nextOrder, orderValue } from '@/lib/reorder';
import { fromCategory, toCategory } from './mappers';
import { categories } from './schema';

export async function listCategories(opts: { activeOnly?: boolean } = {}): Promise<Category[]> {
  const q = db().select().from(categories);
  const rows = opts.activeOnly ? await q.where(eq(categories.active, true)) : await q;
  // เรียงชื่อด้วย localeCompare('th') ใน JS — collation ภาษาไทยของ Postgres ขึ้นกับ locale ของเครื่อง DB
  return rows.map(toCategory).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'th'));
}

export async function findCategory(id: string): Promise<Category | undefined> {
  const [r] = await db().select().from(categories).where(eq(categories.id, id));
  return r && toCategory(r);
}

export async function findCategoryBySlug(slug: string): Promise<Category | undefined> {
  const [r] = await db().select().from(categories).where(eq(categories.slug, slug));
  return r && toCategory(r);
}

/** หมวดใหม่ต่อท้ายสุด — ลำดับจัดด้วยการลากในหน้ารายการ ไม่มีช่องกรอกแล้ว */
export async function createCategory(input: Omit<Category, 'id' | 'sortOrder'>): Promise<Category> {
  const orders = (await db().select({ o: categories.sortOrder }).from(categories)).map((r) => r.o);
  const category: Category = { id: newId('c'), ...input, sortOrder: nextOrder(orders) };
  await db().insert(categories).values(fromCategory(category));
  return category;
}

export async function updateCategory(id: string, patch: Partial<Omit<Category, 'id'>>): Promise<Category | undefined> {
  const [r] = await db().update(categories).set(patch).where(eq(categories.id, id)).returning();
  return r && toCategory(r);
}

export async function deleteCategory(id: string): Promise<void> {
  await db().delete(categories).where(eq(categories.id, id));
}

/** ลากจัดลำดับ: เขียนเลขใหม่ทั้งชุดใน transaction เดียว (10, 20, 30 …) */
export async function reorderCategories(ids: string[]): Promise<void> {
  const all = await listCategories();
  const order = mergeOrder(all.map((c) => c.id), ids);
  await db().transaction(async (tx) => {
    for (const [i, id] of order.entries()) {
      if (all.find((c) => c.id === id)?.sortOrder !== orderValue(i)) await tx.update(categories).set({ sortOrder: orderValue(i) }).where(eq(categories.id, id));
    }
  });
}
