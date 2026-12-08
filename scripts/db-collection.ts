/**
 * อ่าน/เขียนทั้ง collection เป็น JSON ผ่าน stdout/stdin — ให้ e2e (CommonJS, sync) ตรวจ/เตรียมข้อมูลได้เหมือนสมัยอ่านไฟล์ data/*.json
 *   tsx scripts/db-collection.ts read orders            → JSON ทาง stdout
 *   echo '[]' | tsx scripts/db-collection.ts write orders
 * ห้ามใช้กับ production — มีไว้ทดสอบ (write = ลบทั้งตารางแล้วใส่ใหม่)
 */
import { readFileSync } from 'node:fs';
import { closeDb } from '../src/lib/db/client';
import { exportCollection, isCollectionName, replaceCollection } from '../src/lib/db/collections';

async function main() {
  const [cmd, name] = process.argv.slice(2);
  if (!name || !isCollectionName(name) || (cmd !== 'read' && cmd !== 'write')) {
    throw new Error('ใช้: db-collection.ts read|write <collection>');
  }
  if (cmd === 'read') {
    process.stdout.write(JSON.stringify(await exportCollection(name)));
    return;
  }
  await replaceCollection(name, JSON.parse(readFileSync(0, 'utf8')));
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
