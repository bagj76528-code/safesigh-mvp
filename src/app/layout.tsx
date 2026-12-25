import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import { BRAND, SITE_URL } from '@/config/brand';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
};

const PAGE_TITLE = `${BRAND.displayName} — ${BRAND.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: PAGE_TITLE,
  description: BRAND.shortDescription,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: PAGE_TITLE,
    description: BRAND.shortDescription,
    url: SITE_URL,
    type: 'website',
    locale: 'ko_KR',
    siteName: BRAND.brandName,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: PAGE_TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_TITLE,
    description: BRAND.shortDescription,
    images: ['/opengraph-image'],
  },
};

const SOFTWARE_APPLICATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: BRAND.displayName,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web, Android, iOS',
  url: SITE_URL,
  inLanguage: ['ko'],
  description: `${BRAND.shortDescription} ${BRAND.disclaimerShort}.`,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-slate-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(SOFTWARE_APPLICATION_JSON_LD),
          }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
