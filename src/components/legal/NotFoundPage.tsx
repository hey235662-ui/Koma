interface NotFoundPageProps {
  title?: string;
  description?: string;
  onBackHome: () => void;
  onExplore: () => void;
}

/**
 * Minimalist box-free, hairline-free 404 Not Found fallback page.
 */
export function NotFoundPage({
  title = 'Page not found',
  description = 'This title, chapter, or link is unavailable or no longer exists in your Koma archive.',
  onBackHome,
  onExplore,
}: NotFoundPageProps) {
  return (
    <section
      aria-label="Page not found"
      className="koma-page-enter flex min-h-dvh w-full flex-col items-center justify-center px-6 py-16 text-center lg:pt-[84px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <p
        className="text-[72px] sm:text-[92px] font-extrabold leading-none tracking-[-0.05em] tabular-nums select-none"
        style={{ color: 'var(--text-primary)' }}
      >
        404
        <span style={{ color: '#C88A55' }}>.</span>
      </p>

      <h1
        className="mt-4 text-[24px] sm:text-[28px] font-extrabold leading-[1.18] tracking-[-0.025em]"
        style={{ color: 'var(--text-primary)' }}
      >
        {title}
      </h1>

      <p
        className="mt-2.5 max-w-[38ch] text-[14.5px] leading-[1.6]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {description}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex h-[42px] items-center justify-center rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
          style={{
            backgroundColor: '#C88A55',
            color: '#141413',
          }}
        >
          Back to Home
        </button>

        <button
          type="button"
          onClick={onExplore}
          className="inline-flex h-[42px] items-center justify-center rounded-full border-none px-6 text-[13.5px] font-semibold transition-colors hover:opacity-85 active:scale-[0.97]"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          Explore
        </button>
      </div>
    </section>
  );
}
