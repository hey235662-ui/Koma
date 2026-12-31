import { memo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { ReaderFitMode, ReaderPageItem } from '../../types/manga';

const loadedSrcCache = new Set<string>();

interface ReaderPageViewProps {
  page: ReaderPageItem;
  totalPages: number;
  fitMode: ReaderFitMode;
  isPagedMode: boolean;
  isLightCanvas: boolean;
  isSeamless: boolean;
  isZoomed: boolean;
  zoomOrigin: string;
  eager?: boolean;
  slideOffset?: string;
}

export const ReaderPageView = memo(function ReaderPageView({
  page,
  totalPages,
  fitMode,
  isPagedMode,
  isLightCanvas,
  isSeamless,
  isZoomed,
  zoomOrigin,
  eager = false,
  slideOffset = '10px',
}: ReaderPageViewProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const wasCached = loadedSrcCache.has(page.src);
  const [loaded, setLoaded] = useState(wasCached);

  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      loadedSrcCache.add(page.src);
      setLoaded(true);
    } else if (loadedSrcCache.has(page.src)) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [page.src]);

  const fitScreen = fitMode === 'screen';
  const showFrameRadius = !isSeamless && !isPagedMode;

  const containerStyle: CSSProperties = {
    backgroundColor: isLightCanvas ? '#EDE8DF' : '#141413',
    transform: isZoomed ? 'scale(1.85)' : 'scale(1)',
    transformOrigin: zoomOrigin,
    transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    ...(isPagedMode
      ? ({ '--page-slide-x': slideOffset } as CSSProperties)
      : undefined),
  };

  return (
    <div
      data-reader-page={page.index}
      className={`relative w-full overflow-hidden select-none ${
        isPagedMode ? 'koma-reader-page-enter mx-auto' : ''
      } ${showFrameRadius ? 'rounded-[10px]' : ''}`}
      style={{
        backgroundColor: isLightCanvas ? '#EDE8DF' : '#141413',
      }}
    >
      <div
        className={`relative w-full overflow-hidden ${
          fitScreen && isPagedMode
            ? 'flex h-[100dvh] items-center justify-center'
            : page.aspectClass
        }`}
        style={containerStyle}
      >
        {!loaded && page.src && (
          <div
            aria-hidden="true"
            className="koma-skeleton absolute inset-0"
          />
        )}

        {page.src ? (
          <img
            ref={imgRef}
            src={page.src}
            alt={page.alt}
            referrerPolicy="no-referrer"
            loading={eager ? 'eager' : 'lazy'}
            decoding={eager ? 'sync' : 'async'}
            draggable={false}
            onLoad={() => {
              loadedSrcCache.add(page.src);
              setLoaded(true);
            }}
            className={`block ${wasCached ? '' : 'transition-opacity duration-150'} ${
              fitScreen && isPagedMode
                ? 'max-h-[100dvh] w-auto max-w-full object-contain'
                : 'h-full w-full object-cover'
            }`}
            style={{
              objectPosition: page.objectPosition,
              opacity: loaded ? 1 : 0,
              filter: page.isMonochrome
                ? 'grayscale(0.92) contrast(1.12) brightness(0.98)'
                : 'none',
            }}
          />
        ) : (
          <div className="flex min-h-[320px] w-full items-center justify-center px-6 text-center text-[13px] font-medium" style={{ color: isLightCanvas ? '#57534E' : '#A8A29E' }}>
            Page {page.index} unavailable
          </div>
        )}

        {/* Subtle editorial comic border line on demo monochrome ink pages */}
        {page.isMonochrome && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow: isLightCanvas
                ? 'inset 0 0 0 1px rgba(20,20,19,0.08)'
                : 'inset 0 0 0 1px rgba(255,255,255,0.05)',
            }}
          />
        )}

        {/* Whisper-subtle demo folio number at corner on paged spreads/non-seamless stacks */}
        {!isSeamless && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums"
            style={{
              backgroundColor: 'rgba(14, 14, 13, 0.52)',
              color: 'rgba(247, 246, 243, 0.78)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
            }}
          >
            {page.index} / {totalPages}
          </span>
        )}
      </div>
    </div>
  );
});
