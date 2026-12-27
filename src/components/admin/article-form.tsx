'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { deleteArticle, saveArticle, searchArticleProducts } from '@/lib/actions/articles';
import { TwoStepDelete } from '@/components/ui/two-step-delete';
import type { FormState } from '@/lib/validation/common';
import { articleBodyHtml } from '@/lib/article-body';
import { RichTextEditor } from './rich-text-editor';
import { toDatetimeLocal } from '@/lib/datetime';
import type { Article, Category } from '@/lib/types';
import { Select } from '@/components/ui/select';
import { categoryOptionIcon } from '@/components/category-option-icon';
import { Button, buttonStyles } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Card, CardHeader } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { ArticleCoverField, type CoverProduct } from './article-cover-field';
import type { ThemeColors } from '@/lib/theme';

/**
 * ฟอร์มบทความ — เนื้อหา rich text · รูปปกออกแบบได้แบบบทความลูกค้า (ArticleCoverField) หรืออัปโหลดเอง
 * เผยแพร่ = ติ๊ก "เผยแพร่" + วันเวลาถึงกำหนด → ตั้งเวลาโพสต์ล่วงหน้าได้เหมือนโปรโมชัน
 */
export function ArticleForm({
  article,
  defaultAuthor,
  categories,
  theme,
  coverProducts,
}: {
  article?: Article;
  defaultAuthor: string;
  categories: Category[];
  theme: ThemeColors;
  coverProducts: CoverProduct[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveArticle, {});
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  // หัวข้อกับหมวดใช้วาดปกด้วย (ข้อความบนปกว่าง = หัวข้อ · โทนสีตามหมวด)
  const [title, setTitle] = useState(v.title ?? article?.title ?? '');
  const [categoryId, setCategoryId] = useState(v.categoryId ?? article?.categoryId ?? '');
  const categoryName = categories.find((c) => c.id === categoryId)?.name ?? null;
  const [coverBusy, setCoverBusy] = useState(false);

  return (
    <form action={action} className="grid gap-3 lg:grid-cols-[1fr_320px]">
      {article && <input type="hidden" name="id" value={article.id} />}

      <div className="flex flex-col gap-3">
        <Card>
          <CardHeader title="เนื้อหา" />
          <div className="grid gap-4 p-5">
            <Field label="หัวข้อ" htmlFor="title" error={errors.title} required>
              <input
                id="title"
                name="title"
                defaultValue={v.title ?? article?.title ?? ''}
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={Boolean(errors.title)}
                required
              />
            </Field>
            <Field label="สรุปสั้น" htmlFor="excerpt" error={errors.excerpt} hint="1–2 บรรทัด แสดงบนการ์ดรายการบทความ" required>
              <textarea id="excerpt" name="excerpt" rows={2} defaultValue={v.excerpt ?? article?.excerpt ?? ''} aria-invalid={Boolean(errors.excerpt)} required />
            </Field>
            {/* ตัวแก้ไขเดียวกับรายละเอียดสินค้า (พี่ต่อ 2026-12-13) · บทความเก่าที่เป็นข้อความล้วนแปลงเป็น HTML ให้ก่อนเปิดแก้ */}
            <Field label="เนื้อหา" htmlFor="body" error={errors.body} required>
              <RichTextEditor id="body" name="body" placeholder="เนื้อหาบทความ" initial={v.body ?? articleBodyHtml(article?.body ?? '')} productSearch={searchArticleProducts} />
            </Field>
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        <Card>
          <CardHeader title="รูปปก" />
          <div className="p-5">
            <ArticleCoverField article={article} title={title} categoryName={categoryName} theme={theme} initialProducts={coverProducts} values={v} error={errors.cover} onBusy={setCoverBusy} />
          </div>
        </Card>

        {/* หมวดหมู่ของระบบ (ชุดเดียวกับสินค้า) + แนะนำ → แผงข้างหน้าบทความ (พี่ต่อ 2026-12-14) */}
        <Card>
          <CardHeader title="หมวดหมู่" />
          <div className="grid gap-4 p-5">
            <Field label="หมวดหมู่" htmlFor="categoryId" error={errors.categoryId}>
              <Select
                id="categoryId"
                name="categoryId"
                defaultValue={v.categoryId ?? article?.categoryId ?? ''}
                onChange={setCategoryId}
                options={[{ value: '', label: 'ไม่ระบุหมวดหมู่', icon: categoryOptionIcon() }, ...categories.map((c) => ({ value: c.id, label: c.name, icon: categoryOptionIcon(c.icon) }))]}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="featured" defaultChecked={state.values ? v.featured === 'on' : (article?.featured ?? false)} className="size-4" />
              บทความแนะนำ
            </label>
          </div>
        </Card>

        <Card>
          <CardHeader title="การเผยแพร่" />
          <div className="grid gap-4 p-5">
            <Field label="ผู้เขียน" htmlFor="author" error={errors.author}>
              <input id="author" name="author" defaultValue={v.author ?? article?.author ?? defaultAuthor} />
            </Field>
            <Field label="วันเวลาเผยแพร่" htmlFor="publishedAt" error={errors.publishedAt} hint="ตั้งเป็นอนาคตได้ — บทความจะขึ้นหน้าร้านเมื่อถึงเวลา" required>
              <input
                id="publishedAt"
                name="publishedAt"
                type="datetime-local"
                defaultValue={v.publishedAt ?? toDatetimeLocal(article?.publishedAt ?? new Date())}
                aria-invalid={Boolean(errors.publishedAt)}
                required
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="published" defaultChecked={state.values ? v.published === 'on' : (article?.published ?? true)} className="size-4" />
              เผยแพร่ (ไม่ติ๊ก = ฉบับร่าง)
            </label>
          </div>
        </Card>

        {state.message && <Alert tone="danger">{state.message}</Alert>}

        <div className="flex gap-2">
          <Button type="submit" size="lg" disabled={pending || coverBusy} className="flex-1">
            {pending ? 'กำลังบันทึก…' : coverBusy ? 'กำลังวาดปก…' : article ? 'บันทึกการแก้ไข' : 'เพิ่มบทความ'}
          </Button>
          <Link href="/admin/articles" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
            ยกเลิก
          </Link>
        </div>
        {article && (
          <TwoStepDelete formAction={deleteArticle} formNoValidate>
            ลบบทความ
          </TwoStepDelete>
        )}
      </div>
    </form>
  );
}
