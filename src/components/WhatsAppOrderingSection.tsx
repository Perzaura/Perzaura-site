import React from 'react';
import { MessageCircle } from 'lucide-react';
import { StoreSettings } from '../types';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '../utils/whatsapp';

interface WhatsAppOrderingSectionProps {
  onOpenCart?: () => void;
  storeSettings?: StoreSettings;
}

export const WhatsAppOrderingSection: React.FC<WhatsAppOrderingSectionProps> = ({
  onOpenCart,
  storeSettings
}) => {
  const whatsappNumber = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  const whatsappDisplay = storeSettings?.whatsappDisplay || WHATSAPP_DISPLAY;
  const careHours = storeSettings?.careHoursLabel || 'Available 24/7';
  const responseSla = storeSettings?.responseSlaLabel || 'We aim to respond within 30 minutes.';

  const steps = [
    {
      num: '01',
      title: 'Select',
      description:
        'Choose your Z Collection scent, bottle size (10 ml, 30 ml, or 50 ml), and quantity in your order bag.'
    },
    {
      num: '02',
      title: 'Confirm',
      description:
        'Continue to WhatsApp with your pre-filled order summary. Our client care confirms availability and payment.'
    },
    {
      num: '03',
      title: 'Receive',
      description:
        'Dispatched via tracked islandwide courier with clear delivery updates until your package arrives.'
    }
  ];

  const directWhatsAppUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    'Hello PERZAURA, I would like assistance placing an order from the Z Collection.'
  )}`;

  return (
    <section
      aria-label="WhatsApp Ordering Process"
      className="bg-[#F8F8F7] text-[#0B0B0C] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6] text-left"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#D8D8D6] pb-8">
          <div className="space-y-2.5 max-w-2xl">
            <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#9A742B] font-semibold block">
              Personal Assisted Ordering
            </span>
            <h2 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#0B0B0C] tracking-tight">
              Three Calm Steps to Order
            </h2>
            <p className="font-garamond italic text-base sm:text-lg text-[#5C5F66] leading-relaxed">
              PERZAURA client care is {careHours.toLowerCase()}. {responseSla}
            </p>
          </div>

          <div className="text-left md:text-right">
            <span className="font-sans-clean text-[10px] uppercase tracking-[0.2em] text-[#5C5F66] block">
              Direct Concierge Line
            </span>
            <span className="font-cinzel text-lg font-bold text-[#0B0B0C] tabular-nums">
              {whatsappDisplay}
            </span>
          </div>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <div
              key={step.num}
              className="p-6 sm:p-7 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-3"
            >
              <span className="font-cinzel text-2xl font-bold text-[#9A742B] block tracking-wider">
                {step.num}
              </span>
              <h3 className="font-cinzel text-xl font-semibold text-[#0B0B0C]">
                {step.title}
              </h3>
              <p className="font-sans-clean text-xs sm:text-sm text-[#5C5F66] leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* CTA Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6 sm:p-8 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6]">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-cinzel text-lg sm:text-xl font-semibold text-[#0B0B0C]">
              Ready to finalize your selection?
            </h3>
            <p className="font-sans-clean text-xs text-[#5C5F66]">
              Review your bag with transient delivery details or speak directly with our Sri Lanka care line.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            {onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F8F8F7] border border-[#D8D8D6] hover:border-[#C5A059] text-[#0B0B0C] font-sans-clean font-medium text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Order Bag
              </button>
            )}

            <a
              href={directWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] transition-colors inline-flex items-center justify-center space-x-2 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#FFFFFF] shrink-0" />
              <span>Continue Order on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
