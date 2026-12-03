import React from 'react';
import { ArrowRight } from 'lucide-react';

interface BrandPromiseProps {
  lead?: string;
  body?: string;
  onLearnMore?: () => void;
}

export const BrandPromise: React.FC<BrandPromiseProps> = ({
  lead,
  body,
  onLearnMore
}) => {
  const pillars = [
    {
      label: '01 / Provenance',
      title: 'German Fine Oils',
      description:
        'Formulated in small batches using perfume oils imported from Germany, chosen for precision and consistency.'
    },
    {
      label: '02 / Concentration',
      title: 'Extrait de Parfum',
      description:
        'Poured in 10 ml, 30 ml, and 50 ml flacons crafted for 8+ hours longevity in Sri Lanka’s climate.'
    },
    {
      label: '03 / Identity',
      title: 'Quiet Presence',
      description:
        'Restrained glass silhouettes and direct WhatsApp ordering—no excess markup, no unnecessary clutter.'
    }
  ];

  return (
    <section
      aria-label="PERZAURA Brand Philosophy"
      className="bg-[#0B0B0C] text-[#F8F8F7] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#26272B] text-left"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Editorial Lead */}
        <div className="max-w-3xl space-y-4">
          <span className="font-sans-clean text-[11px] uppercase tracking-[0.28em] text-[#C5A059] block">
            The PERZAURA Philosophy
          </span>
          <h2 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#FFFFFF] leading-tight">
            {lead || 'Some fragrances are noticed. Others are remembered.'}
          </h2>
          <p className="font-garamond italic text-lg sm:text-xl text-[#A8AAB0] leading-relaxed">
            {body ||
              'PERZAURA unites Personality and Aura into a disciplined Sri Lankan fragrance boutique—built for composure, longevity, and personal presence.'}
          </p>
        </div>

        {/* 3 Restrained Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#26272B] pt-10">
          {pillars.map((pillar) => (
            <div
              key={pillar.label}
              className="p-6 rounded-2xl bg-[#121214] border border-[#26272B] space-y-3"
            >
              <span className="font-sans-clean text-[10px] uppercase tracking-[0.22em] text-[#C5A059] block">
                {pillar.label}
              </span>
              <h3 className="font-cinzel text-lg font-semibold text-[#FFFFFF]">
                {pillar.title}
              </h3>
              <p className="font-sans-clean text-xs text-[#A8AAB0] leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>

        {onLearnMore && (
          <div>
            <button
              type="button"
              onClick={onLearnMore}
              className="inline-flex items-center space-x-2 text-xs font-sans-clean font-medium uppercase tracking-[0.2em] text-[#FFFFFF] hover:text-[#C5A059] transition-colors cursor-pointer group"
            >
              <span>Read About PERZAURA</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
