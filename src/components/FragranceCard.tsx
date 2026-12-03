import React, { useState, useEffect } from 'react';
import { Fragrance, ProductRatingSummary, VolumeSize } from '../types';
import {
  formatLKR,
  getEffectiveCompareAtPrice,
  getFirstOrderableSize,
  getLowestVisiblePricing,
  getSizeAvailability,
  getSizeStatusLabel,
  getVisibleSizes,
  isSizeOrderable
} from '../utils/whatsapp';
import { ShoppingBag, ArrowUpRight, Star } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';

interface FragranceCardProps {
  fragrance: Fragrance;
  ratingSummary?: ProductRatingSummary;
  onSelect: (fragrance: Fragrance) => void;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize) => void;
}

export const FragranceCard: React.FC<FragranceCardProps> = ({
  fragrance,
  ratingSummary,
  onSelect,
  onAddToCart
}) => {
  const visibleSizes = getVisibleSizes(fragrance);
  const initialSize = getFirstOrderableSize(fragrance) || visibleSizes[0] || '30ml';
  const [selectedVol, setSelectedVol] = useState<VolumeSize>(initialSize);

  const fallbackImage = resolveAssetUrl('/images/bottle_30ml_signature.jpg');
  const [imgSrc, setImgSrc] = useState<string>(() => resolveAssetUrl(fragrance.image) || fallbackImage);

  useEffect(() => {
    setImgSrc(resolveAssetUrl(fragrance.image) || fallbackImage);
    const bestInitial = getFirstOrderableSize(fragrance) || visibleSizes[0] || '30ml';
    setSelectedVol(bestInitial);
  }, [fragrance.id, fragrance.image]);

  const currentPrice = fragrance.prices[selectedVol] ?? fragrance.prices['30ml'] ?? 0;
  const compareAtPrice = getEffectiveCompareAtPrice(fragrance, selectedVol);
  const volumeOverride = fragrance.imagesByVolume?.[selectedVol];
  const activeImage =
    volumeOverride && volumeOverride.trim() !== ''
      ? resolveAssetUrl(volumeOverride)
      : imgSrc || resolveAssetUrl(fragrance.image) || fallbackImage;

  const zCode = fragrance.editionNumber || fragrance.batch;
  const editionHeading = /^edition\b/i.test(zCode.trim())
    ? zCode.trim()
    : `Edition ${zCode.trim()}`;
  const rawPerfumeName = (fragrance.name || fragrance.inspiredBy || '').trim();
  const inspiredSubtitle = /^inspired\s+by\b/i.test(rawPerfumeName)
    ? rawPerfumeName
    : `Inspired by ${rawPerfumeName}`;
  const selectedAvailability = getSizeAvailability(fragrance, selectedVol);
  const canOrderSelected = isSizeOrderable(fragrance, selectedVol);
  const allUnavailable = visibleSizes.every((sz) => !isSizeOrderable(fragrance, sz));

  const lowestVisible = getLowestVisiblePricing(fragrance);

  return (
    <article
      onClick={() => onSelect(fragrance)}
      className="group rounded-2xl overflow-hidden bg-[#FFFFFF] border border-[#D8D8D6] hover:border-[#C5A059] transition-colors duration-200 flex flex-col h-full cursor-pointer text-left"
    >
      {/* Clean Visual Display Frame */}
      <div className="relative w-full aspect-[4/3] bg-[#F8F8F7] overflow-hidden border-b border-[#D8D8D6]">
        <img
          src={activeImage}
          alt={`${zCode} — ${fragrance.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgSrc(fallbackImage)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />

        {/* Subtle Optical Product Reflection on Hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        />

        {/* Subtle Bottom Contrast Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/70 via-transparent to-transparent"
        />

        {/* Bottom Quiet Concentration & Availability Notice */}
        <div className="absolute bottom-3 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2">
          <span className="font-sans-clean text-[10px] tracking-[0.16em] uppercase text-[#FFFFFF]/90 truncate">
            {fragrance.concentration || 'Extrait de Parfum'}
          </span>
          {allUnavailable && (
            <span className="font-sans-clean text-[10px] uppercase tracking-[0.12em] text-[#FFFFFF]">
              Unavailable
            </span>
          )}
        </div>
      </div>

      {/* Product Specification Pane on Clean White */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-sans-clean uppercase tracking-[0.14em] text-[#5C5F66]">
            <span className="text-[#9A742B] font-semibold">
              {zCode}
              {fragrance.isBestSeller && (
                <span className="text-[#5C5F66] font-medium"> · Bestseller</span>
              )}
            </span>
            {ratingSummary && ratingSummary.count > 0 ? (
              <span className="inline-flex items-center space-x-1 text-[#0B0B0C] font-medium tabular-nums">
                <Star className="w-3 h-3 text-[#C5A059] fill-[#C5A059]" />
                <span>{ratingSummary.overallAvg.toFixed(1)}</span>
                <span className="text-[#5C5F66]">({ratingSummary.count})</span>
              </span>
            ) : (
              <span>{fragrance.gender || 'Unisex'}</span>
            )}
          </div>

          <h3 className="font-cinzel text-xl font-semibold text-[#0B0B0C] leading-snug transition-colors">
            {editionHeading}
          </h3>

          <p className="font-sans-clean text-xs font-medium text-[#5C5F66] leading-snug truncate">
            {inspiredSubtitle}
          </p>

          <p className="font-garamond italic text-sm text-[#5C5F66] leading-relaxed line-clamp-2">
            {fragrance.description}
          </p>
        </div>

        {/* Size Toggle (Unselected: silver outline, Selected: signature gold outline) */}
        <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between text-[10px] font-sans-clean uppercase tracking-[0.14em] text-[#5C5F66]">
            <span>
              Bottle Size:{' '}
              <strong className="text-[#0B0B0C] font-medium">
                {selectedVol === '10ml'
                  ? 'Pocket'
                  : selectedVol === '30ml'
                  ? 'Signature'
                  : 'Grand'}
              </strong>
            </span>
            {selectedAvailability.status !== 'in_stock' && (
              <span className="text-[#9A742B] font-semibold">
                {getSizeStatusLabel(selectedAvailability.status)}
              </span>
            )}
          </div>

          {visibleSizes.length === 0 ? (
            <div className="p-2 rounded-lg bg-[#F8F8F7] border border-[#D8D8D6] text-center text-[11px] text-[#5C5F66]">
              Currently unavailable
            </div>
          ) : (
            <div
              className={`grid gap-1.5 ${
                visibleSizes.length === 1
                  ? 'grid-cols-1'
                  : visibleSizes.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3'
              }`}
            >
              {visibleSizes.map((vol) => {
                const isSelected = selectedVol === vol;
                const orderable = isSizeOrderable(fragrance, vol);
                return (
                  <button
                    key={vol}
                    type="button"
                    onClick={() => setSelectedVol(vol)}
                    className={`py-1.5 rounded-lg text-[11px] font-sans-clean font-medium transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#F8F8F7] text-[#9A742B] border-2 border-[#C5A059] font-semibold'
                        : orderable
                        ? 'bg-[#FFFFFF] text-[#5C5F66] hover:text-[#0B0B0C] border border-[#D8D8D6] hover:border-[#0B0B0C]'
                        : 'bg-[#F8F8F7] text-[#5C5F66]/60 border border-[#D8D8D6] line-through'
                    }`}
                  >
                    {vol.replace('ml', ' ml')}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Price & Action Footer */}
        <div className="pt-3 border-t border-[#D8D8D6] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2 flex-wrap">
                {compareAtPrice !== null && (
                  <span className="font-cinzel text-sm font-medium text-[#5C5F66] line-through tabular-nums">
                    {formatLKR(compareAtPrice)}
                  </span>
                )}
                <span className="font-cinzel text-xl font-bold text-[#0B0B0C] tabular-nums">
                  {formatLKR(currentPrice)}
                </span>
              </div>
              <span className="block font-sans-clean text-[10px] text-[#5C5F66]">
                Selected: {selectedVol.replace('ml', ' ml')}
              </span>
            </div>
            <span className="font-sans-clean text-[11px] font-medium text-[#5C5F66] tabular-nums text-right">
              From{' '}
              {lowestVisible.compareAt !== null && (
                <span className="line-through mr-1 text-[#5C5F66]/80">
                  {formatLKR(lowestVisible.compareAt)}
                </span>
              )}
              <span className={lowestVisible.compareAt !== null ? 'text-[#0B0B0C] font-semibold' : ''}>
                {formatLKR(lowestVisible.price)}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => onSelect(fragrance)}
              className="py-2.5 px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#F8F8F7] border border-[#D8D8D6] hover:border-[#C5A059] text-[#0B0B0C] font-sans-clean font-medium text-[11px] uppercase tracking-[0.12em] flex items-center justify-center space-x-1 transition-colors cursor-pointer"
            >
              <span>View</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#9A742B]" />
            </button>

            <button
              type="button"
              disabled={!canOrderSelected}
              onClick={() => canOrderSelected && onAddToCart(fragrance, selectedVol)}
              className={`py-2.5 px-3 rounded-lg font-sans-clean font-medium text-[11px] uppercase tracking-[0.12em] flex items-center justify-center space-x-1.5 transition-colors border ${
                canOrderSelected
                  ? 'bg-[#0B0B0C] hover:bg-[#17171A] text-[#FFFFFF] border-[#0B0B0C] hover:border-[#C5A059] cursor-pointer'
                  : 'bg-[#F8F8F7] text-[#5C5F66] border-[#D8D8D6] cursor-not-allowed'
              }`}
            >
              {canOrderSelected ? (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  <span>Add</span>
                </>
              ) : (
                <span>{getSizeStatusLabel(selectedAvailability.status)}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
