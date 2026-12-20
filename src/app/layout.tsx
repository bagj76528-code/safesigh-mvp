import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#F5F3EE',
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000',
  ),
  title: 'SafeSign — Contract Risk Intelligence',
  description:
    '사인하기 전에 3초만. 계약서 속 독소조항과 정중한 수정 요청 멘트를 바로 확인하세요.',
  openGraph: {
    title: 'SafeSign — Contract Risk Intelligence',
    description:
      '사인하기 전에 3초만. 계약서 속 독소조항과 정중한 수정 요청 멘트를 바로 확인하세요.',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'SafeSign',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="ko"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAFAFA] text-[#141413]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
