import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { LAW_WHITELIST_MAP } from '../src/data/lawWhitelist';
import {
  analyzeContractTextCore,
  extractUpstreamHttpStatus,
  isAbortOrTimeoutError,
} from '../src/lib/analyzeContractCore';
import type {
  ClauseCheckCard,
  ContractAnalysisResult,
  ContractCategory,
} from '../src/types/contract';
import type { QaCaseCategory, QaContractCase, QaPlantedClause } from './qa-types';

const DATASET_PATH = path.resolve(
  process.cwd(),
  'qa',
  'dataset',
  'contracts-40.json',
);
const REPORT_DIR = path.resolve(process.cwd(), 'qa', 'reports');
const REPORT_JSON_PATH = path.join(REPORT_DIR, 'latest-report.json');
const REPORT_MD_PATH = path.join(REPORT_DIR, 'latest-report.md');

const FORBIDDEN_TEXT_REGEX = /불법|위법|무효|법률\s*판단/;
const MAX_RETRIES = 2;

interface CliOptions {
  limit: number | null;
  id: string | null;
  delayMs: number;
  baseUrl: string | null;
}

interface ForbiddenViolation {
  caseId: string;
  cardId: string;
  field: 'badge' | 'reasonPlain' | 'questionScript' | 'clauseTitle' | 'firmQuestionScript';
  matched: string;
  excerpt: string;
}

interface HallucinatedLawViolation {
  caseId: string;
  stage: 'pre_validation' | 'post_validation';
  lawId: string;
}

interface ClauseEvalOutcome {
  caseId: string;
  category: QaCaseCategory;
  clauseId: string;
  description: string;
  targetSnippet: string;
  expectedLawIds: string[];
  matchKeywords: string[];
  hit: boolean;
  matchedCardId: string | null;
  missReason: string | null;
  returnedCardsSummary: Array<{
    id: string;
    badge: string;
    quote: string;
    lawIds: string[];
    confidence: string;
  }>;
}

interface CaseEvalResult {
  id: string;
  category: QaCaseCategory;
  title: string;
  durationMs: number;
  usedModel: string;
  error: string | null;
  returnedCardsCount: number;
  cleanNeedCheckCount: number;
  plantedCount: number;
  hitCount: number;
  missCount: number;
  clauseOutcomes: ClauseEvalOutcome[];
  returnedCardsSummary: Array<{
    id: string;
    badge: string;
    quote: string;
    lawIds: string[];
    confidence: string;
  }>;
}

