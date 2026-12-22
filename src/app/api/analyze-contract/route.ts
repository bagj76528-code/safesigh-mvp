import { NextResponse, type NextRequest } from 'next/server';
import {
  GoogleGenAI,
  ThinkingLevel,
  type Part,
  type ThinkingConfig,
} from '@google/genai';
import {
  analysisResponseSchema,
  buildSystemInstruction,
} from '@/lib/gemini-config';
import {
  analyzeRateLimiter,
  extractClientIp,
  type RateLimitScope,
} from '@/lib/rateLimit';
import {
  LONG_DOCUMENT_CHAR_THRESHOLD,
  formatRuleHintsForLlm,
  runRuleEngine,
} from '@/lib/ruleEngine';
import {
  isAnalysisMode,
  isAnalysisStatus,
  isAppliedJurisdictionCode,
  isContractCategory,
  isJurisdictionOption,
  isReadabilityStatus,
  isRiskLevel,
  isSupportedFileMimeType,
  isSupportedImageMimeType,
  isUiLang,
  isUnreadableReason,
  type AnalysisMode,
  type AnalyzedClause,
  type ApiErrorResponse,
  type ContractAnalysisResult,
  type ContractCategory,
  type JurisdictionOption,
  type OverallStatus,
  type ReadabilityStatus,
  type RiskCount,
  type SupportedFileMimeType,
  type SupportedImageMimeType,
  type UiLang,
  type UnreadableReason,
} from '@/types/contract';

export const maxDuration = 60;
export const preferredRegion = ['icn1'];

// 응답 속도·정확도 균형 Flash 모델 순서 (3.1-flash-lite는 thinkingBudget: 512로 빠른 검산 수행)
const DEFAULT_GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
] as const;

function getCandidateModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (!configured) return [...DEFAULT_GEMINI_MODELS];
  return [
    configured,
    ...DEFAULT_GEMINI_MODELS.filter((model) => model !== configured),
  ];
}

function getThinkingConfig(model: string): ThinkingConfig {
  // Gemini 3.5+ 계열은 thinkingBudget 지정 시 400 오류가 발생하므로 균형 잡힌 thinkingLevel: LOW 사용
  if (/gemini-(?:3\.[5-9]|[4-9]\.)/i.test(model)) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  // 복합 조건(초단시간 보험, 소액 월세 특약, 중복 제거) 검산 여유를 확보하는 절충 추론 예산
  return { thinkingBudget: 512 };
}

const MAX_TEXT_LENGTH = 30_000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // Vercel 4.5MB 요청 제한 고려
const MAX_MULTI_IMAGES = 5;
const MAX_PDF_BYTES = 3 * 1024 * 1024; // PDF 원본 3MB 제한 (base64 인코딩 시 약 4MB)
const TARGET_MAX_CLAUSES = 5;
const SENIOR_MAX_CLAUSES = 3;
const HARD_MAX_DANGER_CLAUSES = 20;

const DATA_URL_PREFIX_REGEX =
  /^data:((?:image\/[a-zA-Z0-9.+-]+)|application\/pdf);base64,/i;

interface RateLimitedErrorResponse extends ApiErrorResponse {
  errorCode: 'RATE_LIMITED';
  limitScope: RateLimitScope;
  retryAfterSec: number;
}

function buildRateLimitMessage(
  scope: RateLimitScope,
  uiLang: UiLang,
  dailyLimit: number,
): string {
  if (scope === 'daily') {
    return uiLang === 'en'
      ? `You've reached today's free analysis limit (${dailyLimit}/day). Please try again tomorrow.`
      : `오늘 무료 분석 한도(${dailyLimit}회)를 모두 사용했습니다. 내일 다시 이용해 주세요.`;
  }

  return uiLang === 'en'
    ? 'Too many requests. Please wait a moment and try again.'
    : '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function estimateBase64Bytes(base64: string): number {
  const normalized = base64.replace(/\s+/g, '');
  const padding = normalized.endsWith('==')
    ? 2
    : normalized.endsWith('=')
      ? 1
      : 0;
  return Math.floor((normalized.length * 3) / 4) - padding;
}

function errorResponse(
  message: string,
  status: number,
  headers?: HeadersInit,
): NextResponse<ApiErrorResponse> {
  return NextResponse.json({ error: message }, { status, headers });
}

