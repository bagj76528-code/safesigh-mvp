'use client';

import { track } from '@vercel/analytics';

/**
 * Playn 원문 미저장 5단계 이탈 계측 모듈.
 *
 * 절대 금지:
 * - 계약서 본문, 파일명, 원문 발췌(quote), 사용자 개인정보는 어떠한 로그·DB·콘솔에도
 *   저장하거나 전송하지 않는다.
 * - 아래 허용된 6개 메타데이터 키(event, session_id, mode, source, timestamp, duration_ms)만
 *   런타임 화이트리스트 정화를 거쳐 기록한다.
 *
 * Supabase 테이블 스키마 참고 (RLS insert-only):
 * ------------------------------------------------------------
 * create table if not exists public.funnel_events (
 *   id bigint generated always as identity primary key,
 *   event text not null check (event in (
 *     'funnel_visit',
 *     'funnel_sample_select',
 *     'funnel_input_ready',
 *     'funnel_analyze_complete',
 *     'funnel_script_copy',
 *     'funnel_interest_click'
 *   )),
 *   session_id text not null,
 *   mode text not null check (mode in ('standard', 'senior')),
 *   source text not null check (source in ('mock', 'upload')),
 *   duration_ms integer,
 *   created_at timestamptz not null default now()
 * );
 * alter table public.funnel_events enable row level security;
 * create policy "anon_insert_only_funnel_events"
 *   on public.funnel_events for insert to anon with check (true);
 * ------------------------------------------------------------
 */

export const FUNNEL_EVENTS = [
  'funnel_visit',
  'funnel_sample_select',
  'funnel_input_ready',
  'funnel_analyze_complete',
  'funnel_script_copy',
  'funnel_interest_click',
] as const;

export type FunnelEventName = (typeof FUNNEL_EVENTS)[number];
export type FunnelMode = 'standard' | 'senior';
export type FunnelSource = 'mock' | 'upload';

export interface FunnelEventRecord {
  event: FunnelEventName;
  session_id: string;
  mode: FunnelMode;
  source: FunnelSource;
  timestamp: string;
  duration_ms?: number;
}

export interface TrackFunnelInput {
  mode: FunnelMode;
  source: FunnelSource;
  /** funnel_analyze_complete 에서만 사용하는 소요 시간(ms) */
  duration_ms?: number;
}

export interface FunnelAnalyticsAdapter {
  readonly name: 'supabase' | 'local';
  send: (record: FunnelEventRecord) => void;
}

const SESSION_ID_STORAGE_KEY = 'playn_anon_session_id';
const LOCAL_BUFFER_STORAGE_KEY = 'playn_funnel_buffer_v1';
const INTEREST_CLICKED_STORAGE_KEY = 'playn_interest_clicked_v1';
const INTEREST_CLICKED_EVENT = 'playn-interest-clicked';
const MAX_LOCAL_BUFFER_SIZE = 50;

function generateAnonymousSessionId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getAnonymousSessionId(): string {
  if (typeof window === 'undefined') return 'ssr-anon';
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = generateAnonymousSessionId();
    window.sessionStorage.setItem(SESSION_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateAnonymousSessionId();
  }
}

/**
 * 런타임 화이트리스트 정화: 허용된 6개 메타 키 외의 어떠한 값도 통과시키지 않는다.
 */
function sanitizeFunnelRecord(
  event: FunnelEventName,
  input: TrackFunnelInput,
): FunnelEventRecord {
  const mode: FunnelMode = input.mode === 'senior' ? 'senior' : 'standard';
  const source: FunnelSource = input.source === 'upload' ? 'upload' : 'mock';
  const timestamp = new Date().toISOString();
  const session_id = getAnonymousSessionId();

  const record: FunnelEventRecord = {
    event,
    session_id,
    mode,
    source,
    timestamp,
  };

  if (
    event === 'funnel_analyze_complete' &&
    typeof input.duration_ms === 'number' &&
    Number.isFinite(input.duration_ms) &&
    input.duration_ms >= 0
  ) {
    record.duration_ms = Math.round(input.duration_ms);
  }

  return record;
}

