import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { BrandLogo } from '@/components/BrandLogo';
import {
  COMMON_DISCLAIMER_TEXT,
  COMMON_PRIVACY_POINTS,
  LANDING_PAGES,
  LANDING_SLUGS,
  type LandingSlug,
} from '@/lib/landing-content';

export interface LandingTemplateProps {
  slug: LandingSlug;
}

export function LandingTemplate({ slug }: LandingTemplateProps) {
  const page = LANDING_PAGES[slug];
  const otherPages = LANDING_SLUGS.filter((item) => item !== slug).map(
    (item) => LANDING_PAGES[item],
  );

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <div
      data-ui-lang="ko"
      className="min-h-screen bg-white font-sans text-slate-900"
      style={{ wordBreak: 'keep-all', overflowWrap: 'break-word' }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 상단 고정 헤더 */}
      <header className="sticky top-0 z-20 h-14 border-b border-slate-100 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-full w-full max-w-5xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <BrandLogo variant="compact" />
          </Link>

          <nav
            aria-label="주요 이동 링크"
            className="flex items-center gap-2 sm:gap-3"
          >
            <Link
              href="/senior"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:border-slate-300 hover:bg-slate-100"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{BRAND.easyReadShortName}</span>
            </Link>
            <Link
              href="/"
              className="inline-flex h-8 items-center rounded-lg bg-[#1E3A5F] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#162C49]"
            >
              계약서 바로 확인
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {/* 1. 히어로 섹션 */}
        <section className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wide text-[#1E3A5F]">
            {page.heroEyebrow}
          </p>
          <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl sm:leading-[1.25]">
            {page.heroTitle}
          </h1>
          <p className="mt-4 text-balance text-sm leading-relaxed text-slate-600 sm:text-base">
            {page.heroSubtitle}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href={page.sampleQueryPath}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] focus-visible:ring-offset-2"
            >
              <span>{page.sampleCtaLabel}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-[#F8FAFC]"
            >
              메인 화면 열기
            </Link>
          </div>
        </section>

        {/* 2. 3단계 이용 안내 */}
        <section
          aria-labelledby="landing-steps-heading"
          className="mt-14 border-t border-slate-100 pt-10"
        >
          <h2
            id="landing-steps-heading"
            className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
          >
            {page.stepsTitle}
          </h2>

          <ol className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {page.steps.map((step, index) => (
              <li
                key={step.title}
                className="rounded-2xl bg-[#F8FAFC] p-5 sm:p-6"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1E3A5F] text-xs font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-base font-bold tracking-tight text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. 정적 비교표 */}
        <section
          aria-labelledby="landing-table-heading"
          className="mt-14 border-t border-slate-100 pt-10"
        >
          <div className="max-w-3xl">
            <h2
              id="landing-table-heading"
              className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
            >
              {page.tableTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {page.tableSubtitle}
            </p>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-slate-700">
                <tr>
                  <th
                    scope="col"
                    className="w-[18%] border-b border-slate-200 px-4 py-3.5"
                  >
                    점검 항목
                  </th>
                  <th
                    scope="col"
                    className="w-[26%] border-b border-slate-200 px-4 py-3.5"
                  >
                    확인이 필요한 문구 예시
                  </th>
                  <th
                    scope="col"
                    className="w-[32%] border-b border-slate-200 px-4 py-3.5"
                  >
                    일반적으로 확인할 쟁점
                  </th>
                  <th
                    scope="col"
                    className="w-[24%] border-b border-slate-200 px-4 py-3.5"
                  >
                    확인 질문 방향 예시
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white align-top">
                {page.comparisonRows.map((row) => (
                  <tr key={row.topic}>
                    <th
                      scope="row"
                      className="px-4 py-4 font-semibold text-slate-900"
                    >
                      {row.topic}
                    </th>
                    <td className="px-4 py-4">
                      <span className="inline-block rounded bg-red-50/80 px-1.5 py-0.5 font-medium text-red-700">
                        “{row.cautionExample}”
                      </span>
                    </td>
                    <td className="px-4 py-4 leading-relaxed text-slate-700">
                      {row.checkPoint}
                    </td>
                    <td className="px-4 py-4 leading-relaxed text-slate-600">
                      {row.messageAngle}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. 개인정보 보호 범위 및 비법률 자문 고지 */}
        <section
          aria-labelledby="landing-privacy-heading"
          className="mt-14 grid grid-cols-1 gap-5 border-t border-slate-100 pt-10 md:grid-cols-2"
        >
          <div className="rounded-2xl bg-[#F8FAFC] p-6">
            <div className="flex items-center gap-2 text-[#1E3A5F]">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2
                id="landing-privacy-heading"
                className="text-base font-bold tracking-tight text-slate-900"
              >
                개인정보 처리 및 지원 파일 안내
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600">
              {COMMON_PRIVACY_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1 shrink-0 font-bold text-slate-400"
                  >
                    ·
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline"
              >
                <span>개인정보 처리방침 및 국외이전 고지 보기</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8FAFC] p-6">
            <div className="flex items-center gap-2 text-[#1E3A5F]">
              <FileCheck2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                이용 한계 및 비법률 자문 고지
              </h2>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {COMMON_DISCLAIMER_TEXT}
            </p>
            <div className="mt-5">
              <Link
                href={page.sampleQueryPath}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A5F] hover:underline"
              >
                <span>
                  개인정보 없이 {page.categoryLabel} 모의 계약서 체험하기
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 5. 자주 묻는 질문 */}
        <section
          aria-labelledby="landing-faq-heading"
          className="mt-14 border-t border-slate-100 pt-10"
        >
          <h2
            id="landing-faq-heading"
            className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
          >
            자주 묻는 질문
          </h2>

          <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
            {page.faqs.map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 sm:text-base [&::-webkit-details-marker]:hidden">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* 6. 다른 계약 유형 안내 링크 */}
        <section
          aria-label="다른 계약서 점검 안내"
          className="mt-14 border-t border-slate-100 pt-10"
        >
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            다른 유형의 계약서도 확인해 보세요
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
            {otherPages.map((item) => (
              <Link
                key={item.slug}
                href={item.canonicalPath}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-[#F8FAFC]"
              >
                <span className="text-sm font-bold text-slate-900">
                  {item.categoryLabel}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F]">
                  <span>가이드 보기</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
            <Link
              href="/senior"
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 transition-colors hover:border-slate-300 hover:bg-slate-100"
            >
              <span className="text-sm font-bold text-[#1E3A5F]">
                {BRAND.easyReadName}
              </span>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                <span>큰 글씨·한국어 음성 듣기</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </section>
      </main>

      {/* 하단 푸터 */}
      <footer className="border-t border-slate-100 bg-[#F8FAFC]">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-start justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <BrandLogo variant="mark" className="h-4 w-4" />
            <span>{BRAND.displayName}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-normal text-slate-500">
              {BRAND.disclaimerShort}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className="hover:text-slate-900">
              메인 화면
            </Link>
            <Link href="/senior" className="hover:text-slate-900">
              {BRAND.easyReadShortName}
            </Link>
            <Link href="/about" className="hover:text-slate-900">
              소개
            </Link>
            <Link href="/contact" className="hover:text-slate-900">
              문의
            </Link>
            <Link href="/privacy" className="hover:text-slate-900">
              개인정보 처리방침
            </Link>
            <Link href="/llms.txt" className="hover:text-slate-900">
              llms.txt
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
