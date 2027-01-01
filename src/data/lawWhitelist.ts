import type { UiLang } from '@/types/contract';

export type VerifiedLawCategory = 'labor' | 'lease' | 'terms';

export interface VerifiedLaw {
  id: string; // AI가 반환할 고정 키 (예: "LSA_17")
  category: VerifiedLawCategory;
  statuteName: string; // 법령명 (KO)
  article: string; // 조문 번호 및 제목 (KO)
  plainSummary: string; // 16~24세·어르신도 이해하는 1~2줄 쉬운 설명 (KO)
  statuteNameEn: string; // Statute name (EN)
  articleEn: string; // Article number and title (EN)
  plainSummaryEn: string; // Plain-English 1-2 line summary (EN)
  officialUrl: string; // 국가법령정보센터 공식 링크
  lastVerified: string; // "2026-12-26"
}

export const LAW_WHITELIST: readonly VerifiedLaw[] = [
  // 근로·알바 (labor)
  {
    id: 'LSA_17',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제17조(근로조건의 명시)',
    plainSummary:
      '일하기 전에 임금, 근무시간, 휴게·휴일 같은 핵심 조건을 문서로 분명히 적어 주고 교부해야 합니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 17 (Statement of Terms of Employment)',
    plainSummaryEn:
      'Before work begins, key terms such as wages, working hours, breaks, and holidays must be clearly stated in writing and given to the worker.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제17조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_20',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제20조(위약 예정의 금지)',
    plainSummary:
      '지각하거나 그만둘 때 얼마를 벌금·배상금으로 미리 정해 두는 계약 조건은 법에서 금지하고 있습니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 20 (Prohibition of Predetermination of Non-Observance)',
    plainSummaryEn:
      'Contracts may not pre-set fixed fines or penalty amounts to be deducted for lateness or leaving the job.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제20조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_26',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제26조(해고의 예고)',
    plainSummary:
      '회사가 정당한 사유로 해고할 때도 보통 30일 전에 미리 알리거나 30일분 이상의 통상임금을 지급해야 합니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 26 (Advance Notice of Dismissal)',
    plainSummaryEn:
      'When dismissing a worker, employers generally must give at least 30 days advance notice or pay at least 30 days of ordinary wages.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제26조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_43',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제43조(임금 지급)',
    plainSummary:
      '월급·시급은 정해진 날짜에 본인에게 전액 지급하는 것이 원칙이며, 임의로 깎거나 떼고 줄 수 없습니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 43 (Payment of Wages)',
    plainSummaryEn:
      'Wages must generally be paid in full directly to the worker on a fixed payday each month, without arbitrary deductions or delays.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제43조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_50',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제50조(근로시간)',
    plainSummary:
      '휴게시간을 빼고 1주 40시간, 하루 8시간이 기본 법정 근로시간 기준입니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 50 (Work Hours)',
    plainSummaryEn:
      'Standard statutory work hours are 40 hours per week and 8 hours per day, excluding break times.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제50조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_54',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제54조(휴게)',
    plainSummary:
      '4시간 일하면 30분 이상, 8시간 일하면 1시간 이상 일하는 도중에 자유롭게 쉴 수 있는 휴게시간을 주어야 합니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 54 (Recess)',
    plainSummaryEn:
      'Workers must receive at least a 30-minute break for every 4 hours worked, or a 1-hour break for 8 hours worked, during work hours.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제54조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_55',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제55조(휴일)',
    plainSummary:
      '일주일 동안 정해진 날을 빠짐없이 일하고 일정 시간 기준을 채우면 일주일에 평균 1회 이상 유급휴일(주휴)이 주어집니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 55 (Holidays)',
    plainSummaryEn:
      'Workers who meet attendance and weekly hour requirements generally earn at least one paid weekly holiday (juhyu) per week.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제55조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_56',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제56조(연장·야간 및 휴일 근로)',
    plainSummary:
      '정해진 시간을 넘겨 일하거나 밤 10시~아침 6시, 휴일에 일하면 사업장 규모 등 요건에 따라 추가 수당 기준을 확인해야 합니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 56 (Extended, Night, and Holiday Work)',
    plainSummaryEn:
      'For overtime, night work (10 PM–6 AM), or holiday work, additional allowance rules should be checked depending on workplace size and eligibility.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제56조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'LSA_60',
    category: 'labor',
    statuteName: '근로기준법',
    article: '제60조(연차 유급휴가)',
    plainSummary:
      '일정 기간 계속 일하면 요건에 따라 유급으로 쉴 수 있는 연차 휴가가 생기므로 적용 대상 여부를 확인해 볼 필요가 있습니다.',
    statuteNameEn: 'Labor Standards Act',
    articleEn: 'Article 60 (Annual Paid Leave)',
    plainSummaryEn:
      'Eligible workers who work continuously for a set period accrue paid annual leave, so it is worth checking whether it applies.',
    officialUrl: 'https://www.law.go.kr/법령/근로기준법/제60조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'MWA_06',
    category: 'labor',
    statuteName: '최저임금법',
    article: '제6조(최저임금의 효력)',
    plainSummary:
      '정해진 최저임금보다 적은 돈을 주기로 약속해도 최저임금 기준이 우선하며, 수습 감액도 1년 이상 계약 등 엄격한 요건이 필요합니다.',
    statuteNameEn: 'Minimum Wage Act',
    articleEn: 'Article 6 (Effect of Minimum Wage)',
    plainSummaryEn:
      'The statutory minimum wage applies even if a lower wage is written in the contract, and probation reductions generally require a contract of 1 year or longer.',
    officialUrl: 'https://www.law.go.kr/법령/최저임금법/제6조',
    lastVerified: '2026-12-26',
  },

  // 원룸·임대차 (lease)
  {
    id: 'HLPA_03',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제3조(대항력 등)',
    plainSummary:
      '집에 들어가 살고 주민센터에 전입신고를 마치면, 집주인이 바뀌어도 내 거주 권리와 보증금을 지킬 힘이 생깁니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 3 (Opposing Power)',
    plainSummaryEn:
      'Moving in and registering your residence (jeonip-singo) protects your right to stay and your deposit even if the landlord changes.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제3조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'HLPA_03_2',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제3조의2(보증금의 회수)',
    plainSummary:
      '전입신고와 함께 계약서에 확정일자를 받아 두면 집이 경매에 넘어가더라도 후순위 권리자보다 먼저 보증금을 돌려받을 수 있습니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 3-2 (Recovery of Security Deposit)',
    plainSummaryEn:
      'Getting a fixed date stamp (hwakjeong-ilja) along with move-in registration helps prioritize your deposit recovery over junior creditors in an auction.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제3조의2',
    lastVerified: '2026-12-26',
  },
  {
    id: 'HLPA_04',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제4조(임대차기간 등)',
    plainSummary:
      '계약 기간을 2년보다 짧게(예: 1년) 적었더라도 세입자는 기본 2년 거주를 주장할 수 있고, 원하면 1년 만기를 주장할 수도 있습니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 4 (Term of Lease)',
    plainSummaryEn:
      'Even if a lease lists less than 2 years (such as 1 year), a tenant can generally assert a 2-year minimum term or choose to follow the shorter term.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제4조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'HLPA_06',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제6조(계약의 갱신)',
    plainSummary:
      '계약 끝나기 정해진 기간 안에 집주인이나 세입자가 따로 말을 하지 않으면 이전과 같은 조건으로 계약이 이어질 수 있습니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 6 (Implied Renewal of Contract)',
    plainSummaryEn:
      'If neither party gives notice within the statutory period before the lease ends, the lease may automatically renew under the same terms.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제6조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'HLPA_06_3',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제6조의3(계약갱신 요구 등)',
    plainSummary:
      '세입자는 정해진 기간 안에 한 번 더 2년 연장해 달라고 요구할 수 있는 권리가 있어, 미리 포기하게 하는 특약은 꼭 확인해야 합니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 6-3 (Request for Contract Renewal)',
    plainSummaryEn:
      'Tenants generally have the right to request one 2-year renewal within the statutory notice window, so clauses waiving it in advance warrant checking.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제6조의3',
    lastVerified: '2026-12-26',
  },
  {
    id: 'HLPA_07',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제7조(차임 등의 증감청구권)',
    plainSummary:
      '계약 중이거나 연장할 때 월세나 보증금을 올리더라도 법에서 정한 5% 상한 등 기준을 지켜야 합니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 7 (Right to Request Increase or Reduction of Rent)',
    plainSummaryEn:
      'Rent or deposit increases during a term or upon renewal are generally subject to statutory standards such as the 5% cap.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제7조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'HLPA_10',
    category: 'lease',
    statuteName: '주택임대차보호법',
    article: '제10조(강행규정)',
    plainSummary:
      '주택임대차보호법의 보호 기준보다 세입자에게 일방적으로 불리하게 만든 특약은 법적 효력 여부를 반드시 따져봐야 합니다.',
    statuteNameEn: 'Housing Lease Protection Act',
    articleEn: 'Article 10 (Mandatory Provisions)',
    plainSummaryEn:
      'Special clauses that are less favorable to tenants than the Act’s baseline protections should be carefully checked for enforceability.',
    officialUrl: 'https://www.law.go.kr/법령/주택임대차보호법/제10조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'CIVIL_623',
    category: 'lease',
    statuteName: '민법',
    article: '제623조(임대인의 의무)',
    plainSummary:
      '집주인은 세입자가 집과 기본 시설을 정상적으로 쓸 수 있도록 유지·수선해 줄 의무가 있어, 노후 고장 수리비를 전부 세입자에게 넘기는 특약은 확인이 필요합니다.',
    statuteNameEn: 'Civil Act',
    articleEn: 'Article 623 (Lessor’s Obligations)',
    plainSummaryEn:
      'Landlords generally have a duty to keep the home and core fixtures usable, so shifting all wear-and-tear or aging repair costs to tenants warrants checking.',
    officialUrl: 'https://www.law.go.kr/법령/민법/제623조',
    lastVerified: '2026-12-26',
  },

  // 일반약관·용역 (terms)
  {
    id: 'ATCA_06',
    category: 'terms',
    statuteName: '약관의 규제에 관한 법률',
    article: '제6조(일반원칙)',
    plainSummary:
      '이용자에게 부당하게 불리하거나 예상하기 어려운 숨은 조건(예: 몰래 유료 전환)은 공정성 기준을 꼭 확인해야 합니다.',
    statuteNameEn: 'Act on the Regulation of Terms and Conditions',
    articleEn: 'Article 6 (General Principles)',
    plainSummaryEn:
      'Terms that are unfairly disadvantageous or hard to anticipate (such as silent paid renewals) should be checked against fairness standards.',
    officialUrl: 'https://www.law.go.kr/법령/약관의규제에관한법률/제6조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'ATCA_07',
    category: 'terms',
    statuteName: '약관의 규제에 관한 법률',
    article: '제7조(면책조항의 금지)',
    plainSummary:
      '사업자의 고의나 중대한 과실로 생긴 손해에 대해 사업자 책임을 아예 없애거나 부당하게 줄이는 약관은 문제가 될 수 있습니다.',
    statuteNameEn: 'Act on the Regulation of Terms and Conditions',
    articleEn: 'Article 7 (Prohibition on Exemption Clauses)',
    plainSummaryEn:
      'Clauses that completely waive or unreasonably limit a provider’s liability for willful misconduct or gross negligence should be reviewed carefully.',
    officialUrl: 'https://www.law.go.kr/법령/약관의규제에관한법률/제7조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'ATCA_08',
    category: 'terms',
    statuteName: '약관의 규제에 관한 법률',
    article: '제8조(손해배상액의 예정)',
    plainSummary:
      '중도 해지나 실수에 대해 지나치게 큰 위약금이나 손해배상 의무를 일방적으로 떠넘기는 약관은 확인이 필요합니다.',
    statuteNameEn: 'Act on the Regulation of Terms and Conditions',
    articleEn: 'Article 8 (Predetermination of Damages)',
    plainSummaryEn:
      'Clauses that impose disproportionately high cancellation penalties or damages on one side should be checked before signing.',
    officialUrl: 'https://www.law.go.kr/법령/약관의규제에관한법률/제8조',
    lastVerified: '2026-12-26',
  },
  {
    id: 'ATCA_09',
    category: 'terms',
    statuteName: '약관의 규제에 관한 법률',
    article: '제9조(계약의 해제·해지)',
    plainSummary:
      '이용자가 계약을 끝내거나 해지할 수 있는 권리를 지나치게 막거나 까다로운 절차만 강요하는 조항은 서명 전 확인해야 합니다.',
    statuteNameEn: 'Act on the Regulation of Terms and Conditions',
    articleEn: 'Article 9 (Rescission or Termination of Contracts)',
    plainSummaryEn:
      'Clauses that restrict cancellation rights or require overly difficult termination steps should be checked carefully before agreeing.',
    officialUrl: 'https://www.law.go.kr/법령/약관의규제에관한법률/제9조',
    lastVerified: '2026-12-26',
  },
] as const;

