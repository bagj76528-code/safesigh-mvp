import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
  themeColor: '#F2F4F6',
};

export const metadata: Metadata = {
  title: '세이프사인 큰글씨 — 어르신 계약서 사진 확인',
  description:
    '어려운 계약서를 사진만 찍어 쉬운 말로 확인하고 큰 소리로 들어보세요. 가족에게 바로 공유할 수 있습니다.',
};

export default function SeniorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
