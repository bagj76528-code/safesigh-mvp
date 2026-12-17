/**
 * MVP 단계 IP 기반 인메모리 Rate Limiter
 *
 * 주의: Vercel 서버리스 콜드 스타트·멀티 인스턴스 환경에서는 인메모리 제한이
 * 엄격하게 공유되지 않으므로, 본격 트래픽 단계에서는 Upstash Redis 연동 권장.
 *
 * 추후 Upstash Redis로 교체할 때는 아래 `RateLimiter` 인터페이스 구현체만
 * 교체(예: createUpstashRateLimiter)하고 호출부(route.ts)는 그대로 유지하면 됩니다.
 */

export type RateLimitScope = 'minute' | 'daily';

export interface RateLimitResult {
  allowed: boolean;
  limitScope?: RateLimitScope;
  retryAfterSec: number;
  dailyLimit: number;
}

export interface RateLimiter {
  check(ip: string): RateLimitResult;
}

const MINUTE_WINDOW_MS = 60_000;
const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
const DEFAULT_MINUTE_MAX = 2;
const DEFAULT_DAILY_MAX = 5;
const SWEEP_INTERVAL_MS = 60_000;
const SWEEP_SIZE_THRESHOLD = 500;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function extractClientIp(headers: Headers): string {
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  return 'unknown';
}

export function createInMemoryRateLimiter(options?: {
  minuteMax?: number;
  dailyMax?: number;
}): RateLimiter {
  const store = new Map<string, number[]>();
  let lastSweepAt = Date.now();

  const cleanupExpiredKeys = (now: number) => {
    const dayCutoff = now - DAY_WINDOW_MS;
    for (const [key, timestamps] of store.entries()) {
      const active = timestamps.filter((ts) => ts > dayCutoff);
      if (active.length === 0) {
        store.delete(key);
      } else if (active.length !== timestamps.length) {
        store.set(key, active);
      }
    }
    lastSweepAt = now;
  };

  return {
    check(ip: string): RateLimitResult {
      const now = Date.now();
      const minuteMax = options?.minuteMax ?? DEFAULT_MINUTE_MAX;
      const dailyMax =
        options?.dailyMax ??
        parsePositiveInt(process.env.RATE_LIMIT_DAILY_MAX, DEFAULT_DAILY_MAX);

      // 메모리 누수 방지를 위해 만료(24시간 경과) IP 키 주기적 정리
      if (
        now - lastSweepAt >= SWEEP_INTERVAL_MS ||
        store.size > SWEEP_SIZE_THRESHOLD
      ) {
        cleanupExpiredKeys(now);
      }

      const dayCutoff = now - DAY_WINDOW_MS;
      const minuteCutoff = now - MINUTE_WINDOW_MS;

      const existing = store.get(ip) ?? [];
      const recentDay = existing.filter((ts) => ts > dayCutoff);

      if (recentDay.length >= dailyMax) {
        const oldestDayTs = recentDay[0] ?? now;
        const retryAfterSec = Math.max(
          1,
          Math.ceil((oldestDayTs + DAY_WINDOW_MS - now) / 1000),
        );
        store.set(ip, recentDay);
        return {
          allowed: false,
          limitScope: 'daily',
          retryAfterSec,
          dailyLimit: dailyMax,
        };
      }

      const recentMinute = recentDay.filter((ts) => ts > minuteCutoff);
      if (recentMinute.length >= minuteMax) {
        const oldestMinTs = recentMinute[0] ?? now;
        const retryAfterSec = Math.max(
          1,
          Math.ceil((oldestMinTs + MINUTE_WINDOW_MS - now) / 1000),
        );
        store.set(ip, recentDay);
        return {
          allowed: false,
          limitScope: 'minute',
          retryAfterSec,
          dailyLimit: dailyMax,
        };
      }

      recentDay.push(now);
      store.set(ip, recentDay);

      return {
        allowed: true,
        retryAfterSec: 0,
        dailyLimit: dailyMax,
      };
    },
  };
}

/**
 * 계약서 분석 API용 기본 레이트 리미터 인스턴스.
 * 추후 Upstash Redis 도입 시 이 export 구현체만 교체하면 됩니다.
 */
export const analyzeRateLimiter: RateLimiter = createInMemoryRateLimiter();
