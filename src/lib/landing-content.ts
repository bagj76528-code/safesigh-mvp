import { BRAND } from '@/config/brand';
import type { SampleKey } from '@/lib/mockSamples';

export type LandingSlug = SampleKey;

export interface LandingComparisonRow {
  topic: string;
  cautionExample: string;
  checkPoint: string;
  messageAngle: string;
}

export interface LandingFaqItem {
  question: string;
  answer: string;
}

export interface LandingPageContent {
  slug: LandingSlug;
  canonicalPath: `/ko/${LandingSlug}`;
  sampleQueryPath: `/?sample=${LandingSlug}`;
  categoryLabel: string;
  metaTitle: string;
  metaDescription: string;
  keywords: readonly string[];
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  sampleCtaLabel: string;
  stepsTitle: string;
  steps: readonly [
    { title: string; detail: string },
    { title: string; detail: string },
    { title: string; detail: string },
  ];
  tableTitle: string;
  tableSubtitle: string;
  comparisonRows: readonly LandingComparisonRow[];
  faqs: readonly LandingFaqItem[];
}

export const SITE_URL = BRAND.siteUrl;

export const COMMON_PRIVACY_POINTS = [
  '텍스트 입력 시 브라우저에서 주민번호·연락처·이메일·계좌번호·사업자등록번호 패턴을 1차 자동 치환하며, 전송 전 미리보기에서 본인 및 제3자 정보를 직접 지울 수 있습니다.',
  `${BRAND.photoPdfMaskingNotice}.`,
  `${BRAND.displayName} 자체 DB에는 계약서를 저장하지 않으며, AI 해설 생성을 위해 암호화 통신(HTTPS)으로 Google LLC에 실시간 전송됩니다. 세부 고지는 /privacy 페이지에서 확인할 수 있습니다.`,
  '지원 형식: 텍스트, JPG·PNG·WEBP 이미지, 3MB 이하 PDF, .docx, .txt (.doc·.hwp는 PDF 또는 .docx로 저장 후 이용).',
] as const;

export const COMMON_DISCLAIMER_TEXT = BRAND.disclaimerFull;

