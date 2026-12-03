import React from 'react';
import {
  ArticleBlock,
  Fragrance,
  JournalArticle,
  StoreSettings,
  VolumeSize
} from '../types';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  MessageCircle,
  ShoppingBag,
  User
} from 'lucide-react';
import {
  formatLKR,
  getFirstOrderableSize,
  getLowestVisiblePricing,
  getSizeAvailability,
  getSizeStatusLabel,
  getVisibleSizes,
  isSizeOrderable,
  WHATSAPP_NUMBER
} from '../utils/whatsapp';
import { isSafePublicUrl, RichTextSpan } from '../utils/richText';
import { isArticleCurrentlyPublic } from '../services/supabaseService';
import { resolveAssetUrl, withBasePath } from '../utils/assetUrl';

interface ArticleDetailViewProps {
  article: JournalArticle;
  allArticles?: JournalArticle[];
  allFragrances: Fragrance[];
  storeSettings?: StoreSettings;
  onBackToJournal: () => void;
  onExploreCollection: () => void;
  onSelectArticle?: (article: JournalArticle) => void;
  onSelectFragrance: (f: Fragrance) => void;
  onAddToCart: (f: Fragrance, volume: VolumeSize) => void;
  isAdminPreview?: boolean;
  onInternalLinkClick?: (href: string) => void;
}

function getFragranceStockSummary(fragrance: Fragrance): {
  label: string;
  tone: 'in_stock' | 'low_stock' | 'out_of_stock';
} {
  if (fragrance.isInactive || fragrance.isSoldOut) {
    return { label: 'Out of Stock', tone: 'out_of_stock' };
  }
  const sizes: VolumeSize[] = ['10ml', '30ml', '50ml'];
  const statuses = sizes.map((sz) => getSizeAvailability(fragrance, sz).status);
  if (statuses.includes('in_stock')) {
    return { label: 'In Stock', tone: 'in_stock' };
  }
  if (statuses.includes('low_stock')) {
    return { label: 'Low Stock', tone: 'low_stock' };
  }
  if (statuses.includes('coming_soon')) {
    return { label: 'Coming Soon', tone: 'low_stock' };
  }
  return {
    label: getSizeStatusLabel(statuses[0] || 'out_of_stock'),
    tone: 'out_of_stock'
  };
}

