import type { SampleKey } from '@/components/safesign/SamplePickerModal';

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

export const SITE_URL = 'https://safesign-mvp.vercel.app';

export const COMMON_PRIVACY_POINTS = [
  '텍스트 붙여넣기 및 .docx·.txt 추출 본문은 전송 전 브라우저에서 이메일·주민/외국인번호·연락처·여권번호·계좌번호 패턴을 자동 치환합니다.',
  '성명·상세 주소와 사진·PDF 파일 속 글자는 자동 마스킹되지 않으므로, 업로드 전에 직접 지우거나 종이로 가려 주세요.',
  'SafeSign 자체 DB에는 계약서를 저장하지 않으며, AI 분석을 위해 암호화 통신(HTTPS)으로 Google LLC(Gemini API)에 일시 전송됩니다.',
  '지원 형식: 텍스트, JPG·PNG·WEBP 이미지, 3MB 이하 PDF, .docx, .txt (.doc·.hwp는 PDF 또는 .docx로 저장 후 이용).',
] as const;

export const COMMON_DISCLAIMER_TEXT =
  'SafeSign은 AI를 활용한 계약서 읽기 보조 도구이며, 변호사법·공인노무사법상 법률 상담·감정·대리를 제공하지 않습니다. 분석 결과와 예시 문구는 일반적인 점검 참고 자료일 뿐이며, 개별 사안의 법적 효력이나 최종 서명·분쟁 대응은 반드시 변호사·공인노무사 등 전문가의 확인을 받으시기 바랍니다.';

