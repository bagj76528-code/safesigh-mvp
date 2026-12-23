import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000',
  ),
  title: 'SafeSign — 서명 전 계약서 독소조항 검토',
  description:
    '사인하기 전에 3초만. 계약서 속 독소조항과 정중한 수정 요청 멘트를 바로 확인하세요.',
  openGraph: {
    title: 'SafeSign — 서명 전 계약서 독소조항 검토',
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

const SOFTWARE_APPLICATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SafeSign (세이프사인)',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web, Android, iOS',
  url: 'https://safesign-mvp.vercel.app',
  inLanguage: ['ko', 'en'],
  description:
    '서명 전 근로·임대차·프리랜서 계약서와 일반약관의 주의·위험 쟁점을 쉬운 말로 풀어 설명하고 협의 문구 초안을 제안하는 AI 기반 계약서 읽기 보조 웹 도구입니다. 법률 자문이나 위법 판정을 대체하지 않습니다.',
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
