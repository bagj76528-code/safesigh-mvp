'use client';

interface SafeSignEmblemProps {
  className?: string;
}

export default function SafeSignEmblem({
  className = 'w-36 h-36 sm:w-44 sm:h-44',
}: SafeSignEmblemProps) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* 배경 은은한 오로라 글로우 */}
      <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-indigo-500/25 via-cyan-400/20 to-emerald-400/25 blur-2xl animate-pulse" />

      <svg
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full drop-shadow-[0_0_24px_rgba(99,102,241,0.35)]"
        aria-label="SafeSign AI 스캐너 엠블럼"
      >
        <defs>
          {/* 방패 외곽선 그라데이션 */}
          <linearGradient
            id="shieldStroke"
            x1="25"
            y1="20"
            x2="135"
            y2="145"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>

          {/* 방패 내부 유리 질감 채우기 */}
          <linearGradient
            id="shieldFill"
            x1="80"
            y1="20"
            x2="80"
            y2="142"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0.35" />
          </linearGradient>

          {/* 펜촉 메탈릭 그라데이션 */}
          <linearGradient
            id="nibGrad"
            x1="60"
            y1="46"
            x2="100"
            y2="116"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="60%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#67E8F9" />
          </linearGradient>

          {/* 스캔 라인 레이저 그라데이션 */}
          <linearGradient
            id="scanLineGrad"
            x1="24"
            y1="0"
            x2="136"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
            <stop offset="20%" stopColor="#34D399" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#A5F3FC" stopOpacity="1" />
            <stop offset="80%" stopColor="#818CF8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
          </linearGradient>

          {/* 스캔 잔상(빛 번짐) 그라데이션 */}
          <linearGradient id="scanTrailGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.32" />
          </linearGradient>

          {/* 스캔 빛이 방패 안쪽에만 깔끔하게 맺히도록 클리핑 */}
          <clipPath id="shieldInnerClip">
            <path d="M80 24 C97 24 114 31 126 37 V76 C126 107 106 127 80 138 C54 127 34 107 34 76 V37 C46 31 63 24 80 24 Z" />
          </clipPath>
        </defs>

        {/* 애니메이션 키프레임 (컴포넌트 자체 내장) */}
        <style>{`
          @keyframes safeSignScan {
            0%, 100% { transform: translateY(28px); opacity: 0.35; }
            15%, 85% { opacity: 1; }
            50% { transform: translateY(126px); opacity: 1; }
          }
          @keyframes orbitSpin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .ss-scan-beam {
            animation: safeSignScan 2.8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          }
          .ss-orbit {
            transform-origin: 80px 80px;
            animation: orbitSpin 24s linear infinite;
          }
        `}</style>

        {/* 외곽 회전 테크 링 (미세한 스캐너 느낌) */}
        <circle
          cx="80"
          cy="80"
          r="72"
          stroke="url(#shieldStroke)"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="6 8"
          className="ss-orbit"
        />

        {/* 방패 본체 */}
        <path
          d="M80 20 C98 20 116 28 130 34 V76 C130 109 108 130 80 142 C52 130 30 109 30 76 V34 C44 28 62 20 80 20 Z"
          fill="url(#shieldFill)"
          stroke="url(#shieldStroke)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* 방패 내부 보조 라인 */}
        <path
          d="M80 27 C96 27 112 34 123 39 V76 C123 104 104 123 80 134 C56 123 37 104 37 76 V39 C48 34 64 27 80 27 Z"
          stroke="#FFFFFF"
          strokeOpacity="0.12"
          strokeWidth="1"
        />

        {/* 중앙 만년필 펜촉 (계약·서명 상징) */}
        <g>
          {/* 펜촉 상단 링 */}
          <rect
            x="66"
            y="45"
            width="28"
            height="6.5"
            rx="3.25"
            fill="url(#nibGrad)"
            fillOpacity="0.9"
          />
          {/* 펜촉 몸체 */}
          <path
            d="M68 55 H92 C95 62 98 69 100 75 C94 88 87 102 80 114 C73 102 66 88 60 75 C62 69 65 62 68 55 Z"
            fill="url(#nibGrad)"
            fillOpacity="0.16"
            stroke="url(#nibGrad)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* 펜촉 중앙 갈라짐(Slit) */}
          <line
            x1="80"
            y1="114"
            x2="80"
            y2="82"
            stroke="#E2E8F0"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* 펜촉 숨구멍(Breather Hole) */}
          <circle
            cx="80"
            cy="78"
            r="3.8"
            fill="#0F172A"
            stroke="#67E8F9"
            strokeWidth="2"
          />
        </g>

        {/* AI 스캔 라인 & 방패 내부 빛 잔상 */}
        <g clipPath="url(#shieldInnerClip)">
          <g className="ss-scan-beam">
            <rect
              x="24"
              y="-26"
              width="112"
              height="26"
              fill="url(#scanTrailGrad)"
            />
            <rect
              x="24"
              y="-1.5"
              width="112"
              height="3"
              rx="1.5"
              fill="url(#scanLineGrad)"
            />
          </g>
        </g>

        {/* 방패 밖으로 살짝 뻗어나가는 레이저 하이라이트 */}
        <g className="ss-scan-beam">
          <line
            x1="22"
            y1="0"
            x2="138"
            y2="0"
            stroke="url(#scanLineGrad)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
