import React from 'react';
import { Fragrance, JournalArticle, StoreSettings, VolumeSize } from '../types';
import { X } from 'lucide-react';
import { ArticleDetailView } from './ArticleDetailView';

interface ArticleDetailModalProps {
  article: JournalArticle | null;
  onClose: () => void;
  allFragrances: Fragrance[];
  storeSettings?: StoreSettings;
  onSelectFragrance: (f: Fragrance) => void;
  onAddToCart: (f: Fragrance, volume: VolumeSize) => void;
  onExploreCollection?: () => void;
  isAdminPreview?: boolean;
}

export const ArticleDetailModal: React.FC<ArticleDetailModalProps> = ({
  article,
  onClose,
  allFragrances,
  storeSettings,
  onSelectFragrance,
  onAddToCart,
  onExploreCollection,
  isAdminPreview = false
}) => {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (article) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'unset';
      };
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0B0B0C]/80 flex justify-center py-4 sm:py-6 px-3 sm:px-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#FFFFFF] text-[#0B0B0C] border border-[#D8D8D6] rounded-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="absolute top-3 right-3 z-30 p-2 rounded-lg bg-[#FFFFFF] border border-[#D8D8D6] text-[#0B0B0C] hover:border-[#C5A059] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="overflow-y-auto flex-1">
          <ArticleDetailView
            article={article}
            allFragrances={allFragrances}
            storeSettings={storeSettings}
            onBackToJournal={onClose}
            onExploreCollection={() => {
              onClose();
              onExploreCollection?.();
            }}
            onSelectFragrance={(f) => {
              onClose();
              onSelectFragrance(f);
            }}
            onAddToCart={onAddToCart}
            isAdminPreview={isAdminPreview}
          />
        </div>
      </div>
    </div>
  );
};
