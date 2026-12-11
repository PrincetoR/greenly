import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent' | 'ok';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'brand-action',
  accent: 'bg-accent-soft text-accent hover:brightness-95',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-alt',
  ghost: 'text-ink hover:bg-surface-alt',
  danger: 'bg-danger-soft text-danger-ink hover:brightness-95',
  // เขียวละมุนคู่กับปุ่มแดงละมุน (ปุ่ม "เพิ่ม" ของสติกเกอร์ — พี่ต่อ 2026-12-11) · ตัวอักษร -ink เพราะเขียวสดบนพื้นอ่อนอ่านยาก
  ok: 'bg-ok-soft text-ok-ink border border-ok/50 hover:brightness-95',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

/** ใช้กับ <Link> หรือ element อื่นที่อยากให้หน้าตาเป็นปุ่ม */
export function buttonStyles(opts: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-colors',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANT[opts.variant ?? 'primary'],
    SIZE[opts.size ?? 'md'],
    opts.className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant, size, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...rest} />;
}
