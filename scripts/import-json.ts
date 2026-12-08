/**
 * ย้ายข้อมูลจากไฟล์ JSON สมัย prototype (data/*.json) เข้า DB — แทนที่ข้อมูลเดิมในตารางที่มีไฟล์
 *   npm run db:import-json -- ./path/to/data     (ค่าเริ่มต้น ./data)
 * ไฟล์ที่ไม่มีข้าม · ใช้ครั้งเดียวตอนย้าย หรือดึงข้อมูลจาก backup แบบ JSON
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { closeDb } from '../src/lib/db/client';
import { COLLECTION_NAMES, replaceCollection } from '../src/lib/db/collections';

async function main() {
  const dir = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'data');
  for (const name of COLLECTION_NAMES) {
    const file = path.join(dir, `${name}.json`);
    if (!existsSync(file)) continue;
    // รูปข้อมูลสาธิตย้ายจาก public/uploads/seed/ ไป public/seed/ แล้ว — แก้ path ในข้อมูลเก่าให้ตรง
    const value = JSON.parse(readFileSync(file, 'utf8').replaceAll('"/uploads/seed/', '"/seed/'));
    await replaceCollection(name, value);
    console.log(`  ${name}: ${Array.isArray(value) ? `${value.length} แถว` : 'ok'}`);
  }
  console.log(`import-json: เรียบร้อยจาก ${dir}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
