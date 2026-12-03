import React, { useState } from 'react';
import {
  Fragrance,
  VolumeSize,
  BottleFormatConfig,
  OccasionCategory,
  CustomerReview
} from '../types';
import { FragranceCard } from './FragranceCard';
import { computeProductRatingSummary } from './CustomerReviewsSection';
import { ScentLongevityGuide } from './ScentLongevityGuide';
import { Search, X, ArrowUpDown } from 'lucide-react';

interface PerfumesPageProps {
  fragrances: Fragrance[];
  bottleFormats?: BottleFormatConfig[];
  occasions?: OccasionCategory[];
  reviews?: CustomerReview[];
  onSelectFragrance: (fragrance: Fragrance) => void;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize) => void;
}

export const PerfumesPage: React.FC<PerfumesPageProps> = ({
  fragrances,
  bottleFormats,
  occasions = [],
  reviews = [],
  onSelectFragrance,
  onAddToCart
}) => {
  const [genderFilter, setGenderFilter] = useState<
    'all' | 'bestsellers' | 'Male' | 'Feminine' | 'Unisex'
  >('all');
  const [occasionFilter, setOccasionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'code' | 'price-asc' | 'price-desc'>('code');
  const [spotlightVolume, setSpotlightVolume] = useState<VolumeSize>('30ml');

  const activeCatalog = fragrances.filter((f) => !f.isInactive);
  const hasBestsellers = activeCatalog.some((f) => f.isBestSeller);
  const activeOccasions = occasions
    .filter((o) => o.isActive)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const filtered = activeCatalog.filter((f) => {
    if (genderFilter === 'bestsellers') {
      if (!f.isBestSeller) return false;
    } else if (
      genderFilter !== 'all' &&
      f.gender?.toLowerCase() !== genderFilter.toLowerCase()
    ) {
      return false;
    }

    if (occasionFilter !== 'all') {
      const occ = activeOccasions.find((o) => o.id === occasionFilter);
      const inOcc =
        occ?.productIds?.includes(f.id) || f.occasionIds?.includes(occasionFilter);
      if (!inOcc) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchCode = (f.editionNumber || f.batch || '').toLowerCase().includes(q);
      const matchName = f.name.toLowerCase().includes(q);
      const matchBrand = (f.brand || '').toLowerCase().includes(q);
      const matchGender = (f.gender || '').toLowerCase().includes(q);
      if (!matchCode && !matchName && !matchBrand && !matchGender) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'price-asc') {
      return (a.prices['30ml'] || 0) - (b.prices['30ml'] || 0);
    }
    if (sortBy === 'price-desc') {
      return (b.prices['30ml'] || 0) - (a.prices['30ml'] || 0);
    }
    if (a.isBestSeller && !b.isBestSeller) return -1;
    if (!a.isBestSeller && b.isBestSeller) return 1;
    return (a.editionNumber || a.batch).localeCompare(b.editionNumber || b.batch);
  });

  const resetFilters = () => {
    setGenderFilter('all');
    setOccasionFilter('all');
    setSearchQuery('');
    setSortBy('code');
  };

  return (
    <div className="bg-[#F8F8F7] text-[#0B0B0C]">
      <div className="pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10 text-left">
        {/* Page Header */}
        <div className="space-y-3 border-b border-[#D8D8D6] pb-8">
          <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#9A742B] font-semibold block">
            PERZAURA Boutique • Z10 – Z19
          </span>
          <h1 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#0B0B0C] tracking-tight">
            Shop the Z Collection
          </h1>
          <p className="font-garamond italic text-base sm:text-lg text-[#5C5F66] max-w-2xl leading-relaxed">
            Extrait de Parfum formulations crafted with imported German perfume oils for 8+ hours longevity. Select any edition to compare 10 ml, 30 ml, and 50 ml bottles or continue directly via WhatsApp.
          </p>
        </div>

        {/* Clean Filter & Search Toolbar */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Gender & Bestsellers Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                'all',
                ...(hasBestsellers ? ['bestsellers'] : []),
                'Male',
                'Feminine',
                'Unisex'
              ] as ('all' | 'bestsellers' | 'Male' | 'Feminine' | 'Unisex')[]
            ).map((g) => {
              const isActive = genderFilter === g;
              const label =
                g === 'all'
                  ? `All (${activeCatalog.length})`
                  : g === 'bestsellers'
                  ? 'Bestsellers'
                  : g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`px-4 py-2 rounded-lg text-[11px] font-sans-clean font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#0B0B0C] text-[#FFFFFF] border border-[#C5A059]'
                      : 'bg-[#F8F8F7] text-[#0B0B0C] hover:border-[#C5A059] border border-[#D8D8D6]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Search, Occasion & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {activeOccasions.length > 0 && (
              <select
                value={occasionFilter}
                onChange={(e) => setOccasionFilter(e.target.value)}
                aria-label="Filter by occasion"
                className="bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] font-sans-clean font-medium focus:border-[#C5A059] focus:outline-none cursor-pointer"
              >
                <option value="all">Occasion: All</option>
                {activeOccasions.map((occ) => (
                  <option key={occ.id} value={occ.id}>
                    {occ.title}
                  </option>
                ))}
              </select>
            )}

            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5F66]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Z10–Z19 or name..."
                aria-label="Search Z Collection"
                className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg pl-9 pr-8 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5F66] hover:text-[#0B0B0C] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#9A742B] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'code' | 'price-asc' | 'price-desc')}
                aria-label="Sort collection"
                className="bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] font-sans-clean font-medium focus:border-[#C5A059] focus:outline-none cursor-pointer"
              >
                <option value="code">Code: Z10 – Z19</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Count Summary */}
        <div className="flex items-center justify-between text-xs font-sans-clean text-[#5C5F66]">
          <span>
            Showing <strong className="text-[#0B0B0C]">{sorted.length}</strong> of{' '}
            {activeCatalog.length} creations
          </span>
          {(genderFilter !== 'all' ||
            occasionFilter !== 'all' ||
            searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#9A742B] hover:text-[#0B0B0C] underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Catalog Grid */}
        {sorted.length === 0 ? (
          <div className="py-16 text-center bg-[#FFFFFF] rounded-2xl border border-[#D8D8D6] space-y-4">
            <p className="font-cinzel text-lg font-semibold text-[#0B0B0C]">
              No Z Collection editions matched your search.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 rounded-lg bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean text-xs uppercase tracking-wider cursor-pointer transition-colors"
            >
              Show All Creations
            </button>
          </div>
        ) : (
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
        )}
      </div>

      {/* Comparative Bottle-Size Guide Section */}
      <ScentLongevityGuide
        bottleFormats={bottleFormats}
        selectedVolume={spotlightVolume}
        onSelectVolume={setSpotlightVolume}
      />
    </div>
  );
};
