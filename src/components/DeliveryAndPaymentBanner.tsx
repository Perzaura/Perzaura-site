import React from 'react';
import { Truck, CreditCard, ShieldCheck, ArrowRight } from 'lucide-react';
import { StoreSettings } from '../types';
import { formatLKR, getCodLimit } from '../utils/whatsapp';

interface DeliveryAndPaymentBannerProps {
  onOpenOrderInfo?: () => void;
  storeSettings?: StoreSettings;
}

export const DeliveryAndPaymentBanner: React.FC<DeliveryAndPaymentBannerProps> = ({
  onOpenOrderInfo,
  storeSettings
}) => {
  const colomboFee = storeSettings?.colomboFeeLKR ?? 350;
  const colomboTimeline = storeSettings?.colomboTimeline || '1–2 working days';
  const colomboSuburbsFee = storeSettings?.colomboSuburbsFeeLKR ?? 425;
  const colomboSuburbsTimeline = storeSettings?.colomboSuburbsTimeline || colomboTimeline;
  const outstationFee = storeSettings?.islandwideFeeLKR ?? 500;
  const outstationTimeline = storeSettings?.islandwideTimeline || '2–4 working days';
  const codLimit = getCodLimit(storeSettings);
  const exchangeSummary =
    storeSettings?.exchangePolicySummary ||
    'Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days.';

  return (
    <section
      aria-label="Delivery and Policy Summary"
      className="bg-[#121214] text-[#F8F8F7] py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-[#26272B] text-left"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Delivery Summary */}
          <div className="p-6 rounded-2xl bg-[#0B0B0C] border border-[#26272B] space-y-3">
            <div className="flex items-center space-x-2.5 text-[#FFFFFF]">
              <Truck className="w-4 h-4 text-[#C5A059]" />
              <h3 className="font-cinzel text-sm font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]">
                Delivery Across Sri Lanka
              </h3>
            </div>
            <ul className="space-y-2 text-xs text-[#A8AAB0]">
              <li className="flex items-center justify-between border-b border-[#26272B] pb-2">
                <span>Colombo 1–15 ({colomboTimeline})</span>
                <span className="font-semibold text-[#FFFFFF] tabular-nums">
                  {formatLKR(colomboFee)}
                </span>
              </li>
              <li className="flex items-center justify-between border-b border-[#26272B] pb-2">
                <span>Colombo Suburbs ({colomboSuburbsTimeline})</span>
                <span className="font-semibold text-[#FFFFFF] tabular-nums">
                  {formatLKR(colomboSuburbsFee)}
                </span>
              </li>
              <li className="flex items-center justify-between pt-0.5">
                <span>Outstation ({outstationTimeline})</span>
                <span className="font-semibold text-[#FFFFFF] tabular-nums">
                  {formatLKR(outstationFee)}
                </span>
              </li>
            </ul>
          </div>

          {/* Payment Summary */}
          <div className="p-6 rounded-2xl bg-[#0B0B0C] border border-[#26272B] space-y-3">
            <div className="flex items-center space-x-2.5 text-[#FFFFFF]">
              <CreditCard className="w-4 h-4 text-[#C5A059]" />
              <h3 className="font-cinzel text-sm font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]">
                Payment Options
              </h3>
            </div>
            <ul className="space-y-2 text-xs text-[#A8AAB0]">
              <li className="border-b border-[#26272B] pb-2">
                <strong className="text-[#FFFFFF] font-medium">Bank Transfer</strong> — Available for all orders; details shared upon WhatsApp confirmation.
              </li>
              <li className="pt-0.5">
                <strong className="text-[#FFFFFF] font-medium">Cash on Delivery</strong> — Available for orders up to{' '}
                <strong className="text-[#FFFFFF]">{formatLKR(codLimit)}</strong>.
              </li>
            </ul>
          </div>

          {/* Policy Summary */}
          <div className="p-6 rounded-2xl bg-[#0B0B0C] border border-[#26272B] space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center space-x-2.5 text-[#FFFFFF]">
                <ShieldCheck className="w-4 h-4 text-[#C5A059]" />
                <h3 className="font-cinzel text-sm font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]">
                  Exchange &amp; Care
                </h3>
              </div>
              <p className="text-xs text-[#A8AAB0] leading-relaxed">{exchangeSummary}</p>
            </div>

            {onOpenOrderInfo && (
              <button
                type="button"
                onClick={onOpenOrderInfo}
                className="inline-flex items-center space-x-1.5 text-[11px] font-sans-clean font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:text-[#C5A059] transition-colors cursor-pointer pt-2"
              >
                <span>Full Delivery &amp; Policy Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
