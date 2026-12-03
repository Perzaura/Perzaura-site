import React, { useEffect, useState } from 'react';
import { Fragrance, VolumeSize } from '../types';
import { X, ArrowLeft, MessageSquare, ShoppingBag, Eye, Sparkles } from 'lucide-react';
import { openWhatsAppOrder, formatLKR, getEffectiveCompareAtPrice } from '../utils/whatsapp';
import { resolveAssetUrl } from '../utils/assetUrl';

interface QuickViewModalProps {
  fragrance: Fragrance | null;
  onClose: () => void;
  onOpenFullDetail: (fragrance: Fragrance) => void;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  fragrance,
  onClose,
  onOpenFullDetail,
  onAddToCart
}) => {
  const [selectedVol, setSelectedVol] = useState<VolumeSize>('30ml');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!fragrance) return null;

  const currentPrice = fragrance.prices[selectedVol];
  const compareAtPrice = getEffectiveCompareAtPrice(fragrance, selectedVol);

  const bottleScaleClass = {
    '10ml': 'scale-[0.7] translate-y-1',
    '30ml': 'scale-[0.88]',
    '50ml': 'scale-100'
  }[selectedVol];

  const bottleFormatName = {
    '10ml': '10ml Pocket Flacon',
    '30ml': '30ml Signature Flacon',
    '50ml': '50ml Grand Flacon'
  }[selectedVol];

  const handleAdd = () => {
    onAddToCart(fragrance, selectedVol);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 bg-[#2b2d31]/90 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
    >
      <div className="relative w-full max-w-xl bg-[#232529] bg-matte-structured rounded-3xl border border-[#FFC93C]/30 p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.9),0_0_40px_rgba(255,201,60,0.15)] text-left space-y-6">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <button
            onClick={onClose}
            className="flex items-center space-x-1.5 text-xs font-cinzel font-bold uppercase tracking-wider text-[#FFC93C] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Close Window</span>
          </button>
          
          <span className="font-cinzel text-xs text-[#a9acb2] tracking-widest uppercase hidden sm:block">
            PERZAURA QUICK SPEC
          </span>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/5 border border-white/15 text-[#d9dadc] hover:text-[#FFC93C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Layout */}
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-full sm:w-1/2 aspect-[4/3] bg-[#2b2d31] bg-structured-mesh rounded-2xl border border-white/10 relative overflow-hidden group">
            
            {/* 4:3 Full-Bleed Image */}
            <img
              src={resolveAssetUrl(
                fragrance.imagesByVolume?.[selectedVol] && fragrance.imagesByVolume[selectedVol].trim() !== ''
                  ? fragrance.imagesByVolume[selectedVol]
                  : (fragrance.image || '/images/bottle_30ml_signature.jpg')
              )}
              alt={fragrance.name}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = resolveAssetUrl('/images/bottle_30ml_signature.jpg');
              }}
              className="w-full h-full object-cover transform transition-all duration-700 ease-out group-hover:scale-105"
            />

            {/* Gradient Overlay for Crisp Badges */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#2b2d31]/80 via-transparent to-[#2b2d31]/50 pointer-events-none" />

            {/* Dynamic Size Indicator Badge */}
            <div className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full bg-[#232529]/80 border border-[#FFC93C]/40 text-[9px] font-cinzel font-bold text-[#FFC93C] uppercase tracking-wider backdrop-blur-md">
              {bottleFormatName}
            </div>
          </div>

          <div className="w-full sm:w-1/2 space-y-3.5">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono font-bold text-[#FFC93C] uppercase tracking-widest">
                  EDITION {fragrance.editionNumber || fragrance.batch}
                </span>
                <span className="text-[9px] font-mono text-[#a9acb2]">• EXTRAIT DE PARFUM</span>
              </div>
              <h3 className="font-cinzel text-2xl font-bold text-[#d9dadc] text-glow-gold">
                {fragrance.name}
              </h3>
              {fragrance.inspiredBy && (
                <p className="font-mono text-xs text-[#a9acb2]">
                  Equivalent: <strong className="text-[#d9dadc]">{fragrance.inspiredBy}</strong>
                </p>
              )}
            </div>

            <div className="space-y-1 text-xs font-sans border-y border-white/10 py-2.5 text-[#a9acb2]">
              {fragrance.notes?.published ? (
                <>
                  {fragrance.notes.top.length > 0 && (
                    <p><strong className="text-[#d9dadc] font-cinzel text-[10px] uppercase">Top Notes:</strong> {fragrance.notes.top.slice(0, 3).join(', ')}</p>
                  )}
                  {fragrance.notes.heart.length > 0 && (
                    <p><strong className="text-[#d9dadc] font-cinzel text-[10px] uppercase">Heart Notes:</strong> {fragrance.notes.heart.slice(0, 3).join(', ')}</p>
                  )}
                  {fragrance.notes.base.length > 0 && (
                    <p><strong className="text-[#d9dadc] font-cinzel text-[10px] uppercase">Base Notes:</strong> {fragrance.notes.base.slice(0, 3).join(', ')}</p>
                  )}
                </>
              ) : (
                <p className="italic">Fragrance notes will be announced soon.</p>
              )}
            </div>

            {/* Volume selector */}
            <div className="space-y-1">
              <span className="text-[10px] font-cinzel text-[#a9acb2] block uppercase tracking-wider">Format Size:</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['10ml', '30ml', '50ml'] as VolumeSize[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setSelectedVol(v)}
                    className={`py-1.5 rounded-xl text-xs font-cinzel font-bold cursor-pointer transition-all ${
                      selectedVol === v
                        ? 'bg-gold-metallic text-[#2b2d31] scale-105 shadow-md'
                        : 'bg-[#2b2d31] text-[#a9acb2] border border-white/10 hover:text-[#d9dadc]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1 gap-2">
              <div className="flex items-baseline gap-2 flex-wrap">
                {compareAtPrice !== null && (
                  <span className="font-cinzel text-base font-medium text-[#a9acb2] line-through tabular-nums">
                    {formatLKR(compareAtPrice)}
                  </span>
                )}
                <span className="font-cinzel text-2xl font-black text-[#d9dadc] text-glow-gold tabular-nums">
                  {formatLKR(currentPrice)}
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#25D366]">Free Delivery Included</span>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  openWhatsAppOrder({
                    editionName: fragrance.name,
                    volume: selectedVol,
                    quantity: 1,
                    price: currentPrice
                  });
                }}
                className="w-full py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-[#2b2d31] font-montserrat font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-1.5 cursor-pointer shadow-md transition-all"
              >
                <MessageSquare className="w-4 h-4 text-[#2b2d31]" />
                <span>WhatsApp Order</span>
              </button>
              
              <button
                onClick={() => {
                  onClose();
                  onOpenFullDetail(fragrance);
                }}
                className="w-full py-2.5 rounded-xl bg-[#2b2d31] border border-[#FFC93C]/40 text-[#d9dadc] hover:text-[#FFC93C] font-cinzel font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                Open Full Atelier Story & Notes →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