function computeOverallStatus(riskCount: RiskCount): OverallStatus {
  if (riskCount.high > 0) return 'DANGER';
  if (riskCount.medium > 0) return 'WARNING';
  return 'SAFE';
}

function normalizeModelOutput(
  raw: unknown,
  uiLang: UiLang,
  mode: AnalysisMode = 'default',
  pageCount = 0,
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

  // readability와 status 일관성 정규화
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
            raw.unreadablePages
              .filter(
                (p): p is number =>
                  typeof p === 'number' &&
                  Number.isInteger(p) &&
                  p >= 1 &&
                  p <= maxPageNum,
              ),
          ),
        ).sort((a, b) => a - b)
      : undefined;

  const appliedJurisdiction = isAppliedJurisdictionCode(raw.appliedJurisdiction)
    ? raw.appliedJurisdiction
    : undefined;
  const appliedJurisdictionLabel =
    typeof raw.appliedJurisdictionLabel === 'string' &&
    raw.appliedJurisdictionLabel.trim().length > 0
      ? raw.appliedJurisdictionLabel.trim()
      : undefined;
  const documentLanguage =
    typeof raw.documentLanguage === 'string' &&
    raw.documentLanguage.trim().length > 0
      ? raw.documentLanguage.trim().toLowerCase()
      : undefined;

  const fallbackSummary =
    uiLang === 'en'
      ? status === 'UNREADABLE'
        ? 'We could not read the text clearly. Please retake a sharper photo or paste the text directly.'
        : status === 'NOT_A_CONTRACT'
          ? 'This does not appear to be a contract or terms of service. Please check the document and try again.'
          : 'Key clauses in the contract have been reviewed.'
      : status === 'UNREADABLE'
        ? '글자를 읽기 어려웠어요. 더 선명하게 다시 촬영하거나 텍스트로 붙여넣어 주세요.'
        : status === 'NOT_A_CONTRACT'
          ? '계약서나 약관으로 보이지 않아요. 계약서 내용을 다시 확인해 주세요.'
          : '계약서 주요 조항을 검토했습니다.';

  const summary =
    typeof raw.summary === 'string' && raw.summary.trim().length > 0
      ? raw.summary.trim()
      : fallbackSummary;

  if (status !== 'OK') {
    return {
      status,
      readability,
      ...(unreadablePages && unreadablePages.length > 0
        ? { unreadablePages }
        : {}),
      ...(unreadableReason ? { unreadableReason } : {}),
      overallStatus: 'WARNING',
      appliedJurisdiction,
      appliedJurisdictionLabel,
      documentLanguage,
      riskCount: { high: 0, medium: 0, low: 0 },
      summary,
      clauses: [],
    };
  }

  const rawClauses = Array.isArray(raw.clauses) ? raw.clauses : [];

  const parsedClauses: Omit<AnalyzedClause, 'id'>[] = [];

  for (const item of rawClauses) {
    if (!isRecord(item)) continue;
    if (!isRiskLevel(item.riskLevel)) continue;

    const clauseTitle =
      typeof item.clauseTitle === 'string' ? item.clauseTitle.trim() : '';
    const originalText =
      typeof item.originalText === 'string' ? item.originalText.trim() : '';
    const plainExplanation =
      typeof item.plainExplanation === 'string'
        ? item.plainExplanation.trim()
        : '';

    if (!clauseTitle || !originalText || !plainExplanation) continue;

    const clause: Omit<AnalyzedClause, 'id'> = {
      riskLevel: item.riskLevel,
      clauseTitle,
      originalText,
      plainExplanation,
      needsReview: item.needsReview === true,
    };

    const translatedOriginal =
      typeof item.translatedOriginalText === 'string'
        ? item.translatedOriginalText.trim()
        : '';
    if (translatedOriginal && translatedOriginal !== originalText) {
      clause.translatedOriginalText = translatedOriginal;
    }

    // HIGH / MEDIUM 조항에만 수정 요청 메시지 포함 (LOW는 생략)
    if (item.riskLevel !== 'LOW') {
      const polite =
        typeof item.politeMessage === 'string' ? item.politeMessage.trim() : '';
      const firm =
        typeof item.firmMessage === 'string' ? item.firmMessage.trim() : '';
      const politeTr =
        typeof item.politeMessageTranslation === 'string'
          ? item.politeMessageTranslation.trim()
          : '';
      const firmTr =
        typeof item.firmMessageTranslation === 'string'
          ? item.firmMessageTranslation.trim()
          : '';

      if (polite) {
        clause.politeMessage = polite;
        if (politeTr && politeTr !== polite) {
          clause.politeMessageTranslation = politeTr;
        }
      }
      if (firm) {
        clause.firmMessage = firm;
        if (firmTr && firmTr !== firm) {
          clause.firmMessageTranslation = firmTr;
        }
      }
    }

    parsedClauses.push(clause);
  }

  // 위험도별 분류 (기존 순서 유지)
  // - DANGER(HIGH)는 개수 제한 때문에 절대 누락하지 않고 모두 유지
  // - WARNING(MEDIUM)은 전체가 가급적 5개 이내가 되도록 남은 슬롯만큼 압축 유지
  // - DANGER/WARNING이 1건 이상 있으면 SAFE(LOW) 생략, 완전히 안전할 때만 SAFE(LOW) 1건 반환
  const highClauses = parsedClauses
    .filter((clause) => clause.riskLevel === 'HIGH')
    .slice(0, HARD_MAX_DANGER_CLAUSES);
  const mediumClauses = parsedClauses.filter(
    (clause) => clause.riskLevel === 'MEDIUM',
  );
  const lowClauses = parsedClauses.filter(
    (clause) => clause.riskLevel === 'LOW',
  );

  const selectedClausesRaw: Omit<AnalyzedClause, 'id'>[] =
    highClauses.length > 0 || mediumClauses.length > 0
      ? [
          ...highClauses,
          ...mediumClauses.slice(
            0,
            Math.max(0, TARGET_MAX_CLAUSES - highClauses.length),
          ),
        ]
      : lowClauses.slice(0, 1);

  const selectedClauses =
    mode === 'senior'
      ? selectedClausesRaw.slice(0, SENIOR_MAX_CLAUSES)
      : selectedClausesRaw;

  const sortedClauses: AnalyzedClause[] = selectedClauses.map((clause, idx) => ({
    id: `clause-${idx + 1}`,
    ...clause,
  }));

  const riskCount: RiskCount = { high: 0, medium: 0, low: 0 };
  for (const clause of sortedClauses) {
    if (clause.riskLevel === 'HIGH') riskCount.high += 1;
    else if (clause.riskLevel === 'MEDIUM') riskCount.medium += 1;
    else riskCount.low += 1;
  }

  return {
    status: 'OK',
    readability: 'ok',
    overallStatus: computeOverallStatus(riskCount),
    appliedJurisdiction,
    appliedJurisdictionLabel,
    documentLanguage,
    riskCount,
    summary,
    clauses: sortedClauses,
  };
}

