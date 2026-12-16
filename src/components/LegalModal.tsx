'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Globe, Scale, ShieldCheck, X } from 'lucide-react';

export type LegalModalTab = 'disclaimer' | 'privacy';

export interface LegalModalProps {
  isOpen: boolean;
  initialTab: LegalModalTab;
  onClose: () => void;
}

const MODAL_TABS: readonly { key: LegalModalTab; label: string }[] = [
  { key: 'disclaimer', label: '면책 고지 및 이용 안내' },
  { key: 'privacy', label: '개인정보 처리 및 국외 이전 안내' },
];

const CROSS_BORDER_ROWS: readonly { label: string; value: string }[] = [
  {
    label: '이전되는 항목',
    value:
      '사용자가 직접 입력하거나 업로드한 계약서 텍스트 및 이미지 내 포함 정보 (마스킹되지 않은 개인정보가 포함된 경우 해당 정보 포함)',
  },
  {
    label: '이전되는 국가',
    value: '미국 등 Google LLC의 글로벌 데이터센터 소재 국가',
  },
  {
    label: '이전 시기 및 방법',
    value:
      "사용자가 '계약서 분석' 버튼을 클릭하는 시점에 암호화된 네트워크(HTTPS)를 통해 API로 실시간 전송",
  },
  {
    label: '이전받는 자',
    value:
      'Google LLC (Gemini API 제공사 / 개인정보 보호 문의: Google Privacy Support)',
  },
  {
    label: '이용 목적 및 보유·이용 기간',
    value:
      'AI 계약서 텍스트 분석 및 결과 생성 목적에 한해 일시 처리되며, 서비스 운영자 서버에는 저장되지 않음 (단, API 제공사의 남용 방지 및 운영 정책에 따른 임시 로그 보관 기간 적용 가능)',
  },
  {
    label: '이전 거부권 및 불이익',
    value:
      '사용자는 국외 이전에 동의하지 않을 권리가 있으며, 동의하지 않을 경우 계약서 AI 분석 기능 이용이 제한됩니다.',
  },
];

interface LegalModalDialogProps {
  initialTab: LegalModalTab;
  onClose: () => void;
}

function LegalModalDialog({ initialTab, onClose }: LegalModalDialogProps) {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<LegalModalTab>(initialTab);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % MODAL_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + MODAL_TABS.length) % MODAL_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = MODAL_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = MODAL_TABS[nextIndex];
      if (target) {
        setActiveTab(target.key);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const titleId = `${baseId}-title`;
  const panelId = `${baseId}-panel`;
  const activeTabId = `${baseId}-tab-${activeTab}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
      >
        {/* 상단 헤더 + 탭 바 */}
        <div className="shrink-0 border-b border-slate-100 bg-white px-5 pt-5 pb-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-indigo-300">
                {activeTab === 'disclaimer' ? (
                  <Scale className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <h2
                  id={titleId}
                  className="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                >
                  세이프사인 이용 및 개인정보 안내
                </h2>
                <p className="text-xs text-slate-500">
                  안전한 서비스 이용을 위해 아래 내용을 확인해 주세요.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="안내 모달 닫기"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="법률 및 개인정보 안내 탭"
            className="mt-4 grid grid-cols-1 gap-1 rounded-2xl bg-slate-100 p-1 sm:grid-cols-2"
          >
            {MODAL_TABS.map((tab, index) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`${baseId}-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={panelId}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.key)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 sm:text-[13px] ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 스크롤 가능한 본문 */}
        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={activeTabId}
          className="flex-1 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-slate-700 sm:px-6"
        >
          {activeTab === 'disclaimer' ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  AI 분석 서비스 이용 및 면책 고지
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  세이프사인(SafeSign)의 AI 분석 결과 이용 시 반드시 아래 기준을
                  확인해 주세요.
                </p>
              </div>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  1. 서비스의 성격 (비법률 자문)
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  세이프사인(이하 &apos;서비스&apos;)은 인공지능(AI) 기술을 활용해
                  계약서 문구의 일반적인 리스크 패턴을 요약·설명하고 의사소통 문구
                  초안을 제안하는 문서 분석 보조 도구입니다. 본 서비스는
                  변호사법·공인노무사법상 법률 상담, 감정, 대리 또는 법률 문서 작성
                  행위를 제공하지 않습니다.
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  2. 정확성 및 최신성의 한계
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  AI 분석 결과는 모델의 기술적 한계로 인해 오류, 누락, 오탐지 또는
                  최신 법령·판례 미반영이 발생할 수 있습니다. 특히 당사자 간의 구두
                  합의나 실제 현장 근무·거주 여건은 분석에 반영되지 않습니다.
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  3. 책임의 제한
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  사용자는 본 서비스의 분석 결과와 추천 멘트를 단순 참고 자료로만
                  활용해야 하며, 계약 체결·수정·해지 및 분쟁 대응에 관한 최종 판단과
                  책임은 사용자 본인에게 있습니다. 서비스 운영자는 AI 분석 결과의
                  활용 또는 오탐지로 인해 발생한 직·간접적 손해에 대해 고의 또는
                  중대한 과실이 없는 한 책임을 지지 않습니다.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  개인정보 처리 및 국외 이전 안내
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  입력하신 계약서 데이터의 처리 원칙과 AI API 국외 이전 내역입니다.
                </p>
              </div>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  1. 수집 및 저장 원칙
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  본 서비스는 별도의 회원가입 없이 이용할 수 있으며, 사용자가 분석을
                  위해 입력한 계약서 텍스트 및 이미지는 서비스 운영자의 자체
                  데이터베이스(DB)에 저장하지 않습니다.
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  2. 민감정보 마스킹 의무
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  사용자는 계약서 업로드 전 성명, 주민등록번호, 주소, 계좌번호, 서명
                  등 개인을 식별할 수 있는 정보를 스스로 삭제하거나 가림
                  처리(마스킹)해야 합니다. 마스킹 미이행으로 인해 발생하는 개인정보
                  노출에 대한 책임은 사용자에게 있습니다.
                </p>
              </section>

              <section className="rounded-2xl border border-indigo-200/70 bg-white p-4">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  <h4 className="text-sm font-bold text-slate-900">
                    3. 문서 데이터의 국외 이전 고지
                  </h4>
                </div>
                <dl className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/50">
                  {CROSS_BORDER_ROWS.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-[150px_1fr] sm:gap-4"
                    >
                      <dt className="text-xs font-bold text-slate-700">
                        {row.label}
                      </dt>
                      <dd className="text-xs leading-relaxed text-slate-600">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h4 className="text-sm font-bold text-slate-900">
                  4. 사전 신청(대기자 명단) 이메일 수집 안내{' '}
                  <span className="font-normal text-slate-500">
                    (유료 기능 예약 시에만 해당)
                  </span>
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  사용자가 프리미엄 기능 사전 알림을 신청하는 경우 오픈 안내 및 혜택
                  제공을 위해 이메일 주소와 선택 설문 응답을 수집하며, 수집된 정보는
                  폼 처리 대행사(Formspree, 미국 소재)를 통해 전달됩니다. 수집된
                  이메일은 오픈 알림 발송 완료 또는 사용자의 삭제 요청 시 지체 없이
                  파기합니다.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* 하단 닫기 버튼 */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            확인했습니다
          </button>
        </div>
      </div>
    </div>
  );
}

export function LegalModal({ isOpen, initialTab, onClose }: LegalModalProps) {
  if (!isOpen) return null;
  return (
    <LegalModalDialog
      key={initialTab}
      initialTab={initialTab}
      onClose={onClose}
    />
  );
}
