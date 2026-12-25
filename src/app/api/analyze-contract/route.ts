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
import { validateAndNormalizeAnalysis } from '@/lib/validateAnalysis';
import { isBuiltInMockSampleText } from '@/lib/mockSamples';
import {
  isAnalysisMode,
  isContractCategory,
  isSupportedFileMimeType,
  isSupportedImageMimeType,
  type AnalysisMode,
  type ApiErrorResponse,
  type ContractCategory,
  type SupportedFileMimeType,
  type SupportedImageMimeType,
} from '@/types/contract';

export const maxDuration = 60;
export const preferredRegion = ['icn1'];

/**
 * Gemini 모델명 고정 설정 (지원 종료된 gemini-2.5-flash 사용 금지).
 * TODO_CONFIRM: 프로덕션 배포 전 Google AI Studio / Vertex AI 유료 과금 프로젝트에서
 * GEMINI_MODEL 환경변수에 확정된 최신 안정 모델명을 명시 설정할 것.
 */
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
  // Gemini 3.5+ 계열은 thinkingBudget 지정 시 400 오류가 발생하므로 thinkingLevel: LOW 사용
  if (/gemini-(?:3\.[5-9]|[4-9]\.)/i.test(model)) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  return { thinkingBudget: 512 };
}

/**
 * 무료 API 등급 보호 가드:
 * GEMINI_API_TIER=paid 또는 NEXT_PUBLIC_ALLOW_REAL_CONTRACT_UPLOAD=true 가 확인되기 전에는
 * 내장된 모의 계약서 체험 요청만 허용하고 실제 개인 문서 업로드를 서버 단에서 차단한다.
 */
function isRealContractUploadAllowed(): boolean {
  return (
    process.env.GEMINI_API_TIER?.trim().toLowerCase() === 'paid' ||
    process.env.NEXT_PUBLIC_ALLOW_REAL_CONTRACT_UPLOAD === 'true'
  );
}

const MAX_TEXT_LENGTH = 30_000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_MULTI_IMAGES = 5;
const MAX_PDF_BYTES = 3 * 1024 * 1024;

const DATA_URL_PREFIX_REGEX =
  /^data:((?:image\/[a-zA-Z0-9.+-]+)|application\/pdf);base64,/i;

interface RateLimitedErrorResponse extends ApiErrorResponse {
  errorCode: 'RATE_LIMITED';
  limitScope: RateLimitScope;
  retryAfterSec: number;
}

