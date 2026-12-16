import { ImageResponse } from 'next/og';

export const alt = '세이프사인 (SafeSign) - 서명 전 10초, 계약서 독소조항 AI 스캐너';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const COPY = {
  badge: '계약서 독소조항 AI 스캐너',
  titleLine1: '서명 전 10초,',
  titleLine2: '독소조항 AI 스캔',
  subtitle: '알바 · 원룸 · 프리랜서 계약서 위험 분석과 수정 멘트까지',
  brandKr: '세이프사인',
  pillHigh: '위험 감지',
  pillMedium: '주의 확인',
  pillLow: '안전 통과',
};

async function loadKoreanFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const url = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(text)}`;
    const cssRes = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
      },
    });
    const css = await cssRes.text();
    const match = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
    if (!match?.[1]) return null;

    const fontRes = await fetch(match[1]);
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export default async function Image() {
  const usedText = Object.values(COPY).join('') + 'SafeSign';
  const fontData = await loadKoreanFont(usedText);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '64px 76px',
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #1E1B4B 100%)',
          color: '#F8FAFC',
          fontFamily: fontData ? '"Noto Sans KR", sans-serif' : 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-120px',
            right: '-80px',
            width: '460px',
            height: '460px',
            borderRadius: '9999px',
            background: 'radial-gradient(circle, rgba(99,102,241,0.28) 0%, rgba(15,23,42,0) 70%)',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-140px',
            left: '-60px',
            width: '420px',
            height: '420px',
            borderRadius: '9999px',
            background: 'radial-gradient(circle, rgba(52,211,153,0.18) 0%, rgba(15,23,42,0) 70%)',
            display: 'flex',
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '710px', zIndex: 10 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              alignSelf: 'flex-start',
              padding: '10px 20px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(129, 140, 248, 0.16)',
              border: '1.5px solid rgba(129, 140, 248, 0.45)',
              color: '#A5B4FC',
              fontSize: '22px',
              marginBottom: '28px',
            }}
          >
            {COPY.badge}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: '68px',
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
              marginBottom: '24px',
            }}
          >
            <span>{COPY.titleLine1}</span>
            <span style={{ color: '#67E8F9' }}>{COPY.titleLine2}</span>
          </div>

          <div style={{ display: 'flex', fontSize: '26px', color: '#CBD5E1', marginBottom: '44px' }}>
            {COPY.subtitle}
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 18px',
                borderRadius: '14px',
                backgroundColor: 'rgba(244, 63, 94, 0.14)',
                border: '1px solid rgba(244, 63, 94, 0.4)',
                fontSize: '20px',
                color: '#FDA4AF',
              }}
            >
              <div style={{ width: '12px', height: '12px', borderRadius: '9999px', backgroundColor: '#F43F5E', display: 'flex' }} />
              <span>{COPY.pillHigh}</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 18px',
                borderRadius: '14px',
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                fontSize: '20px',
                color: '#FCD34D',
              }}
            >
              <div style={{ width: '12px', height: '12px', borderRadius: '9999px', backgroundColor: '#F59E0B', display: 'flex' }} />
              <span>{COPY.pillMedium}</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 18px',
                borderRadius: '14px',
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                fontSize: '20px',
                color: '#6EE7B7',
              }}
            >
              <div style={{ width: '12px', height: '12px', borderRadius: '9999px', backgroundColor: '#10B981', display: 'flex' }} />
              <span>{COPY.pillLow}</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '310px',
            height: '380px',
            borderRadius: '36px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            border: '1.5px solid rgba(255, 255, 255, 0.16)',
            zIndex: 10,
          }}
        >
          <svg width="210" height="210" viewBox="0 0 160 160" fill="none">
            <defs>
              <linearGradient id="ogShieldStroke" x1="25" y1="20" x2="135" y2="145" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#818CF8" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id="ogScanLine" x1="20" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
                <stop offset="50%" stopColor="#A5F3FC" stopOpacity="1" />
                <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M80 20 C98 20 116 28 130 34 V76 C130 109 108 130 80 142 C52 130 30 109 30 76 V34 C44 28 62 20 80 20 Z"
              fill="rgba(255,255,255,0.08)"
              stroke="url(#ogShieldStroke)"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <rect x="66" y="45" width="28" height="6.5" rx="3.25" fill="#E2E8F0" />
            <path
              d="M68 55 H92 C95 62 98 69 100 75 C94 88 87 102 80 114 C73 102 66 88 60 75 C62 69 65 62 68 55 Z"
              fill="rgba(226,232,240,0.14)"
              stroke="#E2E8F0"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <line x1="80" y1="114" x2="80" y2="82" stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="80" cy="78" r="4" fill="#0F172A" stroke="#67E8F9" strokeWidth="2.2" />
            <line x1="20" y1="88" x2="140" y2="88" stroke="url(#ogScanLine)" strokeWidth="3.5" strokeLinecap="round" />
          </svg>

          <div style={{ display: 'flex', fontSize: '34px', color: '#FFFFFF', marginTop: '12px', letterSpacing: '0.01em' }}>
            SafeSign
          </div>
          <div style={{ display: 'flex', fontSize: '20px', color: '#94A3B8', marginTop: '4px' }}>
            {COPY.brandKr}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fontData
        ? [{ name: 'Noto Sans KR', data: fontData, style: 'normal', weight: 700 }]
        : undefined,
    },
  );
}
