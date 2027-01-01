# Playn (플레인) Brand Guidelines v1.0

> Last updated: 2027-01-01  
> Status: Active (Single Source of Truth)  
> Code Reference: `src/config/brand.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/BrandLogo.tsx`

## Quick Reference

| Element | Value |
| :--- | :--- |
| Brand Name | **Playn** (한글명: **플레인** / 표기: `Playn (플레인)`) |
| Tagline | `서명 전에 한 번만, 어려운 계약서를 쉬운 말로` |
| Primary Color | Deep Ink Navy `#1E3A5F` (Hover `#162C49`) |
| Surface Palette | Pure White `#FFFFFF` · Warm Paper `#FAF9F7` · Cool Senior Gray `#F2F4F6` |
| Primary Font | `Pretendard Variable` (+ `Inter`, `Noto Sans KR`, `JetBrains Mono`) |
| Voice | 차분하고 신뢰감 있는, 쉬운 말로 풀어주는, 법적 선을 지키는 조력자 |
| Mandatory Disclaimer | `참고용 정보이며 법률 자문이 아닙니다` |
| Official Domain | `https://playn-kr.vercel.app` (Easy-Read: `/senior`) |

---

## 1. Brand Strategy & Messaging Framework

### Mission & Vision
- **Mission:** 알바·자취·생활 계약서 앞에서 막막함을 느끼는 16~24세 초보 서명자와 어르신이 어려운 문구를 쉬운 한국어로 이해하고, 정중하게 확인 질문할 수 있도록 돕습니다.
- **Vision:** 누구나 계약서에 서명하기 전에 "이게 무슨 뜻인지" 스스로 이해하고 질문할 수 있는 일상.

### Positioning Statement
> **Playn(플레인)**은 첫 계약서·생활 약관을 이해하기 어려운 **16~24세 초보 서명자와 어르신**을 위한 **한국어 계약서 읽기 보조 도구**입니다. AI가 법령을 지어내지 못하도록 **국가법령정보센터 검수 화이트리스트 조문**만 연결하고, 바로 복사해 물어볼 수 있는 **정중한 확인 질문 초안**과 **어르신 큰글씨·음성 모드**를 제공합니다.

### Elevator Pitches
- **10초 (한 줄):** 서명 전에 한 번만, 어려운 계약서를 쉬운 말과 정중한 질문 문구로 정리해 주는 무료 읽기 보조 도구, Playn(플레인)입니다.
- **30초 (핵심 차별점):** 첫 알바나 원룸 계약서, 통신 약관에 숨어 있는 헷갈리는 조항을 원문 강조 → 쉬운 한국어 풀이 → 국가법령정보센터 공식 조문 → 확신 정도 → 물어볼 말 5단계로 정리합니다. 개인정보는 자체 서버에 저장하지 않으며, 부모님을 위한 큰글씨·음성 모드(`/senior`)까지 지원합니다.

### Audience Messaging Matrix

| 타깃 세그먼트 | 핵심 고민 (Pain Point) | 핵심 메시지 | 기본 CTA |
| :--- | :--- | :--- | :--- |
| **16~24세 초보 서명자** (알바·원룸·외주) | "다들 이렇게 쓴다"는 말에 불리한 조항을 그냥 넘길까 불안하고, 뭐라고 물어봐야 할지 모름 | 어려운 조항을 쉬운 말로 풀고, `"확인 차 여쭙니다"` 톤의 질문 초안까지 바로 복사 | `모의 계약서로 먼저 체험하기` |
| **60세+ 어르신 & 자녀** (`/senior` Easy-Read) | 작은 글씨와 어려운 한자어 약관을 읽기 어렵고, 혼자 결정하기 부담스러움 | 더 큰 글씨와 또박또박한 한국어 음성 안내, 가족에게 한 번에 공유 | `큰 소리로 읽어주기` · `가족에게 결과 보내기` |

---

## 2. Color Palette

Playn은 **AI 템플릿 느낌(보라·네온 그라데이션·그림자 남용)을 완전히 배제**하고, 종이 문서와 신뢰감 있는 딥 잉크 네이비 1개 포인트 컬러만 사용하는 **한국형 법률·핀테크 에디토리얼 팔레트**를 따릅니다.

### Primary Colors

| Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- |
| **Ink Navy (Primary)** | `#1E3A5F` | `rgb(30, 58, 95)` | 주요 CTA 버튼, 브랜드 심볼, 활성 탭·토글, 포커스 링, 링크 |
| **Ink Navy Hover** | `#162C49` | `rgb(22, 44, 73)` | Primary 버튼 hover/active 상태 |
| **Navy Tint (Message)** | `#F4F7FA` / `#F0F4F9` | `rgb(244, 247, 250)` | `05 · 물어볼 말` 대화 카드 배경, 보조 배지 배경 |

### Neutral Palette

| Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- |
| **Pure White** | `#FFFFFF` | `rgb(255, 255, 255)` | 기본 워크스페이스 배경, 카드 내부 |
| **Archival Paper** | `#FAF9F7` | `rgb(250, 249, 247)` | 첫 진입 화면, 모의 계약서 실습 섹션, 가이드 패널 |
| **Subtle Surface** | `#F8FAFC` | `rgb(248, 250, 252)` | 근거 조문 카드, 푸터, 보조 배너 |
| **Senior Canvas** | `#F2F4F6` | `rgb(242, 244, 246)` | `/senior` 전용 배경 (흰 카드와 부드러운 분리) |
| **Ink Primary** | `#0F172A` / `#191F28` | `rgb(15, 23, 42)` | 제목 및 본문 기본 텍스트 |
| **Ink Secondary** | `#475569` / `#4E5968` | `rgb(71, 85, 105)` | 보조 설명, 안내 문구 |
| **Hairline Border** | `#E2E8F0` / `#E5E8EB` | `rgb(226, 232, 240)` | 1px 카드 테두리 및 구분선 |

### Semantic Status Colors (절대 금지: 빨간 밑줄, "위험" 배지)

| State | Accent Hex | Text Hex | Surface Hex | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **확인 필요** (`badge: "확인 필요"`) | `#DC2626` / `#D92D20` | `#B91C1C` / `#B42318` / `#7F1D1D` | `#FEF2F2` / `#FFF0F0` | 3~4px 좌측 강조 바, 상태 도트, 확인 필요 배지 |
| **참고** (`badge: "참고"`) | `#D97706` / `#F59E0B` | `#92400E` / `#B45309` | `#FFFBEB` / `#FFF8E6` | 추가 확인 권장 배지, 주의 안내 박스 |
| **높은 확신 / 정상** | `#059669` / `#067647` | `#065F46` | `#ECFDF5` / `#ECFDF3` | 확신 정도 `높음`, 정상 조항 피드백, 개인정보 미저장 배지 |
| **가족 공유 (`/senior` 전용)** | `#FEE500` | `#191F28` | `#FEE500` | 카카오톡 친화적 `가족에게 결과 보내기` 대형 버튼 |

### WCAG 2.1 Accessibility Contrast Verification
- `#0F172A` on `#FFFFFF`: **17.85:1 (AAA)**
- `#1E3A5F` on `#FFFFFF`: **11.55:1 (AAA)**
- `#B42318` on `#FFF0F0`: **5.74:1 (AA+)**
- `#92400E` on `#FFF8E6`: **6.63:1 (AA+)**
- `#475569` on `#FFFFFF`: **7.58:1 (AAA)**
- **규칙:** 색상만으로 상태를 전달하지 않고 반드시 텍스트 라벨(`확인 필요`, `참고`)과 `lucide-react` 아이콘을 병기합니다.

---

## 3. Typography

### Font Stack
```css
--font-sans: "Pretendard Variable", "Pretendard", var(--font-inter),
  var(--font-noto-sans-kr), -apple-system, BlinkMacSystemFont,
  "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Roboto, sans-serif;
--font-mono: var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo,
  Monaco, Consolas, monospace;
```

### Korean Readability Rules (필수)
- **어절 줄바꿈:** 모든 한국어 컨테이너에 `word-break: keep-all; overflow-wrap: break-word;` 적용 (`"70%만 지 / 급한다"` 같은 깨짐 원천 차단)
- **균형 줄바꿈:** 히어로 헤드라인·서브 카피에 `text-wrap: balance;` 적용
- **자간 보정:** 한국어 제목 `letter-spacing: -0.024em`, 본문 `letter-spacing: -0.012em`
- **숫자 정렬:** 조항 번호(`01`, `02`), 건수(`확인 필요 3건`), 타이머에 `font-variant-numeric: tabular-nums` 적용

### Type Scale — Standard Mode (`/`)

