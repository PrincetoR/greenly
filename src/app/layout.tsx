import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Thai, Nunito, Pacifico } from 'next/font/google';
import { ImageLoadMarker } from '@/components/image-load-marker';
import { ServiceWorker } from '@/components/service-worker';
import { CardCapRadius } from '@/components/card-cap-radius';
import { getSettings } from '@/lib/db/settings';
import { getTheme } from '@/lib/db/theme';
import { resolveTheme, themeCss } from '@/lib/theme';
import './globals.css';

/* UI เป็นภาษาไทยทั้งหมด — Geist ที่ scaffold ให้มาไม่มี glyph ไทย */
const thai = IBM_Plex_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-thai',
  display: 'swap',
});

/* ฟอนต์โลโก้ thekritcare (พี่ต่อเลือก 2026-12-31) — latin-ext เพราะใช้ ı (i ไม่มีจุด) แล้ววาดหัวใจแทนจุด */
const logo = Nunito({
  subsets: ['latin', 'latin-ext'],
  weight: '800',
  variable: '--font-nunito',
  display: 'swap',
});

/* คำว่า care ในโลโก้เป็นตัวเขียนลายมือ (พี่ต่อ 2026-12-31 เลือกแบบ 06 ของบอร์ดหัวใจ) */
const script = Pacifico({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-pacifico',
  display: 'swap',
});

/* iPhone: ต้อง cover ถึงจะได้ค่า env(safe-area-inset-bottom) — แถบที่ติดล่างจอทุกตัวต้องบวกค่านี้ ไม่งั้นชนแถบ home */
/* สีแถบเบราว์เซอร์มือถือ = พื้น header (พื้นหลังหลักของธีม) */
export async function generateViewport(): Promise<Viewport> {
  return { viewportFit: 'cover', themeColor: resolveTheme(await getTheme()).surface };
}

export async function generateMetadata(): Promise<Metadata> {
  const { storeName, tagline } = await getSettings();
  return {
    title: { default: storeName, template: `%s · ${storeName}` },
    description: tagline,
    appleWebApp: { capable: true, title: storeName, statusBarStyle: 'default' },
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // ธีมสีจากหลังบ้าน (/admin/theme) ทับตัวแปรใน globals.css — ค่าผ่าน normalizeHex แล้ว เป็นได้แค่ #rrggbb
  const css = themeCss(await getTheme());
  return (
    <html lang="th" className={`${thai.variable} ${logo.variable} ${script.variable} h-full antialiased`}>
      {css && (
        <head>
          <style id="shop-theme" dangerouslySetInnerHTML={{ __html: css }} />
        </head>
      )}
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <ImageLoadMarker />
        <ServiceWorker />
        <CardCapRadius />
      </body>
    </html>
  );
}
