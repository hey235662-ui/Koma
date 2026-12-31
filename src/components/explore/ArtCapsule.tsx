import { useState } from 'react';
import type { ArtCapsuleItem } from '../../types/manga';

interface ArtCapsuleProps {
  item: ArtCapsuleItem;
  isActive?: boolean;
  onSelect: (item: ArtCapsuleItem) => void;
}

export function ArtCapsule({
  item,
  isActive = false,
  onSelect,
}: ArtCapsuleProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-pressed={isActive}
      className="group relative snap-start shrink-0 overflow-hidden rounded-[14px] h-[54px] min-w-[138px] sm:h-[58px] sm:min-w-[156px] lg:h-[60px] lg:min-w-[162px] text-left active:scale-[0.97]"
      style={{
        backgroundColor: '#171716',
        border: isActive
          ? '1px solid #C88A55'
          : '1px solid var(--border-subtle)',
        boxShadow: isActive
          ? '0 0 0 1px rgba(200, 138, 85, 0.35), var(--shadow-card)'
          : 'var(--shadow-card)',
        transition:
          'border-color 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {!loaded && (
        <span
          className="absolute inset-0 koma-skeleton"
          aria-hidden="true"
        />
      )}
      <img
        src={item.image}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className="koma-capsule-img absolute inset-0 h-full w-full object-cover"
        style={{
          objectPosition: item.objectPosition ?? 'right center',
          opacity: loaded ? 1 : 0,
        }}
      />

      {/* Left-to-right readability veil */}
      <span
        className="pointer-events-none absolute inset-0 koma-capsule-scrim"
        aria-hidden="true"
      />

      {/* Soft caramel tint when active */}
      {isActive && (
        <span
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(200, 138, 85, 0.24) 0%, rgba(200, 138, 85, 0.05) 65%, transparent 100%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Text Copy anchored cleanly left */}
      <span className="relative z-[1] flex h-full flex-col justify-center pl-3.5 pr-8">
        <span className="block text-[13px] font-bold leading-[1.15] tracking-[-0.015em] text-white whitespace-nowrap">
          {item.label}
        </span>
        <span
          className="mt-0.5 block text-[10.5px] font-medium leading-none whitespace-nowrap"
          style={{ color: isActive ? '#E8C6A3' : 'rgba(232, 229, 224, 0.78)' }}
        >
          {item.caption}
        </span>
      </span>
    </button>
  );
}
