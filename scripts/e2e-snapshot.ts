/**
 * เก็บ/คืนข้อมูลทุกตารางของ DB ในเครื่องรอบการรัน e2e — e2e รันกับ DB ที่ใช้ dev จริง (สินค้า Giffarine) ไม่ล้างทิ้ง (พี่ต่อ 2026-12-13)
 *   tsx scripts/e2e-snapshot.ts save <dir>     → เขียน <dir>/<collection>.json ทุกตาราง
 *   tsx scripts/e2e-snapshot.ts restore <dir>  → ใส่ทุกตารางกลับจากไฟล์ (เทสต์แก้อะไรไว้ก็กลับเป็นเดิม)
 * ใช้กับ DB ในเครื่องเท่านั้น — restore = ลบทั้งตารางแล้วใส่ใหม่
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { closeDb } from '../src/lib/db/client';
import { COLLECTION_NAMES, exportCollection, replaceCollection } from '../src/lib/db/collections';
import { env } from '../src/lib/env';

async function main() {
  const [cmd, dir] = process.argv.slice(2);
  if (!dir || (cmd !== 'save' && cmd !== 'restore')) throw new Error('ใช้: e2e-snapshot.ts save|restore <dir>');
  const host = new URL(env().DATABASE_URL).hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') throw new Error(`e2e ใช้กับ DB ในเครื่องเท่านั้น (ตอนนี้ชี้ ${host})`);
  if (cmd === 'save') {
    mkdirSync(dir, { recursive: true });
    for (const name of COLLECTION_NAMES) writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(await exportCollection(name)));
    return;
  }
  // ทีละตาราง ลำดับเดียวกับ seed (แต่ละตัวเป็น transaction ของตัวเอง)
  // snapshot ที่ค้างจากรุ่นก่อนเพิ่มตาราง (Ctrl-C) ไม่มีไฟล์ของตารางใหม่ — ข้ามไป ตารางนั้นคงเดิม
  for (const name of COLLECTION_NAMES) {
    const file = path.join(dir, `${name}.json`);
    if (existsSync(file)) await replaceCollection(name, JSON.parse(readFileSync(file, 'utf8')));
  }
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
