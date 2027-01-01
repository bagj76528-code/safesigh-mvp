import { NextResponse, type NextRequest } from 'next/server';
import type { Part } from '@google/genai';
import {
  AnalysisCoreError,
  buildTextAnalysisParts,
  extractUpstreamHttpStatus,
  isAbortOrTimeoutError,
  runGeminiContractAnalysis,
} from '@/lib/analyzeContractCore';
import {
  analyzeRateLimiter,
  extractClientIp,
  type RateLimitScope,
} from '@/lib/rateLimit';
import { isBuiltInMockSampleText } from '@/lib/mockSamples';
import {
  isAnalysisMode,
  isContractCategory,
  isSupportedFileMimeType,
  isSupportedImageMimeType,
  isUiLang,
  type AnalysisMode,
  type ApiErrorResponse,
  type ContractCategory,
  type SupportedFileMimeType,
  type SupportedImageMimeType,
  type UiLang,
} from '@/types/contract';

export const maxDuration = 60;
export const preferredRegion = ['icn1'];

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
const MAX_REQUEST_CONTENT_LENGTH = 10 * 1024 * 1024;

const DATA_URL_PREFIX_REGEX =
  /^data:((?:image\/[a-zA-Z0-9.+-]+)|application\/pdf);base64,/i;
const GENERIC_DATA_URL_HEADER_REGEX = /^data:/i;
const BASE64_PAYLOAD_REGEX = /^[A-Za-z0-9+/]+={0,2}$/;

interface RateLimitedErrorResponse extends ApiErrorResponse {
  errorCode: 'RATE_LIMITED';
  limitScope: RateLimitScope;
  retryAfterSec: number;
}

