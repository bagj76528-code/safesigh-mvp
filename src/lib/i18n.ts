import { BRAND } from '@/config/brand';
import type {
  AnalysisStatus,
  ContractCategory,
  OverallStatus,
  RiskLevel,
  UiLang,
} from '@/types/contract';
import type { PiiType } from '@/lib/redactPii';

export interface PlaynCopy {
  brandSub: string;
  subtitle: string;
  hero: {
    eyebrow: string;
    subtitle: string;
    tocTitle: string;
    stepsLabel: string;
    steps: readonly [
      { step: string; title: string; detail: string },
      { step: string; title: string; detail: string },
      { step: string; title: string; detail: string },
    ];
  };
  intro: {
    dialogLabel: string;
    eyebrow: string;
    headline: string;
    subline: string;
    sampleQuote: string;
    sampleBadge: string;
    startBtn: string;
    sampleBtn: string;
    previewLabel: string;
    plainExplanationPrefix: string;
    plainExplanationBody: string;
    previewQuestion: string;
    trustFooterLeft: string;
  };
  inputCard: {
    sectionLabel: string;
    sampleBtn: string;
    categoryListLabel: string;
    categories: Record<ContractCategory, string>;
    mockModeBannerTitle: string;
    mockModeBannerBody: string;
    mockChipAction: string;
    realUploadWarningBanner: string;
    maskingWarning: string;
    piiAutoBadge: (totalCount: number, details: string) => string;
    piiLabels: Record<PiiType, string>;
    piiPreviewShow: string;
    piiPreviewHide: string;
    piiPreviewNote: string;
    txtLoadedToast: (fileName: string, piiCount: number) => string;
    inputModeListLabel: string;
    tabText: string;
    tabFile: string;
    textareaLabel: string;
    textareaHint: string;
    charUnit: string;
    placeholders: Record<ContractCategory, string>;
    dropzoneMain: string;
    dropzoneSub: string;
    selectFileBtn: string;
    dropzoneChip: string;
    photoPdfMaskingNotice: string;
    docxExtracting: string;
    extractedFileBadge: string;
    removeExtractedFileAria: string;
    pdfReady: string;
    changeFileBtn: string;
    removeBtn: string;
    removePdfAria: string;
    previewAlt: string;
    errors: {
      hwp: string;
      word: string;
      docxParse: string;
      heic: string;
      pdfTooLarge: string;
      unsupported: string;
      imageTooLarge: string;
      missingFile: string;
      network: string;
    };
    jurisdictionLabel: string;
    jurisdictionValue: string;
    analyzeBtnLoadedMock: string;
    analyzeBtnText: string;
    analyzeBtnFile: string;
    analyzeBtnLocked: string;
    analyzeBtnMockOnly: string;
    consentRequiredHint: string;
    analyzeDisclaimer: string;
    loadingSteps: readonly [string, string, string];
    loadingSampleHeadline: string;
    loadingSampleNote: string;
    loadingDefaultNote: string;
    ruleEngineFlaggedStatus: (flaggedCount: number) => string;
    ruleEngineCleanStatus: (totalClauses: number) => string;
  };
  report: {
    sectionLabel: string;
    guideSectionLabel: string;
    sampleBadge: string;
    frameworkBadgePrefix: string;
    overall: Record<OverallStatus, { label: string; headline: string }>;
    summaryQuickCount: (high: number, medium: number) => string;
    copyAllBtn: string;
    copyAllDoneBtn: string;
    copyAllSuccessToast: (count: number) => string;
    copyAllFailToast: string;
    shareBtn: string;
    shareDoneBtn: string;
    shareCopiedToast: string;
    shareFailToast: string;
    shareMessage: (url: string) => string;
    progressBarAria: (high: number, medium: number, low: number) => string;
    riskLabels: Record<RiskLevel, string>;
    inlineDisclaimerPrefix: string;
    inlineDisclaimerBody: string;
    clausesSortMeta: (count: number) => string;
    emptyClauses: string;
    nonOkGuidance: Record<Exclude<AnalysisStatus, 'OK'>, string>;
    clause: {
      needsReview: string;
      originalQuoteLabel: string;
      explanationLabel: string;
    };
    messageGen: {
      heading: string;
      tablistLabel: string;
      politeLabel: string;
      politeHint: string;
      firmLabel: string;
      firmHint: string;
      copyBtn: string;
      copiedBtn: string;
      copySuccessToast: string;
      copyFailToast: string;
    };
    resetNewBtn: string;
    resetEditBtn: string;
    interestCta: {
      buttonLabel: string;
      noticeText: string;
    };
  };
  feedback: {
    sectionLabel: string;
    title: string;
    description: string;
    ctaBtn: string;
  };
  footer: {
    disclaimer: string;
    aboutLink: string;
    contactLink: string;
    disclaimerLink: string;
    privacyLink: string;
    feedbackLink: string;
  };
  legalModal: {
    title: string;
    subtitle: string;
    closeAria: string;
    tablistLabel: string;
    tabDisclaimer: string;
    tabPrivacy: string;
    confirmBtn: string;
    disclaimerHeading: string;
    disclaimerIntro: string;
    disclaimerSections: readonly { title: string; body: string }[];
    privacyHeading: string;
    privacyIntro: string;
    privacySectionsTop: readonly { title: string; body: string }[];
    crossBorderTitle: string;
    crossBorderBasis: string;
    crossBorderRows: readonly { label: string; value: string }[];
    privacyPageLinkLabel: string;
  };
}

