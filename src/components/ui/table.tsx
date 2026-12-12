import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/**
 * ตารางหลังบ้าน — ใช้คู่กับ card list บนมือถือ (ซ่อนตารางต่ำกว่า md)
 * ผู้เรียกครอบด้วย <div className="hidden md:block"> เอง เพื่อให้เลือกได้ว่าหน้าไหนอยากใช้ตารางทุกจอ
 */
export function Table({ className, stickyHead, ...rest }: HTMLAttributes<HTMLTableElement> & { /** หัวตารางติดใต้แถวเครื่องมือตอนเลื่อน (คู่กับ StickyMeasure) */ stickyHead?: boolean }) {
  // relative: ของ absolute ในตาราง (เช่น sr-only) ต้องถูกตัดในกรอบนี้ ไม่หลุดไปดันความกว้างทั้งหน้า
  // stickyHead: md+ ไม่ตั้ง overflow — overflow auto ทำให้หัวตารางไม่ติดจอ (มือถือหัวไม่ติดอยู่แล้ว ยังเลื่อนข้างได้) และ clip ตัดเส้นขอบข้างที่หัวตารางวาดเองตอนลอย
  // ขอบบน+มุมบนของการ์ดหัวตารางวาดเอง (globals.css) เพราะหัวติดจอแล้วการ์ดไหลขึ้นไป
  // (ต้องดูแลเองว่าตารางกว้างไม่เกินการ์ด: หน้าสินค้าแสดงตารางตั้งแต่ lg + ซ่อนหมวดหมู่ต่ำกว่า xl)
  return (
    stickyHead ? (
      <div className="relative overflow-x-auto rounded-card border border-line bg-surface md:overflow-visible md:rounded-t-none md:border-t-0">
        <table className={cn('w-full text-sm sticky-head', className)} {...rest} />
      </div>
    ) : (
      // กรอบนอก = การ์ด (มีขอบโค้งตอนจม .cap) · กล่องเลื่อนข้างอยู่ข้างใน — ขอบโค้งวางในกล่องเลื่อนไม่ได้
      <div className="cap rounded-card border border-line bg-surface">
        <div className="relative overflow-x-auto rounded-[calc(var(--radius)-1px)]">
          <table className={cn('w-full text-sm', className)} {...rest} />
        </div>
      </div>
    )
  );
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn('border-b border-line px-3 py-3 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-muted uppercase', className)}
      {...rest}
    />
  );
}

/** ทุกแถวสูง 65 เท่ากันทุกตาราง (พี่ต่อ 2026-12-13): height ของเซลล์รวมขอบล่าง 1px · ไม่มี padding บนล่าง เนื้อหาจัดกลางแนวตั้ง
 *  เนื้อหามาตรฐาน = 2 บรรทัด (leading-6 + text-xs = 40) หรือรูป size-10 — สูงเกิน 64 แถวจะสูงตาม ต้องย่อ/ตัดบรรทัดเอง (truncate/nowrap) */
export const ROW_CELL = 'h-[65px] border-b border-line px-3 py-0 align-middle [tr:last-child_&]:border-b-0';

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn(ROW_CELL, className)} {...rest} />;
}
