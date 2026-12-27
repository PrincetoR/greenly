'use client';

import { useActionState, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { SendHorizontal, Store, User } from 'lucide-react';
import type { ArticleComment } from '@/lib/types';
import { postComment, removeComment, toggleCommentHidden, type CommentState } from '@/lib/actions/comments';
import { COMMENT_MAX } from '@/lib/comment-rules';
import { formatDate } from '@/lib/datetime';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

/**
 * คอมเมนต์แบบ Facebook (พี่ต่อ 2026-12-27) — ฟองข้อความเทาอ่อน + แถวเล็กใต้ฟอง (เวลา · ตอบกลับ · ลบ · ซ่อน)
 * ตอบกลับชั้นเดียว: กด "ตอบกลับ" ที่คำตอบก็ไปต่อท้ายกระทู้เดิม · Enter = ส่ง · Shift+Enter = ขึ้นบรรทัด
 * เวลาใช้ `now` จาก server กัน hydration mismatch
 */

function ago(iso: string, now: string): string {
  const min = Math.max(1, Math.floor((new Date(now).getTime() - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min} นาที`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ชม.`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} วัน` : formatDate(iso);
}

function Avatar({ staff, small }: { staff: boolean; small?: boolean }) {
  const Icon = staff ? Store : User;
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-full text-white', staff ? 'bg-aqua-deep' : 'bg-sea', small ? 'size-7' : 'size-9')} aria-hidden>
      <Icon className={small ? 'size-3.5' : 'size-4.5'} />
    </span>
  );
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label="ส่งความคิดเห็น" className="flex size-9 shrink-0 items-center justify-center rounded-full text-aqua-deep hover:bg-surface-alt disabled:opacity-50">
      <SendHorizontal className="size-5" aria-hidden />
    </button>
  );
}

export function CommentForm({ articleId, parentId, staff, placeholder, autoFocus, small }: { articleId: string; parentId?: string; staff: boolean; placeholder: string; autoFocus?: boolean; small?: boolean }) {
  const [state, action] = useActionState<CommentState, FormData>(postComment, {});
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="flex items-start gap-2" data-comment-form={parentId ? 'reply' : 'top'}>
      <Avatar staff={staff} small={small} />
      <input type="hidden" name="articleId" value={articleId} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-end gap-1 rounded-2xl border border-line bg-surface-alt/60 pl-3.5 focus-within:border-aqua">
          {/* รีเซ็ตฟอร์มหลังส่ง (React) — ผิดพลาดคืนข้อความเดิมผ่าน defaultValue */}
          <textarea
            name="body"
            rows={1}
            maxLength={COMMENT_MAX}
            defaultValue={state.body}
            placeholder={placeholder}
            autoFocus={autoFocus}
            aria-label={placeholder}
            className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none border-0! bg-transparent! px-0! py-2! text-sm leading-5 shadow-none! outline-none! ring-0!"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (e.currentTarget.value.trim()) form.current?.requestSubmit();
              }
            }}
          />
          <SendButton />
        </div>
        {state.error && (
          <p role="alert" className="mt-1 text-xs text-danger-ink">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}

function Actions({ c, now, mine, canModerate, onReply }: { c: ArticleComment; now: string; mine: boolean; canModerate: boolean; onReply?: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 pl-3 text-xs text-muted">
      <time dateTime={c.createdAt} title={formatDate(c.createdAt)}>{ago(c.createdAt, now)}</time>
      {onReply && (
        <button type="button" onClick={onReply} className="font-semibold hover:text-aqua-deep">
          ตอบกลับ
        </button>
      )}
      {canModerate && (
        <form action={toggleCommentHidden}>
          <input type="hidden" name="id" value={c.id} />
          <button type="submit" className="font-semibold hover:text-aqua-deep">
            {c.hidden ? 'แสดง' : 'ซ่อน'}
          </button>
        </form>
      )}
      {(mine || canModerate) && (
        <form action={removeComment}>
          <input type="hidden" name="id" value={c.id} />
          {/* กดสองครั้ง (ไม่ใช้ window.confirm) — ครั้งแรกเปลี่ยนเป็นคำยืนยัน ออกจากปุ่ม = ยกเลิก */}
          <button
            type={confirm ? 'submit' : 'button'}
            onClick={() => setConfirm(true)}
            onBlur={() => setConfirm(false)}
            className={cn('font-semibold', confirm ? 'text-danger-ink' : 'hover:text-danger-ink')}
          >
            {confirm ? 'ยืนยันการลบ' : 'ลบ'}
          </button>
        </form>
      )}
    </div>
  );
}

function Bubble({ c, small }: { c: ArticleComment; small?: boolean }) {
  return (
    <div className={cn('inline-block max-w-full rounded-2xl bg-surface-alt px-3.5 py-2', c.hidden && 'opacity-60')}>
      <p className="flex flex-wrap items-center gap-x-2 text-sm leading-5 font-semibold">
        {c.name}
        {c.staff && <Badge tone="info">ร้านค้า</Badge>}
        {c.hidden && <Badge tone="neutral">ซ่อนอยู่</Badge>}
      </p>
      <p className={cn('selectable mt-0.5 leading-6 break-words whitespace-pre-line', small ? 'text-sm' : 'text-[15px]')}>{c.body}</p>
    </div>
  );
}

export function CommentThread({
  comment,
  replies,
  articleId,
  now,
  me,
}: {
  comment: ArticleComment;
  replies: ArticleComment[];
  articleId: string;
  now: string;
  /** null = ยังไม่ login (อ่านได้อย่างเดียว) */
  me: { id: string; staff: boolean; canModerate: boolean } | null;
}) {
  const [replying, setReplying] = useState(false);
  const onReply = me ? () => setReplying(true) : undefined;
  return (
    <li className="flex gap-2" data-comment={comment.id}>
      <Avatar staff={comment.staff} />
      <div className="min-w-0 flex-1">
        <Bubble c={comment} />
        <Actions c={comment} now={now} mine={me?.id === comment.userId} canModerate={!!me?.canModerate} onReply={onReply} />
        {(replies.length > 0 || replying) && (
          <ul className="mt-2 flex flex-col gap-2">
            {replies.map((r) => (
              <li key={r.id} className="flex gap-2" data-comment={r.id}>
                <Avatar staff={r.staff} small />
                <div className="min-w-0 flex-1">
                  <Bubble c={r} small />
                  <Actions c={r} now={now} mine={me?.id === r.userId} canModerate={!!me?.canModerate} onReply={onReply} />
                </div>
              </li>
            ))}
            {replying && me && (
              <li>
                <CommentForm articleId={articleId} parentId={comment.id} staff={me.staff} placeholder={`ตอบกลับ ${comment.name}…`} autoFocus small />
              </li>
            )}
          </ul>
        )}
      </div>
    </li>
  );
}
