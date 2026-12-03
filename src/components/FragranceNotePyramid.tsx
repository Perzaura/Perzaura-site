import React, { useState } from 'react';
import { ScentNotes } from '../types';

interface FragranceNotePyramidProps {
  notes?: ScentNotes;
}

type PyramidTierId = 'top' | 'heart' | 'base';

const TIERS: {
  id: PyramidTierId;
  heading: string;
  subtitle: string;
  widthClass: string;
}[] = [
  {
    id: 'top',
    heading: 'Top Notes',
    subtitle: 'The first impression',
    widthClass: 'w-full sm:w-[74%] mx-auto'
  },
  {
    id: 'heart',
    heading: 'Heart Notes',
    subtitle: 'The character of the fragrance',
    widthClass: 'w-full sm:w-[87%] mx-auto'
  },
  {
    id: 'base',
    heading: 'Base Notes',
    subtitle: 'The lasting dry-down',
    widthClass: 'w-full mx-auto'
  }
];

export const FragranceNotePyramid: React.FC<FragranceNotePyramidProps> = ({ notes }) => {
  const [activeTier, setActiveTier] = useState<PyramidTierId>('top');

  const getTierNotes = (id: PyramidTierId): string[] => {
    if (!notes) return [];
    const list = id === 'top' ? notes.top : id === 'heart' ? notes.heart : notes.base;
    return Array.isArray(list) ? list.map((n) => String(n).trim()).filter(Boolean) : [];
  };

  const visibleTiers = TIERS.filter((t) => getTierNotes(t.id).length > 0);
  const isPublished = notes?.published === true && visibleTiers.length > 0;
  const effectiveActiveTier: PyramidTierId | undefined = visibleTiers.some(
    (t) => t.id === activeTier
  )
    ? activeTier
    : visibleTiers[0]?.id;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (visibleTiers.length === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = visibleTiers[(idx + 1) % visibleTiers.length];
      setActiveTier(next.id);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = visibleTiers[(idx - 1 + visibleTiers.length) % visibleTiers.length];
      setActiveTier(prev.id);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveTier(visibleTiers[idx].id);
    }
  };

  return (
    <div className="space-y-3 pt-2" aria-label="Fragrance Note Pyramid">
      <div className="flex items-center justify-between border-b border-[#D8D8D6] pb-2">
        <span className="font-sans-clean text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9A742B]">
          Fragrance Note Pyramid
        </span>
        {isPublished && (
          <span className="font-sans-clean text-[10px] text-[#5C5F66]">
            Hover or tap a tier to inspect
          </span>
        )}
      </div>

      {!isPublished ? (
        <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] text-center">
          <p className="font-garamond italic text-sm text-[#5C5F66]">
            Fragrance notes will be announced soon.
          </p>
        </div>
      ) : (
        <div className="space-y-2" role="tablist" aria-label="Olfactory Pyramid Tiers">
          {visibleTiers.map((tier, idx) => {
            const tierNotes = getTierNotes(tier.id);
            const isSelected = effectiveActiveTier === tier.id;

            return (
              <button
                key={tier.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveTier(tier.id)}
                onFocus={() => setActiveTier(tier.id)}
                onClick={() => setActiveTier(tier.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`${tier.widthClass} block text-left p-3.5 rounded-xl border transition-all motion-reduce:transition-none cursor-pointer ${
                  isSelected
                    ? 'bg-[#F8F8F7] text-[#0B0B0C] border-2 border-[#C5A059] shadow-xs'
                    : 'bg-[#FFFFFF] text-[#0B0B0C] border-[#D8D8D6] hover:border-[#0B0B0C]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`font-cinzel text-xs font-bold uppercase tracking-[0.16em] ${
                      isSelected ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                    }`}
                  >
                    {tier.heading}
                  </span>
                  <span className="font-garamond italic text-xs text-[#5C5F66]">
                    {tier.subtitle}
                  </span>
                </div>

                <div className="mt-2 pt-2 border-t border-[#D8D8D6]">
                  <p className="font-sans-clean text-xs leading-relaxed text-[#0B0B0C]">
                    {tierNotes.join('  ·  ')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
