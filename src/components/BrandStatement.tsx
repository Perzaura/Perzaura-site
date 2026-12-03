import React from 'react';
import { PerzauraLogo } from './PerzauraLogo';

interface BrandStatementProps {
  lead?: string;
  body?: string;
}

export const BrandStatement: React.FC<BrandStatementProps> = ({ lead, body }) => {
  return (
    <section className="bg-[#2b2d31] bg-matte-structured py-20 px-4 sm:px-6 lg:px-8 border-b border-white/10 text-center relative overflow-hidden">
      
      {/* Subtle Ambient Gold Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#FFC93C]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto space-y-8 relative z-10 flex flex-col items-center">
        <PerzauraLogo size="lg" showTagline={false} />
        
        <span className="font-cinzel text-[10px] tracking-[0.35em] text-[#FFC93C] font-bold uppercase block">
          THE PERZAURA IDENTITY • RADICAL TRANSPARENCY
        </span>
        
        <h2 className="font-cinzel text-3xl sm:text-5xl md:text-6xl font-black text-[#d9dadc] leading-tight uppercase tracking-tight text-glow-gold">
          {lead || "Some fragrances are noticed. Others are remembered."}
        </h2>

        <p className="font-garamond italic text-base sm:text-xl text-[#d9dadc] max-w-2xl mx-auto font-normal leading-relaxed">
          {body || "PERZAURA (Personality + Aura) is a digital-native prestige fragrance house. We craft Extrait de Parfum formulations designed for modern presence and unforgettable sillage—formulated with zero compromises."}
        </p>
      </div>
    </section>
  );
};