export const COPY_KO: PlaynCopy = {
  brandSub: BRAND.brandNameKo,
  subtitle: BRAND.tagline,
  hero: {
    eyebrow: '16–24세 첫 계약서 모의 체험 · 한국 법령 참고 기준',
    subtitle:
      '알바·자취·프리랜서 첫 계약서에서 헷갈리기 쉬운 조항을 쉬운 한국어로 풀어 설명하고, 정중한 확인 질문 초안을 정리해 드려요.',
    tocTitle: '서명 전에 한 번만, 이런 항목을 함께 살펴봐요',
    stepsLabel: '서명 전 확인 흐름',
    steps: [
      {
        step: '01',
        title: '법령상 확인이 필요한 항목과 모호한 문구 구분',
        detail:
          '근로기준법·주택임대차보호법 등 한국 법령 기준에서 꼭 짚어봐야 할 조항과 실무상 추가 확인이 필요한 문구를 원문과 함께 나눠 보여드려요.',
      },
      {
        step: '02',
        title: '어려운 계약서 용어를 쉬운 한국어로 해설',
        detail:
          '수습 급여, 연장·주휴수당, 보증금 반환, 수선비, 수정 범위, 자동 갱신 같은 핵심 쟁점을 일상 표현 1~2문장으로 풀어드려요.',
      },
      {
        step: '03',
        title: '부담 없이 여쭤보는 확인 질문 초안 제공',
        detail:
          '상대방에게 "확인 차 여쭙니다" 톤으로 부드럽게 묻는 질문 문구를 기본으로 제공해, 서명 전 오해를 줄이는 데 참고할 수 있어요.',
      },
    ],
  },
  intro: {
    dialogLabel: `${BRAND.brandName} 시작 화면`,
    eyebrow: '16–24세 첫 계약서 모의 체험 · 한국어 / English',
    headline: '서명 전에 한 번만,\n어려운 계약서를 쉬운 말로.',
    subline:
      '알바·자취·프리랜서 첫 계약서 속 법령상 확인이 필요한 항목을 쉬운 말로 풀어보고, 정중한 확인 질문 초안까지 연습해 보세요.',
    sampleQuote: '“퇴실 후 신규 세입자가 구해진 시점에 보증금 반환”',
    sampleBadge: '법령상 확인 필요',
    startBtn: '계약서 확인 화면 열기',
    sampleBtn: '모의 계약서로 먼저 체험하기',
    previewLabel: 'SAMPLE · 원룸 임대차 특약',
    plainExplanationPrefix: '쉬운 말 풀이:',
    plainExplanationBody:
      '만기일에 보증금을 바로 돌려받지 못할 수 있어, 반환 기준을 서명 전에 꼭 확인해야 해요.',
    previewQuestion:
      '“확인 차 여쭙니다. 계약 만료일에 새 세입자 여부와 관계없이 보증금이 반환되는지 확인 부탁드려요.”',
    trustFooterLeft: '전송 전 개인정보 가림 미리보기 · 자체 서버 미저장',
  },
  inputCard: {
    sectionLabel: '계약서 확인',
    sampleBtn: '모의 계약서 체험',
    categoryListLabel: '계약 유형 선택',
    categories: {
      LABOR: '근로·알바',
      LEASE: '원룸·전월세',
      FREELANCE: '프리랜서·용역',
      GENERAL: '일반약관',
    },
    mockModeBannerTitle: '현재는 무료 모의 계약서 체험 모드로 운영 중입니다',
    mockModeBannerBody:
      '유료 API 보안 등급 확인 전까지 실제 개인 계약서 업로드는 잠시 제한되어 있습니다. 개인정보 걱정 없이 아래 4종 모의 계약서로 먼저 체험해 보세요.',
    mockChipAction: '체험',
    realUploadWarningBanner:
      '실제 계약서 입력 전 본인과 상대방(사업주·임대인 등 제3자)의 실명·주민번호·연락처·계좌번호·상세주소를 반드시 가려 주세요. 입력 내용은 자체 서버에 저장되지 않습니다.',
    maskingWarning:
      '브라우저 자동 가림 지원 · 주민번호·연락처·이메일·계좌번호 등 (전송 전 미리보기에서 직접 편집 가능)',
    piiAutoBadge: (totalCount, details) =>
      `개인정보 유사 패턴 ${totalCount}건 감지됨 (${details}) — 전송 전 미리보기에서 확인해 주세요`,
    piiLabels: {
      rrn: '주민/외국인번호',
      phone: '연락처',
      email: '이메일',
      passport: '여권번호',
      bank: '계좌번호',
      bizNo: '사업자등록번호',
      partyName: '당사자/대표자 성명',
      address: '상세주소',
    },
    piiPreviewShow: '자동 가림 미리보기',
    piiPreviewHide: '미리보기 접기',
    piiPreviewNote:
      '자동 가림은 일부 항목을 놓칠 수 있습니다. 분석 요청 직전 단계에서 전문을 직접 확인하고 수정할 수 있어요.',
    txtLoadedToast: (fileName, piiCount) =>
      piiCount > 0
        ? `${fileName} 불러오기 완료 · 개인정보 유사 패턴 ${piiCount}건이 감지되었습니다.`
        : `${fileName} 텍스트를 불러왔습니다.`,
    inputModeListLabel: '입력 방식 선택',
    tabText: '텍스트 붙여넣기',
    tabFile: '사진 · PDF · DOCX',
    textareaLabel: '계약서 텍스트 입력',
    textareaHint: '계약서 전체 또는 확인하고 싶은 조항만 붙여넣어도 돼요.',
    charUnit: '자',
    placeholders: {
      LABOR:
        '예) 제4조(임금) 연장·야간근로는 기본 시급에 포함된 것으로 본다.\n제5조(퇴직) 30일 전 통보 없이 퇴사 시 급여를 공제한다...\n\n확인하고 싶은 근로·알바 계약서 문구를 붙여넣어 주세요.',
      LEASE:
        '예) 특약사항: 보일러·에어컨 등 모든 시설 수리비는 임차인이 전액 부담한다...\n\n확인하고 싶은 원룸·전월세 계약서 문구를 붙여넣어 주세요.',
      FREELANCE:
        '예) 제3조(수정) 추가 수정은 발주처 판단에 따라 무제한으로 진행한다...\n\n확인하고 싶은 프리랜서·용역 계약서 문구를 붙여넣어 주세요.',
      GENERAL:
        '예) 제3조(정기결제) 매년 자동 갱신되며 60일 전 등기우편으로만 해지할 수 있다...\n\n확인하고 싶은 이용약관이나 일반 계약서 문구를 붙여넣어 주세요.',
    },
    dropzoneMain: '계약서 사진(JPG/PNG) · PDF · Word(.docx) 업로드',
    dropzoneSub: 'PDF 최대 3MB · DOCX 브라우저 텍스트 추출 · 서명 전 초안 권장',
    selectFileBtn: '사진 · PDF · DOCX 선택',
    dropzoneChip:
      '.doc · .hwp 파일은 워드(.docx)나 PDF로 저장 후 업로드해 주세요',
    photoPdfMaskingNotice: BRAND.photoPdfMaskingNotice,
    docxExtracting: '워드(.docx) 텍스트 추출 중...',
    extractedFileBadge: '추출됨',
    removeExtractedFileAria: '불러온 파일 표시 지우기',
    pdfReady: '확인 준비 완료',
    changeFileBtn: '다른 파일 선택',
    removeBtn: '삭제',
    removePdfAria: '선택한 PDF 파일 삭제',
    previewAlt: '업로드한 계약서 미리보기',
    errors: {
      hwp: '.doc 또는 .hwp 파일은 지원하지 않습니다. 워드(.docx)나 PDF로 저장 후 업로드해 주세요.',
      word: '.doc 또는 .hwp 파일은 지원하지 않습니다. 워드(.docx)나 PDF로 저장 후 업로드해 주세요.',
      docxParse:
        '워드(.docx) 파일에서 텍스트를 읽을 수 없습니다. 내용을 직접 복사해 붙여넣거나 PDF로 저장 후 올려주세요.',
      heic: 'HEIC 형식은 바로 확인할 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.',
      pdfTooLarge:
        'PDF 파일은 3MB 이하만 확인할 수 있습니다. 용량이 크다면 텍스트를 복사해 붙여넣어 주세요.',
      unsupported:
        '이미지(JPG/PNG/WEBP), PDF, Word(.docx), TXT 파일만 업로드할 수 있습니다.',
      imageTooLarge:
        '이미지 파일 크기가 20MB를 초과했어요. 20MB 이하의 이미지를 올려 주세요.',
      missingFile: '확인할 계약서 사진 또는 PDF 파일을 선택해 주세요.',
      network: '네트워크 연결을 확인하고 다시 시도해 주세요.',
    },
    jurisdictionLabel: '적용 참고 기준',
    jurisdictionValue: '대한민국 법령 참고 기준 (한국어)',
    analyzeBtnLoadedMock: '불러온 모의 계약서 확인하기',
    analyzeBtnText: '가림 미리보기 확인 후 분석하기',
    analyzeBtnFile: '가림 확인 완료 · 파일 분석하기',
    analyzeBtnLocked: '필수 동의 2건을 모두 체크해 주세요',
    analyzeBtnMockOnly: '현재는 모의 계약서 체험만 가능합니다',
    consentRequiredHint:
      '개인정보 수집·이용 동의와 국외이전 동의 2건을 각각 확인하고 체크해 주세요.',
    analyzeDisclaimer: `${BRAND.displayName}은 ${BRAND.disclaimerShort}. 실제 계약 체결 전에는 반드시 전문가의 확인을 받으세요.`,
    loadingSteps: [
      '조항을 꼼꼼히 확인하고 있어요 (보통 5~10초 정도 걸려요)',
      '법령상 확인이 필요한 항목을 대조하고 있어요...',
      '정중한 확인 질문 초안을 정리하고 있어요...',
    ],
    loadingSampleHeadline:
      '모의 계약서 조항을 꼼꼼히 확인하고 있어요 (보통 5~10초 정도 걸려요)',
    loadingSampleNote: '좌측 입력창 내용은 그대로 유지된 채로 확인 중이에요.',
    loadingDefaultNote:
      '보통 5~10초 정도 걸려요. 화면을 닫지 말고 잠시만 기다려 주세요.',
    ruleEngineFlaggedStatus: (flaggedCount) =>
      `1차 규칙 점검 완료 · 확인 필요 후보 ${flaggedCount}건을 중심으로 정리 중...`,
    ruleEngineCleanStatus: (totalClauses) =>
      `1차 규칙 점검 완료 · 총 ${totalClauses}개 문단을 차근차근 검토 중...`,
  },
  report: {
    sectionLabel: '계약서 확인 리포트',
    guideSectionLabel: '확인 안내',
    sampleBadge: '모의 계약서 체험 결과',
    frameworkBadgePrefix: '참고 기준',
    overall: {
      DANGER: {
        label: '법령상 확인 필요',
        headline: '서명 전 꼭 확인이 필요한 항목이 있어요',
      },
      WARNING: {
        label: '추가 확인 권장',
        headline: '모호하거나 미리 여쭤볼 항목이 있어요',
      },
      SAFE: {
        label: '주요 쟁점 없음',
        headline: '눈에 띄는 주요 확인 항목이 보이지 않았어요',
      },
    },
    summaryQuickCount: (high, medium) =>
      `법령상 확인 필요 ${high}건 · 추가 확인 ${medium}건`,
    copyAllBtn: '확인 질문 초안 전체 복사',
    copyAllDoneBtn: '전체 복사됨 ✓',
    copyAllSuccessToast: (count) =>
      `확인 질문 초안 ${count}건을 한 번에 복사했습니다.`,
    copyAllFailToast: '복사에 실패했습니다. 개별 문구를 직접 복사해 주세요.',
    shareBtn: '이 도구 친구에게 공유하기',
    shareDoneBtn: '공유 문구 복사됨 ✓',
    shareCopiedToast: '공유 링크와 문구가 클립보드에 복사되었습니다.',
    shareFailToast: '공유 문구를 복사하지 못했습니다. 주소를 직접 공유해 주세요.',
    shareMessage: (url) =>
      `${BRAND.tagline} — ${BRAND.displayName}에서 알바·원룸 모의 계약서로 서명 전 확인 항목을 쉽게 연습해 보세요: ${url}`,
    progressBarAria: (high, medium, low) =>
      `법령상 확인 필요 ${high}건, 추가 확인 ${medium}건, 일반 항목 ${low}건 비율`,
    riskLabels: {
      HIGH: '법령상 확인 필요',
      MEDIUM: '추가 확인 권장',
      LOW: '일반 항목',
    },
    inlineDisclaimerPrefix: '참고 안내:',
    inlineDisclaimerBody: BRAND.disclaimerFull,
    clausesSortMeta: (count) => `중요 확인 순 · ${count}건`,
    emptyClauses: '별도로 표시할 확인 항목이 발견되지 않았습니다.',
    nonOkGuidance: {
      UNREADABLE:
        '글자를 읽기 어려웠어요. 더 선명하게 다시 촬영하거나 텍스트로 붙여넣어 주세요.',
      NOT_A_CONTRACT:
        '계약서나 약관으로 보이지 않아요. 문서 내용을 다시 확인해 주세요.',
    },
    clause: {
      needsReview: '세부 확인 필요',
      originalQuoteLabel: '해당 조항 원문',
      explanationLabel: '쉬운 말 해설',
    },
    messageGen: {
      heading: '확인 질문 초안',
      tablistLabel: '확인 질문 톤 선택',
      politeLabel: '확인 질문형 (기본)',
      politeHint: '부드럽게 확인 차 여쭙는 표현',
      firmLabel: '분명한 확인형',
      firmHint: '기준과 조건을 명확히 여쭙는 표현',
      copyBtn: '문구 복사',
      copiedBtn: '복사됨 ✓',
      copySuccessToast: '클립보드에 복사되었습니다.',
      copyFailToast: '직접 복사해 주세요.',
    },
    resetNewBtn: '다른 계약서 확인하기',
    resetEditBtn: '입력 화면으로 돌아가기',
    interestCta: {
      buttonLabel: '정밀 리포트 · 상황별 상세 가이드 (준비 중)',
      noticeText:
        '현재 정밀 리포트와 상황별 상세 가이드를 준비 중입니다. 관심을 표시해 주셔서 감사합니다.',
    },
  },
  feedback: {
    sectionLabel: '익명 사용 후기',
    title: '설명이 헷갈리거나 아쉬운 부분이 있었나요?',
    description:
      '익명 피드백을 남겨주시면 서비스 개선에 바로 반영하겠습니다.',
    ctaBtn: '피드백 남기기',
  },
  footer: {
    disclaimer: BRAND.disclaimerShort,
    aboutLink: '소개',
    contactLink: '문의',
    disclaimerLink: '면책 고지',
    privacyLink: '개인정보 처리방침',
    feedbackLink: '피드백',
  },
  legalModal: {
    title: `${BRAND.displayName} 이용 및 개인정보 안내`,
    subtitle: '안전한 서비스 이용을 위해 아래 기준을 확인해 주세요.',
    closeAria: '안내 모달 닫기',
    tablistLabel: '면책 및 개인정보 안내 탭',
    tabDisclaimer: '면책 고지 및 이용 안내',
    tabPrivacy: '개인정보 처리 및 국외이전 안내',
    confirmBtn: '확인했습니다',
    disclaimerHeading: 'AI 읽기 보조 서비스 이용 및 면책 고지',
    disclaimerIntro: `${BRAND.displayName}의 참고 해설 이용 시 반드시 아래 내용을 확인해 주세요.`,
    disclaimerSections: [
      {
        title: '1. 서비스의 성격 (비법률 자문)',
        body: BRAND.disclaimerFull,
      },
      {
        title: '2. 정확성 및 최신성의 한계',
        body: 'AI 해설은 기술적 한계로 인해 오류, 누락 또는 최신 법령·판례 미반영이 발생할 수 있습니다. 특히 당사자 간의 구두 합의나 실제 현장 근무·거주 여건은 반영되지 않습니다.',
      },
      {
        title: '3. 이용자 책임 범위',
        body: '이용자는 본 서비스의 해설과 확인 질문 초안을 단순 참고 자료로만 활용해야 하며, 계약 체결·수정·해지 및 분쟁 대응에 관한 최종 판단과 책임은 이용자 본인에게 있습니다.',
      },
    ],
    privacyHeading: '개인정보 처리 및 국외이전 안내',
    privacyIntro:
      '입력하신 문서의 처리 원칙과 개인정보 보호법 제28조의8 제2항에 따른 국외이전 고지 항목입니다.',
    privacySectionsTop: [
      {
        title: '1. 수집·이용 원칙 및 파기',
        body: '본 서비스는 별도의 회원가입 없이 이용할 수 있으며, 계약서 텍스트 및 이미지는 자체 데이터베이스(DB)나 스토리지에 저장하지 않고 응답 생성 즉시 메모리에서 파기합니다.',
      },
      {
        title: '2. 자동 가림 한계 및 제3자 정보 보호',
        body: '브라우저 자동 가림은 주민번호·연락처·이메일·계좌번호 등 일부 패턴을 치환하지만 모든 개인정보를 완벽히 가리지는 못할 수 있습니다. 전송 전 미리보기에서 본인 및 제3자(사업주·임대인·중개인 등)의 성명·주소·식별번호를 직접 확인해 지워 주세요. 사진·PDF는 자동 가림이 적용되지 않을 수 있으니 업로드 전 반드시 직접 가린 뒤 올려주세요.',
      },
      {
        title: '3. 만 14세 미만 아동 이용 제한',
        body: BRAND.under14Notice,
      },
    ],
    crossBorderTitle: '4. 개인정보 국외이전 고지 (개인정보 보호법 제28조의8 제2항)',
    crossBorderBasis: '법적 근거: 개인정보 보호법 제28조의8 제1항 제1호 (정보주체의 별도 동의)',
    crossBorderRows: [
      {
        label: '① 이전되는 개인정보 항목',
        value:
          '이용자가 직접 입력·업로드한 계약서 텍스트, 사진, PDF 내 포함된 정보 (가림 처리되지 않은 본인 및 제3자 개인정보 포함)',
      },
      {
        label: '② 이전되는 국가·시기·방법',
        value: `${BRAND.crossBorderCountry} / 이용자가 분석 요청을 실행하는 시점에 암호화 통신(HTTPS)을 통해 API로 실시간 전송`,
      },
      {
        label: '③ 이전받는 자의 성명(법인명) 및 연락처',
        value: BRAND.googlePrivacyContact,
      },
      {
        label: '④ 이전받는 자의 이용 목적 및 보유·이용 기간',
        value: BRAND.crossBorderRetention,
      },
      {
        label: '⑤ 이전 거부 방법·절차 및 거부 효과',
        value:
          '입력 화면의 [필수] 개인정보 국외이전 동의 체크박스를 선택하지 않음으로써 거부할 수 있으며, 거부 시 실제 개인 계약서 AI 분석 기능 이용이 제한됩니다(모의 계약서 체험은 이용 가능).',
      },
    ],
    privacyPageLinkLabel: '개인정보 처리방침 전용 페이지(/privacy)에서 전체 보기',
  },
};

