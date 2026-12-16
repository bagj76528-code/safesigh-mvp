import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';

const SITE_TITLE =
  '세이프사인 (SafeSign) - 서명 전 10초, 계약서 독소조항 AI 스캐너';
const SITE_DESCRIPTION =
  '알바·원룸·프리랜서 계약서의 불리한 독소조항을 AI가 신호등으로 분석하고, 바로 보낼 수 있는 수정 요청 멘트까지 작성해 드립니다.';

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: 'website',
    locale: 'ko_KR',
    siteName: 'SafeSign 세이프사인',
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
