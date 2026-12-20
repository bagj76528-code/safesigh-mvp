export type PiiType = 'rrn' | 'phone' | 'email' | 'passport' | 'bank';

export interface RedactResult {
  sanitizedText: string;
  totalCount: number;
  counts: Record<PiiType, number>;
}

const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// 주민등록번호·외국인등록번호 (앞 6자리 + 선택 하이픈 + 성별/국적 코드 1~8 + 뒤 6자리)
const RRN_REGEX = /(?<!-)\b\d{6}-?[1-8]\d{6}\b(?!-)/g;

// 휴대폰(010 등, 하이픈 유무 모두 허용) 및 일반전화(지역번호-국번-번호)
const PHONE_REGEX =
  /(?<!-)\b(?:01[016789]-?\d{3,4}-?\d{4}|0\d{1,2}-\d{3,4}-\d{4})\b(?!-)/g;

// 여권번호 유사 패턴: 단독 단어 경계의 영문 1~2자 + 숫자 7~8자
const PASSPORT_REGEX =
  /(?<![A-Za-z0-9-])[A-Za-z]{1,2}\d{7,8}(?![A-Za-z0-9-])/g;

// 하이픈이 포함된 숫자열 후보 (콜백에서 10~16자리 및 날짜 제외 검증)
const HYPHENATED_DIGITS_REGEX = /(?<!\d)(?:\d+-)+\d+(?!\d)/g;

const ISO_DATE_REGEX =
  /^(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])$/;

const ISO_DATE_RANGE_REGEX =
  /^(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])-(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])$/;

/**
 * 브라우저 메모리에서 계약서 텍스트 내 민감 개인정보(이메일·주민/외국인등록번호·연락처·여권번호·계좌번호)를
 * 서버 전송 전에 자동 마스킹합니다.
 *
 * 오탐 방지: 금액(5,000,000원), 날짜(2026-12-20, 2026.12.20), 조항 번호(제3조, Article 3),
 * 일반 수량/비율(70%, 60일)은 절대 치환하지 않습니다.
 */
export function redactPii(rawText: string): RedactResult {
  const counts: Record<PiiType, number> = {
    rrn: 0,
    phone: 0,
    email: 0,
    passport: 0,
    bank: 0,
  };

  if (!rawText) {
    return { sanitizedText: rawText, totalCount: 0, counts };
  }

  let sanitizedText = rawText;

  // 1. 이메일 우선 치환 (숫자 포함 이메일 로컬파트가 연락처로 오탐되는 것 방지)
  sanitizedText = sanitizedText.replace(EMAIL_REGEX, () => {
    counts.email += 1;
    return '[이메일_보호됨]';
  });

  // 2. 주민등록번호 / 외국인등록번호
  sanitizedText = sanitizedText.replace(RRN_REGEX, () => {
    counts.rrn += 1;
    return '[주민/외국인번호_보호됨]';
  });

  // 3. 휴대폰 및 일반전화 번호
  sanitizedText = sanitizedText.replace(PHONE_REGEX, () => {
    counts.phone += 1;
    return '[연락처_보호됨]';
  });

  // 4. 여권번호 유사 패턴 (단독 경계 영문 1~2자 + 숫자 7~8자)
  sanitizedText = sanitizedText.replace(PASSPORT_REGEX, () => {
    counts.passport += 1;
    return '[여권번호_보호됨]';
  });

  // 5. 계좌번호 유사 패턴 (하이픈 포함 10~16자리 숫자열, 날짜 패턴 제외)
  sanitizedText = sanitizedText.replace(HYPHENATED_DIGITS_REGEX, (match) => {
    if (ISO_DATE_REGEX.test(match) || ISO_DATE_RANGE_REGEX.test(match)) {
      return match;
    }

    const digitsOnly = match.replace(/-/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 16) {
      return match;
    }

    counts.bank += 1;
    return '[계좌번호_보호됨]';
  });

  const totalCount =
    counts.rrn + counts.phone + counts.email + counts.passport + counts.bank;

  return {
    sanitizedText,
    totalCount,
    counts,
  };
}
