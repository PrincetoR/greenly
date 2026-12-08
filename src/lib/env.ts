import { z } from 'zod';

/**
 * ตัวแปรแวดล้อมทั้งหมดผ่านที่นี่ที่เดียว — ตรวจด้วย zod ครั้งแรกที่ถูกเรียก (lazy: สคริปต์ที่ไม่แตะ env ไม่ต้องตั้งครบ)
 * production ขาดตัวสำคัญ = throw ทันที ดีกว่าแอบใช้ค่าสำรองแล้วไปพังทีหลัง (เช่น session ปลอมได้เพราะ secret เดาง่าย)
 * ไม่ใส่ 'server-only' เพราะ proxy.ts และสคริปต์ใน scripts/ ใช้ด้วย — แต่ห้าม import จาก client component
 */
const isProd = process.env.NODE_ENV === 'production';

const flag = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v === 'true' || v === '1');

const schema = z.object({
  DATABASE_URL: z.string().url('DATABASE_URL ต้องเป็น postgres://… (ในเครื่องดู docker-compose.yml · Vercel ใช้ Neon)'),
  // dev มีค่าสำรองให้รันได้ทันที · production ต้องตั้งเองและยาวพอ
  SESSION_SECRET: isProd
    ? z.string().min(32, 'SESSION_SECRET ต้องยาวอย่างน้อย 32 ตัว (สร้างด้วย `openssl rand -hex 32`)')
    : z.string().min(1).default('dev-only-secret-not-for-production'),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  /**
   * โหมดสาธิต — เปิด: โชว์บัญชีสาธิตบนหน้า login, ปุ่ม social/สมัครสมาชิกหลอก, ชำระออนไลน์จำลอง (/pay + webhook mock),
   * ไทม์ไลน์พัสดุจำลอง + ปุ่มซิงก์ · ปิด (ค่าเริ่มต้น): ทุกอย่างข้างบนหายไป ชำระได้แค่ COD จนกว่าจะเชื่อม Beam API จริง
   */
  DEMO_MODE: flag,
  /** ช่วงพัฒนา: เข้าหลังบ้านได้โดยไม่ต้อง login (สิทธิ์ admin) — ใช้ผ่าน isOpenAdmin() เท่านั้น */
  OPEN_ADMIN: flag,
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`ตั้งค่า environment ไม่ครบ/ไม่ถูกต้อง:\n${lines}\nดูตัวอย่างใน .env.example`);
  }
  cached = parsed.data;
  return cached;
}

/** โหมดสาธิตเปิดอยู่ไหม — ใช้ตัดสินว่าจะโชว์/เปิดของจำลองหรือไม่ */
export const isDemo = (): boolean => env().DEMO_MODE;

/**
 * เปิดหลังบ้านโดยไม่ต้อง login ไหม — ต้องครบ 2 อย่าง: โหมดสาธิต · ตั้ง OPEN_ADMIN=true
 * ⚠️ เปิดบนเว็บสาธารณะ = ใครมีลิงก์ก็แก้ข้อมูลร้านและเห็นข้อมูลในออเดอร์ได้ (พี่ต่อยืนยันให้เปิดช่วงทดสอบ 2026-12-08)
 * ปิดกลับ: ตั้ง OPEN_ADMIN=false แล้ว deploy ใหม่ · ร้านจริงต้อง DEMO_MODE=false ซึ่งปิดให้เองอีกชั้น
 */
export const isOpenAdmin = (): boolean => env().DEMO_MODE && env().OPEN_ADMIN;
