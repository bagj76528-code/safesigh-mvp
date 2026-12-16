import { NextResponse, type NextRequest } from 'next/server';
import {
  OVERALL_STATUSES,
  isContractCategory,
  type ContractCategory,
  type OverallStatus,
} from '@/types/contract';

const ALLOWED_FEATURES = new Set([
  'PDF 저장',
  '수정 특약 생성',
  '다중 페이지 업로드',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;

// 간단한 인메모리 IP 레이트 리밋 (분당 10회)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_MAX_KEYS = 2_000;
const ipTimestamps = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (ipTimestamps.size > RATE_LIMIT_MAX_KEYS) {
    for (const [key, list] of ipTimestamps.entries()) {
      const active = list.filter((ts) => ts > windowStart);
      if (active.length === 0) ipTimestamps.delete(key);
      else ipTimestamps.set(key, active);
    }
  }

  const recent = (ipTimestamps.get(ip) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipTimestamps.set(ip, recent);
    return false;
  }

  recent.push(now);
  ipTimestamps.set(ip, recent);
  return true;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isOverallStatus(value: unknown): value is OverallStatus {
  return (
    typeof value === 'string' &&
    (OVERALL_STATUSES as readonly string[]).includes(value)
  );
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: '잘못된 요청 형식입니다.' },
      { status: 400 },
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { error: '요청 데이터가 올바르지 않습니다.' },
      { status: 400 },
    );
  }

  // 제휴 배너 클릭 측정 이벤트 처리
  if (body.eventType === 'AFFILIATE_CLICK') {
    const clickedCategory = isContractCategory(body.contractCategory)
      ? body.contractCategory
      : 'UNKNOWN';
    const clickedStatus = isOverallStatus(body.overallStatus)
      ? body.overallStatus
      : 'UNKNOWN';

    console.log('[METRIC_AFFILIATE_CLICK]', clickedCategory, clickedStatus);
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: '올바른 이메일 주소를 입력해 주세요.' },
      { status: 400 },
    );
  }

  let contractCategory: ContractCategory = 'LABOR';
  if (body.contractCategory !== undefined) {
    if (!isContractCategory(body.contractCategory)) {
      return NextResponse.json(
        { error: '지원하지 않는 계약 유형입니다.' },
        { status: 400 },
      );
    }
    contractCategory = body.contractCategory;
  }

  const rawFeatures = Array.isArray(body.selectedFeatures)
    ? body.selectedFeatures
    : [];
  const selectedFeatures = Array.from(
    new Set(
      rawFeatures.filter(
        (item): item is string =>
          typeof item === 'string' && ALLOWED_FEATURES.has(item),
      ),
    ),
  );

  const submittedAt = new Date().toISOString();

  // Vercel 서버 로그에 사전 신청 기록
  console.log(
    '[WAITLIST_SIGNUP]',
    JSON.stringify({
      email,
      selectedFeatures,
      contractCategory,
      submittedAt,
    }),
  );

  // 선택: FORMSPREE_ENDPOINT가 설정된 경우 알림 전송 (미설정/오류 시에도 200 OK 유지)
  const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT?.trim();
  if (formspreeEndpoint) {
    try {
      const formspreeRes = await fetch(formspreeEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email,
          selectedFeatures,
          contractCategory,
          source: 'SafeSign PRO Waitlist',
          submittedAt,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!formspreeRes.ok) {
        console.warn(
          `[WAITLIST_SIGNUP] Formspree 응답 오류 (status=${formspreeRes.status})`,
        );
      }
    } catch (error) {
      console.warn('[WAITLIST_SIGNUP] Formspree 전송 실패:', error);
    }
  }

  return NextResponse.json(
    {
      ok: true,
      message: '예약이 완료되었습니다! 오픈 소식을 가장 먼저 전해드릴게요.',
    },
    { status: 200 },
  );
}
