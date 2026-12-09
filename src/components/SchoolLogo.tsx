import { useState } from 'react';
import { BRAND_LOGO_CONFIG, SCHOOL_INFO } from '../utils/examConfig';

interface SchoolLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SchoolLogoProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11 sm:h-12 sm:w-12',
  lg: 'h-16 w-16 sm:h-20 sm:w-20',
};

const PLACEHOLDER_TEXT_CLASSES: Record<
  NonNullable<SchoolLogoProps['size']>,
  string
> = {
  sm: 'text-[8px] leading-tight',
  md: 'text-[9px] leading-tight',
  lg: 'text-[11px] leading-tight',
};

export function SchoolLogo({ size = 'md', className = '' }: SchoolLogoProps) {
  const [hasError, setHasError] = useState(false);

  const dimensionClass = SIZE_CLASSES[size];
  const logoSrc = BRAND_LOGO_CONFIG.src.trim();

  if (!logoSrc || hasError) {
    return (
      <div
        data-testid="brand-logo-placeholder"
        className={`flex shrink-0 flex-col items-center justify-center rounded-xl bg-[#0B1F2A] px-1 text-center text-white ring-1 ring-teal-400/50 ${dimensionClass} ${className}`}
        aria-label={SCHOOL_INFO.logoAlt}
      >
        <svg
          viewBox="0 0 40 40"
          className="h-2/5 w-2/5 shrink-0"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M20 4L33 9.5V19.5C33 27.5 27.5 34 20 36.5C12.5 34 7 27.5 7 19.5V9.5L20 4Z"
            stroke="#2DD4BF"
            strokeWidth="2.5"
            fill="rgba(15,118,110,0.28)"
          />
          <path
            d="M15 20.5L18.5 24L26 16.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className={`mt-0.5 font-extrabold tracking-tight text-teal-200 ${PLACEHOLDER_TEXT_CLASSES[size]}`}
        >
          {SCHOOL_INFO.logoPlaceholder}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="brand-logo-container"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 ring-1 ring-slate-200/90 ${dimensionClass} ${className}`}
    >
      <img
        src={logoSrc}
        alt={SCHOOL_INFO.logoAlt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
