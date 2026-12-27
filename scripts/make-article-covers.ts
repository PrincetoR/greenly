/**
 * ปกบทความสาธิต → public/seed/art-<id>.webp — พี่ต่อ 2026-12-27 (ปกมีข้อความ + แก้ต่อในหลังบ้านได้)
 * วาดด้วยตัววาดของเว็บเอง (renderAd ใน components/admin/ad-canvas — ตัวเดียวกับหน้าเขียนบทความลูกค้าและหลังบ้าน)
 * จาก coverDesign ใน scripts/demo-articles.ts → เปิดแก้ในหลังบ้านแล้ววาดใหม่ได้หน้าตาเดิม
 * วิธี: esbuild รวม ad-canvas เป็นสคริปต์เดียว เปิดหน้าเว็บที่รันอยู่ (ฟอนต์ของเว็บ + /_next/image ให้ canvas อ่านรูปได้) แล้วเรียกวาด
 * รัน: BASE=http://localhost:3200 npx tsx --env-file-if-exists=.env.local scripts/make-article-covers.ts [ชื่อไฟล์,คั่นจุลภาค]
 *      ต้องมี dev server ที่ BASE + สินค้า Giffarine ใน DB ที่ DATABASE_URL ชี้ (อ่านอย่างเดียว) + Chrome ในเครื่อง
 * โทนสีตามหมวด (coverToneFor) และสีเว็บไซต์ใน DB เหมือนตอนวาดในหลังบ้าน · แก้ปกที่ deploy แล้วต้องเปลี่ยนชื่อไฟล์ (/seed แคช 1 วัน)
 */
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { eq } from 'drizzle-orm';
import fs from 'node:fs';
import path from 'node:path';
import { articleCoverFile, articleSeed } from './demo-articles';
import { exportCollection } from '../src/lib/db/collections';
import { closeDb, db } from '../src/lib/db/client';
import { documents } from '../src/lib/db/schema';
import { adPalette } from '../src/lib/ad-designs';
import { coverToneFor } from '../src/lib/customer-content';
import type { ThemeColors } from '../src/lib/theme';

const ROOT = path.join(__dirname, '..');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const ONLY = process.argv[2]?.split(',');

(async () => {
  const [products, categories, themeRow] = await Promise.all([
    exportCollection('products'),
    exportCollection('categories'),
    db().select().from(documents).where(eq(documents.name, 'theme')),
  ]);
  const theme = (themeRow[0]?.data ?? {}) as ThemeColors;

  const bundle = await build({
    stdin: { contents: "import { renderAd } from '@/components/admin/ad-canvas'; (window as any).renderAd = renderAd;", resolveDir: ROOT, loader: 'ts' },
    bundle: true,
    write: false,
    format: 'iife',
    tsconfig: path.join(ROOT, 'tsconfig.json'),
  });

  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  // หน้าเล็กสุดของเว็บที่มีฟอนต์ของเว็บ (ไม่ต้องโหลดข้อมูลมาก)
  await page.goto(`${BASE}/search`, { waitUntil: 'load' });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });

  for (const a of articleSeed) {
    const file = articleCoverFile(a.id);
    if (ONLY && !ONLY.includes(file.replace(/\.webp$/, ''))) continue;
    const category = categories.find((c) => c.name === a.category)?.name ?? null;
    const images = a.cover.skus.flatMap((sku) => products.find((p) => p.sku === sku.toLowerCase())?.images[0] ?? []);
    const input = {
      kind: 'slide',
      shape: 'rect',
      layout: 'left',
      background: a.cover.background,
      text: { headline: a.cover.headline, sub: a.cover.sub, chip: '', badge: '' },
      palette: adPalette(theme, coverToneFor(category)),
      images,
    };
    const url: string = await page.evaluate((i) => (window as unknown as { renderAd: (x: unknown) => Promise<string> }).renderAd(i), input);
    if (!url.startsWith('data:image/webp')) throw new Error(`${file}: เบราว์เซอร์ไม่ได้เข้ารหัส webp`);
    fs.writeFileSync(path.join(ROOT, 'public/seed', file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('ok', file, images.length < a.cover.skus.length ? `(ไม่พบสินค้า ${a.cover.skus.length - images.length})` : '');
  }
  await browser.close();
  await closeDb();
})();
