import React, { useEffect, useRef } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { PerzauraLogo } from './PerzauraLogo';
import { WHATSAPP_NUMBER } from '../utils/whatsapp';
import { resolveAssetUrl } from '../utils/assetUrl';

interface HeroProps {
  onShopClick: () => void;
  homepageConfig?: {
    heroTitle?: string;
    heroTagline?: string;
    heroSubtitle?: string;
  };
}

const HERO_VIDEO_SRC = resolveAssetUrl(
  '/assets/aistudio/Perfume_bottles_floating_in_space_9da602b2_6ee1b900.mp4'
);
const HERO_VIDEO_POSTER = resolveAssetUrl('/assets/aistudio/perfume_hero_poster.jpg');

export const Hero: React.FC<HeroProps> = ({
  onShopClick,
  homepageConfig
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.defaultMuted = true;
    videoEl.muted = true;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay fallback handled silently; poster image remains visible
      });
    }
  }, []);

  const title = homepageConfig?.heroTitle || 'PERZAURA';
  const tagline = homepageConfig?.heroTagline || 'YOUR AURA PRECEDES YOU.';
  const subtitle =
    homepageConfig?.heroSubtitle ||
    'Extrait de Parfum crafted in small batches with fine perfume oils imported from Germany for poised longevity and understated Sri Lankan luxury.';

  const whatsappHeroUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    'Hello PERZAURA, I would like to explore the Z Collection and place an order.'
  )}`;

  return (
    <section
      aria-label="PERZAURA Hero"
      className="relative w-full min-h-[82vh] sm:min-h-[86vh] flex items-center justify-center bg-[#0B0B0C] overflow-hidden pt-28 pb-20 px-4 sm:px-6 lg:px-8 border-b border-[#26272B]"
    >
      {/* Edge-to-Edge Cinematic Background Video */}
      <video
        ref={videoRef}
        aria-hidden="true"
        autoPlay
        muted
        loop
        playsInline
        controls={false}
        disablePictureInPicture
        preload="metadata"
        poster={HERO_VIDEO_POSTER}
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      >
        <source src={HERO_VIDEO_SRC} type="video/mp4" />
      </video>

      {/* Subtle Dark Overlay for Text & CTA Contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#0B0B0C]/55 bg-[radial-gradient(ellipse_at_center,rgba(11,11,12,0.52)_0%,rgba(11,11,12,0.78)_100%)] pointer-events-none"
      />

      <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center space-y-8">
        {/* Small Editorial Label */}
        <div className="flex items-center space-x-3 text-[11px] font-sans-clean uppercase tracking-[0.3em] text-[#A8AAB0]">
          <span className="w-6 h-px bg-[#C5A059]/60" />
          <span className="text-[#d5d5d5]">The Z Collection • Sri Lanka</span>
          <span className="w-6 h-px bg-[#C5A059]/60" />
        </div>

        {/* Brand Logotype */}
        <div className="py-2">
          {title === 'PERZAURA' ? (
            <PerzauraLogo
              size="2xl"
              showTagline={true}
              taglineText={tagline}
              theme="dark"
            />
          ) : (
            <div className="space-y-3">
              <h1 className="flex flex-col items-center justify-center">
                <PerzauraLogo
                  size="2xl"
                  showTagline={false}
                  theme="dark"
                  animateOnMount={true}
                />
                <span className="sr-only">{title}</span>
              </h1>
              <p className="font-sans-clean text-xs sm:text-sm tracking-[0.36em] text-[#A8AAB0] uppercase">
                {tagline}
              </p>
            </div>
          )}
        </div>

        {/* Concise Description */}
        <p className="font-garamond italic text-lg sm:text-xl md:text-2xl text-[#f9fcff] max-w-2xl leading-relaxed">
          {subtitle}
        </p>

        {/* Primary CTAs: Same Faded Neutral at Rest, Gold / WhatsApp Green on Hover */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-xl pt-2">
          <button
            type="button"
            onClick={onShopClick}
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-[#1E2024]/70 border border-[#3A3D45]/75 text-[#B8BBC2] hover:bg-[#C5A059] hover:border-[#C5A059] hover:text-[#0B0B0C] focus-visible:bg-[#C5A059] focus-visible:border-[#C5A059] focus-visible:text-[#0B0B0C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] font-sans-clean font-semibold text-xs uppercase tracking-[0.18em] transition-all duration-200 cursor-pointer flex items-center justify-center space-x-2.5 group whitespace-nowrap shrink-0"
          >
            <span>Shop the Z Collection</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>

          <a
            href={whatsappHeroUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-[#1E2024]/70 border border-[#3A3D45]/75 text-[#B8BBC2] hover:bg-[#25D366] hover:border-[#25D366] hover:text-[#0B0B0C] focus-visible:bg-[#25D366] focus-visible:border-[#25D366] focus-visible:text-[#0B0B0C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] font-sans-clean font-semibold text-xs uppercase tracking-[0.18em] transition-all duration-200 flex items-center justify-center space-x-2.5 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Continue Order on WhatsApp</span>
          </a>
        </div>

        {/* Quiet Provenance Markers */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 border-t border-[#26272B] text-[11px] font-sans-clean tracking-[0.14em] uppercase text-[#A8AAB0]">
          <span>Extrait de Parfum</span>
          <span className="text-[#5C5F66]">•</span>
          <span>10 ml • 30 ml • 50 ml</span>
          <span className="text-[#5C5F66]">•</span>
          <span>8+ Hours Longevity</span>
        </div>
      </div>
    </section>
  );
};
