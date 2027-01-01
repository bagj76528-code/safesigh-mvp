import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { BrandLogo } from '@/components/BrandLogo';

export const metadata: Metadata = {
  title: `개인정보 처리방침 및 국외이전 고지 | ${BRAND.displayName}`,
  description: `${BRAND.displayName}의 개인정보 수집·이용 원칙, 개인정보 보호법 제28조의8 제2항에 따른 국외이전 고지, 자동 가림 한계 및 만 14세 미만 이용 제한 안내입니다.`,
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: `개인정보 처리방침 및 국외이전 고지 | ${BRAND.displayName}`,
    description: `${BRAND.displayName}의 개인정보 처리 및 국외이전 고지 안내입니다.`,
    url: `${BRAND.siteUrl}/privacy`,
    type: 'website',
    locale: 'ko_KR',
    siteName: BRAND.brandName,
  },
};

const CROSS_BORDER_ITEMS = [
  {
    step: '①',
    label: '이전되는 개인정보 항목',
    value:
      '이용자가 직접 입력하거나 업로드한 계약서 텍스트, 사진, PDF에 포함된 정보 (가림 처리되지 않은 본인 및 제3자 개인정보가 포함된 경우 해당 정보 포함)',
  },
  {
    step: '②',
    label: '이전되는 국가, 이전 일시 및 방법',
    value: `${BRAND.crossBorderCountry} / 이용자가 분석 요청을 실행하는 시점에 암호화 통신(HTTPS)을 통해 API로 실시간 전송`,
  },
  {
    step: '③',
    label: '이전받는 자의 성명(법인명) 및 연락처',
    value: BRAND.googlePrivacyContact,
  },
  {
    step: '④',
    label: '이전받는 자의 개인정보 이용 목적 및 보유·이용 기간',
    value: BRAND.crossBorderRetention,
  },
  {
    step: '⑤',
    label: '이전 거부 방법·절차 및 거부 효과',
    value:
      '입력 화면의 [필수] 개인정보 국외이전 동의 체크박스를 선택하지 않음으로써 이전을 거부할 수 있습니다. 거부 시 실제 개인 계약서 AI 분석 이용이 제한되며, 개인정보가 포함되지 않은 모의 계약서 체험은 이용할 수 있습니다.',
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div
      data-ui-lang="ko"
      className="min-h-screen bg-white font-sans text-slate-900"
      style={{ wordBreak: 'keep-all', overflowWrap: 'break-word' }}
    >
      <header className="sticky top-0 z-20 h-14 border-b border-slate-100 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-full w-full max-w-4xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F]"
          >
            <BrandLogo variant="compact" />
          </Link>

          <Link
            href="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-[#F8FAFC] hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>홈으로 돌아가기</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#1E3A5F]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>개인정보 처리방침 및 국외이전 고지</span>
          </div>
          <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {BRAND.displayName} 개인정보 처리방침
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {BRAND.displayName}은 별도의 회원가입이나 결제 없이 이용할 수 있는
            무료 계약서 읽기 보조 도구입니다. 이용자의 개인정보를 최소한으로
            처리하며, 실제 개인 문서 입력 시 적용되는 수집·이용 및 국외이전
            사항을 아래에 투명하게 안내합니다.
          </p>
        </div>

        <div className="mt-10 space-y-8 border-t border-slate-200 pt-8 text-sm leading-relaxed text-slate-700">
          {/* 1. 수집·이용 원칙 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              1. 개인정보의 수집·이용 항목, 목적 및 보유·파기 기간
            </h2>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <dl className="divide-y divide-slate-200 bg-white">
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">수집 항목</dt>
                  <dd className="text-slate-600">
                    이용자가 분석을 위해 직접 입력한 계약서 텍스트, 사진, PDF
                    문서 내용 (가림 처리되지 않은 식별정보 포함), 서비스 보호용
                    접속 IP(분당·일일 요청 제한 판단 목적의 일시 메모리 처리)
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">이용 목적</dt>
                  <dd className="text-slate-600">
                    계약서 조항의 쉬운 한국어 해설 및 정중한 확인 질문 초안
                    생성, 과도한 자동 요청 차단
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">
                    보유 및 이용 기간
                  </dt>
                  <dd className="text-slate-600">
                    계약서 텍스트·사진·PDF는 {BRAND.brandName} 자체
                    데이터베이스(DB)나 파일 스토리지에 저장하지 않으며, AI 응답
                    생성 완료 즉시 서버 메모리에서 파기합니다.
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">
                    동의 거부권 및 불이익
                  </dt>
                  <dd className="text-slate-600">
                    이용자는 개인정보 수집·이용에 동의하지 않을 권리가 있으며,
                    동의하지 않을 경우 실제 개인 계약서 분석 이용이 제한됩니다.
                    (개인정보가 없는 모의 계약서 체험은 이용 가능)
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* 2. 국외이전 고지 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              2. 개인정보의 국외이전 고지 (개인정보 보호법 제28조의8 제2항)
            </h2>
            <p className="text-slate-600">
              <strong className="font-semibold text-slate-900">
                국외이전 법적 근거:
              </strong>{' '}
              개인정보 보호법 제28조의8 제1항 제1호 (정보주체로부터 국외이전에
              관한 별도의 동의를 받은 경우)
            </p>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <dl className="divide-y divide-slate-200 bg-white">
                {CROSS_BORDER_ITEMS.map((item) => (
                  <div
                    key={item.step}
                    className="grid grid-cols-1 gap-1 px-4 py-3.5 sm:grid-cols-[240px_1fr] sm:gap-4"
                  >
                    <dt className="font-semibold text-slate-900">
                      {item.step} {item.label}
                    </dt>
                    <dd className="text-slate-600">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="text-xs text-slate-500">
              ※ 현재 베타 검증 기간에는 모의 계약서 체험 중심으로 운영되며, 실제
              문서를 입력할 경우 이름·연락처·주소 등 개인정보를 반드시 먼저
              가려야 합니다.
            </p>
          </section>

          {/* 3. 자동 가림 한계 및 제3자 정보 보호 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              3. 자동 가림 기능의 한계 및 제3자 개인정보 보호 안내
            </h2>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-slate-700">
              <ul className="space-y-2">
                <li>
                  · 텍스트 입력 시 브라우저에서 주민등록번호, 전화번호, 이메일,
                  계좌번호, 사업자등록번호 등의 정형 패턴을 1차 자동
                  가림하지만, 모든 개인정보를 빠짐없이 가리지 못할 수 있습니다.
                </li>
                <li>
                  · 전송 전 미리보기 화면에서 남아 있는 본인 정보와{' '}
                  <strong className="font-semibold text-slate-900">
                    제3자(대표자·사업주·임대인·중개인·연대보증인 등)의 개인정보
                  </strong>
                  를 반드시 직접 확인해 삭제하거나 일괄 가림 처리해 주세요.
                </li>
                <li>
                  ·{' '}
                  <strong className="font-semibold text-slate-900">
                    {BRAND.photoPdfMaskingNotice}.
                  </strong>
                </li>
              </ul>
            </div>
          </section>

          {/* 4. 만 14세 미만 아동 */}
          <section className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              4. 만 14세 미만 아동의 개인정보 보호
            </h2>
            <p className="text-slate-600">{BRAND.under14Notice}</p>
          </section>

          {/* 5. 개인정보 보호책임자 및 문의처 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              5. 개인정보 보호책임자 및 문의처
            </h2>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <dl className="divide-y divide-slate-200">
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">
                    개인정보 보호책임자
                  </dt>
                  <dd className="text-slate-600">{BRAND.privacyOfficer}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">문의 이메일</dt>
                  <dd className="text-slate-600">{BRAND.contactEmail}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-semibold text-slate-900">시행일</dt>
                  <dd className="text-slate-600">2026년 12월 26일</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* 6. 비법률 자문 고지 */}
          <section className="space-y-2 border-t border-slate-200 pt-6">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              비법률 자문 고지
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              {BRAND.disclaimerFull}
            </p>
          </section>

          {/* 7. English Privacy Summary */}
          <section className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <h2 className="text-sm font-bold tracking-tight text-slate-900">
              English Summary (Privacy &amp; Cross-Border Notice)
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              No account is required. Contract text, images, and PDFs are never stored on Playn servers or databases and are discarded from memory right after generating the response. When AI checks run, submitted content is transmitted over HTTPS to Google LLC ({BRAND.crossBorderCountryEn}) under separate informed consent (South Korea PIPA Art. 28-8). {BRAND.photoPdfMaskingNoticeEn} {BRAND.under14NoticeEn} Privacy contact: {BRAND.privacyOfficerEn} ({BRAND.contactEmail}). {BRAND.disclaimerFullEn}
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