export const COPY_EN: PlaynCopy = {
  brandSub: 'Plain Contract Check',
  subtitle: BRAND.taglineEn,
  hero: {
    eyebrow: 'First-Time Contract Mock Practice · South Korean Law Reference',
    subtitle:
      'Break down confusing clauses in part-time job, studio lease, and freelance contracts into plain English with polite follow-up question drafts.',
    tocTitle: 'What Playn helps you check before signing',
    stepsLabel: 'Pre-signing checklist flow',
    steps: [
      {
        step: '01',
        title: 'Separate clauses worth verifying from vague wording',
        detail:
          'Side-by-side quotes highlight provisions that merit a second look against South Korean statutory baselines (Labor Standards Act, Housing Lease Protection Act, and more).',
      },
      {
        step: '02',
        title: 'Translate dense contract wording into plain English',
        detail:
          'Key terms like probation pay, break times, security deposits, repair costs, revision limits, and auto-renewals are explained in 1–2 everyday sentences.',
      },
      {
        step: '03',
        title: 'Ready-to-copy polite confirmation questions',
        detail:
          'Start conversations smoothly with gentle "Just to double-check..." phrasing so misunderstandings can be cleared up before you sign.',
      },
    ],
  },
  intro: {
    dialogLabel: `${BRAND.brandName} Welcome Screen`,
    eyebrow: 'First-Time Korean Contract Helper · KR / EN',
    headline: 'Read tricky clauses\nin plain words before you sign.',
    subline:
      'Explore mock part-time job, studio lease, and freelance contracts in plain English, check verified Korean statutes, and copy polite question drafts.',
    sampleQuote: '“Security deposit is returned only after a new tenant moves in.”',
    sampleBadge: 'Check Needed',
    startBtn: 'Open Contract Checker',
    sampleBtn: 'Try a Mock Contract First',
    previewLabel: 'SAMPLE · Studio Lease Special Clause',
    plainExplanationPrefix: 'Plain explanation:',
    plainExplanationBody:
      'You might not get your deposit back on your move-out date, so confirm the return timing clearly before signing.',
    previewQuestion:
      '“Just to double-check, will the deposit be returned on the contract end date regardless of whether a new tenant has moved in?”',
    trustFooterLeft: 'Pre-send privacy masking preview · Never stored on our servers',
  },
  inputCard: {
    sectionLabel: 'Contract Check',
    sampleBtn: 'Try Mock Contract',
    categoryListLabel: 'Choose contract type',
    categories: {
      LABOR: 'Part-Time / Labor',
      LEASE: 'Studio / Lease',
      FREELANCE: 'Freelance',
      GENERAL: 'Terms & SaaS',
    },
    mockModeBannerTitle: 'Currently running in free mock-contract demo mode',
    mockModeBannerBody:
      'Personal contract uploads are temporarily paused until paid API tier verification is complete. Practice safely with the 4 built-in mock contracts below.',
    mockChipAction: 'Try',
    realUploadWarningBanner:
      'Before entering a real contract, mask all personal info (names, ID numbers, phone numbers, bank accounts, and street addresses) for yourself and third parties. Inputs are never stored on our servers.',
    maskingWarning:
      'Local browser masking included · IDs, phones, emails, bank accounts (editable before sending)',
    piiAutoBadge: (totalCount, details) =>
      `${totalCount} possible PII item(s) detected (${details}) — review in the pre-send preview`,
    piiLabels: {
      rrn: 'Resident/Alien ID',
      phone: 'Phone',
      email: 'Email',
      passport: 'Passport No.',
      bank: 'Bank Account',
      bizNo: 'Business Reg. No.',
      partyName: 'Party / Rep. Name',
      address: 'Address',
    },
    piiPreviewShow: 'Preview masking',
    piiPreviewHide: 'Hide preview',
    piiPreviewNote:
      'Automatic masking may miss some details. You can review and edit the full text right before submitting.',
    txtLoadedToast: (fileName, piiCount) =>
      piiCount > 0
        ? `Loaded ${fileName} · ${piiCount} possible PII pattern(s) detected.`
        : `Loaded text from ${fileName}.`,
    inputModeListLabel: 'Choose input method',
    tabText: 'Paste Text',
    tabFile: 'Photo · PDF · DOCX',
    textareaLabel: 'Contract text input',
    textareaHint: 'Paste a full contract or just the clauses you want to check.',
    charUnit: ' chars',
    placeholders: {
      LABOR:
        'e.g. Article 4 (Pay) Overtime and night work are included in the base hourly wage.\nArticle 5 (Resignation) Leaving without 30 days’ notice forfeits wages...\n\nPaste part-time or employment clauses to check.',
      LEASE:
        'e.g. Special Clause: All repair costs for the boiler, A/C, and plumbing are paid by the tenant...\n\nPaste studio or lease clauses to check.',
      FREELANCE:
        'e.g. Article 3 (Revisions) Additional revisions are unlimited at the client’s discretion...\n\nPaste freelance or service agreement clauses to check.',
      GENERAL:
        'e.g. Article 3 (Billing) Subscriptions renew yearly and require registered mail 60 days ahead to cancel...\n\nPaste terms of service or general contract clauses to check.',
    },
    dropzoneMain: 'Upload contract photo (JPG/PNG), PDF, or Word (.docx)',
    dropzoneSub: 'PDF up to 3MB · DOCX text extracted in your browser · Drafts recommended',
    selectFileBtn: 'Select Photo · PDF · DOCX',
    dropzoneChip:
      'Save legacy .doc or .hwp files as .docx or PDF before uploading',
    photoPdfMaskingNotice: BRAND.photoPdfMaskingNoticeEn,
    docxExtracting: 'Extracting text from .docx...',
    extractedFileBadge: 'Extracted',
    removeExtractedFileAria: 'Clear loaded file indicator',
    pdfReady: 'Ready to check',
    changeFileBtn: 'Choose another file',
    removeBtn: 'Remove',
    removePdfAria: 'Remove selected PDF file',
    previewAlt: 'Preview of uploaded contract',
    errors: {
      hwp: '.doc and .hwp files are not supported. Save as .docx or PDF first.',
      word: '.doc and .hwp files are not supported. Save as .docx or PDF first.',
      docxParse:
        'Could not read text from the .docx file. Copy and paste the text or save it as a PDF.',
      heic: 'HEIC files cannot be previewed directly. Convert to JPG or PNG first.',
      pdfTooLarge:
        'PDF files must be 3MB or smaller. For larger files, copy and paste the text instead.',
      unsupported:
        'Only images (JPG/PNG/WEBP), PDF, Word (.docx), and TXT files are supported.',
      imageTooLarge:
        'Image size exceeds 20MB. Please upload an image under 20MB.',
      missingFile: 'Please select a contract photo or PDF file to check.',
      network: 'Please check your internet connection and try again.',
    },
    jurisdictionLabel: 'Reference Standard',
    jurisdictionValue: 'South Korean Law Reference (EN output)',
    analyzeBtnLoadedMock: 'Check Loaded Mock Contract',
    analyzeBtnText: 'Review Masking & Check',
    analyzeBtnFile: 'Masking Confirmed · Check File',
    analyzeBtnLocked: 'Please check both required consents',
    analyzeBtnMockOnly: 'Mock contract demo only right now',
    consentRequiredHint:
      'Please review and check both privacy collection and cross-border transfer consents.',
    analyzeDisclaimer: `${BRAND.brandName} is ${BRAND.disclaimerShortEn.toLowerCase()}. Always consult a licensed professional before signing.`,
    loadingSteps: [
      'Reading each clause carefully (usually takes 5–10 seconds)',
      'Matching against verified South Korean statutory references...',
      'Preparing polite follow-up question drafts...',
    ],
    loadingSampleHeadline:
      'Checking mock contract clauses carefully (usually 5–10 seconds)',
    loadingSampleNote: 'Your text on the left stays untouched while checking.',
    loadingDefaultNote:
      'This usually takes 5–10 seconds. Please keep this tab open.',
    ruleEngineFlaggedStatus: (flaggedCount) =>
      `Rule pre-check complete · reviewing ${flaggedCount} flagged candidate(s)...`,
    ruleEngineCleanStatus: (totalClauses) =>
      `Rule pre-check complete · reviewing ${totalClauses} paragraph(s)...`,
  },
  report: {
    sectionLabel: 'Contract Check Report',
    guideSectionLabel: 'Check Notice',
    sampleBadge: 'Mock Contract Result',
    frameworkBadgePrefix: 'Reference',
    overall: {
      DANGER: {
        label: 'Check Needed',
        headline: 'Some clauses are worth checking carefully before signing',
      },
      WARNING: {
        label: 'Worth Asking',
        headline: 'A few details are vague or worth confirming ahead of time',
      },
      SAFE: {
        label: 'No Major Flags',
        headline: 'No major items stood out for immediate follow-up',
      },
    },
    summaryQuickCount: (high, medium) =>
      `${high} check needed · ${medium} reference`,
    copyAllBtn: 'Copy All Question Drafts',
    copyAllDoneBtn: 'Copied All ✓',
    copyAllSuccessToast: (count) =>
      `Copied ${count} question draft(s) to clipboard.`,
    copyAllFailToast: 'Copy failed. Please select and copy each message manually.',
    shareBtn: 'Share with a Friend',
    shareDoneBtn: 'Link Copied ✓',
    shareCopiedToast: 'Share link and message copied to clipboard.',
    shareFailToast: 'Could not copy share message. Please copy the page URL directly.',
    shareMessage: (url) =>
      `${BRAND.taglineEn} — practice reading Korean part-time job and studio lease contracts with ${BRAND.brandName}: ${url}`,
    progressBarAria: (high, medium, low) =>
      `${high} check needed, ${medium} reference, ${low} standard items`,
    riskLabels: {
      HIGH: 'Check Needed',
      MEDIUM: 'Reference',
      LOW: 'Standard',
    },
    inlineDisclaimerPrefix: 'Note:',
    inlineDisclaimerBody: BRAND.disclaimerFullEn,
    clausesSortMeta: (count) => `Sorted by priority · ${count}`,
    emptyClauses: 'No specific clauses stood out for extra follow-up.',
    nonOkGuidance: {
      UNREADABLE:
        'The text was hard to read. Please take a sharper photo or paste the text directly.',
      NOT_A_CONTRACT:
        'This does not look like a contract or terms document. Please check the file content.',
    },
    clause: {
      needsReview: 'Closer Check',
      originalQuoteLabel: 'Original Clause',
      explanationLabel: 'Plain Explanation',
    },
    messageGen: {
      heading: 'What to Ask',
      tablistLabel: 'Choose question tone',
      politeLabel: 'Polite Check-In (Default)',
      politeHint: 'Gentle double-check wording',
      firmLabel: 'Clear Written Request',
      firmHint: 'Asks clearly for terms in writing',
      copyBtn: 'Copy Script',
      copiedBtn: 'Copied ✓',
      copySuccessToast: 'Copied to clipboard.',
      copyFailToast: 'Please copy the text manually.',
    },
    resetNewBtn: 'Check Another Contract',
    resetEditBtn: 'Back to Input',
    interestCta: {
      buttonLabel: 'Detailed Report & Situation Guides (Coming Soon)',
      noticeText:
        'We are preparing detailed reports and situation-specific guides. Thank you for showing interest!',
    },
  },
  feedback: {
    sectionLabel: 'Anonymous Beta Feedback',
    title: 'Was anything confusing or missing in English mode?',
    description:
      'Share quick anonymous feedback via our English-only form to help us improve Playn.',
    ctaBtn: 'Send English Feedback',
  },
  footer: {
    disclaimer: BRAND.disclaimerShortEn,
    aboutLink: 'About',
    contactLink: 'Contact',
    disclaimerLink: 'Disclaimer',
    privacyLink: 'Privacy',
    feedbackLink: 'Feedback (EN)',
  },
  legalModal: {
    title: `${BRAND.brandName} Usage & Privacy Notice`,
    subtitle: 'Please review the terms below for safe use of Playn.',
    closeAria: 'Close notice modal',
    tablistLabel: 'Disclaimer and privacy tabs',
    tabDisclaimer: 'Disclaimer & Scope',
    tabPrivacy: 'Privacy & Cross-Border Notice',
    confirmBtn: 'Got it',
    disclaimerHeading: 'AI Reading Helper Disclaimer',
    disclaimerIntro: `Please keep the following in mind when using ${BRAND.brandName}'s reference explanations.`,
    disclaimerSections: [
      {
        title: '1. Nature of the Service (Not Legal Advice)',
        body: BRAND.disclaimerFullEn,
      },
      {
        title: '2. Limits on Accuracy & Updates',
        body: 'AI explanations may contain errors, omissions, or lag behind recent statutory updates or court rulings. Verbal agreements and workplace/housing realities are not reflected.',
      },
      {
        title: '3. User Responsibility',
        body: 'Use explanations and question drafts strictly as reference material. Final decisions on signing, editing, canceling, or resolving disputes belong to you and qualified professionals.',
      },
    ],
    privacyHeading: 'Privacy & Cross-Border Transfer Notice',
    privacyIntro:
      'How submitted documents are handled, including statutory cross-border disclosures under South Korea’s Personal Information Protection Act Article 28-8(2).',
    privacySectionsTop: [
      {
        title: '1. Collection, Use & Deletion',
        body: 'No account is required. Contract text, images, and PDFs are never stored in Playn’s own database or file storage and are discarded from memory once the response is generated.',
      },
      {
        title: '2. Auto-Masking Limits & Third-Party Privacy',
        body: 'Browser auto-masking replaces common patterns (ID numbers, phones, emails, bank accounts) but may miss some details. Please manually check and remove names, addresses, and IDs for yourself and third parties (employers, landlords, agents) in the pre-send preview. Photos and PDFs may not be auto-redacted.',
      },
      {
        title: '3. Under-14 Restriction',
        body: BRAND.under14NoticeEn,
      },
    ],
    crossBorderTitle: '4. Cross-Border Data Transfer Notice (PIPA Art. 28-8(2))',
    crossBorderBasis: 'Legal basis: PIPA Art. 28-8(1)(1) (Separate informed consent)',
    crossBorderRows: [
      {
        label: '1. Data Transferred',
        value:
          'Contract text, photos, or PDFs directly submitted by the user (including any unmasked personal data of the user or third parties).',
      },
      {
        label: '2. Destination, Timing & Method',
        value: `${BRAND.crossBorderCountryEn} / transmitted in real time over encrypted HTTPS API when you run a check.`,
      },
      {
        label: '3. Recipient & Contact',
        value: BRAND.googlePrivacyContactEn,
      },
      {
        label: '4. Purpose & Retention Period',
        value: BRAND.crossBorderRetentionEn,
      },
      {
        label: '5. How to Refuse & Effect',
        value:
          'Leave the required cross-border consent checkbox unchecked to refuse. Personal contract AI checks will be unavailable, though built-in mock contracts remain usable.',
      },
    ],
    privacyPageLinkLabel: 'View full Privacy Policy (/privacy)',
  },
};

export const COPY: PlaynCopy = COPY_KO;

export function getCopy(lang: UiLang = 'ko'): PlaynCopy {
  return lang === 'en' ? COPY_EN : COPY_KO;
}
