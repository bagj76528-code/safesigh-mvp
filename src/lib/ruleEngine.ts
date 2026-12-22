import type { ContractCategory, UiLang } from '@/types/contract';

export type RuleSeverity = 'HIGH' | 'MEDIUM';

export interface MatchedRule {
  ruleId: string;
  title: string;
  severity: RuleSeverity;
  clauseText: string;
}

export interface RuleEngineStats {
  totalClauses: number;
  flaggedCount: number;
  originalLength: number;
  focusedLength: number;
}

export interface RuleEngineResult {
  matchedRules: MatchedRule[];
  remainingText: string;
  /** 4,000자 초과 긴 문서를 위한 핵심 발췌본(매칭 조항 앞뒤 1문장 + 핵심 키워드 문단) */
  focusedExcerpt: string;
  stats: RuleEngineStats;
}

export const LONG_DOCUMENT_CHAR_THRESHOLD = 4_000;

interface RuleDefinition {
  ruleId: string;
  categories: readonly ContractCategory[];
  severity: RuleSeverity;
  titleKo: string;
  titleEn: string;
  /** 하나라도 매치되면 해당 룰이 트리거됨 */
  patterns: readonly RegExp[];
  /** 매치되더라도 이 패턴이 있으면 오탐 가능성이 높아 제외 */
  excludePatterns?: readonly RegExp[];
}

