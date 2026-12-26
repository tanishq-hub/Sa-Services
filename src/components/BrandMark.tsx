interface BrandMarkProps {
  variant?: 'on-dark' | 'on-mint' | 'on-light';
  size?: number;
}

export function BrandMark({ variant = 'on-dark', size = 24 }: BrandMarkProps) {
  const stroke = variant === 'on-dark' ? '#FFFFFF' : '#212121';
  const accent = variant === 'on-dark' ? '#6CE3A3' : variant === 'on-light' ? '#459F72' : '#212121';

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="6" stroke={stroke} strokeWidth="1.5" />
      <path d="M8 22V10H14.5M14.5 10L24 22M14.5 10V22" stroke={stroke} strokeWidth="1.5" />
      <rect x="20" y="10" width="4" height="4" fill={accent} />
    </svg>
  );
}
