import React from 'react';
import { ShieldCheck, CheckCircle2, Sparkles, FileText, Check } from 'lucide-react';

export const HonestyFrameworkSection: React.FC = () => {
  return (
    <section className="bg-[#2b2d31] py-20 px-4 sm:px-6 lg:px-8 border-b border-white/10">
      <div className="max-w-7xl mx-auto space-y-16">
        
        {/* Value Proposition Banner */}
        <div className="bg-gradient-to-r from-[#34373c] via-[#34373c] to-[#34373c] p-8 rounded-3xl border border-[#FFC93C]/40 text-center shadow-2xl relative overflow-hidden">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#FFC93C]/15 border border-[#FFC93C] mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#FFC93C]" />
            <span className="font-montserrat text-[10px] font-extrabold text-[#FFC93C] uppercase tracking-widest">
              PERZAURA PROMISE
            </span>
          </div>
          <h2 className="font-montserrat text-2xl sm:text-4xl font-black text-[#d9dadc] tracking-tight">
            Iconic scents. Minimalist luxury. No markup games.
          </h2>
          <p className="font-sans text-xs sm:text-sm text-[#a9acb2] max-w-2xl mx-auto mt-2">
            Direct-to-consumer prestige fragrance formulated in Sri Lanka with high-quality perfume oils imported from Germany for extreme precision with safety.
          </p>
        </div>

        {/* Main Section Header */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#34373c] border border-[#FFC93C]/40 text-xs font-montserrat font-bold text-[#FFC93C] uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4 text-[#FFC93C]" />
            <span>THE HONESTY FRAMEWORK</span>
          </div>
          <h2 className="font-montserrat text-3xl sm:text-5xl font-black text-[#d9dadc] tracking-tight">
            Radical Transparency in Every Bottle
          </h2>
          <p className="font-sans text-xs sm:text-sm text-[#a9acb2] max-w-2xl mx-auto">
            Traditional luxury perfume houses charge 10x to 15x markups for marketing and celebrity endorsements. We don't hide behind fake European heritage stories.
          </p>
        </div>

        {/* Interactive Honesty Declaration Card */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          
          {/* Exact Card Format as Specified */}
          <div className="bg-[#34373c] p-8 rounded-3xl border border-[#FFC93C]/50 shadow-2xl space-y-6 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-[#FFC93C]" />
                <span className="font-montserrat text-xs font-extrabold uppercase tracking-wider text-[#d9dadc]">
                  HONEST DECLARATION
                </span>
              </div>
              <span className="px-2.5 py-1 rounded bg-[#2b2d31] font-mono text-[10px] text-[#25D366] font-bold border border-[#25D366]/40">
                VERIFIED BATCH
              </span>
            </div>

            {/* Exact Header Box */}
            <div className="bg-[#2b2d31] p-6 rounded-2xl border border-white/10 font-mono text-xs space-y-3">
              <div className="font-montserrat text-sm font-extrabold text-[#d9dadc] border-b border-white/10 pb-2">
                PERZAURA EDITION 02
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#a9acb2]">PROFILE:</span>
                <span className="font-bold text-[#d9dadc]">Fresh Blue</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#a9acb2]">INSPIRED BY:</span>
                <span className="font-bold text-[#FFC93C]">Dior Sauvage</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#a9acb2]">BATCH:</span>
                <span className="font-bold text-[#d9dadc]">PZ-2408</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#a9acb2]">VOLUMES:</span>
                <span className="font-bold text-[#25D366]">10ML | 30ML | 50ML</span>
              </div>
            </div>

            {/* Exact Quote requested */}
            <div className="p-4 rounded-xl bg-[#FFC93C]/10 border border-[#FFC93C]/30 text-center">
              <p className="font-sans italic text-xs text-[#d9dadc] font-semibold">
                "We believe in transparency. This is an inspired interpretation of a world-class fragrance. No secrets. Just scent."
              </p>
            </div>
          </div>

          {/* 3 Pillars Explanation */}
          <div className="space-y-6 text-left">
            <div className="space-y-2">
              <h3 className="font-montserrat text-xl sm:text-2xl font-extrabold text-[#d9dadc]">
                Why we explicitly declare "Inspired By" profiles
              </h3>
              <p className="font-sans text-xs text-[#a9acb2] leading-relaxed">
                Most brands call inspired scents "secret original formulas". We respect your intelligence. You deserve to know exactly what scent profile you are buying before you open the box.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-start space-x-3 bg-[#34373c]/50 p-4 rounded-xl border border-white/5">
                <CheckCircle2 className="w-5 h-5 text-[#25D366] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-montserrat text-xs font-bold text-[#d9dadc] uppercase tracking-wider">
                    Extrait de Parfum Formulation
                  </h4>
                  <p className="font-sans text-xs text-[#a9acb2]">
                    Formulated for radiating presence and 8+ hours longevity in Sri Lanka's tropical climate.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 bg-[#34373c]/50 p-4 rounded-xl border border-white/5">
                <CheckCircle2 className="w-5 h-5 text-[#25D366] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-montserrat text-xs font-bold text-[#d9dadc] uppercase tracking-wider">
                    Zero Middlemen Markup
                  </h4>
                  <p className="font-sans text-xs text-[#a9acb2]">
                    Direct to consumer from our Colombo facility. Fair prices (Rs. 1,800 to Rs. 6,000).
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 bg-[#34373c]/50 p-4 rounded-xl border border-white/5">
                <CheckCircle2 className="w-5 h-5 text-[#25D366] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-montserrat text-xs font-bold text-[#d9dadc] uppercase tracking-wider">
                    Free Islandwide Delivery & Secure Checkout
                  </h4>
                  <p className="font-sans text-xs text-[#a9acb2]">
                    Free delivery included on every order + direct WhatsApp concierge support.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
