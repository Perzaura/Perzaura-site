import React, { useState, useEffect } from 'react';
import {
  BottleFormatConfig,
  CustomerReview,
  Fragrance,
  OccasionCategory,
  StoreSettings,
  VolumeSize
} from '../types';
import { DEFAULT_BOTTLE_FORMATS } from '../config/storeDefaults';
import { FragranceNotePyramid } from './FragranceNotePyramid';
import { CustomerReviewsSection } from './CustomerReviewsSection';
import {
  buildSingleOrderWhatsAppUrl,
  launchWhatsAppUrl,
  formatLKR,
  getEffectiveCompareAtPrice,
  getFirstOrderableSize,
  getLowestVisiblePricing,
  getSizeAvailability,
  getSizeStatusLabel,
  getVisibleSizes,
  isSizeOrderable
} from '../utils/whatsapp';
import { X, ShoppingBag, MessageCircle, Minus, Plus, Check } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';

interface FragranceDetailModalProps {
  fragrance: Fragrance | null;
  onClose: () => void;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize, quantity?: number) => void;
  allFragrances: Fragrance[];
  onSelectFragrance: (fragrance: Fragrance) => void;
  bottleFormats?: BottleFormatConfig[];
  occasions?: OccasionCategory[];
  reviews?: CustomerReview[];
  storeSettings?: StoreSettings;
}

