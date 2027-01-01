export const CONTRACT_CATEGORIES = ['LABOR', 'LEASE', 'FREELANCE', 'GENERAL'] as const;
export type ContractCategory = (typeof CONTRACT_CATEGORIES)[number];

export const RISK_LEVELS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const OVERALL_STATUSES = ['DANGER', 'WARNING', 'SAFE'] as const;
export type OverallStatus = (typeof OVERALL_STATUSES)[number];

// OK: 정상 분석 / UNREADABLE: 사진이 흐리거나 글자를 읽을 수 없음 / NOT_A_CONTRACT: 계약서가 아님
export const ANALYSIS_STATUSES = ['OK', 'UNREADABLE', 'NOT_A_CONTRACT'] as const;
export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

export const CLAUSE_BADGES = ['확인 필요', '참고'] as const;
export type ClauseBadge = (typeof CLAUSE_BADGES)[number];

export const CLAUSE_CONFIDENCES = ['높음', '보통', '직접 확인 필요'] as const;
export type ClauseConfidence = (typeof CLAUSE_CONFIDENCES)[number];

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

export const JURISDICTION_OPTIONS = ['KR'] as const;
export type JurisdictionOption = (typeof JURISDICTION_OPTIONS)[number];

export const APPLIED_JURISDICTION_CODES = ['KR'] as const;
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

export function isClauseBadge(value: unknown): value is ClauseBadge {
  return (
    typeof value === 'string' &&
    (CLAUSE_BADGES as readonly string[]).includes(value)
  );
}

export function isClauseConfidence(value: unknown): value is ClauseConfidence {
  return (
    typeof value === 'string' &&
    (CLAUSE_CONFIDENCES as readonly string[]).includes(value)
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

/**
 * Playn 5단 조항 확인 카드 표준 구조:
 * 1. quote (원문 발췌)
 * 2. reasonPlain (확인이 필요한 이유 — 쉬운 일상 한국어)
 * 3. lawIds (화이트리스트 검증 근거 조문 키)
 * 4. confidence (확신 정도)
 * 5. questionScript (물어볼 말 — "확인 차 여쭙니다..." 기본 톤)
 */
export interface ClauseCheckCard {
  id: string;
  badge: ClauseBadge; // "확인 필요" | "참고"
  quote: string; // 1. 계약서 원문 발췌
  reasonPlain: string; // 2. 확인이 필요한 이유 (쉬운 일상 한국어)
  lawIds: string[]; // 3. 근거 조문 키 (화이트리스트 매핑용)
  confidence: ClauseConfidence; // 4. 확신 정도
  questionScript: string; // 5. 물어볼 말 ("확인 차 여쭙니다..." 기본 톤)
  /** 카드 제목 (선택) */
  clauseTitle?: string;
  /** 우선순위 정렬·요약 집계용 내부 레벨 */
  riskLevel?: RiskLevel;
  /** 보조 확인 질문형(분명한 확인형) 초안 (선택) */
  firmQuestionScript?: string;
}

/** 하위 호환 별칭 */
export type AnalyzedClause = ClauseCheckCard;

/** 프론트엔드가 받는 최종 응답 구조 */
export interface ContractAnalysisResult {
  status: AnalysisStatus;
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
  clauses: ClauseCheckCard[];
}

export interface AnalyzeImageInput {
  base64Data: string;
  mimeType: SupportedImageMimeType;
}

export interface AnalyzeRequest {
  /** 생략하면 서버에서 'LABOR'(근로·알바)로 처리 */
  category?: ContractCategory;
  /** 분석 모드 ('default' | 'senior', 기본값 'default') */
  mode?: AnalysisMode;
  /** UI 및 출력 언어 ('ko' | 'en', 기본값 'ko') */
  uiLang?: UiLang;
  /** 모의 계약서 체험 요청 여부 */
  isMockSample?: boolean;
  contractText?: string;
  /** data URL 접두사가 있어도 서버에서 제거함 */
  imageBase64?: string;
  imageMimeType?: SupportedFileMimeType;
  /** 다중 이미지 분석용 배열 (최대 5장, 큰글씨·음성 모드 지원) */
  images?: AnalyzeImageInput[];
}

export interface ApiErrorResponse {
  error: string;
}

export const SAMPLE_ANALYSIS_RESULT: ContractAnalysisResult = {
  status: 'OK',
  readability: 'ok',
  overallStatus: 'DANGER',
  appliedJurisdiction: 'KR',
  appliedJurisdictionLabel: '대한민국 법령 참고 기준',
  documentLanguage: 'ko',
  riskCount: { high: 2, medium: 1, low: 0 },
  summary:
    '수습 기간 급여 비율, 지각 시 벌금 공제, 휴게시간 미기재 등 서명 전에 법령 기준과 실제 근무 조건을 확인해 볼 항목이 있습니다. 참고용 정보이며 법률 자문이 아닙니다.',
  clauses: [
    {
      id: 'clause-1',
      badge: '확인 필요',
      clauseTitle: '수습 기간 급여 감액 조건 확인',
      quote: '제3조(임금) 계약 기간 6개월 중 수습 3개월은 최저시급의 90%를 지급한다.',
      reasonPlain:
        '계약 기간이 1년보다 짧으면 수습 기간이라도 최저임금보다 적게 줄 수 없어요. 서명 전에 실제 시급이 올해 최저임금 이상인지 꼭 확인해 보세요.',
      lawIds: ['MWA_06', 'LSA_17'],
      confidence: '높음',
      questionScript:
        '사장님, 확인 차 여쭙니다. 계약 기간이 6개월인데 수습 3개월 동안 최저시급의 90%가 적용되는 부분이 맞는지 한 번 확인해 주실 수 있을까요?',
      riskLevel: 'HIGH',
    },
    {
      id: 'clause-2',
      badge: '확인 필요',
      clauseTitle: '지각 시 벌금 공제 문구 확인',
      quote: '제4조(근태) 지각 1회당 10,000원을 급여에서 차감한다.',
      reasonPlain:
        '지각이나 실수에 대해 미리 정한 금액을 벌금처럼 월급에서 떼는 조건은 법령 기준과 맞지 않을 수 있어요. 실제 일하지 않은 시간만 계산하는지 여쭤보는 게 좋아요.',
      lawIds: ['LSA_20', 'LSA_43'],
      confidence: '높음',
      questionScript:
        '사장님, 확인 차 여쭙니다. 지각 시 1만 원을 일괄 차감하는 문구가 실제로 적용되는지, 지각한 시간만큼만 계산하는 방식으로 조정할 수 있을지 여쭤봐도 될까요?',
      riskLevel: 'HIGH',
    },
    {
      id: 'clause-3',
      badge: '참고',
      clauseTitle: '휴게시간 기재 누락 확인',
      quote: '제2조(근무시간) 주 5일, 오후 2시부터 오후 8시까지 하루 6시간 근무한다. (휴게시간 미기재)',
      reasonPlain:
        '4시간 이상 일하면 일하는 도중에 30분 이상 자유롭게 쉬는 시간이 있어야 하고, 계약서에도 적혀 있어야 해요. 언제 어떻게 쉬는지 미리 물어보시는 게 좋아요.',
      lawIds: ['LSA_54', 'LSA_17'],
      confidence: '높음',
      questionScript:
        '사장님, 확인 차 여쭙니다. 하루 6시간 근무할 때 중간에 쉬는 휴게시간 30분은 몇 시쯤 주어지고, 계약서에도 함께 적어 주실 수 있을까요?',
      riskLevel: 'MEDIUM',
    },
  ],
};
