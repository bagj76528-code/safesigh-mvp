import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Mail,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { BRAND, FEEDBACK_FORM_URLS, SITE_URL } from '@/config/brand';
import { BrandLogo } from '@/components/BrandLogo';

export const metadata: Metadata = {
  title: `문의 안내 (Contact) | ${BRAND.displayName}`,
  description: `${BRAND.displayName} 서비스 오류 제보, 법령 화이트리스트·해설 개선 제안, 개인정보 처리 문의 및 익명 베타 피드백 접수 안내 페이지입니다.`,
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: `문의 안내 | ${BRAND.displayName}`,
    description: `${BRAND.displayName} 운영팀 공식 연락처(${BRAND.contactEmail}) 및 문의 안내입니다.`,
    url: `${SITE_URL}/contact`,
    type: 'website',
    locale: 'ko_KR',
    siteName: BRAND.brandName,
  },
};

export default function ContactPage() {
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
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>문의 및 피드백 접수</span>
          </span>
          <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {BRAND.displayName} 운영팀 문의 안내
          </h1>
          <p className="mt-4 text-sm leading-[1.75] text-slate-600 sm:text-[15px]">
            {BRAND.displayName}을 사용하시면서 발견한 오류, 헷갈리는 쉬운 말
            표현, 추가되었으면 하는 대한민국 법령 화이트리스트 조문, 개인정보
            처리 관련 문의나 기관·학교 대상 모의 계약서 체험 협력 제안이 있다면
            아래 공식 창구로 편하게 연락해 주세요.
          </p>
        </section>

        <div className="mt-10 grid grid-cols-1 gap-5 border-t border-slate-200 pt-8 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-[#FAF9F7] p-6">
            <div className="flex items-center gap-2 text-[#1E3A5F]">
              <Mail className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                공식 이메일 문의
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              운영·오류 제보·개인정보 보호 관련 공식 문의는 아래 이메일로 접수해
              주시면 영업일 기준 2~3일 이내에 회신드리도록 노력하겠습니다.
            </p>
            <dl className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <div>
                <dt className="text-xs font-semibold text-slate-500">
                  운영 및 개인정보 보호담당
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {BRAND.privacyOfficer}
                </dd>
              </div>
              <div className="border-t border-slate-100 pt-2">
                <dt className="text-xs font-semibold text-slate-500">
                  공식 이메일 주소
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={`mailto:${BRAND.contactEmail}`}
                    className="font-mono text-sm font-semibold text-[#1E3A5F] hover:underline"
                  >
                    {BRAND.contactEmail}
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
            <div className="flex items-center gap-2 text-[#1E3A5F]">
              <MessageSquare className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                1분 익명 사용 후기
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              이메일 주소나 이름 없이 가볍게 화면 불편 사항이나 개선 아이디어를
              남기고 싶으시다면 익명 베타 피드백 설문을 이용해 주세요. 수집된
              의견은 다음 업데이트 우선순위 결정에 직접 반영됩니다.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href={FEEDBACK_FORM_URLS.ko}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#162C49]"
              >
                <span>익명 피드백 설문 열기 (KR)</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={FEEDBACK_FORM_URLS.en}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#1E3A5F] bg-white px-5 text-xs font-semibold text-[#1E3A5F] transition-colors hover:bg-[#F0F4F9]"
              >
                <span>English Feedback Form (EN)</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900">
            Contact Playn (English Summary)
          </h2>
          <p className="mt-2 text-sm leading-[1.7] text-slate-600">
            For bug reports, plain-English wording feedback, verified statute suggestions, or privacy inquiries, email{' '}
            <a
              href={`mailto:${BRAND.contactEmail}`}
              className="font-semibold text-[#1E3A5F] hover:underline"
            >
              {BRAND.contactEmail}
            </a>{' '}
            ({BRAND.privacyOfficerEn}), or submit anonymous feedback through our English-only form above. Please do not send unmasked personal contracts or individual legal-case requests.
          </p>
        </section>

        <section className="mt-8 space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            문의 시 꼭 확인해 주세요
          </h2>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 text-sm leading-[1.75] text-slate-700">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-1 h-5 w-5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="font-bold text-slate-900">
                  개별 법률 상담 및 개인정보 포함 원본 계약서는 접수하지 않습니다
                </p>
                <p>
                  {BRAND.displayName}은 AI 기반 계약서 읽기 보조 도구이며,
                  변호사법·공인노무사법상 법률 상담·감정·대리를 제공하지
                  않습니다. 이메일에 주민등록번호·계좌번호·상세 주소 등이 포함된
                  실제 개인 계약서 원본을 첨부하지 말아 주세요.
                </p>
                <p>
                  실제 계약 분쟁이나 구체적인 권리 구제가 필요한 경우에는
                  변호사·공인노무사 또는{' '}
                  <strong className="font-semibold text-slate-900">
                    대한법률구조공단(국번 없이 132), 고용노동부 고객상담센터(1350),
                    주택임대차분쟁조정위원회
                  </strong>{' '}
                  등 공식 공공 상담 기관의 도움을 받으시기 바랍니다.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <ShieldCheck
                className="h-4 w-4 text-[#1E3A5F]"
                aria-hidden="true"
              />
              <span>{BRAND.disclaimerShort}</span>
            </span>
            <div className="flex flex-wrap items-center gap-3 font-semibold text-[#1E3A5F]">
              <Link href="/about" className="hover:underline">
                서비스 소개
              </Link>
              <Link href="/privacy" className="hover:underline">
                개인정보 처리방침
              </Link>
              <Link href="/senior" className="hover:underline">
                {BRAND.easyReadShortName}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
