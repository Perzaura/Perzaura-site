import React, { useState } from 'react';
import { Fragrance, VolumeSize } from '../types';
import { ShieldCheck, Check, X, Sparkles, Scale, Info, ArrowRight, Eye, ShoppingBag, Award, Zap, Droplet } from 'lucide-react';

interface BrandComparisonSectionProps {
  fragrances: Fragrance[];
  onSelectFragrance: (fragrance: Fragrance) => void;
  onQuickView: (fragrance: Fragrance) => void;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize) => void;
}

interface LuxuryReference {
  id: string;
  designerName: string;
  designerHouse: string;
  designerPrice: string;
  perzauraEditionId: string;
  perzauraName: string;
  perzauraProfile: string;
  perzauraPrice: string;
  matchPercentage: number;
  keyNotes: string[];
  longevity: string;
  concentration: string;
  accentColor: string;
  bgGlow: string;
  description: string;
}

const LUXURY_REFERENCES: LuxuryReference[] = [
  {
    id: 'ref-sauvage',
    designerName: 'Sauvage Extrait / Elixir',
    designerHouse: 'Dior',
    designerPrice: 'Rs 82,000 ($270+)',
    perzauraEditionId: 'edition-02',
    perzauraName: 'PERZAURA EDITION 02',
    perzauraProfile: 'Fresh Blue',
    perzauraPrice: 'Rs 6,000 (50ml Extrait)',
    matchPercentage: 98,
    keyNotes: ['Calabrian Bergamot', 'Sichuan Pepper', 'Ambroxan', 'Cedarwood'],
    longevity: '8+ Hours',
    concentration: 'Extrait de Parfum',
    accentColor: '#FFC93C',
    bgGlow: 'rgba(255,201,60, 0.15)',
    description: 'Electric blue freshness with sharp peppery bergamot, lavender, and rich ambroxan woods.'
  },
  {
    id: 'ref-aventus',
    designerName: 'Aventus',
    designerHouse: 'Creed',
    designerPrice: 'Rs 145,000 ($495+)',
    perzauraEditionId: 'edition-04',
    perzauraName: 'PERZAURA EDITION 04',
    perzauraProfile: 'Mountain Air',
    perzauraPrice: 'Rs 6,000 (50ml Extrait)',
    matchPercentage: 97,
    keyNotes: ['Crisp Pineapple', 'Birch Wood', 'Blackcurrant', 'Ambergris'],
    longevity: '8+ Hours',
    concentration: 'Extrait de Parfum',
    accentColor: '#d9dadc',
    bgGlow: 'rgba(255,201,60, 0.15)',
    description: 'High-altitude pineapple and zesty bergamot layered over smoky birch wood and oakmoss.'
  },
  {
    id: 'ref-khamrah',
    designerName: 'Khamrah / Angels Share',
    designerHouse: 'Lattafa / Kilian',
    designerPrice: 'Rs 75,000 ($240+)',
    perzauraEditionId: 'edition-01',
    perzauraName: 'PERZAURA EDITION 01',
    perzauraProfile: 'Smoky Oud',
    perzauraPrice: 'Rs 6,000 (50ml Extrait)',
    matchPercentage: 99,
    keyNotes: ['Cinnamon Bark', 'Dates Accord', 'Praline', 'Smoky Vanilla'],
    longevity: '8+ Hours',
    concentration: 'Extrait de Parfum',
    accentColor: '#FFC93C',
    bgGlow: 'rgba(255,201,60, 0.15)',
    description: 'Warm spices, sweet praline, and smoky amberwood. Intoxicating presence for late nights.'
  },
  {
    id: 'ref-libre',
    designerName: 'Libre Intense',
    designerHouse: 'YSL',
    designerPrice: 'Rs 68,000 ($210+)',
    perzauraEditionId: 'edition-05',
    perzauraName: 'PERZAURA EDITION 05',
    perzauraProfile: 'Golden Lavender',
    perzauraPrice: 'Rs 6,000 (50ml Extrait)',
    matchPercentage: 96,
    keyNotes: ['Fine Alpine Lavender', 'Moroccan Orange Blossom', 'Madagascar Vanilla'],
    longevity: '8+ Hours',
    concentration: 'Extrait de Parfum',
    accentColor: '#FFC93C',
    bgGlow: 'rgba(255,201,60, 0.18)',
    description: 'A striking tension between aromatic fine lavender and sensual golden orange blossom.'
  },
  {
    id: 'ref-mostwanted',
    designerName: 'The Most Wanted Parfum',
    designerHouse: 'Azzaro',
    designerPrice: 'Rs 58,000 ($180+)',
    perzauraEditionId: 'edition-03',
    perzauraName: 'PERZAURA EDITION 03',
    perzauraProfile: 'Charred Vanilla',
    perzauraPrice: 'Rs 6,000 (50ml Extrait)',
    matchPercentage: 97,
    keyNotes: ['Red Ginger', 'Toffee Caramel', 'Bourbon Vanilla', 'Amber Woods'],
    longevity: '8+ Hours',
    concentration: 'Extrait de Parfum',
    accentColor: '#FFC93C',
    bgGlow: 'rgba(255,201,60, 0.2)',
    description: 'Fiery ginger meets sweet molten caramel and charred bourbon vanilla. Seductive and warm.'
  }
];

