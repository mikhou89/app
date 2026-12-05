import type { Metadata, Viewport } from 'next';
import { AppShell } from '@/components/shell';
import './globals.css';

export const metadata: Metadata = {
  title: 'MIDA — Courses intelligentes & repas simplifiés',
  description: 'Planifiez vos repas, générez votre liste de courses et comparez Carrefour, Aziza et MG. ميدَة: شري بذكاء ووفّر فلوسك.',
  applicationName: 'MIDA',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/favicon.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'MIDA', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#184a33',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
