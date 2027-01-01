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
  keywords: [
    'Playn',
    '플레인',
    '계약서 확인',
    '계약서 읽기 보조',
    '알바 계약서 확인',
    '근로계약서 확인',
    '원룸 계약서 특약',
    '임대차 계약서 확인',
    '프리랜서 계약서 확인',
    '어르신 큰글씨 계약서',
  ],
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

const STRUCTURED_DATA_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: BRAND.displayName,
      alternateName: [BRAND.brandName, BRAND.brandNameKo, 'Playn 운영팀'],
      url: SITE_URL,
      logo: `${SITE_URL}/brand/playn-profile-navy-1080.png`,
      email: BRAND.contactEmail,
      description: `${BRAND.shortDescription} ${BRAND.disclaimerShort}.`,
      address: {
        '@type': 'PostalAddress',
        addressCountry: 'KR',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: BRAND.contactEmail,
        url: `${SITE_URL}/contact`,
        availableLanguage: ['ko', 'en'],
      },
      knowsAbout: [
        '대한민국 근로계약서 확인',
        '아르바이트 계약서 체크리스트',
        '원룸·전월세 임대차 계약서 특약 확인',
        '프리랜서·용역 계약서 확인',
        '일반약관 읽기 보조',
        '어르신 큰글씨·음성 계약서 안내',
        'Korean contract reading helper in plain English',
        'South Korea Labor Standards Act & Housing Lease Protection Act reference',
      ],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#application`,
      name: BRAND.displayName,
      alternateName: [BRAND.brandName, BRAND.brandNameKo],
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web, Android, iOS',
      url: SITE_URL,
      inLanguage: ['ko', 'en'],
      description: `${BRAND.shortDescription} ${BRAND.shortDescriptionEn}`,
      keywords:
        'Playn, 플레인, 계약서 확인, 계약서 읽기 보조, 알바 계약서, 원룸 계약서, 근로계약서, 어르신 큰글씨 계약서, Korean contract checker, plain English Korean lease, part-time job contract Korea',
      featureList: [
        '검수된 대한민국 법령 22개 화이트리스트 기반 5단 조항 확인 카드',
        '확인 차 여쭙니다 톤의 정중한 확인 질문 초안 복사',
        '한국어/English (KR | EN) 전체 UI 및 모의 계약서 전환 지원',
        '개인정보 미저장 및 브라우저 자동 가림·전송 전 미리보기 편집',
        '어르신 큰글씨·한국어/영어 음성 읽어주기(Easy-Read) 및 가족 공유',
      ],
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
      author: {
        '@id': `${SITE_URL}/#organization`,
      },
    },
  ],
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
            __html: JSON.stringify(STRUCTURED_DATA_JSON_LD),
          }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
