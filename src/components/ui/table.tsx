import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/**
 * ตารางหลังบ้าน — ใช้คู่กับ card list บนมือถือ (ซ่อนตารางต่ำกว่า md)
 * ผู้เรียกครอบด้วย <div className="hidden md:block"> เอง เพื่อให้เลือกได้ว่าหน้าไหนอยากใช้ตารางทุกจอ
 */
export function Table({ className, ...rest }: HTMLAttributes<HTMLTableElement>) {
  // relative: ของ absolute ในตาราง (เช่น sr-only) ต้องถูกตัดในกรอบนี้ ไม่หลุดไปดันความกว้างทั้งหน้า
  return (
    <div className="relative overflow-x-auto rounded-card bg-surface border border-line">
      <table className={cn('w-full text-sm', className)} {...rest} />
    </div>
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

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('border-b border-line px-3 py-3 align-middle [tr:last-child_&]:border-b-0', className)} {...rest} />;
}
