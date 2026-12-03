import React, { useState } from 'react';
import { BottleFormatConfig, VolumeSize } from '../types';
import { DEFAULT_BOTTLE_FORMATS } from '../config/storeDefaults';
import { formatLKR } from '../utils/whatsapp';
import { resolveAssetUrl } from '../utils/assetUrl';

interface BottleSizeSelectorProps {
  selectedVolume: VolumeSize;
  onSelectVolume: (volume: VolumeSize) => void;
  bottleFormats?: BottleFormatConfig[];
  prices?: Record<VolumeSize, number>;
  compact?: boolean;
}

const SCALE_STYLES: Record<
  VolumeSize,
  {
    heightClass: string;
    caption: string;
    label: string;
  }
> = {
  '10ml': {
    heightClass: 'h-24 sm:h-28',
    caption: 'Pocket travel size • >150 sprays',
    label: '10 ml — Pocket'
  },
  '30ml': {
    heightClass: 'h-32 sm:h-36',
    caption: 'Daily signature balance • >300 sprays',
    label: '30 ml — Signature'
  },
  '50ml': {
    heightClass: 'h-40 sm:h-44',
    caption: 'Full statement flacon • >500 sprays',
    label: '50 ml — Grand'
  }
};

export const BottleSizeSelector: React.FC<BottleSizeSelectorProps> = ({
  selectedVolume,
  onSelectVolume,
  bottleFormats = DEFAULT_BOTTLE_FORMATS,
  prices,
  compact = false
}) => {
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const sourceFormats =
    bottleFormats.length > 0 ? bottleFormats : DEFAULT_BOTTLE_FORMATS;
  const activeFormats = sourceFormats
    .filter((f) => f.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const orderedFormats =
    activeFormats.length > 0 ? activeFormats : DEFAULT_BOTTLE_FORMATS;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = orderedFormats[(idx + 1) % orderedFormats.length];
      onSelectVolume(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        orderedFormats[(idx - 1 + orderedFormats.length) % orderedFormats.length];
      onSelectVolume(prev.id);
    }
  };

  const activeFormat =
    orderedFormats.find((f) => f.id === selectedVolume) || orderedFormats[0];

  return (
    <div className="space-y-4">
      <div
        role="radiogroup"
        aria-label="Bottle size comparison"
        className={`grid gap-2.5 sm:gap-4 items-end ${
          compact ? 'bg-[#F8F8F7]' : 'bg-[#343434]'
        } rounded-2xl border border-[#D8D8D6] ${
          orderedFormats.length === 1
            ? 'grid-cols-1'
            : orderedFormats.length === 2
            ? 'grid-cols-2'
            : 'grid-cols-3'
        } ${compact ? 'p-3 sm:p-4' : 'p-4 sm:p-6'}`}
      >
        {orderedFormats.map((fmt, idx) => {
          const isSelected = selectedVolume === fmt.id;
          const fallbackImg = resolveAssetUrl(
            DEFAULT_BOTTLE_FORMATS.find((d) => d.id === fmt.id)?.bottleImage ||
              '/images/bottle_30ml_signature.jpg'
          );
          const src = imageErrors[fmt.id] ? fallbackImg : resolveAssetUrl(fmt.bottleImage) || fallbackImg;
          const scaleMeta = SCALE_STYLES[fmt.id];
          const displayPrice = prices
            ? formatLKR(prices[fmt.id])
            : fmt.startingPriceLabel;

          return (
            <button
              key={fmt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectVolume(fmt.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`group relative flex flex-col items-center justify-end rounded-xl p-2.5 sm:p-3.5 transition-all duration-200 cursor-pointer focus-visible:outline-[#C5A059] ${
                isSelected
                  ? `${!compact && idx === 0 ? 'bg-[#ffffff]' : 'bg-[#FFFFFF]'} border-2 border-[#C5A059] shadow-sm -translate-y-0.5`
                  : `${!compact && idx === 0 ? 'bg-[#ffffff]' : 'bg-[#FFFFFF]'} border border-[#D8D8D6] hover:border-[#0B0B0C]`
              }`}
            >
              {/* Bottle Pedestal Stage - Scaled accurately by volume */}
              <div className="w-full flex items-end justify-center pt-2 pb-3 min-h-[120px] sm:min-h-[190px]">
                <div
                  className={`relative overflow-hidden rounded-lg border transition-transform duration-200 ${
                    scaleMeta.heightClass
                  } aspect-[3/4] ${
                    isSelected
                      ? 'border-[#C5A059] scale-[1.02]'
                      : 'border-[#D8D8D6] opacity-90 group-hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${fmt.sizeLabel} ${fmt.formatName} flacon`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImageErrors((prev) => ({ ...prev, [fmt.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Concise Labels */}
              <div className="w-full text-center space-y-1 border-t border-[#D8D8D6] pt-2.5">
                <span
                  className={`block font-cinzel text-xs sm:text-sm font-bold tracking-wide ${
                    isSelected ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                  }`}
                >
                  {fmt.sizeLabel}
                </span>
                <span
                  className={`block font-sans-clean text-[10px] sm:text-[11px] uppercase tracking-[0.14em] ${
                    isSelected ? 'text-[#9A742B]' : 'text-[#5C5F66]'
                  }`}
                >
                  {fmt.formatName}
                </span>
                <span
                  className={`block font-sans-clean text-xs font-semibold tabular-nums pt-0.5 ${
                    isSelected ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                  }`}
                >
                  {displayPrice}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Format Quiet Readout Bar */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-xl ${
          compact ? 'bg-[#FFFFFF]' : 'bg-[#343434]'
        } border border-[#D8D8D6] text-xs`}
      >
        <div className="flex items-center space-x-2">
          <span
            className={`font-cinzel font-bold ${
              compact ? 'text-[#9A742B]' : 'text-[#ffb332]'
            } uppercase tracking-wider`}
          >
            {activeFormat.sizeLabel} — {activeFormat.formatName}
          </span>
          <span className="text-[#D8D8D6]">•</span>
          <span
            className={`font-garamond italic text-sm ${
              compact ? 'text-[#0B0B0C]' : 'text-[#ffffff]'
            }`}
          >
            {activeFormat.badge}
          </span>
        </div>
        <span
          className={`font-sans-clean text-[11px] ${
            compact ? 'text-[#5C5F66]' : 'text-[#fbfbfb]'
          }`}
        >
          {activeFormat.spraysEstimate || SCALE_STYLES[activeFormat.id].caption}
        </span>
      </div>
    </div>
  );
};
