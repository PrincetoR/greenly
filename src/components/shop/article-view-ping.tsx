'use client';

import { useEffect } from 'react';
import { countArticleView } from '@/lib/actions/articles';

/**
 * นับการเปิดอ่านบทความ (บทความยอดนิยม) — ครั้งเดียวต่อบทความต่อแท็บ
 * ทำฝั่ง client ไม่นับตอน render ของ server เพราะหน้าถูกขอซ้ำเอง (BackgroundRefresh/prefetch) ยอดจะพองเกินจริง
 */
export function ArticleViewPing({ id }: { id: string }) {
  useEffect(() => {
    const key = `article-view:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // โหมดส่วนตัวบางเบราว์เซอร์ใช้ sessionStorage ไม่ได้ — นับไปตามปกติ
    }
    countArticleView(id).catch(() => {});
  }, [id]);
  return null;
}
