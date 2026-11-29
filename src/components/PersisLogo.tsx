interface PersisLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Clean Netflix-inspired "peksis 25" wordmark
 */
export function PersisLogo({
  size = 'md',
  className = '',
}: PersisLogoProps) {
  const textSizes = {
    sm: 'text-[28px]',
    md: 'text-[34px] sm:text-[42px]',
    lg: 'text-[46px] sm:text-[54px]',
  };

  return (
    <span className={`inline-flex items-center select-none ${className}`}>
      <span
        className={`font-headline-xl leading-none font-bold tracking-tighter text-primary-container uppercase drop-shadow-[0_0_12px_rgba(229,9,20,0.75)] ${textSizes[size]}`}
      >
        peksis <span className="text-on-surface">25</span>
      </span>
    </span>
  );
}
