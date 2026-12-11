import Link from 'next/link';
import { cn } from '@/lib/cn';

/** ชิปกรองบนแถวเครื่องมือหลังบ้าน (โปรโมชัน · หน้าแรก) — ตัวเลือกเดียวกันทุกหน้า */
export function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn('rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors', active ? 'bg-sea text-white ring-aqua' : 'bg-surface ring-line hover:bg-surface-alt')}>
      {children}
    </Link>
  );
}
