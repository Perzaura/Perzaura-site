import React, { useState, useEffect } from 'react';
import { BottleFormatConfig, VolumeSize } from '../types';
import { DEFAULT_BOTTLE_FORMATS } from '../config/storeDefaults';
import { BottleSizeSelector } from './BottleSizeSelector';

interface ScentLongevityGuideProps {
  selectedVolume?: VolumeSize;
  onSelectVolume?: (vol: VolumeSize) => void;
  compact?: boolean;
  bottleFormats?: BottleFormatConfig[];
}

export const ScentLongevityGuide: React.FC<ScentLongevityGuideProps> = ({
  selectedVolume,
  onSelectVolume,
  bottleFormats = DEFAULT_BOTTLE_FORMATS
}) => {
  const activeFormats = (bottleFormats.length > 0 ? bottleFormats : DEFAULT_BOTTLE_FORMATS)
    .filter((f) => f.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const formats = activeFormats.length > 0 ? activeFormats : DEFAULT_BOTTLE_FORMATS;

  const [inspectedVolume, setInspectedVolume] = useState<VolumeSize>(
    selectedVolume || formats[0]?.id || '30ml'
  );

  useEffect(() => {
    if (selectedVolume && formats.some((f) => f.id === selectedVolume)) {
      setInspectedVolume(selectedVolume);
    } else if (!formats.some((f) => f.id === inspectedVolume) && formats[0]) {
      setInspectedVolume(formats[0].id);
    }
  }, [selectedVolume, formats.length]);

  const activeFormat =
    formats.find((f) => f.id === inspectedVolume) ||
    formats.find((f) => f.id === '30ml') ||
    formats[0];

  const handleSelect = (vol: VolumeSize) => {
    setInspectedVolume(vol);
    if (onSelectVolume) {
      onSelectVolume(vol);
    }
  };

  return (
    <section
      aria-label="PERZAURA Bottle-Size Experience"
      className="bg-[#121214] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#26272B] text-left"
    >
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#26272B] pb-6">
          <div className="space-y-2 max-w-2xl">
            <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#C5A059] block">
              Bottle-Size Experience
            </span>
            <h2 className="font-cinzel text-2xl sm:text-4xl font-semibold text-[#FFFFFF] tracking-tight">
              Choose Your Flacon Proportion
            </h2>
            <p className="font-garamond italic text-base sm:text-lg text-[#A8AAB0]">
              Every Z Collection scent is poured in three distinct glass silhouettes—engineered for 8+ hours longevity as Extrait de Parfum.
            </p>
          </div>
          <span className="font-sans-clean text-xs text-[#A8AAB0]">
            Tap or use arrow keys to compare bottle sizes
          </span>
        </div>

        {/* Comparative Visual Bottle Pedestal + Concise Active Spec Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <BottleSizeSelector
              selectedVolume={inspectedVolume}
              onSelectVolume={handleSelect}
              bottleFormats={formats}
            />
          </div>

          {/* Concise Pedestal Review Note */}
          <div className="lg:col-span-5 bg-[#0B0B0C] border border-[#26272B] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5 border-b border-[#26272B] pb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans-clean text-[11px] uppercase tracking-[0.2em] text-[#C5A059]">
                  {activeFormat.sizeLabel} • {activeFormat.formatName}
                </span>
                <span className="font-sans-clean text-xs text-[#FFFFFF] font-semibold tabular-nums">
                  {activeFormat.startingPriceLabel}
                </span>
              </div>
              <h3 className="font-cinzel text-xl sm:text-2xl font-semibold text-[#FFFFFF]">
                {activeFormat.cinematicTitle}
              </h3>
            </div>

            <p className="font-garamond italic text-base sm:text-lg text-[#F8F8F7] leading-relaxed">
              “{activeFormat.sensoryMoodProse}”
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#26272B] text-xs">
              <div className="space-y-0.5">
                <dt className="font-sans-clean text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Spray Yield
                </dt>
                <dd className="text-[#FFFFFF] font-medium">
                  {activeFormat.spraysEstimate}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="font-sans-clean text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Atomizer Feel
                </dt>
                <dd className="text-[#FFFFFF] font-medium">
                  {activeFormat.atomizerMistSpec}
                </dd>
              </div>
              <div className="space-y-0.5 sm:col-span-2">
                <dt className="font-sans-clean text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Suitability
                </dt>
                <dd className="text-[#A8AAB0]">
                  {activeFormat.occasionPairing} ({activeFormat.travelSuitability})
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
};
