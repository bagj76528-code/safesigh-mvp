import { filterVerifiedLawIds } from '@/data/lawWhitelist';
import {
  isAnalysisStatus,
  isClauseBadge,
  isClauseConfidence,
  isReadabilityStatus,
  isUnreadableReason,
  type AnalysisMode,
  type ClauseBadge,
  type ClauseCheckCard,
  type ClauseConfidence,
  type ContractAnalysisResult,
  type OverallStatus,
  type ReadabilityStatus,
  type RiskCount,
  type UiLang,
  type UnreadableReason,
} from '@/types/contract';

const MAX_MULTI_IMAGES = 5;
const TARGET_MAX_CLAUSES = 5;
const SENIOR_MAX_CLAUSES = 3;
const HARD_MAX_NEED_CHECK_CLAUSES = 20;

const MAX_TITLE_CHARS = 300;
const MAX_SUMMARY_CHARS = 2_000;
const MAX_FIELD_CHARS = 4_000;

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * 금지 표현이 AI 출력에 섞여 들어올 경우를 대비한 2차 방어 정화 규칙.
 * 파생어(위법성, 불법행위, 무효화, 법률판단 등)까지 빈틈없이 정화해 금지 단어가 절대 남지 않도록 보장한다.
 */
const FORBIDDEN_COPY_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/독소\s*조항/g, '확인이 필요한 조항'],
  [/위험한/g, '확인이 필요한'],
  [/위험/g, '확인 필요'],
  [/(?:불법|위법)(?:행위|성|적|한)?/g, '법령 기준 확인 대상'],
  [/무효(?:입니다|일\s*수\s*있습니다|에\s*해당|화|인|적)?/g, '법령 기준과 다를 수 있음'],
  [/법률\s*판단/g, '법령 참고 확인'],
  [/3초\s*만/g, '서명 전에 한 번만'],
  [/\b(?:illegal|unlawful)\b/gi, 'worth checking against statutory standards'],
  [/\bvoid\b/gi, 'may conflict with statutory standards'],
  [/\btoxic\s+clauses?\b/gi, 'clauses worth checking'],
  [/\blegal\s+judgment\b/gi, 'statutory reference check'],
  [/\bdangerous\b/gi, 'worth checking carefully'],
];

