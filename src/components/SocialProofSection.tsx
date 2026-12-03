import React from 'react';
import { Star, Flame, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { HomepageConfig } from '../types';

interface SocialProofSectionProps {
  homepageConfig?: HomepageConfig;
  onOpenReviewModal?: () => void;
}

export const SocialProofSection: React.FC<SocialProofSectionProps> = ({
  homepageConfig,
  onOpenReviewModal
}) => {
  const defaultTestimonials = [
    {
      id: 't1',
      author: 'Kavinda R.',
      city: 'Colombo 07',
      quote: 'Ordered Edition 01 on WhatsApp at 10 AM, arrived in Colombo next day. Scent projection is insane.',
      rating: 5,
      date: 'Recent',
      isApproved: true
    },
    {
      id: 't2',
      author: 'Nipuni K.',
      city: 'Kandy',
      quote: 'The packaging looks like something from a high-end Dubai boutique. Best 6,500 LKR I have spent on fragrance.',
      rating: 5,
      date: 'Recent',
      isApproved: true
    },
    {
      id: 't3',
      author: 'Akash D.',
      city: 'Galle',
      quote: 'Edition 07 got me 4 compliments on my first night out. The honesty framework is super refreshing.',
      rating: 5,
      date: 'Recent',
      isApproved: true
    }
  ];

  const testimonials = homepageConfig?.testimonials && homepageConfig.testimonials.length > 0
    ? homepageConfig.testimonials
    : defaultTestimonials;

  const dropRecordText = homepageConfig?.dropRecordText || 'DROP 02 RECORD: SOLD OUT IN 15 MINUTES';
  const socialProofTitle = homepageConfig?.socialProofTitle || 'Proven Presence across Sri Lanka';
  const activeBuyers = homepageConfig?.activeBuyersCount || '650+';
  const ordersFulfilled = homepageConfig?.ordersFulfilledCount || '1,800+';
  const customerReviewsMetric = homepageConfig?.customerReviewsMetric || '4.9/5 (450+ Reviews)';

  return (
    <section className="bg-[#2b2d31] py-20 px-4 sm:px-6 lg:px-8 border-b border-white/10">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* Top Header & Metrics Banner */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 bg-[#34373c]/80 p-6 sm:p-8 rounded-2xl border border-[#FFC93C]/30 backdrop-blur-xl shadow-2xl">
          <div className="space-y-2 text-center lg:text-left">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FFC93C]/20 border border-[#FFC93C]">
              <Flame className="w-3.5 h-3.5 text-[#FFC93C] fill-[#FFC93C]" />
              <span className="font-montserrat text-[10px] font-bold text-[#FFC93C] uppercase tracking-wider">
                {dropRecordText}
              </span>
            </div>
            <h2 className="font-montserrat text-2xl sm:text-3xl font-extrabold text-[#d9dadc]">
              {socialProofTitle}
            </h2>
          </div>

          {/* Counters: Active Buyers, Orders Fulfilled, Customer Reviews */}
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-center">
            <div>
              <div className="font-montserrat text-2xl sm:text-3xl font-extrabold text-[#FFC93C]">
                {activeBuyers}
              </div>
              <div className="font-sans text-[10px] sm:text-[11px] text-[#a9acb2] uppercase tracking-wider font-semibold">
                Active Buyers
              </div>
            </div>

            <div className="h-10 w-[1px] bg-white/20 hidden sm:block" />

            <div>
              <div className="font-montserrat text-2xl sm:text-3xl font-extrabold text-[#FFC93C]">
                {ordersFulfilled}
              </div>
              <div className="font-sans text-[10px] sm:text-[11px] text-[#a9acb2] uppercase tracking-wider font-semibold">
                Orders Fulfilled
              </div>
            </div>

            <div className="h-10 w-[1px] bg-white/20 hidden sm:block" />

            <div>
              <div className="font-montserrat text-2xl sm:text-3xl font-extrabold text-[#FFC93C]">
                {customerReviewsMetric}
              </div>
              <div className="font-sans text-[10px] sm:text-[11px] text-[#a9acb2] uppercase tracking-wider font-semibold">
                Customer Reviews
              </div>
            </div>
          </div>
        </div>

        {/* Testimonials Header with "Add Review" button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="font-montserrat text-xl font-extrabold text-[#d9dadc] uppercase tracking-tight">
              Verified Customer Impressions
            </h3>
            <p className="text-xs text-[#a9acb2] font-sans">
              Real feedback from perfume lovers across Colombo, Kandy, Galle and beyond.
            </p>
          </div>

          {onOpenReviewModal && (
            <button
              type="button"
              onClick={onOpenReviewModal}
              className="px-4 py-2.5 rounded-xl bg-[#FFC93C] hover:bg-[#FFC93C] text-[#2b2d31] font-mono font-bold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer shadow-lg hover:scale-105 shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Submit A Product Review</span>
            </button>
          )}
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((item, idx) => (
            <div
              key={item.id || idx}
              className="bg-[#34373c]/50 p-6 rounded-2xl border border-white/10 space-y-4 flex flex-col justify-between hover:border-[#FFC93C]/40 transition-all shadow-xl"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex space-x-1">
                    {[...Array(item.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-[#FFC93C] fill-[#FFC93C]" />
                    ))}
                  </div>
                  <span className="text-[10px] font-sans text-[#a9acb2] font-semibold flex items-center">
                    <CheckCircle2 className="w-3 h-3 text-[#25D366] mr-1" />
                    Verified Buyer
                  </span>
                </div>

                <p className="font-sans text-xs text-[#d9dadc] italic leading-relaxed">
                  "{item.quote}"
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 space-y-1">
                <div className="font-montserrat text-xs font-bold text-[#d9dadc]">
                  {item.author || item.name} <span className="text-[#a9acb2] font-normal">• {item.city || item.location}</span>
                </div>
                {item.date && (
                  <div className="font-sans text-[10px] text-[#FFC93C] font-semibold">
                    {item.date}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

