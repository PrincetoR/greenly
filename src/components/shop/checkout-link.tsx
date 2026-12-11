'use client';

import Link from 'next/link';
import { buttonStyles } from '@/components/ui/button';
import { walkCartOut } from './walk-cart-out';

export function CheckoutLink() {
  return (
    <Link href="/checkout" className={buttonStyles({ size: 'lg' })} onClick={walkCartOut}>
      ไปชำระเงิน
    </Link>
  );
}
