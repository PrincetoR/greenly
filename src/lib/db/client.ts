import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '@/lib/env';
import * as schema from './schema';

/**
 * connection pool ตัวเดียวต่อ process — ใช้ได้ทั้งในเครื่อง (Postgres ใน Docker) และ Neon บน Vercel (ใช้ URL แบบ -pooler)
 * เก็บไว้บน globalThis เพราะ next dev โหลดโมดูลใหม่ทุกครั้งที่แก้ไฟล์ → ไม่งั้น pool งอกใหม่จน connection เต็ม
 * ไม่ใส่ 'server-only' เพราะ scripts/ (seed, migrate, e2e) ใช้ไฟล์นี้ด้วย — โมดูลใน lib/db/ ที่ UI เรียกมี server-only กันไว้แล้ว
 */
export type Db = NodePgDatabase<typeof schema>;
/** ใช้ได้ทั้ง db และ tx ใน transaction */
export type DbOrTx = Db | Parameters<Parameters<Db['transaction']>[0]>[0];

const g = globalThis as unknown as { __ecPool?: Pool; __ecDb?: Db };

export function db(): Db {
  if (!g.__ecDb) {
    g.__ecPool = new Pool({
      connectionString: env().DATABASE_URL,
      // serverless: instance หนึ่งรับไม่กี่ request พร้อมกัน — pool เล็ก ปิด connection ว่างไว เผื่อ instance ถูกแช่แข็ง
      max: 5,
      idleTimeoutMillis: 10_000,
    });
    g.__ecDb = drizzle(g.__ecPool, { schema });
  }
  return g.__ecDb;
}

/** ปิด pool — สคริปต์ CLI เรียกตอนจบ ไม่งั้น process ค้าง */
export async function closeDb(): Promise<void> {
  await g.__ecPool?.end();
  g.__ecPool = undefined;
  g.__ecDb = undefined;
}
