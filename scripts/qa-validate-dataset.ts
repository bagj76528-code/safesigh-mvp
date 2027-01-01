import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  LAW_WHITELIST_MAP,
  filterVerifiedLawIds,
} from '../src/data/lawWhitelist';
import { isBuiltInMockSampleText, getMockContractSamples } from '../src/lib/mockSamples';
import { validateAndNormalizeAnalysis } from '../src/lib/validateAnalysis';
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

export function runEdgeCaseTests(): void {
  console.log('\n==============================================');
  console.log('Playn 정규화·가드레일 엣지케이스 단위 검증 (5건)');
  console.log('==============================================');

  const tests: ReadonlyArray<{ name: string; fn: () => void }> = [
    {
      name: 'Edge Case 1 — Hallucinated & malformed lawIds + confidence downgrade',
      fn: () => {
        const filtered = filterVerifiedLawIds([
          'FAKE_999',
          '',
          null,
          123,
          '  LSA_20  ',
          'LSA_20',
        ]);
        assert.deepStrictEqual(filtered, ['LSA_20']);

        const normalized = validateAndNormalizeAnalysis({
          status: 'OK',
          clauses: [
            {
              badge: '확인 필요',
              quote: '지각 시 벌금 5만 원을 급여에서 공제한다.',
              reasonPlain: '위약금 예정 금지 기준과 맞는지 확인이 필요합니다.',
              lawIds: ['FAKE_999'],
              confidence: '높음',
            },
          ],
        });

        assert.ok(normalized !== null);
        assert.strictEqual(normalized.clauses.length, 1);
        assert.deepStrictEqual(normalized.clauses[0].lawIds, []);
        assert.strictEqual(normalized.clauses[0].lawIds.length, 0);
        assert.strictEqual(normalized.clauses[0].confidence, '직접 확인 필요');
      },
    },
    {
      name: 'Edge Case 2 — Forbidden copy sanitization & legacy HIGH badge mapping',
      fn: () => {
        const forbiddenPattern = /불법|위법|무효|법률\s*판단|독소\s*조항|3초만/;
        const normalized = validateAndNormalizeAnalysis({
          status: 'OK',
          summary:
            '3초만 확인하세요. 독소조항이 포함되어 불법 및 위법 소지로 무효라는 법률 판단 결과입니다.',
          clauses: [
            {
              riskLevel: 'HIGH',
              clauseTitle: '독소조항 및 불법·위법 무효 조항 (법률 판단 · 3초만)',
              quote: '퇴사 30일 전 미통보 시 손해배상금 300만 원을 배상한다.',
              reasonPlain:
                '이 독소조항은 불법이자 위법이므로 무효라는 법률 판단이니 3초만 읽어 보세요.',
              lawIds: ['LSA_20'],
              confidence: '높음',
              questionScript:
                '3초만 여쭙겠습니다. 이 독소조항이 불법·위법이라 무효라는 법률 판단이 맞나요?',
              firmQuestionScript:
                '법률 판단상 불법·위법으로 무효인 독소조항이므로 3초만 검토 후 삭제 요청드립니다.',
            },
          ],
        });

        assert.ok(normalized !== null);
        assert.strictEqual(normalized.clauses.length, 1);

        const card = normalized.clauses[0];
        assert.strictEqual(card.badge, '확인 필요');
        assert.strictEqual(card.riskLevel, 'HIGH');
        assert.ok(
          typeof card.clauseTitle === 'string' && card.clauseTitle.length > 0,
        );
        assert.ok(
          typeof card.firmQuestionScript === 'string' &&
            card.firmQuestionScript.length > 0,
        );

        const checkedFields: ReadonlyArray<[string, string]> = [
          ['summary', normalized.summary],
          ['badge', card.badge],
          ['clauseTitle', card.clauseTitle],
          ['reasonPlain', card.reasonPlain],
          ['questionScript', card.questionScript],
          ['firmQuestionScript', card.firmQuestionScript],
        ];

        for (const [fieldName, fieldValue] of checkedFields) {
          assert.ok(
            fieldValue.trim().length > 0,
            `${fieldName} must not be empty after sanitization`,
          );
          assert.doesNotMatch(
            fieldValue,
            forbiddenPattern,
            `Forbidden copy leaked in ${fieldName}: "${fieldValue}"`,
          );
        }
      },
    },
    {
      name: 'Edge Case 3 — Malformed / invalid / UNREADABLE boundary inputs',
      fn: () => {
        assert.strictEqual(validateAndNormalizeAnalysis(null), null);
        assert.strictEqual(
          validateAndNormalizeAnalysis({ status: 'UNKNOWN' }),
          null,
        );

        const unreadable = validateAndNormalizeAnalysis(
          {
            status: 'UNREADABLE',
            unreadablePages: [-1, 0, 3, 2, 2, 99],
          },
          'default',
          3,
        );

        assert.ok(unreadable !== null);
        assert.strictEqual(unreadable.status, 'UNREADABLE');
        assert.deepStrictEqual(unreadable.unreadablePages, [2, 3]);
        assert.deepStrictEqual(unreadable.clauses, []);
        assert.strictEqual(unreadable.overallStatus, 'WARNING');
      },
    },
    {
      name: 'Edge Case 4 — Senior mode 3-card cap vs default mode retention',
      fn: () => {
        const sixHighClauses = Array.from({ length: 6 }, (_, idx) => ({
          badge: '확인 필요',
          clauseTitle: `확인 항목 ${idx + 1}`,
          quote: `제${idx + 1}조 서명 전 확인이 필요한 계약서 원문 문장입니다.`,
          reasonPlain: `제${idx + 1}조의 적용 기준과 조건을 사전에 확인할 필요가 있습니다.`,
          lawIds: ['LSA_20'],
          confidence: '높음',
        }));

        const defaultModeResult = validateAndNormalizeAnalysis(
          { status: 'OK', clauses: sixHighClauses },
          'default',
        );
        assert.ok(defaultModeResult !== null);
        assert.strictEqual(defaultModeResult.clauses.length, 6);
        assert.strictEqual(defaultModeResult.riskCount.high, 6);
        assert.strictEqual(defaultModeResult.overallStatus, 'DANGER');

        const seniorModeResult = validateAndNormalizeAnalysis(
          { status: 'OK', clauses: sixHighClauses },
          'senior',
        );
        assert.ok(seniorModeResult !== null);
        assert.strictEqual(seniorModeResult.clauses.length, 3);
        assert.strictEqual(seniorModeResult.riskCount.high, 3);
        assert.strictEqual(seniorModeResult.overallStatus, 'DANGER');
      },
    },
    {
      name: 'Edge Case 5 — Empty/whitespace clauses & default questionScript fallback',
      fn: () => {
        const emptyClausesResult = validateAndNormalizeAnalysis({
          status: 'OK',
          clauses: [null, { quote: '   ', reasonPlain: '   ' }],
        });

        assert.ok(emptyClausesResult !== null);
        assert.deepStrictEqual(emptyClausesResult.clauses, []);
        assert.strictEqual(emptyClausesResult.overallStatus, 'SAFE');
        assert.deepStrictEqual(emptyClausesResult.riskCount, {
          high: 0,
          medium: 0,
          low: 0,
        });
        assert.ok(emptyClausesResult.summary.trim().length > 0);

        const defaultQuestionResult = validateAndNormalizeAnalysis({
          status: 'OK',
          clauses: [
            {
              badge: '참고',
              quote: '수습 기간 3개월 동안 급여의 90%를 지급한다.',
              reasonPlain: '1년 이상 근로계약 요건을 충족하는지 확인해 보세요.',
              lawIds: ['MWA_06'],
              questionScript: '   ',
            },
          ],
        });

        assert.ok(defaultQuestionResult !== null);
        assert.strictEqual(defaultQuestionResult.clauses.length, 1);
        const fallbackScript = defaultQuestionResult.clauses[0].questionScript;
        assert.ok(fallbackScript.trim().length > 0);
        assert.match(fallbackScript, /[가-힣]/);
        assert.match(fallbackScript, /(있을까요\?|여쭙니다|주세요)/);
      },
    },
    {
      name: 'Edge Case 6 — English mode forbidden-word sanitization & mock allowlist',
      fn: () => {
        const enSamples = getMockContractSamples('en');
        assert.strictEqual(enSamples.length, 4);
        for (const sample of enSamples) {
          assert.strictEqual(
            isBuiltInMockSampleText(sample.text),
            true,
            `English mock sample ${sample.key} must be allowed by isBuiltInMockSampleText`,
          );
        }

        const enResult = validateAndNormalizeAnalysis(
          {
            status: 'OK',
            summary:
              'This toxic clause is illegal and void, a dangerous legal judgment.',
            clauses: [
              {
                badge: '확인 필요',
                clauseTitle: 'Illegal toxic clause check',
                quote: 'Article 4: Fine deducted automatically.',
                reasonPlain: 'This is unlawful and void.',
                lawIds: ['LSA_20', 'FAKE_EN_99'],
                confidence: '높음',
                questionScript: '',
              },
            ],
          },
          'default',
          0,
          'en',
        );

        assert.ok(enResult !== null);
        assert.strictEqual(enResult.documentLanguage, 'en');
        assert.strictEqual(
          enResult.appliedJurisdictionLabel,
          'South Korean Law Reference',
        );
        assert.deepStrictEqual(enResult.clauses[0].lawIds, ['LSA_20']);
        assert.doesNotMatch(
          `${enResult.summary} ${enResult.clauses[0].clauseTitle} ${enResult.clauses[0].reasonPlain}`,
          /\b(?:illegal|unlawful|void|dangerous|toxic clause|legal judgment)\b/i,
        );
        assert.match(
          enResult.clauses[0].questionScript,
          /Just to double-check/i,
        );
      },
    },
  ];

  const failures: string[] = [];
  for (const test of tests) {
    try {
      test.fn();
      console.log(`  [PASS] ${test.name}`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      console.error(`  [FAIL] ${test.name}: ${detail}`);
      failures.push(`${test.name} -> ${detail}`);
    }
  }

  if (failures.length > 0) {
    console.error(
      `\n[FAIL] 엣지케이스 검증 중 총 ${failures.length}건이 실패했습니다.`,
    );
    process.exit(1);
  }

  console.log('\n[PASS] 모든 엣지케이스 단위 검증(5/5)을 100% 통과했습니다!');
}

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

  runEdgeCaseTests();
}

main();
