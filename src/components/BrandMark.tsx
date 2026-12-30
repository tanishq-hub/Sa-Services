interface BrandMarkProps {
  layout?: 'stacked' | 'horizontal' | 'monogram';
  size: number;
  variant?: 'on-dark' | 'on-light';
}

export function BrandMark({ layout = 'stacked', size, variant = 'on-dark' }: BrandMarkProps) {
  const stacked = layout === 'stacked';

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5">
      <img
        src={stacked ? '/sa-services.svg' : '/sa-services.svg#monogram'}
        width={stacked ? Math.round(size * 952 / 976) : size}
        height={size}
        alt="SA Services"
        className={variant === 'on-dark' ? 'brightness-0 invert' : 'brightness-0 opacity-[.87]'}
      />
      {layout === 'horizontal' && (
        <span lang="en" aria-hidden="true" className="font-headline text-[15px] font-semibold tracking-[.16em]">
          SERVICES
        </span>
      )}
    </span>
  );
}