| Role | Desktop | Mobile | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Entry Hero H1 | `46px` | `30px` | 700 | `1.18~1.20` | `-0.03em` |
| Section H2 | `20~21px` | `18px` | 700 | `1.30` | `-0.024em` |
| Clause Title H3 | `17px` | `16px` | 700 | `1.35` | `-0.024em` |
| Body (Reason Plain) | `15px` | `15px` | 400 | `1.70~1.72` | `-0.012em` |
| Quote / Script | `14px` | `13.5~14px` | 500~600 | `1.68~1.72` | `-0.012em` |
| Step Label / Index (Mono) | `11~12px` | `11~12px` | 600 | `1.40` | `0.02em` |

### Type Scale — Senior Easy-Read Mode (`/senior`)

| Role | 기본 큰글씨 | `[글씨 더 크게]` ON | Weight | Line Height |
| :--- | :--- | :--- | :---: | :---: |
| Hero Title | `28~32px` | `32~36px` | 700 | `1.30~1.32` |
| Section / Card Title | `22~24px` | `26~30px` | 700 | `1.35` |
| Body | `19~20px` | `23~25px` | 400~500 | `1.65~1.68` |
| Quote Excerpt | `18px` | `21px` | 600 | `1.65` |
| Primary CTA Button | `20~21px` (`min-h: 70~72px`) | `22~24px` (`min-h: 70~72px`) | 700 | `1.30` |

---

## 4. Logo Usage

현재 코드 구현: `src/components/BrandLogo.tsx` (향후 KIPRIS 상표 최종 확정 및 정식 심볼 확정 시 단일 파일 교체로 전체 반영).

### Variants

| Variant | Usage | Spec |
| :--- | :--- | :--- |
| **`primary`** | 첫 진입 화면(Entry Screen), 소개 자료 | `44×44px` 네이비 심볼 + `Playn` 워드마크 + `플레인 · 쉬운 계약서 읽기` |
| **`compact`** | 상단 고정 헤더 (`h-14`) | `24×24px` 심볼 + `Playn` + `플레인` |
| **`stacked`** | 로딩 중앙 화면, 정사각 배지 | 중앙 정렬 `44×44px` 심볼 + 하단 `Playn 플레인` |
| **`mark`** | 푸터, 파비콘, 앱 아이콘, SNS 프로필 | `#1E3A5F` 배경 + 화이트 `P` 마크 |

### Clear Space & Don'ts
- **최소 여백(Clear Space):** 심볼 높이의 `0.5x` 이상 (SNS 원형 프로필 크롭 시 사방 20% 이상 여백 확보).
- **금지 사항:** 로고 비율 왜곡, 승인 팔레트 외 그라데이션·네온 글로우 적용, 옛 이름(`SafeSign`/`세이프사인`) 혼용 금지.

---

## 5. Voice, Tone & Legal Copy Guardrails

### Brand Personality (Voice Chart)

| 성격 | 우리는 이렇게 말합니다 (We Are) | 우리는 이렇게 말하지 않습니다 (We Are Not) |
| :--- | :--- | :--- |
| **쉬움 (Plain)** | 한자어·법률어를 일상 한국어 1~2문장으로 풀어 설명 | "강행규정 위반에 따른 무효 사유" 같은 딱딱한 판결문체 |
| **신중함 (Grounded)** | 검수된 공식 조문 근거와 확신 정도를 투명하게 제시 | AI가 법원·변호사처럼 단정·판정하거나 조문을 지어냄 |
| **정중함 (Respectful)** | `"확인 차 여쭙니다..."`로 시작해 실전 대화를 돕는 톤 | 상대방을 공격하거나 분쟁을 부추기는 과격한 표현 |
| **존중 (Accessible)** | 초보 서명자·어르신 모두에게 따뜻하고 또박또박한 존댓말 | 가르치려 들거나 불안을 과장하는 공포 마케팅 |

### Context Tone Guide

| 채널 / 상황 | 톤 | 권장 예시 |
| :--- | :--- | :--- |
| 첫 화면 / SNS | 담백한 공감, 실용 중심 | "서명 전에 한 번만, 어려운 계약서를 쉬운 말로." |
| 조항 해설 (`reasonPlain`) | 친절하고 분명한 일상어 | "전입신고를 못 하면 집주인이 바뀔 때 보증금을 지키기 어려워져요." |
| 물어볼 말 (`questionScript`) | 부드러운 확인 질문형 (기본) | "확인 차 여쭙니다. 입주 당일 전입신고와 확정일자가 가능한지 확인 부탁드려요." |
| 에러 / 지연 안내 | 침착하고 현실적인 해결 안내 | "조항을 꼼꼼히 확인하고 있어요 (보통 5~10초 정도 걸려요)." |
| 면책 / 개인정보 고지 | 명확하고 정직한 고지 | "참고용 정보이며 법률 자문이 아닙니다. 자체 서버에 저장하지 않습니다." |

