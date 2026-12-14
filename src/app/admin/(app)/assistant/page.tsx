import Link from 'next/link';
import { AdAssistant } from '@/components/admin/ad-assistant';
import { AD_KINDS, AD_MAX_PRODUCTS, type AdKind, type AdSample } from '@/lib/ad-designs';
import type { AdCandidate } from '@/lib/actions/assistant';
import { StickerAssistant } from '@/components/admin/sticker-assistant';
import { SideNavIcon, sideNavRow } from '@/components/side-nav';
import { buttonStyles } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { canAccessPath } from '@/lib/auth/roles';
import { requireSession } from '@/lib/auth/session';
import { cn } from '@/lib/cn';
import { listCategories } from '@/lib/db/categories';
import { listProductCards } from '@/lib/db/products';
import { getTheme } from '@/lib/db/theme';
import { findStamp } from '@/lib/db/stamps';
import { isUploadedImage } from '@/lib/validation/common';

export const metadata = { title: 'ออกแบบ' };

const ASSISTANT_PATH = '/admin/assistant';

const TASKS = [
  {
    id: 'sticker',
    title: 'ออกแบบสติ๊กเกอร์',
    icon: 'stamps',
    description: 'เตรียมแถบโปรโมชันหรือป้ายยอดนิยมสำหรับใช้ซ้ำกับสินค้าหลายรายการ',
    href: '/admin/stamps/new',
    action: 'เปิดฟอร์มเพิ่มสติกเกอร์',
  },
  {
    id: 'advertisement',
    title: 'ออกแบบโฆษณา',
    icon: 'homepage',
    description: 'ภาพค่าเริ่มต้น สไลด์ ภาพเล็กด้านขวา หรือป๊อปอัป จากรูปสินค้าจริงและสีสื่อโฆษณาของร้าน',
    href: '/admin/homepage',
    action: 'เปิดหน้าโฆษณา',
  },
] as const;

export default async function AdminAssistantPage({ searchParams }: PageProps<'/admin/assistant'>) {
  const [{ role }, { task, stamp: stampId }] = await Promise.all([requireSession(), searchParams]);
  const selected = TASKS.find(({ id }) => id === task) ?? TASKS[0];
  const sticker = selected.id === 'sticker';
  // สินค้าจริงตั้งต้น — แนะนำที่ยังมีของและมีรูปก่อน (สติกเกอร์ใช้ 1 ตัวบนการ์ดตัวอย่าง · โฆษณาใช้ 4 ตัวแรกในภาพ)
  const [theme, featured, latest, categories] = await Promise.all([
    getTheme(),
    listProductCards({ featured: true, limit: 12 }),
    listProductCards({ limit: 12 }),
    sticker ? Promise.resolve([]) : listCategories({ activeOnly: true }),
  ]);
  const usable = [...featured, ...latest].filter((p, i, all) => p.stock > 0 && p.images.some(isUploadedImage) && all.findIndex((x) => x.id === p.id) === i);
  const sample = usable[0] ?? null;
  const initialAds = sticker ? null : await adSamples(categories, usable.map(toCandidate));
  // ?stamp=<id> = แก้แบบของสติกเกอร์ที่ออกแบบไว้ (ลิงก์จากหน้าแก้ไขสติกเกอร์) — เฉพาะคนแก้สติกเกอร์ได้
  const stamp = sticker && typeof stampId === 'string' && canAccessPath(role, '/admin/stamps/new') ? await findStamp(stampId) : undefined;
  const editing = stamp?.design ? { id: stamp.id, name: stamp.name, design: stamp.design, corner: stamp.corner, size: stamp.size } : undefined;
  // ปุ่มเปิดฟอร์มของงาน — ชิดขวาในแถวปุ่ม AI Prompt (พี่ต่อ 2026-12-14)
  const formLink = canAccessPath(role, selected.href) ? (
    <Link href={selected.href} className={buttonStyles({ variant: 'secondary' })}>{selected.action}</Link>
  ) : null;

  return (
    <section aria-labelledby="assistant-title">
      <h1 id="assistant-title" className="sr-only">{metadata.title}</h1>
      {/* จอ xl: สูงคงที่เท่าหน้าออกแบบสติ๊กเกอร์ (เนื้อหาสติ๊กเกอร์สูงพอดี 700) — งานโฆษณาเลื่อนในการ์ดแทน (พี่ต่อ 2026-12-14) */}
      <Card className="xl:h-[43.75rem]">
        <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)] xl:h-full">
          <nav aria-labelledby="assistant-task-menu" className="min-w-0 p-4">
            <h2 id="assistant-task-menu" className="mb-2 px-1 text-sm font-semibold text-ink">เลือกประเภทงาน</h2>
            <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {TASKS.map(({ id, icon, title }) => {
                const active = selected.id === id;
                return (
                  <li key={id} className="min-w-0">
                    <Link
                      href={{ pathname: ASSISTANT_PATH, query: { task: id } }}
                      scroll={false}
                      aria-current={active ? 'page' : undefined}
                      className={cn(sideNavRow(active), 'min-h-11')}
                    >
                      <SideNavIcon active={active} icon={icon} />
                      {title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <section aria-labelledby="assistant-task-title" className="min-w-0 border-t border-line p-5 lg:border-t-0 lg:border-l xl:flex xl:min-h-0 xl:flex-col">
            <h2 id="assistant-task-title" className="text-lg font-semibold text-ink">{selected.title}</h2>
            {/* แก้แบบของสติกเกอร์เดิม = บอกแทนคำอธิบาย (การ์ดสูงคงที่ 700 ไม่ให้เพิ่มบรรทัด) */}
            <p className="mt-1 max-w-prose text-sm text-muted">{editing ? <>กำลังแก้แบบของสติกเกอร์ &ldquo;<span className="text-ink">{editing.name}</span>&rdquo;</> : selected.description}</p>
            {sticker || !initialAds ? (
              <StickerAssistant key={editing?.id ?? 'new'} editing={editing} theme={theme} canCreate={canAccessPath(role, '/admin/stamps/new')} sample={sample} formLink={formLink} />
            ) : (
              <AdAssistant
                theme={theme}
                categories={categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon }))}
                initial={initialAds}
                canCreate={canAccessPath(role, '/admin/homepage')}
                formLink={formLink}
              />
            )}
          </section>
        </div>
      </Card>
    </section>
  );
}

