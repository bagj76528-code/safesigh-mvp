import Image from 'next/image';

export type SafeSignLogoVariant = 'primary' | 'stacked' | 'compact' | 'mark';

export interface SafeSignLogoProps {
  variant?: SafeSignLogoVariant;
  className?: string;
  priority?: boolean;
}

export function SafeSignLogo({
  variant = 'primary',
  className,
  priority = false,
}: SafeSignLogoProps) {
  if (variant === 'primary') {
    return (
      <Image
        src="/brand/logo-lockup.png"
        alt="SafeSign — Contract Risk Intelligence"
        width={1024}
        height={576}
        priority={priority}
        draggable={false}
        className={`h-auto w-64 mix-blend-multiply select-none object-contain sm:w-80 ${className ?? ''}`.trim()}
      />
    );
  }

  if (variant === 'stacked') {
    return (
      <span
        className={`inline-flex flex-col items-center gap-2 select-none ${className ?? ''}`.trim()}
      >
        <Image
          src="/brand/logo-mark.png"
          alt="SafeSign"
          width={1024}
          height={1024}
          priority={priority}
          draggable={false}
          className="h-11 w-11 mix-blend-multiply select-none object-contain"
        />
        <span className="text-lg font-bold tracking-tight text-[#141413]">
          SafeSign
        </span>
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span
        className={`inline-flex items-center gap-2 select-none ${className ?? ''}`.trim()}
      >
        <Image
          src="/brand/logo-mark.png"
          alt=""
          width={1024}
          height={1024}
          priority={priority}
          draggable={false}
          className="h-6 w-6 shrink-0 mix-blend-multiply select-none object-contain"
        />
        <span className="text-[15px] font-semibold tracking-tight text-[#141413]">
          SafeSign
        </span>
      </span>
    );
  }

  // variant === 'mark' (16px~24px 미니 심볼 단독)
  return (
    <Image
      src="/brand/logo-mark.png"
      alt="SafeSign"
      width={1024}
      height={1024}
      priority={priority}
      draggable={false}
      className={`mix-blend-multiply select-none object-contain ${className ?? 'h-5 w-5'}`.trim()}
    />
  );
}
