import type { Metadata, Viewport } from 'next';
import { BRAND } from '@/config/brand';

export const viewport: Viewport = {
  themeColor: '#1E3A5F',
};

export const metadata: Metadata = {
  title: `${BRAND.displayName} ${BRAND.easyReadName} - 계약서 사진 확인·음성 읽어주기`,
  description:
    '큰 글씨와 음성 읽어주기로 어려운 계약서를 쉽게 이해할 수 있는 Easy-Read 화면입니다. 사진 최대 5장 확인·회전, 쉬운 말 해설, 한국어 음성 안내, 가족 공유를 지원합니다.',
  alternates: {
    canonical: '/senior',
  },
  openGraph: {
    title: `${BRAND.displayName} ${BRAND.easyReadName}`,
    description:
      '어려운 계약서를 큰 글씨와 쉬운 말, 한국어 음성으로 차근차근 확인하고 가족과 공유할 수 있어요.',
    url: `${BRAND.siteUrl}/senior`,
    type: 'website',
    locale: 'ko_KR',
    siteName: BRAND.brandName,
  },
  manifest: '/senior-manifest.json',
  appleWebApp: {
    capable: true,
    title: BRAND.easyReadManifestShortName,
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/icons/senior-icon-192.png',
    apple: '/icons/senior-apple-touch-icon.png',
  },
};

const SENIOR_FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: '계약서가 여러 장이어도 한 번에 확인할 수 있나요?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '네, 실제 사진 업로드가 열린 환경에서는 한 번에 최대 5장까지 사진을 찍거나 앨범에서 골라 함께 확인할 수 있습니다. 미리보기에서 90도 회전이나 흐린 장만 다시 찍기도 가능합니다.',
      },
    },
    {
      '@type': 'Question',
      name: '글씨가 잘 안 보이면 소리로 들을 수 있나요?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '네, 결과 화면의 큰 소리로 읽어주기 버튼과 항목별 이 부분만 듣기 버튼을 누르면 한국어 음성으로 읽어드립니다. 상단의 느리게 듣기를 켜면 속도를 늦춰 들으실 수 있고, 서버 음성이 잠시 지연되면 기기 내장 음성으로 자동 전환됩니다.',
      },
    },
    {
      '@type': 'Question',
      name: '찍은 계약서 사진은 저장되나요?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${BRAND.displayName} 자체 서버나 데이터베이스에는 사진을 저장하지 않으며, AI 해설 생성을 위해 암호화 통신으로 Google LLC에 일시 전송됩니다. 사진·PDF는 자동 가림이 적용되지 않을 수 있으니 이름·주소·연락처를 먼저 가린 뒤 올려 주세요.`,
      },
    },
    {
      '@type': 'Question',
      name: '여기서 큰 문제가 없다고 나오면 바로 사인해도 되나요?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${BRAND.displayName} ${BRAND.easyReadName}는 계약서 이해를 돕는 AI 참고 도구이며 법률 자문이 아닙니다. 중요한 집 계약이나 금액이 큰 계약은 결과를 가족에게 공유하거나 변호사·공인노무사 등 전문가와 함께 꼭 다시 확인하신 뒤 서명하시기 바랍니다.`,
      },
    },
  ],
};

export default function SeniorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SENIOR_FAQ_JSON_LD) }}
      />
      {children}
    </>
  );
}
