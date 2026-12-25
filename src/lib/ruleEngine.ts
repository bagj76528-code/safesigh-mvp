import type { ContractCategory } from '@/types/contract';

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
  patterns: readonly RegExp[];
  excludePatterns?: readonly RegExp[];
}

const RULE_DEFINITIONS: readonly RuleDefinition[] = [
  // ==================== 1. 근로·알바 (LABOR) ====================
  {
    ruleId: 'LABOR_PROBATION_UNDER_90',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '수습 기간 급여 비율(90% 미만) 확인 필요',
    patterns: [
      /수습[^.\n]{0,45}(?:^|[^\d])(?:[1-8]\d|[0-9])\s*%/i,
      /(?:^|[^\d])(?:[1-8]\d|[0-9])\s*%[^.\n]{0,30}수습/i,
      /수습[^.\n]{0,30}(?:무급|지급하지\s*않|미지급)/i,
    ],
  },
  {
    ruleId: 'LABOR_QUIT_PENALTY',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '퇴사·결근 시 금액 배상 또는 급여 공제 문구 확인 필요',
    patterns: [
      /(?:퇴사|퇴직|중도\s*해지|사전\s*통보\s*없|무단\s*결근)[^.\n]{0,70}(?:위약금|손해\s*배상|배상해야|몰수|반환|교육비)/i,
      /(?:위약금|급여\s*몰수|손해배상\s*예정)[^.\n]{0,50}(?:퇴사|퇴직|결근)/i,
    ],
  },
  {
    ruleId: 'LABOR_UNPAID_OVERTIME_HOLIDAY',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '주휴·연장·야간·휴일수당 포함 및 정산 기준 확인 필요',
    patterns: [
      /(?:주휴\s*수당|연장[\s·ㆍ/]*야간|연장\s*근로|야간\s*근로|휴일\s*근로|초과\s*근무)[^.\n]{0,65}(?:미지급|지급하지\s*않|별도[^.\n]{0,15}없|포함된\s*것으로|청구할\s*수\s*없)/i,
      /(?:포괄\s*임금)[^.\n]{0,55}(?:별도|추가)[^.\n]{0,20}(?:없|청구할\s*수\s*없|지급하지)/i,
    ],
  },
  {
    ruleId: 'LABOR_UNILATERAL_DEDUCTION',
    categories: ['LABOR'],
    severity: 'HIGH',
    titleKo: '시재 부족·파손 등 급여 일방 공제 문구 확인 필요',
    patterns: [
      /(?:시재\s*부족|기물\s*파손|손해|파손|분실|결손)[^.\n]{0,60}(?:급여|임금|월급)[^.\n]{0,25}(?:공제|차감)/i,
      /(?:사전\s*동의\s*없이)[^.\n]{0,40}(?:급여|임금)[^.\n]{0,20}(?:공제|차감)/i,
    ],
  },
  {
    ruleId: 'LABOR_BROAD_NON_COMPETE',
    categories: ['LABOR'],
    severity: 'MEDIUM',
    titleKo: '퇴사 후 동종 업종 취업 제한(경업금지) 범위 확인 필요',
    patterns: [
      /(?:퇴사\s*후|퇴직\s*후)[^.\n]{0,45}(?:동종\s*업종|경업\s*금지|취업[^.\n]{0,15}금지)/i,
    ],
  },
  {
    ruleId: 'LABOR_MISCLASSIFICATION_33',
    categories: ['LABOR'],
    severity: 'MEDIUM',
    titleKo: '3.3% 사업소득·사회보험·급여 지급일 유보 기준 확인 필요',
    patterns: [
      /(?:3\.3%|사업\s*소득\s*원천징수|4대\s*보험[^.\n]{0,20}(?:미가입|가입하지\s*않|제외))/i,
      /(?:정산\s*지연|매장\s*사정)[^.\n]{0,45}(?:지급일|급여)[^.\n]{0,25}(?:연기|지연|보류)/i,
    ],
  },

  // ==================== 2. 원룸·전월세 (LEASE) ====================
  {
    ruleId: 'LEASE_DEPOSIT_AFTER_NEW_TENANT',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '후속 세입자 입주 조건부 보증금 반환 문구 확인 필요',
    patterns: [
      /(?:신규|새로운|후속|다음)\s*(?:세입자|임차인)[^.\n]{0,55}(?:보증금|반환)/i,
      /보증금[^.\n]{0,55}(?:신규|새로운|후속|다음)\s*(?:세입자|임차인)/i,
    ],
  },
  {
    ruleId: 'LEASE_ALL_REPAIR_RESTORATION',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '수선·원상복구·생활 흔적 비용 부담 범위 확인 필요',
    patterns: [
      /(?:원상\s*복구|도배|장판|벽지\s*변색|생활\s*흔적|시설\s*수리|수선\s*비|청소\s*비)[^.\n]{0,65}(?:임차인[^.\n]{0,20}(?:전액|모두|일체|부담)|보증금에서\s*공제)/i,
      /(?:모든|일체의)\s*(?:수선|수리|하자|원상\s*복구)[^.\n]{0,45}임차인/i,
    ],
  },
  {
    ruleId: 'LEASE_EARLY_TERMINATION_PENALTY',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '중도 퇴실 시 잔여 월세·중개수수료 부담 기준 확인 필요',
    patterns: [
      /(?:중도\s*해지|중도\s*퇴실|계약\s*기간\s*중\s*퇴실)[^.\n]{0,70}(?:잔여[^.\n]{0,20}월세|중개\s*수수료|복비|위약금)/i,
    ],
  },
  {
    ruleId: 'LEASE_BLOCK_RESIDENCE_REGISTRATION',
    categories: ['LEASE'],
    severity: 'HIGH',
    titleKo: '전입신고·확정일자 제한 문구 확인 필요',
    patterns: [
      /(?:전입\s*신고|확정\s*일자)[^.\n]{0,40}(?:금지|하지\s*않|불가|제한|포기)/i,
    ],
  },
  {
    ruleId: 'LEASE_UNILATERAL_ENTRY_OR_FEE',
    categories: ['LEASE'],
    severity: 'MEDIUM',
    titleKo: '사전 연락 없는 출입 또는 정액 관리비 내역 확인 필요',
    patterns: [
      /(?:사전\s*동의\s*없이|임의로|언제든)[^.\n]{0,35}(?:출입|방문|열쇠)/i,
      /(?:정액\s*관리비|관리비)[^.\n]{0,45}(?:세부\s*내역[^.\n]{0,15}없|별도\s*정산\s*없|일방\s*인상)/i,
    ],
  },

  // ==================== 3. 프리랜서·용역 (FREELANCE) ====================
  {
    ruleId: 'FREELANCE_UNLIMITED_REVISIONS',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '수정 횟수 제한 없음·추가 비용 기준 확인 필요',
    patterns: [
      /(?:무제한\s*수정|횟수\s*제한\s*없이[^.\n]{0,20}수정|만족할\s*때까지[^.\n]{0,25}수정|무상(?:으로)?\s*무제한)/i,
      /(?:추가\s*비용\s*없이|별도\s*비용\s*없이)[^.\n]{0,35}(?:무제한|제한\s*없이)[^.\n]{0,20}수정/i,
    ],
  },
  {
    ruleId: 'FREELANCE_FULL_IP_ASSIGNMENT',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '저작권·원본 파일 귀속 시점 및 포트폴리오 범위 확인 필요',
    patterns: [
      /(?:저작권|지식\s*재산권|2차적\s*저작물|원본\s*파일)[^.\n]{0,65}(?:전면|일체|모두|잔금\s*지급\s*전|즉시)[^.\n]{0,25}(?:귀속|양도|제공)/i,
      /(?:포트폴리오)[^.\n]{0,35}(?:사용\s*금지|게시\s*금지|불가|일체\s*금지)/i,
    ],
  },
  {
    ruleId: 'FREELANCE_DELAYED_PAYMENT',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '검수·대금 지급 기한 및 장기 정산 조건 확인 필요',
    patterns: [
      /(?:검수|최종\s*승인)[^.\n]{0,55}(?:무기한|별도\s*기한\s*없|내부\s*정산\s*완료\s*후|보류할\s*수\s*있)/i,
      /(?:대금|잔금|용역비)[^.\n]{0,50}(?:60일|90일|120일|최종\s*만족\s*후)/i,
    ],
  },
  {
    ruleId: 'FREELANCE_UNCAPPED_LIABILITY',
    categories: ['FREELANCE'],
    severity: 'HIGH',
    titleKo: '손해배상 상한 미기재·책임 범위 확인 필요',
    patterns: [
      /(?:손해\s*배상|배상\s*책임)[^.\n]{0,55}(?:한도\s*없이|무제한|계약\s*금액을?\s*초과|모든\s*간접[\s·ㆍ/]*특별\s*손해)/i,
    ],
  },
  {
    ruleId: 'FREELANCE_UNILATERAL_TERMINATION',
    categories: ['FREELANCE'],
    severity: 'MEDIUM',
    titleKo: '중도 해지 시 기성고 정산·착수금 반환 기준 확인 필요',
    patterns: [
      /(?:중도\s*해지|일방\s*해지|임의\s*해지)[^.\n]{0,60}(?:착수금[^.\n]{0,20}반환|전액\s*반환|기성고[^.\n]{0,20}(?:지급하지|없))/i,
    ],
  },

  // ==================== 4. 일반약관 (GENERAL) ====================
  {
    ruleId: 'GENERAL_SILENT_AUTO_RENEWAL',
    categories: ['GENERAL', 'LEASE', 'FREELANCE'],
    severity: 'HIGH',
    titleKo: '사전 통지 없는 자동 갱신·해지 절차 확인 필요',
    patterns: [
      /(?:자동\s*갱신|자동\s*연장|자동\s*결제)[^.\n]{0,60}(?:(?:사전|별도)\s*(?:통지|고지|안내|통보)\s*없|통보\s*없이|동의\s*없이|해지하지\s*않으면|등기\s*우편)/i,
      /(?:(?:사전|별도)\s*(?:통지|고지|안내|통보)\s*없|통보\s*없이)[^.\n]{0,40}(?:자동\s*갱신|자동\s*연장|자동\s*결제)/i,
    ],
  },
  {
    ruleId: 'GENERAL_NO_REFUND_DISCLAIMER',
    categories: ['GENERAL'],
    severity: 'HIGH',
    titleKo: '전면 면책 및 환불 불가 조건 확인 필요',
    patterns: [
      /(?:어떠한\s*경우에도|결제\s*후|이유를\s*불문하고)[^.\n]{0,45}(?:환불\s*불가|환불되지\s*않|취소[\s·ㆍ/]*환불이?\s*불가)/i,
      /(?:회사는|당사는|운영자는)[^.\n]{0,55}(?:어떠한\s*책임도\s*지지\s*않|어떠한\s*손해에도\s*책임을\s*지지|일체의?\s*책임을?\s*면제|책임을?\s*지지\s*않는다)/i,
    ],
  },
  {
    ruleId: 'GENERAL_UNILATERAL_TERMS_CHANGE',
    categories: ['GENERAL'],
    severity: 'MEDIUM',
    titleKo: '사전 고지 없는 약관·조건 일방 변경 확인 필요',
    patterns: [
      /(?:사전\s*고지\s*없이|통지\s*없이|임의로)[^.\n]{0,40}(?:약관|요금|조건|서비스)[^.\n]{0,20}(?:변경|수정|중단)/i,
    ],
  },
  {
    ruleId: 'GENERAL_CONTENT_LICENSE',
    categories: ['GENERAL'],
    severity: 'HIGH',
    titleKo: '이용자 자료 영구·상업적 활용 권리 범위 확인 필요',
    patterns: [
      /(?:영구적|무상)[^.\n]{0,45}(?:AI\s*모델\s*학습|상업적\s*판매|제3자[^.\n]{0,15}판매)/i,
    ],
  },
];

