import { ImageResponse } from 'next/og';
import { BRAND } from '@/config/brand';

export const alt = `${BRAND.displayName} — ${BRAND.tagline}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const COPY = {
  badge: '계약서 읽기 보조 · 모의 체험',
  titleLine1: '서명 전에 한 번만,',
  titleLine2: '어려운 계약서를 쉬운 말로',
  subtitle: '알바 · 자취 · 프리랜서 첫 계약서 핵심 쟁점과 확인 질문 초안까지',
  pillHigh: '법령상 확인 필요',
  pillMedium: '추가 확인 권장',
  pillLow: '전송 전 가림 확인',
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
  const usedText =
    Object.values(COPY).join('') + BRAND.brandName + BRAND.brandNameKo + 'P';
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
          backgroundColor: '#FAF9F7',
          color: '#0F172A',
          fontFamily: fontData ? '"Noto Sans KR", sans-serif' : 'sans-serif',
          border: '16px solid #1E3A5F',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            maxWidth: '720px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              alignSelf: 'flex-start',
              padding: '8px 16px',
              borderRadius: '6px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #1E3A5F',
              color: '#1E3A5F',
              fontSize: '18px',
              letterSpacing: '0.04em',
              marginBottom: '28px',
            }}
          >
            {COPY.badge}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: '58px',
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              marginBottom: '22px',
            }}
          >
            <span>{COPY.titleLine1}</span>
            <span style={{ color: '#1E3A5F' }}>{COPY.titleLine2}</span>
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: '23px',
              color: '#475569',
              marginBottom: '40px',
            }}
          >
            {COPY.subtitle}
          </div>

          <div style={{ display: 'flex', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '10px 16px',
                borderRadius: '6px',
                backgroundColor: '#FEF2F2',
                border: '1.5px solid #DC2626',
                fontSize: '17px',
                color: '#DC2626',
              }}
            >
              <span>{COPY.pillHigh}</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '10px 16px',
                borderRadius: '6px',
                backgroundColor: '#FFFBEB',
                border: '1.5px solid #D97706',
                fontSize: '17px',
                color: '#B45309',
              }}
            >
              <span>{COPY.pillMedium}</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '10px 16px',
                borderRadius: '6px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #1E3A5F',
                fontSize: '17px',
                color: '#1E3A5F',
              }}
            >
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
            width: '280px',
            height: '320px',
            borderRadius: '16px',
            backgroundColor: '#FFFFFF',
            border: '2px solid #1E3A5F',
            padding: '28px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '124px',
              height: '124px',
              borderRadius: '26px',
              backgroundColor: '#1E3A5F',
            }}
          >
            <svg
              width="104"
              height="104"
              viewBox="0 0 512 512"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 122 76 L 306 76 L 398 168 L 398 206 A 70 70 0 0 1 328 276 L 178 276 L 178 412 A 14 14 0 0 1 164 426 L 122 426 A 14 14 0 0 1 108 412 L 108 90 A 14 14 0 0 1 122 76 Z"
                fill="#FFFFFF"
              />
              <path
                d="M 178 136 L 288 136 Q 318 136 324 168 L 324 188 A 28 28 0 0 1 296 216 L 178 216 Z"
                fill="#1E3A5F"
              />
              <path
                d="M 306 72 L 306 154 Q 306 168 320 168 L 402 168"
                fill="none"
                stroke="#1E3A5F"
                strokeWidth="12"
                strokeLinejoin="round"
              />
              <g transform="translate(332 342) rotate(45) scale(0.9)">
                <path
                  d="M -28 -44 L 28 -44 L 42 -6 C 42 22 16 46 0 64 C -16 46 -42 22 -42 -6 Z"
                  fill="#FFFFFF"
                />
                <rect x="-4.5" y="4" width="9" height="54" rx="4.5" fill="#1E3A5F" />
                <circle cx="0" cy="2" r="10.5" fill="#1E3A5F" />
              </g>
              <rect x="206" y="398" width="192" height="28" rx="14" fill="#FFFFFF" />
            </svg>
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: '36px',
              color: '#0F172A',
              marginTop: '18px',
              letterSpacing: '-0.02em',
            }}
          >
            {BRAND.brandName}
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: '20px',
              color: '#64748B',
              marginTop: '4px',
            }}
          >
            {BRAND.brandNameKo}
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