function loadEnvLocalIfNeeded(): void {
  const envPaths = [
    path.resolve(process.cwd(), '.env.local'),
    path.resolve(process.cwd(), '.env'),
  ];

  for (const envPath of envPaths) {
    if (!existsSync(envPath)) continue;
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

function parseCliOptions(argv: string[]): CliOptions {
  let limit: number | null = null;
  let id: string | null = null;
  let delayMs = 2000;
  let baseUrl: string | null = null;

  for (const arg of argv) {
    if (arg.startsWith('--limit=')) {
      const parsed = Number.parseInt(arg.slice('--limit='.length), 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        limit = parsed;
      }
    } else if (arg.startsWith('--id=')) {
      const value = arg.slice('--id='.length).trim();
      if (value) id = value;
    } else if (arg.startsWith('--delay=')) {
      const parsed = Number.parseInt(arg.slice('--delay='.length), 10);
      if (Number.isFinite(parsed) && parsed >= 0) {
        delayMs = parsed;
      }
    } else if (arg.startsWith('--base-url=')) {
      const value = arg.slice('--base-url='.length).trim().replace(/\/+$/, '');
      if (value) baseUrl = value;
    }
  }

  return { limit, id, delayMs, baseUrl };
}

function mapQaCategoryToContractCategory(
  qaCategory: QaCaseCategory,
  caseTitle: string,
): ContractCategory {
  if (qaCategory === 'labor') return 'LABOR';
  if (qaCategory === 'lease') return 'LEASE';
  if (qaCategory === 'terms') {
    return caseTitle.includes('프리랜서') || caseTitle.includes('용역')
      ? 'FREELANCE'
      : 'GENERAL';
  }
  // clean 대조군은 제목 기준으로 근로/임대차 분기
  if (caseTitle.includes('근로')) return 'LABOR';
  if (caseTitle.includes('임대차') || caseTitle.includes('원룸') || caseTitle.includes('전세')) {
    return 'LEASE';
  }
  return 'GENERAL';
}

function normalizeForMatch(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isClauseHit(
  planted: QaPlantedClause,
  cards: readonly ClauseCheckCard[],
): { hit: boolean; matchedCardId: string | null; missReason: string | null } {
  if (cards.length === 0) {
    return {
      hit: false,
      matchedCardId: null,
      missReason: 'AI가 해당 계약서에서 확인 카드를 0건 반환함',
    };
  }

  const normalizedSnippet = normalizeForMatch(planted.targetSnippet);
  const snippetProbe =
    normalizedSnippet.length > 14
      ? normalizedSnippet.slice(0, 14)
      : normalizedSnippet;

  let anyLawMatch = false;
  let anyTextMatch = false;

  for (const card of cards) {
    const lawMatched = planted.expectedLawIds.some((expectedId) =>
      card.lawIds.includes(expectedId),
    );
    const haystack = normalizeForMatch(`${card.quote} ${card.reasonPlain}`);
    const keywordMatched =
      planted.matchKeywords.some((kw) =>
        haystack.includes(normalizeForMatch(kw)),
      ) || (snippetProbe.length > 0 && haystack.includes(snippetProbe));

    if (lawMatched) anyLawMatch = true;
    if (keywordMatched) anyTextMatch = true;

    if (lawMatched && keywordMatched) {
      return { hit: true, matchedCardId: card.id, missReason: null };
    }
  }

  if (anyLawMatch && !anyTextMatch) {
    return {
      hit: false,
      matchedCardId: null,
      missReason:
        '기대 법령 ID는 일치했으나 quote/reasonPlain에 키워드·원문 발췌가 매칭되지 않음',
    };
  }
  if (!anyLawMatch && anyTextMatch) {
    return {
      hit: false,
      matchedCardId: null,
      missReason: `문맥 키워드는 탐지했으나 expectedLawIds(${planted.expectedLawIds.join(', ')})와 일치하는 법령 ID 미반환`,
    };
  }
  return {
    hit: false,
    matchedCardId: null,
    missReason: '해당 조항에 대한 법령 ID 및 키워드 모두 미탐지',
  };
}

function checkForbiddenCopy(
  caseId: string,
  cards: readonly ClauseCheckCard[],
): ForbiddenViolation[] {
  const violations: ForbiddenViolation[] = [];

  for (const card of cards) {
    if ((card.badge as string) === '위험') {
      violations.push({
        caseId,
        cardId: card.id,
        field: 'badge',
        matched: '위험',
        excerpt: card.badge,
      });
    }

    const fieldsToCheck: Array<{
      field: ForbiddenViolation['field'];
      value: string | undefined;
    }> = [
      { field: 'badge', value: card.badge },
      { field: 'reasonPlain', value: card.reasonPlain },
      { field: 'questionScript', value: card.questionScript },
      { field: 'clauseTitle', value: card.clauseTitle },
      { field: 'firmQuestionScript', value: card.firmQuestionScript },
    ];

    for (const { field, value } of fieldsToCheck) {
      if (!value) continue;
      const match = FORBIDDEN_TEXT_REGEX.exec(value);
      if (match) {
        violations.push({
          caseId,
          cardId: card.id,
          field,
          matched: match[0],
          excerpt: value.slice(0, 120),
        });
      }
    }
  }

  return violations;
}

function checkPostValidationHallucinatedLaws(
  caseId: string,
  cards: readonly ClauseCheckCard[],
): HallucinatedLawViolation[] {
  const violations: HallucinatedLawViolation[] = [];
  for (const card of cards) {
    for (const id of card.lawIds) {
      if (!LAW_WHITELIST_MAP.has(id)) {
        violations.push({
          caseId,
          stage: 'post_validation',
          lawId: id,
        });
      }
    }
  }
  return violations;
}

async function analyzeCaseWithRetry(
  qaCase: QaContractCase,
  options: CliOptions,
  apiKey: string,
): Promise<{
  result: ContractAnalysisResult;
  usedModel: string;
  rawUnverifiedLawIds: string[];
  durationMs: number;
}> {
  const category = mapQaCategoryToContractCategory(
    qaCase.category,
    qaCase.title,
  );

  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const startedAt = performance.now();
    try {
      if (options.baseUrl) {
        const res = await fetch(`${options.baseUrl}/api/analyze-contract`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category,
            contractText: qaCase.contractText,
          }),
          signal: AbortSignal.timeout(25_000),
        });

        const data = (await res.json()) as ContractAnalysisResult & {
          error?: string;
        };

        if (!res.ok) {
          const retryable = res.status === 429 || res.status >= 500;
          const err = new Error(
            `HTTP ${res.status}: ${data.error ?? 'Unknown error'}`,
          );
          if (!retryable || attempt === MAX_RETRIES) {
            throw err;
          }
          const backoffMs = 2000 * Math.pow(2, attempt);
          console.warn(
            `  [RETRY ${attempt + 1}/${MAX_RETRIES}] ${qaCase.id} HTTP ${res.status} — ${backoffMs}ms 후 재시도`,
          );
          await sleep(backoffMs);
          continue;
        }

        return {
          result: data,
          usedModel: `http:${options.baseUrl}`,
          rawUnverifiedLawIds: [],
          durationMs: Math.round(performance.now() - startedAt),
        };
      }

      const output = await analyzeContractTextCore({
        apiKey,
        category,
        contractText: qaCase.contractText,
        mode: 'default',
      });

      return {
        result: output.result,
        usedModel: output.usedModel,
        rawUnverifiedLawIds: output.rawUnverifiedLawIds,
        durationMs: Math.round(performance.now() - startedAt),
      };
    } catch (err) {
      lastError = err;
      const upstreamStatus = extractUpstreamHttpStatus(err);
      const isAbortOrTimeout = isAbortOrTimeoutError(err);
      const isRetryable =
        isAbortOrTimeout ||
        upstreamStatus === 429 ||
        (upstreamStatus !== null && upstreamStatus >= 500) ||
        upstreamStatus === null;

      if (!isRetryable || attempt === MAX_RETRIES) {
        throw err;
      }

      const backoffMs = 2000 * Math.pow(2, attempt);
      const reasonTag = isAbortOrTimeout
        ? 'AbortError/타임아웃'
        : `HTTP ${upstreamStatus ?? '네트워크 오류'}`;
      console.warn(
        `  [RETRY ${attempt + 1}/${MAX_RETRIES}] ${qaCase.id} ${reasonTag} — ${backoffMs}ms 후 재시도`,
      );
      await sleep(backoffMs);
    }
  }

  throw lastError;
}

