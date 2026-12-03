import { JournalArticle } from '../types';
import { resolveAssetUrl, withBasePath } from './assetUrl';

const DEFAULT_SEO = {
  title: 'PERZAURA | Z Collection Luxury Extrait de Parfum Sri Lanka',
  description:
    'Discover PERZAURA Z Collection Extrait de Parfum in Sri Lanka. Formulated with fine German perfume oils in 10 ml, 30 ml, and 50 ml flacons. Islandwide delivery and WhatsApp assisted ordering.',
  image: '/images/bottle_50ml_grand.jpg',
  type: 'website'
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function toAbsoluteUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const resolved = resolveAssetUrl(pathOrUrl);
  if (typeof window === 'undefined') return resolved;
  const normalized = resolved.startsWith('/') ? resolved : `/${resolved}`;
  return `${window.location.origin}${normalized}`;
}

export function applyArticleSeo(article: JournalArticle): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const title = (article.seoTitle || `${article.title} | PERZAURA Journal`).trim();
  const description = (
    article.seoDescription ||
    article.excerpt ||
    DEFAULT_SEO.description
  ).trim();
  const coverSrc = article.image || article.coverVideoPoster || DEFAULT_SEO.image;
  const ogImage = coverSrc.startsWith('data:') ? toAbsoluteUrl(DEFAULT_SEO.image) : toAbsoluteUrl(coverSrc);
  const canonicalUrl = `${window.location.origin}${withBasePath(`/journal/${encodeURIComponent(article.slug || article.id)}`)}`;

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:type', 'article');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);
  upsertCanonical(canonicalUrl);

  let script = document.getElementById('perzaura-article-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'perzaura-article-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }

  const parsedDate = article.date ? new Date(article.date) : null;
  const isoDate =
    parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : undefined;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description,
    image: ogImage,
    author: {
      '@type': 'Organization',
      name: article.author || 'PERZAURA Editorial'
    },
    publisher: {
      '@type': 'Organization',
      name: 'PERZAURA',
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl('/assets/perzaura_exact_box_logo_transparent.png')
      }
    },
    ...(isoDate ? { datePublished: isoDate } : {}),
    articleSection: article.category || 'Fragrance Journal',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl
    }
  };
  script.textContent = JSON.stringify(jsonLd);
}

export function applySectionSeo(section: 'home' | 'editions' | 'journal' | 'about' | 'order-info'): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const script = document.getElementById('perzaura-article-jsonld');
  if (script) {
    script.remove();
  }

  const map: Record<typeof section, { title: string; description: string; path: string }> = {
    home: {
      title: DEFAULT_SEO.title,
      description: DEFAULT_SEO.description,
      path: '/'
    },
    editions: {
      title: 'Z Collection | PERZAURA Extrait de Parfum Sri Lanka',
      description:
        'Explore the full PERZAURA Z Collection (Z10–Z19) in 10 ml Pocket, 30 ml Signature, and 50 ml Grand Extrait de Parfum formats.',
      path: '/'
    },
    journal: {
      title: 'The PERZAURA Journal | Fragrance Notes, Bottle Craft & Scent Education',
      description:
        'Read editorial essays from PERZAURA on Extrait de Parfum longevity, bottle formats, wearing fragrance in Sri Lanka, and perfume composition.',
      path: '/journal'
    },
    about: {
      title: 'About PERZAURA | Luxury Extrait de Parfum Sri Lanka',
      description:
        'Learn about PERZAURA: high-concentration Extrait de Parfum formulated with fine perfume oils imported from Germany and delivered islandwide.',
      path: '/'
    },
    'order-info': {
      title: 'Order Information, Delivery & Exchange Policy | PERZAURA',
      description:
        'View Colombo 1–15, Colombo Suburbs, and Outstation delivery fees, Cash on Delivery limits, Bank Transfer details, and our 7-day unopened exchange policy.',
      path: '/'
    }
  };

  const info = map[section] || map.home;
  const canonicalUrl = `${window.location.origin}${withBasePath(info.path)}`;
  document.title = info.title;
  upsertMeta('name', 'description', info.description);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', info.title);
  upsertMeta('property', 'og:description', info.description);
  upsertMeta('property', 'og:image', toAbsoluteUrl(DEFAULT_SEO.image));
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('name', 'twitter:title', info.title);
  upsertMeta('name', 'twitter:description', info.description);
  upsertMeta('name', 'twitter:image', toAbsoluteUrl(DEFAULT_SEO.image));
  upsertCanonical(canonicalUrl);
}
