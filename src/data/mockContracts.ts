import { filterVerifiedLawIds } from '@/data/lawWhitelist';
import type {
  ClauseCheckCard,
  ContractAnalysisResult,
  ContractCategory,
} from '@/types/contract';

export type MockDrillId = 'cafe-labor' | 'studio-lease' | 'senior-telecom';

export interface MockContractClause {
  id: string;
  heading: string;
  text: string;
  isTrap: boolean;
  /** 일반 조항을 눌렀을 때 보여줄 짧은 피드백 */
  normalFeedback?: string;
  /** 함정 조항일 때 연결되는 5단 확인 카드 */
  card?: ClauseCheckCard;
}

export interface MockContractDrill {
  id: MockDrillId;
  category: ContractCategory;
  targetMode: 'standard' | 'senior';
  badge: string;
  title: string;
  subtitle: string;
  documentTitle: string;
  trapCount: number;
  summary: string;
  clauses: readonly MockContractClause[];
}

export const MOCK_CONTRACTS: readonly MockContractDrill[] = [
  {
    id: 'cafe-labor',
    category: 'LABOR',
    targetMode: 'standard',
    badge: '알바 실습 · 함정 3개',
    title: '첫 카페 알바 근로계약서',
    subtitle: '수습 1년 미만 감액 · 지각 벌금 · 휴게시간 미기재',
    documentTitle: '단시간 카페 아르바이트 근로계약서 (모의)',
    trapCount: 3,
    summary:
      '계약 기간이 1년 미만인데 수습 감액이 적혀 있고, 지각 시 벌금 차감과 휴게시간 누락 등 서명 전 꼭 여쭤볼 항목 3건이 포함되어 있습니다. 참고용 정보이며 법률 자문이 아닙니다.',
    clauses: [
      {
        id: 'cafe-1',
        heading: '제1조 (근무 장소 및 업무)',
        text: '근무 장소는 플레인 커피 본점 매장으로 하며, 담당 업무는 음료 제조, 계산대 응대 및 매장 정리로 한다.',
        isTrap: false,
        normalFeedback:
          '근무 장소와 기본 업무를 적어 둔 일반적인 조항이에요. 다른 조항도 눌러서 살펴보세요!',
      },
      {
        id: 'cafe-2',
        heading: '제2조 (계약 기간 및 수습 급여)',
        text: '계약 기간은 6개월로 하되, 입사 후 수습 기간 3개월 동안은 올해 최저시급의 90%만 지급한다.',
        isTrap: true,
        card: {
          id: 'cafe-card-1',
          badge: '확인 필요',
          clauseTitle: '1년 미만 계약의 수습 기간 최저임금 감액',
          quote:
            '제2조(계약 기간 및 수습 급여) 계약 기간은 6개월로 하되, 입사 후 수습 기간 3개월 동안은 올해 최저시급의 90%만 지급한다.',
          reasonPlain:
            '일하기로 한 기간이 1년보다 짧으면 수습 기간이라도 최저임금보다 적게 줄 수 없어요. 6개월 계약에 90% 감액이 적혀 있으니 서명 전 꼭 확인해야 해요.',
          lawIds: ['MWA_06', 'LSA_17'],
          confidence: '높음',
          questionScript:
            '사장님, 확인 차 여쭙니다. 계약 기간이 6개월로 적혀 있는데 수습 3개월 동안 최저시급의 90%가 적용되는지, 올해 최저임금 전액 기준으로 맞춰 주실 수 있을지 여쭤봐도 될까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'cafe-3',
        heading: '제3조 (근무시간 및 휴게시간)',
        text: '주 5일, 오후 1시부터 오후 7시까지 1일 6시간 근무한다. (휴게시간에 관한 별도 기재 없음)',
        isTrap: true,
        card: {
          id: 'cafe-card-2',
          badge: '확인 필요',
          clauseTitle: '6시간 근무 중 휴게시간 기재 누락',
          quote:
            '제3조(근무시간 및 휴게시간) 주 5일, 오후 1시부터 오후 7시까지 1일 6시간 근무한다. (휴게시간에 관한 별도 기재 없음)',
          reasonPlain:
            '하루 4시간 이상 일하면 일하는 중간에 30분 이상 자유롭게 쉬는 시간이 있어야 하고, 계약서에도 꼭 적어야 해요. 쉬는 시간이 빠졌으니 미리 확인해 보세요.',
          lawIds: ['LSA_54', 'LSA_17'],
          confidence: '높음',
          questionScript:
            '사장님, 확인 차 여쭙니다. 하루 6시간 근무할 때 중간 휴게시간 30분은 몇 시쯤 쉬게 되는지, 계약서에도 함께 적어 주실 수 있을까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'cafe-4',
        heading: '제4조 (지각 및 근태 공제)',
        text: '사전 연락 없이 지각할 경우 1회당 10,000원의 벌금을 급여에서 자동 공제한다.',
        isTrap: true,
        card: {
          id: 'cafe-card-3',
          badge: '확인 필요',
          clauseTitle: '지각 1회당 1만 원 벌금 공제 문구',
          quote:
            '제4조(지각 및 근태 공제) 사전 연락 없이 지각할 경우 1회당 10,000원의 벌금을 급여에서 자동 공제한다.',
          reasonPlain:
            '지각했다고 미리 정해 둔 금액(1만 원)을 벌금처럼 월급에서 떼는 조건은 법령 기준과 맞지 않을 수 있어요. 실제로 일하지 않은 시간만 계산하는지 확인해 보세요.',
          lawIds: ['LSA_20', 'LSA_43'],
          confidence: '높음',
          questionScript:
            '사장님, 확인 차 여쭙니다. 지각 시 1만 원을 일괄 차감하는 문구가 실제로 적용되는지, 혹시 지각한 시간만큼만 계산하는 방식으로 바꿀 수 있을지 여쭤봐도 될까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'cafe-5',
        heading: '제5조 (급여 지급일)',
        text: '급여는 매월 말일 마감하여 다음 달 10일에 본인 명의 계좌로 이체한다.',
        isTrap: false,
        normalFeedback:
          '정해진 날짜에 본인 계좌로 급여를 지급한다는 일반적인 조항이에요.',
      },
    ],
  },
  {
    id: 'studio-lease',
    category: 'LEASE',
    targetMode: 'standard',
    badge: '자취 실습 · 함정 3개',
    title: '첫 원룸 월세 임대차계약서',
    subtitle: '전입신고 금지 · 모든 수선 전가 · 1년 강제 및 갱신 포기',
    documentTitle: '원룸 주택 월세 임대차계약서 (모의)',
    trapCount: 3,
    summary:
      '전입신고 금지, 모든 수선비 임차인 부담, 1년 계약 강제 및 갱신권 포기 특약 등 보증금과 거주 기간에 직접 영향을 주는 항목 3건이 확인되었습니다. 참고용 정보이며 법률 자문이 아닙니다.',
    clauses: [
      {
        id: 'lease-1',
        heading: '제1조 (보증금 및 월세)',
        text: '보증금은 1,000만 원, 월세는 매월 25일 55만 원을 집주인 지정 계좌로 이체한다.',
        isTrap: false,
        normalFeedback:
          '보증금과 월세 납부일을 적어 둔 기본 조건이에요. 특약 조항들을 눈여겨보세요!',
      },
      {
        id: 'lease-2',
        heading: '특약 제1조 (전입신고 제한)',
        text: '임차인은 집주인의 세금 사정을 고려하여 입주 후 전입신고 및 확정일자를 신청하지 않기로 한다.',
        isTrap: true,
        card: {
          id: 'lease-card-1',
          badge: '확인 필요',
          clauseTitle: '전입신고·확정일자 금지 특약',
          quote:
            '특약 제1조(전입신고 제한) 임차인은 집주인의 세금 사정을 고려하여 입주 후 전입신고 및 확정일자를 신청하지 않기로 한다.',
          reasonPlain:
            '전입신고와 확정일자를 받지 못하면 집이 경매에 넘어가거나 집주인이 바뀔 때 보증금을 지키기 어려워져요. 주거용 원룸이라면 반드시 이유를 확인해야 하는 항목이에요.',
          lawIds: ['HLPA_03', 'HLPA_03_2', 'HLPA_10'],
          confidence: '높음',
          questionScript:
            '집주인분(중개사님), 확인 차 여쭙니다. 전입신고와 확정일자를 하지 않는 특약이 들어가 있는데, 보증금 보호를 위해 전입신고가 가능하도록 조건을 조정할 수 있을까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'lease-3',
        heading: '특약 제2조 (수선 비용 부담)',
        text: '입주 후 발생하는 보일러, 배관 누수, 에어컨 등 모든 시설 고장 및 노후 수리비는 원인에 관계없이 임차인이 전액 부담한다.',
        isTrap: true,
        card: {
          id: 'lease-card-2',
          badge: '확인 필요',
          clauseTitle: '보일러·누수 등 모든 수선비 세입자 전가',
          quote:
            '특약 제2조(수선 비용 부담) 입주 후 발생하는 보일러, 배관 누수, 에어컨 등 모든 시설 고장 및 노후 수리비는 원인에 관계없이 임차인이 전액 부담한다.',
          reasonPlain:
            '전구 교체 같은 작은 소모품이 아니라 보일러·배관·노후 고장까지 세입자가 모두 내도록 적혀 있어요. 큰 수리비는 누가 부담하는지 서명 전 분명히 나누는 게 좋아요.',
          lawIds: ['HLPA_10'],
          confidence: '보통',
          questionScript:
            '집주인분(중개사님), 확인 차 여쭙니다. 보일러나 배관 누수처럼 오래되어 생기는 주요 시설 수리는 집주인분께서 부담하고, 소모품만 제가 관리하는 방식으로 문구를 정리할 수 있을까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'lease-4',
        heading: '특약 제3조 (계약 기간 및 갱신 포기)',
        text: '임대차 기간은 1년으로 한정하며, 임차인은 어떠한 경우에도 2년 거주 주장이나 계약갱신 요구권을 행사하지 않기로 한다.',
        isTrap: true,
        card: {
          id: 'lease-card-3',
          badge: '확인 필요',
          clauseTitle: '1년 계약 강제 및 계약갱신 요구권 포기 특약',
          quote:
            '특약 제3조(계약 기간 및 갱신 포기) 임대차 기간은 1년으로 한정하며, 임차인은 어떠한 경우에도 2년 거주 주장이나 계약갱신 요구권을 행사하지 않기로 한다.',
          reasonPlain:
            '주택임대차보호법은 기본 2년 거주와 한 번 더 연장 요청할 권리를 보호하고 있어요. 세입자의 권리를 미리 포기하게 하는 특약은 법령 기준과 다를 수 있으니 꼭 확인하세요.',
          lawIds: ['HLPA_04', 'HLPA_06_3', 'HLPA_10'],
          confidence: '높음',
          questionScript:
            '집주인분(중개사님), 확인 차 여쭙니다. 1년 거주 후에도 계속 살고 싶을 때 법령상 갱신 협의가 가능한지, 갱신 포기 특약 문구를 조정할 수 있을지 여쭤봐도 될까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'lease-5',
        heading: '제5조 (관리비 항목)',
        text: '월 관리비 7만 원에는 공용 전기, 건물 청소비 및 인터넷 요금이 포함되며 수도·전기·가스는 사용량에 따라 별도 납부한다.',
        isTrap: false,
        normalFeedback:
          '관리비에 어떤 항목이 포함되는지 비교적 분명하게 적어 둔 일반적인 조항이에요.',
      },
    ],
  },
  {
    id: 'senior-telecom',
    category: 'GENERAL',
    targetMode: 'senior',
    badge: '큰글씨·음성 연동 · 함정 3개',
    title: '어르신 통신·생활 약관 체험',
    subtitle: '자동 유료 전환 · 과도한 위약금 · 해지 제한 조항',
    documentTitle: '휴대폰 부가서비스·생활케어 이용 약관 (모의)',
    trapCount: 3,
    summary:
      '무료 체험 뒤 알림 없이 요금이 빠져나가는 조건, 지나치게 큰 위약금, 전화·방문 해지를 막는 조항 등 어르신이 꼭 확인하셔야 할 내용 3가지가 있어요. 참고용 안내이며 법률 자문이 아닙니다.',
    clauses: [
      {
        id: 'senior-1',
        heading: '제1조 (서비스 내용)',
        text: '본 서비스는 휴대폰 분실 안내 및 생활 상담 안내를 월 단위로 제공한다.',
        isTrap: false,
        normalFeedback:
          '어떤 서비스인지 소개하는 기본 문구예요. 요금과 해지 조건을 꼭 살펴보세요!',
      },
      {
        id: 'senior-2',
        heading: '제2조 (무료 체험 후 자동 유료 전환)',
        text: '첫 달 무료 체험이 끝나면 별도의 문자나 전화 안내 없이 매월 39,000원이 등록된 통장에서 자동으로 빠져나간다.',
        isTrap: true,
        card: {
          id: 'senior-card-1',
          badge: '확인 필요',
          clauseTitle: '알림 없이 매달 39,000원 자동 유료 전환',
          quote:
            '제2조(무료 체험 후 자동 유료 전환) 첫 달 무료 체험이 끝나면 별도의 문자나 전화 안내 없이 매월 39,000원이 등록된 통장에서 자동으로 빠져나간다.',
          reasonPlain:
            '무료 기간이 끝났다는 안내도 없이 통장에서 큰돈이 매달 빠져나갈 수 있어요. 유료로 바뀌기 전에 문자나 전화로 미리 알려주는지 꼭 여쭤보셔야 해요.',
          lawIds: ['ATCA_06'],
          confidence: '높음',
          questionScript:
            '담당자님, 확인 차 여쭙니다. 무료 기간이 끝나기 전에 문자나 전화로 미리 알려주시나요? 제가 동의하지 않으면 자동으로 돈이 빠져나가지 않게 설정할 수 있을까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'senior-3',
        heading: '제3조 (중도 해지 위약금)',
        text: '약정 기간 2년 안에 그만둘 경우, 남은 기간 요금 전액에 더해 별도 위약금 30만 원을 한 번에 내야 한다.',
        isTrap: true,
        card: {
          id: 'senior-card-2',
          badge: '확인 필요',
          clauseTitle: '남은 요금 전액 + 30만 원 추가 위약금',
          quote:
            '제3조(중도 해지 위약금) 약정 기간 2년 안에 그만둘 경우, 남은 기간 요금 전액에 더해 별도 위약금 30만 원을 한 번에 내야 한다.',
          reasonPlain:
            '중간에 그만둘 때 남은 요금을 다 내고도 30만 원을 또 내라는 조건은 너무 부담이 커요. 실제 받은 할인 금액만 돌려주는 기준인지 확인해 보시는 게 좋아요.',
          lawIds: ['ATCA_08'],
          confidence: '높음',
          questionScript:
            '담당자님, 확인 차 여쭙니다. 중간에 해지할 때 남은 요금 말고도 30만 원이 추가로 붙는 게 맞나요? 실제 위약금 계산 기준을 쉽게 설명해 주실 수 있을까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'senior-4',
        heading: '제4조 (해지 신청 방법 제한)',
        text: '해지는 본인 명의로 평일 오전 10시~11시 사이에 본사 서울 지점에 직접 방문해 서면으로만 접수할 수 있으며, 전화나 대리점 해지는 불가하다.',
        isTrap: true,
        card: {
          id: 'senior-card-3',
          badge: '확인 필요',
          clauseTitle: '전화 해지 불가 · 평일 1시간 본사 방문만 허용',
          quote:
            '제4조(해지 신청 방법 제한) 해지는 본인 명의로 평일 오전 10시~11시 사이에 본사 서울 지점에 직접 방문해 서면으로만 접수할 수 있으며, 전화나 대리점 해지는 불가하다.',
          reasonPlain:
            '가입은 쉽게 해 놓고 그만둘 때만 서울 본사에 직접 오라는 조건은 해지를 지나치게 막는 조항이에요. 고객센터 전화나 가까운 매장에서 해지할 수 있는지 확인하세요.',
          lawIds: ['ATCA_09'],
          confidence: '높음',
          questionScript:
            '담당자님, 확인 차 여쭙니다. 나중에 그만두고 싶을 때 고객센터 전화나 가까운 매장에서도 바로 해지할 수 있는지 확인해 주실 수 있을까요?',
          riskLevel: 'HIGH',
        },
      },
      {
        id: 'senior-5',
        heading: '제5조 (고객 문의 안내)',
        text: '이용 요금 및 결제 내역은 매월 문자 또는 우편 명세서로 안내한다.',
        isTrap: false,
        normalFeedback:
          '매월 요금 내역을 안내해 준다는 일반적인 조항이에요.',
      },
    ],
  },
] as const;

export function findMockContractById(
  rawId: string | null | undefined,
): MockContractDrill | null {
  if (!rawId) return null;
  const normalized = rawId.trim().toLowerCase();
  return MOCK_CONTRACTS.find((item) => item.id === normalized) ?? null;
}

export function getMockContractFullText(mock: MockContractDrill): string {
  const body = mock.clauses
    .map((clause) => `${clause.heading} ${clause.text}`)
    .join('\n');
  return `${mock.documentTitle}\n\n${body}`;
}

export function buildMockAnalysisResult(
  mock: MockContractDrill,
): ContractAnalysisResult {
  const cards: ClauseCheckCard[] = mock.clauses
    .map((clause) => clause.card)
    .filter((card): card is ClauseCheckCard => Boolean(card))
    .map((card) => ({
      ...card,
      lawIds: filterVerifiedLawIds(card.lawIds),
    }));

  const highCount = cards.filter((card) => card.badge === '확인 필요').length;
  const mediumCount = cards.filter((card) => card.badge === '참고').length;

  return {
    status: 'OK',
    readability: 'ok',
    overallStatus: highCount > 0 ? 'DANGER' : mediumCount > 0 ? 'WARNING' : 'SAFE',
    appliedJurisdiction: 'KR',
    appliedJurisdictionLabel: '대한민국 법령 참고 기준',
    documentLanguage: 'ko',
    riskCount: { high: highCount, medium: mediumCount, low: 0 },
    summary: mock.summary,
    clauses: cards,
  };
}
