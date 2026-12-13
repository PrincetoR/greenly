'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { buttonStyles } from '@/components/ui/button';
import { cn } from '@/lib/cn';

/** คัดลอกข้อความ (เช่น ที่อยู่ลูกค้า ไปแปะหน้ากล่อง/ระบบขนส่ง) · `asButton` = หน้าตาปุ่มรองขนาดปกติ ให้เรียงแถวเดียวกับปุ่มอื่นได้ */
export function CopyButton({ text, label = 'คัดลอก', className, asButton = false }: { text: string; label?: string; className?: string; asButton?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          window.prompt('คัดลอกข้อความนี้', text);
        }
      }}
      className={asButton ? buttonStyles({ variant: 'secondary', className: cn(done && 'text-ok-ink!', className) }) : cn('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-surface-alt hover:text-ink', done && 'text-ok-ink', className)}
    >
      {done ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {done ? 'คัดลอกแล้ว' : label}
    </button>
  );
}
