export const CONTRACT_CATEGORIES = ['LABOR', 'LEASE', 'FREELANCE', 'GENERAL'] as const;
export type ContractCategory = (typeof CONTRACT_CATEGORIES)[number];

export const RISK_LEVELS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const OVERALL_STATUSES = ['DANGER', 'WARNING', 'SAFE'] as const;
export type OverallStatus = (typeof OVERALL_STATUSES)[number];

// OK: 정상 분석 / UNREADABLE: 사진이 흐리거나 글자를 읽을 수 없음 / NOT_A_CONTRACT: 계약서가 아님
export const ANALYSIS_STATUSES = ['OK', 'UNREADABLE', 'NOT_A_CONTRACT'] as const;
export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

export const UI_LANGS = ['ko', 'en'] as const;
export type UiLang = (typeof UI_LANGS)[number];

export const ANALYSIS_MODES = ['default', 'senior'] as const;
export type AnalysisMode = (typeof ANALYSIS_MODES)[number];

export const READABILITY_STATUSES = ['ok', 'unreadable', 'not_contract'] as const;
export type ReadabilityStatus = (typeof READABILITY_STATUSES)[number];

export const UNREADABLE_REASONS = [
  'blurry',
  'dark',
  'glare',
  'cutoff',
  'low_res',
  'mixed',
] as const;
export type UnreadableReason = (typeof UNREADABLE_REASONS)[number];

export const JURISDICTION_OPTIONS = ['AUTO', 'KR', 'US', 'UK'] as const;
export type JurisdictionOption = (typeof JURISDICTION_OPTIONS)[number];

export const APPLIED_JURISDICTION_CODES = ['KR', 'US', 'UK', 'INTL_GENERAL'] as const;
export type AppliedJurisdictionCode = (typeof APPLIED_JURISDICTION_CODES)[number];

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export type SupportedImageMimeType = (typeof SUPPORTED_IMAGE_MIME_TYPES)[number];

export const SUPPORTED_FILE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;
export type SupportedFileMimeType = (typeof SUPPORTED_FILE_MIME_TYPES)[number];

