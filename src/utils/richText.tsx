import React from 'react';
import { JournalArticle } from '../types';

export function isSafePublicUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^mailto:/i.test(trimmed)) return true;
  return false;
}

export function slugifyArticleTitle(input: string): string {
  return (input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function estimateArticleReadingTime(article: Partial<JournalArticle>): string {
  const segments: string[] = [];
  if (article.title) segments.push(article.title);
  if (article.excerpt) segments.push(article.excerpt);
  if (article.pullQuote) segments.push(article.pullQuote);
  for (const b of article.blocks || []) {
    if (b.content) segments.push(b.content);
    if (Array.isArray(b.items)) segments.push(b.items.join(' '));
    if (b.caption) segments.push(b.caption);
  }
  for (const p of article.contentParagraphs || []) {
    segments.push(p);
  }
  const words = segments
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 180));
  return `${mins} min read`;
}

interface RichTextSpanProps {
  text?: string;
  onInternalLinkClick?: (href: string) => void;
}

/**
 * Safely renders lightweight editorial formatting (**bold**, *italic*, [label](url))
 * into React nodes without ever calling dangerouslySetInnerHTML.
 */
export const RichTextSpan: React.FC<RichTextSpanProps> = ({ text = '', onInternalLinkClick }) => {
  if (!text) return null;

  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;

        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-[#0B0B0C]">
              {part.slice(2, -2)}
            </strong>
          );
        }

        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic">
              {part.slice(1, -1)}
            </em>
          );
        }

        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          const label = linkMatch[1];
          const href = linkMatch[2].trim();
          if (!isSafePublicUrl(href)) {
            return <React.Fragment key={idx}>{label}</React.Fragment>;
          }
          const isExternal = /^https?:\/\//i.test(href);
          if (!isExternal && onInternalLinkClick) {
            return (
              <a
                key={idx}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onInternalLinkClick(href);
                }}
                className="text-[#9A742B] underline underline-offset-4 hover:text-[#0B0B0C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] transition-colors"
              >
                {label}
              </a>
            );
          }
          return (
            <a
              key={idx}
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="text-[#9A742B] underline underline-offset-4 hover:text-[#0B0B0C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] transition-colors"
            >
              {label}
            </a>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