const RULE_DEFINITIONS: readonly RuleDefinition[] = [
  // ==================== 1. 근로·알바 (LABOR) ====================
  {
    ruleId: 'LABOR_PROBATION_UNDER_90',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '수습 기간 급여 90% 미만 감액 의심',
    titleEn: 'Probation pay below 90% threshold',
    patterns: [
      /수습[^.\n]{0,45}(?:^|[^\d])(?:[1-8]\d|[0-9])\s*%/i,
      /(?:^|[^\d])(?:[1-8]\d|[0-9])\s*%[^.\n]{0,30}수습/i,
      /수습[^.\n]{0,30}(?:무급|지급하지\s*않|미지급)/i,
      /probation(?:ary)?[^.\n]{0,50}(?:^|[^\d])(?:[1-8]\d|[0-9])\s*%/i,
      /probation(?:ary)?[^.\n]{0,40}(?:unpaid|below\s+minimum\s+wage)/i,
    ],
  },
  {
    ruleId: 'LABOR_QUIT_PENALTY',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '퇴사·결근 시 위약금 또는 급여 몰수·손해배상 예정',
    titleEn: 'Resignation penalty, liquidated damages, or final pay withholding',
    patterns: [
      /(?:퇴사|퇴직|중도\s*해지|사전\s*통보\s*없|무단\s*결근)[^.\n]{0,70}(?:위약금|손해\s*배상|배상해야|몰수|반환|교육비)/i,
      /(?:위약금|급여\s*몰수|손해배상\s*예정)[^.\n]{0,50}(?:퇴사|퇴직|결근)/i,
      /(?:resign|quit|without\s+(?:giving\s+)?\d+\s*days?['’]?\s*(?:advance\s+)?notice)[^.\n]{0,80}(?:withhold|liquidated\s+damages|forfeit|penalty|repay)/i,
    ],
  },
  {
    ruleId: 'LABOR_UNPAID_OVERTIME_HOLIDAY',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '주휴수당·연장·야간·휴일수당 미지급 또는 일괄 포괄',
    titleEn: 'Unpaid overtime, holiday pay, or blanket all-in-rate clause',
    patterns: [
      /(?:주휴\s*수당|연장[\s·ㆍ/]*야간|연장\s*근로|야간\s*근로|휴일\s*근로|초과\s*근무)[^.\n]{0,65}(?:미지급|지급하지\s*않|별도[^.\n]{0,15}없|포함된\s*것으로|청구할\s*수\s*없)/i,
      /(?:포괄\s*임금)[^.\n]{0,55}(?:별도|추가)[^.\n]{0,20}(?:없|청구할\s*수\s*없|지급하지)/i,
      /(?:overtime|beyond\s+40\s+hours|additional\s+hours)[^.\n]{0,75}(?:without\s+additional|no\s+overtime|deemed\s+included|not\s+entitled)/i,
    ],
  },
  {
    ruleId: 'LABOR_UNILATERAL_DEDUCTION',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '손해·시재 부족·기물 파손 시 급여 일방 공제',
    titleEn: 'Unilateral wage deduction for shortages or damages',
    patterns: [
      /(?:시재\s*부족|기물\s*파손|손해|파손|분실|결손)[^.\n]{0,60}(?:급여|임금|월급)[^.\n]{0,25}(?:공제|차감)/i,
      /(?:사전\s*동의\s*없이)[^.\n]{0,40}(?:급여|임금)[^.\n]{0,20}(?:공제|차감)/i,
      /deduct[^.\n]{0,75}(?:shortage|walkout|damaged\s+equipment|loss)[^.\n]{0,55}(?:wage|pay|salary)/i,
      /deduct[^.\n]{0,55}(?:wage|pay|salary)[^.\n]{0,55}(?:without\s+(?:prior\s+)?written\s+consent)/i,
    ],
  },
  {
    ruleId: 'LABOR_BROAD_NON_COMPETE',
    categories: ['LABOR'],
    severity: 'MEDIUM',
    titleKo: '퇴사 후 과도한 경업금지·동종 업종 취업 제한',
    titleEn: 'Overbroad post-employment non-compete restriction',
    patterns: [
      /(?:퇴사\s*후|퇴직\s*후)[^.\n]{0,45}(?:동종\s*업종|경업\s*금지|취업[^.\n]{0,15}금지)/i,
      /non-?compete[^.\n]{0,80}(?:year|month|competitor|similar\s+business)/i,
    ],
  },
  {
    ruleId: 'LABOR_MISCLASSIFICATION_33',
    categories: ['LABOR'],
    severity: 'MEDIUM',
    titleKo: '3.3% 위장 프리랜서·4대보험 미가입 또는 지급 지연 유보',
    titleEn: 'Worker misclassification (3.3% / 1099) or delayed wage payment',
    patterns: [
      /(?:3\.3%|사업\s*소득\s*원천징수|4대\s*보험[^.\n]{0,20}(?:미가입|가입하지\s*않|제외))/i,
      /(?:정산\s*지연|매장\s*사정)[^.\n]{0,45}(?:지급일|급여)[^.\n]{0,25}(?:연기|지연|보류)/i,
      /(?:independent\s+contractor|1099)[^.\n]{0,75}(?:fixed\s+schedule|sole\s+discretion|no\s+benefits)/i,
    ],
  },

  // ==================== 2. 원룸·전월세 (LEASE) ====================
  {
    ruleId: 'LEASE_DEPOSIT_AFTER_NEW_TENANT',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '신규 세입자 입주 후 보증금 반환 조건',
    titleEn: 'Security deposit refund conditioned on finding a new tenant',
    patterns: [
      /(?:신규|새로운|후속|다음)\s*(?:세입자|임차인)[^.\n]{0,55}(?:보증금|반환)/i,
      /보증금[^.\n]{0,55}(?:신규|새로운|후속|다음)\s*(?:세입자|임차인)/i,
      /(?:security\s+)?deposit[^.\n]{0,75}(?:new\s+tenant|replacement\s+tenant|re-?let)/i,
    ],
  },
  {
    ruleId: 'LEASE_ALL_REPAIR_RESTORATION',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '모든 수선·원상복구·생활 마모 비용 임차인 전가',
    titleEn: 'Blanket repair, wear-and-tear, or restoration cost shifted to tenant',
    patterns: [
      /(?:원상\s*복구|도배|장판|벽지\s*변색|생활\s*흔적|시설\s*수리|수선\s*비|청소\s*비)[^.\n]{0,65}(?:임차인[^.\n]{0,20}(?:전액|모두|일체|부담)|보증금에서\s*공제)/i,
      /(?:모든|일체의)\s*(?:수선|수리|하자|원상\s*복구)[^.\n]{0,45}임차인/i,
      /(?:all\s+repairs|wear\s+and\s+tear|professional\s+cleaning|restoration)[^.\n]{0,75}(?:tenant['’]?s\s+sole|deducted\s+from[^.\n]{0,20}deposit|borne\s+by\s+tenant)/i,
    ],
  },
  {
    ruleId: 'LEASE_EARLY_TERMINATION_PENALTY',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '중도 해지 시 잔여 월세 전액·중개수수료 일방 위약금',
    titleEn: 'Excessive early lease termination penalty',
    patterns: [
      /(?:중도\s*해지|중도\s*퇴실|계약\s*기간\s*중\s*퇴실)[^.\n]{0,70}(?:잔여[^.\n]{0,20}월세|중개\s*수수료|복비|위약금)/i,
      /early\s+termination[^.\n]{0,80}(?:remaining\s+rent|full\s+term|forfeit[^.\n]{0,25}deposit|liquidated)/i,
    ],
  },
  {
    ruleId: 'LEASE_BLOCK_RESIDENCE_REGISTRATION',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '전입신고·확정일자 금지 또는 제한 특약',
    titleEn: 'Restriction on statutory tenant registration / deposit protection',
    patterns: [
      /(?:전입\s*신고|확정\s*일자)[^.\n]{0,40}(?:금지|하지\s*않|불가|제한|포기)/i,
      /(?:deposit\s+protection|tenancy\s+deposit\s+scheme)[^.\n]{0,45}(?:waive|not\s+apply|excluded)/i,
    ],
  },
  {
    ruleId: 'LEASE_UNILATERAL_ENTRY_OR_FEE',
    categories: ['LEASE'],
    severity: 'MEDIUM',
    titleKo: '사전 통지 없는 출입권 또는 정액 관리비 내역 미기재',
    titleEn: 'Landlord entry without notice or unitemized flat maintenance fee',
    patterns: [
      /(?:사전\s*동의\s*없이|임의로|언제든)[^.\n]{0,35}(?:출입|방문|열쇠)/i,
      /(?:정액\s*관리비|관리비)[^.\n]{0,45}(?:세부\s*내역[^.\n]{0,15}없|별도\s*정산\s*없|일방\s*인상)/i,
      /(?:landlord|lessor)[^.\n]{0,45}enter[^.\n]{0,45}(?:any\s+time|without\s+(?:prior\s+)?notice)/i,
    ],
  },

  // ==================== 3. 프리랜서·용역 (FREELANCE) ====================
  {
    ruleId: 'FREELANCE_UNLIMITED_REVISIONS',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '무제한 수정 또는 발주처 만족 시까지 무상 수정',
    titleEn: 'Unlimited or open-ended free revisions',
    patterns: [
      /(?:무제한\s*수정|횟수\s*제한\s*없이[^.\n]{0,20}수정|만족할\s*때까지[^.\n]{0,25}수정|무상(?:으로)?\s*무제한)/i,
      /(?:추가\s*비용\s*없이|별도\s*비용\s*없이)[^.\n]{0,35}(?:무제한|제한\s*없이)[^.\n]{0,20}수정/i,
      /(?:unlimited\s+revisions?|until\s+(?:the\s+)?client\s+is\s+(?:fully\s+)?satisfied)[^.\n]{0,55}(?:no\s+additional|free|without\s+extra)?/i,
    ],
  },
  {
    ruleId: 'FREELANCE_FULL_IP_ASSIGNMENT',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '저작권·2차적 저작물·원본 파일 전면 귀속 또는 대금 전 선양도',
    titleEn: 'Broad IP assignment prior to payment or including off-duty/source files',
    patterns: [
      /(?:저작권|지식\s*재산권|2차적\s*저작물|원본\s*파일)[^.\n]{0,65}(?:전면|일체|모두|잔금\s*지급\s*전|즉시)[^.\n]{0,25}(?:귀속|양도|제공)/i,
      /(?:포트폴리오)[^.\n]{0,35}(?:사용\s*금지|게시\s*금지|불가|일체\s*금지)/i,
      /(?:work\s+made\s+for\s+hire|intellectual\s+property|all\s+rights)[^.\n]{0,80}(?:immediately|upon\s+creation|prior\s+to\s+payment|off-?duty|whether\s+on\s+or\s+off)/i,
    ],
  },
  {
    ruleId: 'FREELANCE_DELAYED_PAYMENT',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '검수 후 무기한 대금 지연 또는 장기 지급 조건',
    titleEn: 'Indefinite acceptance-gated or long-delayed payment (Net 60/90+)',
    patterns: [
      /(?:검수|최종\s*승인)[^.\n]{0,55}(?:무기한|별도\s*기한\s*없|내부\s*정산\s*완료\s*후|보류할\s*수\s*있)/i,
      /(?:대금|잔금|용역비)[^.\n]{0,50}(?:60일|90일|120일|최종\s*만족\s*후)/i,
      /(?:net\s*(?:60|90|120)|payable[^.\n]{0,40}after\s+final\s+acceptance|sole\s+discretion[^.\n]{0,35}accept)/i,
    ],
  },
  {
    ruleId: 'FREELANCE_UNCAPPED_LIABILITY',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '상한 없는 무제한 손해배상·면책 책임',
    titleEn: 'Uncapped indemnification or unlimited liability',
    patterns: [
      /(?:손해\s*배상|배상\s*책임)[^.\n]{0,55}(?:한도\s*없이|무제한|계약\s*금액을?\s*초과|모든\s*간접[\s·ㆍ/]*특별\s*손해)/i,
      /(?:indemnify|liability)[^.\n]{0,75}(?:without\s+limit(?:ation)?|unlimited|any\s+and\s+all\s+claims)/i,
    ],
  },
  {
    ruleId: 'FREELANCE_UNILATERAL_TERMINATION',
    categories: ['FREELANCE'],
    severity: 'MEDIUM',
    titleKo: '발주처 임의 해지 시 착수금 반환 또는 기성고 미정산',
    titleEn: 'Termination for convenience without prorated payment / kill fee',
    patterns: [
      /(?:중도\s*해지|일방\s*해지|임의\s*해지)[^.\n]{0,60}(?:착수금[^.\n]{0,20}반환|전액\s*반환|기성고[^.\n]{0,20}(?:지급하지|없))/i,
      /terminate\s+for\s+convenience[^.\n]{0,75}(?:no\s+further\s+obligation|without\s+(?:any\s+)?payment|refund)/i,
    ],
  },

  // ==================== 4. 일반약관 (GENERAL) ====================
  {
    ruleId: 'GENERAL_SILENT_AUTO_RENEWAL',
    categories: ['GENERAL', 'LEASE', 'FREELANCE'],
    severity: 'HIGH',
    titleKo: '사전 통지 없는 자동 갱신·자동 결제',
    titleEn: 'Silent auto-renewal without advance notice',
    patterns: [
      /(?:자동\s*갱신|자동\s*연장|자동\s*결제)[^.\n]{0,60}(?:(?:사전|별도)\s*(?:통지|고지|안내|통보)\s*없|통보\s*없이|동의\s*없이|해지하지\s*않으면)/i,
      /(?:(?:사전|별도)\s*(?:통지|고지|안내|통보)\s*없|통보\s*없이)[^.\n]{0,40}(?:자동\s*갱신|자동\s*연장|자동\s*결제)/i,
      /(?:auto-?renew|automatically\s+renew)[^.\n]{0,75}(?:without\s+(?:prior\s+)?notice|unless\s+(?:you\s+)?cancel)/i,
    ],
  },
  {
    ruleId: 'GENERAL_NO_REFUND_DISCLAIMER',
    categories: ['GENERAL'],
    severity: 'HIGH',
    titleKo: '일방적 전면 면책 및 어떠한 경우에도 환불 불가',
    titleEn: 'Blanket liability disclaimer and absolute no-refund policy',
    patterns: [
      /(?:어떠한\s*경우에도|결제\s*후|이유를\s*불문하고)[^.\n]{0,45}(?:환불\s*불가|환불되지\s*않|취소[\s·ㆍ/]*환불이?\s*불가)/i,
      /(?:회사는|당사는|운영자는)[^.\n]{0,55}(?:어떠한\s*책임도\s*지지\s*않|일체의?\s*책임을?\s*면제|책임을?\s*지지\s*않는다)/i,
      /(?:non-?refundable\s+under\s+any\s+circumstances|no\s+refunds?\s+whatsoever|disclaims?\s+all\s+liability|not\s+liable\s+for\s+any\s+damages)/i,
    ],
  },
  {
    ruleId: 'GENERAL_UNILATERAL_TERMS_CHANGE',
    categories: ['GENERAL'],
    severity: 'MEDIUM',
    titleKo: '사전 고지 없는 약관·요금 일방 변경',
    titleEn: 'Unilateral modification of terms or pricing without notice',
    patterns: [
      /(?:사전\s*고지\s*없이|통지\s*없이|임의로)[^.\n]{0,40}(?:약관|요금|조건|서비스)[^.\n]{0,20}(?:변경|수정|중단)/i,
      /(?:modify|amend|change)[^.\n]{0,45}(?:terms|pricing|fees)[^.\n]{0,45}(?:without\s+(?:prior\s+)?notice|sole\s+discretion)/i,
    ],
  },
  {
    ruleId: 'GENERAL_ARBITRATION_WAIVER',
    categories: ['GENERAL', 'LABOR', 'FREELANCE'],
    severity: 'MEDIUM',
    titleKo: '강제 중재·집단소송 포기 또는 일방적 전속관할',
    titleEn: 'Mandatory arbitration, class action waiver, or one-sided venue',
    patterns: [
      /(?:강제\s*중재|집단\s*소송[^.\n]{0,20}포기|본사\s*소재지[^.\n]{0,25}전속\s*관할)/i,
      /(?:mandatory\s+(?:binding\s+)?arbitration|class\s+action\s+waiver|waive[^.\n]{0,25}jury\s+trial)/i,
    ],
  },
];

// 긴 문서(> 4,000자)에서 룰에 직접 걸리지 않더라도 반드시 남겨야 할 핵심 조항 키워드
const CORE_CLAUSE_KEYWORDS_REGEX =
  /(?:임금|급여|시급|월급|수습|주휴|연장|야간|휴일|퇴직|퇴사|해고|4대\s*보험|3\.3%|위약금|손해\s*배상|공제|보증금|월세|전세|관리비|원상\s*복구|수선|수리|청소|전입|확정\s*일자|중도\s*해지|수정|저작권|지식\s*재산|2차적|원본|포트폴리오|검수|대금|잔금|기성고|착수금|지체\s*상금|경업|자동\s*갱신|환불|면책|책임\s*제한|약관\s*변경|관할|중재|wage|salary|hourly|overtime|probation|deduct|resign|termination|liquidated\s+damages|penalty|non-?compete|security\s+deposit|rent|repair|wear\s+and\s+tear|cleaning|entry|revision|copyright|intellectual\s+property|work\s+made\s+for\s+hire|payment|net\s*\d+|acceptance|indemnif|liability|auto-?renew|refund|disclaim|arbitration|class\s+action|governing\s+law|jurisdiction)/gi;

const CLAUSE_BOUNDARY_REGEX =
  /^(?:제\s*\d+\s*조(?:\s*의\s*\d+)?|특약\s*(?:사항)?(?:\s*\d+)?|(?:article|section|clause)\s+\d+|\d+(?:\.\d+)?[.)]\s+|[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮]|\[[^\]]{1,24}\])/i;

const HEADER_ONLY_LINE_REGEX =
  /^(?:제\s*\d+\s*조(?:\s*의\s*\d+)?(?:\s*\([^)]+\))?|특약\s*사항\s*:?|(?:article|section|clause)\s+\d+(?:[.:]\s*[^\n]{0,40})?)$/i;

/**
 * 계약서 원문을 조항 단위(제N조, 번호 매기기, 영문 Section/Article, 줄바꿈 기준)로 경량 분리한다.
 */
export function splitIntoClauses(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const rawLines = normalized.split('\n');
  const clauses: string[] = [];
  let buffer: string[] = [];

  const flush = () => {
    const joined = buffer.join('\n').trim();
    if (joined) clauses.push(joined);
    buffer = [];
  };

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }

    const startsNewClause = CLAUSE_BOUNDARY_REGEX.test(line);
    const prevWasHeaderOnly =
      buffer.length === 1 && HEADER_ONLY_LINE_REGEX.test(buffer[0]);

    if (startsNewClause && buffer.length > 0 && !prevWasHeaderOnly) {
      flush();
      buffer.push(line);
    } else if (
      buffer.length > 0 &&
      !prevWasHeaderOnly &&
      buffer.join('\n').length > 260
    ) {
      // 번호 없이 길게 이어진 줄바꿈 문단도 독립 조항으로 분리
      flush();
      buffer.push(line);
    } else {
      buffer.push(line);
    }
  }
  flush();

  // 문단 분리 후에도 단일 블록이 지나치게 길면(예: 줄바꿈 없는 텍스트) 조항 마커 기준으로 재분할
  const expanded: string[] = [];
  for (const clause of clauses) {
    if (clause.length > 450) {
      const splitInline = clause
        .split(/(?=(?:제\s*\d+\s*조|(?:Article|Section|Clause)\s+\d+\b))/gi)
        .map((part) => part.trim())
        .filter(Boolean);
      if (splitInline.length > 1) {
        expanded.push(...splitInline);
        continue;
      }
    }
    expanded.push(clause);
  }

  return expanded;
}

function getLastSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const sentences = cleaned
    .split(/(?<=[.!?。다요함임]\s)/)
    .map((s) => s.trim())
    .filter(Boolean);
  const last = sentences[sentences.length - 1] ?? cleaned;
  return last.length > 160 ? last.slice(-160).trim() : last;
}

function getFirstSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const sentences = cleaned
    .split(/(?<=[.!?。다요함임]\s)/)
    .map((s) => s.trim())
    .filter(Boolean);
  const first = sentences[0] ?? cleaned;
  return first.length > 160 ? `${first.slice(0, 160).trim()}…` : first;
}

function scoreCoreKeywords(clause: string): number {
  const matches = clause.match(CORE_CLAUSE_KEYWORDS_REGEX);
  return matches ? matches.length : 0;
}

function buildLongDocumentExcerpt(
  clauses: string[],
  matchedClauseIndices: Set<number>,
  originalLength: number,
): string {
  // 목표: 4,000자 초과 문서에서 토큰 사용량을 50% 이상 절감하면서 핵심 조항 손실 최소화
  const targetCharBudget = Math.max(
    1_600,
    Math.min(Math.floor(originalLength * 0.45), 5_500),
  );

  const selectedIndices = new Set<number>();
  let usedChars = 0;

  // 1) 상단 요약/헤더 정보(보증금, 월세, 급여, 계약 당사자 등) 우선 보존 (최대 앞 2개 블록, 360자 이내)
  for (let i = 0; i < Math.min(2, clauses.length); i += 1) {
    if (usedChars + clauses[i].length <= 360 || i === 0) {
      selectedIndices.add(i);
      usedChars += clauses[i].length;
    }
  }

  // 2) 1차 룰 엔진에 매칭된 조항은 전부 포함 (예산과 무관하게 위험 후보 누락 금지)
  const matchedWithContext = new Map<number, string>();
  const sortedMatched = Array.from(matchedClauseIndices).sort((a, b) => a - b);

  for (const idx of sortedMatched) {
    const prevSentence =
      idx > 0 && !selectedIndices.has(idx - 1) && !matchedClauseIndices.has(idx - 1)
        ? getLastSentence(clauses[idx - 1])
        : '';
    const nextSentence =
      idx < clauses.length - 1 &&
      !selectedIndices.has(idx + 1) &&
      !matchedClauseIndices.has(idx + 1)
        ? getFirstSentence(clauses[idx + 1])
        : '';

    const contextChunk = [prevSentence, clauses[idx], nextSentence]
      .filter(Boolean)
      .join('\n');

    matchedWithContext.set(idx, contextChunk);
    if (!selectedIndices.has(idx)) {
      selectedIndices.add(idx);
      usedChars += contextChunk.length;
    }
  }

  // 3) 남은 예산 내에서 핵심 키워드(임금, 보증금, 해지, 손해배상, 저작권 등) 포함 문단을 밀도순 선별
  const keywordCandidates: Array<{ idx: number; score: number; len: number }> = [];
  for (let i = 0; i < clauses.length; i += 1) {
    if (selectedIndices.has(i)) continue;
    const score = scoreCoreKeywords(clauses[i]);
    if (score > 0) {
      keywordCandidates.push({ idx: i, score, len: clauses[i].length });
    }
  }

  keywordCandidates.sort((a, b) => b.score - a.score || a.idx - b.idx);

  for (const candidate of keywordCandidates) {
    if (usedChars + candidate.len > targetCharBudget) continue;
    selectedIndices.add(candidate.idx);
    usedChars += candidate.len;
  }

  // 원문 순서대로 조립하며 생략 구간은 [...]로 표시
  const orderedIndices = Array.from(selectedIndices).sort((a, b) => a - b);
  const segments: string[] = [];
  let prevIdx = -1;

  for (const idx of orderedIndices) {
    if (prevIdx !== -1 && idx > prevIdx + 1) {
      segments.push('[...]');
    }
    const textChunk = matchedWithContext.get(idx) ?? clauses[idx];
    segments.push(textChunk);
    prevIdx = idx;
  }

  if (prevIdx < clauses.length - 1) {
    segments.push('[...]');
  }

  return segments.join('\n\n');
}