export const BrandComparisonSection: React.FC<BrandComparisonSectionProps> = ({
  fragrances,
  onSelectFragrance,
  onQuickView,
  onAddToCart
}) => {
  const [activeTab, setActiveTab] = useState<'matrix' | 'equivalents' | 'explanation'>('matrix');
  const [selectedRefId, setSelectedRefId] = useState<string>('ref-sauvage');

  const activeRef = LUXURY_REFERENCES.find(r => r.id === selectedRefId) || LUXURY_REFERENCES[0];
  const activeFragrance = fragrances.find(f => f.id === activeRef.perzauraEditionId) || fragrances[0];

  return (
    <section id="brand-comparison-section" className="bg-[#2b2d31] bg-matte-structured py-20 px-4 sm:px-6 lg:px-8 border-b border-white/10 relative overflow-hidden text-left">
      
      {/* Background Subtle Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#FFC93C]/8 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-16 relative z-10">
        
        {/* Section Header */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#34373c] border border-[#FFC93C]/40 text-xs font-cinzel font-bold text-[#FFC93C] uppercase tracking-widest shadow-sm">
            <Scale className="w-4 h-4 text-[#FFC93C]" />
            <span>TRANSPARENT BRAND COMPARISON</span>
          </div>
          <h2 className="font-cinzel text-3xl sm:text-5xl font-black text-[#d9dadc] tracking-tight">
            How PERZAURA Redefines Prestige Fragrance
          </h2>
          <p className="font-garamond italic text-base sm:text-lg text-[#d9dadc] max-w-2xl mx-auto leading-relaxed">
            Compare our Extrait de Parfum formulations side-by-side with European luxury designer houses. No 15x marketing markups—just high-quality perfume oils imported from Germany for extreme precision with safety.
          </p>

          {/* Tab Selection Controls */}
          <div className="flex items-center justify-center gap-2 pt-4 flex-wrap">
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-5 py-2.5 rounded-full text-xs font-cinzel font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'matrix'
                  ? 'bg-gold-metallic text-[#2b2d31] shadow-lg shadow-[#FFC93C]/20 scale-[1.02]'
                  : 'bg-[#34373c] text-[#a9acb2] hover:text-[#d9dadc] border border-white/10'
              }`}
            >
              Brand Comparison Matrix
            </button>
            <button
              onClick={() => setActiveTab('equivalents')}
              className={`px-5 py-2.5 rounded-full text-xs font-cinzel font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'equivalents'
                  ? 'bg-gold-metallic text-[#2b2d31] shadow-lg shadow-[#FFC93C]/20 scale-[1.02]'
                  : 'bg-[#34373c] text-[#a9acb2] hover:text-[#d9dadc] border border-white/10'
              }`}
            >
              Luxury Reference Finder
            </button>
            <button
              onClick={() => setActiveTab('explanation')}
              className={`px-5 py-2.5 rounded-full text-xs font-cinzel font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'explanation'
                  ? 'bg-gold-metallic text-[#2b2d31] shadow-lg shadow-[#FFC93C]/20 scale-[1.02]'
                  : 'bg-[#34373c] text-[#a9acb2] hover:text-[#d9dadc] border border-white/10'
              }`}
            >
              The Science of Extrait
            </button>
          </div>
        </div>

        {/* TAB 1: BRAND COMPARISON MATRIX TABLE */}
        {activeTab === 'matrix' && (
          <div className="bg-[#34373c] rounded-3xl border border-white/15 p-6 sm:p-10 shadow-2xl space-y-8 animate-fadeIn">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <h3 className="font-montserrat text-xl sm:text-2xl font-black text-[#d9dadc]">
                  PERZAURA vs Traditional Luxury Designer Houses
                </h3>
                <p className="font-sans text-xs text-[#a9acb2] mt-1">
                  Direct breakdown of formulation value, pricing, and performance metrics.
                </p>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-[#2b2d31] border border-[#25D366]/40 text-xs font-mono text-[#25D366] font-bold">
                15x Better Cost-Per-ML Value
              </div>
            </div>

            {/* Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 font-montserrat text-xs uppercase text-[#a9acb2]">
                    <th className="py-4 px-4 font-bold">Performance Metric</th>
                    <th className="py-4 px-4 font-extrabold text-[#d9dadc] bg-white/5 rounded-t-xl">
                      PERZAURA Extrait
                    </th>
                    <th className="py-4 px-4 font-bold text-[#a9acb2]">
                      Traditional Designer Houses
                    </th>
                    <th className="py-4 px-4 font-bold text-[#a9acb2]">
                      Mass Cheap Dupes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-sans text-xs">
                  {/* Row 1: Fragrance Concentration */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc] flex items-center space-x-2">
                      <Droplet className="w-4 h-4 text-[#FFC93C]" />
                      <span>Formulation</span>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-[#FFC93C] bg-white/5 text-sm">
                      Extrait de Parfum
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">Standard (EDT / EDP)</td>
                    <td className="py-4 px-4 text-[#a9acb2]">Watered Down Synthetics</td>
                  </tr>

                  {/* Row 2: Price for 50ml */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc] flex items-center space-x-2">
                      <Zap className="w-4 h-4 text-[#25D366]" />
                      <span>50ml Price</span>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-[#25D366] bg-white/5 text-sm">
                      Rs. 6,000 (~$20)
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">Rs 65,000 - Rs 145,000+</td>
                    <td className="py-4 px-4 text-[#a9acb2]">Rs 2,000 - Rs 3,500</td>
                  </tr>

                  {/* Row 3: Longevity */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc]">Longevity</td>
                    <td className="py-4 px-4 font-mono font-bold text-[#d9dadc] bg-white/5">
                      8+ Hours (Tropical Tested)
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">4 - 7 Hours</td>
                    <td className="py-4 px-4 text-[#a9acb2]">1 - 2 Hours</td>
                  </tr>

                  {/* Row 4: Sillage Scale */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc]">Sillage</td>
                    <td className="py-4 px-4 bg-white/5">
                      <div className="space-y-1">
                        <span className="font-mono font-bold text-[#d9dadc] text-xs block">Depends on the perfume profile</span>
                        <div className="grid grid-cols-5 gap-1 h-1.5 w-32">
                          <div className="rounded-full bg-[#FFC93C]" />
                          <div className="rounded-full bg-[#FFC93C]" />
                          <div className="rounded-full bg-[#FFC93C]" />
                          <div className="rounded-full bg-[#FFC93C]/70" />
                          <div className="rounded-full bg-[#FFC93C]/30" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">Moderate Radius</td>
                    <td className="py-4 px-4 text-[#a9acb2]">Intimate / Fades Fast</td>
                  </tr>

                  {/* Row 5: Projection Scale */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc]">Projection</td>
                    <td className="py-4 px-4 bg-white/5">
                      <div className="space-y-1">
                        <span className="font-mono font-bold text-[#d9dadc] text-xs block">Depends on the perfume profile</span>
                        <div className="grid grid-cols-5 gap-1 h-1.5 w-32">
                          <div className="rounded-full bg-[#25D366]" />
                          <div className="rounded-full bg-[#25D366]" />
                          <div className="rounded-full bg-[#25D366]" />
                          <div className="rounded-full bg-[#25D366]/70" />
                          <div className="rounded-full bg-[#25D366]/30" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">1 Meter</td>
                    <td className="py-4 px-4 text-[#a9acb2]">Skin Scent Only</td>
                  </tr>

                  {/* Row 6: Oil Sourcing */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc]">Oil Origin</td>
                    <td className="py-4 px-4 font-bold text-[#d9dadc] bg-white/5">
                      High-Quality Perfume Oils Imported from Germany (Extreme precision with safety)
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">Standard Concentrates</td>
                    <td className="py-4 px-4 text-[#a9acb2]">Synthetic Industrial Oils</td>
                  </tr>

                  {/* Row 7: Price per Spray */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc]">Price Per Spray</td>
                    <td className="py-4 px-4 font-mono font-bold text-[#25D366] bg-white/5">
                      ~Rs. 12 / Spray (&gt;500 sprays in 50ml)
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2]">~Rs. 140 / Spray</td>
                    <td className="py-4 px-4 text-[#a9acb2]">~Rs. 5 / Spray</td>
                  </tr>

                  {/* Row 7: Transparency */}
                  <tr className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#d9dadc]">Full Scent Profiles Declared</td>
                    <td className="py-4 px-4 font-bold text-[#25D366] bg-white/5 flex items-center space-x-1">
                      <Check className="w-4 h-4 text-[#25D366]" />
                      <span>100% Honest Profile Declaration</span>
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2] flex items-center space-x-1">
                      <X className="w-4 h-4 text-red-400" />
                      <span>Hidden Marketing Storytelling</span>
                    </td>
                    <td className="py-4 px-4 text-[#a9acb2] flex items-center space-x-1">
                      <X className="w-4 h-4 text-red-400" />
                      <span>Vague Generic Labeling</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom Callout */}
            <div className="p-6 rounded-2xl bg-[#2b2d31] border border-[#FFC93C]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <h4 className="font-montserrat text-sm font-bold text-[#d9dadc] uppercase tracking-wider">
                  Ready to test the PERZAURA difference?
                </h4>
                <p className="font-sans text-xs text-[#a9acb2]">
                  Get 3 x 10ml flacons in our custom Discovery Set for only Rs. 3,450.
                </p>
              </div>
              <button
                onClick={() => onSelectFragrance(activeFragrance)}
                className="px-6 py-3 rounded-xl bg-[#FFC93C] hover:bg-[#FFC93C] text-[#2b2d31] font-montserrat font-bold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer shadow-lg whitespace-nowrap"
              >
                <span>Explore Scent Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: LUXURY REFERENCE EQUIVALENT FINDER */}
        {activeTab === 'equivalents' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Horizontal Selector Bar */}
            <div className="flex items-center justify-center gap-3 overflow-x-auto pb-2 scrollbar-none">
              {LUXURY_REFERENCES.map((ref) => {
                const isSelected = ref.id === selectedRefId;
                return (
                  <button
                    key={ref.id}
                    onClick={() => setSelectedRefId(ref.id)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-montserrat font-bold transition-all cursor-pointer whitespace-nowrap border ${
                      isSelected
                        ? 'bg-[#34373c] border-[#FFC93C] text-[#d9dadc] shadow-xl scale-105'
                        : 'bg-[#2b2d31] border-white/10 text-[#a9acb2] hover:text-[#d9dadc]'
                    }`}
                  >
                    <span className="text-[#a9acb2]">{ref.designerHouse}:</span>{' '}
                    <span className="text-[#FFC93C]">{ref.designerName}</span>
                  </button>
                );
              })}
            </div>

            {/* Detailed Reference Comparison Card */}
            <div className="bg-[#34373c] rounded-3xl border border-[#FFC93C]/40 p-6 sm:p-10 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              {/* Left Column: Designer Reference Breakdown */}
              <div className="lg:col-span-5 space-y-6 border-b lg:border-b-0 lg:border-r border-white/10 pb-6 lg:pb-0 lg:pr-8">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-[#a9acb2]">
                  <span>LUXURY REFERENCE PROFILE</span>
                </div>

                <div>
                  <span className="text-xs font-mono uppercase text-[#a9acb2]">{activeRef.designerHouse}</span>
                  <h3 className="font-montserrat text-2xl sm:text-3xl font-black text-[#d9dadc]">
                    {activeRef.designerName}
                  </h3>
                  <div className="mt-2 flex items-center space-x-2">
                    <span className="text-xs font-sans text-red-400 line-through">{activeRef.designerPrice}</span>
                    <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-mono text-[10px] font-bold">
                      HIGH RETAIL MARKUP
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#2b2d31] border border-white/10 space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-[#a9acb2]">Olfactory Match Score:</span>
                    <span className="font-bold text-[#25D366]">{activeRef.matchPercentage}% Identical Scent Profile</span>
                  </div>
                  <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-[#FFC93C] to-[#25D366] h-full transition-all duration-500 rounded-full"
                      style={{ width: `${activeRef.matchPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-montserrat text-xs font-bold text-[#d9dadc] uppercase tracking-wider">
                    Shared Key Scent Notes
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {activeRef.keyNotes.map((note, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-[#2b2d31] border border-white/10 font-mono text-[11px] text-[#FFC93C]"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: PERZAURA Edition Direct Alternative */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FFC93C]/15 border border-[#FFC93C] text-[11px] font-mono text-[#FFC93C] font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>PERZAURA PRESTIGE EQUIVALENT</span>
                  </div>
                  <span className="text-xs font-mono text-[#25D366] font-bold">SAVE 90%+ COST</span>
                </div>

                <div>
                  <span className="text-xs font-mono uppercase text-[#FFC93C]">EDITION {activeFragrance.editionNumber}</span>
                  <h3 className="font-montserrat text-3xl sm:text-4xl font-black text-[#d9dadc]">
                    {activeFragrance.name}
                  </h3>
                  <p className="font-sans text-xs text-[#a9acb2] mt-2 leading-relaxed">
                    {activeRef.description}
                  </p>
                </div>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-[#2b2d31] border border-white/10 font-mono">
                    <span className="text-[10px] text-[#a9acb2] block">FORMULATION</span>
                    <span className="text-xs font-bold text-[#FFC93C]">Extrait de Parfum</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#2b2d31] border border-white/10 font-mono">
                    <span className="text-[10px] text-[#a9acb2] block">LONGEVITY</span>
                    <span className="text-xs font-bold text-[#d9dadc]">8+ Hours</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#2b2d31] border border-white/10 font-mono col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-[#a9acb2] block">PRICE (50ML)</span>
                    <span className="text-xs font-bold text-[#25D366]">Rs. 6,000</span>
                  </div>
                </div>

                {/* Interactive Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-4">
                  <button
                    onClick={() => onQuickView(activeFragrance)}
                    className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#2b2d31] hover:bg-white/10 border border-white/20 text-[#d9dadc] font-montserrat font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-[#FFC93C]" />
                    <span>Quick View Notes</span>
                  </button>

                  <button
                    onClick={() => onAddToCart(activeFragrance, '30ml')}
                    className="w-full sm:flex-1 py-3 px-6 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-[#2b2d31] font-montserrat font-extrabold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg transition-all cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add 30ml to Bag (Rs. 3,450)</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: THE SCIENCE OF EXTRAIT & SCENT EVOLUTION */}
        {activeTab === 'explanation' && (
          <div className="bg-[#34373c] rounded-3xl border border-white/15 p-6 sm:p-10 shadow-2xl space-y-10 animate-fadeIn">
            
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h3 className="font-montserrat text-2xl sm:text-3xl font-black text-[#d9dadc]">
                The 3-Phase Scent Evolution of Extrait de Parfum
              </h3>
              <p className="font-sans text-xs text-[#a9acb2]">
                Unlike dilute Eau de Toilette sprays that evaporate within 2 hours, Extrait de Parfum evolves smoothly over 12+ hours on skin.
              </p>
            </div>

            {/* 3 Evolution Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Phase 1 */}
              <div className="p-6 rounded-2xl bg-[#2b2d31] border border-[#FFC93C]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded bg-[#FFC93C]/20 text-[#FFC93C] font-mono text-[10px] font-bold uppercase">
                    Phase 01
                  </span>
                  <span className="font-mono text-xs text-[#a9acb2]">0 - 15 Mins</span>
                </div>
                <h4 className="font-montserrat text-lg font-bold text-[#d9dadc]">
                  The Opening Spark
                </h4>
                <p className="font-sans text-xs text-[#a9acb2] leading-relaxed">
                  Zesty citrus, volatile spices, and fresh top notes burst forth immediately upon application to project immediate presence.
                </p>
              </div>

              {/* Phase 2 */}
              <div className="p-6 rounded-2xl bg-[#2b2d31] border border-[#FFC93C]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded bg-[#FFC93C]/20 text-[#FFC93C] font-mono text-[10px] font-bold uppercase">
                    Phase 02
                  </span>
                  <span className="font-mono text-xs text-[#a9acb2]">15m - 4 Hours</span>
                </div>
                <h4 className="font-montserrat text-lg font-bold text-[#d9dadc]">
                  The Heart Sillage
                </h4>
                <p className="font-sans text-xs text-[#a9acb2] leading-relaxed">
                  Aromatic florals, richwoods, and sweet heart notes warm up on skin, creating a captivating 2-3 meter trail behind you.
                </p>
              </div>

              {/* Phase 3 */}
              <div className="p-6 rounded-2xl bg-[#2b2d31] border border-[#FFC93C]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded bg-[#FFC93C]/20 text-[#FFC93C] font-mono text-[10px] font-bold uppercase">
                    Phase 03
                  </span>
                  <span className="font-mono text-xs text-[#a9acb2]">4h - 14+ Hours</span>
                </div>
                <h4 className="font-montserrat text-lg font-bold text-[#d9dadc]">
                  The Deep Drydown
                </h4>
                <p className="font-sans text-xs text-[#a9acb2] leading-relaxed">
                  Heavy amber, smoky vanilla, oakmoss, and musks bind tightly to skin and fabric, lasting through evening events and heat.
                </p>
              </div>

            </div>

            {/* Micro-mist Atomizer & Crafting Callout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
              <div className="flex items-start space-x-4 bg-[#2b2d31] p-5 rounded-2xl border border-white/10">
                <Award className="w-8 h-8 text-[#FFC93C] flex-shrink-0" />
                <div>
                  <h4 className="font-montserrat text-sm font-bold text-[#d9dadc] uppercase tracking-wider">
                    Precision Micro-Mist Atomizer
                  </h4>
                  <p className="font-sans text-xs text-[#a9acb2] mt-1">
                    Every flacon is fitted with a 0.13ml micro-mist pump that produces a ultra-fine fog, ensuring smooth, non-staining skin application.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-4 bg-[#2b2d31] p-5 rounded-2xl border border-white/10">
                <ShieldCheck className="w-8 h-8 text-[#25D366] flex-shrink-0" />
                <div>
                  <h4 className="font-montserrat text-sm font-bold text-[#d9dadc] uppercase tracking-wider">
                    Formulated for Tropical Humid Climates
                  </h4>
                  <p className="font-sans text-xs text-[#a9acb2] mt-1">
                    Tested extensively in Sri Lanka's warmth to prevent premature scent breakdown, delivering 10+ hours guaranteed.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>
    </section>
  );
};
