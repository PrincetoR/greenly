import { listCategories } from '@/lib/db/categories';
import { ShopHeader } from '@/components/shop/header';
import { ShopFooter } from '@/components/shop/footer';
import { loadShopHeaderProps } from '@/components/shop/header-data';
import { MobileTabBar } from '@/components/shop/mobile-tabbar';
import { BackgroundRefresh } from '@/components/shop/background-refresh';
import { MenuPrefetch } from '@/components/shop/menu-prefetch';
import { SlowNavigation } from '@/components/skeleton/slow-navigation';

/** เปลือกฝั่งลูกค้า — ทุกหน้าใต้ (shop) ใช้ header/footer ชุดนี้ */
export default async function ShopLayout({ children }: LayoutProps<'/'>) {
  const [{ settings, headerProps }, categories] = await Promise.all([loadShopHeaderProps(), listCategories({ activeOnly: true })]);

  return (
    <div className="flex min-h-dvh flex-col">
      <ShopHeader {...headerProps} />
      <main className="flex-1">
        <SlowNavigation categories={categories.map((c) => ({ name: c.name, icon: c.icon ?? null }))}>{children}</SlowNavigation>
      </main>
      <ShopFooter settings={settings} />
      {/* แถบเมนูล่างมือถือ + spacer (ซ่อนบนหน้าสินค้า) */}
      <MobileTabBar />
      <BackgroundRefresh />
      <MenuPrefetch />
    </div>
  );
}