export const LANDING_PAGES: Record<LandingSlug, LandingPageContent> = {
  labor: {
    slug: 'labor',
    canonicalPath: '/ko/labor',
    sampleQueryPath: '/?sample=labor',
    categoryLabel: '근로·알바 계약서',
    metaTitle: `근로·알바 계약서 서명 전 확인 가이드 | ${BRAND.displayName}`,
    metaDescription:
      '서명 전에 한 번만, 근로계약서·아르바이트 계약서에서 수습 급여, 연장·주휴수당, 급여 공제, 퇴직 조건 등 법령상 확인이 필요한 항목을 쉬운 한국어로 정리해 보세요.',
    keywords: [
      '근로계약서 확인',
      '알바 계약서 체크리스트',
      '수습기간 급여 확인',
      '포괄임금제 확인',
      '퇴사 조건 확인',
      BRAND.brandName,
      BRAND.brandNameKo,
    ],
    heroEyebrow: '16–24세 첫 근로·아르바이트 계약서 서명 전 확인',
    heroTitle:
      '알바·근로계약서, 서명 전에 한 번만 확인 항목과 질문 문구까지 정리하세요',
    heroSubtitle:
      '수습 급여 감액, 연장·주휴수당 포함 여부, 손해 공제, 퇴사 통보 조건처럼 처음 일할 때 헷갈리기 쉬운 조항을 쉬운 한국어로 풀어드려요.',
    sampleCtaLabel: '근로·알바 모의 계약서로 바로 체험하기',
    stepsTitle: '3단계로 근로계약서 핵심 항목 확인하기',
    steps: [
      {
        title: '모의 계약서 체험 또는 계약서 문구 준비',
        detail:
          '회원가입 없이 모의 근로계약서로 바로 연습해 보거나, 실제 확인 시 텍스트·사진·PDF·DOCX에서 개인정보를 가린 뒤 확인할 수 있어요.',
      },
      {
        title: '법령상 확인이 필요한 항목을 쉬운 말로 정리',
        detail:
          '수습 급여 기준, 포괄임금·연장수당, 급여 공제, 3.3% 사업소득 표기 여부 등 서명 전 꼭 짚어볼 항목을 우선순위대로 보여드려요.',
      },
      {
        title: '부담 없이 묻는 확인 질문 초안 복사',
        detail:
          '사장님이나 담당자에게 "확인 차 여쭙니다" 톤으로 부드럽게 조건을 여쭤볼 수 있는 질문 초안을 바로 복사해 참고할 수 있어요.',
      },
    ],
    tableTitle: '근로·알바 계약서에서 자주 확인하는 조항 예시',
    tableSubtitle:
      '아래 예시는 서명 전 확인이 권장되는 일반적인 쟁점이며, 개별 사안은 근무 형태와 공인노무사 등 전문가 확인이 필요합니다.',
    comparisonRows: [
      {
        topic: '수습 기간 급여 감액',
        cautionExample: '수습 3개월 동안 약정 급여의 70%만 지급',
        checkPoint:
          '계약 기간(1년 이상 여부), 단순노무직 해당 여부, 당해 연도 최저임금 90% 기준 충족 여부를 서명 전에 확인해 볼 필요가 있어요.',
        messageAngle:
          '확인 차 수습 기간 급여 비율과 최저임금 기준 적용 여부를 정중히 여쭤보기',
      },
      {
        topic: '연장·야간수당 일괄 포함',
        cautionExample:
          '모든 연장·야간근로는 기본 시급에 포함되어 별도 수당 없음',
        checkPoint:
          '기본급과 고정 연장시간·수당 산정 기준이 구분되어 있는지, 약정 시간을 초과 근무할 때 추가 정산 기준이 있는지 확인해야 해요.',
        messageAngle:
          '기본급과 수당 항목 구분 기재 및 초과 근무 정산 기준 여쭤보기',
      },
      {
        topic: '시재 부족·파손 급여 공제',
        cautionExample:
          '시재 부족이나 기물 파손 시 사전 동의 없이 급여에서 전액 공제',
        checkPoint:
          '임금 전액 지급 원칙상 손해액을 급여에서 일방적으로 공제하는 조항은 법령상 확인이 필요한 항목이에요.',
        messageAngle:
          '급여 일방 공제 문구와 파손·정산 처리 기준이 어떻게 운영되는지 확인 차 여쭤보기',
      },
      {
        topic: '퇴사 조건·동종 취업 제한',
        cautionExample:
          '30일 전 통보 없이 퇴사 시 마지막 달 급여 몰수, 2년 경업금지',
        checkPoint:
          '퇴사 시 급여를 일괄 몰수하거나 직무 범위에 비해 과도한 경업금지 기간을 둔 문구는 서명 전 전문가 확인이 권장되는 항목이에요.',
        messageAngle:
          '퇴사 시 실제 근무한 기간 급여 정산 원칙과 경업금지 범위 확인 차 여쭤보기',
      },
    ],
    faqs: [
      {
        question: `${BRAND.displayName}으로 근로계약서를 보면 법적 효력이 확정되나요?`,
        answer:
          `아니요. ${BRAND.displayName}은 AI를 활용한 계약서 읽기 보조 도구이며 참고용 정보이며 법률 자문이 아닙니다. 서명 전 확인이 필요한 항목과 확인 질문 초안을 정리해 드리는 참고 도구이므로, 최종 확인이나 분쟁 대응은 공인노무사·변호사 또는 고용노동부 상담을 통해 확인하셔야 합니다.`,
      },
      {
        question: '종이 근로계약서 사진이나 한글(.hwp) 파일도 올릴 수 있나요?',
        answer:
          '현재 무료 모의 계약서 체험 모드가 기본이며, 실제 계약서 업로드가 열린 환경에서는 JPG·PNG·WEBP 사진, 3MB 이하 PDF, Word(.docx), TXT 파일과 텍스트 붙여넣기를 지원합니다. 한글(.hwp·.hwpx)과 구형 .doc 파일은 PDF나 .docx로 저장하거나 본문을 복사해 이용해 주세요.',
      },
      {
        question: '계약서에 적힌 주민등록번호나 연락처는 어떻게 처리되나요?',
        answer:
          `텍스트 입력 시 브라우저에서 주민번호·연락처·이메일·계좌번호 등을 1차 자동 치환하고, 전송 전 미리보기에서 본인 및 제3자 정보를 직접 편집할 수 있습니다. ${BRAND.photoPdfMaskingNotice}. 자세한 국외이전 고지는 /privacy 페이지에서 확인하실 수 있습니다.`,
      },
      {
        question: '회원가입이나 결제 없이 이용해 볼 수 있나요?',
        answer:
          '네, 회원가입이나 결제 없이 무료 정보 제공 및 모의 체험 도구로 이용하실 수 있습니다. 서버 보호를 위해 IP당 분당 2회, 일일 5회 요청 한도가 적용됩니다.',
      },
    ],
  },
  lease: {
    slug: 'lease',
    canonicalPath: '/ko/lease',
    sampleQueryPath: '/?sample=lease',
    categoryLabel: '원룸·전월세 계약서',
    metaTitle: `원룸·전월세 임대차 계약서 특약 확인 가이드 | ${BRAND.displayName}`,
    metaDescription:
      '서명 전에 한 번만, 보증금 반환 시기, 수선·원상복구 범위, 중도 퇴실 조건, 임대인 출입 조항 등 원룸·전월세 계약서 특약의 확인 항목을 쉽게 정리해 보세요.',
    keywords: [
      '원룸 계약서 특약',
      '전월세 계약서 확인',
      '보증금 반환 특약',
      '원상복구 비용 조항',
      '자취 첫 계약서',
      BRAND.brandName,
      BRAND.brandNameKo,
    ],
    heroEyebrow: '16–24세 첫 자취 · 원룸·전월세 임대차 계약서 확인',
    heroTitle: '원룸·전월세 계약서, 특약 한 줄을 서명 전에 한 번만 확인하세요',
    heroSubtitle:
      '신규 세입자 조건부 보증금 반환, 생활 마모 포함 원상복구, 보일러·누수 수선비 부담, 사전 통지 없는 출입 등 임대차 계약의 주요 확인 항목을 쉽게 정리해 드려요.',
    sampleCtaLabel: '원룸·전월세 모의 계약서로 바로 체험하기',
    stepsTitle: '3단계로 원룸·전월세 계약서 확인하기',
    steps: [
      {
        title: '원룸 모의 계약서 체험 또는 특약 문구 확인',
        detail:
          '보증금·월세·관리비 조건과 특약사항을 모의 계약서로 먼저 연습해 볼 수 있어요. 큰 글씨와 음성 안내가 필요하면 큰글씨·음성 모드(/senior)를 이용해 보세요.',
      },
      {
        title: '보증금·수선비·방어 특약 확인 항목 정리',
        detail:
          '법령상 확인이 필요한 특약 문구뿐 아니라 전입신고·확정일자·권리변동 관련 확인 포인트 등 놓치기 쉬운 항목을 함께 짚어드려요.',
      },
      {
        title: '임대인·중개사에게 여쭤볼 확인 질문 복사',
        detail:
          '부담 없이 특약 문구 의미나 수선 책임 구분을 여쭤볼 수 있는 "확인 차 여쭙니다" 질문 초안을 바로 복사해 참고할 수 있어요.',
      },
    ],
    tableTitle: '원룸·전월세 계약서에서 자주 확인하는 특약 예시',
    tableSubtitle:
      '임대차 계약은 지역 관행과 보증금 규모에 따라 확인 포인트가 달라질 수 있으므로, 등기부등본 확인 및 전문가 상담을 병행하시는 것이 좋습니다.',
    comparisonRows: [
      {
        topic: '보증금 반환 시점',
        cautionExample: '퇴실 후 새로운 세입자가 구해진 시점에 보증금 반환',
        checkPoint:
          '만기 퇴실 시 보증금 반환을 후속 세입자 입주에 연동하면 이사 자금 일정에 부담이 생길 수 있어 만기일 기준 반환 여부를 확인해야 해요.',
        messageAngle:
          '확인 차 계약 만료일 기준 보증금 반환 원칙을 특약에 함께 적을 수 있는지 여쭤보기',
      },
      {
        topic: '수선·원상복구 범위',
        cautionExample:
          '보일러·에어컨·누수 및 벽지 변색 등 모든 수리비 임차인 전액 부담',
        checkPoint:
          '시간 경과에 따른 통상적 사용 마모와 주요 설비 노후 수선까지 임차인에게 일괄 전가되는지 구분 기준을 확인하는 것이 중요해요.',
        messageAngle:
          '통상 마모 제외 및 보일러·배관 등 주요 설비 노후 수선 책임 구분 여쭤보기',
      },
      {
        topic: '중도 퇴실 비용 부담',
        cautionExample:
          '중도 퇴실 시 잔여 기간 월세 전액 및 중개수수료 지급',
        checkPoint:
          '중도 해지 시 실제 공실 기간과 중개보수 부담 범위가 과도하게 설정되어 있지 않은지, 합의 해지 기준을 미리 확인해 두면 좋아요.',
        messageAngle:
          '중도 퇴실 시 신규 세입자 입주 전까지의 합리적 정산 기준 사전 확인하기',
      },
      {
        topic: '임대인 임의 출입',
        cautionExample:
          '임차인 사전 동의나 연락 없이도 언제든지 호실 출입 가능',
        checkPoint:
          '주거 평온과 직결되는 조항이므로 긴급 상황을 제외하고 사전 연락·일정 협의 후 방문하도록 문구를 확인해 볼 필요가 있어요.',
        messageAngle:
          '점검·안내 시 최소 하루 전 사전 연락 및 동의 절차를 넣을 수 있는지 여쭤보기',
      },
    ],
    faqs: [
      {
        question: '계약서 문구만 확인하면 등기부등본이나 근저당도 알 수 있나요?',
        answer:
          `아니요. ${BRAND.displayName}은 입력된 계약서 문구의 확인 항목을 정리하는 참고 도구이며, 등기부등본 조회·시세 확인·보증보험 가입 가능 여부 심사를 대신하지 않습니다. 계약금 입금 전에는 반드시 최신 등기부등본, 건축물대장, 전입세대열람내역 등을 직접 또는 전문가와 함께 확인하셔야 합니다.`,
      },
      {
        question: '부모님이나 큰 글씨가 필요한 분은 어떻게 이용하나요?',
        answer:
          `전용 ${BRAND.easyReadName}(/senior) 화면을 이용하시면 됩니다. 큰 글씨와 쉬운 말 해설, 한국어 음성 읽어주기(느리게 듣기 지원), 가족 카카오톡 공유 기능을 제공합니다.`,
      },
      {
        question: '계약서 사진 속 집 주소나 계좌번호는 자동으로 가려지나요?',
        answer:
          `아니요. ${BRAND.photoPdfMaskingNotice}. 텍스트 입력 시에는 주민번호·연락처·이메일·계좌번호·사업자등록번호 등의 패턴을 1차 자동 치환하고 전송 전 미리보기에서 직접 지울 수 있습니다.`,
      },
      {
        question: '임대차 계약서 확인 결과는 법률 자문으로 쓸 수 있나요?',
        answer:
          '아니요. 제공되는 해설과 확인 질문 초안은 참고용 정보이며 법률 자문이 아닙니다. 중요한 임대차 계약은 반드시 변호사·공인중개사 등 전문가의 확인을 받으시기 바랍니다.',
      },
    ],
  },
  freelance: {
    slug: 'freelance',
    canonicalPath: '/ko/freelance',
    sampleQueryPath: '/?sample=freelance',
    categoryLabel: '프리랜서·용역 계약서',
    metaTitle: `프리랜서·외주 용역 계약서 확인 가이드 | ${BRAND.displayName}`,
    metaDescription:
      '서명 전에 한 번만, 무제한 수정, 잔금 지급 지연, 저작권·원본 파일 귀속, 중도 해지 기성고 정산 등 프리랜서·외주 계약서의 확인 항목을 쉽게 정리하세요.',
    keywords: [
      '프리랜서 계약서 확인',
      '외주 용역 계약서 체크리스트',
      '무제한 수정 조항',
      '저작권 귀속 특약',
      '첫 외주 계약서',
      BRAND.brandName,
      BRAND.brandNameKo,
    ],
    heroEyebrow: '16–24세 첫 외주 · 프리랜서·용역 계약서 확인',
    heroTitle:
      '프리랜서·용역 계약서, 수정 횟수와 저작권·정산 조건을 서명 전에 확인하세요',
    heroSubtitle:
      '수정 횟수 제한 없음, 최종 고객사 수금 조건부 정산, 잔금 전 저작권·원본 파일 전면 귀속, 중도 취소 시 기성고 누락 등 외주 계약의 핵심 확인 항목을 정리해 드려요.',
    sampleCtaLabel: '프리랜서·용역 모의 계약서로 바로 체험하기',
    stepsTitle: '3단계로 프리랜서·외주 계약서 확인하기',
    steps: [
      {
        title: '외주 용역 모의 계약서로 먼저 연습하기',
        detail:
          '실제 첫 외주를 앞두고 있다면 개인정보가 없는 모의 디자인·개발 용역 계약서로 어떤 항목을 봐야 하는지 미리 익혀 볼 수 있어요.',
      },
      {
        title: '수정·정산·저작권·기성고 확인 항목 정리',
        detail:
          '대한민국 법령과 일반 실무 기준에서 대금 지급 시점, 검수 기한, 포트폴리오·원본 파일 권리, 중도 해지 정산 기준을 우선 정리해 드려요.',
      },
      {
        title: '클라이언트에게 보낼 정중한 확인 질문 복사',
        detail:
          '거래 관계를 해치지 않으면서 기준을 명확히 확인할 수 있는 "확인 차 여쭙니다" 질문 초안을 바로 복사해 참고할 수 있어요.',
      },
    ],
    tableTitle: '프리랜서·외주 계약서에서 자주 확인하는 조항 예시',
    tableSubtitle:
      '외주 계약은 프로젝트 범위와 단가에 따라 협의 여지가 크므로, 아래 항목을 바탕으로 서명 전 서면 합의를 맞춰 두는 것이 좋습니다.',
    comparisonRows: [
      {
        topic: '수정 범위 및 횟수',
        cautionExample: '추가 수정은 발주처 판단에 따라 무제한으로 요청 가능',
        checkPoint:
          '기본 수정 횟수, 검수 회신 기한, 기획 변경 시 추가 비용 단가 기준이 명시되어 있는지 확인해야 해요.',
        messageAngle:
          '확인 차 기본 수정 횟수·검수 기한과 범위 초과 시 추가 협의 기준 여쭤보기',
      },
      {
        topic: '잔금 지급 조건·기성고',
        cautionExample:
          '최종 고객사 수금 후 90일 이내 지급, 중도 취소 시 기성고 정산 없음',
        checkPoint:
          '제3자 수금에 연동된 지급 조건이나 장기 정산, 발주처 사정 해지 시 기성고 누락은 서명 전 꼭 짚어봐야 할 항목이에요.',
        messageAngle:
          '납품·검수 완료 후 고정 지급일과 중도 해지 시 진행분 정산 기준 여쭤보기',
      },
      {
        topic: '저작권·원본 파일·포트폴리오',
        cautionExample:
          '대금 완납 전이라도 모든 시안·원본·기존 도구의 저작권 즉시 귀속',
        checkPoint:
          '권리 이전 시점이 잔금 완납 후인지, 기존 보유 도구·소스와 개인 포트폴리오 게시 권한이 보호되는지 확인해야 해요.',
        messageAngle:
          '잔금 완납 시점 권리 이전, 기존 보유 도구 제외 및 포트폴리오 게시 가능 여부 여쭤보기',
      },
      {
        topic: '손해배상 한도',
        cautionExample:
          '계약 금액과 무관하게 모든 직·간접 손해를 한도 없이 배상',
        checkPoint:
          '총 배상 책임 상한(예: 수령한 용역 대금 범위 내)이 빠져 있으면 예상치 못한 분쟁 시 과도한 책임을 질 수 있어 전문가 확인이 권장돼요.',
        messageAngle:
          '손해배상 책임 범위를 계약 대금 한도 내로 맞출 수 있는지 확인 차 여쭤보기',
      },
    ],
    faqs: [
      {
        question: '긴 한국어 용역 계약서도 핵심 항목만 추려볼 수 있나요?',
        answer:
          '실제 업로드가 열린 환경에서는 텍스트 최대 30,000자, 3MB 이하 PDF, .docx 파일을 지원합니다. 4,000자를 초과하는 긴 텍스트는 1차 규칙 점검에서 감지된 조항과 주변 문맥을 우선 추려 정리합니다.',
      },
      {
        question: `${BRAND.displayName}이 제안한 확인 질문을 그대로 계약서 특약에 넣어도 되나요?`,
        answer:
          `아니요. ${BRAND.displayName}의 문구는 상대방에게 조건을 여쭤보기 위한 참고용 질문 초안이며 법률 문서 작성 서비스가 아닙니다. 실제 계약서 조문 수정이나 고액 프로젝트·지식재산권 사안은 반드시 변호사 등 전문가의 검토를 거치시기 바랍니다.`,
      },
      {
        question: '유료 요금제나 결제 기능이 있나요?',
        answer:
          `아니요. 현재 ${BRAND.displayName}은 결제나 유료 리포트 판매 없이 무료 정보 제공 및 모의 체험 전용으로 운영되고 있습니다.`,
      },
      {
        question: '클라이언트 회사명이나 담당자 실명은 어떻게 가릴 수 있나요?',
        answer:
          '텍스트 입력 후 전송 전 가림 미리보기 단계에서 상대방(제3자)의 성명·상호·사업자번호·주소를 일괄 가림 도우미로 한 번에 치환하거나 직접 편집해 지운 뒤 전송할 수 있습니다.',
      },
    ],
  },
  terms: {
    slug: 'terms',
    canonicalPath: '/ko/terms',
    sampleQueryPath: '/?sample=terms',
    categoryLabel: '일반약관·이용약관',
    metaTitle: `서비스 이용약관·일반 계약서 확인 가이드 | ${BRAND.displayName}`,
    metaDescription:
      '서명 전에 한 번만, 자동 갱신·까다로운 해지 절차, 이용자 콘텐츠 포괄 활용권, 전면 면책·환불 불가 조항 등 일반약관의 확인 항목을 쉬운 한국어로 정리하세요.',
    keywords: [
      '이용약관 확인',
      '자동갱신 해지 조항',
      '구독 약관 확인',
      '면책 조항 점검',
      BRAND.brandName,
      BRAND.brandNameKo,
    ],
    heroEyebrow: '일반약관·구독계약 서명·동의 전 확인',
    heroTitle:
      '길고 복잡한 이용약관, 동의 버튼 누르기 전에 한 번만 핵심 항목을 확인하세요',
    heroSubtitle:
      '자동 갱신과 까다로운 해지 방식, 업로드 데이터 포괄 활용권, 배상 한도 0원·환불 불가, 일방적 약관 변경 등 주요 확인 포인트를 쉬운 말로 정리해 드려요.',
    sampleCtaLabel: '일반약관 모의 문서로 바로 체험하기',
    stepsTitle: '3단계로 이용약관·일반 계약서 확인하기',
    steps: [
      {
        title: '일반약관 모의 문서로 먼저 체험하기',
        detail:
          '구독 서비스, 학원·헬스장 약관, 일반 계약서에서 자주 등장하는 확인 항목을 모의 문서로 먼저 살펴볼 수 있어요.',
      },
      {
        title: '자동 갱신·환불·데이터 권리·면책 항목 파악',
        detail:
          '장문의 약관 속에서 이용자에게 불리하게 작용할 수 있는 핵심 조항을 원문 인용과 함께 쉬운 한국어로 요약해 드려요.',
      },
      {
        title: '담당자 확인 질문 초안 복사',
        detail:
          '고객센터나 담당자에게 해지 방법·환불 기준·데이터 활용 범위를 부드럽게 여쭤볼 수 있는 확인 질문 초안을 바로 복사해 참고할 수 있어요.',
      },
    ],
    tableTitle: '일반약관·계약서에서 자주 확인하는 조항 예시',
    tableSubtitle:
      '약관 규제 및 소비자 보호 기준은 서비스 유형과 거래 성격에 따라 달라질 수 있으므로, 중요한 계약은 전문가와 함께 확인해 주세요.',
    comparisonRows: [
      {
        topic: '자동 갱신 및 해지 방식',
        cautionExample:
          '매년 자동 갱신되며 갱신 60일 전까지 등기우편으로만 해지 가능',
        checkPoint:
          '사전 갱신 안내 여부와 온라인 등 합리적인 해지 수단이 보장되는지, 해지 통보 기한이 지나치게 길지 않은지 확인이 필요해요.',
        messageAngle:
          '확인 차 갱신 전 사전 안내 및 온라인·이메일 해지 가능 여부 여쭤보기',
      },
      {
        topic: '이용자 콘텐츠·데이터 활용권',
        cautionExample:
          '업로드한 모든 자료의 영구적·무상 가공, AI 학습 및 제3자 상업 판매 허용',
        checkPoint:
          '서비스 제공 목적을 넘어 개인 파일이나 기밀 자료가 영구 활용·제3자 제공 대상이 되지 않는지 범위 제한 여부를 확인해야 해요.',
        messageAngle:
          '데이터 활용 범위가 서비스 제공 목적에 한정되는지 확인 차 여쭤보기',
      },
      {
        topic: '전면 면책 및 환불 불가',
        cautionExample:
          '결제 후 어떠한 경우에도 환불 불가, 서비스 장애·유출 배상 한도 0원',
        checkPoint:
          '사업자의 고의·중과실까지 면책하거나 법정 청약철회·중도해지 환불 기준을 일괄 배제하는 문구는 법령상 확인이 필요한 항목이에요.',
        messageAngle:
          '중도 해지·미사용 기간 환불 기준과 고의·중과실 책임 적용 여부 여쭤보기',
      },
      {
        topic: '일방적 약관 변경',
        cautionExample: '사전 고지 없이 본 약관과 요금을 일방적으로 변경',
        checkPoint:
          '불리한 변경 시 사전 공지 기간과 거부·해지권이 보장되는지 서명·동의 전에 확인해 보세요.',
        messageAngle:
          '약관이나 요금 변경 시 사전 통지 기간과 해지 가능 여부 확인 차 여쭤보기',
      },
    ],
    faqs: [
      {
        question: '기밀이 포함된 문서나 약관을 올려도 자체 서버에 저장되지 않나요?',
        answer:
          `${BRAND.displayName} 자체 데이터베이스나 스토리지에는 문서를 저장하지 않습니다. 다만 AI 해설 생성을 위해 입력 내용이 Google LLC로 암호화 전송되므로, 대외비·영업비밀이나 본인·제3자 개인정보는 전송 전 미리보기에서 반드시 익명화(예: A사, ○○○)하신 뒤 이용하시기 바랍니다.`,
      },
      {
        question: '확인 결과에 강조 표시가 나오면 무조건 계약하면 안 되나요?',
        answer:
          '반드시 그렇지는 않습니다. AI는 일반적인 기준에서 미리 확인이 필요한 문구를 짚어주는 참고 도구이므로, 상대방에게 조항의 의도와 예외 조건을 여쭤보고 중요한 사안은 변호사 등 전문가의 확인을 받아 결정하시는 것이 좋습니다.',
      },
      {
        question: '한글(.hwp)이나 오래된 .doc 형식 파일도 바로 올릴 수 있나요?',
        answer:
          '현재 .hwp·.hwpx 및 구형 .doc 파일은 직접 지원하지 않습니다. PDF(3MB 이하)나 .docx로 저장하거나 본문을 복사해 이용해 주세요.',
      },
      {
        question: '개인정보 처리와 국외이전 기준은 어디서 확인하나요?',
        answer:
          '전용 개인정보 처리방침 페이지(/privacy)에서 수집·이용 항목, 개인정보 보호법 제28조의8 제2항에 따른 국외이전 5개 고지 항목, 만 14세 미만 이용 제한 안내를 확인하실 수 있습니다.',
      },
    ],
  },
};

export const LANDING_SLUGS: readonly LandingSlug[] = [
  'labor',
  'lease',
  'freelance',
  'terms',
];
