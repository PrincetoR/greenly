/**
 * รันไฟล์ e2e เรียงลำดับกับ DB ที่ใช้ dev จริง (สินค้า Giffarine) — ไม่ล้าง/ไม่ seed ทับ (พี่ต่อ 2026-12-13: ตกใจรูปสินค้าหาย)
 *   npm run e2e              ทุกไฟล์
 *   npm run e2e -- 05 11     เฉพาะไฟล์ที่ขึ้นต้นด้วยเลขนั้น
 * ก่อนเริ่มเก็บทุกตารางไว้ใน .cache/e2e-snapshot · ก่อนแต่ละไฟล์ตั้งข้อมูลทดสอบบนสินค้าจริงด้วย scripts/e2e-fixture.ts
 * (ราคา/คงเหลือของสินค้าที่เทสต์ใช้ โปร/บทความ/ผู้ใช้สาธิต ออเดอร์ว่าง) · หลังแต่ละไฟล์คืนกลับ — ข้อมูล dev กลับมาครบ
 * ไฟล์ที่ต้องมีประวัติออเดอร์ (HISTORY) ได้ออเดอร์ย้อนหลังจากสินค้าจริง
 * รูปที่เทสต์อัปโหลดใน public/uploads ลบทิ้งหลังแต่ละไฟล์ · รันค้าง/กด Ctrl-C แล้ว snapshot ยังอยู่ → รอบหน้าคืนให้ก่อนเริ่ม
 */
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SNAP = path.join(ROOT, '.cache', 'e2e-snapshot');
const UPLOADS = path.join(ROOT, 'public', 'uploads');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const TSX = path.join(ROOT, 'node_modules', '.bin', 'tsx');
const HISTORY = ['14-'];
const fixture = (f) => execFileSync(TSX, ['--env-file-if-exists=.env.local', 'scripts/e2e-fixture.ts', ...(HISTORY.some((h) => f.startsWith(h)) ? ['--history'] : [])], { cwd: ROOT, stdio: 'inherit' });
const snapshot = (cmd) => execFileSync(TSX, ['--env-file-if-exists=.env.local', 'scripts/e2e-snapshot.ts', cmd, SNAP], { cwd: ROOT, stdio: 'inherit' });

const listFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map((f) => path.join(dir, String(f))) : []);
const uploadsBefore = new Set(listFiles(UPLOADS));
const dropNewUploads = () => {
  for (const f of listFiles(UPLOADS)) if (!uploadsBefore.has(f) && fs.statSync(f).isFile()) fs.rmSync(f);
};

(async () => {
  // เทสต์ตรวจการ login/สิทธิ์ — เซิร์ฟเวอร์ที่เปิด OPEN_ADMIN เข้าหลังบ้านได้เลย ผลจะผิดทั้งชุด
  const admin = await fetch(`${BASE}/admin`, { redirect: 'manual' }).catch(() => null);
  if (!admin) throw new Error(`ต่อ ${BASE} ไม่ได้ — เปิด dev server ก่อน (หรือตั้ง BASE)`);
  if (admin.status === 200) throw new Error(`${BASE} เปิด OPEN_ADMIN อยู่ (เข้า /admin ได้โดยไม่ login) — ตั้ง OPEN_ADMIN=false แล้วรัน server ใหม่ก่อนรัน e2e`);

  if (fs.existsSync(SNAP)) {
    console.log('พบ snapshot จากรอบก่อนที่จบไม่ครบ → คืนข้อมูลก่อนเริ่ม');
    snapshot('restore');
  } else {
    snapshot('save');
  }

  const only = process.argv.slice(2);
  const files = fs
    .readdirSync(__dirname)
    .filter((f) => /^\d\d-.*\.js$/.test(f) && (only.length === 0 || only.some((n) => f.startsWith(n))))
    .sort();
  let interrupted = false;
  process.on('SIGINT', () => (interrupted = true)); // ให้คืนข้อมูลก่อนออก

  const summary = [];
  for (const f of files) {
    if (interrupted) break;
    try {
      fixture(f);
    } catch {
      snapshot('restore');
      throw new Error(`ตั้งข้อมูลทดสอบไม่ได้ (${f}) — คืนข้อมูล dev แล้ว`);
    }
    const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', env: process.env });
    snapshot('restore');
    dropNewUploads();
    const out = r.stdout + r.stderr;
    const pass = (out.match(/✅/g) ?? []).length;
    const fail = (out.match(/❌|💥/g) ?? []).length;
    console.log(`\n=== ${f} · ✅ ${pass} · ❌ ${fail}`);
    if (fail) console.log(out.split('\n').filter((l) => /❌|💥|at .*e2e\//.test(l)).join('\n'));
    summary.push({ f, pass, fail });
  }
  fs.rmSync(SNAP, { recursive: true, force: true });
  console.log('\n' + summary.map((s) => `${s.fail ? '❌' : '✅'} ${s.f} ${s.pass}/${s.pass + s.fail}`).join('\n'));
  if (interrupted) console.log('หยุดกลางทาง — คืนข้อมูลแล้ว');
  process.exit(summary.some((s) => s.fail) || interrupted ? 1 : 0);
})().catch((e) => {
  console.error('💥', e.message);
  process.exit(1);
});
