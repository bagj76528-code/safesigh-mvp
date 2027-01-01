import { NextResponse, type NextRequest } from 'next/server';
import { BRAND, FEEDBACK_FORM_URLS, SITE_URL } from '@/config/brand';
import { LANDING_PAGES, type LandingSlug } from '@/lib/landing-content';

function parseAcceptQuality(acceptHeader: string, mediaType: string): number {
  const parts = acceptHeader.toLowerCase().split(',');
  for (const part of parts) {
    const segments = part.trim().split(';');
    const type = segments[0]?.trim();
    if (type !== mediaType) continue;
    let q = 1;
    for (let i = 1; i < segments.length; i += 1) {
      const param = segments[i]?.trim();
      if (param?.startsWith('q=')) {
        const parsed = Number.parseFloat(param.slice(2));
        if (Number.isFinite(parsed)) {
          q = parsed;
        }
      }
    }
    return q;
  }
  return 0;
}

function prefersMarkdown(acceptHeader: string): boolean {
  const mdQuality = parseAcceptQuality(acceptHeader, 'text/markdown');
  if (mdQuality <= 0) return false;
  const htmlQuality = parseAcceptQuality(acceptHeader, 'text/html');
  return htmlQuality <= 0 || mdQuality >= htmlQuality;
}

function markdownResponse(body: string, status = 200): NextResponse {
  return new NextResponse(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'Cache-Control':
        status === 200
          ? 'public, s-maxage=3600, stale-while-revalidate=86400'
          : 'no-store',
    },
  });
}

function buildHomepageMarkdown(): string {
  return [
    `# ${BRAND.displayName} — ${BRAND.tagline}`,
    '',
    `> ${BRAND.shortDescription}`,
    '',
    `- **공식 URL:** ${SITE_URL}`,
    '- **지원 언어 및 기준:** 한국어 / English (`KR | EN`) · 대한민국 법령 참고 기준 (`?lang=en` 지원)',
    '- **이용 방식:** 회원가입·결제 없이 무료 정보 제공 및 모의 계약서 체험 (IP당 분당 2회 · 일일 5회 한도)',
    `- **비법률 자문 고지:** ${BRAND.disclaimerShort}`,
    '',
    '## 핵심 기능',
    '',
    '1. **검수된 한국 법령 화이트리스트 (22개 조문):** AI가 존재하지 않는 조문이나 링크를 생성하지 못하도록 서버에서 검수된 국가법령정보센터 조문 ID만 허용합니다.',
    '2. **5단 조항 확인 카드:** `01 계약서 원문 강조 → 02 확인이 필요한 이유(쉬운 한국어) → 03 근거 조문(공식 링크) → 04 확신 정도 → 05 "확인 차 여쭙니다" 물어볼 말 복사` 구조로 정리합니다.',
    '3. **개인정보 보호 우선:** 텍스트 자동 가림 + 전송 전 미리보기 직접 편집, 자체 서버·DB 미저장 원칙을 적용합니다.',
    '4. **어르신 큰글씨·음성 모드 (`/senior`):** `[글씨 더 크게]`, `[느리게 듣기]`, 한국어 음성 읽어주기(TTS), 가족 공유를 제공합니다.',
    '',
    '## 주요 경로 및 바로 체험 링크',
    '',
    `- [모의 계약서 체험 (메인)](${SITE_URL}/) · [English Mode](${SITE_URL}/?lang=en)`,
    `- [English Feedback Form](${FEEDBACK_FORM_URLS.en})`,
    `- [근로·알바 계약서 점검 가이드](${SITE_URL}/ko/labor) · [모의 체험](${SITE_URL}/?sample=labor)`,
    `- [원룸·전월세 계약서 점검 가이드](${SITE_URL}/ko/lease) · [모의 체험](${SITE_URL}/?sample=lease)`,
    `- [프리랜서·용역 계약서 점검 가이드](${SITE_URL}/ko/freelance) · [모의 체험](${SITE_URL}/?sample=freelance)`,
    `- [일반약관 점검 가이드](${SITE_URL}/ko/terms) · [모의 체험](${SITE_URL}/?sample=terms)`,
    `- [어르신 큰글씨·음성 모드 (Easy-Read)](${SITE_URL}/senior) · [약관 체험](${SITE_URL}/senior?mock=senior-telecom)`,
    `- [서비스 소개 (/about)](${SITE_URL}/about)`,
    `- [문의 안내 (/contact)](${SITE_URL}/contact)`,
    `- [개인정보 처리방침 및 국외이전 고지 (/privacy)](${SITE_URL}/privacy)`,
    `- [AI 에이전트 안내 (llms.txt)](${SITE_URL}/llms.txt)`,
    `- [사이트맵 (sitemap.xml)](${SITE_URL}/sitemap.xml)`,
    '',
    '## 비법률 자문 고지',
    '',
    BRAND.disclaimerFull,
    '',
  ].join('\n');
}

