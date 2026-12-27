import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { getSession } from '@/lib/auth/session';
import { isStaffRole, roleCan } from '@/lib/auth/roles';
import { listArticleComments } from '@/lib/db/comments';
import { buttonStyles } from '@/components/ui/button';
import { CommentForm, CommentThread } from './comment-ui';

/**
 * ความคิดเห็นท้ายบทความ (พี่ต่อ 2026-12-27) — อยู่ในการ์ดบทความต่อจากวันที่·ผู้เขียน แบบคอมเมนต์ใต้โพสต์ Facebook
 * ทุกบทความ (ร้าน + ลูกค้า) · เขียน/ตอบได้เฉพาะคนที่ login · พนักงานสิทธิ์ article.manage เห็นที่ซ่อนไว้และซ่อน/ลบได้
 * คำตอบของคอมเมนต์ที่ถูกซ่อนไม่ขึ้นหน้าร้าน (ไม่มีต้นเรื่องให้อ่าน)
 */
export async function ArticleComments({ articleId }: { articleId: string }) {
  const session = await getSession();
  const canModerate = !!session && roleCan(session.role, 'article.manage');
  const all = await listArticleComments(articleId, canModerate);
  const tops = all.filter((c) => !c.parentId);
  const repliesOf = (id: string) => all.filter((c) => c.parentId === id);
  // นับเท่าที่หน้าร้านเห็น (พนักงานเห็นที่ซ่อนด้วยแต่ไม่นับ) — ตรงกับ countArticleComments
  const count = tops.filter((c) => !c.hidden).reduce((n, c) => n + 1 + repliesOf(c.id).filter((r) => !r.hidden).length, 0);
  const me = session ? { id: session.user.id, staff: isStaffRole(session.role), canModerate } : null;
  const now = new Date().toISOString();

  return (
    <section id="comments" aria-labelledby="comments-title" className="mt-6 scroll-mt-[calc(97px+var(--bar-h))] border-t border-line pt-5">
      <h2 id="comments-title" className="flex items-center gap-2 text-lg leading-7 font-semibold">
        <MessageCircle className="size-5 text-muted" aria-hidden />
        ความคิดเห็น
        <span className="text-sm font-normal text-muted">{count}</span>
      </h2>

      <div className="mt-4">
        {me ? (
          <CommentForm articleId={articleId} staff={me.staff} placeholder="แสดงความคิดเห็น…" />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-alt/60 px-4 py-3 text-sm">
            <span className="text-muted">เข้าสู่ระบบเพื่อแสดงความคิดเห็นและตอบกลับ</span>
            <Link href="/account?login=1" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
              เข้าสู่ระบบ
            </Link>
          </div>
        )}
      </div>

      {tops.length > 0 && (
        <ul className="mt-5 flex flex-col gap-4">
          {tops.map((c) => (
            <CommentThread key={c.id} comment={c} replies={repliesOf(c.id)} articleId={articleId} now={now} me={me} />
          ))}
        </ul>
      )}
    </section>
  );
}
