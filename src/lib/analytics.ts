'use client';

import { track } from '@vercel/analytics';
import type { JurisdictionOption, UiLang } from '@/types/contract';
import type { PricingPlanId } from '@/components/safesign/pricingPlans';

export type AnalyticsInputType = 'sample' | 'text' | 'image' | 'pdf';
export type AnalyticsPlanKey = 'single' | 'pack3' | 'pro';
export type AnalyticsFeedbackLocation = 'result_banner' | 'footer';
export type AnalyticsLimitScope = 'minute' | 'daily';

export interface SafeSignAnalyticsEvents {
  analyze_started: {
    uiLang: UiLang;
    jurisdiction: JurisdictionOption;
    inputType: AnalyticsInputType;
  };
  analyze_completed: {
    uiLang: UiLang;
    detectedFramework: string;
    dangerCount: number;
    warningCount: number;
  };
  analyze_rate_limited: {
    uiLang: UiLang;
    limitScope: AnalyticsLimitScope;
  };
  pricing_modal_opened: {
    plan: AnalyticsPlanKey;
    uiLang: UiLang;
  };
  pricing_waitlist_submitted: {
    plan: AnalyticsPlanKey;
    uiLang: UiLang;
  };
  feedback_form_clicked: {
    location: AnalyticsFeedbackLocation;
    uiLang: UiLang;
  };
}

export function toAnalyticsPlanKey(planId: PricingPlanId): AnalyticsPlanKey {
  if (planId === 'single_2900') return 'single';
  if (planId === 'pro_sub_9900') return 'pro';
  return 'pack3';
}

/**
 * SafeSign 전환율·사용성 이벤트 계측 래퍼.
 * - 개인정보 보호 원칙: 계약서 원문, 파일명, 이메일, IP 등 PII는 절대 전달하지 않는다.
 * - 광고 차단기나 런타임 환경 이슈로 에러가 발생해도 앱 본 기능을 절대 중단시키지 않는다.
 * - 추후 GA4(window.gtag) 추가 시 이 함수 내부에 한 번만 연동하면 된다.
 */
export function trackEvent<K extends keyof SafeSignAnalyticsEvents>(
  name: K,
  props?: SafeSignAnalyticsEvents[K],
): void {
  if (typeof window === 'undefined') return;

  try {
    track(name, props);

    // TODO: GA4 도입 시 window.gtag('event', name, props) 호출을 여기에 추가
  } catch {
    // 광고 차단기 등으로 인한 계측 오류는 무시해 핵심 UX를 보호
  }
}
