import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000',
  ),
  title: 'SafeSign — 계약서 독소조항 AI 스캐너',
  description:
    '단순 번역기가 아닙니다. 계약서 속 독소조항을 찾아내고, 기분 상하지 않는 수정 요청 멘트까지 바로 작성해 드립니다.',
  openGraph: {
    title: 'SafeSign — 계약서 독소조항 AI 스캐너',
    description: '서명 전 계약서 독소조항 진단과 협의 멘트를 한 번에 확인하세요.',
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
      <body className="min-h-full bg-[#FAFAFA] text-zinc-900">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