export const LAW_WHITELIST_MAP: ReadonlyMap<string, VerifiedLaw> = new Map(
  LAW_WHITELIST.map((law) => [law.id, law]),
);

export const ALLOWED_LAW_IDS: readonly string[] = LAW_WHITELIST.map(
  (law) => law.id,
);

export function getLawDisplay(
  law: VerifiedLaw,
  lang: UiLang = 'ko',
): { statuteName: string; article: string; plainSummary: string } {
  if (lang === 'en') {
    return {
      statuteName: law.statuteNameEn,
      article: law.articleEn,
      plainSummary: law.plainSummaryEn,
    };
  }
  return {
    statuteName: law.statuteName,
    article: law.article,
    plainSummary: law.plainSummary,
  };
}

export function isVerifiedLawId(id: unknown): id is string {
  return typeof id === 'string' && LAW_WHITELIST_MAP.has(id);
}

/**
 * AI가 반환한 lawIds 배열에서 화이트리스트에 없는 키를 전부 제거한다.
 */
export function filterVerifiedLawIds(rawIds: unknown): string[] {
  if (!Array.isArray(rawIds)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];

  for (const item of rawIds) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!LAW_WHITELIST_MAP.has(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    valid.push(trimmed);
  }

  return valid;
}

export function resolveVerifiedLaws(lawIds: readonly string[]): VerifiedLaw[] {
  const result: VerifiedLaw[] = [];
  const seen = new Set<string>();

  for (const id of lawIds) {
    const found = LAW_WHITELIST_MAP.get(id);
    if (!found || seen.has(found.id)) continue;
    seen.add(found.id);
    result.push(found);
  }

  return result;
}

