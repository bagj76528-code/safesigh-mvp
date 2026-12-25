/**
 * Playn (플레인) 단일 브랜드·정책 설정 파일.
 * 향후 브랜드명·도메인·연락처 변경 시 이 파일만 수정하면 전체 UI·메타데이터에 반영된다.
 */

/**
 * 사이트 기본 URL 단일 상수 (끝 슬래시 제거).
 * 향후 도메인 변경 시 NEXT_PUBLIC_SITE_URL 환경변수 또는 아래 기본값만 수정하면 전체에 반영된다.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://playn-kr.vercel.app'
).replace(/\/$/, '');

/**
 * 유료 과금 등급 Gemini API 확인 전까지 기본값(false)은 모의 계약서 체험 모드로 안전 유도한다.
 * 실제 개인 계약서 업로드를 열려면 NEXT_PUBLIC_ALLOW_REAL_CONTRACT_UPLOAD=true 를 명시 설정한다.
 */
export const ALLOW_REAL_CONTRACT_UPLOAD =
  process.env.NEXT_PUBLIC_ALLOW_REAL_CONTRACT_UPLOAD === 'true';

export const BRAND = {
  brandName: 'Playn',
  brandNameKo: '플레인',
  displayName: 'Playn (플레인)',
  tagline: '서명 전에 한 번만, 어려운 계약서를 쉬운 말로',
  shortDescription:
    '알바·자취·프리랜서 첫 계약서의 어려운 조항을 쉬운 한국어로 풀어 설명하고, 정중한 확인 질문 초안을 제공하는 참고용 도구입니다.',
  easyReadName: '큰글씨·음성 모드 (Easy-Read)',
  easyReadShortName: '큰글씨·음성 모드',
  easyReadManifestShortName: '플레인 큰글씨',
  siteUrl: SITE_URL,
  // TODO_CONFIRM: 실제 운영 문의 이메일 주소로 교체 필요
  contactEmail: '[TODO_CONFIRM: 운영 문의 이메일 주소]',
  // TODO_CONFIRM: 개인정보 보호책임자 성명 및 부서명으로 교체 필요
  privacyOfficer: '[TODO_CONFIRM: 개인정보 보호책임자 성명 / 담당 부서]',
  // TODO_CONFIRM: Google LLC 개인정보 보호 담당자 공식 연락처·문의 URL 확인 필요
  googlePrivacyContact:
    'Google LLC ([TODO_CONFIRM: Google LLC 개인정보 보호 담당자 연락처 및 공식 문의 URL])',
  // TODO_CONFIRM: 실제 Gemini API 처리 리전/국가 확정 후 명시 필요
  crossBorderCountry:
    '[TODO_CONFIRM: 실제 처리 국가 확정 필요 (미국 등 Google LLC 글로벌 데이터센터)]',
  // TODO_CONFIRM: Google LLC 유료 API 약관 기준 남용 방지 임시 로그 보관 기간 확인 필요
  crossBorderRetention:
    '계약서 조항 해설 생성 목적에 한해 일시 처리되며 자체 서버·DB에는 저장하지 않음 ([TODO_CONFIRM: Google LLC 유료 API 정책상 남용 방지 임시 로그 보관 기간 확인 필요])',
  disclaimerShort: '참고용 정보이며 법률 자문이 아닙니다',
  disclaimerFull:
    'Playn(플레인)은 인공지능을 활용한 계약서 읽기 보조 도구이며, 변호사법·공인노무사법상 법률 상담·감정·대리를 제공하지 않습니다. 제공되는 해설과 확인 질문 초안은 참고용 정보이며 법률 자문이 아닙니다. 서명 전 최종 판단과 분쟁 대응은 반드시 변호사·공인노무사 등 전문가의 확인을 받으시기 바랍니다.',
  photoPdfMaskingNotice:
    '사진·PDF는 자동 가림이 적용되지 않을 수 있으니 이름·주소·연락처를 먼저 가린 뒤 올려주세요',
  under14Notice:
    '만 14세 미만 아동은 법정대리인의 동의 없이 실제 개인 계약서를 입력·전송할 수 없습니다.',
} as const;
