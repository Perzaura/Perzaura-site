import React from 'react';
import { JournalArticle } from '../types';
import { ArrowRight, Clock, Film } from 'lucide-react';
import { isArticleCurrentlyPublic } from '../services/supabaseService';
import { resolveAssetUrl } from '../utils/assetUrl';

interface HomeArticlesPreviewSectionProps {
  articles: JournalArticle[];
  onSelectArticle: (article: JournalArticle) => void;
  onNavigateToJournal: () => void;
}

export const HomeArticlesPreviewSection: React.FC<HomeArticlesPreviewSectionProps> = ({
  articles,
  onSelectArticle,
  onNavigateToJournal
}) => {
  const published = (articles || []).filter(isArticleCurrentlyPublic).slice(0, 3);

  if (published.length === 0) return null;

  return (
    <section
      aria-labelledby="home-journal-heading"
      className="bg-[#FFFFFF] text-[#0B0B0C] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-t border-[#D8D8D6] text-left"
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#D8D8D6] pb-6">
          <div className="space-y-2 max-w-xl">
            <span className="font-sans-clean text-[11px] uppercase tracking-[0.24em] text-[#9A742B] font-semibold block">
              The PERZAURA Journal
            </span>
            <h2
              id="home-journal-heading"
              className="font-cinzel text-2xl sm:text-4xl font-semibold text-[#0B0B0C] tracking-tight"
            >
              Notes from the Journal
            </h2>
            <p className="font-garamond italic text-base sm:text-lg text-[#5C5F66] leading-relaxed">
              Restrained essays on Extrait de Parfum longevity, bottle formats, and wearing fine perfume oils.
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateToJournal}
            className="inline-flex items-center space-x-2 font-sans-clean text-xs font-semibold uppercase tracking-[0.16em] text-[#0B0B0C] hover:text-[#9A742B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] transition-colors cursor-pointer self-start md:self-auto"
          >
            <span>Explore Journal</span>
            <ArrowRight className="w-4 h-4 text-[#9A742B]" />
          </button>
        </div>

        {/* Restrained Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {published.map((article) => {
            const thumbSrc = resolveAssetUrl(
              article.coverMediaType === 'video'
                ? article.coverVideoPoster || article.image || '/images/bottle_50ml_grand.jpg'
                : article.image || '/images/bottle_30ml_signature.jpg'
            );

            return (
              <article
                key={article.id}
                className="group bg-[#F8F8F7] border border-[#D8D8D6] hover:border-[#C5A059] rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="text-left flex flex-col flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFFFFF] border-b border-[#D8D8D6]">
                    <img
                      src={thumbSrc}
                      alt={article.coverImageAlt || article.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                    {article.coverMediaType === 'video' && (
                      <span
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center space-x-1 px-2 py-0.5 bg-[#0B0B0C]/85 text-[#FFFFFF] text-[10px] uppercase tracking-wider rounded"
                        aria-label="Features video"
                      >
                        <Film className="w-3 h-3 text-[#C5A059]" />
                        <span>Video</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4 w-full">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-sans-clean uppercase tracking-[0.16em] text-[#5C5F66]">
                        <span className="text-[#9A742B] font-semibold">{article.category}</span>
                        <span>{article.date}</span>
                      </div>

                      <h3 className="font-cinzel text-lg font-semibold text-[#0B0B0C] group-hover:text-[#9A742B] transition-colors line-clamp-2 leading-snug">
                        {article.title}
                      </h3>

                      <p className="font-sans-clean text-xs text-[#5C5F66] line-clamp-2 leading-relaxed">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#D8D8D6] flex items-center justify-between text-[11px] text-[#5C5F66]">
                      <span className="inline-flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-[#9A742B]" />
                        <span>{article.readTime || '4 min read'}</span>
                      </span>
                      <span className="font-sans-clean font-semibold uppercase tracking-[0.14em] text-[#0B0B0C] group-hover:text-[#9A742B] inline-flex items-center space-x-1 transition-colors">
                        <span>Read Article</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
