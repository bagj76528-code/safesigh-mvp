import type { ContractCategory } from '@/types/contract';

export type PricingPlanId = 'single_2900' | 'pack3_6900' | 'pro_sub_9900';

export interface PricingPlan {
  id: PricingPlanId;
  billingType: 'credit' | 'subscription';
  name: string;
  shortLabel: string;
  price: string;
  unit: string;
  payloadValue: string;
  targetDescription: string;
  features: readonly string[];
}

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: 'single_2900',
    billingType: 'credit',
    name: '1건 정밀 패스',
    shortLabel: '1건 2,900원',
    price: '2,900원',
    unit: '1건',
    payloadValue: 'single_2900 (1건 정밀 패스 2,900원)',
    targetDescription: '당장 서명 앞둔 알바·원룸 계약서 1건',
    features: [
      '위험 조항 정밀 리포트 PDF 저장',
      '정중/단호 협의 메시지 전체 복사',
    ],
  },
  {
    id: 'pack3_6900',
    billingType: 'credit',
    name: '3건 묶음 패스',
    shortLabel: '3건 6,900원',
    price: '6,900원',
    unit: '3건 (유효기간 1년)',
    payloadValue: 'pack3_6900 (3건 묶음 패스 6,900원)',
    targetDescription: '수정본 재검토 · 여러 집/조건 비교용',
    features: [
      '정밀 패스 기능 3회 이용',
      '수정 전·후 계약서 변경점 대조(Diff)',
    ],
  },
  {
    id: 'pro_sub_9900',
    billingType: 'subscription',
    name: '월 구독 플랜',
    shortLabel: '월 구독 9,900원',
    price: '월 9,900원',
    unit: '월 30건',
    payloadValue: 'pro_sub_9900 (월 구독 플랜 9,900원)',
    targetDescription: '매달 계약서를 자주 검토하는 프리랜서·1인 사업자',
    features: [
      '월 30건 정밀 리포트 PDF 저장',
      '직종별 체크리스트 & 변경점 대조(Diff)',
    ],
  },
] as const;

export function getPricingPlanById(planId: PricingPlanId): PricingPlan {
  return (
    PRICING_PLANS.find((plan) => plan.id === planId) ?? PRICING_PLANS[1]
  );
}

export function getRecommendedPlanInfo(category: ContractCategory): {
  planId: PricingPlanId;
  badgeText: string;
} {
  if (category === 'FREELANCE') {
    return {
      planId: 'pro_sub_9900',
      badgeText: '프리랜서 추천',
    };
  }

  return {
    planId: 'pack3_6900',
    badgeText: '가장 많이 선택',
  };
}