const CORE_CLAUSE_KEYWORDS_REGEX =
  /(?:임금|급여|시급|월급|수습|주휴|연장|야간|휴일|퇴직|퇴사|해고|4대\s*보험|3\.3%|위약금|손해\s*배상|공제|보증금|월세|전세|관리비|원상\s*복구|수선|수리|청소|전입|확정\s*일자|중도\s*해지|수정|저작권|지식\s*재산|2차적|원본|포트폴리오|검수|대금|잔금|기성고|착수금|지체\s*상금|경업|자동\s*갱신|환불|면책|책임\s*제한|약관\s*변경|관할|중재)/gi;

const CLAUSE_BOUNDARY_REGEX =
  /^(?:제\s*\d+\s*조(?:\s*의\s*\d+)?|특약\s*(?:사항)?(?:\s*\d+)?|\d+(?:\.\d+)?[.)]\s+|[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮]|\[[^\]]{1,24}\])/i;

const HEADER_ONLY_LINE_REGEX =
  /^(?:제\s*\d+\s*조(?:\s*의\s*\d+)?(?:\s*\([^)]+\))?|특약\s*사항\s*:?)$/i;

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
      flush();
      buffer.push(line);
    } else {
      buffer.push(line);
    }
  }
  flush();

  const expanded: string[] = [];
  for (const clause of clauses) {
    if (clause.length > 450) {
      const splitInline = clause
        .split(/(?=제\s*\d+\s*조)/gi)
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
  const targetCharBudget = Math.max(
    1_600,
    Math.min(Math.floor(originalLength * 0.45), 5_500),
  );

  const selectedIndices = new Set<number>();
  let usedChars = 0;

  for (let i = 0; i < Math.min(2, clauses.length); i += 1) {
    if (usedChars + clauses[i].length <= 360 || i === 0) {
      selectedIndices.add(i);
      usedChars += clauses[i].length;
    }
  }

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

export function runRuleEngine(
  text: string,
  category: ContractCategory,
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
        title: rule.titleKo,
        severity: rule.severity,
        clauseText,
      });
    }
  }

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

export function formatRuleHintsForLlm(result: RuleEngineResult): string {
  if (result.matchedRules.length === 0) {
    return '[1차 규칙 점검 결과]\n- 명시적 패턴 매칭 없음 (단, 조건 불명확 항목·누락된 보호 문구·상단 요약 조건을 함께 검토하세요.)';
  }

  const lines = result.matchedRules.map(
    (rule, index) =>
      `${index + 1}. [${rule.severity}] (${rule.ruleId}) ${rule.title}\n   - 확인 대상 원문: ${rule.clauseText.replace(/\s+/g, ' ').slice(0, 260)}`,
  );

  return `[1차 규칙 점검 결과 — 총 ${result.stats.totalClauses}개 조항 중 ${result.stats.flaggedCount}건 우선 확인 패턴 감지]\n${lines.join('\n')}`;
}
