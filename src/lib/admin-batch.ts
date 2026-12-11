import type { ReactNode } from 'react';

/** หลังบ้านส่งรายการทีละเท่านี้ — แถวตารางสูง ~65px จอทั่วไปเห็น ~12 แถว จึงเกินจอนิดหน่อยให้เลื่อนได้ทันทีก่อนชุดถัดไปมา */
export const ADMIN_BATCH = 20;

/** ผลของ server action ที่ส่งแถวชุดถัดไป: แถวตาราง (จอใหญ่) + การ์ด (มือถือ) ของชุดเดียวกัน */
export type AdminPage = { rows: ReactNode; cards?: ReactNode; count: number; total: number };

/** ตัดช่วงจากรายการที่กรองแล้ว — ใช้ทั้งชุดแรกในหน้าและใน action ให้ช่วงต่อกันพอดี */
export function sliceBatch<T>(items: T[], offset = 0, limit = ADMIN_BATCH) {
  return items.slice(offset, offset + limit);
}
