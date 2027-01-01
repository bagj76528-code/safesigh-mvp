import {
  GoogleGenAI,
  ThinkingLevel,
  type Part,
  type ThinkingConfig,
} from '@google/genai';
import { LAW_WHITELIST_MAP } from '@/data/lawWhitelist';
import {
  analysisResponseSchema,
  buildSystemInstruction,
} from '@/lib/gemini-config';
import {
  LONG_DOCUMENT_CHAR_THRESHOLD,
  formatRuleHintsForLlm,
  runRuleEngine,
} from '@/lib/ruleEngine';
import { validateAndNormalizeAnalysis } from '@/lib/validateAnalysis';
import type {
  AnalysisMode,
  ContractAnalysisResult,
  ContractCategory,
  UiLang,
} from '@/types/contract';

/**
 * Gemini 모델명 고정 설정 (지원 종료된 모델 사용 금지).
 * 프로덕션 배포 시 Google AI Studio / Vertex AI 유료 과금 프로젝트에서
 * GEMINI_MODEL 환경변수에 확정된 최신 안정 모델명을 명시 설정할 것.
 */
export const DEFAULT_GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
] as const;

export function getCandidateModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (!configured) return [...DEFAULT_GEMINI_MODELS];
  return [
    configured,
    ...DEFAULT_GEMINI_MODELS.filter((model) => model !== configured),
  ];
}

export function getThinkingConfig(model: string): ThinkingConfig {
  // Gemini 3.5+ 계열은 thinkingBudget 지정 시 400 오류가 발생하므로 thinkingLevel: LOW 사용
  if (/gemini-(?:3\.[5-9]|[4-9]\.)/i.test(model)) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  return { thinkingBudget: 512 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function extractUpstreamHttpStatus(error: unknown): number | null {
  if (!isRecord(error)) return null;
  if (
    typeof error.status === 'number' &&
    error.status >= 100 &&
    error.status <= 599
  ) {
    return error.status;
  }
  if (
    typeof error.code === 'number' &&
    error.code >= 100 &&
    error.code <= 599
  ) {
    return error.code;
  }
  return null;
}

export function isAbortOrTimeoutError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof Error) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      return true;
    }
    if (
      /aborted|timeout|timed out|ETIMEDOUT|ECONNRESET|UND_ERR_CONNECT_TIMEOUT/i.test(
        error.message,
      )
    ) {
      return true;
    }
  }
  if (isRecord(error)) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      return true;
    }
    if (error.code === 20 || error.code === 23) {
      return true;
    }
  }
  return false;
}

/**
 * 후처리 전 원본 응답에서 화이트리스트에 없는 lawId가 있었는지 점검한다 (QA 계측용).
 */
function collectRawUnverifiedLawIds(rawJson: unknown): string[] {
  if (!isRecord(rawJson) || !Array.isArray(rawJson.clauses)) return [];
  const invalid: string[] = [];
  for (const item of rawJson.clauses) {
    if (!isRecord(item) || !Array.isArray(item.lawIds)) continue;
    for (const id of item.lawIds) {
      if (typeof id !== 'string') continue;
      const trimmed = id.trim();
      if (trimmed && !LAW_WHITELIST_MAP.has(trimmed)) {
        invalid.push(trimmed);
      }
    }
  }
  return invalid;
}

export interface RunGeminiAnalysisParams {
  apiKey: string;
  category: ContractCategory;
  parts: Part[];
  mode?: AnalysisMode;
  uiLang?: UiLang;
  hasRuleEngineHints?: boolean;
  isLongDocumentExcerpt?: boolean;
  imagePageCount?: number;
}

export interface RunGeminiAnalysisOutput {
  result: ContractAnalysisResult;
  usedModel: string;
  rawUnverifiedLawIds: string[];
}

export class AnalysisCoreError extends Error {
  readonly code: 'EMPTY_RESPONSE' | 'INVALID_JSON' | 'SCHEMA_MISMATCH';

  constructor(
    code: 'EMPTY_RESPONSE' | 'INVALID_JSON' | 'SCHEMA_MISMATCH',
    message: string,
  ) {
    super(message);
    this.name = 'AnalysisCoreError';
    this.code = code;
  }
}

export const DEFAULT_GEMINI_TIMEOUT_MS = 25_000;

const CORE_RETRY_MAX = 1;

