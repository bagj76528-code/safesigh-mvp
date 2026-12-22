import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  themeColor: '#1E3A5F',
};

export const metadata: Metadata = {
  title: '세이프사인 큰글씨 - 쉬운 계약서 확인',
  description:
    '사진만 찍으면 어려운 계약서를 쉬운 말과 큰 소리로 알려드려요.',
  manifest: '/senior-manifest.json',
  appleWebApp: {
    capable: true,
    title: '큰글씨 계약서',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/icons/senior-icon-192.png',
    apple: '/icons/senior-apple-touch-icon.png',
  },
};

export default function SeniorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
