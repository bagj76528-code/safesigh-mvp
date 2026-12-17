export const CONTRACT_CATEGORIES = ['LABOR', 'LEASE', 'FREELANCE', 'GENERAL'] as const;
export type ContractCategory = (typeof CONTRACT_CATEGORIES)[number];

export const RISK_LEVELS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const OVERALL_STATUSES = ['DANGER', 'WARNING', 'SAFE'] as const;
export type OverallStatus = (typeof OVERALL_STATUSES)[number];

// OK: 정상 분석 / UNREADABLE: 사진이 흐리거나 글자를 읽을 수 없음 / NOT_A_CONTRACT: 계약서가 아님
export const ANALYSIS_STATUSES = ['OK', 'UNREADABLE', 'NOT_A_CONTRACT'] as const;
export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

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
  plainExplanation: string;
  /** true면 AI가 확신하기 어려워 사용자가 직접 확인해야 하는 조항 (UI에서 '확인 필요' 표시) */
  needsReview?: boolean;
  /** HIGH / MEDIUM 조항에만 생성됨. LOW(안전)에는 없음 */
  politeMessage?: string;
  firmMessage?: string;
}

/** Gemini가 반환하는 원본 구조 (id·개수·종합 상태는 모델이 아니라 서버가 계산) */
export interface ModelAnalysisOutput {
  status: AnalysisStatus;
  summary: string;
  clauses: Omit<AnalyzedClause, 'id'>[];
}

/** 프론트엔드가 받는 최종 응답 구조 */
export interface ContractAnalysisResult {
  status: AnalysisStatus; // 프론트는 가장 먼저 이 값을 확인할 것 (OK가 아니면 안내 화면)
  overallStatus: OverallStatus;
  riskCount: RiskCount;
  summary: string;
  clauses: AnalyzedClause[];
}

export interface AnalyzeRequest {
  /** 생략하면 서버에서 'LABOR'(근로·알바)로 처리 */
  category?: ContractCategory;
  contractText?: string;
  /** data URL 접두사(data:image/jpeg;base64, 또는 data:application/pdf;base64,)가 있어도 서버에서 제거함 */
  imageBase64?: string;
  imageMimeType?: SupportedFileMimeType;
}

export interface ApiErrorResponse {
  error: string;
}

// 방문자 '샘플 체험하기' 버튼용 목업 데이터
export const SAMPLE_ANALYSIS_RESULT: ContractAnalysisResult = {
  status: 'OK',
  overallStatus: 'DANGER',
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
