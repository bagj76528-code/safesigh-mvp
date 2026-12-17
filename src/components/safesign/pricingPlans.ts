import type { ContractCategory } from '@/types/contract';

export type PricingPlanId = 'single_3900' | 'pack3_6900' | 'pro_sub_9900';

export interface PricingPlan {
  id: PricingPlanId;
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
    id: 'single_3900',
    name: '단건 패스',
    shortLabel: '단건 3,900원',
    price: '3,900원',
    unit: '1건',
    payloadValue: 'single_3900 (단건 패스 3,900원)',
    targetDescription: '당장 서명 앞둔 알바·원룸 계약서 1건 정리',
    features: [
      '계약서 전체 체크포인트 PDF 정리본',
      '[정중 / 단호] 협의 메시지 전체 템플릿',
    ],
  },
  {
    id: 'pack3_6900',
    name: '시즌 3회권',
    shortLabel: '3회권 6,900원',
    price: '6,900원',
    unit: '3건 (90일)',
    payloadValue: 'pack3_6900 (시즌 3회권 6,900원)',
    targetDescription: '수정본 재검토·여러 집 비교용',
    features: [
      '단건 패스 기능 3회 이용',
      '수정 전·후 계약서 변경점 대조(Diff) 도구',
    ],
  },
  {
    id: 'pro_sub_9900',
    name: 'PRO 구독',
    shortLabel: 'PRO 월 9,900원',
    price: '월 9,900원',
    unit: '월 30건',
    payloadValue: 'pro_sub_9900 (PRO 구독 월 9,900원)',
    targetDescription: '외주 계약이 잦은 프리랜서·1인 사업자',
    features: [
      '월 30건 정밀 분석 및 PDF 정리본',
      '직종별 체크리스트 & 변경점 대조 도구',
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
    badgeText: '수정본 재검토 추천',
  };
}
