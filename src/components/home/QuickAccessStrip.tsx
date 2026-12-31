import type { ArtCapsuleItem } from '../../types/manga';
import { ArtCapsule } from '../explore/ArtCapsule';

interface QuickAccessStripProps {
  capsules: ArtCapsuleItem[];
  onSelectCapsule: (capsule: ArtCapsuleItem) => void;
}

export function QuickAccessStrip({
  capsules,
  onSelectCapsule,
}: QuickAccessStripProps) {
  if (capsules.length === 0) {
    return null;
  }
  return (
    <section
      aria-label="Quick access"
      className="mx-auto w-full max-w-[1380px] pt-5 sm:pt-6 lg:pt-8"
    >
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto snap-x snap-proximity px-4 pb-1 sm:px-6 lg:gap-3 lg:px-8">
        {capsules.map((capsule) => (
          <ArtCapsule
            key={capsule.id}
            item={capsule}
            onSelect={onSelectCapsule}
          />
        ))}
      </div>
    </section>
  );
}
