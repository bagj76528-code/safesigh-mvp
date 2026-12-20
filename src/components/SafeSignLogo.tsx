'use client';

import { motion } from 'framer-motion';

export interface SafeSignLogoProps {
  className?: string;
  animated?: boolean;
  /** 'S' 연속 선 포인트 컬러 (기본값: currentColor) */
  accentColor?: string;
  strokeWidth?: number;
}

const DOC_OUTLINE_PATH = 'M 14 54 V 10 H 38 L 50 22 V 54 H 14 Z';
const DOC_FOLD_PATH = 'M 38 10 V 22 H 50';
const S_STROKE_PATH =
  'M 40 28.5 C 40 25.8 37.2 24.5 32 24.5 C 26.8 24.5 23.5 26.6 23.5 29.8 C 23.5 33.1 26.8 34.6 32 35.7 C 37.2 36.8 40.5 38.4 40.5 41.8 C 40.5 45.2 37.2 47.5 31.8 47.5 C 26.6 47.5 23.5 45.8 23.5 43.2';

export function SafeSignLogo({
  className = 'h-6 w-6',
  animated = false,
  accentColor = 'currentColor',
  strokeWidth = 3.2,
}: SafeSignLogoProps) {
  if (!animated) {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <path
          d={DOC_OUTLINE_PATH}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="miter"
          strokeLinecap="square"
        />
        <path
          d={DOC_FOLD_PATH}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="miter"
          strokeLinecap="square"
        />
        <path
          d={S_STROKE_PATH}
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* 1. 45도 모서리가 접힌 문서 외곽선 */}
      <motion.path
        d={DOC_OUTLINE_PATH}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="miter"
        strokeLinecap="square"
        initial={{ pathLength: 0, opacity: 0.25 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.65, ease: 'easeInOut' }}
      />

      {/* 2. 접힌 모서리 45도 접힘선 */}
      <motion.path
        d={DOC_FOLD_PATH}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="miter"
        strokeLinecap="square"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.28, duration: 0.32, ease: 'easeInOut' }}
      />

      {/* 3. 알파벳 'S' 연속 잉크 선 */}
      <motion.path
        d={S_STROKE_PATH}
        stroke={accentColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0.3 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.18, duration: 0.72, ease: 'easeInOut' }}
      />
    </svg>
  );
}