export function isContractCategory(value: unknown): value is ContractCategory {
  return (
    typeof value === 'string' &&
    (CONTRACT_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isRiskLevel(value: unknown): value is RiskLevel {
  return (
    typeof value === 'string' &&
    (RISK_LEVELS as readonly string[]).includes(value)
  );
}

export function isAnalysisStatus(value: unknown): value is AnalysisStatus {
  return (
    typeof value === 'string' &&
    (ANALYSIS_STATUSES as readonly string[]).includes(value)
  );
}

export function isUiLang(value: unknown): value is UiLang {
  return (
    typeof value === 'string' &&
    (UI_LANGS as readonly string[]).includes(value)
  );
}

export function isAnalysisMode(value: unknown): value is AnalysisMode {
  return (
    typeof value === 'string' &&
    (ANALYSIS_MODES as readonly string[]).includes(value)
  );
}

export function isReadabilityStatus(value: unknown): value is ReadabilityStatus {
  return (
    typeof value === 'string' &&
    (READABILITY_STATUSES as readonly string[]).includes(value)
  );
}

export function isUnreadableReason(value: unknown): value is UnreadableReason {
  return (
    typeof value === 'string' &&
    (UNREADABLE_REASONS as readonly string[]).includes(value)
  );
}

export function isJurisdictionOption(
  value: unknown,
): value is JurisdictionOption {
  return (
    typeof value === 'string' &&
    (JURISDICTION_OPTIONS as readonly string[]).includes(value)
  );
}

export function isAppliedJurisdictionCode(
  value: unknown,
): value is AppliedJurisdictionCode {
  return (
    typeof value === 'string' &&
    (APPLIED_JURISDICTION_CODES as readonly string[]).includes(value)
  );
}

export function isSupportedImageMimeType(
  value: unknown,
): value is SupportedImageMimeType {
  return (
    typeof value === 'string' &&
    (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(value)
  );
}

export function isSupportedFileMimeType(
  value: unknown,
): value is SupportedFileMimeType {
  return (
    typeof value === 'string' &&
    (SUPPORTED_FILE_MIME_TYPES as readonly string[]).includes(value)
  );
}

export interface RiskCount {
  high: number;
  medium: number;
  low: number;
}

export interface AnalyzedClause {
  id: string;
  riskLevel: RiskLevel;
  clauseTitle: string;
  originalText: string;
  /** 입력 계약서 언어와 UI 언어가 다를 때 제공되는 쉬운 원문 해석 */
  translatedOriginalText?: string;
  plainExplanation: string;
  /** true면 AI가 확신하기 어려워 사용자가 직접 확인해야 하는 조항 (UI에서 '확인 필요' 표시) */
  needsReview?: boolean;
  /** HIGH / MEDIUM 조항에만 생성됨. LOW(안전)에는 없음. 계약서 원문 언어로 작성됨 */
  politeMessage?: string;
  /** 문서 언어와 UI 언어가 다를 때 정중한 멘트의 UI 언어 번역 1줄 */
  politeMessageTranslation?: string;
  firmMessage?: string;
  /** 문서 언어와 UI 언어가 다를 때 단호한 멘트의 UI 언어 번역 1줄 */
  firmMessageTranslation?: string;
}

/** Gemini가 반환하는 원본 구조 (id·개수·종합 상태는 모델이 아니라 서버가 계산) */
export interface ModelAnalysisOutput {
  status: AnalysisStatus;
  readability?: ReadabilityStatus;
  unreadablePages?: number[];
  unreadableReason?: UnreadableReason;
  appliedJurisdiction?: AppliedJurisdictionCode;
  appliedJurisdictionLabel?: string;
  documentLanguage?: string;
  summary: string;
  clauses: Omit<AnalyzedClause, 'id'>[];
}

/** 프론트엔드가 받는 최종 응답 구조 */
export interface ContractAnalysisResult {
  status: AnalysisStatus; // 프론트는 가장 먼저 이 값을 확인할 것 (OK가 아니면 안내 화면)
  readability?: ReadabilityStatus;
  /** 판독 불가 페이지 번호 (1-indexed) */
  unreadablePages?: number[];
  unreadableReason?: UnreadableReason;
  overallStatus: OverallStatus;
  appliedJurisdiction?: AppliedJurisdictionCode;
  appliedJurisdictionLabel?: string;
  documentLanguage?: string;
  riskCount: RiskCount;
  summary: string;
  clauses: AnalyzedClause[];
}

export interface AnalyzeImageInput {
  base64Data: string;
  mimeType: SupportedImageMimeType;
}

export interface AnalyzeRequest {
  /** 생략하면 서버에서 'LABOR'(근로·알바)로 처리 */
  category?: ContractCategory;
  /** 출력 UI 언어 (기본값 'ko') */
  uiLang?: UiLang;
  /** 분석 모드 ('default' | 'senior', 기본값 'default') */
  mode?: AnalysisMode;
  /** 적용 법률 기준 (기본값 'AUTO') */
  jurisdiction?: JurisdictionOption;
  contractText?: string;
  /** data URL 접두사(data:image/jpeg;base64, 또는 data:application/pdf;base64,)가 있어도 서버에서 제거함 */
  imageBase64?: string;
  imageMimeType?: SupportedFileMimeType;
  /** 다중 이미지 분석용 배열 (최대 5장, /senior 다중 촬영 지원) */
  images?: AnalyzeImageInput[];
}

export interface ApiErrorResponse {
  error: string;
}

// KR 방문자 '샘플 체험하기' 버튼용 목업 데이터
export const SAMPLE_ANALYSIS_RESULT: ContractAnalysisResult = {
  status: 'OK',
  overallStatus: 'DANGER',
  appliedJurisdiction: 'KR',
  appliedJurisdictionLabel: '한국법 (KR)',
  documentLanguage: 'ko',
  riskCount: { high: 2, medium: 1, low: 1 },
  summary:
    '수습기간 급여 감액과 퇴사 시 위약금 예정 조항 등 근로자에게 크게 불리할 수 있는 내용이 포함되어 있습니다. 포괄임금 항목의 세부 기준과 함께 서명 전 수정·확인을 요청해 보시는 것이 좋습니다.',
  clauses: [
    {
      id: 'clause-1',
      riskLevel: 'HIGH',
      clauseTitle: '수습기간 급여 70% 감액 조항',
      originalText: '제4조(임금) 수습기간 3개월 동안은 약정 급여의 70%만 지급한다.',
      plainExplanation:
        '수습기간에 급여를 줄여 줄 수는 있지만, 계약 기간이 1년 이상이고 단순노무직이 아닐 때만 최저임금의 90%까지 가능합니다. 이 조항은 그 기준을 벗어나 최저임금에 못 미칠 소지가 있어 확인이 필요합니다.',
      needsReview: false,
      politeMessage:
        '사장님, 보내주신 근로계약서 잘 확인했습니다! 다름이 아니라 제4조 수습기간 급여(70% 지급) 부분이 최저임금 기준과 조금 달라 보여서요. 해당 조항만 기준에 맞게 조정할 수 있을지 여쭤봐도 될까요?',
      firmMessage:
        '사장님, 계약서 제4조의 수습기간 70% 지급 조항이 최저임금 기준에 맞는지 확인이 필요해 보입니다. 법정 기준에 맞게 수정해 주실 것을 요청드립니다.',
    },
    {
      id: 'clause-2',
      riskLevel: 'HIGH',
      clauseTitle: '무단 퇴사 시 위약금 및 손해배상 예정 조항',
      originalText:
        '제9조(손해배상) 근로자가 1개월 전 사전 통보 없이 퇴사할 경우 일금 100만 원을 배상해야 한다.',
      plainExplanation:
        '근로기준법은 계약을 어길 때 물어낼 금액을 미리 정해 두는 것(위약 예정)을 금지하고 있어, 이런 조항은 효력이 인정되기 어렵습니다.',
      needsReview: false,
      politeMessage:
        '사장님, 제9조에 있는 퇴사 시 100만 원 배상 조항이 근로기준법의 위약 예정 금지 원칙과 맞는지 걱정이 됩니다. 서로에게 안전하도록 이 조항은 삭제하는 쪽으로 논의해 볼 수 있을까요?',
      firmMessage:
        '사장님, 계약서 제9조의 퇴사 시 100만 원 배상 조항은 근로기준법 제20조(위약 예정의 금지)와 맞지 않을 소지가 있어 삭제를 요청드립니다. 검토 부탁드립니다.',
    },
    {
      id: 'clause-3',
      riskLevel: 'MEDIUM',
      clauseTitle: '포괄임금제 및 연장근로 수당 포함 조항',
      originalText:
        '제5조(수당) 월 급여에는 주휴수당 및 월 10시간의 연장근로수당이 모두 포함된 것으로 본다.',
      plainExplanation:
        '기본급과 각종 수당의 금액이 따로 적혀 있지 않아서, 실제로 더 일했을 때 추가 수당을 제대로 계산받기 어려울 수 있습니다.',
      needsReview: true,
      politeMessage:
        '사장님, 제5조 급여 항목에서 기본급과 주휴수당, 연장근로수당이 각각 얼마인지 금액으로 나눠서 적어주실 수 있을까요? 저도 정확히 이해하고 싶어서요.',
      firmMessage:
        '사장님, 제5조 급여 구성에 기본급, 주휴수당, 연장근로수당의 산정 기준과 세부 금액을 구분하여 기재해 주시기 바랍니다.',
    },
    {
      id: 'clause-4',
      riskLevel: 'LOW',
      clauseTitle: '근로시간 및 휴게시간 조항',
      originalText:
        '제3조(근로시간) 근로시간은 09:00부터 18:00까지로 하며, 휴게시간은 12:00부터 13:00까지로 한다.',
      plainExplanation:
        '하루 실제 근로시간이 8시간이고 휴게시간도 1시간 보장되어 있어 일반적인 기준에 맞는 내용으로 보입니다.',
      needsReview: false,
    },
  ],
};

// EN 방문자 'Try Sample Risky Contract' 버튼용 US 외주·근로 샘플 목업 데이터
export const SAMPLE_ANALYSIS_RESULT_EN: ContractAnalysisResult = {
  status: 'OK',
  overallStatus: 'DANGER',
  appliedJurisdiction: 'US',
  appliedJurisdictionLabel: 'US Law (California)',
  documentLanguage: 'en',
  riskCount: { high: 2, medium: 1, low: 0 },
  summary:
    'This US contractor agreement contains an uncapped indemnification clause and broad off-duty IP assignment that expose you to serious financial and ownership risk. Consider clarifying payment terms and requesting targeted edits before signing.',
  clauses: [
    {
      id: 'clause-1',
      riskLevel: 'HIGH',
      clauseTitle: 'Uncapped Indemnification & Liability',
      originalText:
        'Section 8 (Indemnification): Contractor shall indemnify and hold Client harmless from any and all claims, damages, and legal fees without limitation.',
      plainExplanation:
        'Without a liability cap, a single dispute could leave you personally liable for far more than the total project fee. Note that enforceability varies by US state.',
      needsReview: false,
      politeMessage:
        'Hi! Looking over Section 8, could we add a standard liability cap equal to the fees paid under this agreement? That helps keep risk balanced for both of us.',
      firmMessage:
        'Regarding Section 8, I cannot accept uncapped indemnification on an independent contractor project. Please revise this clause to cap total liability at the fees actually paid under this agreement.',
    },
    {
      id: 'clause-2',
      riskLevel: 'HIGH',
      clauseTitle: 'Broad IP Assignment Including Off-Duty Work',
      originalText:
        'Section 6 (Intellectual Property): All inventions, designs, and code created by Contractor during the term, whether on or off Client projects, are hereby assigned to Client as Work Made for Hire immediately upon creation.',
      plainExplanation:
        'This transfers ownership before full payment and sweeps in personal side projects made on your own time—potentially conflicting with California Labor Code §2870 protections.',
      needsReview: false,
      politeMessage:
        'Hi! In Section 6, could we narrow IP transfer to deliverables created specifically for this project upon full payment, and carve out my independent side projects?',
      firmMessage:
        'Section 6 currently assigns IP before payment and covers unrelated off-duty work, which is overly broad under California standards. Please limit assignment strictly to paid project deliverables upon receipt of full payment.',
    },
    {
      id: 'clause-3',
      riskLevel: 'MEDIUM',
      clauseTitle: 'Net 60 Payment & Termination Without Kill Fee',
      originalText:
        'Section 4 (Fees & Termination): Invoices are payable Net 60 after final acceptance. Client may terminate for convenience at any time with no further obligation.',
      plainExplanation:
        'Waiting 60 days after open-ended acceptance—plus cancellation with no payment for work already completed—creates heavy cash-flow risk.',
      needsReview: false,
      politeMessage:
        'Hi! For Section 4, would Net 15 or Net 30 work, and could we confirm that any completed milestones would be billed if the project pauses or ends early?',
      firmMessage:
        'For Section 4, please specify a clear review window (e.g., 7 business days) with Net 30 payment, and add a prorated payment clause covering work completed prior to any termination for convenience.',
    },
  ],
};
