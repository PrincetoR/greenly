import Link from 'next/link';
import { Newspaper } from 'lucide-react';
import type { Article } from '@/lib/types';
import { cn } from '@/lib/cn';

/** รูปปกบทความ 16:9 — ไม่มีรูปใช้พื้น brand-soft + ไอคอน (ProductImage เป็นสี่เหลี่ยม/4:3 ของสินค้า) */
export function ArticleCover({ src, alt, className, priority }: { src: string | null; alt: string; className?: string; priority?: boolean }) {
  if (!src) {
    return (
      <div className={cn('flex aspect-[16/9] items-center justify-center bg-sea text-white', className)} aria-hidden>
        <Newspaper className="size-10" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" className={cn('img-bone aspect-[16/9] w-full bg-surface-alt object-cover', className)} />
  );
}

/**
 * การ์ดบทความในกริด — หัวข้อ 2 บรรทัด · สรุป 2 บรรทัด (ไม่มีวันที่/อ่านต่อ — พี่ต่อ 2026-12-14 · วันที่อยู่ท้ายหน้าอ่าน)
 * line-height สูง (leading-7/6) เพราะ line-clamp ตัดหัววรรณยุกต์ไทยถ้าบรรทัดเตี้ย
 */
export function ArticleCard({ article, priority }: { article: Article; priority?: boolean }) {
  return (
    // กล่องนอกให้ .card-cap (ขอบบนโค้งตอนจมใต้ header) — การ์ด overflow-hidden วางข้างในไม่ได้
    <div data-reveal className="card-cap-wrap flex flex-col">
    <i aria-hidden className="card-cap" />
    <article className="group card-hover flex flex-1 flex-col overflow-hidden rounded-card bg-surface border border-line">
      <Link href={`/articles/${article.slug}`} className="flex flex-1 flex-col">
        <div className="overflow-hidden">
          <ArticleCover src={article.cover} alt={article.title} priority={priority} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        </div>
        <div className="flex flex-1 flex-col p-3">
          <h3 className="line-clamp-2 leading-7 font-semibold transition-colors group-hover:text-aqua-deep">{article.title}</h3>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{article.excerpt}</p>
        </div>
      </Link>
    </article>
    </div>
  );
}

/** aside = หน้ารายการบทความที่มีแผงหมวดซ้าย (lg+) — จอ lg ที่เหลือราว 760px ให้ 2 ใบ ถึง xl ค่อย 3 ใบ */
export function ArticleGrid({ children, aside }: { children: React.ReactNode; aside?: boolean }) {
  // gap 12 เท่ากริดอื่นทั้งเว็บ
  return <div className={cn('grid gap-3 sm:grid-cols-2', aside ? 'xl:grid-cols-3' : 'lg:grid-cols-3')}>{children}</div>;
}
