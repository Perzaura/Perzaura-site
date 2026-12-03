import React, { useState } from 'react';
import { Fragrance } from '../types';
import { Sparkles, ArrowRight, ShoppingBag, Eye, ShieldCheck } from 'lucide-react';
import { formatLKR, getEffectiveCompareAtPrice } from '../utils/whatsapp';
import { resolveAssetUrl } from '../utils/assetUrl';

interface AuraDiscoverySectionProps {
  fragrances: Fragrance[];
  onSelectFragrance: (f: Fragrance) => void;
  onQuickView?: (f: Fragrance) => void;
  onAddToCart?: (f: Fragrance, volume: '10ml' | '30ml' | '50ml') => void;
}

interface ImpressionOption {
  id: string;
  label: string;
  tagline: string;
  matchedProfiles: string[];
}

const IMPRESSIONS: ImpressionOption[] = [
  {
    id: 'powerful',
    label: 'POWERFUL',
    tagline: 'Command presence before uttering a word. Deep, smoked wood and rich resins.',
    matchedProfiles: ['Smoky Oud', 'Charred Vanilla']
  },
  {
    id: 'seductive',
    label: 'SEDUCTIVE',
    tagline: 'Warm amber, caramelized vanilla, and addictive nocturnal spices.',
    matchedProfiles: ['Charred Vanilla', 'Smoky Oud']
  },
  {
    id: 'fresh',
    label: 'FRESH',
    tagline: 'Crisp aquatic minerals, bergamot, and elevated oceanic ozone.',
    matchedProfiles: ['Fresh Blue', 'Mountain Air']
  },
  {
    id: 'mysterious',
    label: 'MYSTERIOUS',
    tagline: 'Enigmatic, dark flora, golden lavender, and unreleased shadow accords.',
    matchedProfiles: ['Golden Lavender', 'Smoky Oud']
  },
  {
    id: 'elegant',
    label: 'ELEGANT',
    tagline: 'Refined lavender, sheer white cedar, and polished, quiet luxury.',
    matchedProfiles: ['Golden Lavender', 'Fresh Blue']
  },
  {
    id: 'confident',
    label: 'CONFIDENT',
    tagline: 'High-altitude pine, mineral ice, and electric herbal brightness.',
    matchedProfiles: ['Mountain Air', 'Fresh Blue']
  }
];

export const AuraDiscoverySection: React.FC<AuraDiscoverySectionProps> = ({
  fragrances,
  onSelectFragrance,
  onQuickView,
  onAddToCart
}) => {
  const [selectedImpressionId, setSelectedImpressionId] = useState<string>('powerful');

  const currentImpression = IMPRESSIONS.find((i) => i.id === selectedImpressionId) || IMPRESSIONS[0];

  // Find matching fragrances from active catalog
  const matchedFragrances = fragrances.filter((f) =>
    currentImpression.matchedProfiles.some((p) => f.profile.toLowerCase().includes(p.toLowerCase()))
  );

  const displayedFragrances = matchedFragrances.length > 0 ? matchedFragrances.slice(0, 2) : fragrances.slice(0, 2);

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      
      {/* Title & Prompt */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#34373c] border border-white/10 text-[10px] font-mono text-[#FFC93C] uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Interactive Scent Discovery</span>
        </div>
        
        <h2 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#d9dadc] font-sans">
          FIND YOUR AURA
        </h2>
        
        <p className="text-base sm:text-lg text-[#a9acb2] font-sans">
          What impression do you want to leave behind?
        </p>
      </div>

      {/* Impression Selector Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-4xl mx-auto">
        {IMPRESSIONS.map((imp) => {
          const isSelected = imp.id === selectedImpressionId;
          return (
            <button
              key={imp.id}
              onClick={() => setSelectedImpressionId(imp.id)}
              className={`px-5 py-2.5 rounded-full text-xs font-mono font-bold uppercase tracking-widest transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#d9dadc] text-[#2b2d31] shadow-xl scale-105'
                  : 'bg-[#34373c] text-[#a9acb2] hover:text-[#d9dadc] border border-white/10 hover:border-white/20'
              }`}
            >
              {imp.label}
            </button>
          );
        })}
      </div>

      {/* Selected Impression Descriptor Banner */}
      <div className="bg-[#232529] border border-white/10 rounded-2xl p-6 text-center max-w-2xl mx-auto space-y-2 shadow-xl">
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFC93C]">
          Target Impression Profile
        </span>
        <p className="text-sm sm:text-base text-[#d9dadc] font-sans italic">
          "{currentImpression.tagline}"
        </p>
      </div>

      {/* Matched Fragrance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        {displayedFragrances.map((f) => (
          <div
            key={f.id}
            className="group bg-[#232529] border border-white/10 hover:border-white/30 rounded-2xl p-6 transition-all duration-300 flex flex-col justify-between space-y-6 shadow-xl"
          >
            <div className="flex items-start space-x-5">
              <div
                onClick={() => onSelectFragrance(f)}
                className="relative w-36 aspect-[4/3] bg-[#232529]/40 rounded-xl overflow-hidden border border-white/10 flex-shrink-0 cursor-pointer group-hover:scale-105 transition-transform"
              >
                <img src={resolveAssetUrl(f.image)} alt={f.name} className="w-full h-full object-cover" />
                <span className="absolute top-2 left-2 text-[9px] font-mono text-[#FFC93C] bg-[#232529]/80 px-1.5 py-0.5 rounded">
                  ED. {f.editionNumber}
                </span>
              </div>

              <div className="space-y-2 flex-1">
                <span className="text-[10px] font-mono uppercase text-[#FFC93C] tracking-wider">
                  {f.profile}
                </span>

                <h3
                  onClick={() => onSelectFragrance(f)}
                  className="text-lg font-extrabold text-[#d9dadc] group-hover:text-[#FFC93C] transition-colors cursor-pointer"
                >
                  {f.name}
                </h3>

                <p className="text-xs text-[#a9acb2] line-clamp-2 leading-relaxed">
                  {f.description}
                </p>

                {/* Scent Notes Badges (only when published) */}
                {f.notes?.published && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {f.notes.top.slice(0, 2).concat(f.notes.base.slice(0, 1)).map((n) => (
                      <span key={n} className="px-2 py-0.5 rounded bg-[#34373c] text-[10px] text-[#a9acb2]">
                        {n}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Pricing & CTA */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-[#a9acb2] uppercase block">Starting from</span>
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  {(() => {
                    const cmp10 = getEffectiveCompareAtPrice(f, '10ml');
                    return cmp10 !== null ? (
                      <span className="text-xs font-mono text-[#a9acb2] line-through">
                        {formatLKR(cmp10)}
                      </span>
                    ) : null;
                  })()}
                  <span className="text-sm font-mono font-bold text-[#d9dadc]">
                    {formatLKR(f.prices['10ml'])}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onQuickView ? onQuickView(f) : onSelectFragrance(f)}
                  className="p-2.5 rounded-lg bg-[#34373c] text-[#a9acb2] hover:text-[#d9dadc] border border-white/10 transition-colors cursor-pointer"
                  title="Quick View"
                >
                  <Eye className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onAddToCart ? onAddToCart(f, '30ml') : onSelectFragrance(f)}
                  className="px-4 py-2 bg-[#d9dadc] text-[#2b2d31] hover:bg-[#FFC93C] hover:text-[#2b2d31] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center space-x-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>30ml — Rs. {f.prices['30ml'].toLocaleString()}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
};