function buildRateLimitMessage(
  scope: RateLimitScope,
  dailyLimit: number,
): string {
  if (scope === 'daily') {
    return `오늘 무료 체험 한도(${dailyLimit}회)를 모두 사용했습니다. 내일 다시 이용해 주세요.`;
  }
  return '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.';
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

  const mode: AnalysisMode = isAnalysisMode(body.mode) ? body.mode : 'default';

  const clientIp = extractClientIp(request.headers);
  const rateLimit = analyzeRateLimiter.check(clientIp);

  if (!rateLimit.allowed) {
    const limitScope: RateLimitScope = rateLimit.limitScope ?? 'minute';
    const payload: RateLimitedErrorResponse = {
      error: buildRateLimitMessage(limitScope, rateLimit.dailyLimit),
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
    console.error('[Playn] GEMINI_API_KEY 환경 변수가 설정되지 않았습니다.');
    return errorResponse(
      '서버 AI 설정이 완료되지 않았습니다. 관리자에게 문의해 주세요.',
      500,
    );
  }

  let category: ContractCategory = 'LABOR';
  if (body.category !== undefined) {
    if (!isContractCategory(body.category)) {
      return errorResponse('지원하지 않는 계약 유형입니다.', 400);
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
    return errorResponse('확인할 계약서 사진을 1장 이상 올려 주세요.', 400);
  }

  if (rawImagesArray.length > MAX_MULTI_IMAGES) {
    return errorResponse(
      `계약서 사진은 한 번에 최대 ${MAX_MULTI_IMAGES}장까지 확인할 수 있어요.`,
      400,
    );
  }

  if (!rawText && !rawFileBase64 && rawImagesArray.length === 0) {
    return errorResponse(
      '확인할 계약서 텍스트, 사진 또는 PDF 파일을 입력해 주세요.',
      400,
    );
  }

  // 무료 과금 API 보호 가드: 유료 API 등급 확인 전에는 내장 모의 계약서 체험만 허용
  const realUploadAllowed = isRealContractUploadAllowed();
  const isVerifiedMockSample =
    !rawFileBase64 &&
    rawImagesArray.length === 0 &&
    isBuiltInMockSampleText(rawText);

  if (!realUploadAllowed && !isVerifiedMockSample) {
    return errorResponse(
      '현재는 모의 계약서 체험 전용 기간입니다. 개인 계약서 업로드는 유료 API 보안 등급 확인 후 열릴 예정이니, 먼저 제공된 모의 계약서로 체험해 보세요.',
      403,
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
          'JPG, PNG, WEBP 형식의 사진 파일만 확인할 수 있습니다.',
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
          ? `첨부된 총 ${imagePageCount}장(1~${imagePageCount}쪽)의 계약서 사진을 하나의 문서로 이어서 읽고, 페이지 간 이어지는 문장과 뒷장 특약·작은 글씨가 앞장 조건을 바꾸는지 교차 확인해 시스템 규칙에 따라 JSON 형식으로 정리해 주세요.`
          : '첨부된 계약서 사진(1쪽)을 꼼꼼히 읽고 시스템 규칙에 따라 JSON 형식으로 정리해 주세요.',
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
        '이미지(JPG/PNG/WEBP) 또는 PDF 파일만 확인할 수 있습니다.',
        400,
      );
    }

    const mimeType: SupportedFileMimeType = candidateMime;
    const estimatedBytes = estimateBase64Bytes(cleanBase64);

    if (mimeType === 'application/pdf' && estimatedBytes > MAX_PDF_BYTES) {
      return errorResponse(
        'PDF 파일은 3MB 이하만 확인할 수 있습니다. 용량이 크다면 텍스트를 복사해 붙여넣어 주세요.',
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
            ? '첨부된 계약서 PDF 문서를 읽고 시스템 규칙에 따라 JSON 형식으로 정리해 주세요.'
            : '첨부된 계약서 이미지를 읽고 시스템 규칙에 따라 JSON 형식으로 정리해 주세요.',
      },
    );
  } else {
    if (rawText.length > MAX_TEXT_LENGTH) {
      return errorResponse(
        `계약서 텍스트는 최대 ${MAX_TEXT_LENGTH.toLocaleString('ko-KR')}자까지 확인할 수 있어요.`,
        413,
      );
    }

    const ruleResult = runRuleEngine(rawText, category);
    const ruleHintsText = formatRuleHintsForLlm(ruleResult);
    hasRuleEngineHints = true;
    isLongDocumentExcerpt = rawText.length > LONG_DOCUMENT_CHAR_THRESHOLD;

    const contractBodyForLlm = isLongDocumentExcerpt
      ? ruleResult.focusedExcerpt
      : rawText;

    console.info(
      '[Playn HybridRuleEngine]',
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
      : '[계약서 본문 시작]';
    const bodyFooter = isLongDocumentExcerpt
      ? '[긴 계약서 핵심 발췌본 끝]'
      : '[계약서 본문 끝]';

    parts.push({
      text: `아래 1차 규칙 점검 결과와 계약서 내용을 시스템 규칙에 따라 검토하고 JSON 형식으로 정리해 주세요.\n\n${ruleHintsText}\n\n${bodyHeader}\n${contractBodyForLlm}\n${bodyFooter}`,
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const candidateModels = getCandidateModels();
    const systemInstruction = buildSystemInstruction(category, {
      mode,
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
          `[Playn] 모델 ${model} 호출 실패(status=${status}), 다음 모델로 전환합니다.`,
        );
      }
    }

    if (lastError) {
      throw lastError;
    }

    if (!responseText) {
      return errorResponse(
        'AI로부터 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.',
        502,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(responseText);
    } catch {
      console.error('[Playn] Gemini JSON 파싱 실패');
      return errorResponse(
        '정리 결과를 해석하는 중 오류가 발생했어요. 다시 시도해 주세요.',
        502,
      );
    }

    const result = validateAndNormalizeAnalysis(
      parsedJson,
      mode,
      imagePageCount,
    );
    if (!result) {
      console.error('[Playn] Gemini 응답 스키마 불일치');
      return errorResponse(
        '결과 형식이 올바르지 않아요. 다시 시도해 주세요.',
        502,
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const upstreamStatus = extractHttpStatus(error);
    console.error('[Playn] Gemini API 호출 실패:', error);

    if (upstreamStatus === 429) {
      return errorResponse(
        '현재 요청이 몰려 있어요. 잠시 후 다시 시도해 주세요.',
        429,
      );
    }

    if (upstreamStatus === 503) {
      return errorResponse(
        '현재 AI 서버가 일시적으로 혼잡해요. 잠시 후 다시 시도해 주세요.',
        502,
      );
    }

    return errorResponse(
      '계약서 정리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
      502,
    );
  }
}
