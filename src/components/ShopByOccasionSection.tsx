import React, { useState, useEffect } from 'react';
import { CustomerReview, Fragrance, OccasionCategory, VolumeSize } from '../types';
import { FragranceCard } from './FragranceCard';
import { computeProductRatingSummary } from './CustomerReviewsSection';

interface ShopByOccasionSectionProps {
  occasions: OccasionCategory[];
  fragrances: Fragrance[];
  reviews: CustomerReview[];
  onSelectFragrance: (f: Fragrance) => void;
  onAddToCart: (f: Fragrance, vol: VolumeSize) => void;
}

export const ShopByOccasionSection: React.FC<ShopByOccasionSectionProps> = ({
  occasions,
  fragrances,
  reviews,
  onSelectFragrance,
  onAddToCart
}) => {
  const activeOccasions = occasions
    .filter((o) => o.isActive)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const [selectedOccasionId, setSelectedOccasionId] = useState<string>(
    activeOccasions[0]?.id || 'daytime'
  );

  useEffect(() => {
    if (activeOccasions.length > 0 && !activeOccasions.some((o) => o.id === selectedOccasionId)) {
      setSelectedOccasionId(activeOccasions[0].id);
    }
  }, [activeOccasions, selectedOccasionId]);

  if (activeOccasions.length === 0) return null;

  const activeOccasion =
    activeOccasions.find((o) => o.id === selectedOccasionId) || activeOccasions[0];

  const activeFragrances = fragrances.filter((f) => !f.isInactive);
  const byId = new Map<string, Fragrance>();
  activeFragrances.forEach((f) => byId.set(f.id, f));

  const orderedProducts: Fragrance[] = [];
  const seen = new Set<string>();

  (activeOccasion.productIds || []).forEach((pid) => {
    const match = byId.get(pid);
    if (match && !seen.has(match.id)) {
      orderedProducts.push(match);
      seen.add(match.id);
    }
  });

  activeFragrances.forEach((f) => {
    if (!seen.has(f.id) && f.occasionIds?.includes(activeOccasion.id)) {
      orderedProducts.push(f);
      seen.add(f.id);
    }
  });

  return (
    <section
      id="shop-by-occasion"
      aria-label="Shop by Occasion"
      className="bg-[#FFFFFF] text-[#0B0B0C] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6] text-left"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#D8D8D6] pb-6">
          <div className="space-y-2 max-w-2xl">
            <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#9A742B] font-semibold block">
              Wear-Time Curation
            </span>
            <h2 className="font-cinzel text-2xl sm:text-4xl font-semibold text-[#0B0B0C] tracking-tight">
              Shop by Occasion
            </h2>
            {activeOccasion.subtitle && (
              <p className="font-garamond italic text-base sm:text-lg text-[#5C5F66]">
                {activeOccasion.subtitle}
              </p>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Occasion categories"
            className="flex flex-wrap items-center gap-2"
          >
            {activeOccasions.map((occ) => {
              const isSelected = occ.id === activeOccasion.id;
              return (
                <button
                  key={occ.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedOccasionId(occ.id)}
                  className={`px-4 py-2 rounded-lg text-[11px] font-sans-clean font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#0B0B0C] text-[#FFFFFF] border border-[#C5A059]'
                      : 'bg-[#F8F8F7] text-[#0B0B0C] hover:border-[#C5A059] border border-[#D8D8D6]'
                  }`}
                >
                  {occ.title}
                </button>
              );
            })}
          </div>
        </div>

        {orderedProducts.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#F8F8F7] border border-[#D8D8D6] text-center">
            <p className="font-garamond italic text-base text-[#5C5F66]">
              Selections for this occasion are currently being curated.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {orderedProducts.map((fragrance) => (
              <FragranceCard
                key={fragrance.id}
                fragrance={fragrance}
                ratingSummary={computeProductRatingSummary(reviews, fragrance.id)}
                onSelect={onSelectFragrance}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