export const ArticleDetailView: React.FC<ArticleDetailViewProps> = ({
  article,
  allArticles = [],
  allFragrances,
  storeSettings,
  onBackToJournal,
  onExploreCollection,
  onSelectArticle,
  onSelectFragrance,
  onAddToCart,
  isAdminPreview = false,
  onInternalLinkClick
}) => {
  const activeCatalog = (allFragrances || []).filter((f) => !f.isInactive);
  // Optional connection: only show Z products explicitly referenced by this article
  const relatedFragrances = activeCatalog.filter((f) =>
    (article.relatedFragranceIds || []).includes(f.id)
  );

  // Related published articles (prefer same category / shared tags, excluding self)
  const relatedArticles = (allArticles || [])
    .filter((a) => a.id !== article.id && isArticleCurrentlyPublic(a))
    .map((a) => {
      let score = 0;
      if (a.category === article.category) score += 3;
      const sharedTags = (a.tags || []).filter((t) => (article.tags || []).includes(t)).length;
      score += sharedTags;
      return { article: a, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.article);

  const hasStructuredBlocks = Array.isArray(article.blocks) && article.blocks.length > 0;
  const fallbackParagraphs: string[] = Array.isArray(article.contentParagraphs)
    ? article.contentParagraphs
    : typeof article.contentParagraphs === 'string'
      ? [article.contentParagraphs]
      : article.excerpt
        ? [article.excerpt]
        : [];

  const whatsappNum = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${withBasePath(`/journal/${encodeURIComponent(article.slug || article.id)}`)}`
      : '';
  const shareHref = `https://wa.me/?text=${encodeURIComponent(
    `${article.title} — PERZAURA Journal\n${shareUrl}`
  )}`;
  const continueOrderHref = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(
    `Hello PERZAURA, I was reading "${article.title}" in the Journal and would like help selecting my Z Collection order.`
  )}`;

  const renderBlock = (block: ArticleBlock, index: number) => {
    switch (block.type) {
      case 'heading': {
        const HeadingTag = block.level === 3 ? 'h3' : 'h2';
        return (
          <HeadingTag
            key={block.id || index}
            className={`font-cinzel font-semibold text-[#0B0B0C] pt-4 leading-snug ${
              block.level === 3 ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {block.content}
          </HeadingTag>
        );
      }
      case 'paragraph':
      case 'text':
        if (!block.content?.trim()) return null;
        return (
          <p
            key={block.id || index}
            className="font-sans-clean text-[15px] sm:text-base text-[#242629] leading-[1.8]"
          >
            <RichTextSpan text={block.content} onInternalLinkClick={onInternalLinkClick} />
          </p>
        );
      case 'quote':
        if (!block.content?.trim()) return null;
        return (
          <blockquote
            key={block.id || index}
            className="my-6 pl-5 sm:pl-6 pr-4 py-4 border-l-2 border-[#C5A059] bg-[#F8F8F7] rounded-r-xl space-y-2"
          >
            <p className="font-garamond italic text-xl sm:text-2xl text-[#0B0B0C] leading-relaxed">
              “{block.content}”
            </p>
            {block.citation && (
              <footer className="font-sans-clean text-[11px] uppercase tracking-[0.18em] text-[#5C5F66] font-medium">
                — {block.citation}
              </footer>
            )}
          </blockquote>
        );
      case 'list': {
        const items = (block.items || []).filter((item) => item && item.trim());
        if (items.length === 0) return null;
        if (block.listStyle === 'ordered') {
          return (
            <ol
              key={block.id || index}
              className="space-y-2.5 pl-6 list-decimal font-sans-clean text-[15px] sm:text-base text-[#242629] marker:text-[#9A742B] marker:font-semibold"
            >
              {items.map((item, idx) => (
                <li key={idx} className="leading-[1.75] pl-1">
                  <RichTextSpan text={item} onInternalLinkClick={onInternalLinkClick} />
                </li>
              ))}
            </ol>
          );
        }
        return (
          <ul
            key={block.id || index}
            className="space-y-2.5 pl-1 font-sans-clean text-[15px] sm:text-base text-[#242629]"
          >
            {items.map((item, idx) => (
              <li key={idx} className="flex items-start space-x-3">
                <span aria-hidden="true" className="text-[#9A742B] mt-1 font-bold">
                  •
                </span>
                <span className="leading-[1.75]">
                  <RichTextSpan text={item} onInternalLinkClick={onInternalLinkClick} />
                </span>
              </li>
            ))}
          </ul>
        );
      }
      case 'link': {
        const href = block.url || '';
        if (!isSafePublicUrl(href)) return null;
        const isExternal = /^https?:\/\//i.test(href);
        return (
          <div key={block.id || index} className="pt-2">
            <a
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              onClick={
                !isExternal && onInternalLinkClick
                  ? (e) => {
                      e.preventDefault();
                      onInternalLinkClick(href);
                    }
                  : undefined
              }
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean text-xs font-medium uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] transition-colors"
            >
              <span>{block.linkLabel || block.content || 'Read More'}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#C5A059]" />
            </a>
          </div>
        );
      }
      case 'image':
        if (!block.url) return null;
        return (
          <figure key={block.id || index} className="my-7 space-y-2.5">
            <div className="rounded-xl overflow-hidden bg-[#F8F8F7] border border-[#D8D8D6]">
              <img
                src={resolveAssetUrl(block.url)}
                alt={block.alt || article.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full max-w-full h-auto max-h-[520px] object-cover block"
              />
            </div>
            {(block.caption || block.alt) && (
              <figcaption className="font-garamond italic text-sm text-[#5C5F66] text-center px-2">
                {block.caption || block.alt}
              </figcaption>
            )}
          </figure>
        );
      case 'video':
        if (!block.url) return null;
        return (
          <figure key={block.id || index} className="my-7 space-y-2.5">
            <div className="rounded-xl overflow-hidden bg-[#0B0B0C] border border-[#D8D8D6]">
              <video
                src={resolveAssetUrl(block.url)}
                poster={resolveAssetUrl(block.posterImage || article.image) || undefined}
                controls
                muted
                preload="metadata"
                playsInline
                aria-label={block.caption || block.content || `${article.title} video`}
                className="w-full max-w-full h-auto max-h-[520px] block"
              />
            </div>
            {(block.caption || block.content) && (
              <figcaption className="font-garamond italic text-sm text-[#5C5F66] text-center px-2">
                {block.caption || block.content}
              </figcaption>
            )}
          </figure>
        );
      default:
        return null;
    }
  };

  return (
    <article
      aria-label={article.title}
      className="bg-[#FFFFFF] text-[#0B0B0C] min-h-screen text-left"
    >
      {/* Top Editorial Sub-bar */}
      <div className="border-b border-[#D8D8D6] bg-[#F8F8F7]">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToJournal}
            className="inline-flex items-center space-x-2 text-xs font-sans-clean uppercase tracking-[0.16em] text-[#5C5F66] hover:text-[#0B0B0C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] rounded px-1 py-0.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#9A742B]" />
            <span>{isAdminPreview ? 'Close Preview' : 'Back to Journal'}</span>
          </button>

          <div className="flex items-center space-x-3">
            {isAdminPreview && (
              <span className="px-2.5 py-1 rounded bg-[#FFFFFF] border border-[#D8D8D6] font-sans-clean text-[10px] uppercase tracking-wider text-[#9A742B] font-semibold">
                Preview ({article.status || 'draft'})
              </span>
            )}
            <button
              type="button"
              onClick={onExploreCollection}
              className="hidden sm:inline-flex items-center space-x-1.5 text-[11px] font-sans-clean uppercase tracking-[0.16em] text-[#5C5F66] hover:text-[#9A742B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] rounded px-1 py-0.5 cursor-pointer transition-colors"
            >
              <span>Z Collection</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <a
              href={shareHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share article on WhatsApp"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#D8D8D6] text-[11px] font-sans-clean uppercase tracking-[0.14em] text-[#0B0B0C] hover:border-[#C5A059] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#9A742B]" />
              <span>Share</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Editorial Reading Column */}
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
        {/* Header & Metadata */}
        <header className="space-y-5 text-center max-w-2xl mx-auto">
          <span className="font-sans-clean text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9A742B] block">
            {article.category}
          </span>

          <h1 className="font-cinzel text-3xl sm:text-5xl font-semibold text-[#0B0B0C] tracking-tight leading-[1.16]">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="font-garamond italic text-lg sm:text-xl text-[#5C5F66] leading-relaxed">
              {article.excerpt}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#5C5F66] font-sans-clean border-t border-[#D8D8D6]/80">
            <span className="flex items-center space-x-1.5 pt-2">
              <User className="w-3.5 h-3.5 text-[#9A742B]" />
              <span>{article.author}</span>
            </span>
            <span className="pt-2 text-[#D8D8D6]" aria-hidden="true">
              |
            </span>
            <span className="flex items-center space-x-1.5 pt-2">
              <Calendar className="w-3.5 h-3.5 text-[#9A742B]" />
              <span>{article.date}</span>
            </span>
            {article.readTime && (
              <>
                <span className="pt-2 text-[#D8D8D6]" aria-hidden="true">
                  |
                </span>
                <span className="flex items-center space-x-1.5 pt-2">
                  <Clock className="w-3.5 h-3.5 text-[#9A742B]" />
                  <span>{article.readTime}</span>
                </span>
              </>
            )}
          </div>
        </header>

        {/* Cover Image or Cover Video */}
        {article.coverMediaType === 'video' && article.coverVideoUrl ? (
          <figure className="space-y-2.5">
            <div className="relative rounded-2xl overflow-hidden bg-[#0B0B0C] border border-[#D8D8D6]">
              <video
                src={resolveAssetUrl(article.coverVideoUrl)}
                poster={resolveAssetUrl(article.coverVideoPoster || article.image) || undefined}
                controls
                muted
                preload="metadata"
                playsInline
                aria-label={article.coverVideoCaption || article.title}
                className="w-full max-w-full h-auto max-h-[540px] block"
              />
            </div>
            {article.coverVideoCaption && (
              <figcaption className="font-garamond italic text-sm text-[#5C5F66] text-center">
                {article.coverVideoCaption}
              </figcaption>
            )}
          </figure>
        ) : (
          article.image && (
            <figure className="space-y-2.5">
              <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#F8F8F7] border border-[#D8D8D6]">
                <img
                  src={resolveAssetUrl(article.image)}
                  alt={article.coverImageAlt || article.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover block"
                />
              </div>
              {article.coverImageAlt && (
                <figcaption className="font-garamond italic text-xs sm:text-sm text-[#5C5F66] text-center">
                  {article.coverImageAlt}
                </figcaption>
              )}
            </figure>
          )
        )}

        {/* Pull Quote */}
        {article.pullQuote && (
          <div className="max-w-3xl mx-auto p-6 sm:p-8 bg-[#F8F8F7] border-l-2 border-[#C5A059] rounded-r-xl">
            <blockquote className="font-garamond italic text-xl sm:text-2xl text-[#0B0B0C] leading-relaxed">
              “{article.pullQuote}”
            </blockquote>
          </div>
        )}

        {/* Article Body Content */}
        <div className="space-y-6 max-w-3xl mx-auto">
          {hasStructuredBlocks
            ? article.blocks!.map((block, idx) => renderBlock(block, idx))
            : fallbackParagraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="font-sans-clean text-[15px] sm:text-base text-[#242629] leading-[1.8]"
                >
                  <RichTextSpan text={para} onInternalLinkClick={onInternalLinkClick} />
                </p>
              ))}
        </div>

        {/* Tags */}
        {article.tags && article.tags.length > 0 && (
          <div className="max-w-3xl mx-auto pt-6 border-t border-[#D8D8D6] flex flex-wrap items-center gap-3 text-xs font-sans-clean text-[#5C5F66]">
            <span className="uppercase tracking-[0.18em] text-[10px] text-[#9A742B] font-semibold">
              Topics
            </span>
            <span>{article.tags.join(' · ')}</span>
          </div>
        )}

        {/* Optional Related Z Collection Products (Only when article references active editions) */}
        {relatedFragrances.length > 0 && (
          <section
            aria-label="Referenced Z Collection Fragrances"
            className="max-w-3xl mx-auto p-6 sm:p-8 rounded-2xl bg-[#F8F8F7] border border-[#D8D8D6] space-y-5"
          >
            <div className="space-y-1 border-b border-[#D8D8D6] pb-4">
              <span className="font-sans-clean text-[10px] uppercase tracking-[0.22em] text-[#9A742B] font-semibold block">
                Referenced in This Article
              </span>
              <h2 className="font-cinzel text-xl font-semibold text-[#0B0B0C]">
                Featured Z Collection Editions
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedFragrances.map((f) => {
                const defaultSize = getFirstOrderableSize(f) || '30ml';
                const canAdd = isSizeOrderable(f, defaultSize);
                const lowestPricing = getLowestVisiblePricing(f);
                const stockInfo = getFragranceStockSummary(f);

                return (
                  <div
                    key={f.id}
                    className="bg-[#FFFFFF] border border-[#D8D8D6] rounded-xl p-4 flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-start space-x-3.5">
                      <img
                        src={resolveAssetUrl(f.image || '/images/bottle_30ml_signature.jpg')}
                        alt={`${f.editionNumber} — ${f.name}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-16 h-20 object-cover rounded-lg bg-[#F8F8F7] border border-[#D8D8D6] shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-cinzel text-xs font-bold uppercase text-[#9A742B] tracking-wider">
                            {f.editionNumber || f.batch}
                          </span>
                          <span
                            className={`text-[10px] font-sans-clean uppercase tracking-wider font-medium ${
                              stockInfo.tone === 'out_of_stock'
                                ? 'text-red-700'
                                : stockInfo.tone === 'low_stock'
                                  ? 'text-[#9A742B]'
                                  : 'text-[#5C5F66]'
                            }`}
                          >
                            {stockInfo.label}
                          </span>
                        </div>
                        <h3 className="font-cinzel text-sm font-semibold text-[#0B0B0C] leading-snug">
                          {f.name}
                        </h3>
                        <p className="font-sans-clean text-xs text-[#5C5F66] tabular-nums">
                          From{' '}
                          {lowestPricing.compareAt !== null && (
                            <span className="line-through mr-1.5 text-[#5C5F66]/80">
                              {formatLKR(lowestPricing.compareAt)}
                            </span>
                          )}
                          <span
                            className={
                              lowestPricing.compareAt !== null ? 'text-[#0B0B0C] font-semibold' : ''
                            }
                          >
                            {formatLKR(lowestPricing.price)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#D8D8D6]">
                      <button
                        type="button"
                        onClick={() => onSelectFragrance(f)}
                        className="flex-1 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#D8D8D6] hover:border-[#C5A059] text-[#0B0B0C] text-[11px] font-sans-clean font-medium uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer transition-colors"
                      >
                        View Fragrance
                      </button>
                      <button
                        type="button"
                        disabled={!canAdd}
                        onClick={() => canAdd && onAddToCart(f, defaultSize)}
                        className="px-3 py-2 rounded-lg bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] disabled:opacity-40 text-[11px] font-sans-clean font-medium uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer inline-flex items-center space-x-1 transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{canAdd ? 'Add to Order' : 'Unavailable'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Quiet End-of-Article CTAs (Z Collection + WhatsApp Order Continuation) */}
        <div className="max-w-3xl mx-auto p-6 sm:p-7 rounded-2xl bg-[#F8F8F7] border border-[#D8D8D6] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="font-cinzel text-lg font-semibold text-[#0B0B0C]">
              Explore the Z Collection
            </h2>
            <p className="font-sans-clean text-xs text-[#5C5F66]">
              Discover 10 ml, 30 ml, and 50 ml Extrait de Parfum formats or continue your order with Sri Lanka client care.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onExploreCollection}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#D8D8D6] hover:border-[#C5A059] text-[#0B0B0C] text-[11px] font-sans-clean font-medium uppercase tracking-[0.15em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer whitespace-nowrap transition-colors"
            >
              View Z Collection
            </button>
            <a
              href={continueOrderHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] text-[11px] font-sans-clean font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center space-x-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Continue Order on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Related Articles */}
        {relatedArticles.length > 0 && !isAdminPreview && (
          <section aria-label="Related Articles" className="pt-8 border-t border-[#D8D8D6] space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="font-sans-clean text-[10px] uppercase tracking-[0.22em] text-[#9A742B] font-semibold block">
                  Continue Reading
                </span>
                <h2 className="font-cinzel text-xl sm:text-2xl font-semibold text-[#0B0B0C]">
                  Related Journal Articles
                </h2>
              </div>
              <button
                type="button"
                onClick={onBackToJournal}
                className="text-xs font-sans-clean uppercase tracking-[0.15em] text-[#5C5F66] hover:text-[#0B0B0C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] rounded px-1 py-0.5 cursor-pointer"
              >
                All Articles
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((rel) => (
                <article
                  key={rel.id}
                  className="group bg-[#F8F8F7] border border-[#D8D8D6] hover:border-[#C5A059] rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectArticle?.(rel)}
                    className="text-left flex-1 flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer"
                  >
                    <div className="aspect-[16/10] w-full bg-[#FFFFFF] overflow-hidden border-b border-[#D8D8D6]">
                      <img
                        src={resolveAssetUrl(rel.coverVideoPoster || rel.image || '/images/bottle_30ml_signature.jpg')}
                        alt={rel.coverImageAlt || rel.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3 w-full">
                      <div className="space-y-1.5">
                        <span className="font-sans-clean text-[10px] uppercase tracking-[0.16em] text-[#9A742B] font-semibold block">
                          {rel.category}
                        </span>
                        <h3 className="font-cinzel text-base font-semibold text-[#0B0B0C] leading-snug line-clamp-2">
                          {rel.title}
                        </h3>
                        <p className="font-garamond italic text-sm text-[#5C5F66] line-clamp-2">
                          {rel.excerpt}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-[#D8D8D6] flex items-center justify-between text-[11px] text-[#5C5F66]">
                        <span>{rel.readTime || '4 min read'}</span>
                        <span className="font-sans-clean font-semibold uppercase tracking-[0.12em] text-[#0B0B0C] group-hover:text-[#9A742B] inline-flex items-center space-x-1">
                          <span>Read Article</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
};