/**
 * 프롬프트에는 허용된 id 키 목록과 짧은 식별 키워드만 넘긴다 (URL·조문 전문 자유 생성 차단).
 */
const PROMPT_ID_HINTS: Readonly<Record<string, string>> = {
  LSA_17: '근로조건 서면 명시',
  LSA_20: '위약금·벌금 미리 정하기 금지',
  LSA_26: '해고 30일 전 예고',
  LSA_43: '임금 전액·정기 지급 및 임의 공제 금지',
  LSA_50: '법정 근로시간(1주 40시간·1일 8시간)',
  LSA_54: '4시간당 30분·8시간당 1시간 휴게',
  LSA_55: '주휴일·유급휴일',
  LSA_56: '연장·야간·휴일 가산수당',
  LSA_60: '연차 유급휴가',
  MWA_06: '최저임금 효력 및 수습 감액 요건',
  HLPA_03: '전입신고·인도 대항력',
  HLPA_03_2: '확정일자·보증금 우선 회수',
  HLPA_04: '임대차 기본 2년 기간 보장',
  HLPA_06: '묵시적 계약 갱신',
  HLPA_06_3: '계약갱신 요구권',
  HLPA_07: '차임·보증금 증감 5% 상한',
  HLPA_10: '임차인에게 불리한 약정 제한(강행규정)',
  CIVIL_623: '임대인의 주택·기본 시설·옵션 노후 유지 및 수선 의무',
  ATCA_06: '불공정 약관·예상 어려운 자동 전환',
  ATCA_07: '사업자 고의·중과실 손해배상 책임 전면 면책 금지',
  ATCA_08: '과도한 위약금·손해배상 예정',
  ATCA_09: '계약 해지·해제 권리 부당 제한',
};

export function formatLawIdsForPrompt(): string {
  return ALLOWED_LAW_IDS.map(
    (id) => `- ${id}: ${PROMPT_ID_HINTS[id] ?? id}`,
  ).join('\n');
}
