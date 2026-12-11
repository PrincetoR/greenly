import Link from 'next/link';
import { cn } from '@/lib/cn';

export function Section({
  title,
  description,
  href,
  hrefLabel = 'ดูทั้งหมด',
  children,
  className,
}: {
  title: string;
  description?: string;
  href?: string;
  hrefLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const head = (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-aqua-deep hover:underline">
          {hrefLabel}
        </Link>
      )}
    </div>
  );
  return (
    <section className={cn('mx-auto mt-10 max-w-6xl px-4', className)}>
      <div className="mb-4">{head}</div>
      {children}
    </section>
  );
}