function truncateSafely(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

/**
 * 제어 문자를 제거하고 과도한 줄바꿈·연속 공백을 정돈한다.
 */
function normalizePlainWhitespace(
  raw: string,
  maxChars = MAX_FIELD_CHARS,
  singleLine = false,
): string {
  const withoutControls = raw
    .replace(/\r\n?/g, '\n')
    .replace(CONTROL_CHARS_REGEX, '');

  const collapsed = singleLine
    ? withoutControls.replace(/\s+/g, ' ').trim()
    : withoutControls
        .split('\n')
        .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

  return truncateSafely(collapsed, maxChars);
}

function sanitizeOutputText(
  text: string,
  maxChars = MAX_FIELD_CHARS,
  singleLine = false,
): string {
  let cleaned = normalizePlainWhitespace(text, maxChars, singleLine);
  if (!cleaned) return '';

  for (const [pattern, replacement] of FORBIDDEN_COPY_REPLACEMENTS) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  return truncateSafely(cleaned.trim(), maxChars);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function computeOverallStatus(riskCount: RiskCount): OverallStatus {
  if (riskCount.high > 0) return 'DANGER';
  if (riskCount.medium > 0) return 'WARNING';
  return 'SAFE';
}

function deriveBadge(item: Record<string, unknown>): ClauseBadge {
  if (isClauseBadge(item.badge)) {
    return item.badge;
  }
  // 하위 호환: 혹시 riskLevel이 넘어온 경우 안전 변환
  if (item.riskLevel === 'HIGH') return '확인 필요';
  return '참고';
}

function deriveConfidence(
  rawConfidence: unknown,
  verifiedLawIds: readonly string[],
): ClauseConfidence {
  if (verifiedLawIds.length === 0) {
    // 화이트리스트 근거 조문이 0개이면 과신("높음") 차단
    return rawConfidence === '보통' ? '보통' : '직접 확인 필요';
  }
  if (isClauseConfidence(rawConfidence)) {
    return rawConfidence;
  }
  return '보통';
}

/**
 * 서버 후처리 강제 규칙:
 * 1. lawWhitelist에 없는 lawId는 무조건 제거한다.
 * 2. 매핑된 lawId가 0개여도 가짜 조문을 만들지 않고 빈 배열 []로 유지한다.
 * 3. 모든 카드를 5단 조항 확인 카드(ClauseCheckCard) 구조로 통일한다.
 * 4. 금지 표현을 2차 정화하고, overallStatus·riskCount·id는 서버가 직접 계산한다.
 */
export function validateAndNormalizeAnalysis(
  raw: unknown,
  mode: AnalysisMode = 'default',
  pageCount = 0,
  uiLang: UiLang = 'ko',
): ContractAnalysisResult | null {
  if (!isRecord(raw)) return null;

  let status = isAnalysisStatus(raw.status) ? raw.status : null;
  const rawReadability: ReadabilityStatus | undefined = isReadabilityStatus(
    raw.readability,
  )
    ? raw.readability
    : undefined;

  if (!status && rawReadability) {
    status =
      rawReadability === 'unreadable'
        ? 'UNREADABLE'
        : rawReadability === 'not_contract'
          ? 'NOT_A_CONTRACT'
          : 'OK';
  }
  if (!status) return null;

  if (rawReadability === 'unreadable') {
    status = 'UNREADABLE';
  } else if (rawReadability === 'not_contract') {
    status = 'NOT_A_CONTRACT';
  }

  const readability: ReadabilityStatus =
    rawReadability ??
    (status === 'UNREADABLE'
      ? 'unreadable'
      : status === 'NOT_A_CONTRACT'
        ? 'not_contract'
        : 'ok');

  const unreadableReason: UnreadableReason | undefined =
    status === 'UNREADABLE' && isUnreadableReason(raw.unreadableReason)
      ? raw.unreadableReason
      : undefined;

  const maxPageNum = pageCount > 0 ? pageCount : MAX_MULTI_IMAGES;
  const unreadablePages: number[] | undefined =
    status === 'UNREADABLE' && Array.isArray(raw.unreadablePages)
      ? Array.from(
          new Set(
            raw.unreadablePages.filter(
              (p): p is number =>
                typeof p === 'number' &&
                Number.isInteger(p) &&
                p >= 1 &&
                p <= maxPageNum,
            ),
          ),
        ).sort((a, b) => a - b)
      : undefined;

  const isEn = uiLang === 'en';
  const jurisdictionLabel = isEn
    ? 'South Korean Law Reference'
    : '대한민국 법령 참고 기준';

  const fallbackSummary =
    status === 'UNREADABLE'
      ? isEn
        ? 'The text was hard to read. Please take a clearer photo or paste the text directly.'
        : '글자를 읽기 어려웠어요. 더 선명하게 다시 촬영하거나 텍스트로 입력해 주세요.'
      : status === 'NOT_A_CONTRACT'
        ? isEn
          ? 'This does not look like a contract or terms document. Please check the content.'
          : '계약서나 약관으로 보이지 않아요. 문서 내용을 다시 확인해 주세요.'
        : isEn
          ? 'Key contract clauses have been summarized for reference. This is not legal advice.'
          : '계약서 주요 확인 항목을 정리했습니다. 참고용 정보이며 법률 자문이 아닙니다.';

  const sanitizedSummary =
    typeof raw.summary === 'string'
      ? sanitizeOutputText(raw.summary, MAX_SUMMARY_CHARS)
      : '';
  const summary = sanitizedSummary || fallbackSummary;

  if (status !== 'OK') {
    return {
      status,
      readability,
      ...(unreadablePages && unreadablePages.length > 0
        ? { unreadablePages }
        : {}),
      ...(unreadableReason ? { unreadableReason } : {}),
      overallStatus: 'WARNING',
      appliedJurisdiction: 'KR',
      appliedJurisdictionLabel: jurisdictionLabel,
      documentLanguage: uiLang,
      riskCount: { high: 0, medium: 0, low: 0 },
      summary,
      clauses: [],
    };
  }

  const rawClauses = Array.isArray(raw.clauses) ? raw.clauses : [];
  const parsedCards: Omit<ClauseCheckCard, 'id'>[] = [];

  for (const item of rawClauses) {
    if (!isRecord(item)) continue;

    const rawQuote =
      typeof item.quote === 'string' && item.quote.trim().length > 0
        ? item.quote
        : typeof item.originalText === 'string'
          ? item.originalText
          : '';
    const quote = rawQuote
      ? normalizePlainWhitespace(rawQuote, MAX_FIELD_CHARS)
      : '';

    const rawReason =
      typeof item.reasonPlain === 'string' && item.reasonPlain.trim().length > 0
        ? item.reasonPlain
        : typeof item.plainExplanation === 'string'
          ? item.plainExplanation
          : '';

    const reasonPlain = rawReason
      ? sanitizeOutputText(rawReason, MAX_FIELD_CHARS)
      : '';
    if (!quote || !reasonPlain) continue;

    // 화이트리스트에 없는 lawId는 무조건 제거
    const verifiedLawIds = filterVerifiedLawIds(item.lawIds);
    const badge = deriveBadge(item);
    const confidence = deriveConfidence(item.confidence, verifiedLawIds);

    const rawTitle =
      typeof item.clauseTitle === 'string' ? item.clauseTitle : '';
    const sanitizedTitle = rawTitle
      ? sanitizeOutputText(rawTitle, MAX_TITLE_CHARS, true)
      : '';
    const clauseTitle = sanitizedTitle || undefined;

    const rawQuestion =
      typeof item.questionScript === 'string' &&
      item.questionScript.trim().length > 0
        ? item.questionScript
        : typeof item.politeMessage === 'string'
          ? item.politeMessage
          : '';
    const questionScript =
      (rawQuestion
        ? sanitizeOutputText(rawQuestion, MAX_FIELD_CHARS)
        : '') ||
      (isEn
        ? 'Just to double-check, could you explain the specific criteria and how this clause applies?'
        : '확인 차 여쭙니다. 이 조항의 구체적인 기준과 적용 조건을 한 번 설명해 주실 수 있을까요?');

    const rawFirmQuestion =
      typeof item.firmQuestionScript === 'string' &&
      item.firmQuestionScript.trim().length > 0
        ? item.firmQuestionScript
        : typeof item.firmMessage === 'string'
          ? item.firmMessage
          : '';
    const sanitizedFirmQuestion = rawFirmQuestion
      ? sanitizeOutputText(rawFirmQuestion, MAX_FIELD_CHARS)
      : '';
    const firmQuestionScript = sanitizedFirmQuestion || undefined;

    const riskLevel = badge === '확인 필요' ? 'HIGH' : 'MEDIUM';

    parsedCards.push({
      badge,
      ...(clauseTitle ? { clauseTitle } : {}),
      quote,
      reasonPlain,
      lawIds: verifiedLawIds,
      confidence,
      questionScript,
      ...(firmQuestionScript ? { firmQuestionScript } : {}),
      riskLevel,
    });
  }

  const needCheckCards = parsedCards
    .filter((card) => card.badge === '확인 필요')
    .slice(0, HARD_MAX_NEED_CHECK_CLAUSES);
  const referenceCards = parsedCards.filter((card) => card.badge === '참고');

  const selectedRaw: Omit<ClauseCheckCard, 'id'>[] = [
    ...needCheckCards,
    ...referenceCards.slice(
      0,
      Math.max(0, TARGET_MAX_CLAUSES - needCheckCards.length),
    ),
  ];

  const selectedCards =
    mode === 'senior'
      ? selectedRaw.slice(0, SENIOR_MAX_CLAUSES)
      : selectedRaw;

  const finalCards: ClauseCheckCard[] = selectedCards.map((card, index) => ({
    id: `clause-${index + 1}`,
    ...card,
  }));

  const riskCount: RiskCount = { high: 0, medium: 0, low: 0 };
  for (const card of finalCards) {
    if (card.badge === '확인 필요') {
      riskCount.high += 1;
    } else {
      riskCount.medium += 1;
    }
  }

  return {
    status: 'OK',
    readability: 'ok',
    overallStatus: computeOverallStatus(riskCount),
    appliedJurisdiction: 'KR',
    appliedJurisdictionLabel: jurisdictionLabel,
    documentLanguage: uiLang,
    riskCount,
    summary,
    clauses: finalCards,
  };
}