type CardRow = Awaited<ReturnType<typeof listProductCards>>[number];
const toCandidate = (p: CardRow): AdCandidate => ({ id: p.id, name: p.name, sku: p.sku, image: p.images.find(isUploadedImage)! });

/**
 * สินค้าตัวอย่างของโฆษณาแต่ละชนิดให้เข้ากับข้อความตัวอย่าง (พี่ต่อ 2026-12-14) — `AD_KINDS[kind].samples` ทีละช่อง
 * หมวดอ้างด้วยชื่อ (ร้านไหนไม่มีหมวด/คำนั้น = ข้ามไปใช้สินค้าแนะนำ/ใหม่สุดแทน ภาพยังมีสินค้าครบ)
 */
async function adSamples(categories: { id: string; name: string }[], fallback: AdCandidate[]): Promise<Record<AdKind, AdCandidate[]>> {
  const key = (s: AdSample) => `${s.category ?? ''}|${s.q ?? ''}`;
  const wanted = [...new Map(Object.values(AD_KINDS).flatMap((k) => k.samples).map((s) => [key(s), s])).values()];
  const pools = new Map<string, AdCandidate[]>(
    await Promise.all(
      wanted.map(async (s) => {
        const categoryId = s.category ? categories.find((c) => c.name === s.category)?.id : undefined;
        if (s.category && !categoryId) return [key(s), []] as [string, AdCandidate[]];
        const [top, rows] = await Promise.all([listProductCards({ categoryId, q: s.q, featured: true, limit: 6 }), listProductCards({ categoryId, q: s.q, limit: 12 })]);
        // แนะนำก่อน (สินค้าเด่นของร้าน) แล้วใหม่สุด · คำค้นเจอในชื่อมาก่อนเจอแค่ในคำอธิบาย (กล่องรวมรสเจอ "มัทฉะ" ในคำอธิบาย)
        const inName = (p: CardRow) => !s.q || p.name.includes(s.q);
        const usable = [...top, ...rows]
          .filter((p, i, all) => p.stock > 0 && p.images.some(isUploadedImage) && all.findIndex((x) => x.id === p.id) === i)
          .sort((a, b) => Number(inName(b)) - Number(inName(a)));
        return [key(s), usable.map(toCandidate)] as [string, AdCandidate[]];
      }),
    ),
  );
  const pick = (samples: AdSample[]) => {
    const out: AdCandidate[] = [];
    const used = (p: AdCandidate) => out.some((x) => x.id === p.id);
    for (const s of samples) {
      const p = pools.get(key(s))?.find((x) => !used(x)) ?? fallback.find((x) => !used(x));
      if (p) out.push(p);
    }
    return out.slice(0, AD_MAX_PRODUCTS);
  };
  return Object.fromEntries((Object.keys(AD_KINDS) as AdKind[]).map((k) => [k, pick(AD_KINDS[k].samples)])) as Record<AdKind, AdCandidate[]>;
}
