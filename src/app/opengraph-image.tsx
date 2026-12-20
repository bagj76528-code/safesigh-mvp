import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'SafeSign — Contract Risk Intelligence';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const COPY = {
  badge: 'CONTRACT RISK INTELLIGENCE',
  titleLine1: '사인하기 전에, 3초만.',
  titleLine2: '계약서 독소조항 진단',
  subtitle: '알바 · 원룸 · 프리랜서 계약서 위험 분석과 정중한 수정 요청 멘트까지',
  pillHigh: 'DANGER 위험 감지',
  pillMedium: 'WARNING 주의 확인',
  pillLow: 'LOCAL MASKING ON',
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

async function loadLogoMarkDataUri(): Promise<string | null> {
  try {
    const filePath = path.join(process.cwd(), 'public', 'brand', 'logo-mark.png');
    const buffer = await readFile(filePath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  } catch {
    return null;
  }
}

export default async function Image() {
  const usedText = Object.values(COPY).join('') + 'SafeSign';
  const [fontData, logoDataUri] = await Promise.all([
    loadKoreanFont(usedText),
    loadLogoMarkDataUri(),
  ]);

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
          backgroundColor: '#F5F3EE',
          color: '#141413',
          fontFamily: fontData ? '"Noto Sans KR", sans-serif' : 'sans-serif',
          border: '16px solid #141413',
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
              border: '1.5px solid #141413',
              color: '#0E2A8A',
              fontSize: '18px',
              letterSpacing: '0.08em',
              marginBottom: '28px',
            }}
          >
            {COPY.badge}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: '64px',
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
              marginBottom: '22px',
            }}
          >
            <span>{COPY.titleLine1}</span>
            <span style={{ color: '#0E2A8A' }}>{COPY.titleLine2}</span>
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: '24px',
              color: '#52525B',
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
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '6px',
                backgroundColor: '#FEF2F2',
                border: '1.5px solid #DC2626',
                fontSize: '18px',
                color: '#DC2626',
              }}
            >
              <span>{COPY.pillHigh}</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '6px',
                backgroundColor: '#FFFBEB',
                border: '1.5px solid #D97706',
                fontSize: '18px',
                color: '#B45309',
              }}
            >
              <span>{COPY.pillMedium}</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '6px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #141413',
                fontSize: '18px',
                color: '#141413',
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
            borderRadius: '12px',
            backgroundColor: '#FFFFFF',
            border: '2px solid #141413',
            padding: '28px',
          }}
        >
          {logoDataUri ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoDataUri}
              alt="SafeSign"
              width={180}
              height={180}
              style={{ objectFit: 'contain' }}
            />
          ) : null}

          <div
            style={{
              display: 'flex',
              fontSize: '34px',
              color: '#141413',
              marginTop: '14px',
              letterSpacing: '-0.02em',
            }}
          >
            SafeSign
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