### Prohibited Terms (법적·브랜드 절대 금지어)

| 금지 표현 | 사유 | 대체 권장 표현 |
| :--- | :--- | :--- |
| `불법`, `위법`, `무효` | 변호사법·공인노무사법상 법률 단정(비변호사 법률감정) 오해 차단 | `법령 기준과 다를 수 있음`, `서명 전 확인이 필요함` |
| `법률 판단`, `법률 자문` | 비법률 자문 서비스 정체성 훼손 | `법령 참고 확인`, `계약서 읽기 보조 도구` |
| `독소조항`, `위험` (배지) | 과도한 공포 조장 및 단정적 레이블 방지 | `확인 필요` (배지), `확인이 필요한 조항` |
| `3초만`, `10초 완성` | 실측 응답 시간(평균 5~10초)과 불일치하는 과장 카피 | `서명 전에 한 번만`, `보통 5~10초 정도 걸려요` |
| `SafeSign`, `세이프사인` | 리브랜딩 이전 구 브랜드명 | `Playn`, `플레인`, `Playn (플레인)` |

---

## 6. UI Components, Iconography & Motion

- **아이콘:** `lucide-react` 단일 아웃라인 세트만 사용 (기본 `strokeWidth={2}`, `/senior` 모드 `strokeWidth={2.2}`). OS 이모지(🚨, 💡, ✨ 등) 전면 금지.
- **위험 조항 강조 규칙:** 빨간 밑줄(`underline` / `decoration-red-*`) 전면 금지. 대신 `3~4px` 좌측 레드/앰버 강조 바 + 옅은 틴트 배경(`#FEF2F2` / `#FFFBEB`) + 굵은 고대비 텍스트 사용.
- **터치 타깃:** 일반 모드 `min-h-[44px]`, 어르신 모드 핵심 버튼 `min-h-[60px~72px]`.
- **모션:** `cubic-bezier(0.22, 1, 0.36, 1)` 절제된 에디토리얼 모션 + `prefers-reduced-motion` 완전 존중.

---

## 7. Social & Marketing Asset Specs

| 채널 / 자산 | 규격 (px) | 비율 | 핵심 레이아웃 규칙 |
| :--- | :---: | :---: | :--- |
| **OG 공유 카드** (`opengraph-image.tsx`) | `1200 × 630` | `1.91:1` | 좌측 브랜드·헤드라인, 우측 상태 칩(`확인 필요`/`참고`), Noto Sans KR / Pretendard |
| **인스타그램 프로필 / 앱 아이콘** | `1080 × 1080` (`512×512`) | `1:1` | `#1E3A5F` 배경 + 중앙 심볼, 원형 크롭 안전 여백 20% |
| **인스타그램 캐러셀 카드뉴스** | `1080 × 1350` | `4:5` | `#FAF9F7` 종이 배경, 좌우 여백 `80px+`, 슬라이드당 핵심 문장 1~2줄 + `Playn` 하단 워터마크 |
| **인스타그램 스토리 / 릴스 커버** | `1080 × 1920` | `9:16` | 상·하단 UI 가림 영역 `250px` 비우고 중앙 60%에 핵심 카피 배치 |

---

## 8. AI Image Generation Style Prompt (브랜드 일관성용)

마케팅 배너·카드뉴스·앱 목업 이미지를 생성할 때 아래 기본 프롬프트를 항상 앞에 붙입니다.

```text
Clean Korean editorial fintech aesthetic, warm archival paper background (#FAF9F7) and pure white surfaces (#FFFFFF), single deep ink navy accent (#1E3A5F) with subtle crimson highlight (#DC2626) only for document annotation bars, crisp Swiss-editorial grid layout, soft diffused natural daylight, minimal hairline borders (#E2E8F0), high legibility, zero neon glow, zero purple gradients, zero cluttered 3D icons, zero emojis.
```

---

## Changelog

| Version | Date | Changes |
| :--- | :--- | :--- |
| `1.0` | 2027-01-01 | Playn (플레인) 공식 브랜드 가이드라인 최초 확정 (실제 앱 토큰·법적 금지어·시니어 타이포·SNS 규격 반영) |
