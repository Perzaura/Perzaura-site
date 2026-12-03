import React, { useState, useEffect } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';

interface PerzauraLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showTagline?: boolean;
  taglineText?: string;
  className?: string;
  onClick?: () => void;
  variant?: 'default' | 'glow' | 'minimal';
  interactive?: boolean;
  theme?: 'dark' | 'light' | 'auto';
  animateOnMount?: boolean;
}

export const PerzauraLogo: React.FC<PerzauraLogoProps> = ({
  size = 'md',
  showTagline = false,
  taglineText = 'YOUR AURA PRECEDES YOU.',
  className = '',
  onClick,
  interactive = true,
  theme = 'auto',
  animateOnMount = true
}) => {
  const [isLightMode, setIsLightMode] = useState(false);

  useEffect(() => {
    if (theme === 'light') {
      setIsLightMode(true);
      return;
    }
    if (theme === 'dark') {
      setIsLightMode(false);
      return;
    }
    const checkTheme = () => {
      setIsLightMode(document.documentElement.classList.contains('light'));
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
    return () => observer.disconnect();
  }, [theme]);

  const scaleMap = {
    xs: {
      widthClass: 'w-[104px] sm:w-[128px]',
      taglineSize: 'text-[6px] tracking-[0.32em]'
    },
    sm: {
      widthClass: 'w-[128px] sm:w-[164px]',
      taglineSize: 'text-[7px] sm:text-[8px] tracking-[0.34em]'
    },
    md: {
      widthClass: 'w-[170px] sm:w-[220px]',
      taglineSize: 'text-[8px] sm:text-[9px] tracking-[0.36em]'
    },
    lg: {
      widthClass: 'w-[220px] sm:w-[300px]',
      taglineSize: 'text-[9px] sm:text-[10px] tracking-[0.38em]'
    },
    xl: {
      widthClass: 'w-[260px] sm:w-[380px]',
      taglineSize: 'text-[10px] sm:text-[11px] tracking-[0.40em]'
    },
    '2xl': {
      widthClass: 'w-[78vw] max-w-[300px] sm:max-w-[440px] md:max-w-[520px]',
      taglineSize: 'text-[8px] sm:text-[11px] tracking-[0.38em]'
    }
  };

  const currentScale = scaleMap[size] || scaleMap.md;

  const isDefaultTagline =
    !taglineText ||
    taglineText.trim().toUpperCase() === 'YOUR AURA PRECEDES YOU.' ||
    taglineText.trim().toUpperCase() === 'YOUR AURA PRECEDES YOU';

  const darkLogoWithTagline = resolveAssetUrl('/assets/perzaura_exact_box_logo_transparent.png');
  const lightLogoWithTagline = resolveAssetUrl('/assets/perzaura_exact_box_logo_light.png');
  const darkWordmarkOnly = resolveAssetUrl('/assets/perzaura_exact_wordmark_transparent.png');
  const lightWordmarkOnly = resolveAssetUrl('/assets/perzaura_exact_wordmark_light.png');

  const logoSrc =
    showTagline && isDefaultTagline
      ? isLightMode
        ? lightLogoWithTagline
        : darkLogoWithTagline
      : isLightMode
      ? lightWordmarkOnly
      : darkWordmarkOnly;

  return (
    <div
      onClick={onClick}
      className={`inline-flex flex-col items-center justify-center select-none relative ${
        currentScale.widthClass
      } ${interactive && onClick ? 'cursor-pointer' : ''} ${className}`}
      aria-label="PERZAURA - YOUR AURA PRECEDES YOU."
    >
      <div className="relative flex flex-col items-center justify-center w-full overflow-hidden">
        {/* Subtle silver-white reflection pass once on mount with gold Z preserved */}
        {animateOnMount && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-[32%] w-[26%] overflow-hidden z-10"
          >
            <div
              className="w-full h-full z-sheen-once"
              style={{
                background:
                  'linear-gradient(105deg, transparent 24%, rgba(255, 255, 255, 0.14) 48%, rgba(197, 160, 89, 0.06) 56%, transparent 82%)'
              }}
            />
          </div>
        )}

        {/* Official PERZAURA Wordmark preserving white/black lettering and signature gold Z */}
        <img
          src={logoSrc}
          alt="PERZAURA - YOUR AURA PRECEDES YOU."
          className="w-full h-auto object-contain select-none pointer-events-none"
          loading="eager"
          decoding="async"
        />

        {showTagline && !isDefaultTagline && (
          <p
            className={`font-sans-clean font-medium uppercase text-center whitespace-nowrap mt-2 select-none tracking-[0.38em] ${
              isLightMode ? 'text-[#0B0B0C]' : 'text-[#A8AAB0]'
            } ${currentScale.taglineSize}`}
          >
            {taglineText}
          </p>
        )}
      </div>
    </div>
  );
};
