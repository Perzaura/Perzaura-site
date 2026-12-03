import React from 'react';
import { MessageCircle, ArrowRight, BookOpen } from 'lucide-react';
import { WHATSAPP_NUMBER } from '../utils/whatsapp';
import { AboutConfig, StoreSettings } from '../types';
import { PerzauraLogo } from './PerzauraLogo';

interface AboutPageProps {
  config?: AboutConfig;
  storeSettings?: StoreSettings;
  onShopClick?: () => void;
  onOpenJournal?: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  config,
  storeSettings,
  onShopClick,
  onOpenJournal
}) => {
  const heroHeading = config?.heroHeading || 'Personality Meets Aura';
  const tagline = config?.tagline || 'YOUR AURA PRECEDES YOU.';
  const storyParagraph1 =
    config?.storyParagraph1 ||
    'PERZAURA is a refined modern luxury fragrance boutique in Sri Lanka built around restraint, composure, and enduring presence.';
  const storyParagraph2 =
    config?.storyParagraph2 ||
    'Every creation in our Z Collection is formulated as Extrait de Parfum using fine perfume oils imported from Germany—pouring timeless craftsmanship into minimalist 10 ml, 30 ml, and 50 ml glass silhouettes.';

  const principles = [
    {
      title: config?.principle1Title || 'German Perfume Oils',
      desc:
        config?.principle1Desc ||
        'Crafted with fine perfume oils imported from Germany chosen for safety, purity, and precision.'
    },
    {
      title: config?.principle2Title || 'Extrait de Parfum Longevity',
      desc:
        config?.principle2Desc ||
        'Engineered to linger with calm assurance for 8+ hours across tropical days and evening wear.'
    },
    {
      title: config?.principle3Title || 'Personal WhatsApp Care',
      desc:
        config?.principle3Desc ||
        'Every order is confirmed personally on WhatsApp before dispatch with transparent delivery timing and tracking updates.'
    }
  ];

  const whatsappNum = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(
    'Hello PERZAURA, I would like to learn more about the Z Collection.'
  )}`;

  return (
    <div className="bg-[#0B0B0C] text-[#F8F8F7]">
      {/* Top Black Editorial Masthead */}
      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8 border-b border-[#26272B]">
        <div className="max-w-4xl mx-auto text-center space-y-6 flex flex-col items-center">
          <PerzauraLogo size="lg" showTagline={true} theme="dark" />
          <span className="font-sans-clean text-[11px] uppercase tracking-[0.28em] text-[#C5A059]">
            {config?.badgeText || 'About PERZAURA'}
          </span>
          <h1 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#FFFFFF] tracking-tight">
            {heroHeading}
          </h1>
          <p className="font-garamond italic text-xl text-[#A8AAB0]">
            “{tagline.replace(/"/g, '')}”
          </p>
        </div>
      </section>

      {/* Soft White Story & Pillars */}
      <section className="bg-[#F8F8F7] text-[#0B0B0C] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6] text-left">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="bg-[#FFFFFF] p-8 sm:p-10 rounded-2xl border border-[#D8D8D6] space-y-5">
            <p className="font-garamond text-xl sm:text-2xl text-[#0B0B0C] leading-relaxed">
              {storyParagraph1}
            </p>
            <p className="font-sans-clean text-sm text-[#5C5F66] leading-relaxed">
              {storyParagraph2}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {principles.map((p, idx) => (
              <div
                key={idx}
                className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#D8D8D6] space-y-3"
              >
                <span className="font-cinzel text-sm font-bold text-[#9A742B] block">
                  0{idx + 1}
                </span>
                <h2 className="font-cinzel text-lg font-semibold text-[#0B0B0C]">
                  {p.title}
                </h2>
                <p className="font-sans-clean text-xs text-[#5C5F66] leading-relaxed">
                  {p.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            {onShopClick && (
              <button
                type="button"
                onClick={onShopClick}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-medium text-xs uppercase tracking-[0.18em] inline-flex items-center justify-center space-x-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Shop the Z Collection</span>
                <ArrowRight className="w-4 h-4 text-[#C5A059]" />
              </button>
            )}

            {onOpenJournal && (
              <button
                type="button"
                onClick={onOpenJournal}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F8F8F7] border border-[#D8D8D6] hover:border-[#C5A059] text-[#0B0B0C] font-sans-clean font-medium text-xs uppercase tracking-[0.18em] inline-flex items-center justify-center space-x-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-[#9A742B]" />
                <span>Read the PERZAURA Journal</span>
              </button>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.16em] inline-flex items-center justify-center space-x-2 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#FFFFFF] shrink-0" />
              <span>Continue Order on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