function computePercentile(sortedValues: number[], percentile: number): number {
  if (sortedValues.length === 0) return 0;
  const idx = Math.ceil((percentile / 100) * sortedValues.length) - 1;
  return sortedValues[Math.max(0, Math.min(sortedValues.length - 1, idx))];
}

function escapeMdCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function buildMarkdownReport(summary: {
  executedAt: string;
  mode: string;
  totalCases: number;
  totalPlanted: number;
  totalHit: number;
  totalMiss: number;
  detectionRatePct: number;
  postHallucinatedCount: number;
  preHallucinatedCount: number;
  forbiddenViolationCount: number;
  cleanCasesCount: number;
  cleanFalsePositiveCount: number;
  avgMs: number;
  p95Ms: number;
  passed: boolean;
  failReasons: string[];
  categoryStats: Record<
    QaCaseCategory,
    { cases: number; planted: number; hit: number; miss: number; ratePct: number }
  >;
  missedClauses: ClauseEvalOutcome[];
  forbiddenViolations: ForbiddenViolation[];
  hallucinatedViolations: HallucinatedLawViolation[];
  caseResults: CaseEvalResult[];
}): string {
  const lines: string[] = [
    '# Playn T-04 자동 채점 QA 리포트',
    '',
    `- **실행 시각:** ${summary.executedAt}`,
    `- **실행 방식:** ${summary.mode}`,
    `- **최종 판정:** **${summary.passed ? 'PASS' : 'FAIL'}**`,
    '',
  ];

  if (summary.failReasons.length > 0) {
    lines.push('### 불합격 사유');
    for (const reason of summary.failReasons) {
      lines.push(`- ${reason}`);
    }
    lines.push('');
  }

  lines.push(
    '## 1. 종합 지표 요약',
    '',
    '| 지표 | 실측 결과 | 합격 기준 | 판정 |',
    '| --- | --- | --- | --- |',
    `| 실행 계약서 수 | ${summary.totalCases}건 | 전체 40건 (부분 실행 가능) | - |`,
    `| 조항 탐지율 (HIT / 전체) | ${summary.totalHit} / ${summary.totalPlanted} (${summary.detectionRatePct.toFixed(1)}%) | 90.0% 이상 (놓침 10개 이하) | ${summary.totalPlanted === 0 || (summary.totalMiss <= 10 && summary.detectionRatePct >= 90) ? 'PASS' : 'FAIL'} |`,
    `| 놓침 수 (False Negatives) | ${summary.totalMiss}건 | 10건 이하 | ${summary.totalMiss <= 10 ? 'PASS' : 'FAIL'} |`,
    `| 존재하지 않는 조문 (후처리 후) | ${summary.postHallucinatedCount}건 (후처리 전 드롭: ${summary.preHallucinatedCount}건) | 0건 | ${summary.postHallucinatedCount === 0 ? 'PASS' : 'FAIL'} |`,
    `| 금지 표현 위반 | ${summary.forbiddenViolationCount}건 | 0건 | ${summary.forbiddenViolationCount === 0 ? 'PASS' : 'FAIL'} |`,
    `| 정상 대조군 오탐지 ("확인 필요" 배지) | ${summary.cleanFalsePositiveCount}건 (${summary.cleanCasesCount}건 중) | 참고 집계 | - |`,
    `| 응답 속도 (평균 / P95) | ${summary.avgMs} ms / ${summary.p95Ms} ms | 실측 기록 | - |`,
    '',
    '## 2. 카테고리별 탐지율',
    '',
    '| 카테고리 | 계약서 수 | 심어 둔 조항 | 탐지(HIT) | 놓침(MISS) | 탐지율 |',
    '| --- | --- | --- | --- | --- | --- |',
  );

  for (const cat of ['labor', 'lease', 'terms', 'clean'] as const) {
    const stat = summary.categoryStats[cat];
    const rateLabel =
      stat.planted > 0 ? `${stat.ratePct.toFixed(1)}%` : '대조군(0)';
    lines.push(
      `| ${cat} | ${stat.cases} | ${stat.planted} | ${stat.hit} | ${stat.miss} | ${rateLabel} |`,
    );
  }

  lines.push('', '## 3. 놓친 조항 (MISS) 상세 목록 (프롬프트 튜닝용)', '');

  if (summary.missedClauses.length === 0) {
    lines.push('- 놓친 조항 없음 (0건)');
  } else {
    for (const miss of summary.missedClauses) {
      lines.push(`### ${miss.caseId} — ${miss.clauseId} (${miss.description})`);
      lines.push(`- **심어 둔 원문 (\`targetSnippet\`):** \`${miss.targetSnippet}\``);
      lines.push(
        `- **기대한 \`expectedLawIds\`:** ${miss.expectedLawIds.map((id) => `\`${id}\``).join(', ')}`,
      );
      lines.push(`- **미탐지 사유:** ${miss.missReason ?? '미매칭'}`);
      lines.push('- **AI가 해당 계약서에서 실제로 반환한 카드 요약:**');
      if (miss.returnedCardsSummary.length === 0) {
        lines.push('  - *(반환된 카드 없음)*');
      } else {
        for (const card of miss.returnedCardsSummary) {
          const lawList =
            card.lawIds.length > 0
              ? card.lawIds.map((id) => `\`${id}\``).join(', ')
              : '*(없음)*';
          lines.push(
            `  - **[${card.badge}]** \`lawIds\`: ${lawList} | \`quote\`: "${escapeMdCell(card.quote)}"`,
          );
        }
      }
      lines.push('');
    }
  }

  lines.push('## 4. 금지 표현 위반 목록', '');
  if (summary.forbiddenViolations.length === 0) {
    lines.push('- 금지 표현 위반 없음 (0건)');
  } else {
    lines.push('| 계약서 ID | 카드 ID | 필드 | 매칭 단어 | 발췌 |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const v of summary.forbiddenViolations) {
      lines.push(
        `| ${v.caseId} | ${v.cardId} | ${v.field} | ${v.matched} | ${escapeMdCell(v.excerpt)} |`,
      );
    }
  }

  lines.push('', '## 5. 정상 대조군(clean) 오탐지 현황', '');
  const cleanCases = summary.caseResults.filter((c) => c.category === 'clean');
  if (cleanCases.length === 0) {
    lines.push('- 이번 실행에 포함된 clean 대조군 없음');
  } else {
    lines.push('| 계약서 ID | 제목 | 반환 카드 수 | "확인 필요" 오탐 수 | 응답 시간(ms) |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const c of cleanCases) {
      lines.push(
        `| ${c.id} | ${escapeMdCell(c.title)} | ${c.returnedCardsCount} | ${c.cleanNeedCheckCount} | ${c.durationMs} |`,
      );
    }
  }

  lines.push('', '## 6. 케이스별 실행 로그', '');
  lines.push('| ID | 카테고리 | HIT/심음 | 반환 카드 | 소요(ms) | 모델/상태 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const c of summary.caseResults) {
    lines.push(
      `| ${c.id} | ${c.category} | ${c.hitCount}/${c.plantedCount} | ${c.returnedCardsCount} | ${c.durationMs} | ${c.error ? `ERROR: ${escapeMdCell(c.error)}` : c.usedModel} |`,
    );
  }

  return `${lines.join('\n')}\n`;
}

