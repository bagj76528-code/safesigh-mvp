import type { Metadata } from 'next';
import { LandingTemplate } from '@/components/LandingTemplate';
import { LANDING_PAGES, SITE_URL } from '@/lib/landing-content';

export async function generateMetadata(): Promise<Metadata> {
  const page = LANDING_PAGES.freelance;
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

export default function FreelanceLandingPage() {
  return <LandingTemplate slug="freelance" />;
}
