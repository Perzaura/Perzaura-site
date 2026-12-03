import React, { useState } from 'react';
import { FRAGRANCES } from '../config/storeDefaults';
import { Fragrance } from '../types';
import { Sparkles, Eye } from 'lucide-react';
import { formatLKR, getEffectiveCompareAtPrice } from '../utils/whatsapp';

interface FragranceConstellationProps {
  onSelectFragrance: (fragrance: Fragrance) => void;
  onQuickView?: (fragrance: Fragrance) => void;
}

export const FragranceConstellation: React.FC<FragranceConstellationProps> = ({
  onSelectFragrance,
  onQuickView
}) => {
  const [hoveredFragrance, setHoveredFragrance] = useState<Fragrance | null>(FRAGRANCES[0]);

  // Coordinates for constellation nodes on dark sky canvas (in percentages)
  const constellationPositions = [
    { x: 25, y: 35 },
    { x: 50, y: 20 },
    { x: 75, y: 40 },
    { x: 35, y: 70 },
    { x: 65, y: 75 }
  ];

  return (
    <section id="constellation-section" className="py-24 bg-[#2b2d31] relative border-t border-[#FFC93C]/15 overflow-hidden">
      {/* Stars and Nebulae Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,201,60,0.06)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Title Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full gold-glass mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#FFC93C]" />
            <span className="font-montserrat text-[10px] tracking-[0.3em] uppercase text-[#FFC93C]">
              Interactive Olfactory Map
            </span>
          </div>
          <h2 className="font-montserrat text-3xl sm:text-5xl font-black tracking-tight text-[#d9dadc] mb-4">
            Fragrance Constellation
          </h2>
          <p className="font-sans italic text-base sm:text-lg text-[#a9acb2]">
            Select a glowing star node to reveal its top, heart, and base notes across all 5 editions.
          </p>
        </div>

        {/* Constellation Canvas Display */}
        <div className="relative w-full h-[500px] sm:h-[600px] rounded-3xl bg-[#34373c] border border-[#FFC93C]/20 p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between overflow-hidden shadow-2xl">
          {/* Constellation Sky Lines SVG */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-[#FFC93C]/20" strokeWidth="1" strokeDasharray="4 4">
            <line x1="25%" y1="35%" x2="50%" y2="20%" />
            <line x1="50%" y1="20%" x2="75%" y2="40%" />
            <line x1="50%" y1="20%" x2="35%" y2="70%" />
            <line x1="75%" y1="40%" x2="65%" y2="75%" />
            <line x1="35%" y1="70%" x2="65%" y2="75%" />
          </svg>

          {/* Interactive Star Nodes */}
          <div className="relative w-full md:w-3/5 h-full min-h-[300px]">
            {FRAGRANCES.map((fragrance, idx) => {
              const pos = constellationPositions[idx] || { x: 50, y: 50 };
              const isSelected = hoveredFragrance?.id === fragrance.id;

              return (
                <div
                  key={fragrance.id}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
                  onClick={() => onSelectFragrance(fragrance)}
                  onMouseEnter={() => setHoveredFragrance(fragrance)}
                >
                  {/* Glowing Pulse Ring */}
                  <div
                    className={`absolute inset-0 rounded-full transition-all duration-500 ${
                      isSelected ? 'animate-ping opacity-75' : 'opacity-0 group-hover:opacity-40'
                    }`}
                    style={{
                      backgroundColor: fragrance.accentColor,
                      padding: isSelected ? '24px' : '16px'
                    }}
                  />

                  {/* Core Star Button */}
                  <button
                    className={`relative rounded-full transition-all duration-300 flex items-center justify-center border ${
                      isSelected
                        ? 'w-12 h-12 shadow-[0_0_25px_rgba(255,201,60,0.8)] border-[#FFC93C] scale-110'
                        : 'w-8 h-8 border-white/30 group-hover:border-[#FFC93C] group-hover:scale-110'
                    }`}
                    style={{ backgroundColor: isSelected ? fragrance.accentColor : '#34373c' }}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full transition-colors ${
                        isSelected ? 'bg-[#2b2d31]' : 'bg-[#FFC93C]'
                      }`}
                    />
                  </button>

                  {/* Node Label */}
                  <div className="absolute top-14 left-1/2 -translate-x-1/2 whitespace-nowrap text-center pointer-events-none">
                    <span className="font-montserrat text-xs font-bold tracking-wider text-[#d9dadc] block drop-shadow-md">
                      {fragrance.name}
                    </span>
                    <span className="font-sans text-[10px] tracking-wider text-[#FFC93C] uppercase opacity-90 block">
                      {fragrance.profile}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scent Pyramid Card Panel for Selected Constellation Node */}
          {hoveredFragrance && (
            <div className="w-full md:w-2/5 bg-[#2b2d31] p-6 sm:p-8 rounded-2xl border border-[#FFC93C]/30 z-30 transition-all duration-500 animate-fadeIn text-left">
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full bg-[#34373c] border border-[#FFC93C]/30 font-montserrat text-[10px] tracking-widest uppercase text-[#FFC93C] font-bold">
                  {hoveredFragrance.profile}
                </span>
                <span className="font-montserrat text-xs font-bold text-[#d9dadc] tabular-nums">
                  From{' '}
                  {(() => {
                    const cmp = getEffectiveCompareAtPrice(hoveredFragrance, '10ml');
                    return cmp !== null ? (
                      <span className="line-through text-[#a9acb2] mr-1 font-normal">
                        {formatLKR(cmp)}
                      </span>
                    ) : null;
                  })()}
                  {formatLKR(hoveredFragrance.prices['10ml'])}
                </span>
              </div>

              <h3 className="font-montserrat text-2xl font-black text-[#d9dadc] mb-1">
                {hoveredFragrance.name}
              </h3>
              <p className="font-sans italic text-xs text-[#FFC93C] mb-4">
                Inspired by {hoveredFragrance.inspiredBy}
              </p>

              {/* Scent Pyramid Breakdown */}
              <div className="space-y-3 my-6 border-y border-white/10 py-4 text-xs font-sans">
                <div>
                  <span className="text-[#FFC93C] font-bold font-montserrat uppercase tracking-wider block mb-1">
                    Top Notes:
                  </span>
                  <span className="text-[#d9dadc]/90">
                    {hoveredFragrance.notes.top.join(' • ')}
                  </span>
                </div>
                <div>
                  <span className="text-[#FFC93C] font-bold font-montserrat uppercase tracking-wider block mb-1">
                    Heart Notes:
                  </span>
                  <span className="text-[#d9dadc]/90">
                    {hoveredFragrance.notes.heart.join(' • ')}
                  </span>
                </div>
                <div>
                  <span className="text-[#FFC93C] font-bold font-montserrat uppercase tracking-wider block mb-1">
                    Base Notes:
                  </span>
                  <span className="text-[#d9dadc]/90">
                    {hoveredFragrance.notes.base.join(' • ')}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-2">
                <button
                  onClick={() => onSelectFragrance(hoveredFragrance)}
                  className="flex-1 py-3 rounded-xl bg-[#FFC93C] text-[#2b2d31] font-montserrat font-bold text-xs tracking-widest uppercase hover:bg-[#FFC93C] transition-colors shadow-lg cursor-pointer"
                >
                  Explore Details
                </button>
                <button
                  onClick={() => onQuickView ? onQuickView(hoveredFragrance) : onSelectFragrance(hoveredFragrance)}
                  className="p-3 rounded-xl border border-white/20 hover:border-[#FFC93C] text-[#d9dadc] hover:text-[#FFC93C] transition-colors cursor-pointer"
                  title="Quick View"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
