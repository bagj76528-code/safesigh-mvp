import type { Metadata, Viewport } from 'next';

const SITE_URL = 'https://safesign-mvp.vercel.app';

export const viewport: Viewport = {
  themeColor: '#1E3A5F',
};

export const metadata: Metadata = {
  title: '세이프사인 큰글씨 - 어르신 계약서 사진 확인·음성 읽어주기',
  description:
    '어르신과 시력이 불편한 분을 위한 큰글씨 계약서 확인 화면입니다. 사진 최대 5장 촬영·회전, 쉬운 말 해설, 음성 읽어주기, 가족 카카오톡 공유를 지원합니다.',
  alternates: {
    canonical: '/senior',
  },
  openGraph: {
    title: '세이프사인 큰글씨 - 쉬운 계약서 확인',
    description:
      '사진만 찍으면 어려운 계약서를 쉬운 말과 큰 소리로 알려드리고, 가족에게 바로 공유할 수 있어요.',
    url: `${SITE_URL}/senior`,
    type: 'website',
    locale: 'ko_KR',
    siteName: 'SafeSign',
  },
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

const SENIOR_FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: '계약서가 여러 장이어도 한 번에 확인할 수 있나요?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '네, 한 번에 최대 5장까지 사진을 찍거나 앨범에서 골라 함께 확인할 수 있습니다. 미리보기에서 90도 회전이나 흐린 장만 다시 찍기도 가능합니다.',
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
        text: 'SafeSign 자체 서버나 데이터베이스에는 사진을 저장하지 않으며, AI 분석을 위해 암호화 통신으로 Google LLC(Gemini API)에 일시 전송됩니다. 사진 속 이름·주민번호·계좌번호는 자동으로 가려지지 않으므로 촬영 전 종이나 포스트잇으로 가리고 찍어 주세요.',
      },
    },
    {
      '@type': 'Question',
      name: '여기서 괜찮다고 나오면 바로 사인해도 되나요?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '세이프사인 큰글씨는 계약서 이해를 돕는 AI 참고 도구이며 법률 상담이 아닙니다. 중요한 집 계약이나 금액이 큰 계약은 결과를 가족에게 공유하거나 변호사·공인노무사 등 전문가와 함께 꼭 다시 확인하신 뒤 서명하시기 바랍니다.',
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
