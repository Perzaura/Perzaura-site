import React, { useState } from 'react';
import { CustomerReview, Fragrance, ReviewStatus } from '../../types';
import {
  moderateReviewInSupabase,
  deleteReviewFromSupabase
} from '../../services/supabaseService';
import { Star, Check, EyeOff, XCircle, Trash2, MessageSquare, Mail } from 'lucide-react';

interface ReviewsModerationTabProps {
  reviews: CustomerReview[];
  fragrances: Fragrance[];
  isCloudAdmin: boolean;
  onReviewsChanged?: () => void;
}

const PAGE_SIZE = 10;

export const ReviewsModerationTab: React.FC<ReviewsModerationTabProps> = ({
  reviews,
  fragrances,
  isCloudAdmin,
  onReviewsChanged
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [editNames, setEditNames] = useState<Record<string, string>>({});
  const [editNotes, setEditNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string>('');

  const filtered = reviews.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (productFilter !== 'all' && r.productId !== productFilter) return false;
    if (ratingFilter > 0 && Math.round(r.overallRating) !== ratingFilter) return false;
    if (dateFrom) {
      if (new Date(r.createdAt).getTime() < new Date(dateFrom).getTime()) return false;
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      if (new Date(r.createdAt).getTime() > end.getTime()) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleModerate = async (rev: CustomerReview, status: ReviewStatus) => {
    if (!isCloudAdmin) {
      setFeedback('Sign in with an authorized Admin account to moderate reviews.');
      return;
    }
    try {
      await moderateReviewInSupabase(rev.id, {
        displayName: editNames[rev.id] ?? rev.displayName,
        status,
        moderationNote: editNotes[rev.id] ?? rev.moderationNote ?? ''
      });
      setFeedback(`Review by ${rev.displayName} updated to ${status}.`);
      onReviewsChanged?.();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Moderation failed.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!isCloudAdmin) {
      setFeedback('Sign in with an authorized Admin account to delete reviews.');
      return;
    }
    try {
      await deleteReviewFromSupabase(id);
      setFeedback('Review permanently removed.');
      onReviewsChanged?.();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6 text-left text-[#F8F8F7]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26272B] pb-4">
        <div>
          <h3 className="font-cinzel text-lg font-semibold text-[#FFFFFF]">
            Customer Reviews &amp; Ratings Moderation
          </h3>
          <p className="text-xs text-[#A8AAB0]">
            Pending reviews require admin approval before appearing publicly. Overall rating is scored 1–5.
          </p>
        </div>

        <div className="text-xs text-[#FFFFFF] font-medium">
          Pending: {reviews.filter((r) => r.status === 'pending').length} · Approved:{' '}
          {reviews.filter((r) => r.status === 'approved').length}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#17171A] border border-[#C5A059]/60 text-xs text-[#FFFFFF]">
          {feedback}
        </div>
      )}

      {/* Filter Controls */}
      <div className="p-4 rounded-xl bg-[#121214] border border-[#26272B] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
            Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | ReviewStatus);
              setPage(1);
            }}
            className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
            Product
          </label>
          <select
            value={productFilter}
            onChange={(e) => {
              setProductFilter(e.target.value);
              setPage(1);
            }}
            className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
          >
            <option value="all">All Z10–Z19 Scents</option>
            {fragrances.map((f) => (
              <option key={f.id} value={f.id}>
                Edition {f.editionNumber} — Inspired by {f.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
            Overall Rating
          </label>
          <select
            value={ratingFilter}
            onChange={(e) => {
              setRatingFilter(Number(e.target.value));
              setPage(1);
            }}
            className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
          >
            <option value={0}>All Ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Stars
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
            From Date
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
            To Date
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
          />
        </div>
      </div>

      {/* Review List */}
      <div className="space-y-4">
        {paginated.map((rev) => {
          const prod = fragrances.find((f) => f.id === rev.productId);
          return (
            <div
              key={rev.id}
              className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="leading-tight">
                      <span className="font-cinzel text-sm sm:text-base font-semibold text-[#C5A059] block">
                        {prod ? `Edition ${prod.editionNumber}` : rev.productId}
                      </span>
                      {prod && (
                        <span className="font-sans-clean text-[11px] text-[#A8AAB0] block">
                          Inspired by {prod.name}
                        </span>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#0B0B0C] border border-[#26272B] text-[10px] uppercase tracking-wider text-[#FFFFFF]">
                      {rev.status}
                    </span>
                    {rev.verifiedPurchaseClaim && (
                      <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                        · Self-reported purchase
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A8AAB0]">
                    Submitted {new Date(rev.createdAt).toLocaleString()}
                    {rev.contactEmail && (
                      <span className="ml-3 inline-flex items-center space-x-1 text-[#FFFFFF]">
                        <Mail className="w-3 h-3 text-[#A8AAB0]" />
                        <span>{rev.contactEmail}</span>
                      </span>
                    )}
                  </p>
                </div>

                {/* Overall Rating */}
                <div className="px-3 py-1.5 rounded bg-[#0B0B0C] border border-[#26272B] text-[11px] self-start">
                  <span className="text-[9px] uppercase text-[#A8AAB0] block">Overall</span>
                  <div className="flex items-center space-x-1 text-[#FFFFFF] font-semibold">
                    <Star className="w-3 h-3 text-[#C5A059] fill-[#C5A059]" />
                    <span>{rev.overallRating}/5</span>
                  </div>
                </div>
              </div>

              {rev.comment && (
                <p className="font-garamond italic text-base text-[#F8F8F7] bg-[#0B0B0C] p-3.5 rounded-lg border border-[#26272B]">
                  “{rev.comment}”
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={editNames[rev.id] ?? rev.displayName}
                    onChange={(e) => setEditNames({ ...editNames, [rev.id]: e.target.value })}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Admin Moderation Note
                  </label>
                  <input
                    type="text"
                    value={editNotes[rev.id] ?? rev.moderationNote ?? ''}
                    onChange={(e) => setEditNotes({ ...editNotes, [rev.id]: e.target.value })}
                    placeholder="Internal moderation note..."
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#26272B]">
                <button
                  type="button"
                  onClick={() => handleModerate(rev, 'approved')}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] text-xs font-semibold inline-flex items-center space-x-1 cursor-pointer transition-colors"
                >
                  <Check className="w-3.5 h-3.5 text-[#C5A059]" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModerate(rev, 'hidden')}
                  className="px-3 py-1.5 rounded-lg bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1 cursor-pointer transition-colors"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hide</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModerate(rev, 'rejected')}
                  className="px-3 py-1.5 rounded-lg bg-[#17171A] border border-red-900/60 text-xs text-red-300 inline-flex items-center space-x-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModerate(rev, rev.status)}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#FFFFFF] cursor-pointer transition-colors"
                >
                  Save Note
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-red-900/60 text-xs text-red-400 hover:text-red-200 inline-flex items-center space-x-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-10 rounded-2xl bg-[#121214] border border-[#26272B] text-center space-y-2">
            <MessageSquare className="w-8 h-8 text-[#C5A059] mx-auto" />
            <p className="text-sm text-[#A8AAB0]">
              No customer reviews submitted yet matching these filters.
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center space-x-3 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
            className="px-3 py-1.5 rounded bg-[#121214] border border-[#26272B] text-xs text-[#FFFFFF] disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-[#A8AAB0]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
            className="px-3 py-1.5 rounded bg-[#121214] border border-[#26272B] text-xs text-[#FFFFFF] disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