function buildHomepageMarkdownEn(): string {
  return [
    `# ${BRAND.brandName} — ${BRAND.taglineEn}`,
    '',
    `> ${BRAND.shortDescriptionEn}`,
    '',
    `- **Official URL:** ${SITE_URL}/?lang=en`,
    '- **Languages & Scope:** Korean / English (`KR | EN`) · South Korean statutory reference only (`KR`)',
    '- **Access:** Free mock-contract demo, no signup or payment required (IP rate limit: 2/min, 5/day)',
    `- **Disclaimer:** ${BRAND.disclaimerShortEn}`,
    '',
    '## Key Features',
    '',
    '1. **Verified 22-Statute Whitelist:** AI can only return pre-verified South Korean statute IDs (linked to `law.go.kr`), preventing invented citations.',
    '2. **5-Stage Clause Check Cards:** Original clause quote → Plain-English explanation → Verified Korean statute link → Confidence level → Polite question draft ("Just to double-check...").',
    '3. **Privacy-First:** Local browser auto-masking preview before sending; contracts are never stored on Playn servers.',
    '4. **Easy-Read Voice Mode (`/senior?lang=en`):** Larger text toggle, slower speech rate, read-aloud TTS, and family sharing.',
    '',
    '## Quick Links',
    '',
    `- [Main Checker (English)](${SITE_URL}/?lang=en)`,
    `- [Part-Time Job Mock (EN)](${SITE_URL}/?sample=labor&lang=en)`,
    `- [Studio Lease Mock (EN)](${SITE_URL}/?sample=lease&lang=en)`,
    `- [Freelance Mock (EN)](${SITE_URL}/?sample=freelance&lang=en)`,
    `- [Terms Mock (EN)](${SITE_URL}/?sample=terms&lang=en)`,
    `- [Easy-Read Voice Mode (EN)](${SITE_URL}/senior?lang=en)`,
    `- [English Feedback Form](${FEEDBACK_FORM_URLS.en})`,
    `- [About](${SITE_URL}/about) · [Contact](${SITE_URL}/contact) · [Privacy](${SITE_URL}/privacy)`,
    `- [llms.txt](${SITE_URL}/llms.txt) · [sitemap.xml](${SITE_URL}/sitemap.xml)`,
    '',
    '## Non-Legal-Advice Notice',
    '',
    BRAND.disclaimerFullEn,
    '',
  ].join('\n');
}

function buildSeniorMarkdown(): string {
  return [
    `# ${BRAND.displayName} ${BRAND.easyReadName}`,
    '',
    '> 어려운 계약서와 생활 약관을 큰 글씨와 한국어 음성으로 차근차근 읽어드리는 Easy-Read 전용 화면입니다.',
    '',
    `- **URL:** ${SITE_URL}/senior`,
    `- **예시 바로 체험:** ${SITE_URL}/senior?mock=senior-telecom`,
    '- **핵심 기능:** `[글씨 더 크게]` 확대 토글, `[느리게 듣기]` 0.82배속 음성 재생, 항목별 듣기, `[가족에게 결과 보내기]` 공유, 홈 화면 바로가기(PWA)',
    `- **개인정보 안내:** 자체 서버에 저장하지 않으며 ${BRAND.photoPdfMaskingNotice}.`,
    `- **고지:** ${BRAND.disclaimerFull}`,
    '',
    `자세한 안내: [메인](${SITE_URL}/) · [서비스 소개](${SITE_URL}/about) · [개인정보 처리방침](${SITE_URL}/privacy) · [llms.txt](${SITE_URL}/llms.txt)`,
    '',
  ].join('\n');
}