function buildRateLimitMessage(
  scope: RateLimitScope,
  dailyLimit: number,
  uiLang: UiLang = 'ko',
): string {
  if (uiLang === 'en') {
    if (scope === 'daily') {
      return `You have reached today's free demo limit (${dailyLimit} checks). Please try again tomorrow.`;
    }
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (scope === 'daily') {
    return `오늘 무료 체험 한도(${dailyLimit}회)를 모두 사용했습니다. 내일 다시 이용해 주세요.`;
  }
  return '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidCleanBase64(cleanBase64: string): boolean {
  if (!cleanBase64 || cleanBase64.length % 4 === 1) {
    return false;
  }
  return BASE64_PAYLOAD_REGEX.test(cleanBase64);
}

function estimateBase64Bytes(base64: string): number {
  const normalized = base64.replace(/\s+/g, '');
  const padding = normalized.endsWith('==')
    ? 2
    : normalized.endsWith('=')
      ? 1
      : 0;
  return Math.max(0, Math.floor((normalized.length * 3) / 4) - padding);
}

function errorResponse(
  message: string,
  status: number,
  headers?: HeadersInit,
): NextResponse<ApiErrorResponse> {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(request: NextRequest) {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const parsedLength = Number(contentLengthHeader);
    if (
      Number.isFinite(parsedLength) &&
      parsedLength > MAX_REQUEST_CONTENT_LENGTH
    ) {
      return errorResponse(
        '요청 데이터 용량이 너무 커요. 파일 크기를 줄이거나 장수를 줄여 다시 시도해 주세요.',
        413,
      );
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('잘못된 요청 형식입니다.', 400);
  }

  if (!isRecord(body)) {
    return errorResponse('요청 본문이 올바르지 않습니다.', 400);
  }

  if (body.mode !== undefined && !isAnalysisMode(body.mode)) {
    return errorResponse('지원하지 않는 분석 모드입니다.', 400);
  }
  const mode: AnalysisMode = isAnalysisMode(body.mode) ? body.mode : 'default';

  if (body.uiLang !== undefined && !isUiLang(body.uiLang)) {
    return errorResponse('Unsupported language setting.', 400);
  }
  const uiLang: UiLang = isUiLang(body.uiLang) ? body.uiLang : 'ko';
  const isEn = uiLang === 'en';

  const clientIp = extractClientIp(request.headers);
  const rateLimit = analyzeRateLimiter.check(clientIp);

  if (!rateLimit.allowed) {
    const limitScope: RateLimitScope = rateLimit.limitScope ?? 'minute';
    const payload: RateLimitedErrorResponse = {
      error: buildRateLimitMessage(limitScope, rateLimit.dailyLimit, uiLang),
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
      isEn
        ? 'Server AI configuration is incomplete. Please contact support.'
        : '서버 AI 설정이 완료되지 않았습니다. 관리자에게 문의해 주세요.',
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

  if (
    body.contractText !== undefined &&
    typeof body.contractText !== 'string'
  ) {
    return errorResponse('계약서 텍스트 형식이 올바르지 않습니다.', 400);
  }
  if (body.imageBase64 !== undefined && typeof body.imageBase64 !== 'string') {
    return errorResponse('업로드된 이미지 데이터 형식이 올바르지 않습니다.', 400);
  }
  if (body.fileBase64 !== undefined && typeof body.fileBase64 !== 'string') {
    return errorResponse('업로드된 파일 데이터 형식이 올바르지 않습니다.', 400);
  }
  if (
    body.imageMimeType !== undefined &&
    typeof body.imageMimeType !== 'string'
  ) {
    return errorResponse('파일 형식 정보가 올바르지 않습니다.', 400);
  }
  if (
    body.fileMimeType !== undefined &&
    typeof body.fileMimeType !== 'string'
  ) {
    return errorResponse('파일 형식 정보가 올바르지 않습니다.', 400);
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
      isEn
        ? 'Playn is currently in mock-contract demo mode. Personal contract uploads will open after paid API security verification. Please try one of the built-in mock contracts first.'
        : '현재는 모의 계약서 체험 전용 기간입니다. 개인 계약서 업로드는 유료 API 보안 등급 확인 후 열릴 예정이니, 먼저 제공된 모의 계약서로 체험해 보세요.',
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

      if (
        item.base64Data !== undefined &&
        typeof item.base64Data !== 'string'
      ) {
        return errorResponse('업로드된 사진 데이터 형식이 올바르지 않습니다.', 400);
      }
      if (item.dataUrl !== undefined && typeof item.dataUrl !== 'string') {
        return errorResponse('업로드된 사진 데이터 형식이 올바르지 않습니다.', 400);
      }
      if (item.mimeType !== undefined && typeof item.mimeType !== 'string') {
        return errorResponse('사진 파일 형식 정보가 올바르지 않습니다.', 400);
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
      } else if (GENERIC_DATA_URL_HEADER_REGEX.test(rawItemBase64)) {
        return errorResponse(
          'JPG, PNG, WEBP 형식의 사진 파일만 확인할 수 있습니다.',
          400,
        );
      }

      cleanBase64 = cleanBase64.replace(/\s+/g, '');
      if (!cleanBase64) {
        return errorResponse('비어 있는 사진 데이터가 포함되어 있습니다.', 400);
      }
      if (!isValidCleanBase64(cleanBase64)) {
        return errorResponse(
          '손상되었거나 올바르지 않은 사진 데이터입니다. 다시 선택해 주세요.',
          400,
        );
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
    } else if (GENERIC_DATA_URL_HEADER_REGEX.test(rawFileBase64)) {
      return errorResponse(
        '이미지(JPG/PNG/WEBP) 또는 PDF 파일만 확인할 수 있습니다.',
        400,
      );
    }

    cleanBase64 = cleanBase64.replace(/\s+/g, '');

    if (!cleanBase64) {
      return errorResponse('업로드된 파일 데이터가 비어 있습니다.', 400);
    }
    if (!isValidCleanBase64(cleanBase64)) {
      return errorResponse(
        '손상되었거나 올바르지 않은 파일 데이터입니다. 다시 업로드해 주세요.',
        400,
      );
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

    const built = buildTextAnalysisParts(rawText, category);
    hasRuleEngineHints = built.hasRuleEngineHints;
    isLongDocumentExcerpt = built.isLongDocumentExcerpt;

    console.info(
      '[Playn HybridRuleEngine]',
      JSON.stringify({
        category,
        mode: isLongDocumentExcerpt ? 'excerpt' : 'full',
        ...built.stats,
      }),
    );

    parts.push(...built.parts);
  }

  try {
    const { result } = await runGeminiContractAnalysis({
      apiKey,
      category,
      parts,
      mode,
      uiLang,
      hasRuleEngineHints,
      isLongDocumentExcerpt,
      imagePageCount,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof AnalysisCoreError) {
      console.error(`[Playn] AnalysisCoreError: ${error.code}`);
      return errorResponse(
        isEn
          ? 'Could not parse the AI response. Please try again.'
          : error.message,
        502,
      );
    }

    if (isAbortOrTimeoutError(error)) {
      console.warn('[Playn] Gemini API 요청 시간 초과 또는 중단');
      return errorResponse(
        isEn
          ? 'The check timed out. Please try again in a moment.'
          : '분석 시간이 초과되었어요. 잠시 후 다시 시도해 주세요.',
        504,
      );
    }

    const upstreamStatus = extractUpstreamHttpStatus(error);
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error(
      `[Playn] Gemini API 호출 실패 (type=${errorName}, status=${upstreamStatus ?? 'unknown'})`,
    );

    if (upstreamStatus === 429) {
      return errorResponse(
        isEn
          ? 'High demand right now. Please try again in a moment.'
          : '현재 요청이 몰려 있어요. 잠시 후 다시 시도해 주세요.',
        429,
      );
    }

    if (upstreamStatus === 503) {
      return errorResponse(
        isEn
          ? 'The AI service is temporarily busy. Please try again shortly.'
          : '현재 AI 서버가 일시적으로 혼잡해요. 잠시 후 다시 시도해 주세요.',
        502,
      );
    }

    return errorResponse(
      isEn
        ? 'An error occurred while checking the contract. Please try again.'
        : '계약서 정리 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
      502,
    );
  }
}