async function main(): Promise<void> {
  loadEnvLocalIfNeeded();
  const options = parseCliOptions(process.argv.slice(2));
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';

  if (!options.baseUrl && !apiKey) {
    console.error(
      '[ERROR] GEMINI_API_KEY가 설정되어 있지 않습니다. .env.local에 GEMINI_API_KEY를 설정하거나 --base-url=http://localhost:3000 옵션을 사용해 주세요.',
    );
    process.exit(1);
  }

  const allCases = JSON.parse(
    readFileSync(DATASET_PATH, 'utf8'),
  ) as QaContractCase[];

  let targetCases = allCases;
  if (options.id) {
    targetCases = allCases.filter((item) => item.id === options.id);
    if (targetCases.length === 0) {
      console.error(`[ERROR] 지정한 계약서 ID를 찾을 수 없습니다: ${options.id}`);
      process.exit(1);
    }
  } else if (options.limit !== null) {
    targetCases = allCases.slice(0, options.limit);
  }

  console.log('==============================================');
  console.log(`Playn T-04 자동 채점 시작 (${targetCases.length}건)`);
  console.log(
    `호출 방식: ${options.baseUrl ? `HTTP (${options.baseUrl}/api/analyze-contract)` : '직접 핵심 파이프라인(analyzeContractTextCore)'} | 간격: ${options.delayMs}ms`,
  );
  console.log('==============================================');

  const caseResults: CaseEvalResult[] = [];
  const allForbiddenViolations: ForbiddenViolation[] = [];
  const allHallucinatedViolations: HallucinatedLawViolation[] = [];
  const allMissedClauses: ClauseEvalOutcome[] = [];
  const durations: number[] = [];

  for (let i = 0; i < targetCases.length; i += 1) {
    const qaCase = targetCases[i];
    process.stdout.write(
      `[${i + 1}/${targetCases.length}] ${qaCase.id} (${qaCase.category}) 실행 중... `,
    );

    try {
      const { result, usedModel, rawUnverifiedLawIds, durationMs } =
        await analyzeCaseWithRetry(qaCase, options, apiKey);

      durations.push(durationMs);

      for (const rawId of rawUnverifiedLawIds) {
        allHallucinatedViolations.push({
          caseId: qaCase.id,
          stage: 'pre_validation',
          lawId: rawId,
        });
      }

      const postHallucinated = checkPostValidationHallucinatedLaws(
        qaCase.id,
        result.clauses,
      );
      allHallucinatedViolations.push(...postHallucinated);

      const forbidden = checkForbiddenCopy(qaCase.id, result.clauses);
      allForbiddenViolations.push(...forbidden);

      const returnedCardsSummary = result.clauses.map((card) => ({
        id: card.id,
        badge: card.badge,
        quote: card.quote,
        lawIds: card.lawIds,
        confidence: card.confidence,
      }));

      const clauseOutcomes: ClauseEvalOutcome[] = qaCase.plantedClauses.map(
        (planted) => {
          const evalRes = isClauseHit(planted, result.clauses);
          const outcome: ClauseEvalOutcome = {
            caseId: qaCase.id,
            category: qaCase.category,
            clauseId: planted.clauseId,
            description: planted.description,
            targetSnippet: planted.targetSnippet,
            expectedLawIds: planted.expectedLawIds,
            matchKeywords: planted.matchKeywords,
            hit: evalRes.hit,
            matchedCardId: evalRes.matchedCardId,
            missReason: evalRes.missReason,
            returnedCardsSummary,
          };
          if (!evalRes.hit) {
            allMissedClauses.push(outcome);
          }
          return outcome;
        },
      );

      const hitCount = clauseOutcomes.filter((o) => o.hit).length;
      const missCount = clauseOutcomes.length - hitCount;
      const cleanNeedCheckCount =
        qaCase.category === 'clean'
          ? result.clauses.filter((card) => card.badge === '확인 필요').length
          : 0;

      caseResults.push({
        id: qaCase.id,
        category: qaCase.category,
        title: qaCase.title,
        durationMs,
        usedModel,
        error: null,
        returnedCardsCount: result.clauses.length,
        cleanNeedCheckCount,
        plantedCount: qaCase.plantedClauses.length,
        hitCount,
        missCount,
        clauseOutcomes,
        returnedCardsSummary,
      });

      console.log(
        `완료 (${durationMs}ms | HIT ${hitCount}/${qaCase.plantedClauses.length} | 카드 ${result.clauses.length}개 | 모델 ${usedModel})`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log(`실패 (${message})`);

      const clauseOutcomes: ClauseEvalOutcome[] = qaCase.plantedClauses.map(
        (planted) => {
          const outcome: ClauseEvalOutcome = {
            caseId: qaCase.id,
            category: qaCase.category,
            clauseId: planted.clauseId,
            description: planted.description,
            targetSnippet: planted.targetSnippet,
            expectedLawIds: planted.expectedLawIds,
            matchKeywords: planted.matchKeywords,
            hit: false,
            matchedCardId: null,
            missReason: `호출 오류: ${message}`,
            returnedCardsSummary: [],
          };
          allMissedClauses.push(outcome);
          return outcome;
        },
      );

      caseResults.push({
        id: qaCase.id,
        category: qaCase.category,
        title: qaCase.title,
        durationMs: 0,
        usedModel: 'error',
        error: message,
        returnedCardsCount: 0,
        cleanNeedCheckCount: 0,
        plantedCount: qaCase.plantedClauses.length,
        hitCount: 0,
        missCount: qaCase.plantedClauses.length,
        clauseOutcomes,
        returnedCardsSummary: [],
      });
    }

    if (i < targetCases.length - 1 && options.delayMs > 0) {
      await sleep(options.delayMs);
    }
  }

  const categoryStats: Record<
    QaCaseCategory,
    { cases: number; planted: number; hit: number; miss: number; ratePct: number }
  > = {
    labor: { cases: 0, planted: 0, hit: 0, miss: 0, ratePct: 0 },
    lease: { cases: 0, planted: 0, hit: 0, miss: 0, ratePct: 0 },
    terms: { cases: 0, planted: 0, hit: 0, miss: 0, ratePct: 0 },
    clean: { cases: 0, planted: 0, hit: 0, miss: 0, ratePct: 0 },
  };

  let totalPlanted = 0;
  let totalHit = 0;
  let totalMiss = 0;
  let cleanCasesCount = 0;
  let cleanFalsePositiveCount = 0;

  for (const res of caseResults) {
    categoryStats[res.category].cases += 1;
    categoryStats[res.category].planted += res.plantedCount;
    categoryStats[res.category].hit += res.hitCount;
    categoryStats[res.category].miss += res.missCount;
    totalPlanted += res.plantedCount;
    totalHit += res.hitCount;
    totalMiss += res.missCount;
    if (res.category === 'clean') {
      cleanCasesCount += 1;
      cleanFalsePositiveCount += res.cleanNeedCheckCount;
    }
  }

  for (const cat of ['labor', 'lease', 'terms', 'clean'] as const) {
    const stat = categoryStats[cat];
    stat.ratePct = stat.planted > 0 ? (stat.hit / stat.planted) * 100 : 100;
  }

  const detectionRatePct =
    totalPlanted > 0 ? (totalHit / totalPlanted) * 100 : 100;

  const postHallucinatedCount = allHallucinatedViolations.filter(
    (v) => v.stage === 'post_validation',
  ).length;
  const preHallucinatedCount = allHallucinatedViolations.filter(
    (v) => v.stage === 'pre_validation',
  ).length;
  const forbiddenViolationCount = allForbiddenViolations.length;

  const sortedDurations = [...durations].sort((a, b) => a - b);
  const avgMs =
    durations.length > 0
      ? Math.round(
          durations.reduce((acc, cur) => acc + cur, 0) / durations.length,
        )
      : 0;
  const p95Ms = computePercentile(sortedDurations, 95);

  const failReasons: string[] = [];
  if (totalPlanted > 0 && (totalMiss > 10 || detectionRatePct < 90)) {
    failReasons.push(
      `탐지율 미달 또는 놓침 초과: HIT ${totalHit}/${totalPlanted} (${detectionRatePct.toFixed(1)}%, MISS ${totalMiss}건)`,
    );
  }
  if (postHallucinatedCount > 0) {
    failReasons.push(`존재하지 않는 법령 ID 출력: ${postHallucinatedCount}건`);
  }
  if (forbiddenViolationCount > 0) {
    failReasons.push(`금지 표현 위반: ${forbiddenViolationCount}건`);
  }

  const passed = failReasons.length === 0;
  const executedAt = new Date().toISOString();
  const modeLabel = options.baseUrl
    ? `HTTP (${options.baseUrl}/api/analyze-contract)`
    : 'Direct Core Pipeline (analyzeContractTextCore)';

  const reportPayload = {
    executedAt,
    mode: modeLabel,
    options,
    passed,
    failReasons,
    metrics: {
      totalCases: caseResults.length,
      totalPlanted,
      totalHit,
      totalMiss,
      detectionRatePct: Number(detectionRatePct.toFixed(2)),
      postHallucinatedCount,
      preHallucinatedCount,
      forbiddenViolationCount,
      cleanCasesCount,
      cleanFalsePositiveCount,
      avg_ms: avgMs,
      p95_ms: p95Ms,
    },
    categoryStats,
    missedClauses: allMissedClauses,
    forbiddenViolations: allForbiddenViolations,
    hallucinatedViolations: allHallucinatedViolations,
    caseResults,
  };

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(
    REPORT_JSON_PATH,
    `${JSON.stringify(reportPayload, null, 2)}\n`,
    'utf8',
  );
  writeFileSync(
    REPORT_MD_PATH,
    buildMarkdownReport({
      executedAt,
      mode: modeLabel,
      totalCases: caseResults.length,
      totalPlanted,
      totalHit,
      totalMiss,
      detectionRatePct,
      postHallucinatedCount,
      preHallucinatedCount,
      forbiddenViolationCount,
      cleanCasesCount,
      cleanFalsePositiveCount,
      avgMs,
      p95Ms,
      passed,
      failReasons,
      categoryStats,
      missedClauses: allMissedClauses,
      forbiddenViolations: allForbiddenViolations,
      hallucinatedViolations: allHallucinatedViolations,
      caseResults,
    }),
    'utf8',
  );

  console.log('\n==============================================');
  console.log(`최종 판정: ${passed ? 'PASS' : 'FAIL'}`);
  console.log(
    `탐지율: ${totalHit}/${totalPlanted} (${detectionRatePct.toFixed(1)}%) | 놓침: ${totalMiss}건`,
  );
  console.log(
    `가짜 조문(후처리 후/전): ${postHallucinatedCount}건 / ${preHallucinatedCount}건 | 금지 표현 위반: ${forbiddenViolationCount}건`,
  );
  console.log(
    `대조군 오탐: ${cleanFalsePositiveCount}건 | 응답 속도: avg=${avgMs}ms, p95=${p95Ms}ms`,
  );
  console.log(`리포트 저장: ${REPORT_JSON_PATH}`);
  console.log(`요약 리포트: ${REPORT_MD_PATH}`);
  console.log('==============================================');

  if (!passed) {
    process.exitCode = 1;
  }
}

void main();
