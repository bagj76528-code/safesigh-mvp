import { readFileSync } from 'node:fs';
import path from 'node:path';
import { LAW_WHITELIST_MAP } from '../src/data/lawWhitelist';
import type { QaCaseCategory, QaContractCase } from './qa-types';

const DATASET_PATH = path.resolve(
  process.cwd(),
  'qa',
  'dataset',
  'contracts-40.json',
);

const EXPECTED_TOTAL_CASES = 40;
const EXPECTED_TOTAL_CLAUSES = 100;
const EXPECTED_CATEGORY_CASES: Record<QaCaseCategory, number> = {
  labor: 16,
  lease: 14,
  terms: 6,
  clean: 4,
};
const EXPECTED_CATEGORY_CLAUSES: Record<QaCaseCategory, number> = {
  labor: 44,
  lease: 36,
  terms: 20,
  clean: 0,
};

function main(): void {
  let rawText: string;
  try {
    rawText = readFileSync(DATASET_PATH, 'utf8');
  } catch (err) {
    console.error(`[FAIL] 데이터셋 파일을 읽을 수 없습니다: ${DATASET_PATH}`);
    console.error(err);
    process.exit(1);
  }

  let cases: unknown;
  try {
    cases = JSON.parse(rawText);
  } catch (err) {
    console.error('[FAIL] JSON 파싱 오류:', err);
    process.exit(1);
  }

  if (!Array.isArray(cases)) {
    console.error('[FAIL] 최상위 JSON은 배열(QaContractCase[])이어야 합니다.');
    process.exit(1);
  }

  const typedCases = cases as QaContractCase[];
  const errors: string[] = [];

  if (typedCases.length !== EXPECTED_TOTAL_CASES) {
    errors.push(
      `총 계약서 수 불일치: 기대=${EXPECTED_TOTAL_CASES}, 실제=${typedCases.length}`,
    );
  }

  const caseCounts: Record<QaCaseCategory, number> = {
    labor: 0,
    lease: 0,
    terms: 0,
    clean: 0,
  };
  const clauseCounts: Record<QaCaseCategory, number> = {
    labor: 0,
    lease: 0,
    terms: 0,
    clean: 0,
  };

  const seenCaseIds = new Set<string>();
  const seenClauseIds = new Set<string>();
  let totalClauses = 0;

  for (let i = 0; i < typedCases.length; i += 1) {
    const c = typedCases[i];
    const prefix = `[#${i + 1} ${c?.id ?? 'UNKNOWN'}]`;

    if (!c || typeof c !== 'object') {
      errors.push(`${prefix} 객체 형식이 아닙니다.`);
      continue;
    }

    if (!c.id || typeof c.id !== 'string') {
      errors.push(`${prefix} id가 비어 있습니다.`);
    } else if (seenCaseIds.has(c.id)) {
      errors.push(`${prefix} 중복된 계약서 id: ${c.id}`);
    } else {
      seenCaseIds.add(c.id);
    }

    if (
      c.category !== 'labor' &&
      c.category !== 'lease' &&
      c.category !== 'terms' &&
      c.category !== 'clean'
    ) {
      errors.push(`${prefix} 허용되지 않는 category: ${String(c.category)}`);
      continue;
    }

    caseCounts[c.category] += 1;

    if (!c.title || typeof c.title !== 'string') {
      errors.push(`${prefix} title이 비어 있습니다.`);
    }

    if (
      !c.contractText ||
      typeof c.contractText !== 'string' ||
      c.contractText.trim().length < 80
    ) {
      errors.push(`${prefix} contractText가 비어 있거나 너무 짧습니다.`);
    }

    if (!Array.isArray(c.plantedClauses)) {
      errors.push(`${prefix} plantedClauses가 배열이 아닙니다.`);
      continue;
    }

    if (c.category === 'clean' && c.plantedClauses.length !== 0) {
      errors.push(
        `${prefix} clean 대조군은 plantedClauses가 0개여야 합니다(현재 ${c.plantedClauses.length}개).`,
      );
    }

    clauseCounts[c.category] += c.plantedClauses.length;
    totalClauses += c.plantedClauses.length;

    for (const clause of c.plantedClauses) {
      const cPrefix = `${prefix}/${clause?.clauseId ?? 'NO_CLAUSE_ID'}`;

      if (!clause.clauseId || typeof clause.clauseId !== 'string') {
        errors.push(`${cPrefix} clauseId 누락`);
      } else if (seenClauseIds.has(clause.clauseId)) {
        errors.push(`${cPrefix} 중복된 clauseId: ${clause.clauseId}`);
      } else {
        seenClauseIds.add(clause.clauseId);
      }

      if (!clause.description || typeof clause.description !== 'string') {
        errors.push(`${cPrefix} description 누락`);
      }

      if (!clause.targetSnippet || typeof clause.targetSnippet !== 'string') {
        errors.push(`${cPrefix} targetSnippet 누락`);
      } else if (!c.contractText.includes(clause.targetSnippet)) {
        errors.push(
          `${cPrefix} targetSnippet이 contractText에 포함되지 않습니다: "${clause.targetSnippet}"`,
        );
      }

      if (
        !Array.isArray(clause.expectedLawIds) ||
        clause.expectedLawIds.length === 0
      ) {
        errors.push(`${cPrefix} expectedLawIds가 비어 있습니다.`);
      } else {
        for (const lawId of clause.expectedLawIds) {
          if (!LAW_WHITELIST_MAP.has(lawId)) {
            errors.push(
              `${cPrefix} 화이트리스트에 없는 expectedLawId: "${lawId}"`,
            );
          }
        }
      }

      if (
        !Array.isArray(clause.matchKeywords) ||
        clause.matchKeywords.length < 2 ||
        clause.matchKeywords.length > 4
      ) {
        errors.push(
          `${cPrefix} matchKeywords는 2~4개여야 합니다(현재 ${clause.matchKeywords?.length ?? 0}개).`,
        );
      } else {
        for (const kw of clause.matchKeywords) {
          if (typeof kw !== 'string' || kw.trim().length === 0) {
            errors.push(`${cPrefix} 빈 matchKeyword 존재`);
          }
        }
      }
    }
  }

  if (totalClauses !== EXPECTED_TOTAL_CLAUSES) {
    errors.push(
      `plantedClauses 총합 불일치: 기대=${EXPECTED_TOTAL_CLAUSES}, 실제=${totalClauses}`,
    );
  }

  for (const cat of ['labor', 'lease', 'terms', 'clean'] as const) {
    if (caseCounts[cat] !== EXPECTED_CATEGORY_CASES[cat]) {
      errors.push(
        `카테고리(${cat}) 계약서 수 불일치: 기대=${EXPECTED_CATEGORY_CASES[cat]}, 실제=${caseCounts[cat]}`,
      );
    }
    if (clauseCounts[cat] !== EXPECTED_CATEGORY_CLAUSES[cat]) {
      errors.push(
        `카테고리(${cat}) plantedClauses 수 불일치: 기대=${EXPECTED_CATEGORY_CLAUSES[cat]}, 실제=${clauseCounts[cat]}`,
      );
    }
  }

  console.log('==============================================');
  console.log('Playn T-04 QA 데이터셋 무결성 사전 검증 결과');
  console.log('==============================================');
  console.log(`파일 경로: ${DATASET_PATH}`);
  console.log(`총 계약서 수: ${typedCases.length}건 (기준: ${EXPECTED_TOTAL_CASES}건)`);
  console.log(`총 심어 둔 조항 수: ${totalClauses}개 (기준: ${EXPECTED_TOTAL_CLAUSES}개)`);
  console.log(
    `카테고리별 분포: labor=${caseCounts.labor}건(${clauseCounts.labor}개), lease=${caseCounts.lease}건(${clauseCounts.lease}개), terms=${caseCounts.terms}건(${clauseCounts.terms}개), clean=${caseCounts.clean}건(${clauseCounts.clean}개)`,
  );
  console.log(`검수 화이트리스트 키 수: ${LAW_WHITELIST_MAP.size}개`);

  if (errors.length > 0) {
    console.error(`\n[FAIL] 총 ${errors.length}건의 오류가 발견되었습니다:`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('\n[PASS] 모든 무결성 검증(40건 / 100조항 / 화이트리스트 / 원문 포함)을 100% 통과했습니다!');
}

main();