export const LANDING_PAGES: Record<LandingSlug, LandingPageContent> = {
  labor: {
    slug: 'labor',
    canonicalPath: '/ko/labor',
    sampleQueryPath: '/?sample=labor',
    categoryLabel: '근로·알바 계약서',
    metaTitle: '근로·알바 계약서 독소조항 점검 가이드 | SafeSign 세이프사인',
    metaDescription:
      '서명 전 근로계약서·아르바이트 계약서에서 수습 급여, 연장·주휴수당, 급여 공제, 퇴직 위약금 등 확인이 필요한 쟁점을 AI로 빠르게 정리해 보세요.',
    keywords: [
      '근로계약서 확인',
      '알바 계약서 독소조항',
      '수습기간 급여',
      '포괄임금제 확인',
      '퇴사 위약금 조항',
      '세이프사인',
    ],
    heroEyebrow: '근로·아르바이트 계약서 서명 전 점검',
    heroTitle: '알바·근로계약서, 서명 전 쟁점과 질문 문구까지 한 번에 정리하세요',
    heroSubtitle:
      '수습 급여 감액, 연장·주휴수당 포함 여부, 손해 공제, 퇴사 통보 조건처럼 근로자에게 불리하게 작용할 수 있는 조항을 쉬운 말로 풀어드려요.',
    sampleCtaLabel: '근로·알바 샘플 계약서로 바로 체험하기',
    stepsTitle: '3단계로 근로계약서 핵심 쟁점 확인하기',
    steps: [
      {
        title: '계약서 붙여넣기 또는 사진·PDF·DOCX 올리기',
        detail:
          '회원가입 없이 근로계약서 전체나 궁금한 조항만 붙여넣거나, JPG·PNG 사진, 3MB 이하 PDF, .docx 파일을 올릴 수 있어요.',
      },
      {
        title: '위험·주의 쟁점을 쉬운 설명으로 확인',
        detail:
          '수습 급여 기준, 포괄임금·연장수당, 급여 공제, 3.3% 사업소득 적용 여부 등 일반적으로 서명 전 짚어볼 쟁점을 우선순위대로 보여드려요.',
      },
      {
        title: '정중한 톤·단호한 톤 질문 문구 복사',
        detail:
          '사장님이나 인사 담당자에게 부담 없이 조건을 확인하거나 수정을 요청할 수 있는 대화형 문구 초안을 바로 복사해 참고할 수 있어요.',
      },
    ],
    tableTitle: '근로·알바 계약서에서 자주 점검하는 조항 예시',
    tableSubtitle:
      '아래 예시는 실제 분쟁이나 오해가 잦아 서명 전 확인이 권장되는 일반적인 쟁점이며, 개별 적용 여부는 근무 형태와 전문가 확인이 필요합니다.',
    comparisonRows: [
      {
        topic: '수습 기간 급여 감액',
        cautionExample: '수습 3개월 동안 약정 급여의 70%만 지급',
        checkPoint:
          '계약 기간(1년 이상 여부), 단순노무직 해당 여부, 당해 연도 최저임금 90% 기준 충족 여부를 확인해 볼 필요가 있어요.',
        messageAngle:
          '수습 기간 급여 비율과 최저임금 기준 적용 여부를 정중히 여쭤보기',
      },
      {
        topic: '연장·야간수당 일괄 포함',
        cautionExample: '모든 연장·야간근로는 기본 시급에 포함되어 별도 수당 없음',
        checkPoint:
          '기본급과 고정 연장시간·수당 산정 기준이 구분되어 있는지, 약정 시간을 초과 근무할 때 추가 정산 기준이 있는지 점검해야 해요.',
        messageAngle:
          '기본급과 수당 항목 구분 기재 및 초과 근무 정산 기준 확인 요청',
      },
      {
        topic: '시재 부족·파손 급여 공제',
        cautionExample: '시재 부족이나 기물 파손 시 사전 동의 없이 급여에서 전액 공제',
        checkPoint:
          '임금 전액 지급 원칙상 손해액을 급여에서 일방적으로 공제하는 조항은 분쟁 소지가 커서 삭제 또는 별도 협의 기준 확인이 필요해요.',
        messageAngle:
          '급여 일방 공제 문구 조정 및 파손·정산 처리 절차 명확화 요청',
      },
      {
        topic: '퇴사 위약금·동종 취업 금지',
        cautionExample: '30일 전 통보 없이 퇴사 시 마지막 달 급여 몰수, 2년 경업금지',
        checkPoint:
          '일정한 위약금·급여 몰수를 미리 정해두는 문구나 직무 범위에 비해 과도한 경업금지 기간은 서명 전 전문가 확인이 권장되는 쟁점이에요.',
        messageAngle:
          '퇴사 시 급여 정산 원칙 확인 및 경업금지 범위·기간 조율 문의',
      },
    ],
    faqs: [
      {
        question: 'SafeSign으로 근로계약서를 보면 법적 효력이나 위법 여부가 확정되나요?',
        answer:
          '아니요. SafeSign은 AI를 활용한 계약서 읽기 보조 도구이며 법률 자문이나 위법 판정을 제공하지 않습니다. 일반적으로 서명 전 확인이 필요한 쟁점과 질문 초안을 정리해 드리는 참고용 도구이므로, 최종 판단이나 분쟁 대응은 공인노무사·변호사 또는 고용노동부 상담을 통해 확인하셔야 합니다.',
      },
      {
        question: '종이 근로계약서 사진이나 한글(.hwp) 파일도 올릴 수 있나요?',
        answer:
          'JPG·PNG·WEBP 사진, 3MB 이하 PDF, Word(.docx), TXT 파일과 직접 텍스트 붙여넣기를 지원합니다. 한글(.hwp·.hwpx)과 구형 .doc 파일은 직접 업로드할 수 없으므로 문서 프로그램에서 PDF나 .docx로 저장해 올리거나 본문을 복사해 붙여넣어 주세요.',
      },
      {
        question: '계약서에 적힌 주민등록번호나 연락처는 안전하게 처리되나요?',
        answer:
          '텍스트 입력이나 .docx·.txt 파일에서 추출된 본문은 전송 전 브라우저에서 이메일·주민/외국인등록번호·연락처·여권번호·계좌번호 패턴을 자동 마스킹합니다. 다만 성명·주소와 사진·PDF 내부 글자는 자동으로 가려지지 않으므로 업로드 전 직접 가려 주셔야 하며, 분석을 위해 Google LLC(Gemini API)로 암호화 전송되지만 SafeSign 자체 DB에는 저장되지 않습니다.',
      },
      {
        question: '회원가입 없이 바로 사용해 볼 수 있나요?',
        answer:
          '네, 별도 로그인 없이 무료 베타로 바로 이용하실 수 있습니다. 서버 보호를 위해 IP당 분당 2회, 일일 5회 분석 한도가 적용되며, 내 계약서가 없어도 샘플 계약서로 먼저 결과를 체험해 보실 수 있습니다.',
      },
    ],
  },
  lease: {
    slug: 'lease',
    canonicalPath: '/ko/lease',
    sampleQueryPath: '/?sample=lease',
    categoryLabel: '원룸·전월세 계약서',
    metaTitle: '원룸·전월세 임대차 계약서 특약 점검 가이드 | SafeSign 세이프사인',
    metaDescription:
      '보증금 반환 시기, 수선·원상복구 범위, 중도 퇴실 중개수수료, 임대인 출입 조항 등 원룸·전월세 계약서 특약 쟁점을 서명 전에 쉽게 확인해 보세요.',
    keywords: [
      '원룸 계약서 특약',
      '전월세 계약서 확인',
      '보증금 반환 특약',
      '원상복구 비용 조항',
      '임대차 계약서 점검',
      '세이프사인',
    ],
    heroEyebrow: '원룸·전월세 임대차 계약서 서명 전 점검',
    heroTitle: '원룸·전월세 계약서, 특약 한 줄이 보증금을 바꾸기 전에 확인하세요',
    heroSubtitle:
      '신규 세입자 조건부 보증금 반환, 생활 마모 포함 원상복구, 보일러·누수 수선비 전가, 사전 통지 없는 출입 등 임대차 계약의 주요 쟁점을 알기 쉽게 정리해 드려요.',
    sampleCtaLabel: '원룸·전세 샘플 계약서로 바로 체험하기',
    stepsTitle: '3단계로 원룸·전월세 계약서 확인하기',
    steps: [
      {
        title: '임대차 계약서 본문·특약 입력 또는 촬영',
        detail:
          '보증금·월세·관리비 상단 조건과 특약사항까지 함께 붙여넣거나 사진·PDF·DOCX로 올릴 수 있어요. 어르신은 /senior 큰글씨 화면에서 최대 5장까지 찍어 음성으로 들으실 수 있어요.',
      },
      {
        title: '보증금·수선비·누락 방어 특약 쟁점 점검',
        detail:
          '불리할 수 있는 특약뿐 아니라 전입신고·확정일자·권리변동 관련 확인 포인트 등 계약 조건에 맞춰 놓치기 쉬운 항목을 함께 짚어드려요.',
      },
      {
        title: '임대인·중개사에게 보낼 확인 문구 복사',
        detail:
          '감정을 상하지 않게 특약 문구 조율이나 수선 책임 구분을 문의할 수 있는 정중한 톤·단호한 톤 문구 초안을 참고해 보세요.',
      },
    ],
    tableTitle: '원룸·전월세 계약서에서 자주 점검하는 특약 예시',
    tableSubtitle:
      '임대차 계약은 지역 관행과 보증금 규모에 따라 확인 포인트가 달라질 수 있으므로, 아래 쟁점을 바탕으로 등기부등본과 전문가 확인을 병행하시는 것이 안전합니다.',
    comparisonRows: [
      {
        topic: '보증금 반환 시점',
        cautionExample: '퇴실 후 새로운 세입자가 구해진 시점에 보증금 반환',
        checkPoint:
          '만기 퇴실 시 보증금 반환을 후속 세입자 입주에 연동하면 이사 자금 일정에 큰 부담이 생길 수 있어 만기일 기준 반환 여부를 확인해야 해요.',
        messageAngle:
          '계약 만료일 기준 보증금 반환 원칙을 특약에 명확히 기재해 달라고 요청',
      },
      {
        topic: '수선·원상복구 범위',
        cautionExample: '보일러·에어컨·누수 및 벽지 변색 등 모든 수리비 임차인 전액 부담',
        checkPoint:
          '시간 경과에 따른 통상적 사용 마모와 주요 설비 노후 수선까지 임차인에게 일괄 전가되는지 구분 기준을 확인하는 것이 중요해요.',
        messageAngle:
          '통상 마모 제외 및 보일러·배관 등 주요 설비 노후 수선 책임 구분 문의',
      },
      {
        topic: '중도 퇴실 비용 부담',
        cautionExample: '중도 퇴실 시 잔여 기간 월세 전액 및 중개수수료 위약금 지급',
        checkPoint:
          '중도 해지 시 실제 공실 기간과 중개보수 부담 범위가 과도하게 설정되어 있지 않은지, 합의 해지 조건을 미리 확인해 두면 좋아요.',
        messageAngle:
          '중도 퇴실 시 신규 세입자 입주 전까지의 합리적 정산 기준 사전 확인',
      },
      {
        topic: '임대인 임의 출입',
        cautionExample: '임차인 사전 동의나 연락 없이도 언제든지 호실 출입 가능',
        checkPoint:
          '주거 평온과 직결되는 조항이므로 긴급 상황을 제외하고 사전 연락·일정 협의 후 방문하도록 문구를 조율할 필요가 있어요.',
        messageAngle:
          '점검·안내 시 최소 하루 전 사전 연락 및 동의 절차 명시 요청',
      },
    ],
    faqs: [
      {
        question: '계약서 사진만 확인하면 전세사기나 근저당 위험도 알 수 있나요?',
        answer:
          '아니요. SafeSign은 입력된 계약서 문구의 쟁점을 정리하는 도구이며, 등기부등본 조회·시세 확인·보증보험 가입 가능 여부 심사를 대신하지 않습니다. 계약금 입금 전에는 반드시 최신 등기부등본, 건축물대장, 전입세대열람내역 등을 직접 또는 전문가와 함께 확인하셔야 합니다.',
      },
      {
        question: '부모님이나 어르신이 원룸 계약서를 사진으로 보시려면 어떻게 하나요?',
        answer:
          '어르신 전용 배리어프리 화면(/senior)을 이용하시면 됩니다. 큰 글씨 화면에서 카메라로 최대 5장까지 찍어 미리보기·회전 확인 후 쉬운 말 설명을 큰 소리로 들으실 수 있고, 결과를 가족 카카오톡으로 바로 공유할 수 있습니다.',
      },
      {
        question: '계약서 사진 속 집 주소나 계좌번호는 자동으로 가려지나요?',
        answer:
          '아니요. 이미지나 PDF 파일 안의 개인정보는 자동으로 마스킹되지 않습니다. 사진 촬영 전 이름·주민번호·계좌번호·상세 주소 부분은 종이나 포스트잇으로 가리고 찍어 주세요. 텍스트 붙여넣기 시에는 이메일·주민번호·연락처·여권번호·계좌번호 패턴만 브라우저에서 자동 치환됩니다.',
      },
      {
        question: '임대차 계약서가 여러 장인데 한 번에 분석할 수 있나요?',
        answer:
          '메인 화면(/)에서는 텍스트 붙여넣기, 3MB 이하 PDF(다중 페이지 포함), .docx 파일을 올릴 수 있고, 어르신 큰글씨 화면(/senior)에서는 계약서 사진을 한 번에 최대 5장까지 이어서 촬영·선택해 페이지 간 특약을 함께 확인할 수 있습니다.',
      },
    ],
  },
  freelance: {
    slug: 'freelance',
    canonicalPath: '/ko/freelance',
    sampleQueryPath: '/?sample=freelance',
    categoryLabel: '프리랜서·용역 계약서',
    metaTitle: '프리랜서·외주 용역 계약서 독소조항 점검 가이드 | SafeSign 세이프사인',
    metaDescription:
      '무제한 수정, 대금 지급 지연(Net 60/90), 저작권·원본 파일 선귀속, 중도 해지 기성고 누락 등 프리랜서·외주 계약서 쟁점을 서명 전에 점검하세요.',
    keywords: [
      '프리랜서 계약서 확인',
      '외주 용역 계약서 독소조항',
      '무제한 수정 조항',
      '저작권 귀속 특약',
      '영문 MSA 계약서',
      '세이프사인',
    ],
    heroEyebrow: '프리랜서·외주·MSA 계약서 서명 전 점검',
    heroTitle: '프리랜서·용역 계약서, 무제한 수정과 저작권·정산 함정을 먼저 짚어보세요',
    heroSubtitle:
      '수정 횟수 제한 없음, 최종 고객사 수금 조건부 정산, 잔금 전 저작권·원본 파일 전면 귀속, 상한 없는 배상 책임 등 외주 계약의 핵심 쟁점을 정리해 드려요.',
    sampleCtaLabel: '프리랜서·용역 샘플 계약서로 바로 체험하기',
    stepsTitle: '3단계로 프리랜서·외주 계약서 확인하기',
    steps: [
      {
        title: '국문·영문 용역 계약서 또는 MSA 업로드',
        detail:
          '한국어 계약서뿐 아니라 영문 MSA·NDA·Contractor Agreement도 붙여넣기, PDF(3MB 이하), .docx로 올리면 한국어·영어 원하는 언어로 풀이해 드려요.',
      },
      {
        title: '수정·정산·저작권·배상 한도 쟁점 정리',
        detail:
          '한국·미국·영국 거래 기준에 맞춰 대금 지급 시점, 검수 기한, 포트폴리오·원본 파일 권리, 기성고 정산 누락 여부를 우선 확인해 드려요.',
      },
      {
        title: '클라이언트에게 보낼 비즈니스 협의 문구 복사',
        detail:
          '영문 계약서는 영어로, 국문 계약서는 한국어로 바로 보낼 수 있는 정중한 톤·단호한 톤 수정 제안 문구 초안을 받아볼 수 있어요.',
      },
    ],
    tableTitle: '프리랜서·외주 계약서에서 자주 점검하는 조항 예시',
    tableSubtitle:
      '외주 계약은 프로젝트 범위와 단가에 따라 협의 여지가 크므로, 아래 쟁점을 기준으로 서명 전 서면 합의를 맞춰 두는 것이 안전합니다.',
    comparisonRows: [
      {
        topic: '수정 범위 및 횟수',
        cautionExample: '추가 수정은 발주처가 만족할 때까지 무상으로 무제한 진행',
        checkPoint:
          '기본 수정 횟수, 검수 회신 기한(미회신 시 자동 승인 여부), 기획 변경 시 추가 비용 단가 기준이 명시되어 있는지 확인해야 해요.',
        messageAngle:
          '기본 수정 횟수·검수 기한 명시 및 범위 초과 시 추가 견적 기준 제안',
      },
      {
        topic: '잔금 지급 조건·기성고',
        cautionExample: '최종 고객사 수금 후 90일 이내 지급, 중도 해지 시 기성고 정산 없음',
        checkPoint:
          '제3자 수금에 연동된 지급 조건이나 과도한 장기 정산, 발주처 사정 해지 시 기성고 누락은 현금흐름 위험이 커서 점검이 필요해요.',
        messageAngle:
          '납품·검수 완료 후 고정 지급일(예: 14~30일)과 중도 해지 기성고 정산 요청',
      },
      {
        topic: '저작권·원본 파일·포트폴리오',
        cautionExample: '대금 완납 전이라도 모든 시안·원본·기존 도구의 저작권 즉시 전면 귀속',
        checkPoint:
          '권리 이전 시점이 잔금 완납 후인지, 기존 보유 소스·라이브러리와 개인 포트폴리오 게시 권한이 보호되는지 확인해야 해요.',
        messageAngle:
          '잔금 완납 시점 권리 이전, 기존 보유 도구 제외 및 포트폴리오 게시 협의',
      },
      {
        topic: '손해배상 한도',
        cautionExample: '계약 금액과 무관하게 모든 직·간접 손해를 한도 없이 배상',
        checkPoint:
          '총 배상 책임 상한(예: 수령한 용역 대금 범위 내)이 빠져 있으면 예상치 못한 분쟁 시 과도한 책임을 질 수 있어 전문가 확인이 권장돼요.',
        messageAngle:
          '총 배상 책임 상한을 계약 총액 또는 기지급 대금 범위로 설정 제안',
      },
    ],
    faqs: [
      {
        question: '해외 클라이언트에게 받은 영문 MSA나 NDA도 한국어로 분석해 주나요?',
        answer:
          '네. UI 언어를 한국어(KR)로 두고 영문 계약서를 입력하면 위험·주의 해설은 한국어로 제공하고, 클라이언트에게 바로 보낼 협의 문구는 계약서 원문 언어인 영어로 작성하며 한국어 해석도 함께 보여드립니다. 적용 법률 기준도 자동 감지 또는 US·UK·KR 중 직접 선택할 수 있습니다.',
      },
      {
        question: '긴 영문·국문 용역 계약서도 올릴 수 있나요?',
        answer:
          '텍스트 입력은 최대 30,000자, PDF는 3MB 이하, Word(.docx) 파일은 브라우저에서 본문을 추출해 분석합니다. 4,000자를 초과하는 긴 텍스트는 1차 규칙 점검에서 매칭된 조항(앞뒤 문맥 포함)과 핵심 키워드 문단을 우선 추려 효율적으로 검토합니다.',
      },
      {
        question: 'SafeSign이 제안한 수정 문구를 그대로 계약서 특약에 넣어도 되나요?',
        answer:
          'SafeSign의 문구는 상대방과 협의를 시작하기 위한 참고용 초안이며 법률 문서 작성 서비스가 아닙니다. 실제 계약서 조문 수정이나 고액 프로젝트·지식재산권 분쟁 예방을 위해서는 반드시 변호사 등 법률 전문가의 검토를 거치시기 바랍니다.',
      },
      {
        question: '유료 플랜이나 환불 규정은 어떻게 되나요?',
        answer:
          '현재 SafeSign은 무료 베타로 운영 중이며(IP당 분당 2회 · 일일 5회 분석 한도), 결과 화면 하단의 플랜 안내는 정식 출시 전 수요 확인 및 얼리버드 알림 신청 단계입니다. 정식 과금 및 환불 정책은 출시 시점에 별도로 안내될 예정입니다.',
      },
    ],
  },
  terms: {
    slug: 'terms',
    canonicalPath: '/ko/terms',
    sampleQueryPath: '/?sample=terms',
    categoryLabel: '일반약관·NDA',
    metaTitle: '서비스 이용약관·NDA 독소조항 점검 가이드 | SafeSign 세이프사인',
    metaDescription:
      '사전 통지 없는 자동 갱신, 까다로운 해지 절차, 이용자 콘텐츠 포괄 활용권, 전면 면책·환불 불가 조항 등 일반약관과 비밀유지계약서 쟁점을 확인해 보세요.',
    keywords: [
      '이용약관 확인',
      '약관 독소조항',
      '자동갱신 해지 조항',
      '비밀유지계약서 NDA 확인',
      '면책 조항 점검',
      '세이프사인',
    ],
    heroEyebrow: '일반약관·구독계약·NDA 서명 전 점검',
    heroTitle: '길고 복잡한 이용약관·NDA, 동의 버튼 누르기 전에 핵심 쟁점만 추려보세요',
    heroSubtitle:
      '자동 갱신과 까다로운 해지 방식, 업로드 데이터 포괄 라이선스, 배상 한도 0원·환불 불가, 일방적 약관 변경 등 주요 확인 포인트를 쉬운 말로 정리해 드려요.',
    sampleCtaLabel: '일반약관 샘플로 바로 체험하기',
    stepsTitle: '3단계로 이용약관·일반 계약서 확인하기',
    steps: [
      {
        title: '약관·NDA 본문 복사 또는 파일 업로드',
        detail:
          '회원가입 약관, SaaS 구독 계약, 헬스장·학원 약관, 비밀유지계약서(NDA) 등을 텍스트·사진·PDF(3MB 이하)·DOCX로 올릴 수 있어요.',
      },
      {
        title: '자동 갱신·환불·데이터 권리·면책 쟁점 파악',
        detail:
          '장문의 약관 속에서 이용자에게 크게 불리하게 작동할 수 있는 핵심 조항을 원문 인용과 함께 위험·주의 순으로 요약해 드려요.',
      },
      {
        title: '담당자 문의 및 조건 확인 문구 복사',
        detail:
          'B2B 계약이나 NDA 협의 시 담당자에게 확인·조정을 요청할 수 있는 정중한 톤·단호한 톤 문의 문구 초안을 바로 복사해 활용할 수 있어요.',
      },
    ],
    tableTitle: '일반약관·NDA에서 자주 점검하는 조항 예시',
    tableSubtitle:
      '약관 규제 및 소비자 보호 기준은 서비스 유형과 거래 성격(B2C/B2B)에 따라 달라질 수 있으므로, 중요한 계약은 전문가와 함께 검토해 주세요.',
    comparisonRows: [
      {
        topic: '자동 갱신 및 해지 방식',
        cautionExample: '매년 자동 갱신되며 갱신 60일 전까지 등기우편으로만 해지 가능',
        checkPoint:
          '사전 갱신 안내 여부와 온라인 등 합리적인 해지 수단이 보장되는지, 해지 통보 기한이 지나치게 길지 않은지 확인이 필요해요.',
        messageAngle:
          '갱신 전 이메일 사전 통지 및 이메일·웹을 통한 해지 접수 가능 여부 문의',
      },
      {
        topic: '이용자 콘텐츠·데이터 라이선스',
        cautionExample: '업로드한 모든 자료의 영구적·무상 가공, AI 학습 및 제3자 상업 판매 허용',
        checkPoint:
          '서비스 제공 목적을 넘어 기밀 문서나 개인 파일이 영구 활용·제3자 제공 대상이 되지 않는지 범위 제한 여부를 꼭 확인해야 해요.',
        messageAngle:
          '데이터 활용 범위를 서비스 제공 목적으로 한정하고 제3자 판매·학습 제외 요청',
      },
      {
        topic: '전면 면책 및 환불 불가',
        cautionExample: '결제 후 어떠한 경우에도 환불 불가, 서비스 장애·유출 배상 한도 0원',
        checkPoint:
          '사업자의 고의·중과실까지 면책하거나 법정 청약철회·중도해지 환불 기준을 일괄 배제하는 문구는 서명·결제 전 확인이 필요해요.',
        messageAngle:
          '중도 해지·미사용 기간 환불 기준 및 고의·중과실 책임 제외 여부 확인',
      },
      {
        topic: '일방적 약관 변경·관할',
        cautionExample: '사전 고지 없이 약관·요금을 임의 변경, 본사 소재지 전속 관할 또는 강제 중재',
        checkPoint:
          '불리한 변경 시 사전 공지 기간과 거부·해지권이 있는지, 분쟁 시 관할 법원·중재 조항이 과도하게 불리하지 않은지 점검해 보세요.',
        messageAngle:
          '불리한 조건 변경 시 사전 통지 기간 및 기존 조건 유지·해지 가능 여부 문의',
      },
    ],
    faqs: [
      {
        question: '기밀이 포함된 NDA나 기업 약관을 올려도 자체 서버에 저장되지 않나요?',
        answer:
          'SafeSign 자체 데이터베이스나 스토리지에는 문서를 저장하지 않습니다. 다만 AI 분석을 위해 입력 내용이 Google LLC(Gemini API)로 암호화 전송되므로, 대외비·영업비밀이나 식별 가능한 개인정보(회사명·담당자 실명·주소·금액 등)는 업로드 전에 직접 익명화(예: A사, ○○○)하신 뒤 이용하시길 권장합니다.',
      },
      {
        question: '해외 SaaS 영문 이용약관(Terms of Service)도 분석할 수 있나요?',
        answer:
          '네. 영문 약관을 그대로 붙여넣거나 PDF·DOCX로 올리면 한국어로 알기 쉽게 쟁점을 요약해 드립니다. 미국법(US)이나 영국법(UK) 준거법이 적힌 약관도 자동 감지 또는 수동 선택으로 참고 분석을 받으실 수 있습니다.',
      },
      {
        question: '분석 결과에서 "위험"이나 "주의"로 표시되면 무조건 계약하면 안 되나요?',
        answer:
          '반드시 그렇지는 않습니다. AI는 일반적인 거래 기준에서 불리하거나 오해의 소지가 큰 패턴을 짚어주는 보조 도구이므로, 실제 계약 체결 전에는 해당 조항의 의도와 예외 조건을 상대방에게 확인하고 중요한 사안은 변호사 등 전문가의 검토를 받아 결정하시는 것이 안전합니다.',
      },
      {
        question: '한글(.hwp)이나 오래된 .doc 형식의 약관 파일도 바로 올릴 수 있나요?',
        answer:
          '현재 .hwp·.hwpx 및 구형 .doc 파일은 직접 분석을 지원하지 않습니다. 해당 파일은 PDF(3MB 이하)나 .docx로 저장해 업로드하시거나, 문서 안의 텍스트를 복사해 붙여넣기 탭에서 바로 확인해 보세요.',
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
