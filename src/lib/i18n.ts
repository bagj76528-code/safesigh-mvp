import type {
  AnalysisStatus,
  ContractCategory,
  JurisdictionOption,
  OverallStatus,
  RiskLevel,
  UiLang,
} from '@/types/contract';
import type { PricingPlanId } from '@/components/safesign/pricingPlans';
import type { PiiType } from '@/lib/redactPii';

export const UI_LANG_STORAGE_KEY = 'safesign_ui_lang';

export interface LocalizedPlanCopy {
  id: PricingPlanId;
  billingType: 'credit' | 'subscription';
  name: string;
  tag?: string;
  shortLabel: string;
  price: string;
  unit: string;
  usdHint?: string;
  targetDescription: string;
  features: readonly string[];
}

export interface UiDictionary {
  brandSub: string;
  subtitle: string;
  hero: {
    badge: string;
    subtitle: string;
    tocHeading: string;
    tocTitle: string;
    tocDescription: string;
    stepsLabel: string;
    steps: readonly [
      { step: string; title: string; detail: string },
      { step: string; title: string; detail: string },
      { step: string; title: string; detail: string },
    ];
  };
  intro: {
    dialogLabel: string;
    badge: string;
    headline: string;
    subline: string;
    startBtn: string;
    sampleBtn: string;
  };
  inputCard: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    sampleBtn: string;
    categoryHeading: string;
    categoryListLabel: string;
    categories: Record<ContractCategory, string>;
    maskingWarning: string;
    maskingSampleBtn: string;
    quickSampleHeading: string;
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
    docxExtracting: string;
    extractedFileBadge: string;
    removeExtractedFileAria: string;
    pdfReady: string;
    changeFileBtn: string;
    removeBtn: string;
    removePdfAria: string;
    previewAlt: string;
    privacyFoot: string;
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
    jurisdictionHint: string;
    jurisdictions: Record<JurisdictionOption, { label: string; shortLabel: string }>;
    consentPrefix: string;
    consentBody: string;
    consentDetails: string;
    consentRequiredHint: string;
    consentLockedHint: string;
    analyzeBtn: string;
    analyzeBtnLocked: string;
    analyzeDisclaimer: string;
    loadingSteps: readonly [string, string, string];
    ruleEngineFlaggedStatus: (flaggedCount: number) => string;
    ruleEngineCleanStatus: (totalClauses: number) => string;
  };
  report: {
    sectionLabel: string;
    guideSectionLabel: string;
    sampleBadge: string;
    sampleSub: string;
    frameworkBadgePrefix: string;
    overallHeading: string;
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
    distributionTitle: string;
    totalClauses: (count: number) => string;
    progressBarAria: (high: number, medium: number, low: number) => string;
    countUnit: string;
    riskLabels: Record<RiskLevel, string>;
    inlineDisclaimerPrefix: string;
    inlineDisclaimerBody: string;
    clausesHeading: string;
    clausesSortMeta: (count: number) => string;
    emptyClauses: string;
    nonOkGuidance: Record<Exclude<AnalysisStatus, 'OK'>, string>;
    clause: {
      needsReview: string;
      originalQuoteLabel: string;
      translatedQuoteLabel: string;
      explanationLabel: string;
    };
    messageGen: {
      heading: string;
      tablistLabel: string;
      politeLabel: string;
      politeHint: string;
      firmLabel: string;
      firmHint: string;
      bubbleHeader: string;
      translationLabel: string;
      copyBtn: string;
      copiedBtn: string;
      copySuccessToast: string;
      copyFailToast: string;
    };
    pricing: {
      sectionLabel: string;
      badge: string;
      title: string;
      subtitle: string;
      popularBadge: string;
      ctaBtn: string;
      freelancerBanner: {
        prompt: string;
        cta: string;
      };
      plans: readonly LocalizedPlanCopy[];
    };
    resetNewBtn: string;
    resetEditBtn: string;
  };
  waitlistModal: {
    closeAria: string;
    badge: string;
    title: string;
    mvpNotice: string;
    planLegend: string;
    emailLabel: string;
    emailRequiredError: string;
    featuresLegend: string;
    featuresOptional: string;
    featureOptions: readonly string[];
    submitBtn: string;
    submittingBtn: string;
    submitErrorFallback: string;
    networkError: string;
    doneTitle: string;
    doneBody: (planName: string, price: string) => string;
    confirmBtn: string;
  };
  feedback: {
    sectionLabel: string;
    badge: string;
    title: string;
    description: string;
    ctaBtn: string;
  };
  footer: {
    disclaimer: string;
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
    crossBorderRows: readonly { label: string; value: string }[];
    waitlistSectionTitle: string;
    waitlistSectionTag: string;
    waitlistSectionBody: string;
  };
  affiliate: {
    sectionLabel: string;
    badge: string;
    comingSoonToast: string;
    items: Record<
      ContractCategory,
      Record<'risk' | 'safe', { title: string; description: string; cta: string }>
    >;
  };
}

