interface BrandLogoProps {
  tone?: 'light-on-dark' | 'adaptive';
  size?: 'header' | 'footer';
}

export function BrandLogo({
  tone = 'light-on-dark',
  size = 'header',
}: BrandLogoProps) {
  const isFooter = size === 'footer';
  const strokeColor =
    tone === 'adaptive' ? 'var(--text-primary)' : '#F7F6F3';
  const textColor =
    tone === 'adaptive' ? 'var(--text-primary)' : '#F7F6F3';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className="inline-flex items-center justify-center w-[28px] h-[28px] rounded-[8px] shrink-0"
        style={{
          border: `1.5px solid ${strokeColor}`,
          background: 'transparent',
          transition: 'border-color 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        aria-hidden="true"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
            stroke={strokeColor}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              transition: 'stroke 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>
      </span>
      <span
        className={`font-extrabold tracking-[-0.03em] leading-none inline-flex items-baseline ${
          isFooter ? 'text-[22px]' : 'text-[20px] lg:text-[22px]'
        }`}
        style={{
          color: textColor,
          transition: 'color 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        Koma
        <span
          className="inline-block w-[4.5px] h-[4.5px] ml-[2px] rounded-[1px]"
          style={{ backgroundColor: 'var(--accent)' }}
          aria-hidden="true"
        />
      </span>
    </span>
  );
}
