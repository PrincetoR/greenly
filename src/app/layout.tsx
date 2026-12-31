import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Thai } from 'next/font/google';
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

/* iPhone: ต้อง cover ถึงจะได้ค่า env(safe-area-inset-bottom) — แถบที่ติดล่างจอทุกตัวต้องบวกค่านี้ ไม่งั้นชนแถบ home */
/* สีแถบเบราว์เซอร์มือถือ = พื้น header (พื้นหลังหลักของธีม) */
export async function generateViewport(): Promise<Viewport> {
  return { viewportFit: 'cover', themeColor: resolveTheme(await getTheme()).surface };
}

export async function generateMetadata(): Promise<Metadata> {
  const { storeName, tagline, branding } = await getSettings();
  return {
    title: { default: storeName, template: `%s · ${storeName}` },
    description: tagline,
    appleWebApp: { capable: true, title: storeName, statusBarStyle: 'default' },
    // ไอคอนจากตั้งค่าร้าน (พี่ต่อ 2026-12-31 — เดิมเป็นไฟล์ app/favicon.ico + app/apple-icon.png เปลี่ยนต้อง deploy) · ขนาดตามที่ image-optimize ย่อให้
    icons: { icon: [{ url: branding.favicon, type: 'image/png', sizes: '64x64' }], apple: [{ url: branding.icon, sizes: '512x512' }] },
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // ธีมสีจากหลังบ้าน (/admin/theme) ทับตัวแปรใน globals.css — ค่าผ่าน normalizeHex แล้ว เป็นได้แค่ #rrggbb
  const css = themeCss(await getTheme());
  return (
    <html lang="th" className={`${thai.variable} h-full antialiased`}>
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