function sleepCore(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runGeminiContractAnalysis(
  params: RunGeminiAnalysisParams,
): Promise<RunGeminiAnalysisOutput> {
  const mode: AnalysisMode = params.mode ?? 'default';
  const uiLang: UiLang = params.uiLang === 'en' ? 'en' : 'ko';
  const imagePageCount = params.imagePageCount ?? 0;

  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const candidateModels = getCandidateModels();
  const systemInstruction = buildSystemInstruction(params.category, {
    mode,
    uiLang,
    hasRuleEngineHints: params.hasRuleEngineHints,
    isLongDocumentExcerpt: params.isLongDocumentExcerpt,
    pageCount: imagePageCount > 0 ? imagePageCount : undefined,
  });

  let responseText: string | undefined;
  let usedModel = candidateModels[0] ?? DEFAULT_GEMINI_MODELS[0];
  let lastError: unknown;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const model = candidateModels[i];
    for (let attempt = 0; attempt <= CORE_RETRY_MAX; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: params.parts }],
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
            temperature: 0.2,
            thinkingConfig: getThinkingConfig(model),
            abortSignal: AbortSignal.timeout(DEFAULT_GEMINI_TIMEOUT_MS),
          },
        });
        responseText = response.text?.trim();
        usedModel = model;
        lastError = undefined;
        break;
      } catch (err) {
        lastError = err;
        const status = extractUpstreamHttpStatus(err);
        const isTimeout = isAbortOrTimeoutError(err);

        if (isTimeout && attempt < CORE_RETRY_MAX) {
          console.warn(
            `[Playn] 모델 ${model} 요청 타임아웃/중단(${DEFAULT_GEMINI_TIMEOUT_MS}ms), 재시도합니다.`,
          );
          await sleepCore(1500);
          continue;
        }

        const isFallbackable = status === 503 || status === 404 || isTimeout;
        if (!isFallbackable || i === candidateModels.length - 1) {
          throw err;
        }
        console.warn(
          `[Playn] 모델 ${model} 호출 실패(status=${status ?? 'timeout'}), 다음 모델로 전환합니다.`,
        );
        break;
      }
    }

    if (!lastError && responseText) {
      break;
    }
  }

  if (lastError) {
    throw lastError;
  }

  if (!responseText) {
    throw new AnalysisCoreError(
      'EMPTY_RESPONSE',
      'AI로부터 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.',
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(responseText);
  } catch {
    throw new AnalysisCoreError(
      'INVALID_JSON',
      '정리 결과를 해석하는 중 오류가 발생했어요. 다시 시도해 주세요.',
    );
  }

  const rawUnverifiedLawIds = collectRawUnverifiedLawIds(parsedJson);
  const result = validateAndNormalizeAnalysis(
    parsedJson,
    mode,
    imagePageCount,
    uiLang,
  );
  if (!result) {
    throw new AnalysisCoreError(
      'SCHEMA_MISMATCH',
      '결과 형식이 올바르지 않아요. 다시 시도해 주세요.',
    );
  }

  return {
    result,
    usedModel,
    rawUnverifiedLawIds,
  };
}

export function buildTextAnalysisParts(
  rawText: string,
  category: ContractCategory,
): {
  parts: Part[];
  hasRuleEngineHints: boolean;
  isLongDocumentExcerpt: boolean;
  stats: {
    totalClauses: number;
    flaggedCount: number;
    originalLength: number;
    sentLength: number;
  };
} {
  const ruleResult = runRuleEngine(rawText, category);
  const ruleHintsText = formatRuleHintsForLlm(ruleResult);
  const isLongDocumentExcerpt = rawText.length > LONG_DOCUMENT_CHAR_THRESHOLD;

  const contractBodyForLlm = isLongDocumentExcerpt
    ? ruleResult.focusedExcerpt
    : rawText;

  const bodyHeader = isLongDocumentExcerpt
    ? `[긴 계약서 핵심 발췌본 시작 (원문 ${ruleResult.stats.originalLength}자 → 핵심 발췌 ${contractBodyForLlm.length}자)]`
    : '[계약서 본문 시작]';
  const bodyFooter = isLongDocumentExcerpt
    ? '[긴 계약서 핵심 발췌본 끝]'
    : '[계약서 본문 끝]';

  const parts: Part[] = [
    {
      text: `아래 1차 규칙 점검 결과와 계약서 내용을 시스템 규칙에 따라 검토하고 JSON 형식으로 정리해 주세요.\n\n${ruleHintsText}\n\n${bodyHeader}\n${contractBodyForLlm}\n${bodyFooter}`,
    },
  ];

  return {
    parts,
    hasRuleEngineHints: true,
    isLongDocumentExcerpt,
    stats: {
      totalClauses: ruleResult.stats.totalClauses,
      flaggedCount: ruleResult.stats.flaggedCount,
      originalLength: ruleResult.stats.originalLength,
      sentLength: contractBodyForLlm.length,
    },
  };
}

/**
 * QA 스크립트 및 서버 로직에서 텍스트 계약서를 프로덕션과 완전히 동일한 파이프라인으로 분석한다.
 */
export async function analyzeContractTextCore(params: {
  apiKey: string;
  category: ContractCategory;
  contractText: string;
  mode?: AnalysisMode;
  uiLang?: UiLang;
}): Promise<RunGeminiAnalysisOutput> {
  const built = buildTextAnalysisParts(params.contractText, params.category);
  return runGeminiContractAnalysis({
    apiKey: params.apiKey,
    category: params.category,
    parts: built.parts,
    mode: params.mode ?? 'default',
    uiLang: params.uiLang ?? 'ko',
    hasRuleEngineHints: built.hasRuleEngineHints,
    isLongDocumentExcerpt: built.isLongDocumentExcerpt,
    imagePageCount: 0,
  });
}