export const I18N: Record<UiLang, UiDictionary> = {
  ko: {
    brandSub: '세이프사인',
    subtitle: '서명 전 10초, 계약서 독소조항 AI 스캐너',
    hero: {
      badge: '',
      subtitle:
        '단순 번역이 아니라, 불리한 조항을 짚어내고 기분 상하지 않는 수정 요청 멘트까지 바로 써드려요.',
      tocHeading: '',
      tocTitle: '서명 전, 이런 것들을 짚어드려요',
      tocDescription:
        '계약서를 붙여넣거나 사진·PDF·워드를 올리면 아래 순서로 정리해 드려요.',
      stepsLabel: '서명 전 점검 기준',
      steps: [
        {
          step: '01',
          title: '독소조항과 애매한 회색지대 구분',
          detail:
            '법 위반 소지가 큰 위험 조항과 실무에서 불리할 수 있는 주의 조항을 원문과 함께 나눠서 보여드려요.',
        },
        {
          step: '02',
          title: '법령·관행 기준 핵심 해설',
          detail:
            '한국·미국·영국 기준에 맞춰 임금, 보증금, 저작권, 자동 갱신 같은 핵심 쟁점을 쉬운 말 1~2줄로 풀이해 드려요.',
        },
        {
          step: '03',
          title: '바로 보낼 수 있는 수정 요청 멘트',
          detail:
            '상대방 기분을 상하지 않게 묻는 정중한 톤과 기준을 분명히 하는 단호한 톤 중 골라 바로 복사해 보세요.',
        },
      ],
    },
    intro: {
      dialogLabel: 'SafeSign',
      badge: 'CONTRACT REVIEW',
      headline: '서명 전 10초, 계약서 독소조항 AI 스캐너',
      subline:
        '단순 번역기가 아닙니다. 계약서 속 독소조항을 찾아내고, 기분 상하지 않는 수정 요청 멘트까지 3초 만에 써드립니다.',
      startBtn: '계약서 스캔 시작하기',
      sampleBtn: '샘플 위험 계약서로 체험하기',
    },
    inputCard: {
      sectionLabel: '계약서 입력',
      title: '계약서를 올려주세요',
      subtitle:
        '유형을 고른 뒤 텍스트를 붙여넣거나 사진·PDF를 올리면 AI가 불리한 조항을 찾아드려요.',
      sampleBtn: '샘플 위험 계약서로 체험하기',
      categoryHeading: '어떤 계약서인가요?',
      categoryListLabel: '계약 유형 선택',
      categories: {
        LABOR: '근로·알바',
        LEASE: '원룸·전월세',
        FREELANCE: '프리랜서·용역',
        GENERAL: '일반약관',
      },
      maskingWarning:
        '로컬 마스킹 ON · 주민번호·연락처·이메일·계좌 자동 가림 (서버 미저장)',
      maskingSampleBtn: '샘플로 체험하기',
      quickSampleHeading: '개인정보 없이 샘플로 먼저 보기',
      piiAutoBadge: (totalCount, details) =>
        `민감정보 ${totalCount}건 자동 보호됨 (${details})`,
      piiLabels: {
        rrn: '주민/외국인번호',
        phone: '연락처',
        email: '이메일',
        passport: '여권번호',
        bank: '계좌번호',
      },
      piiPreviewShow: '보호된 텍스트 미리보기',
      piiPreviewHide: '미리보기 접기',
      piiPreviewNote:
        '아래 마스킹된 텍스트만 서버로 전송됩니다. 실명·상세 주소가 남아 있다면 입력창에서 직접 지워주세요.',
      txtLoadedToast: (fileName, piiCount) =>
        piiCount > 0
          ? `${fileName} 불러오기 완료 · 민감정보 ${piiCount}건이 자동 마스킹됩니다.`
          : `${fileName} 텍스트를 불러왔습니다.`,
      inputModeListLabel: '입력 방식 선택',
      tabText: '텍스트 붙여넣기',
      tabFile: '사진 · PDF · DOCX',
      textareaLabel: '계약서 텍스트 입력',
      textareaHint: '계약서 전체 또는 걱정되는 조항만 붙여넣어도 돼요.',
      charUnit: '자',
      placeholders: {
        LABOR:
          '예) 제4조(임금) 수습기간 3개월 동안은 급여의 70%만 지급한다.\n제9조(손해배상) 사전 통보 없이 퇴사 시 100만 원을 배상한다...\n\n근로계약서나 아르바이트 계약서 내용을 그대로 붙여넣어 주세요.',
        LEASE:
          '예) 특약사항: 임차인은 전입신고를 하지 않으며, 퇴실 시 청소비 30만 원을 공제한다...\n\n전월세 계약서 본문이나 특약사항을 그대로 붙여넣어 주세요.',
        FREELANCE:
          '예) 제6조(수정) 발주처가 만족할 때까지 무상으로 무제한 수정한다.\n제8조(지식재산권) 모든 결과물의 저작권은 잔금 지급 전이라도 발주처에 귀속된다...\n\n프리랜서·용역 계약서 내용을 그대로 붙여넣어 주세요.',
        GENERAL:
          '예) 회사는 사전 고지 없이 약관을 변경할 수 있으며, 결제 후 어떠한 경우에도 환불되지 않는다...\n\n검토하고 싶은 계약서나 이용약관 내용을 그대로 붙여넣어 주세요.',
      },
      dropzoneMain: '계약서 사진(JPG/PNG) · PDF · Word(.docx) 업로드',
      dropzoneSub: 'PDF 최대 3MB · DOCX 브라우저 자동 추출 · 서명 전 초안 권장',
      selectFileBtn: '사진 · PDF · DOCX 선택',
      dropzoneChip:
        '.doc · .hwp 파일은 워드(.docx)나 PDF로 저장 후 업로드해 주세요',
      docxExtracting: '워드(.docx) 텍스트 추출 중...',
      extractedFileBadge: '추출됨',
      removeExtractedFileAria: '불러온 파일 표시 지우기',
      pdfReady: '분석 준비 완료',
      changeFileBtn: '다른 파일 선택',
      removeBtn: '삭제',
      removePdfAria: '선택한 PDF 파일 삭제',
      previewAlt: '업로드한 계약서 미리보기',
      privacyFoot:
        '사진과 텍스트는 분석을 위해 AI 모델로 전송되며 서비스 서버에는 저장되지 않습니다. 주민등록번호·계좌번호 등은 가려서 올려 주세요.',
      errors: {
        hwp: '.doc 또는 .hwp 파일은 지원하지 않습니다. 워드(.docx)나 PDF로 저장 후 업로드해 주세요.',
        word: '.doc 또는 .hwp 파일은 지원하지 않습니다. 워드(.docx)나 PDF로 저장 후 업로드해 주세요.',
        docxParse:
          '워드(.docx) 파일에서 텍스트를 읽을 수 없습니다. 내용을 직접 복사해 붙여넣거나 PDF로 저장 후 올려주세요.',
        heic: 'HEIC 형식은 바로 분석할 수 없어요. JPG나 PNG로 바꿔서 올려 주세요.',
        pdfTooLarge:
          'PDF 파일은 3MB 이하만 분석할 수 있습니다. 용량이 크다면 텍스트를 복사해 붙여넣어 주세요.',
        unsupported:
          '이미지(JPG/PNG/WEBP), PDF, Word(.docx), TXT 파일만 업로드할 수 있습니다.',
        imageTooLarge:
          '이미지 파일 크기가 20MB를 초과했어요. 20MB 이하의 이미지를 올려 주세요.',
        missingFile: '분석할 계약서 사진 또는 PDF 파일을 선택해 주세요.',
        network: '네트워크 연결을 확인하고 다시 시도해 주세요.',
      },
      jurisdictionLabel: '적용 법률 기준',
      jurisdictionHint: '영문 계약서도 한국어로 쉽게 번역·분석해 드려요.',
      jurisdictions: {
        AUTO: { label: '자동 감지 (계약서 준거법 기준)', shortLabel: '자동 감지' },
        KR: { label: '한국법 (KR)', shortLabel: '한국법 (KR)' },
        US: { label: '미국법 (US)', shortLabel: '미국법 (US)' },
        UK: { label: '영국법 (UK)', shortLabel: '영국법 (UK)' },
      },
      consentPrefix: '[필수]',
      consentBody:
        '계약서 내 개인정보(주민번호·연락처·계좌 등)를 직접 가렸으며, AI 분석을 위한 해외 서버(Google LLC) 전송 및 AI 분석의 참고용 한계(법률 자문 아님)를 확인하고 동의합니다.',
      consentDetails: '[상세 보기]',
      consentRequiredHint: '위 개인정보 보호 및 면책 안내에 동의해 주세요.',
      consentLockedHint: '위 개인정보 보호 및 면책 안내에 동의해 주세요.',
      analyzeBtn: 'AI 독소조항 정밀 분석하기',
      analyzeBtnLocked: '필수 동의 후 AI 분석 시작하기',
      analyzeDisclaimer:
        'SafeSign은 AI 기반 계약서 읽기 도우미이며 법률 자문이 아닙니다. 실제 계약 체결 전에는 반드시 전문가의 확인을 받으세요.',
      loadingSteps: [
        '계약서 조항을 읽고 있습니다...',
        '독소조항 여부를 대조 중입니다...',
        '수정 요청 멘트를 작성 중입니다...',
      ],
      ruleEngineFlaggedStatus: (flaggedCount) =>
        `1차 규칙 검사 완료 · ${flaggedCount}개 의심 조항 정밀 분석 중...`,
      ruleEngineCleanStatus: (totalClauses) =>
        `1차 규칙 검사 완료 · ${totalClauses}개 조항 회색지대 정밀 검토 중...`,
    },
    report: {
      sectionLabel: '계약서 분석 리포트',
      guideSectionLabel: '분석 안내',
      sampleBadge: '샘플 체험 결과',
      sampleSub: '실제 계약서를 입력하면 맞춤 분석을 받을 수 있어요',
      frameworkBadgePrefix: '적용 기준',
      overallHeading: '종합 진단 리포트',
      overall: {
        DANGER: {
          label: '위험',
          headline: '서명 전 꼭 확인이 필요한 조항이 있어요',
        },
        WARNING: {
          label: '주의 필요',
          headline: '모호하거나 조율이 필요한 조항이 있어요',
        },
        SAFE: {
          label: '비교적 안전',
          headline: '큰 독소조항은 발견되지 않았어요',
        },
      },
      summaryQuickCount: (high, medium) => `위험 ${high}건 · 주의 ${medium}건`,
      copyAllBtn: '전체 협의 멘트 한 번에 복사',
      copyAllDoneBtn: '전체 복사됨 ✓',
      copyAllSuccessToast: (count) =>
        `협의 멘트 ${count}건을 한 번에 복사했습니다!`,
      copyAllFailToast: '복사에 실패했습니다. 개별 멘트를 직접 복사해 주세요.',
      shareBtn: '이 도구 친구에게 공유하기',
      shareDoneBtn: '공유 문구 복사됨 ✓',
      shareCopiedToast: '공유 링크와 문구가 클립보드에 복사되었습니다!',
      shareFailToast: '공유 문구를 복사하지 못했습니다. 주소를 직접 공유해 주세요.',
      shareMessage: (url) =>
        `계약서 사인 전에 3초 만에 독소조항이랑 수정 요청 멘트 뽑아주는 무료 툴(SafeSign) 써봤어요. 가짜 샘플로 바로 체험 가능: ${url}`,
      distributionTitle: '조항 위험도 분포',
      totalClauses: (count) => `총 ${count}개 조항 분석`,
      progressBarAria: (high, medium, low) =>
        `위험 ${high}건, 주의 ${medium}건, 안전 ${low}건 비율`,
      countUnit: '건',
      riskLabels: {
        HIGH: '위험',
        MEDIUM: '주의',
        LOW: '안전',
      },
      inlineDisclaimerPrefix: '안내:',
      inlineDisclaimerBody:
        '본 분석 결과와 추천 멘트는 AI가 계약서 텍스트를 기반으로 생성한 참고용 정보이며, 법률적 효력이나 전문가의 법률·노무 자문을 대체하지 않습니다. 실제 계약 수정, 서명 및 분쟁 대응 시에는 반드시 변호사·공인노무사 등 전문가의 확인을 거치시기 바랍니다.',
      clausesHeading: '주요 조항 상세 분석',
      clausesSortMeta: (count) => `위험도 높은 순 · ${count}건`,
      emptyClauses: '특별히 표시할 조항이 발견되지 않았습니다.',
      nonOkGuidance: {
        UNREADABLE:
          '글자를 읽기 어려웠어요. 더 선명하게 다시 촬영하거나 텍스트로 붙여넣어 주세요.',
        NOT_A_CONTRACT:
          '계약서나 약관으로 보이지 않아요. 계약서 내용을 다시 확인해 주세요.',
      },
      clause: {
        needsReview: '확인 필요',
        originalQuoteLabel: '문제 조항',
        translatedQuoteLabel: '원문 해석',
        explanationLabel: '핵심 이유',
      },
      messageGen: {
        heading: '보낼 멘트',
        tablistLabel: '수정 요청 메시지 톤 선택',
        politeLabel: '정중한 톤',
        politeHint: '관계를 유지하며 부드럽게 요청',
        firmLabel: '단호한 톤',
        firmHint: '수정 필요성을 분명히 전달',
        bubbleHeader: '복사해서 바로 보낼 문구',
        translationLabel: '한국어 해석',
        copyBtn: '멘트 복사',
        copiedBtn: '복사됨 ✓',
        copySuccessToast: '클립보드에 복사되었습니다.',
        copyFailToast: '직접 복사해 주세요.',
      },
      pricing: {
        sectionLabel: '정식 오픈 예정 플랜',
        badge: '정식 오픈 예정',
        title: '구독 없이, 계약서 쓸 때만 가볍게.',
        subtitle:
          '필요한 패스를 골라 오픈 알림을 신청해 두시면, 정식 출시 시 얼리버드 혜택을 가장 먼저 보내드려요.',
        popularBadge: '가장 많이 선택',
        ctaBtn: '오픈 알림 받기',
        freelancerBanner: {
          prompt: '매달 계약서를 자주 검토하는 프리랜서·1인 사업자이신가요?',
          cta: '월 구독 플랜 알림 신청',
        },
        plans: [
          {
            id: 'single_2900',
            billingType: 'credit',
            name: '1건 정밀 패스',
            tag: '단건 결제',
            shortLabel: '1건 2,900원',
            price: '2,900원',
            unit: '1건',
            targetDescription: '당장 서명 앞둔 알바·원룸 계약서 1건',
            features: [
              '위험 조항 정밀 리포트 PDF 저장',
              '정중/단호 협의 메시지 전체 복사',
            ],
          },
          {
            id: 'pack3_6900',
            billingType: 'credit',
            name: '3건 묶음 패스',
            tag: '추천',
            shortLabel: '3건 6,900원',
            price: '6,900원',
            unit: '3건 (유효기간 1년)',
            targetDescription: '수정본 재검토 · 여러 집/조건 비교용',
            features: [
              '정밀 패스 기능 3회 이용',
              '수정 전·후 계약서 변경점 대조(Diff)',
            ],
          },
          {
            id: 'pro_sub_9900',
            billingType: 'subscription',
            name: '월 구독 플랜',
            tag: '프리랜서·사업자',
            shortLabel: '월 구독 9,900원',
            price: '월 9,900원',
            unit: '월 30건',
            targetDescription: '매달 계약서를 자주 검토하는 프리랜서·1인 사업자',
            features: [
              '월 30건 정밀 리포트 PDF 저장',
              '직종별 체크리스트 & 변경점 대조(Diff)',
            ],
          },
        ],
      },
      resetNewBtn: '다른 계약서 분석하기',
      resetEditBtn: '현재 내용 수정해서 재분석',
    },
    waitlistModal: {
      closeAria: '모달 닫기',
      badge: '얼리버드 오픈 알림 신청',
      title: '가장 필요한 플랜을 선택해 주세요',
      mvpNotice:
        '현재 무료 MVP 기간입니다. 실제 결제 전 가장 필요한 플랜을 선택해 주시면 정식 오픈 시 얼리버드 혜택을 보내드립니다.',
      planLegend: '희망 플랜 선택',
      emailLabel: '이메일 주소',
      emailRequiredError: '이메일 주소를 입력해 주세요.',
      featuresLegend: '가장 기대되는 도구',
      featuresOptional: '(복수 선택 가능)',
      featureOptions: [
        '체크포인트 PDF 정리본',
        '변경점 대조(Diff) 도구',
        '협의 메시지 템플릿',
      ],
      submitBtn: '얼리버드 오픈 알림 신청하기',
      submittingBtn: '신청 중...',
      submitErrorFallback:
        '신청 처리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
      networkError: '네트워크 연결을 확인하고 다시 시도해 주세요.',
      doneTitle: '오픈 알림 신청이 완료되었습니다!',
      doneBody: (planName, price) =>
        `선택하신 ${planName} (${price}) 플랜 정식 오픈 시 얼리버드 혜택을 가장 먼저 보내드릴게요.`,
      confirmBtn: '확인',
    },
    feedback: {
      sectionLabel: '30초 피드백 설문',
      badge: '익명 피드백',
      title: '분석이 부정확하거나 아쉬운 부분이 있었나요?',
      description: '30초 피드백을 남겨주시면 바로 개선하겠습니다.',
      ctaBtn: '피드백 남기기',
    },
    footer: {
      disclaimer:
        'Built by a 17yo student in Korea · AI 계약서 읽기 도우미 (법률 자문 아님)',
      disclaimerLink: '면책 고지',
      privacyLink: '개인정보 처리',
      feedbackLink: '피드백',
    },
    legalModal: {
      title: '세이프사인 이용 및 개인정보 안내',
      subtitle: '안전한 서비스 이용을 위해 아래 내용을 확인해 주세요.',
      closeAria: '안내 모달 닫기',
      tablistLabel: '법률 및 개인정보 안내 탭',
      tabDisclaimer: '면책 고지 및 이용 안내',
      tabPrivacy: '개인정보 처리 및 국외 이전 안내',
      confirmBtn: '확인했습니다',
      disclaimerHeading: 'AI 분석 서비스 이용 및 면책 고지',
      disclaimerIntro:
        '세이프사인(SafeSign)의 AI 분석 결과 이용 시 반드시 아래 기준을 확인해 주세요.',
      disclaimerSections: [
        {
          title: '1. 서비스의 성격 (비법률 자문)',
          body: "세이프사인(이하 '서비스')은 인공지능(AI) 기술을 활용해 계약서 문구의 일반적인 리스크 패턴을 요약·설명하고 의사소통 문구 초안을 제안하는 문서 분석 보조 도구입니다. 본 서비스는 변호사법·공인노무사법상 법률 상담, 감정, 대리 또는 법률 문서 작성 행위를 제공하지 않습니다.",
        },
        {
          title: '2. 정확성 및 최신성의 한계',
          body: 'AI 분석 결과는 모델의 기술적 한계로 인해 오류, 누락, 오탐지 또는 최신 법령·판례 미반영이 발생할 수 있습니다. 특히 당사자 간의 구두 합의나 실제 현장 근무·거주 여건은 분석에 반영되지 않습니다.',
        },
        {
          title: '3. 책임의 제한',
          body: '사용자는 본 서비스의 분석 결과와 추천 멘트를 단순 참고 자료로만 활용해야 하며, 계약 체결·수정·해지 및 분쟁 대응에 관한 최종 판단과 책임은 사용자 본인에게 있습니다. 서비스 운영자는 AI 분석 결과의 활용 또는 오탐지로 인해 발생한 직·간접적 손해에 대해 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.',
        },
      ],
      privacyHeading: '개인정보 처리 및 국외 이전 안내',
      privacyIntro:
        '입력하신 계약서 데이터의 처리 원칙과 AI API 국외 이전 내역입니다.',
      privacySectionsTop: [
        {
          title: '1. 수집 및 저장 원칙',
          body: '본 서비스는 별도의 회원가입 없이 이용할 수 있으며, 사용자가 분석을 위해 입력한 계약서 텍스트 및 이미지는 서비스 운영자의 자체 데이터베이스(DB)에 저장하지 않습니다.',
        },
        {
          title: '2. 민감정보 마스킹 의무',
          body: '사용자는 계약서 업로드 전 성명, 주민등록번호, 주소, 계좌번호, 서명 등 개인을 식별할 수 있는 정보를 스스로 삭제하거나 가림 처리(마스킹)해야 합니다. 마스킹 미이행으로 인해 발생하는 개인정보 노출에 대한 책임은 사용자에게 있습니다.',
        },
      ],
      crossBorderTitle: '3. 문서 데이터의 국외 이전 고지',
      crossBorderRows: [
        {
          label: '이전되는 항목',
          value:
            '사용자가 직접 입력하거나 업로드한 계약서 텍스트 및 이미지 내 포함 정보 (마스킹되지 않은 개인정보가 포함된 경우 해당 정보 포함)',
        },
        {
          label: '이전되는 국가',
          value: '미국 등 Google LLC의 글로벌 데이터센터 소재 국가',
        },
        {
          label: '이전 시기 및 방법',
          value:
            "사용자가 '계약서 분석' 버튼을 클릭하는 시점에 암호화된 네트워크(HTTPS)를 통해 API로 실시간 전송",
        },
        {
          label: '이전받는 자',
          value:
            'Google LLC (Gemini API 제공사 / 개인정보 보호 문의: Google Privacy Support)',
        },
        {
          label: '이용 목적 및 보유·이용 기간',
          value:
            'AI 계약서 텍스트 분석 및 결과 생성 목적에 한해 일시 처리되며, 서비스 운영자 서버에는 저장되지 않음 (단, API 제공사의 남용 방지 및 운영 정책에 따른 임시 로그 보관 기간 적용 가능)',
        },
        {
          label: '이전 거부권 및 불이익',
          value:
            '사용자는 국외 이전에 동의하지 않을 권리가 있으며, 동의하지 않을 경우 계약서 AI 분석 기능 이용이 제한됩니다.',
        },
      ],
      waitlistSectionTitle: '4. 사전 신청(대기자 명단) 이메일 수집 안내',
      waitlistSectionTag: '(유료 기능 예약 시에만 해당)',
      waitlistSectionBody:
        '사용자가 프리미엄 기능 사전 알림을 신청하는 경우 오픈 안내 및 혜택 제공을 위해 이메일 주소와 선택 설문 응답을 수집하며, 수집된 정보는 폼 처리 대행사(Formspree, 미국 소재)를 통해 전달됩니다. 수집된 이메일은 오픈 알림 발송 완료 또는 사용자의 삭제 요청 시 지체 없이 파기합니다.',
    },
    affiliate: {
      sectionLabel: '추천 제휴 서비스',
      badge: '추천 서비스 · 제휴 안내',
      comingSoonToast: '제휴 서비스 연결을 준비 중입니다. 곧 오픈할게요!',
      items: {
        LABOR: {
          risk: {
            title: '이미 서명했거나 임금·수당 문제가 걱정되시나요?',
            description:
              '계약서 내용을 바탕으로 공인노무사 15분 전화상담으로 대응 방법을 확인해 보세요.',
            cta: '비대면 노무 상담 알아보기',
          },
          safe: {
            title: '계약 조건 확인 완료! 이제 일한 만큼 정확히 챙기세요',
            description:
              '출퇴근 기록부터 주휴수당·실수령액 자동 계산까지 한 번에 관리해 보세요.',
            cta: '급여·주휴수당 계산기 보기',
          },
        },
        LEASE: {
          risk: {
            title: '특약만큼 중요한 게 집주인 채무(근저당)입니다',
            description:
              '계약금 입금 전, 등기부등본 기반 보증금 안전도를 1분 만에 조회해 보세요.',
            cta: '보증금 안전도 진단하기',
          },
          safe: {
            title: '깨끗한 계약서네요! 이제 이사 준비만 남았습니다',
            description:
              '원룸 용달 이사부터 입주청소까지 최저가 견적 3곳을 한 번에 비교해 보세요.',
            cta: '원룸 이사·청소 견적 비교',
          },
        },
        FREELANCE: {
          risk: {
            title: '대금 미지급·무제한 수정 요구가 걱정된다면?',
            description:
              '수정한 특약 조항 그대로 법적 효력 있는 표준 전자계약서를 발송해 보세요.',
            cta: '온라인 전자계약 시작하기',
          },
          safe: {
            title: '외주 대금 3.3% 떼이고 계신가요?',
            description:
              '프리랜서 숨은 세금 환급액을 1분 만에 무료로 조회해 보세요.',
            cta: '내 환급액 무료 조회하기',
          },
        },
        GENERAL: {
          risk: {
            title: '불리한 약관 조항, 전문가 검토가 필요하신가요?',
            description:
              '계약 분쟁 예방을 위한 1:1 비대면 법률 상담 서비스를 확인해 보세요.',
            cta: '비대면 법률 상담 보기',
          },
          safe: {
            title: '안전한 계약 확인 완료! 중요 문서를 체계적으로 보관하세요',
            description:
              '법적 효력이 유지되는 클라우드 전자문서 보관·관리 서비스를 이용해 보세요.',
            cta: '전자문서 보관 서비스 보기',
          },
        },
      },
    },
  },
  en: {
    brandSub: 'AI Scanner',
    subtitle: '10-second AI contract red-flag & gray-area scanner',
    hero: {
      badge: '',
      subtitle:
        'Not a plain translator. Spot risky contract clauses and get polite pushback messages in seconds.',
      tocHeading: '',
      tocTitle: 'What SafeSign checks before you sign',
      tocDescription:
        'Paste clauses or upload a photo, PDF, or Word file to get a clear review right here.',
      stepsLabel: 'What SafeSign checks',
      steps: [
        {
          step: '01',
          title: 'Red flags & gray areas separated',
          detail:
            'Distinguishes high-risk clauses from legal-but-unfair terms alongside exact verbatim quotes.',
        },
        {
          step: '02',
          title: 'Plain-language legal & market context',
          detail:
            'Checks KR, US, and UK norms—pay, deposits, IP ownership, non-competes, and auto-renewals—in 1–2 plain sentences.',
        },
        {
          step: '03',
          title: 'Ready-to-send negotiation replies',
          detail:
            'Drafts both Polite and Firm messages you can copy in one click and send straight to a landlord, employer, or client.',
        },
      ],
    },
    intro: {
      dialogLabel: 'SafeSign',
      badge: 'CONTRACT REVIEW',
      headline: 'Scan Contract Red Flags in 10 Seconds',
      subline:
        'Not a plain translator. Spot risky contract clauses and get polite pushback messages in seconds.',
      startBtn: 'Start Scanning Contract',
      sampleBtn: 'Try Sample Risky Contract',
    },
    inputCard: {
      sectionLabel: 'Contract Input',
      title: 'Upload or paste your contract',
      subtitle:
        'Choose the contract type and paste text or upload a photo/PDF to detect risky and gray-area clauses.',
      sampleBtn: 'Try Sample US Contract',
      categoryHeading: 'What kind of contract is this?',
      categoryListLabel: 'Contract Category',
      categories: {
        LABOR: 'Employment',
        LEASE: 'Lease / Rent',
        FREELANCE: 'Freelance / MSA',
        GENERAL: 'General / ToS',
      },
      maskingWarning:
        'Local Masking ON · ID, phone, email & bank auto-redacted (never stored)',
      maskingSampleBtn: 'Try Sample',
      quickSampleHeading: 'Preview with a sample (no personal info)',
      piiAutoBadge: (totalCount, details) =>
        `${totalCount} sensitive item${totalCount === 1 ? '' : 's'} auto-masked (${details})`,
      piiLabels: {
        rrn: 'ID No.',
        phone: 'Phone',
        email: 'Email',
        passport: 'Passport',
        bank: 'Bank No.',
      },
      piiPreviewShow: 'Preview Masked Text',
      piiPreviewHide: 'Hide Preview',
      piiPreviewNote:
        'Only the masked text below is sent to the AI API. Please remove any full names or exact addresses manually.',
      txtLoadedToast: (fileName, piiCount) =>
        piiCount > 0
          ? `Loaded ${fileName} · ${piiCount} sensitive item(s) will be auto-masked.`
          : `Loaded text from ${fileName}.`,
      inputModeListLabel: 'Input Mode',
      tabText: 'Paste Text',
      tabFile: 'Photo · PDF · DOCX',
      textareaLabel: 'Contract text input',
      textareaHint:
        'Paste the full agreement or just the clauses you want to double-check.',
      charUnit: ' chars',
      placeholders: {
        LABOR:
          'e.g. Section 4: Employee agrees to a 24-month nationwide non-compete and mandatory arbitration with class action waiver...\n\nPaste your employment or offer letter text here.',
        LEASE:
          'e.g. Section 7: Landlord may enter the premises at any time without prior notice and retain the full security deposit for routine cleaning...\n\nPaste your residential lease or addendum text here.',
        FREELANCE:
          'e.g. Section 6: All work created during the term—including off-duty projects—is assigned as Work Made for Hire prior to payment. Invoices are Net 60...\n\nPaste your freelance, MSA, or NDA text here.',
        GENERAL:
          'e.g. Provider may modify terms unilaterally without notice and disclaims all liability to the maximum extent...\n\nPaste any contract or Terms of Service text here.',
      },
      dropzoneMain: 'Upload Contract Photo (JPG/PNG), PDF, or DOCX',
      dropzoneSub:
        'Supports PDF (up to 3MB), DOCX (browser text extraction) · Unsigned draft recommended',
      selectFileBtn: 'Choose Photo, PDF, or DOCX',
      dropzoneChip:
        'Save legacy .doc or .hwp files as .docx or PDF before uploading',
      docxExtracting: 'Extracting text from .docx...',
      extractedFileBadge: 'Extracted',
      removeExtractedFileAria: 'Clear loaded document indicator',
      pdfReady: 'Ready to scan',
      changeFileBtn: 'Change file',
      removeBtn: 'Remove',
      removePdfAria: 'Remove selected PDF file',
      previewAlt: 'Uploaded contract preview',
      privacyFoot:
        'Photos, PDFs, and text are sent to an external AI model for analysis and are never stored on our servers. Please mask personal IDs and bank details.',
      errors: {
        hwp: 'Legacy .doc or .hwp files are not supported. Please save as .docx or PDF and try again.',
        word: 'Legacy .doc or .hwp files are not supported. Please save as .docx or PDF and try again.',
        docxParse:
          'Could not extract text from this .docx file. Please paste the text directly or upload as PDF.',
        heic: 'HEIC images cannot be opened directly in this browser. Please convert to JPG/PNG or upload a screenshot.',
        pdfTooLarge:
          'PDF files must be 3MB or smaller. If your PDF is larger, please copy-paste the contract text instead.',
        unsupported:
          'Only image (JPG/PNG/WEBP), PDF, DOCX, or TXT files are supported.',
        imageTooLarge:
          'Image file exceeds 20MB. Please upload an image under 20MB.',
        missingFile: 'Please select a contract photo or PDF file to analyze.',
        network: 'Please check your network connection and try again.',
      },
      jurisdictionLabel: 'Legal Framework',
      jurisdictionHint:
        'Cross-lingual supported: Korean contracts are automatically translated & explained in English.',
      jurisdictions: {
        AUTO: { label: 'Auto-detect (by Governing Law)', shortLabel: 'Auto-detect' },
        KR: { label: 'South Korea (KR)', shortLabel: 'South Korea (KR)' },
        US: { label: 'United States (US)', shortLabel: 'United States (US)' },
        UK: { label: 'United Kingdom (UK)', shortLabel: 'United Kingdom (UK)' },
      },
      consentPrefix: '[Required]',
      consentBody:
        'I have masked sensitive personal info (ID/SSN, phone, bank details), and I acknowledge cross-border AI processing (Google LLC) and that SafeSign is an AI document review utility—not legal advice.',
      consentDetails: '[View Details]',
      consentRequiredHint:
        'Please agree to the privacy & disclaimer notice above.',
      consentLockedHint:
        'Please agree to the privacy & disclaimer notice above.',
      analyzeBtn: 'Scan Contract with AI',
      analyzeBtnLocked: 'Agree Above to Unlock AI Scan',
      analyzeDisclaimer:
        'SafeSign is an AI-powered reading aid, not legal advice. Always consult a qualified professional before signing binding agreements.',
      loadingSteps: [
        'Reading contract clauses...',
        'Checking legal risks & gray areas...',
        'Drafting negotiation messages...',
      ],
      ruleEngineFlaggedStatus: (flaggedCount) =>
        `Rule check complete · Deep-scanning ${flaggedCount} flagged clause${flaggedCount === 1 ? '' : 's'}...`,
      ruleEngineCleanStatus: (totalClauses) =>
        `Rule check complete · Reviewing ${totalClauses} clause${totalClauses === 1 ? '' : 's'} for gray areas...`,
    },
    report: {
      sectionLabel: 'Contract Analysis Report',
      guideSectionLabel: 'Analysis Notice',
      sampleBadge: 'Sample Preview',
      sampleSub: 'Upload or paste your own contract for a custom scan',
      frameworkBadgePrefix: 'Framework',
      overallHeading: 'Summary Report',
      overall: {
        DANGER: {
          label: 'DANGER',
          headline: 'High-risk clauses found—review before signing',
        },
        WARNING: {
          label: 'WARNING',
          headline: 'Gray-area or ambiguous terms need clarification',
        },
        SAFE: {
          label: 'SAFE',
          headline: 'No major red flags detected',
        },
      },
      summaryQuickCount: (high, medium) => `${high} Danger · ${medium} Warning`,
      copyAllBtn: 'Copy All Negotiation Replies',
      copyAllDoneBtn: 'All Copied ✓',
      copyAllSuccessToast: (count) =>
        `Copied all ${count} negotiation replies to clipboard!`,
      copyAllFailToast: 'Copy failed. Please copy replies individually.',
      shareBtn: 'Share SafeSign with a Friend',
      shareDoneBtn: 'Share Text Copied ✓',
      shareCopiedToast: 'Share text & link copied to clipboard!',
      shareFailToast: 'Could not copy share text. Please copy the URL manually.',
      shareMessage: (url) =>
        `Tested SafeSign — a free tool that flags risky contract clauses and writes polite pushback replies (with built-in samples): ${url}`,
      distributionTitle: 'Clause Risk Breakdown',
      totalClauses: (count) => `${count} key clause${count === 1 ? '' : 's'} flagged`,
      progressBarAria: (high, medium, low) =>
        `${high} Danger, ${medium} Warning, ${low} Safe clauses`,
      countUnit: '',
      riskLabels: {
        HIGH: 'DANGER',
        MEDIUM: 'WARNING',
        LOW: 'SAFE',
      },
      inlineDisclaimerPrefix: 'Notice:',
      inlineDisclaimerBody:
        'SafeSign is an AI document review utility, not legal advice. Results and message drafts are for informational reference only—always consult a licensed attorney or solicitor in your jurisdiction before signing, amending, or disputing a contract.',
      clausesHeading: 'Key Clause Breakdown',
      clausesSortMeta: (count) => `Highest risk first · ${count}`,
      emptyClauses: 'No specific clauses were flagged.',
      nonOkGuidance: {
        UNREADABLE:
          'We could not read the text clearly. Please retake a sharper photo or paste the text directly.',
        NOT_A_CONTRACT:
          'This does not appear to be a contract or terms of service. Please check the document and try again.',
      },
      clause: {
        needsReview: 'Needs Review',
        originalQuoteLabel: 'Flagged Clause',
        translatedQuoteLabel: 'Translation',
        explanationLabel: 'Why It Matters',
      },
      messageGen: {
        heading: 'Draft Reply',
        tablistLabel: 'Choose message tone',
        politeLabel: 'Polite',
        politeHint: 'Collaborative & low-friction',
        firmLabel: 'Firm',
        firmHint: 'Clear & business-direct',
        bubbleHeader: 'Ready to paste into chat or email',
        translationLabel: 'English meaning',
        copyBtn: 'Copy Reply',
        copiedBtn: 'Copied ✓',
        copySuccessToast: 'Copied to clipboard.',
        copyFailToast: 'Please copy the text manually.',
      },
      pricing: {
        sectionLabel: 'Upcoming Plans',
        badge: 'Coming soon',
        title: 'No subscription. Pay only when you sign.',
        subtitle:
          'Reserve a launch alert for the credit pass you need and get early-bird access first.',
        popularBadge: 'Most Popular',
        ctaBtn: 'Get Launch Alert',
        freelancerBanner: {
          prompt:
            'Reviewing contracts every month as a freelancer or solo founder?',
          cta: 'Monthly plan alert',
        },
        plans: [
          {
            id: 'single_2900',
            billingType: 'credit',
            name: 'Single Review Pass',
            tag: 'One-time',
            shortLabel: '$2.9 · 1 review',
            price: '$2.9',
            unit: '1 review',
            targetDescription:
              'One urgent lease or employment contract before signing',
            features: [
              'Full risk report PDF export',
              'Copy all Polite & Firm negotiation replies',
            ],
          },
          {
            id: 'pack3_6900',
            billingType: 'credit',
            name: '3-Review Bundle',
            tag: 'Recommended',
            shortLabel: '$6.9 · 3 reviews',
            price: '$6.9',
            unit: '3 reviews (Valid 1 yr)',
            targetDescription:
              'Re-checking revised drafts or comparing multiple offers',
            features: [
              '3 full Single Review Pass credits',
              'Before & after contract revision diff',
            ],
          },
          {
            id: 'pro_sub_9900',
            billingType: 'subscription',
            name: 'Monthly Plan',
            tag: 'Freelancers',
            shortLabel: '$9.9/mo · 30 reviews',
            price: '$9.9/mo',
            unit: '30 reviews/mo',
            targetDescription:
              'Freelancers and solo founders reviewing contracts monthly',
            features: [
              '30 deep review PDF exports per month',
              'Role-specific checklists & revision diff',
            ],
          },
        ],
      },
      resetNewBtn: 'Analyze Another Contract',
      resetEditBtn: 'Edit & Re-analyze',
    },
    waitlistModal: {
      closeAria: 'Close modal',
      badge: 'EARLY-BIRD WAITLIST',
      title: 'Choose the plan you need most',
      mvpNotice:
        'SafeSign is currently in free MVP beta. Tell us which plan fits you best and we will send you early-bird perks at launch.',
      planLegend: 'Preferred Plan',
      emailLabel: 'Email Address',
      emailRequiredError: 'Please enter a valid email address.',
      featuresLegend: 'Tools you want most',
      featuresOptional: '(Optional, select all that apply)',
      featureOptions: [
        'Checkpoint PDF Summary',
        'Contract Revision Diff Tool',
        'Negotiation Message Templates',
      ],
      submitBtn: 'Join Early-Bird Waitlist',
      submittingBtn: 'Submitting...',
      submitErrorFallback: 'Something went wrong. Please try again shortly.',
      networkError: 'Please check your network connection and try again.',
      doneTitle: "You're on the waitlist!",
      doneBody: (planName, price) =>
        `We'll notify you first with early-bird perks when ${planName} (${price}) launches.`,
      confirmBtn: 'Done',
    },
    feedback: {
      sectionLabel: '30-Second Feedback',
      badge: 'Anonymous feedback',
      title: 'Found something inaccurate or confusing?',
      description: 'Drop a 30-second note so I can fix it.',
      ctaBtn: 'Leave Feedback',
    },
    footer: {
      disclaimer:
        'Built by a 17yo student in Korea · Reading aid, not legal advice',
      disclaimerLink: 'Disclaimer',
      privacyLink: 'Privacy',
      feedbackLink: 'Feedback',
    },
    legalModal: {
      title: 'Disclaimer & Privacy Notice',
      subtitle: 'Please review how SafeSign handles your documents and AI outputs.',
      closeAria: 'Close legal modal',
      tablistLabel: 'Legal and privacy tabs',
      tabDisclaimer: 'Disclaimer & Terms',
      tabPrivacy: 'Privacy & Data Transfer',
      confirmBtn: 'Got it',
      disclaimerHeading: 'AI Document Review Utility & Legal Disclaimer',
      disclaimerIntro:
        'Please read these terms before relying on any SafeSign analysis or draft.',
      disclaimerSections: [
        {
          title: '1. Not Legal Advice (No UPL / No Attorney-Client Relationship)',
          body: 'SafeSign is an AI document review utility, not legal advice. It summarizes general contractual risk patterns and suggests communication drafts for educational reference only. SafeSign does not provide legal representation, formal legal opinions, or regulated legal services under Korean, US, or UK law. Always consult a licensed attorney or solicitor in your jurisdiction.',
        },
        {
          title: '2. Accuracy & Jurisdiction Limitations',
          body: 'AI outputs may contain errors, omissions, or outdated legal references and cannot account for verbal agreements, state-specific statutes (US), devolved jurisdictions (Scotland/Northern Ireland in the UK), or individual factual circumstances.',
        },
        {
          title: '3. Limitation of Liability',
          body: 'All final decisions regarding signing, negotiating, amending, or disputing a contract rest solely with you. To the fullest extent permitted by law, the operator of SafeSign is not liable for any direct or indirect damages arising from your reliance on AI-generated outputs.',
        },
      ],
      privacyHeading: 'Privacy & Cross-Border Data Transfer',
      privacyIntro:
        'How contract text, photos, PDFs, and optional waitlist emails are handled.',
      privacySectionsTop: [
        {
          title: '1. No Database Storage of Contracts',
          body: 'SafeSign requires no account sign-up. Contract text, images, and PDFs submitted for scanning are never stored in SafeSign’s own database.',
        },
        {
          title: '2. Duty to Redact Personal Information',
          body: 'Before uploading, you must mask or remove personally identifiable information (names, SSN/ID numbers, addresses, bank accounts, signatures). You are responsible for any unredacted personal data you choose to upload.',
        },
      ],
      crossBorderTitle: '3. Cross-Border AI Processing Disclosure',
      crossBorderRows: [
        {
          label: 'Data Transferred',
          value:
            'Contract text, images, or PDFs you submit (including any personal data you did not redact).',
        },
        {
          label: 'Destination Countries',
          value: 'United States and global data centers operated by Google LLC.',
        },
        {
          label: 'Timing & Method',
          value:
            'Transmitted in real time over encrypted HTTPS via API when you click the scan button.',
        },
        {
          label: 'Recipient',
          value: 'Google LLC (Gemini API provider / Google Privacy Support).',
        },
        {
          label: 'Purpose & Retention',
          value:
            'Processed solely to generate your contract review and never saved on SafeSign servers (subject to API provider abuse-monitoring policies).',
        },
        {
          label: 'Right to Refuse',
          value:
            'You may decline cross-border transfer, in which case the AI contract scanning feature cannot be used.',
        },
      ],
      waitlistSectionTitle: '4. Optional Waitlist Email Collection',
      waitlistSectionTag: '(Only when joining the early-bird waitlist)',
      waitlistSectionBody:
        'If you opt into launch notifications, we collect your email, preferred plan, contract type, UI language, and optional tool preferences via Formspree (US-based form processor). Your email is deleted promptly after launch notification or upon request.',
    },
    affiliate: {
      sectionLabel: 'Recommended Partner Service',
      badge: 'Partner · Recommended',
      comingSoonToast:
        'Partner connection is being prepared—launching soon!',
      items: {
        LABOR: {
          risk: {
            title: 'Already signed or worried about wage & classification terms?',
            description:
              'Explore a quick 1-on-1 employment law consultation to review your options safely.',
            cta: 'Explore Employment Consultations',
          },
          safe: {
            title: 'Terms checked! Track your hours & take-home pay accurately',
            description:
              'Compare payroll, overtime, and contractor tax calculators in one place.',
            cta: 'View Pay & Overtime Tools',
          },
        },
        LEASE: {
          risk: {
            title: 'Verify landlord ownership & deposit protection before paying',
            description:
              'Check property lien status or tenancy deposit protection rules before transferring your deposit.',
            cta: 'Check Deposit Safety Guide',
          },
          safe: {
            title: 'Clean lease! Time to plan a stress-free move-in',
            description:
              'Compare local moving and move-in cleaning quotes side by side.',
            cta: 'Compare Moving & Cleaning Quotes',
          },
        },
        FREELANCE: {
          risk: {
            title: 'Concerned about late payments or unlimited revisions?',
            description:
              'Send clean, e-signed standard freelance agreements with clear milestones and IP clauses.',
            cta: 'Explore E-Signature Templates',
          },
          safe: {
            title: 'Ready to invoice? Maximize your freelancer tax deductions',
            description:
              'Check automated bookkeeping and tax refund tools tailored for solo contractors.',
            cta: 'Explore Freelancer Tax Tools',
          },
        },
        GENERAL: {
          risk: {
            title: 'Need a licensed attorney or solicitor to review key clauses?',
            description:
              'Browse fixed-fee online contract review services in your jurisdiction.',
            cta: 'Browse Legal Review Services',
          },
          safe: {
            title: 'Agreement looks solid! Keep signed contracts organized',
            description:
              'Store signed PDFs and renewal reminders securely in the cloud.',
            cta: 'Explore Document Vault Tools',
          },
        },
      },
    },
  },
};
