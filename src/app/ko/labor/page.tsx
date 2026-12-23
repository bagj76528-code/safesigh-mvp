import type { Metadata } from 'next';
import { LandingTemplate } from '@/components/LandingTemplate';
import { LANDING_PAGES, SITE_URL } from '@/lib/landing-content';

// Next.js 16 (cacheComponents: true)에서는 동적 요청 API를 사용하지 않는
// Server Component 페이지가 자동으로 정적 프리렌더링(○ Static)된다.
export async function generateMetadata(): Promise<Metadata> {
  const page = LANDING_PAGES.labor;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    keywords: [...page.keywords],
    alternates: {
      canonical: page.canonicalPath,
    },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: `${SITE_URL}${page.canonicalPath}`,
      type: 'website',
      locale: 'ko_KR',
      siteName: 'SafeSign',
    },
  };
}

export default function LaborLandingPage() {
  return <LandingTemplate slug="labor" />;
}
