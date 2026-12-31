import { Plus } from 'lucide-react';
import type { Shelf } from '../../data/shelves';
import type { CatalogSeries } from '../../types/manga';

interface ShelfCoverVisualProps {
  shelf: Pick<Shelf, 'coverMode' | 'customCover' | 'mangaIds'>;
  catalogMap: Map<string, CatalogSeries>;
  size: 'sm' | 'profile' | 'md' | 'lg';
}

const SIZE_CONFIG = {
  sm: {
    boxW: 42,
    boxH: 50,
    singleW: 38,
    singleH: 50,
    singleRadius: 9,
    stackW: 32,
    stackH: 46,
    stackRadius: 7,
    step2: 5,
    step3: 9,
    plusSize: 15,
  },
  profile: {
    boxW: 64,
    boxH: 74,
    singleW: 56,
    singleH: 74,
    singleRadius: 11,
    stackW: 50,
    stackH: 70,
    stackRadius: 10,
    step2: 7,
    step3: 13,
    plusSize: 18,
  },
  md: {
    boxW: 96,
    boxH: 108,
    singleW: 84,
    singleH: 108,
    singleRadius: 14,
    stackW: 76,
    stackH: 104,
    stackRadius: 12,
    step2: 10,
    step3: 18,
    plusSize: 20,
  },
  lg: {
    boxW: 112,
    boxH: 132,
    singleW: 104,
    singleH: 132,
    singleRadius: 16,
    stackW: 92,
    stackH: 126,
    stackRadius: 14,
    step2: 11,
    step3: 20,
    plusSize: 24,
  },
} as const;

/**
 * Renders all 3 approved Shelf visual states:
 *   A) Custom Cover ('upload' or 'preset' with customCover)
 *   B) Auto Layered 3-Book Stack (NOT a 2x2 grid!)
 *   C) Minimalist Dashed Empty Book Slot with Warm Caramel '+'
 */
export function ShelfCoverVisual({
  shelf,
  catalogMap,
  size,
}: ShelfCoverVisualProps) {
  const cfg = SIZE_CONFIG[size];

  // State A — Custom Uploaded or Preset Cover
  if ((shelf.coverMode === 'upload' || shelf.coverMode === 'preset') && shelf.customCover) {
    return (
      <div
        className="relative shrink-0 flex items-center justify-start"
        style={{ width: cfg.boxW, height: cfg.boxH }}
      >
        <div
          className="overflow-hidden"
          style={{
            width: cfg.singleW,
            height: cfg.singleH,
            borderRadius: cfg.singleRadius,
            backgroundColor: 'var(--bg-subtle)',
            boxShadow:
              size === 'sm'
                ? '0 4px 10px rgba(0,0,0,0.22)'
                : '0 8px 20px rgba(0,0,0,0.22)',
          }}
        >
          <img
            src={shelf.customCover}
            alt=""
            className="h-full w-full object-cover object-[center_20%]"
            loading="lazy"
          />
        </div>
      </div>
    );
  }

  // Resolve up to 3 real manga covers for the layered book stack
  const stackCovers: string[] = [];
  for (const id of shelf.mangaIds) {
    const found = catalogMap.get(id);
    if (found) {
      stackCovers.push(found.cover);
      if (stackCovers.length >= 3) break;
    }
  }

  // State C — Empty Shelf Dashed Slot
  if (stackCovers.length === 0) {
    return (
      <div
        className="relative shrink-0 flex items-center justify-start"
        style={{ width: cfg.boxW, height: cfg.boxH }}
      >
        <div
          className="flex items-center justify-center"
          style={{
            width: cfg.singleW,
            height: cfg.singleH,
            borderRadius: cfg.singleRadius,
            border: '1.5px dashed var(--border-strong)',
            backgroundColor: 'transparent',
            color: '#C88A55',
          }}
          aria-hidden="true"
        >
          <Plus size={cfg.plusSize} strokeWidth={1.9} />
        </div>
      </div>
    );
  }

  // Single-item Shelf — crisp single 3:4 portrait cover
  if (stackCovers.length === 1) {
    return (
      <div
        className="relative shrink-0 flex items-center justify-start"
        style={{ width: cfg.boxW, height: cfg.boxH }}
      >
        <div
          className="overflow-hidden"
          style={{
            width: cfg.singleW,
            height: cfg.singleH,
            borderRadius: cfg.singleRadius,
            backgroundColor: 'var(--bg-subtle)',
            boxShadow:
              size === 'sm'
                ? '0 4px 10px rgba(0,0,0,0.22)'
                : '0 10px 22px rgba(0,0,0,0.28)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <img
            src={stackCovers[0]}
            alt=""
            className="h-full w-full object-cover object-[center_18%]"
            loading="lazy"
          />
        </div>
      </div>
    );
  }

  // State B — Overlapping Layered 2/3-Book Stack (NOT a 2x2 grid)
  return (
    <div
      className="relative shrink-0"
      style={{ width: cfg.boxW, height: cfg.boxH }}
      aria-hidden="true"
    >
      {stackCovers[2] && (
        <div
          className="absolute top-1/2 left-0 overflow-hidden"
          style={{
            width: cfg.stackW,
            height: cfg.stackH,
            borderRadius: cfg.stackRadius,
            transform: `translate(${cfg.step3}px, -50%) scale(0.86)`,
            opacity: 0.55,
            zIndex: 1,
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <img
            src={stackCovers[2]}
            alt=""
            className="h-full w-full object-cover object-[center_18%]"
            loading="lazy"
          />
        </div>
      )}

      {stackCovers[1] && (
        <div
          className="absolute top-1/2 left-0 overflow-hidden"
          style={{
            width: cfg.stackW,
            height: cfg.stackH,
            borderRadius: cfg.stackRadius,
            transform: `translate(${cfg.step2}px, -50%) scale(0.93)`,
            opacity: 0.82,
            zIndex: 2,
            backgroundColor: 'var(--bg-subtle)',
            boxShadow: '0 6px 14px rgba(0,0,0,0.22)',
          }}
        >
          <img
            src={stackCovers[1]}
            alt=""
            className="h-full w-full object-cover object-[center_18%]"
            loading="lazy"
          />
        </div>
      )}

      <div
        className="absolute top-1/2 left-0 overflow-hidden"
        style={{
          width: cfg.stackW,
          height: cfg.stackH,
          borderRadius: cfg.stackRadius,
          transform: 'translateY(-50%)',
          zIndex: 3,
          backgroundColor: 'var(--bg-subtle)',
          boxShadow:
            size === 'sm'
              ? '0 4px 10px rgba(0,0,0,0.28)'
              : '0 10px 22px rgba(0,0,0,0.32)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <img
          src={stackCovers[0]}
          alt=""
          className="h-full w-full object-cover object-[center_18%]"
          loading="lazy"
        />
      </div>
    </div>
  );
}
