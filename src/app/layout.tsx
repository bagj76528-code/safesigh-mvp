import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '세이프사인 (SafeSign) - 계약서 독소조항 AI 스캐너',
  description: '서명 전 10초, 계약서 독소조항 AI 스캐너',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
