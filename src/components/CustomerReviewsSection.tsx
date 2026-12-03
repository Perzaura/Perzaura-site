import React, { useState } from 'react';
import { CustomerReview, ProductRatingSummary } from '../types';
import { submitCustomerReview } from '../services/supabaseService';
import { Star, Check, MessageSquarePlus, ShieldCheck } from 'lucide-react';

interface CustomerReviewsSectionProps {
  productId: string;
  productName: string;
  reviews: CustomerReview[];
}

export function computeProductRatingSummary(
  reviews: CustomerReview[],
  productId: string
): ProductRatingSummary {
  const approved = reviews.filter(
    (r) => r.productId === productId && r.status === 'approved'
  );
  if (approved.length === 0) {
    return { count: 0, overallAvg: 0 };
  }
  const n = approved.length;
  const overallSum = approved.reduce((acc, r) => acc + (r.overallRating || 0), 0);
  return {
    count: n,
    overallAvg: Math.round((overallSum / n) * 10) / 10
  };
}

const StarRow: React.FC<{ value: number; size?: 'sm' | 'md' }> = ({
  value,
  size = 'sm'
}) => {
  const iconCls = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  return (
    <div className="inline-flex items-center space-x-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${iconCls} ${
            n <= Math.round(value)
              ? 'text-[#C5A059] fill-[#C5A059]'
              : 'text-[#D8D8D6] fill-transparent'
          }`}
        />
      ))}
    </div>
  );
};

const StarInput: React.FC<{
  label: string;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F8F7] border border-[#D8D8D6]">
    <span className="font-sans-clean text-xs font-medium text-[#0B0B0C]">
      {label} <span className="text-[#9A742B]">*</span>
    </span>
    <div className="flex items-center space-x-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`Rate ${label} ${n} out of 5`}
          className="p-0.5 cursor-pointer transition-transform hover:scale-110"
        >
          <Star
            className={`w-4 h-4 ${
              n <= value
                ? 'text-[#C5A059] fill-[#C5A059]'
                : 'text-[#D8D8D6] hover:text-[#C5A059]'
            }`}
          />
        </button>
      ))}
      <span className="font-sans-clean text-[11px] font-semibold text-[#5C5F66] tabular-nums ml-1.5 min-w-[20px] text-right">
        {value > 0 ? `${value}/5` : '—'}
      </span>
    </div>
  </div>
);

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  productId,
  productName,
  reviews
}) => {
  const productReviews = reviews.filter(
    (r) => r.productId === productId && r.status === 'approved'
  );
  const summary = computeProductRatingSummary(reviews, productId);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [overallRating, setOverallRating] = useState(0);
  const [comment, setComment] = useState('');
  const [verifiedPurchaseClaim, setVerifiedPurchaseClaim] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (displayName.trim().length < 2) {
      setErrorMsg('Please enter your display name (at least 2 characters).');
      return;
    }
    if (overallRating < 1) {
      setErrorMsg('Please select an overall rating (1 to 5 stars).');
      return;
    }
    if (!consentGiven) {
      setErrorMsg('Please confirm publication consent to submit your review.');
      return;
    }

    setSubmitting(true);
    try {
      await submitCustomerReview({
        productId,
        displayName: displayName.trim(),
        contactEmail: contactEmail.trim() || undefined,
        overallRating,
        comment: comment.trim(),
        verifiedPurchaseClaim,
        consentGiven,
        honeypot
      });

      setDisplayName('');
      setContactEmail('');
      setOverallRating(0);
      setComment('');
      setVerifiedPurchaseClaim(false);
      setConsentGiven(false);
      setIsFormOpen(false);
      setSubmittedNotice(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit review right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F8F7] border-t border-[#D8D8D6] px-5 sm:px-8 py-7 space-y-6 text-left">
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#D8D8D6] pb-5">
        <div className="space-y-1">
          <span className="font-sans-clean text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9A742B] block">
            Customer Experience
          </span>
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-cinzel text-xl sm:text-2xl font-semibold text-[#0B0B0C]">
              {productName} Reviews
            </h3>
            {summary.count > 0 && (
              <div className="flex items-center space-x-2">
                <StarRow value={summary.overallAvg} size="md" />
                <span className="font-cinzel text-sm font-bold text-[#9A742B] tabular-nums">
                  {summary.overallAvg.toFixed(1)}
                </span>
                <span className="font-sans-clean text-xs text-[#5C5F66] tabular-nums">
                  ({summary.count} {summary.count === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsFormOpen((o) => !o);
            setSubmittedNotice(false);
            setErrorMsg('');
          }}
          className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F8F8F7] border border-[#D8D8D6] hover:border-[#C5A059] text-[#0B0B0C] font-sans-clean font-medium text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4 text-[#9A742B]" />
          <span>{isFormOpen ? 'Cancel Review' : 'Write a Review'}</span>
        </button>
      </div>

      {/* Confirmation Notice after Pending Submission */}
      {submittedNotice && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#FFFFFF] border border-[#C5A059] flex items-start space-x-3 text-xs text-[#0B0B0C]"
        >
          <Check className="w-4 h-4 text-[#9A742B] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Thank you. Your review has been submitted and is awaiting approval.
            </p>
            <p className="text-[#5C5F66]">
              Moderated submissions appear publicly once reviewed by the PERZAURA team.
            </p>
          </div>
        </div>
      )}

      {/* Submission Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-4"
        >
          <div className="space-y-1">
            <h4 className="font-cinzel text-base font-semibold text-[#0B0B0C]">
              Share Your Experience
            </h4>
            <p className="font-sans-clean text-xs text-[#5C5F66]">
              Select your overall star rating and add an optional written comment.
            </p>
          </div>

          {/* Honeypot field */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-sans-clean text-[11px] uppercase tracking-wider text-[#5C5F66] block">
                Display Name <span className="text-[#9A742B]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={60}
                placeholder="e.g. Kasun R."
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-sans-clean text-[11px] uppercase tracking-wider text-[#5C5F66] block">
                Email (Optional • Private Only)
              </label>
              <input
                type="email"
                maxLength={160}
                placeholder="Never displayed publicly"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <StarInput label="Overall Rating" value={overallRating} onChange={setOverallRating} />
          </div>

          <div className="space-y-1">
            <label className="font-sans-clean text-[11px] uppercase tracking-wider text-[#5C5F66] block">
              Your Review (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              placeholder="Share how this fragrance wore in Sri Lankan weather, office AC, or evening occasions..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
            />
          </div>

          <div className="space-y-2 text-xs text-[#5C5F66]">
            <label className="flex items-start space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedPurchaseClaim}
                onChange={(e) => setVerifiedPurchaseClaim(e.target.checked)}
                className="mt-0.5 accent-[#0B0B0C]"
              />
              <span>I purchased or wore an authentic PERZAURA bottle of this edition.</span>
            </label>

            <label className="flex items-start space-x-2 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 accent-[#0B0B0C]"
              />
              <span>
                I consent to publishing my display name, rating, and comment publicly after moderation.{' '}
                <span className="text-[#9A742B]">*</span>
              </span>
            </label>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-[#9A742B] font-medium">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-medium text-xs uppercase tracking-[0.16em] disabled:opacity-50 cursor-pointer transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Review for Approval'}
            </button>
          </div>
        </form>
      )}

      {/* Approved Review Cards or Honest Empty State */}
      {productReviews.length === 0 ? (
        <div className="p-6 rounded-xl bg-[#FFFFFF] border border-[#D8D8D6] text-center">
          <p className="font-garamond italic text-base text-[#5C5F66]">
            No reviews yet. Be the first to share your experience.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {productReviews.map((rev) => (
            <div
              key={rev.id}
              className="p-5 rounded-xl bg-[#FFFFFF] border border-[#D8D8D6] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-cinzel text-sm font-semibold text-[#0B0B0C]">
                      {rev.displayName}
                    </span>
                    {rev.verifiedPurchaseClaim && (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-sans-clean text-[#9A742B] uppercase tracking-wider font-semibold">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Buyer</span>
                      </span>
                    )}
                  </div>
                  <span className="font-sans-clean text-[10px] text-[#5C5F66] block">
                    {new Date(rev.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                <StarRow value={rev.overallRating} />
              </div>

              {rev.comment && (
                <p className="font-garamond italic text-base text-[#0B0B0C] leading-relaxed">
                  “{rev.comment}”
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
