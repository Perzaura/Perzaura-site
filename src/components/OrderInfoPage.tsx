import React from 'react';
import { Truck, CreditCard, ShieldCheck, MessageCircle, Clock } from 'lucide-react';
import { StoreSettings } from '../types';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY, formatLKR, getCodLimit } from '../utils/whatsapp';

interface OrderInfoPageProps {
  storeSettings?: StoreSettings;
}

export const OrderInfoPage: React.FC<OrderInfoPageProps> = ({ storeSettings }) => {
  const whatsappNumber = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  const whatsappDisplay = storeSettings?.whatsappDisplay || WHATSAPP_DISPLAY;
  const colomboFee = storeSettings?.colomboFeeLKR ?? 350;
  const colomboTimeline = storeSettings?.colomboTimeline || '1–2 working days';
  const colomboSuburbsFee = storeSettings?.colomboSuburbsFeeLKR ?? 425;
  const colomboSuburbsTimeline = storeSettings?.colomboSuburbsTimeline || colomboTimeline;
  const outstationFee = storeSettings?.islandwideFeeLKR ?? 500;
  const outstationTimeline = storeSettings?.islandwideTimeline || '2–4 working days';
  const codLimit = getCodLimit(storeSettings);
  const careHours = storeSettings?.careHoursLabel || 'Available 24/7';
  const responseSla = storeSettings?.responseSlaLabel || 'Aim to respond within 30 minutes';
  const exchangeFull =
    storeSettings?.exchangePolicyFull ||
    'Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days of delivery. Damaged or incorrect items reported promptly upon delivery are eligible for assistance or replacement through PERZAURA client care.';

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    'Hello PERZAURA, I have a question regarding delivery, payment, or my order.'
  )}`;

  return (
    <div className="bg-[#0B0B0C] text-[#F8F8F7]">
      {/* Header Band (Black) */}
      <section className="pt-32 pb-14 px-4 sm:px-6 lg:px-8 border-b border-[#26272B] text-left">
        <div className="max-w-5xl mx-auto space-y-3">
          <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#C5A059] block">
            Client Care &amp; Logistics
          </span>
          <h1 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#FFFFFF]">
            Order Information
          </h1>
          <p className="font-garamond italic text-lg sm:text-xl text-[#A8AAB0] max-w-2xl">
            Clear Sri Lanka delivery timelines, payment guidelines, WhatsApp confirmation workflow, and unopened exchange policy.
          </p>
        </div>
      </section>

      {/* Main Details (Soft White) */}
      <section className="bg-[#F8F8F7] text-[#0B0B0C] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6] text-left">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Delivery Areas & Fees */}
            <div className="p-7 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-4">
              <div className="flex items-center space-x-2.5 text-[#9A742B]">
                <Truck className="w-5 h-5" />
                <h2 className="font-cinzel text-xl font-semibold text-[#0B0B0C]">
                  Delivery Areas &amp; Fees
                </h2>
              </div>

              <div className="space-y-3 text-sm text-[#5C5F66]">
                <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] flex items-center justify-between">
                  <div>
                    <strong className="block font-cinzel text-sm text-[#0B0B0C]">
                      Colombo 1–15
                    </strong>
                    <span className="text-xs">{colomboTimeline}</span>
                  </div>
                  <span className="font-cinzel text-lg font-bold text-[#9A742B] tabular-nums">
                    {formatLKR(colomboFee)}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] flex items-center justify-between">
                  <div>
                    <strong className="block font-cinzel text-sm text-[#0B0B0C]">
                      Colombo Suburbs
                    </strong>
                    <span className="text-xs">{colomboSuburbsTimeline}</span>
                  </div>
                  <span className="font-cinzel text-lg font-bold text-[#9A742B] tabular-nums">
                    {formatLKR(colomboSuburbsFee)}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] flex items-center justify-between">
                  <div>
                    <strong className="block font-cinzel text-sm text-[#0B0B0C]">
                      Outstation
                    </strong>
                    <span className="text-xs">{outstationTimeline}</span>
                  </div>
                  <span className="font-cinzel text-lg font-bold text-[#9A742B] tabular-nums">
                    {formatLKR(outstationFee)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="p-7 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-4">
              <div className="flex items-center space-x-2.5 text-[#9A742B]">
                <CreditCard className="w-5 h-5" />
                <h2 className="font-cinzel text-xl font-semibold text-[#0B0B0C]">
                  Payment Options
                </h2>
              </div>

              <div className="space-y-3 text-xs sm:text-sm text-[#5C5F66] leading-relaxed">
                <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] space-y-1">
                  <strong className="block font-cinzel text-sm text-[#0B0B0C]">
                    Bank Transfer
                  </strong>
                  <p>
                    Available for all Z Collection orders. Account details are shared directly by PERZAURA client care once your WhatsApp order is confirmed.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] space-y-1">
                  <strong className="block font-cinzel text-sm text-[#0B0B0C]">
                    Cash on Delivery
                  </strong>
                  <p>
                    Cash on Delivery is available for orders up to{' '}
                    <strong className="text-[#0B0B0C]">{formatLKR(codLimit)}</strong>. Orders above{' '}
                    {formatLKR(codLimit)} require Bank Transfer.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Step Order Confirmation & Tracking */}
          <div className="p-7 sm:p-8 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D8D8D6] pb-4">
              <h2 className="font-cinzel text-xl font-semibold text-[#0B0B0C]">
                Order Confirmation &amp; Tracking
              </h2>
              <div className="flex items-center space-x-2 text-xs text-[#5C5F66]">
                <Clock className="w-4 h-4 text-[#9A742B]" />
                <span>
                  {careHours} • {responseSla}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm text-[#5C5F66]">
              <div className="space-y-1.5">
                <span className="font-cinzel text-lg font-bold text-[#9A742B] block">01 — Select</span>
                <p>Choose your fragrance edition, bottle size (10 ml, 30 ml, or 50 ml), and quantity in your bag.</p>
              </div>
              <div className="space-y-1.5">
                <span className="font-cinzel text-lg font-bold text-[#9A742B] block">02 — Confirm</span>
                <p>Send the prepared summary to WhatsApp ({whatsappDisplay}). We confirm stock availability and payment details.</p>
              </div>
              <div className="space-y-1.5">
                <span className="font-cinzel text-lg font-bold text-[#9A742B] block">03 — Receive</span>
                <p>Once dispatched, courier tracking details are shared directly in your WhatsApp thread.</p>
              </div>
            </div>
          </div>

          {/* Exchange & Return Policy */}
          <div className="p-7 sm:p-8 rounded-2xl bg-[#121214] text-[#F8F8F7] border border-[#26272B] space-y-4">
            <div className="flex items-center space-x-2.5 text-[#FFFFFF]">
              <ShieldCheck className="w-5 h-5 text-[#C5A059]" />
              <h2 className="font-cinzel text-xl font-semibold text-[#FFFFFF]">
                Exchange &amp; Return Policy
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-[#A8AAB0] leading-relaxed">{exchangeFull}</p>

            <div className="pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#C5A059] shrink-0" />
                <span>Continue Order on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
