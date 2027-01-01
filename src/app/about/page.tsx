import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileCheck2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BRAND, SITE_URL } from '@/config/brand';
import { LAW_WHITELIST } from '@/data/lawWhitelist';
import { BrandLogo } from '@/components/BrandLogo';

export const metadata: Metadata = {
  title: `서비스 소개 (About) | ${BRAND.displayName}`,
  description: `${BRAND.displayName}은 첫 알바·원룸·외주 계약서와 생활 약관을 쉬운 한국어로 풀어 설명하고 정중한 확인 질문 초안을 제공하는 무료 계약서 읽기 보조 도구입니다.`,
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: `서비스 소개 | ${BRAND.displayName}`,
    description: `${BRAND.tagline} — 검수된 대한민국 법령 화이트리스트와 5단 확인 카드로 서명 전 확인을 돕습니다.`,
    url: `${SITE_URL}/about`,
    type: 'website',
    locale: 'ko_KR',
    siteName: BRAND.brandName,
  },
};

export default function AboutPage() {
  return (
    <div
      data-ui-lang="ko"
      className="min-h-screen bg-white font-sans text-slate-900"
      style={{ wordBreak: 'keep-all', overflowWrap: 'break-word' }}
    >
      <header className="sticky top-0 z-20 h-14 border-b border-slate-200/75 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-full w-full max-w-4xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <BrandLogo variant="compact" />
          </Link>

          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-[#F8FAFC] hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>홈으로 돌아가기</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <section className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#FAF9F7] px-3 py-1 text-xs font-semibold text-[#1E3A5F]">
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{BRAND.displayName} 소개</span>
          </span>
          <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {BRAND.tagline}
          </h1>
          <p className="mt-4 text-sm leading-[1.75] text-slate-600 sm:text-[15px]">
            {BRAND.displayName}은 생애 첫 아르바이트 근로계약서, 첫 자취 원룸
            임대차계약서, 프리랜서 용역 계약서와 각종 생활·통신 약관 앞에서
            어려운 용어 때문에 서명을 망설이는 16~24세 초보 서명자와 어르신을
            위해 만든 무료 한국어 계약서 읽기 보조 도구입니다. 누구나 서명 전에
            계약서의 핵심 조건을 스스로 이해하고, 상대방에게 부담 없이 확인
            질문을 건넬 수 있도록 돕는 것을 목표로 합니다.
          </p>
        </section>

        <div className="mt-10 space-y-8 border-t border-slate-200 pt-8">
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <BookOpen
                className="h-5 w-5 text-[#1E3A5F]"
                aria-hidden="true"
              />
              <span>1. 법령 환각을 구조적으로 차단하는 5단 확인 엔진</span>
            </h2>
            <p className="text-sm leading-[1.75] text-slate-700">
              일반 인공지능 챗봇은 존재하지 않는 법 조문 번호나 깨진 링크를
              그럴듯하게 지어내는 문제가 있습니다. {BRAND.displayName}은 이를
              코드 단계에서 원천 차단하기 위해 근로기준법·최저임금법·주택임대차보호법·민법·약관규제법
              등 사전 검수된 대한민국 법령{' '}
              <strong className="font-semibold text-slate-900">
                {LAW_WHITELIST.length}개 화이트리스트
              </strong>
              만 서버에 고정해 두고, AI가 허용된 식별 키만 반환하도록
              설계했습니다. 화이트리스트에 없는 키는 서버 후처리에서 즉시
              제거되며, 근거 조문이 연결되지 않는 항목은 과신을 막기 위해
              확신 정도를 자동으로 낮추고 공식 기관 확인 안내를 표시합니다.
            </p>
            <div className="rounded-2xl border border-slate-200 bg-[#FAF9F7] p-5 text-sm leading-relaxed text-slate-700">
              <p className="font-bold text-slate-900">
                모든 분석 결과는 동일한 5단 확인 카드로 정리됩니다
              </p>
              <ol className="mt-2.5 space-y-1.5 text-slate-600">
                <li>
                  <strong className="font-semibold text-slate-900">
                    01 · 계약서 원문:
                  </strong>{' '}
                  확인이 필요한 문장을 원문 그대로 인용해 위치를 분명히 보여줍니다.
                </li>
                <li>
                  <strong className="font-semibold text-slate-900">
                    02 · 확인이 필요한 이유:
                  </strong>{' '}
                  어려운 법률 한자어 대신 일상 한국어 1~2문장으로 쉽게 풀어 설명합니다.
                </li>
                <li>
                  <strong className="font-semibold text-slate-900">
                    03 · 근거 조문:
                  </strong>{' '}
                  검수된 국가법령정보센터 공식 조문 링크와 쉬운 요약을 함께 제공합니다.
                </li>
                <li>
                  <strong className="font-semibold text-slate-900">
                    04 · 확신 정도:
                  </strong>{' '}
                  높음·보통·직접 확인 필요 3단계로 AI 해석의 신뢰 범위를 투명하게 밝힙니다.
                </li>
                <li>
                  <strong className="font-semibold text-slate-900">
                    05 · 물어볼 말:
                  </strong>{' '}
                  &ldquo;확인 차 여쭙니다&rdquo; 톤의 정중한 확인 질문 초안을 바로 복사해 활용할 수 있습니다.
                </li>
              </ol>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <Smartphone
                className="h-5 w-5 text-[#1E3A5F]"
                aria-hidden="true"
              />
              <span>2. 어르신 큰글씨·음성 모드 (Easy-Read)</span>
            </h2>
            <p className="text-sm leading-[1.75] text-slate-700">
              작은 글씨와 복잡한 스마트폰 화면이 부담스러운 어르신을 위해 전용{' '}
              <Link
                href="/senior"
                className="font-semibold text-[#1E3A5F] underline underline-offset-4 hover:text-slate-900"
              >
                큰글씨·음성 모드(/senior)
              </Link>
              를 별도로 제공합니다. 상단의{' '}
              <strong className="font-semibold text-slate-900">
                [글씨 더 크게]
              </strong>
              와{' '}
              <strong className="font-semibold text-slate-900">
                [느리게 듣기]
              </strong>{' '}
              토글, 전체·항목별 한국어 음성 읽어주기(TTS), 그리고 확인 결과를
              자녀나 가족에게 바로 보낼 수 있는 공유 기능을 통해 디지털
              취약계층도 안전하게 계약서 핵심을 살필 수 있습니다.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <ShieldCheck
                className="h-5 w-5 text-[#1E3A5F]"
                aria-hidden="true"
              />
              <span>3. 개인정보 보호 원칙 및 비법률 자문 경계</span>
            </h2>
            <p className="text-sm leading-[1.75] text-slate-700">
              {BRAND.displayName}은 회원가입이나 결제 없이 이용할 수 있으며,
              입력된 계약서 원문·사진·PDF를 자체 데이터베이스(DB)나 스토리지에
              저장하지 않습니다. 브라우저에서 주민등록번호·연락처·계좌번호 등을
              1차 자동 가림 처리하고, 전송 전 미리보기에서 본인 및 제3자 정보를
              직접 지울 수 있도록 설계했습니다. 또한 {BRAND.disclaimerFull}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              About {BRAND.brandName} (English Summary)
            </h2>
            <p className="mt-2 text-sm leading-[1.7] text-slate-600">
              {BRAND.shortDescriptionEn} Switch between Korean and English
              anytime using the <strong className="font-semibold text-slate-900">KR | EN</strong> toggle or visit{' '}
              <Link
                href="/?lang=en"
                className="font-semibold text-[#1E3A5F] underline underline-offset-4 hover:text-slate-900"
              >
                /?lang=en
              </Link>
              . All references strictly map to {LAW_WHITELIST.length} verified South Korean statutes (no invented citations), and personal contracts are never stored on our servers. {BRAND.disclaimerFullEn}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
            <h2 className="text-base font-bold text-slate-900">
              운영 정보 및 관련 페이지
            </h2>
            <dl className="mt-3 space-y-2 text-sm text-slate-600">
              <div className="flex flex-wrap gap-x-3">
                <dt className="font-semibold text-slate-900">운영 주체:</dt>
                <dd>{BRAND.privacyOfficer}</dd>
              </div>
              <div className="flex flex-wrap gap-x-3">
                <dt className="font-semibold text-slate-900">공식 문의:</dt>
                <dd>
                  <a
                    href={`mailto:${BRAND.contactEmail}`}
                    className="font-medium text-[#1E3A5F] hover:underline"
                  >
                    {BRAND.contactEmail}
                  </a>
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162C49]"
              >
                <span>모의 계약서 체험하기</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                문의 안내 보기
              </Link>
              <Link
                href="/privacy"
                className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                개인정보 처리방침
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
