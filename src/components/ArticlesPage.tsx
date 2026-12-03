import React, { useState, useMemo } from 'react';
import {
  Fragrance,
  JournalArticle,
  StoreSettings,
  VolumeSize
} from '../types';
import { ArrowRight, BookOpen, Clock, Film, Search } from 'lucide-react';
import { isArticleCurrentlyPublic } from '../services/supabaseService';
import { ArticleDetailView } from './ArticleDetailView';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ArticlesPageProps {
  articles: JournalArticle[];
  allFragrances: Fragrance[];
  storeSettings?: StoreSettings;
  selectedArticle: JournalArticle | null;
  requestedSlug?: string | null;
  onSelectArticle: (article: JournalArticle) => void;
  onBackToJournal: () => void;
  onExploreCollection: () => void;
  onSelectFragrance: (f: Fragrance) => void;
  onAddToCart: (f: Fragrance, volume: VolumeSize) => void;
  onInternalLinkClick?: (href: string) => void;
}

export const ArticlesPage: React.FC<ArticlesPageProps> = ({
  articles,
  allFragrances,
  storeSettings,
  selectedArticle,
  requestedSlug,
  onSelectArticle,
  onBackToJournal,
  onExploreCollection,
  onSelectFragrance,
  onAddToCart,
  onInternalLinkClick
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const publishedArticles = useMemo(
    () => (articles || []).filter(isArticleCurrentlyPublic),
    [articles]
  );

  // Ordered visible categories configured by admin, plus any category actually used by a published article
  const availableCategories = useMemo(() => {
    const usedSet = new Set<string>(
      publishedArticles.map((a) => a.category).filter((c): c is string => Boolean(c))
    );
    const configured = (storeSettings?.journalCategories || [])
      .filter((c) => c.visible !== false)
      .sort((a, b) => a.order - b.order)
      .map((c) => c.name);

    const orderedUsed: string[] = [];
    for (const name of configured) {
      if (usedSet.has(name) && !orderedUsed.includes(name)) {
        orderedUsed.push(name);
      }
    }
    for (const name of Array.from(usedSet)) {
      if (!orderedUsed.includes(name)) {
        orderedUsed.push(name);
      }
    }
    return orderedUsed;
  }, [publishedArticles, storeSettings]);

  // Only surface category filters when >= 3 published articles & > 1 active category
  const showCategoryFilters =
    publishedArticles.length >= 3 && availableCategories.length > 1;

  const filteredArticles = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return publishedArticles.filter((article) => {
      const matchesCat =
        !showCategoryFilters ||
        selectedCategory === 'All' ||
        article.category === selectedCategory;
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        (article.tags || []).some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [publishedArticles, showCategoryFilters, selectedCategory, searchQuery]);

  // If URL requested a specific slug that is not published / missing
  if (requestedSlug && !selectedArticle) {
    return (
      <section className="min-h-[75vh] bg-[#FFFFFF] text-[#0B0B0C] pt-32 pb-24 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6]">
        <div className="max-w-2xl mx-auto text-center space-y-5 py-16 bg-[#F8F8F7] border border-[#D8D8D6] rounded-2xl px-6">
          <BookOpen className="w-8 h-8 text-[#9A742B] mx-auto" />
          <h1 className="font-cinzel text-2xl sm:text-3xl font-semibold text-[#0B0B0C]">
            Article Unavailable
          </h1>
          <p className="font-sans-clean text-sm text-[#5C5F66] leading-relaxed">
            This journal entry is not currently published or has been moved. Explore our published articles or browse the Z Collection.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToJournal}
              className="px-5 py-2.5 rounded-lg bg-[#0B0B0C] text-[#FFFFFF] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] font-sans-clean text-xs font-semibold uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer transition-colors"
            >
              View All Articles
            </button>
            <button
              type="button"
              onClick={onExploreCollection}
              className="px-5 py-2.5 rounded-lg bg-[#FFFFFF] text-[#0B0B0C] border border-[#D8D8D6] hover:border-[#C5A059] font-sans-clean text-xs font-semibold uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer transition-colors"
            >
              Explore Z Collection
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Dedicated Full-Page Article Reading Experience (/journal/:slug)
  if (selectedArticle) {
    return (
      <ArticleDetailView
        article={selectedArticle}
        allArticles={publishedArticles}
        allFragrances={allFragrances}
        storeSettings={storeSettings}
        onBackToJournal={onBackToJournal}
        onExploreCollection={onExploreCollection}
        onSelectArticle={onSelectArticle}
        onSelectFragrance={onSelectFragrance}
        onAddToCart={onAddToCart}
        onInternalLinkClick={onInternalLinkClick}
      />
    );
  }

  // Public Journal Listing Page (/journal)
  return (
    <div className="bg-[#FFFFFF] text-[#0B0B0C] min-h-screen text-left">
      {/* Clean Editorial Masthead */}
      <section className="pt-32 pb-12 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6] bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex items-center space-x-3">
            <span className="h-px w-8 bg-[#C5A059]" />
            <span className="font-sans-clean text-[11px] uppercase tracking-[0.26em] text-[#9A742B] font-semibold">
              Editorial &amp; Olfactory Notes
            </span>
          </div>
          <h1 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#0B0B0C] tracking-tight">
            The PERZAURA Journal
          </h1>
          <p className="font-garamond italic text-lg sm:text-xl text-[#5C5F66] max-w-2xl leading-relaxed">
            Considered essays on Extrait de Parfum concentration, bottle craft, scent notes, and wearing fragrance in Sri Lanka.
          </p>
        </div>
      </section>

      {/* Listing Archive Canvas */}
      <section className="bg-[#F8F8F7] text-[#0B0B0C] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-[#D8D8D6]">
        <div className="max-w-7xl mx-auto space-y-10">
          {/* Minimal Editorial Filter & Search Bar */}
          {(showCategoryFilters || publishedArticles.length > 0) && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#D8D8D6] pb-4">
              {showCategoryFilters ? (
                <div
                  className="flex flex-wrap items-center gap-x-6 gap-y-2"
                  role="tablist"
                  aria-label="Filter articles by category"
                >
                  {['All', ...availableCategories].map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(cat)}
                        className={`relative pb-1.5 font-sans-clean text-xs uppercase tracking-[0.16em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] cursor-pointer whitespace-nowrap ${
                          active
                            ? 'text-[#0B0B0C] font-semibold'
                            : 'text-[#5C5F66] hover:text-[#0B0B0C]'
                        }`}
                      >
                        {cat}
                        {active && (
                          <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#C5A059]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="font-sans-clean text-xs uppercase tracking-[0.16em] text-[#5C5F66]">
                  {publishedArticles.length} Published{' '}
                  {publishedArticles.length === 1 ? 'Article' : 'Articles'}
                </p>
              )}

              {publishedArticles.length >= 2 && (
                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5F66]" />
                  <input
                    type="text"
                    placeholder="Search articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search journal articles"
                    className="w-full bg-[#FFFFFF] border border-[#D8D8D6] rounded-lg pl-9 pr-4 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Featured Lead Story (when viewing unfiltered All) */}
          {selectedCategory === 'All' && !searchQuery && filteredArticles.length > 0 && (
            <article className="group bg-[#FFFFFF] border border-[#D8D8D6] hover:border-[#C5A059] rounded-xl overflow-hidden transition-colors">
              <button
                type="button"
                onClick={() => onSelectArticle(filteredArticles[0])}
                className="w-full text-left grid grid-cols-1 lg:grid-cols-12 focus-visible:outline-2 focus-visible:outline-[#C5A059] cursor-pointer"
              >
                <div className="lg:col-span-7 relative aspect-[16/10] bg-[#F8F8F7] overflow-hidden border-b lg:border-b-0 lg:border-r border-[#D8D8D6]">
                  <img
                    src={resolveAssetUrl(
                      filteredArticles[0].coverMediaType === 'video'
                        ? filteredArticles[0].coverVideoPoster ||
                          filteredArticles[0].image ||
                          '/images/bottle_50ml_grand.jpg'
                        : filteredArticles[0].image || '/images/bottle_50ml_grand.jpg'
                    )}
                    alt={filteredArticles[0].coverImageAlt || filteredArticles[0].title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  {filteredArticles[0].coverMediaType === 'video' && (
                    <span className="absolute bottom-3 right-3 inline-flex items-center space-x-1.5 px-2.5 py-1 bg-[#0B0B0C]/85 text-[#FFFFFF] text-[10px] uppercase tracking-wider rounded">
                      <Film className="w-3.5 h-3.5 text-[#C5A059]" />
                      <span>Video Feature</span>
                    </span>
                  )}
                </div>

                <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between space-y-6">
                  <div className="space-y-3">
                    <span className="font-sans-clean text-[11px] uppercase tracking-[0.2em] text-[#9A742B] font-semibold block">
                      Featured · {filteredArticles[0].category}
                    </span>

                    <h2 className="font-cinzel text-2xl sm:text-3xl font-semibold text-[#0B0B0C] group-hover:text-[#9A742B] transition-colors leading-tight">
                      {filteredArticles[0].title}
                    </h2>

                    <p className="font-garamond italic text-base sm:text-lg text-[#5C5F66] line-clamp-3 leading-relaxed">
                      {filteredArticles[0].excerpt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#D8D8D6] flex items-center justify-between text-xs text-[#5C5F66]">
                    <div className="flex items-center space-x-3">
                      <span>{filteredArticles[0].date}</span>
                      <span>·</span>
                      <span className="inline-flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5 text-[#9A742B]" />
                        <span>{filteredArticles[0].readTime || '4 min read'}</span>
                      </span>
                    </div>

                    <span className="inline-flex items-center space-x-1.5 font-sans-clean font-semibold uppercase tracking-[0.14em] text-[#0B0B0C] group-hover:text-[#9A742B] transition-colors">
                      <span>Read Article</span>
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </button>
            </article>
          )}

          {/* Responsive Editorial Grid (1 col mobile / 2 col md / 3 col lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(selectedCategory === 'All' && !searchQuery
              ? filteredArticles.slice(1)
              : filteredArticles
            ).map((article) => {
              const thumbSrc = resolveAssetUrl(
                article.coverMediaType === 'video'
                  ? article.coverVideoPoster || article.image || '/images/bottle_30ml_signature.jpg'
                  : article.image || '/images/bottle_30ml_signature.jpg'
              );

              return (
                <article
                  key={article.id}
                  className="group bg-[#FFFFFF] border border-[#D8D8D6] hover:border-[#C5A059] rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="text-left flex flex-col flex-1 w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F8F8F7] border-b border-[#D8D8D6]">
                      <img
                        src={thumbSrc}
                        alt={article.coverImageAlt || article.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                      {article.coverMediaType === 'video' && (
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center space-x-1 px-2 py-0.5 bg-[#0B0B0C]/85 text-[#FFFFFF] text-[10px] uppercase tracking-wider rounded">
                          <Film className="w-3 h-3 text-[#C5A059]" />
                          <span>Video</span>
                        </span>
                      )}
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4 w-full">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-[10px] font-sans-clean uppercase tracking-[0.16em] text-[#5C5F66]">
                          <span className="text-[#9A742B] font-semibold">{article.category}</span>
                          <span>{article.date}</span>
                        </div>

                        <h3 className="font-cinzel text-lg font-semibold text-[#0B0B0C] group-hover:text-[#9A742B] transition-colors line-clamp-2 leading-snug">
                          {article.title}
                        </h3>

                        <p className="font-sans-clean text-xs text-[#5C5F66] line-clamp-3 leading-relaxed">
                          {article.excerpt}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#D8D8D6] flex items-center justify-between text-[11px] text-[#5C5F66]">
                        <span className="inline-flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-[#9A742B]" />
                          <span>{article.readTime || '4 min read'}</span>
                        </span>
                        <span className="text-[#0B0B0C] font-sans-clean font-semibold uppercase tracking-[0.14em] group-hover:text-[#9A742B] inline-flex items-center space-x-1 transition-colors">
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

          {filteredArticles.length === 0 && (
            <div className="py-16 text-center space-y-3 bg-[#FFFFFF] border border-[#D8D8D6] rounded-xl px-6">
              <BookOpen className="w-8 h-8 text-[#9A742B] mx-auto" />
              <p className="font-cinzel text-lg font-semibold text-[#0B0B0C]">
                {publishedArticles.length === 0
                  ? 'The Journal is being curated'
                  : 'No matching journal articles'}
              </p>
              <p className="text-xs text-[#5C5F66]">
                {publishedArticles.length === 0
                  ? 'New essays on Extrait de Parfum and the Z Collection will appear here once published.'
                  : 'Try clearing your category filter or search term.'}
              </p>
              {publishedArticles.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="mt-2 px-5 py-2 bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] text-xs font-sans-clean uppercase tracking-wider rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer transition-colors"
                >
                  Show All Articles
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
