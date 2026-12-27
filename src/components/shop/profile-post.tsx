import Link from 'next/link';
import { Eye, MessageCircle, PenLine, ShoppingCart, Coins, User } from 'lucide-react';
import type { Article, Review } from '@/lib/types';
import type { ArticleStat } from '@/lib/customer-stats';
import { ProductImage } from '@/components/product-image';
import { Badge } from '@/components/ui/badge';
import { Stars } from '@/components/shop/product-reviews';
import { formatBaht } from '@/lib/money';
import { formatDate } from '@/lib/datetime';
import { buttonStyles } from '@/components/ui/button';

/**
 * โพสต์ในหน้าโปรไฟล์แบบ Facebook (พี่ต่อ 2026-12-27) — โพสต์ = รีวิวหรือบทความของลูกค้าเอง เรียงใหม่สุดก่อน
 * server component ล้วน · การ์ดใช้ `cap` (ขอบโค้งตอนจมใต้ header) จึงห้าม padding/overflow ที่ตัวการ์ด
 */

export interface PostProduct {
  id: string;
  name: string;
  image: string | null;
  /** null = สินค้าปิดขาย/ถูกลบ ไม่มีลิงก์ */
  href: string | null;
}

function PostHead({ name, action, at, edit, badge }: { name: string; action: string; at: string; edit: string; badge?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-5 pt-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sea text-white" aria-hidden>
        <User className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate leading-6 font-semibold">{name}</span>
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          {action} · {formatDate(at)}
          {badge}
        </span>
      </span>
      <Link href={edit} className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
        <PenLine className="size-3.5" aria-hidden />
        แก้ไข
      </Link>
    </div>
  );
}

/** สินค้าที่แนบท้ายโพสต์ — แบบลิงก์แนบใน Facebook */
function Attached({ product }: { product: PostProduct }) {
  const inner = (
    <>
      <ProductImage src={product.image} alt="" size="thumb" className="size-12 shrink-0 rounded-md" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted">สินค้าที่ซื้อ</span>
        <span className="block truncate leading-6 font-medium group-hover:text-aqua-deep" title={product.name}>{product.name}</span>
      </span>
    </>
  );
  const cls = 'flex items-center gap-3 rounded-lg border border-line bg-surface-alt/50 p-2.5';
  return product.href ? (
    <Link href={product.href} className={`group ${cls} card-hover`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function ReviewPost({ review, product, author, editHref }: { review: Review; product: PostProduct; author: string; editHref: string }) {
  return (
    <article className="cap rounded-card border border-line bg-surface">
      <PostHead name={author} action="รีวิวสินค้า" at={review.createdAt} edit={editHref} badge={review.hidden ? <Badge tone="neutral">ร้านซ่อนรีวิวนี้</Badge> : undefined} />
      <div className="px-5 pt-3 pb-4">
        <Stars value={review.rating} className="" />
        {review.body && <p className="selectable mt-2 text-[15px] leading-7 whitespace-pre-line">{review.body}</p>}
        {review.images.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {review.images.map((src) => (
              <ProductImage key={src} src={src} alt="รูปจากรีวิว" size="thumb" className="aspect-square w-full rounded-md border border-line" />
            ))}
          </div>
        )}
        <div className="mt-3">
          <Attached product={product} />
        </div>
      </div>
    </article>
  );
}

export function ArticlePost({ article, stat, product, author, live, comments }: { article: Article; stat: ArticleStat; product: PostProduct | null; author: string; live: boolean; comments: number }) {
  const href = live ? `/articles/${article.slug}` : `/account/articles/${article.id}`;
  return (
    <article className="cap rounded-card border border-line bg-surface">
      <PostHead
        name={author}
        action="เขียนบทความ"
        at={live ? article.publishedAt : article.updatedAt}
        edit={`/account/articles/${article.id}`}
        badge={<Badge tone={live ? 'ok' : 'warn'}>{live ? 'เผยแพร่แล้ว' : 'รออนุมัติ'}</Badge>}
      />
      <div className="px-5 pt-3 pb-4">
        <Link href={href} className="group block">
          {article.cover && <ProductImage src={article.cover} alt="" className="aspect-video w-full rounded-lg border border-line" />}
          <h3 className="mt-3 text-lg leading-7 font-semibold group-hover:text-aqua-deep">{article.title}</h3>
          {article.excerpt && <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{article.excerpt}</p>}
        </Link>
        {product && (
          <div className="mt-3">
            <Attached product={product} />
          </div>
        )}
      </div>
      {/* แถวท้ายโพสต์ = ผลของบทความ (แทนแถวไลก์/คอมเมนต์ของ Facebook) */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line px-5 py-3 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><Eye className="size-4" aria-hidden />ดู {stat.views.toLocaleString('th-TH')} ครั้ง</span>
        {live ? (
          <Link href={`/articles/${article.slug}#comments`} className="inline-flex items-center gap-1.5 hover:text-aqua-deep">
            <MessageCircle className="size-4" aria-hidden />
            ความคิดเห็น {comments}
          </Link>
        ) : null}
        <span className="inline-flex items-center gap-1.5"><ShoppingCart className="size-4" aria-hidden />กดซื้อผ่านบทความ {stat.orders} ครั้ง</span>
        <span className="inline-flex items-center gap-1.5"><Coins className="size-4" aria-hidden />เครดิต {formatBaht(stat.earned + stat.pending)}{stat.pending > 0 ? ` (รอรับ ${formatBaht(stat.pending)})` : ''}</span>
      </div>
    </article>
  );
}
