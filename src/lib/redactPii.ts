export type PiiType =
  | 'rrn'
  | 'phone'
  | 'email'
  | 'passport'
  | 'bank'
  | 'bizNo'
  | 'partyName'
  | 'address';

export interface RedactResult {
  sanitizedText: string;
  totalCount: number;
  counts: Record<PiiType, number>;
}

export const PII_LABELS: Record<PiiType, string> = {
  rrn: '주민/외국인번호',
  phone: '연락처',
  email: '이메일',
  passport: '여권번호',
  bank: '계좌번호',
  bizNo: '사업자등록번호',
  partyName: '당사자·대표자 성명',
  address: '상세주소',
};

const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// 주민등록번호·외국인등록번호 (앞 6자리 + 선택 하이픈 + 성별/국적 코드 1~8 + 뒤 6자리)
const RRN_REGEX = /(?<!-)\b\d{6}-?[1-8]\d{6}\b(?!-)/g;

// 사업자등록번호 (3자리-2자리-5자리)
const BIZ_NO_REGEX = /(?<!\d)\d{3}-\d{2}-\d{5}(?!\d)/g;

// 휴대폰(010 등, 하이픈 유무 모두 허용) 및 일반전화(지역번호-국번-번호)
const PHONE_REGEX =
  /(?<!-)\b(?:01[016789]-?\d{3,4}-?\d{4}|0\d{1,2}-\d{3,4}-\d{4})\b(?!-)/g;

// 여권번호 유사 패턴: 단독 단어 경계의 영문 1~2자 + 숫자 7~8자
const PASSPORT_REGEX =
  /(?<![A-Za-z0-9-])[A-Za-z]{1,2}\d{7,8}(?![A-Za-z0-9-])/g;

// 계약서 내 라벨 결합 당사자·제3자 성명 (예: 대표자: 홍길동, 임대인 : 김철수, 사업주 성명: 박영희)
const LABELED_PARTY_NAME_REGEX =
  /((?:대표자|대표이사|사업주|사용자|임대인|임차인|근로자|발주처|수급인|수탁자|성명|이름)\s*(?:명)?\s*[:：]\s*)([가-힣]{2,4})(?=\s|$|[.,()（）、/])/g;

// 계약서 내 라벨 결합 상세주소 (예: 주소: 서울시 강남구 테헤란로 123, 101동 202호)
const LABELED_ADDRESS_REGEX =
  /((?:주소|소재지|거주지|근무지\s*주소|부동산\s*소재지)\s*[:：]\s*)([^\n]{6,90})/g;

// 동·호수 포함 도로명/지번 상세주소 패턴 (예: 서울특별시 ○○구 ○○로 12, 101동 202호)
const INLINE_DETAIL_ADDRESS_REGEX =
  /(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)[가-힣\s]{1,12}(?:시|군|구)\s+[가-힣0-9\s-]{2,25}(?:로|길|동|읍|면)\s*\d+(?:-\d+)?(?:\s*,?\s*\d+동\s*\d+호|\s+\d+호)?/g;

// 하이픈이 포함된 숫자열 후보 (콜백에서 10~16자리 및 날짜 제외 검증)
const HYPHENATED_DIGITS_REGEX = /(?<!\d)(?:\d+-)+\d+(?!\d)/g;

const ISO_DATE_REGEX =
  /^(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])$/;

const ISO_DATE_RANGE_REGEX =
  /^(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])-(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])$/;

/**
 * 브라우저 메모리에서 계약서 텍스트 내 민감 개인정보 및 계약서 당사자·제3자 정보를
 * 서버 전송 전에 자동 가림 처리합니다.
 *
 * 오탐 방지: 금액(5,000,000원), 날짜(2026-12-20, 2026.12.20), 조항 번호(제3조),
 * 일반 수량/비율(70%, 60일)은 치환하지 않습니다.
 */
