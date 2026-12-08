import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';

export const dynamic = 'force-dynamic';

/**
 * ตรวจสุขภาพแบบอ่านอย่างเดียว (เปิด public ได้ ใช้กับ uptime monitor) — ไม่เขียน DB และไม่บอกค่าตั้งค่าใด ๆ
 * บอกแค่ DB ตอบไหม + ใช้เวลาเท่าไร + region ของ function (ไว้ดูว่าอยู่ใกล้ DB ไหม)
 */
export async function GET() {
  const t0 = Date.now();
  try {
    await db().execute(sql`select 1`);
    return NextResponse.json({ ok: true, dbMs: Date.now() - t0, region: process.env.VERCEL_REGION ?? null });
  } catch {
    return NextResponse.json({ ok: false, dbMs: Date.now() - t0 }, { status: 503 });
  }
}
