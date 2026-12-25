export type QaCaseCategory = 'labor' | 'lease' | 'terms' | 'clean';

export interface QaPlantedClause {
  clauseId: string; // 예: "LABOR_01_C1"
  description: string; // 심어 둔 조항 요약
  targetSnippet: string; // 계약서 원문 내 해당 문구 (contractText의 정확한 부분 문자열)
  expectedLawIds: string[]; // src/data/lawWhitelist.ts에 실제 존재하는 ID만 사용
  matchKeywords: string[]; // 탐지 판정 보조 키워드 2~4개
}

export interface QaContractCase {
  id: string; // 예: "LABOR_01" ~ "CLEAN_04"
  category: QaCaseCategory;
  title: string;
  contractText: string; // 현실적인 한국어 본문 (100% 가상 데이터)
  plantedClauses: QaPlantedClause[];
}
