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

export const FEEDBACK_FORM_URLS = {
  ko: 'https://docs.google.com/forms/d/e/1FAIpQLSf6dJ4k-k0HmdD7fGdGfAWWzd-FC-sNRhGMToJs11VtnjrAjg/viewform',
  en: 'https://docs.google.com/forms/d/e/1FAIpQLSekj3-CvscSva1kNAbnSYUaI66U4fIw0FyCtKOD1kiI6lEZ4w/viewform',
} as const;

export const BRAND = {
  brandName: 'Playn',
  brandNameKo: '플레인',
  displayName: 'Playn (플레인)',
  tagline: '서명 전에 한 번만, 어려운 계약서를 쉬운 말로',
  taglineEn: 'Read tricky Korean contracts in plain words before you sign',
  shortDescription:
    '알바·자취·프리랜서 첫 계약서의 어려운 조항을 쉬운 한국어로 풀어 설명하고, 정중한 확인 질문 초안을 제공하는 참고용 도구입니다.',
  shortDescriptionEn:
    'A free reference reading helper that explains first-time Korean part-time job, studio lease, and freelance contracts in plain English or Korean with polite follow-up question drafts.',
  easyReadName: '큰글씨·음성 모드 (Easy-Read)',
  easyReadNameEn: 'Easy-Read (Large Text & Voice)',
  easyReadShortName: '큰글씨·음성 모드',
  easyReadShortNameEn: 'Easy-Read',
  easyReadManifestShortName: '플레인 큰글씨',
  siteUrl: SITE_URL,
  contactEmail: 'bagj76528@gmail.com',
  privacyOfficer: 'Playn 운영팀 (개인정보 보호담당: Park.Jay)',
  privacyOfficerEn: 'Playn Team (Privacy Officer: Park.Jay)',
  googlePrivacyContact:
    'Google LLC (1600 Amphitheatre Parkway, Mountain View, CA 94043, USA / 개인정보 문의: https://policies.google.com/privacy)',
  googlePrivacyContactEn:
    'Google LLC (1600 Amphitheatre Parkway, Mountain View, CA 94043, USA / Privacy: https://policies.google.com/privacy)',
  crossBorderCountry: '미국 (및 Google LLC가 운영하는 글로벌 데이터센터 소재국)',
  crossBorderCountryEn: 'United States (and countries where Google LLC operates global data centers)',
  crossBorderRetention:
    '계약서 조항 해설 생성 목적에 한해 일시 처리되며 Playn 자체 서버·DB에는 저장하지 않음 (Google LLC는 Gemini API 약관 https://ai.google.dev/gemini-api/terms 에 따른 서비스 제공 및 남용 방지 임시 보관 기간 경과 후 파기)',
  crossBorderRetentionEn:
    'Processed transiently only to generate contract clause explanations and never stored on Playn servers or databases (Google LLC retains logs only as described in the Gemini API terms https://ai.google.dev/gemini-api/terms for service delivery and abuse prevention).',
  disclaimerShort: '참고용 정보이며 법률 자문이 아닙니다',
  disclaimerShortEn: 'For reference only — not legal advice',
  disclaimerFull:
    'Playn(플레인)은 인공지능을 활용한 계약서 읽기 보조 도구이며, 변호사법·공인노무사법상 법률 상담·감정·대리를 제공하지 않습니다. 제공되는 해설과 확인 질문 초안은 참고용 정보이며 법률 자문이 아닙니다. 서명 전 최종 판단과 분쟁 대응은 반드시 변호사·공인노무사 등 전문가의 확인을 받으시기 바랍니다.',
  disclaimerFullEn:
    'Playn is an AI-assisted contract reading helper and does not provide legal counseling, legal opinions, or representation under the Attorney-at-Law Act or Certified Public Labor Attorney Act of South Korea. All explanations and question drafts are for reference only and are not legal advice. Always consult a licensed attorney or certified labor attorney before signing or handling a dispute.',
  photoPdfMaskingNotice:
    '사진·PDF는 자동 가림이 적용되지 않을 수 있으니 이름·주소·연락처를 먼저 가린 뒤 올려주세요',
  photoPdfMaskingNoticeEn:
    'Photos and PDFs may not be auto-redacted. Please mask names, addresses, and phone numbers before uploading.',
  under14Notice:
    '만 14세 미만 아동은 법정대리인의 동의 없이 실제 개인 계약서를 입력·전송할 수 없습니다.',
  under14NoticeEn:
    'Children under 14 may not submit personal contracts without consent from a legal guardian.',
} as const;