/**
 * 1차 규칙 기반 독소조항 탐지 엔진.
 * - 브라우저(로딩 중 빠른 1차 안내)와 서버(Gemini 호출 전 전처리 및 긴 문서 토큰 절감) 모두에서 동작한다.
 */
export function runRuleEngine(
  text: string,
  category: ContractCategory,
  language: UiLang = 'ko',
): RuleEngineResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      matchedRules: [],
      remainingText: '',
      focusedExcerpt: '',
      stats: {
        totalClauses: 0,
        flaggedCount: 0,
        originalLength: 0,
        focusedLength: 0,
      },
    };
  }

  const clauses = splitIntoClauses(trimmed);
  const activeRules = RULE_DEFINITIONS.filter(
    (rule) =>
      rule.categories.includes(category) ||
      (category !== 'GENERAL' && rule.categories.includes('GENERAL')),
  );

  const matchedRules: MatchedRule[] = [];
  const matchedClauseIndices = new Set<number>();
  const seenRuleClause = new Set<string>();

  for (let idx = 0; idx < clauses.length; idx += 1) {
    const clauseText = clauses[idx];

    for (const rule of activeRules) {
      const hasMatch = rule.patterns.some((pattern) => pattern.test(clauseText));
      if (!hasMatch) continue;

      const isExcluded = rule.excludePatterns?.some((exclude) =>
        exclude.test(clauseText),
      );
      if (isExcluded) continue;

      const dedupeKey = `${rule.ruleId}:${idx}`;
      if (seenRuleClause.has(dedupeKey)) continue;
      seenRuleClause.add(dedupeKey);

      matchedClauseIndices.add(idx);
      matchedRules.push({
        ruleId: rule.ruleId,
        title: language === 'en' ? rule.titleEn : rule.titleKo,
        severity: rule.severity,
        clauseText,
      });
    }
  }

  // HIGH 우선 정렬
  matchedRules.sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === 'HIGH' ? -1 : 1;
  });

  const remainingClauses = clauses.filter(
    (_, idx) => !matchedClauseIndices.has(idx),
  );
  const remainingText = remainingClauses.join('\n\n');

  const isLongDocument = trimmed.length > LONG_DOCUMENT_CHAR_THRESHOLD;
  const focusedExcerpt = isLongDocument
    ? buildLongDocumentExcerpt(clauses, matchedClauseIndices, trimmed.length)
    : trimmed;

  return {
    matchedRules,
    remainingText,
    focusedExcerpt,
    stats: {
      totalClauses: clauses.length,
      flaggedCount: matchedRules.length,
      originalLength: trimmed.length,
      focusedLength: focusedExcerpt.length,
    },
  };
}

/**
 * Gemini 사용자 프롬프트에 첨부할 1차 룰 엔진 요약 문자열을 생성한다.
 */
export function formatRuleHintsForLlm(result: RuleEngineResult): string {
  if (result.matchedRules.length === 0) {
    return '[1차 룰 엔진 사전 검사 결과]\n- 명시적 패턴 매칭 없음 (단, 합법적 회색지대·필수 방어 특약 누락·상단 요약 조건을 정밀 검토하세요.)';
  }

  const lines = result.matchedRules.map(
    (rule, index) =>
      `${index + 1}. [${rule.severity}] (${rule.ruleId}) ${rule.title}\n   - 감지 원문: ${rule.clauseText.replace(/\s+/g, ' ').slice(0, 260)}`,
  );

  return `[1차 룰 엔진 사전 검사 결과 — 총 ${result.stats.totalClauses}개 조항 중 ${result.stats.flaggedCount}건 의심 패턴 감지]\n${lines.join('\n')}`;
}
