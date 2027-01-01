import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Noto_Sans_KR } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import { BRAND, SITE_URL } from '@/config/brand';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSansKr = Noto_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans-kr',
  display: 'swap',
  preload: false,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-jetbrains-mono',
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
    <html
      lang="ko"
      className={`${inter.variable} ${notoSansKr.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full bg-white text-slate-900 selection:bg-[#1E3A5F]/15 selection:text-[#1E3A5F]">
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