function extractHttpStatus(error: unknown): number | null {
  if (!isRecord(error)) return null;
  if (typeof error.status === 'number') return error.status;
  if (typeof error.code === 'number') return error.code;
  return null;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('잘못된 요청 형식입니다.', 400);
  }

  if (!isRecord(body)) {
    return errorResponse('요청 본문이 올바르지 않습니다.', 400);
  }

  const uiLang: UiLang = isUiLang(body.uiLang) ? body.uiLang : 'ko';
  const mode: AnalysisMode = isAnalysisMode(body.mode) ? body.mode : 'default';

  // Gemini API 호출 전 IP 기반 분당(2회)·일일(기본 5회) 호출 제한 검사
  const clientIp = extractClientIp(request.headers);
  const rateLimit = analyzeRateLimiter.check(clientIp);

  if (!rateLimit.allowed) {
    const limitScope: RateLimitScope = rateLimit.limitScope ?? 'minute';
    const payload: RateLimitedErrorResponse = {
      error: buildRateLimitMessage(limitScope, uiLang, rateLimit.dailyLimit),
      errorCode: 'RATE_LIMITED',
      limitScope,
      retryAfterSec: rateLimit.retryAfterSec,
    };

    return NextResponse.json(payload, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSec) },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error('[SafeSign] GEMINI_API_KEY 환경 변수가 설정되지 않았습니다.');
    return errorResponse(
      uiLang === 'en'
        ? 'Server AI configuration is incomplete. Please contact the administrator.'
        : '서버 AI 설정이 완료되지 않았습니다. GEMINI_API_KEY를 확인해 주세요.',
      500,
    );
  }

  let jurisdiction: JurisdictionOption = 'AUTO';
  if (body.jurisdiction !== undefined) {
    if (!isJurisdictionOption(body.jurisdiction)) {
      return errorResponse(
        uiLang === 'en'
          ? 'Unsupported legal framework option.'
          : '지원하지 않는 법률 기준입니다.',
        400,
      );
    }
    jurisdiction = body.jurisdiction;
  }

  let category: ContractCategory = 'LABOR';
  if (body.category !== undefined) {
    if (!isContractCategory(body.category)) {
      return errorResponse(
        uiLang === 'en'
          ? 'Unsupported contract category.'
          : '지원하지 않는 계약 유형입니다.',
        400,
      );
    }
    category = body.category;
  }

  const rawText =
    typeof body.contractText === 'string' ? body.contractText.trim() : '';
  const rawFileBase64 =
    typeof body.imageBase64 === 'string'
      ? body.imageBase64.trim()
      : typeof body.fileBase64 === 'string'
        ? body.fileBase64.trim()
        : '';
  const hasImagesField = body.images !== undefined;

  if (hasImagesField && !Array.isArray(body.images)) {
    return errorResponse('이미지 목록 형식이 올바르지 않습니다.', 400);
  }

  const rawImagesArray = Array.isArray(body.images) ? body.images : [];

  if (hasImagesField && rawImagesArray.length === 0) {
    return errorResponse('분석할 계약서 사진을 1장 이상 올려 주세요.', 400);
  }

  if (rawImagesArray.length > MAX_MULTI_IMAGES) {
    return errorResponse(
      `계약서 사진은 한 번에 최대 ${MAX_MULTI_IMAGES}장까지 확인할 수 있어요.`,
      400,
    );
  }

  if (!rawText && !rawFileBase64 && rawImagesArray.length === 0) {
    return errorResponse(
      '분석할 계약서 텍스트, 사진 또는 PDF 파일을 입력해 주세요.',
      400,
    );
  }

  const parts: Part[] = [];
  let hasRuleEngineHints = false;
  let isLongDocumentExcerpt = false;
  let imagePageCount = 0;

  if (rawImagesArray.length > 0) {
    let totalEstimatedBytes = 0;
    const normalizedImages: Array<{
      mimeType: SupportedImageMimeType;
      data: string;
    }> = [];

    for (let i = 0; i < rawImagesArray.length; i += 1) {
      const item = rawImagesArray[i];
      if (!isRecord(item)) {
        return errorResponse('업로드된 사진 데이터 형식이 올바르지 않습니다.', 400);
      }

      const rawItemBase64 =
        typeof item.base64Data === 'string'
          ? item.base64Data.trim()
          : typeof item.dataUrl === 'string'
            ? item.dataUrl.trim()
            : '';

      if (!rawItemBase64) {
        return errorResponse('비어 있는 사진 데이터가 포함되어 있습니다.', 400);
      }

      let detectedMime: string | undefined;
      let cleanBase64 = rawItemBase64;
      const prefixMatch = DATA_URL_PREFIX_REGEX.exec(rawItemBase64);
      if (prefixMatch) {
        detectedMime = prefixMatch[1]?.toLowerCase();
        cleanBase64 = rawItemBase64.slice(prefixMatch[0].length);
      }

      cleanBase64 = cleanBase64.replace(/\s+/g, '');
      if (!cleanBase64) {
        return errorResponse('비어 있는 사진 데이터가 포함되어 있습니다.', 400);
      }

      const rawMime =
        typeof item.mimeType === 'string'
          ? item.mimeType.trim().toLowerCase()
          : undefined;
      const candidateMime = rawMime ?? detectedMime ?? '';

      if (!isSupportedImageMimeType(candidateMime)) {
        return errorResponse(
          'JPG, PNG, WEBP 형식의 사진 파일만 분석할 수 있습니다.',
          400,
        );
      }

      totalEstimatedBytes += estimateBase64Bytes(cleanBase64);
      if (totalEstimatedBytes > MAX_IMAGE_BYTES) {
        return errorResponse(
          '사진 전체 용량이 너무 커요. 장수를 줄이거나 크기를 줄여 다시 시도해 주세요.',
          413,
        );
      }

      normalizedImages.push({
        mimeType: candidateMime,
        data: cleanBase64,
      });
    }

    imagePageCount = normalizedImages.length;

    normalizedImages.forEach((img, index) => {
      parts.push(
        { text: `[계약서 ${index + 1}쪽]` },
        {
          inlineData: {
            mimeType: img.mimeType,
            data: img.data,
          },
        },
      );
    });

    parts.push({
      text:
        imagePageCount > 1
          ? `첨부된 총 ${imagePageCount}장(1~${imagePageCount}쪽)의 계약서 사진을 하나의 문서로 이어서 꼼꼼히 읽고, 페이지 간 이어지는 문장과 뒷장 특약·작은 글씨가 앞장 조건을 바꾸는지 교차 확인해 시스템 규칙에 따라 JSON 형식으로 분석해 주세요. 흐리거나 잘려 읽을 수 없는 쪽이 있으면 추측하지 말고 unreadable과 해당 쪽 번호를 알려주세요.`
          : '첨부된 계약서 사진(1쪽)을 꼼꼼히 읽고 시스템 규칙에 따라 JSON 형식으로 분석해 주세요. 글자가 흐리거나 잘려 읽을 수 없으면 추측하지 말고 unreadable로 알려주세요.',
    });
  } else if (rawFileBase64) {
    let detectedMime: string | undefined;
    let cleanBase64 = rawFileBase64;

    const prefixMatch = DATA_URL_PREFIX_REGEX.exec(rawFileBase64);
    if (prefixMatch) {
      detectedMime = prefixMatch[1]?.toLowerCase();
      cleanBase64 = rawFileBase64.slice(prefixMatch[0].length);
    }

    cleanBase64 = cleanBase64.replace(/\s+/g, '');

    if (!cleanBase64) {
      return errorResponse('업로드된 파일 데이터가 비어 있습니다.', 400);
    }

    const rawMimeFromBody =
      typeof body.imageMimeType === 'string'
        ? body.imageMimeType.trim().toLowerCase()
        : typeof body.fileMimeType === 'string'
          ? body.fileMimeType.trim().toLowerCase()
          : undefined;

    const candidateMime = rawMimeFromBody ?? detectedMime ?? 'image/jpeg';

    if (!isSupportedFileMimeType(candidateMime)) {
      return errorResponse(
        '이미지(JPG/PNG/WEBP) 또는 PDF 파일만 분석할 수 있습니다.',
        400,
      );
    }

    const mimeType: SupportedFileMimeType = candidateMime;
    const estimatedBytes = estimateBase64Bytes(cleanBase64);

    if (mimeType === 'application/pdf' && estimatedBytes > MAX_PDF_BYTES) {
      return errorResponse(
        'PDF 파일은 3MB 이하만 분석할 수 있습니다. 용량이 크다면 텍스트를 복사해 붙여넣어 주세요.',
        413,
      );
    }

    if (mimeType !== 'application/pdf' && estimatedBytes > MAX_IMAGE_BYTES) {
      return errorResponse(
        '이미지 용량이 너무 커요. 사진 크기를 줄여서 다시 시도해 주세요.',
        413,
      );
    }

    if (mimeType !== 'application/pdf') {
      imagePageCount = 1;
    }

    parts.push(
      {
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      },
      {
        text:
          mimeType === 'application/pdf'
            ? '첨부된 계약서 PDF 문서(텍스트 및 스캔 페이지 포함)를 꼼꼼히 읽고 시스템 규칙에 따라 JSON 형식으로 분석해 주세요.'
            : '첨부된 계약서 이미지를 꼼꼼히 읽고 시스템 규칙에 따라 JSON 형식으로 분석해 주세요.',
      },
    );
  } else {
    if (rawText.length > MAX_TEXT_LENGTH) {
      return errorResponse(
        `계약서 텍스트는 최대 ${MAX_TEXT_LENGTH.toLocaleString('ko-KR')}자까지 분석할 수 있어요.`,
        413,
      );
    }

    // 1차 룰 엔진 실행 (토큰 절감 + 핵심 독소조항 사전 탐지)
    const ruleResult = runRuleEngine(rawText, category, uiLang);
    const ruleHintsText = formatRuleHintsForLlm(ruleResult);
    hasRuleEngineHints = true;
    isLongDocumentExcerpt = rawText.length > LONG_DOCUMENT_CHAR_THRESHOLD;

    const contractBodyForLlm = isLongDocumentExcerpt
      ? ruleResult.focusedExcerpt
      : rawText;

    console.info(
      '[SafeSign HybridRuleEngine]',
      JSON.stringify({
        category,
        mode: isLongDocumentExcerpt ? 'excerpt' : 'full',
        totalClauses: ruleResult.stats.totalClauses,
        flaggedCount: ruleResult.stats.flaggedCount,
        originalLength: ruleResult.stats.originalLength,
        sentLength: contractBodyForLlm.length,
      }),
    );

    const bodyHeader = isLongDocumentExcerpt
      ? `[긴 계약서 핵심 발췌본 시작 (원문 ${ruleResult.stats.originalLength}자 → 핵심 발췌 ${contractBodyForLlm.length}자)]`
      : '[계약서 원문 시작]';
    const bodyFooter = isLongDocumentExcerpt
      ? '[긴 계약서 핵심 발췌본 끝]'
      : '[계약서 원문 끝]';

    parts.push({
      text: `아래 1차 룰 엔진 사전 검사 결과와 계약서 내용을 시스템 규칙에 따라 정밀 검증하고 JSON 형식으로 분석해 주세요.\n\n${ruleHintsText}\n\n${bodyHeader}\n${contractBodyForLlm}\n${bodyFooter}`,
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const candidateModels = getCandidateModels();
    const systemInstruction = buildSystemInstruction(category, {
      uiLang,
      mode,
      jurisdiction,
      hasRuleEngineHints,
      isLongDocumentExcerpt,
      pageCount: imagePageCount > 0 ? imagePageCount : undefined,
    });

    let responseText: string | undefined;
    let lastError: unknown;

    for (let i = 0; i < candidateModels.length; i += 1) {
      const model = candidateModels[i];
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
            temperature: 0.2,
            thinkingConfig: getThinkingConfig(model),
          },
        });
        responseText = response.text?.trim();
        lastError = undefined;
        break;
      } catch (err) {
        lastError = err;
        const status = extractHttpStatus(err);
        const isFallbackable = status === 503 || status === 404;
        if (!isFallbackable || i === candidateModels.length - 1) {
          throw err;
        }
        console.warn(
          `[SafeSign] 모델 ${model} 호출 실패(status=${status}), 다음 모델로 전환합니다.`,
        );
      }
    }

    if (lastError) {
      throw lastError;
    }

    if (!responseText) {
      return errorResponse(
        'AI로부터 분석 결과를 받지 못했어요. 잠시 후 다시 시도해 주세요.',
        502,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(responseText);
    } catch {
      console.error('[SafeSign] Gemini JSON 파싱 실패');
      return errorResponse(
        'AI 분석 결과를 해석하는 중 오류가 발생했어요. 다시 시도해 주세요.',
        502,
      );
    }

    const result = normalizeModelOutput(
      parsedJson,
      uiLang,
      mode,
      imagePageCount,
    );
    if (!result) {
      console.error('[SafeSign] Gemini 응답 스키마 불일치');
      return errorResponse(
        uiLang === 'en'
          ? 'The AI returned an unexpected response format. Please try again.'
          : 'AI 분석 결과 형식이 올바르지 않아요. 다시 시도해 주세요.',
        502,
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const upstreamStatus = extractHttpStatus(error);
    console.error('[SafeSign] Gemini API 호출 실패:', error);

    if (upstreamStatus === 429) {
      return errorResponse(
        uiLang === 'en'
          ? 'AI analysis traffic is currently high. Please try again shortly.'
          : '현재 AI 분석 요청이 몰려 있어요. 잠시 후 다시 시도해 주세요.',
        429,
      );
    }

    if (upstreamStatus === 503) {
      return errorResponse(
        uiLang === 'en'
          ? 'The AI service is temporarily busy. Please try again in a moment.'
          : '현재 AI 서버가 일시적으로 혼잡해요. 잠시 후 다시 시도해 주세요.',
        502,
      );
    }

    return errorResponse(
      uiLang === 'en'
        ? 'An error occurred while analyzing your contract. Please try again shortly.'
        : 'AI 계약서 분석 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
      502,
    );
  }
}