function buildAboutMarkdown(): string {
  return [
    `# ${BRAND.displayName} 소개 (About)`,
    '',
    `> ${BRAND.tagline}`,
    '',
    `${BRAND.displayName}은 첫 알바·첫 자취·외주 계약서를 마주한 16~24세 초보 서명자와 작은 글씨·어려운 약관이 부담스러운 어르신을 위해 만들어진 무료 한국어 계약서 읽기 보조 도구입니다.`,
    '',
    '## 설계 원칙',
    '',
    '1. **법령 환각 차단 화이트리스트:** AI가 조문 번호나 링크를 자유 생성하지 않고 검수된 대한민국 법령 22개 ID만 매핑해 국가법령정보센터 공식 조문으로 연결합니다.',
    '2. **비법률 자문 경계 준수:** 단정적 법률 판정 대신 서명 전 확인이 필요한 이유와 부드러운 확인 질문 초안을 제공합니다.',
    '3. **개인정보 미저장 원칙:** 입력 텍스트와 사진·PDF는 Playn 자체 DB에 저장하지 않고 응답 생성 즉시 메모리에서 파기합니다.',
    '',
    `- **운영:** ${BRAND.privacyOfficer}`,
    `- **문의 이메일:** ${BRAND.contactEmail}`,
    `- **관련 문서:** [문의하기](${SITE_URL}/contact) · [개인정보 처리방침](${SITE_URL}/privacy) · [llms.txt](${SITE_URL}/llms.txt)`,
    '',
  ].join('\n');
}

function buildContactMarkdown(): string {
  return [
    `# ${BRAND.displayName} 문의 안내 (Contact)`,
    '',
    `- **운영 주체:** ${BRAND.privacyOfficer}`,
    `- **공식 이메일:** ${BRAND.contactEmail}`,
    `- **공식 웹사이트:** ${SITE_URL}`,
    '- **문의 가능 항목:** 서비스 오류·버그 제보, 법령 화이트리스트 및 쉬운 말 해설 개선 제안, 개인정보 처리·국외이전 문의, 교육·기관·어르신 대상 모의 체험 협력 문의',
    '- **주의:** 이메일로 실제 개인 계약서 원본(주민등록번호·계좌번호 포함)이나 개별 법률 사건 자문 요청은 받지 않습니다. 개별 분쟁·법률 상담은 변호사, 공인노무사, 대한법률구조공단(132), 고용노동부(1350) 등 공식 기관을 이용해 주세요.',
    '',
    `관련 문서: [서비스 소개](${SITE_URL}/about) · [개인정보 처리방침](${SITE_URL}/privacy) · [llms.txt](${SITE_URL}/llms.txt)`,
    '',
  ].join('\n');
}

function buildPrivacyMarkdown(): string {
  return [
    `# ${BRAND.displayName} 개인정보 처리방침 및 국외이전 고지`,
    '',
    `- **URL:** ${SITE_URL}/privacy`,
    `- **개인정보 보호책임자:** ${BRAND.privacyOfficer}`,
    `- **문의 이메일:** ${BRAND.contactEmail}`,
    '- **자체 저장 여부:** 계약서 텍스트·사진·PDF는 Playn 자체 DB나 스토리지에 저장하지 않으며 응답 생성 즉시 메모리에서 파기합니다.',
    `- **국외이전 받는 자:** ${BRAND.googlePrivacyContact}`,
    `- **이전 국가:** ${BRAND.crossBorderCountry}`,
    `- **보유·이용 기간:** ${BRAND.crossBorderRetention}`,
    `- **만 14세 미만 아동:** ${BRAND.under14Notice}`,
    `- **사진·PDF 안내:** ${BRAND.photoPdfMaskingNotice}.`,
    '',
    `관련 문서: [메인](${SITE_URL}/) · [소개](${SITE_URL}/about) · [문의](${SITE_URL}/contact) · [llms.txt](${SITE_URL}/llms.txt)`,
    '',
  ].join('\n');
}