export function redactPii(rawText: string): RedactResult {
  const counts: Record<PiiType, number> = {
    rrn: 0,
    phone: 0,
    email: 0,
    passport: 0,
    bank: 0,
    bizNo: 0,
    partyName: 0,
    address: 0,
  };

  if (!rawText) {
    return { sanitizedText: rawText, totalCount: 0, counts };
  }

  let sanitizedText = rawText;

  // 1. 이메일 우선 치환
  sanitizedText = sanitizedText.replace(EMAIL_REGEX, () => {
    counts.email += 1;
    return '[이메일_가림]';
  });

  // 2. 주민등록번호 / 외국인등록번호
  sanitizedText = sanitizedText.replace(RRN_REGEX, () => {
    counts.rrn += 1;
    return '[주민/외국인번호_가림]';
  });

  // 3. 사업자등록번호 (3-2-5 형식, 계좌번호보다 먼저 판별)
  sanitizedText = sanitizedText.replace(BIZ_NO_REGEX, () => {
    counts.bizNo += 1;
    return '[사업자번호_가림]';
  });

  // 4. 휴대폰 및 일반전화 번호
  sanitizedText = sanitizedText.replace(PHONE_REGEX, () => {
    counts.phone += 1;
    return '[연락처_가림]';
  });

  // 5. 여권번호 유사 패턴
  sanitizedText = sanitizedText.replace(PASSPORT_REGEX, () => {
    counts.passport += 1;
    return '[여권번호_가림]';
  });

  // 6. 계좌번호 유사 패턴 (하이픈 포함 10~16자리 숫자열, 날짜 패턴 제외)
  sanitizedText = sanitizedText.replace(HYPHENATED_DIGITS_REGEX, (match) => {
    if (ISO_DATE_REGEX.test(match) || ISO_DATE_RANGE_REGEX.test(match)) {
      return match;
    }

    const digitsOnly = match.replace(/-/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 16) {
      return match;
    }

    counts.bank += 1;
    return '[계좌번호_가림]';
  });

  // 7. 계약서 당사자·제3자(대표자·사업주·임대인 등) 라벨 결합 성명
  sanitizedText = sanitizedText.replace(
    LABELED_PARTY_NAME_REGEX,
    (_full, prefix: string) => {
      counts.partyName += 1;
      return `${prefix}[성명_가림]`;
    },
  );

  // 8. 라벨 결합 상세주소 및 도로명/지번 상세주소
  sanitizedText = sanitizedText.replace(
    LABELED_ADDRESS_REGEX,
    (_full, prefix: string, addrBody: string) => {
      if (addrBody.trim() === '[상세주소_가림]') return `${prefix}${addrBody}`;
      counts.address += 1;
      return `${prefix}[상세주소_가림]`;
    },
  );

  sanitizedText = sanitizedText.replace(INLINE_DETAIL_ADDRESS_REGEX, () => {
    counts.address += 1;
    return '[상세주소_가림]';
  });

  const totalCount =
    counts.rrn +
    counts.phone +
    counts.email +
    counts.passport +
    counts.bank +
    counts.bizNo +
    counts.partyName +
    counts.address;

  return {
    sanitizedText,
    totalCount,
    counts,
  };
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 사용자가 입력한 제3자·상대방 정보(대표자명·상호명·임대인 성명·상세주소 등)를
 * 본문 전체에서 한 번에 가림 처리한다.
 */
export function maskCustomTerms(
  text: string,
  rawTermsInput: string,
): { maskedText: string; replacedCount: number } {
  const terms = Array.from(
    new Set(
      rawTermsInput
        .split(/[,\n]+/)
        .map((item) => item.trim())
        .filter((item) => item.length >= 2),
    ),
  ).sort((a, b) => b.length - a.length);

  if (!text || terms.length === 0) {
    return { maskedText: text, replacedCount: 0 };
  }

  let maskedText = text;
  let replacedCount = 0;

  for (const term of terms) {
    const regex = new RegExp(escapeRegExp(term), 'g');
    maskedText = maskedText.replace(regex, () => {
      replacedCount += 1;
      return '[직접_가림]';
    });
  }

  return { maskedText, replacedCount };
}
