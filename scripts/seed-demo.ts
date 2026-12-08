/**
 * ใส่ข้อมูลสาธิตให้เองตอน build บน Vercel — เฉพาะ DEMO_MODE=true และ DB ยังไม่เคยมีผู้ใช้
 * ร้านจริง (DEMO_MODE=false) หรือ DB ที่มีข้อมูลแล้วจะไม่ถูกแตะ จึงปล่อยไว้ใน vercel-build ได้ถาวร
 * ใช้ตาราง users เป็นตัวบอก เพราะ seed เขียนเป็นลำดับท้าย ๆ — ถ้าล้มกลางทาง build ถัดไปจะทำใหม่
 */
import { execSync } from 'node:child_process';
import { closeDb, db } from '../src/lib/db/client';
import { users } from '../src/lib/db/schema';
import { isDemo } from '../src/lib/env';

async function main() {
  if (!isDemo()) return console.log('seed-demo: ข้าม (ไม่ใช่ DEMO_MODE)');
  const existing = await db().select({ id: users.id }).from(users).limit(1);
  if (existing.length > 0) return console.log('seed-demo: ข้าม (มีข้อมูลอยู่แล้ว)');
  console.log('seed-demo: ฐานข้อมูลว่าง กำลังใส่ข้อมูลสาธิต');
  execSync('npm run seed -- --yes-wipe-remote', { stdio: 'inherit' });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