function buildLandingMarkdown(slug: LandingSlug): string {
  const page = LANDING_PAGES[slug];
  const rows = page.comparisonRows
    .map(
      (row) =>
        `- **${row.topic}:** 예시 "${row.cautionExample}" → 확인 포인트: ${row.checkPoint} (질문 방향: ${row.messageAngle})`,
    )
    .join('\n');
  const faqs = page.faqs
    .map((faq) => `### Q. ${faq.question}\n${faq.answer}`)
    .join('\n\n');

  return [
    `# ${page.metaTitle}`,
    '',
    `> ${page.metaDescription}`,
    '',
    `- **가이드 URL:** ${SITE_URL}${page.canonicalPath}`,
    `- **모의 계약서 바로 체험:** ${SITE_URL}${page.sampleQueryPath}`,
    '',
    `## ${page.tableTitle}`,
    '',
    rows,
    '',
    '## 자주 묻는 질문 (FAQ)',
    '',
    faqs,
    '',
    '## 비법률 자문 고지',
    '',
    BRAND.disclaimerFull,
    '',
    `관련 문서: [메인](${SITE_URL}/) · [소개](${SITE_URL}/about) · [문의](${SITE_URL}/contact) · [llms.txt](${SITE_URL}/llms.txt)`,
    '',
  ].join('\n');
}

function buildNotFoundMarkdown(pathname: string): string {
  return [
    '# 404 — 페이지를 찾을 수 없습니다 (Not Found)',
    '',
    `요청하신 경로(\`${pathname}\`)는 ${BRAND.displayName}에 존재하지 않습니다.`,
    '',
    '## 이용 가능한 주요 경로',
    '',
    `- [Playn 메인 화면](${SITE_URL}/)`,
    `- [AI 에이전트 안내 (llms.txt)](${SITE_URL}/llms.txt)`,
    `- [사이트맵 (sitemap.xml)](${SITE_URL}/sitemap.xml)`,
    `- [어르신 큰글씨·음성 모드](/senior): ${SITE_URL}/senior`,
    `- [근로·알바 가이드](/ko/labor): ${SITE_URL}/ko/labor`,
    `- [원룸·전월세 가이드](/ko/lease): ${SITE_URL}/ko/lease`,
    `- [프리랜서·용역 가이드](/ko/freelance): ${SITE_URL}/ko/freelance`,
    `- [일반약관 가이드](/ko/terms): ${SITE_URL}/ko/terms`,
    `- [서비스 소개](/about): ${SITE_URL}/about`,
    `- [문의 안내](/contact): ${SITE_URL}/contact`,
    `- [개인정보 처리방침](/privacy): ${SITE_URL}/privacy`,
    '',
  ].join('\n');
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const acceptHeader = request.headers.get('accept') ?? '';

  if (prefersMarkdown(acceptHeader)) {
    const isEn =
      request.nextUrl.searchParams.get('lang')?.trim().toLowerCase() === 'en';
    const normalized =
      pathname.length > 1 && pathname.endsWith('/')
        ? pathname.slice(0, -1)
        : pathname;

    if (normalized === '/') {
      return markdownResponse(
        isEn ? buildHomepageMarkdownEn() : buildHomepageMarkdown(),
        200,
      );
    }
    if (normalized === '/senior') {
      return markdownResponse(buildSeniorMarkdown(), 200);
    }
    if (normalized === '/about') {
      return markdownResponse(buildAboutMarkdown(), 200);
    }
    if (normalized === '/contact') {
      return markdownResponse(buildContactMarkdown(), 200);
    }
    if (normalized === '/privacy') {
      return markdownResponse(buildPrivacyMarkdown(), 200);
    }
    if (normalized === '/ko/labor') {
      return markdownResponse(buildLandingMarkdown('labor'), 200);
    }
    if (normalized === '/ko/lease') {
      return markdownResponse(buildLandingMarkdown('lease'), 200);
    }
    if (normalized === '/ko/freelance') {
      return markdownResponse(buildLandingMarkdown('freelance'), 200);
    }
    if (normalized === '/ko/terms') {
      return markdownResponse(buildLandingMarkdown('terms'), 200);
    }

    return markdownResponse(buildNotFoundMarkdown(pathname), 404);
  }

  const response = NextResponse.next();
  response.headers.append('Vary', 'Accept');
  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|llms.txt|opengraph-image|icon.png|apple-icon.png|senior-manifest.json|brand/|icons/).*)',
  ],
};