function createSupabaseAdapter(
  supabaseUrl: string,
  supabaseAnonKey: string,
): FunnelAnalyticsAdapter {
  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/funnel_events`;

  return {
    name: 'supabase',
    send(record: FunnelEventRecord) {
      const payload = {
        event: record.event,
        session_id: record.session_id,
        mode: record.mode,
        source: record.source,
        created_at: record.timestamp,
        ...(record.duration_ms !== undefined
          ? { duration_ms: record.duration_ms }
          : {}),
      };

      try {
        void fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {
          // 계측 네트워크 실패는 핵심 UX에 영향을 주지 않도록 조용히 무시
        });
      } catch {
        // ignore
      }
    },
  };
}

function createLocalConsoleAdapter(): FunnelAnalyticsAdapter {
  return {
    name: 'local',
    send(record: FunnelEventRecord) {
      try {
        const raw = window.sessionStorage.getItem(LOCAL_BUFFER_STORAGE_KEY);
        const existing: FunnelEventRecord[] = raw ? JSON.parse(raw) : [];
        const next = [...existing.slice(-(MAX_LOCAL_BUFFER_SIZE - 1)), record];
        window.sessionStorage.setItem(
          LOCAL_BUFFER_STORAGE_KEY,
          JSON.stringify(next),
        );
      } catch {
        // private browsing 등 무시
      }

      if (process.env.NODE_ENV !== 'production') {
        console.info('[Playn Funnel]', record);
      }
    },
  };
}

let cachedAdapter: FunnelAnalyticsAdapter | null = null;

function resolveFunnelAdapter(): FunnelAnalyticsAdapter {
  if (cachedAdapter) return cachedAdapter;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    cachedAdapter = createSupabaseAdapter(supabaseUrl, supabaseAnonKey);
  } else {
    cachedAdapter = createLocalConsoleAdapter();
  }

  return cachedAdapter;
}

/**
 * 5단계 퍼널 이벤트 기록 진입점.
 * 원문·파일명·quote·PII 전달을 타입과 런타임 이중으로 차단한다.
 */
export function trackFunnelEvent(
  event: FunnelEventName,
  input: TrackFunnelInput,
): void {
  if (typeof window === 'undefined') return;

  const record = sanitizeFunnelRecord(event, input);

  // 1. 주 저장소 어댑터 (Supabase RLS insert-only 또는 로컬/콘솔 어댑터)
  try {
    resolveFunnelAdapter().send(record);
  } catch {
    // ignore
  }

  // 2. Vercel Analytics 보조 집계 (메타 키만 전달)
  try {
    track(record.event, {
      mode: record.mode,
      source: record.source,
      ...(record.duration_ms !== undefined
        ? { duration_ms: record.duration_ms }
        : {}),
    });
  } catch {
    // ignore
  }
}

export type AnalyticsFeedbackLocation =
  | 'result_banner'
  | 'footer'
  | 'header_en'
  | 'result_banner_en'
  | 'footer_en'
  | 'senior_result_en';
export type AnalyticsLimitScope = 'minute' | 'daily';

export function trackFeedbackClick(location: AnalyticsFeedbackLocation): void {
  if (typeof window === 'undefined') return;
  try {
    track('feedback_form_clicked', { location });
  } catch {
    // ignore
  }
}

export function trackRateLimited(limitScope: AnalyticsLimitScope): void {
  if (typeof window === 'undefined') return;
  try {
    track('analyze_rate_limited', { limitScope });
  } catch {
    // ignore
  }
}

export function subscribeInterestClicked(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(INTEREST_CLICKED_EVENT, callback);
  return () => {
    window.removeEventListener(INTEREST_CLICKED_EVENT, callback);
  };
}

export function hasSessionInterestClicked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(INTEREST_CLICKED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * 결제·이메일 수집 없이 순수 클릭 수요만 세션당 1회 기록한다.
 * 페이로드는 session_id, mode, source, timestamp 메타 키만 포함한다(원문·PII 절대 금지).
 */
export function recordInterestClick(input: {
  mode: FunnelMode;
  source: FunnelSource;
}): boolean {
  if (typeof window === 'undefined') return false;
  if (hasSessionInterestClicked()) {
    return false;
  }

  try {
    window.sessionStorage.setItem(INTEREST_CLICKED_STORAGE_KEY, '1');
  } catch {
    // private browsing 등 무시
  }

  trackFunnelEvent('funnel_interest_click', {
    mode: input.mode,
    source: input.source,
  });

  window.dispatchEvent(new Event(INTEREST_CLICKED_EVENT));
  return true;
}
