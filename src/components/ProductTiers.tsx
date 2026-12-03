import React, { useState } from 'react';
import { CustomerReview, Fragrance, VolumeSize } from '../types';
import { FragranceCard } from './FragranceCard';
import { computeProductRatingSummary } from './CustomerReviewsSection';
import { ArrowRight } from 'lucide-react';

interface ProductTiersProps {
  fragrances: Fragrance[];
  reviews?: CustomerReview[];
  onSelectFragrance: (fragrance: Fragrance) => void;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize) => void;
  onViewAllShop?: () => void;
}

export const ProductTiers: React.FC<ProductTiersProps> = ({
  fragrances,
  reviews = [],
  onSelectFragrance,
  onAddToCart,
  onViewAllShop
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'bestsellers' | 'Male' | 'Feminine' | 'Unisex'>('all');

  const activeCatalog = fragrances.filter((f) => !f.isInactive);
  const hasBestsellers = activeCatalog.some((f) => f.isBestSeller);

  const filtered = activeCatalog.filter((f) => {
    if (filterMode === 'all') return true;
    if (filterMode === 'bestsellers') return Boolean(f.isBestSeller);
    return f.gender?.toLowerCase() === filterMode.toLowerCase();
  });

  const sorted = [...filtered].sort((a, b) => {
    if (a.isBestSeller && !b.isBestSeller) return -1;
    if (!a.isBestSeller && b.isBestSeller) return 1;
    if (a.isBestSeller && b.isBestSeller) {
      const bo = (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999);
      if (bo !== 0) return bo;
    }
    return (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
  });

  const filters: { id: 'all' | 'bestsellers' | 'Male' | 'Feminine' | 'Unisex'; label: string }[] = [
    { id: 'all', label: `All (${activeCatalog.length})` },
    ...(hasBestsellers ? [{ id: 'bestsellers' as const, label: 'Bestsellers' }] : []),
    { id: 'Male', label: 'Male' },
    { id: 'Feminine', label: 'Feminine' },
    { id: 'Unisex', label: 'Unisex' }
  ];

  return (
    <section
      id="z-collection-section"
      aria-label="PERZAURA Z Collection"
      className="bg-[#e3d9d9] text-[#0B0B0C] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6] text-left"
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#D8D8D6] pb-8">
          <div className="space-y-2.5 max-w-2xl">
            <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#9A742B] font-semibold block">
              Official Catalog • Z10 – Z19
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#0B0B0C] tracking-tight">
              The Z Collection
            </h2>
            <p className="font-garamond italic text-[18px] font-normal text-[#000000] leading-relaxed">
              Curated Extrait de Parfum compositions crafted with imported German perfume oils for 8+ hours longevity. Available in 10 ml, 30 ml, and 50 ml flacons.
            </p>
          </div>

          {/* Clean Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((item) => {
              const isActive = filterMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilterMode(item.id)}
                  className={`px-4 py-2 rounded-lg text-[11px] font-sans-clean font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#0B0B0C] text-[#FFFFFF] border border-[#C5A059]'
                      : 'bg-[#FFFFFF] text-[#0B0B0C] hover:border-[#C5A059] border border-[#D8D8D6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sculpted Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sorted.map((fragrance) => (
            <FragranceCard
              key={fragrance.id}
              fragrance={fragrance}
              ratingSummary={computeProductRatingSummary(reviews, fragrance.id)}
              onSelect={onSelectFragrance}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>

        {/* Subtle Shop Link Footer */}
        {onViewAllShop && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={onViewAllShop}
              className="inline-flex items-center space-x-2 px-7 py-3.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-medium text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Browse Full Z Collection Shop</span>
              <ArrowRight className="w-4 h-4 text-[#C5A059]" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