export const FragranceDetailModal: React.FC<FragranceDetailModalProps> = ({
  fragrance,
  onClose,
  onAddToCart,
  allFragrances,
  onSelectFragrance,
  bottleFormats,
  occasions = [],
  reviews = [],
  storeSettings
}) => {
  const [selectedVol, setSelectedVol] = useState<VolumeSize>('30ml');
  const [quantity, setQuantity] = useState<number>(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [customGalleryUrl, setCustomGalleryUrl] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    if (fragrance) {
      const initialVol =
        getFirstOrderableSize(fragrance) || getVisibleSizes(fragrance)[0] || '30ml';
      setSelectedVol(initialVol);
      setQuantity(1);
      setAddedNotice(false);
      setCustomGalleryUrl(null);
      setHeroImgFailed(false);
    }
  }, [fragrance?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!fragrance) return null;

  const zCode = fragrance.editionNumber || fragrance.batch;
  const editionHeading = /^edition\b/i.test(zCode.trim())
    ? zCode.trim()
    : `Edition ${zCode.trim()}`;
  const rawPerfumeName = (fragrance.name || fragrance.inspiredBy || '').trim();
  const inspiredSubtitle = /^inspired\s+by\b/i.test(rawPerfumeName)
    ? rawPerfumeName
    : `Inspired by ${rawPerfumeName}`;
  const visibleSizes = getVisibleSizes(fragrance);
  const selectedAvailability = getSizeAvailability(fragrance, selectedVol);
  const canOrderSelected = isSizeOrderable(fragrance, selectedVol);
  const unitPrice = fragrance.prices[selectedVol] ?? 0;
  const compareUnitPrice = getEffectiveCompareAtPrice(fragrance, selectedVol);
  const itemTotal = unitPrice * quantity;
  const compareItemTotal = compareUnitPrice !== null ? compareUnitPrice * quantity : null;

  const formatSource =
    bottleFormats && bottleFormats.length > 0 ? bottleFormats : DEFAULT_BOTTLE_FORMATS;

  const getImageForVolume = (vol: VolumeSize): string => {
    const explicit = fragrance.imagesByVolume?.[vol]?.trim();
    if (explicit) return resolveAssetUrl(explicit);
    const formatImg = formatSource.find((b) => b.id === vol)?.bottleImage?.trim();
    if (formatImg) return resolveAssetUrl(formatImg);
    if (vol === '10ml') return resolveAssetUrl('/images/bottle_10ml_pocket.jpg');
    if (vol === '50ml') return resolveAssetUrl('/images/bottle_50ml_grand.jpg');
    return resolveAssetUrl(fragrance.image || '/images/bottle_30ml_signature.jpg');
  };

  const handleSelectVolume = (vol: VolumeSize) => {
    setSelectedVol(vol);
    setCustomGalleryUrl(null);
    setHeroImgFailed(false);
  };

  const sizeThumbnails: { vol: VolumeSize; url: string; label: string }[] = visibleSizes.map(
    (vol) => ({
      vol,
      url: getImageForVolume(vol),
      label: vol.replace('ml', ' ml')
    })
  );

  const sizeUrlSet = new Set(sizeThumbnails.map((t) => t.url));
  const extraGalleryUrls = (fragrance.galleryImages || [])
    .map((u) => resolveAssetUrl(u))
    .filter((u) => u !== '' && !sizeUrlSet.has(u));

  const selectedSizeImage = getImageForVolume(selectedVol);
  const heroImage = heroImgFailed
    ? resolveAssetUrl('/images/bottle_30ml_signature.jpg')
    : customGalleryUrl || selectedSizeImage;

  const activeOccasionTitles = occasions
    .filter(
      (o) =>
        o.isActive &&
        (o.productIds?.includes(fragrance.id) || fragrance.occasionIds?.includes(o.id))
    )
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map((o) => o.title);

  const handleAdd = () => {
    if (!canOrderSelected) return;
    onAddToCart(fragrance, selectedVol, quantity);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2200);
  };

  const handleWhatsAppOrder = () => {
    if (!canOrderSelected) return;
    const url = buildSingleOrderWhatsAppUrl({
      zCode,
      brand: fragrance.brand,
      editionName: fragrance.name,
      gender: fragrance.gender,
      volume: selectedVol,
      quantity,
      price: unitPrice,
      storeSettings
    });
    launchWhatsAppUrl(url);
  };

  const parallelEditions = allFragrances
    .filter((f) => f.id !== fragrance.id && !f.isInactive)
    .slice(0, 4);

  const colomboFee = storeSettings?.colomboFeeLKR ?? 350;
  const colomboSuburbsFee = storeSettings?.colomboSuburbsFeeLKR ?? 425;
  const outstationFee = storeSettings?.islandwideFeeLKR ?? 500;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={`${zCode} — ${fragrance.name}`}
      className="fixed inset-0 z-50 bg-[#0B0B0C]/80 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-[#FFFFFF] text-[#0B0B0C] rounded-2xl border border-[#D8D8D6] shadow-2xl flex flex-col overflow-hidden my-auto text-left">
        {/* Top Header Bar */}
        <div className="sticky top-0 z-20 shrink-0 bg-[#F8F8F7] text-[#0B0B0C] border-b border-[#D8D8D6] px-5 sm:px-7 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3 min-w-0">
            <span className="font-cinzel text-sm font-bold text-[#9A742B] tracking-[0.16em] whitespace-nowrap">
              {editionHeading}
            </span>
            <span className="text-[#D8D8D6]">•</span>
            <span className="font-sans-clean text-[11px] text-[#5C5F66] tracking-[0.06em] truncate">
              {inspiredSubtitle}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close fragrance detail"
            className="p-2 rounded-lg bg-[#FFFFFF] border border-[#D8D8D6] text-[#0B0B0C] hover:border-[#C5A059] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT PANEL (6 Cols): Soft White Photography Stage */}
            <div className="lg:col-span-6 bg-[#F8F8F7] text-[#0B0B0C] p-5 sm:p-7 space-y-5 border-b lg:border-b-0 lg:border-r border-[#D8D8D6]">
              {/* Visually Dominant Product Photography */}
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#FFFFFF] border border-[#D8D8D6]">
                  <img
                    src={heroImage}
                    alt={`${zCode} ${selectedVol.replace('ml', ' ml')} — ${fragrance.name}`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                  {!customGalleryUrl && (
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-[#0B0B0C]/80 text-[#FFFFFF] font-sans-clean text-[10px] font-semibold uppercase tracking-[0.16em]">
                      {selectedVol.replace('ml', ' ml')} Bottle
                    </span>
                  )}
                </div>

                {(sizeThumbnails.length > 0 || extraGalleryUrls.length > 0) && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {sizeThumbnails.map((item) => {
                      const isSizeActive = !customGalleryUrl && selectedVol === item.vol;
                      return (
                        <button
                          key={item.vol}
                          type="button"
                          onClick={() => handleSelectVolume(item.vol)}
                          aria-label={`View ${item.label} bottle`}
                          className={`relative w-16 h-14 rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer ${
                            isSizeActive
                              ? 'border-2 border-[#C5A059] opacity-100'
                              : 'border-[#D8D8D6] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={item.url}
                            alt={`${fragrance.name} ${item.label}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span
                            className={`absolute inset-x-0 bottom-0 text-[9px] font-sans-clean font-semibold uppercase tracking-wider text-center py-0.5 ${
                              isSizeActive
                                ? 'bg-[#C5A059] text-[#0B0B0C]'
                                : 'bg-[#0B0B0C]/75 text-[#FFFFFF]'
                            }`}
                          >
                            {item.label}
                          </span>
                        </button>
                      );
                    })}

                    {extraGalleryUrls.map((imgUrl, idx) => {
                      const isActive = customGalleryUrl === imgUrl;
                      return (
                        <button
                          key={`extra-${idx}`}
                          type="button"
                          onClick={() => {
                            setCustomGalleryUrl(imgUrl);
                            setHeroImgFailed(false);
                          }}
                          aria-label={`View gallery photo ${idx + 1}`}
                          className={`w-16 h-14 rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer ${
                            isActive
                              ? 'border-2 border-[#C5A059] opacity-100'
                              : 'border-[#D8D8D6] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`${fragrance.name} view ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-1.5 text-xs text-[#5C5F66]">
                <div className="flex justify-between">
                  <span>Concentration</span>
                  <span className="text-[#0B0B0C] font-medium">
                    {fragrance.concentration || 'Extrait de Parfum'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Formulation</span>
                  <span className="text-[#0B0B0C] font-medium pt-0 pb-0 pr-0 pl-[90px] sm:pl-0">
                    Perfume oils imported from Germany
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Expected Longevity</span>
                  <span className="text-[#9A742B] font-semibold">8+ hours</span>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL (6 Cols): Crisp White Details, Note Pyramid & Order Actions */}
            <div className="lg:col-span-6 bg-[#FFFFFF] text-[#0B0B0C] p-5 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] font-sans-clean uppercase tracking-[0.14em] text-[#5C5F66]">
                  <div className="flex items-center gap-2">
                    <span className="text-[#9A742B] font-semibold">{zCode}</span>
                    {fragrance.isBestSeller && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0B0B0C] font-semibold">Bestseller</span>
                      </>
                    )}
                  </div>
                  <span>Gender: {fragrance.gender || 'Unisex'}</span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-cinzel text-3xl sm:text-4xl font-semibold text-[#0B0B0C] tracking-tight leading-tight">
                    {editionHeading}
                  </h2>
                  <p className="font-sans-clean text-sm sm:text-base font-medium text-[#5C5F66] leading-snug">
                    {inspiredSubtitle}
                  </p>
                </div>

                {activeOccasionTitles.length > 0 && (
                  <p className="font-sans-clean text-xs text-[#5C5F66]">
                    <span className="uppercase tracking-[0.14em] text-[#9A742B] font-semibold">
                      Occasions:{' '}
                    </span>
                    {activeOccasionTitles.join(' · ')}
                  </p>
                )}

                <p className="font-garamond italic text-base sm:text-lg text-[#0B0B0C]/85 leading-relaxed pt-2 border-t border-[#D8D8D6]">
                  {fragrance.description}
                </p>

                {/* Interactive Fragrance Note Pyramid */}
                <FragranceNotePyramid notes={fragrance.notes} />

                {/* Visible Size Rates Summary with Stock Status */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-[11px] font-sans-clean text-[#5C5F66]">
                    <span className="uppercase tracking-[0.14em]">Select Bottle Size</span>
                    <span className="font-semibold text-[#0B0B0C]">
                      Status: {getSizeStatusLabel(selectedAvailability.status)}
                    </span>
                  </div>

                  {visibleSizes.length === 0 ? (
                    <div className="p-3 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] text-xs text-[#5C5F66] text-center">
                      No bottle sizes are currently available for this edition.
                    </div>
                  ) : (
                    <div
                      className={`grid gap-2 ${
                        visibleSizes.length === 1
                          ? 'grid-cols-1'
                          : visibleSizes.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-3'
                      }`}
                    >
                      {visibleSizes.map((vol) => {
                        const active = selectedVol === vol;
                        const av = getSizeAvailability(fragrance, vol);
                        const orderable = isSizeOrderable(fragrance, vol);
                        return (
                          <button
                            key={vol}
                            type="button"
                            onClick={() => handleSelectVolume(vol)}
                            className={`p-3 rounded-xl text-center transition-all cursor-pointer ${
                              active
                                ? 'bg-[#F8F8F7] text-[#9A742B] border-2 border-[#C5A059] shadow-xs'
                                : orderable
                                ? 'bg-[#FFFFFF] text-[#0B0B0C] border border-[#D8D8D6] hover:border-[#0B0B0C]'
                                : 'bg-[#F8F8F7] text-[#5C5F66] border border-[#D8D8D6]'
                            }`}
                          >
                            <span
                              className={`block font-sans-clean text-[11px] uppercase tracking-wider ${
                                active ? 'text-[#9A742B] font-semibold' : 'text-[#5C5F66]'
                              }`}
                            >
                              {vol.replace('ml', ' ml')}
                            </span>
                            {(() => {
                              const volCompare = getEffectiveCompareAtPrice(fragrance, vol);
                              return volCompare !== null ? (
                                <span className="block font-cinzel text-[11px] text-[#5C5F66] line-through tabular-nums mt-0.5">
                                  {formatLKR(volCompare)}
                                </span>
                              ) : null;
                            })()}
                            <span
                              className={`block font-cinzel text-sm font-bold tabular-nums mt-0.5 ${
                                active ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                              }`}
                            >
                              {formatLKR(fragrance.prices[vol])}
                            </span>
                            {av.status !== 'in_stock' && (
                              <span className="block font-sans-clean text-[9px] uppercase tracking-wider mt-0.5 text-[#9A742B]">
                                {getSizeStatusLabel(av.status)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Quantity & Total Block */}
              <div className="p-5 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="font-sans-clean text-[11px] uppercase tracking-[0.14em] text-[#5C5F66] block">
                      Quantity
                    </span>
                    <div className="inline-flex items-center rounded-lg border border-[#D8D8D6] bg-[#FFFFFF]">
                      <button
                        type="button"
                        disabled={!canOrderSelected}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="p-2 text-[#0B0B0C] hover:text-[#9A742B] disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-4 font-sans-clean text-xs font-semibold tabular-nums text-[#0B0B0C]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={!canOrderSelected}
                        onClick={() => setQuantity((q) => q + 1)}
                        aria-label="Increase quantity"
                        className="p-2 text-[#0B0B0C] hover:text-[#9A742B] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-sans-clean text-[11px] uppercase tracking-[0.14em] text-[#5C5F66] block">
                      Item Total ({selectedVol.replace('ml', ' ml')})
                    </span>
                    <div className="flex items-baseline justify-end gap-2.5 flex-wrap">
                      {compareItemTotal !== null && (
                        <span className="font-cinzel text-base sm:text-lg font-medium text-[#5C5F66] line-through tabular-nums">
                          {formatLKR(compareItemTotal)}
                        </span>
                      )}
                      <span className="font-cinzel text-2xl sm:text-3xl font-bold text-[#0B0B0C] tabular-nums">
                        {formatLKR(itemTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Purchase Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!canOrderSelected}
                    onClick={handleAdd}
                    className={`w-full py-3.5 px-4 rounded-xl font-sans-clean font-medium text-xs uppercase tracking-[0.16em] flex items-center justify-center space-x-2 transition-colors border ${
                      canOrderSelected
                        ? 'bg-[#0B0B0C] hover:bg-[#17171A] border-[#0B0B0C] hover:border-[#C5A059] text-[#FFFFFF] cursor-pointer'
                        : 'bg-[#FFFFFF] text-[#5C5F66] border-[#D8D8D6] cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-[#FFFFFF]" />
                    <span>
                      {canOrderSelected
                        ? 'Add to Order'
                        : getSizeStatusLabel(selectedAvailability.status)}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!canOrderSelected}
                    onClick={handleWhatsAppOrder}
                    className={`w-full py-3.5 px-4 rounded-xl font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center space-x-2 transition-colors border ${
                      canOrderSelected
                        ? 'bg-[#FFFFFF] hover:bg-[#0B0B0C] text-[#0B0B0C] hover:text-[#FFFFFF] border-[#0B0B0C] hover:border-[#C5A059] cursor-pointer'
                        : 'bg-[#FFFFFF] text-[#5C5F66] border-[#D8D8D6] cursor-not-allowed'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Continue Order on WhatsApp</span>
                  </button>
                </div>

                {addedNotice && (
                  <div className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#C5A059] text-xs text-[#0B0B0C] flex items-center justify-center space-x-2 font-medium">
                    <Check className="w-4 h-4 text-[#9A742B]" />
                    <span>
                      Added {zCode} ({selectedVol.replace('ml', ' ml')} × {quantity}) to your order bag.
                    </span>
                  </div>
                )}

                <p className="font-sans-clean text-[11px] text-[#5C5F66] text-center">
                  Delivery: Colombo 1–15 {formatLKR(colomboFee)} • Colombo Suburbs{' '}
                  {formatLKR(colomboSuburbsFee)} • Outstation {formatLKR(outstationFee)}
                </p>
              </div>
            </div>
          </div>

          {/* Customer Ratings & Moderated Reviews */}
          <CustomerReviewsSection
            productId={fragrance.id}
            productName={`${zCode} — ${fragrance.name}`}
            reviews={reviews}
          />

          {/* Explore Other Z Editions Strip */}
          {parallelEditions.length > 0 && (
            <div className="bg-[#F8F8F7] border-t border-[#D8D8D6] px-5 sm:px-8 py-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-sans-clean text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C5F66]">
                  More From the Z Collection
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {parallelEditions.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectFragrance(f)}
                    className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#D8D8D6] hover:border-[#C5A059] text-left transition-colors cursor-pointer space-y-1"
                  >
                    <span className="font-cinzel text-sm font-semibold text-[#0B0B0C] block">
                      Edition {f.editionNumber || f.batch}
                    </span>
                    <span className="font-sans-clean text-[11px] text-[#5C5F66] block truncate">
                      Inspired by {f.name}
                    </span>
                    {(() => {
                      const lowest = getLowestVisiblePricing(f);
                      return (
                        <span className="font-sans-clean text-[10px] font-semibold text-[#9A742B] uppercase tracking-wider block tabular-nums">
                          {f.gender} • From{' '}
                          {lowest.compareAt !== null && (
                            <span className="line-through text-[#5C5F66] mr-1">
                              {formatLKR(lowest.compareAt)}
                            </span>
                          )}
                          {formatLKR(lowest.price)}
                        </span>
                      );
                    })()}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
