import React, { useState, useEffect } from 'react';
import {
  DEFAULT_BOTTLE_FORMATS,
  DEFAULT_OCCASION_CATEGORIES,
  DEFAULT_STORE_SETTINGS,
  FRAGRANCES,
  JOURNAL_ARTICLES
} from './config/storeDefaults';
import {
  AdminSessionUser,
  fetchAdminDirectorySnapshot,
  fetchAllAdminReviewsSnapshot,
  fetchPublishedArticleBySlug,
  getCurrentAdminUser,
  isArticleCurrentlyPublic,
  mergeBottleFormatsWithDefaults,
  resetBottleFormatInSupabase,
  resetProductsCatalogOnStore,
  resolveAdminProfile,
  saveBottleFormatToSupabase,
  subscribeAdminAuth,
  subscribeAdminInvites,
  subscribeAdminReviews,
  subscribeAdminUsers,
  subscribeArticles,
  subscribeCoupons,
  subscribeProducts,
  subscribePublicProductReviews,
  subscribeStoreSettings
} from './services/supabaseService';
import {
  AdminInviteRecord,
  AdminRole,
  AdminUserRecord,
  BottleFormatConfig,
  CartItem,
  Coupon,
  CustomerReview,
  Fragrance,
  JournalArticle,
  OccasionCategory,
  StoreSettings,
  VolumeSize
} from './types';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProductTiers } from './components/ProductTiers';
import { ScentLongevityGuide } from './components/ScentLongevityGuide';
import { ShopByOccasionSection } from './components/ShopByOccasionSection';
import { BrandPromise } from './components/BrandPromise';
import { WhatsAppOrderingSection } from './components/WhatsAppOrderingSection';
import { HomeArticlesPreviewSection } from './components/HomeArticlesPreviewSection';
import { DeliveryAndPaymentBanner } from './components/DeliveryAndPaymentBanner';
import { PerfumesPage } from './components/PerfumesPage';
import { ArticlesPage } from './components/ArticlesPage';
import { FragranceDetailModal } from './components/FragranceDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { AboutPage } from './components/AboutPage';
import { OrderInfoPage } from './components/OrderInfoPage';
import { AdminPortal } from './components/admin/AdminPortal';
import { PerzauraLogo } from './components/PerzauraLogo';
import { AuraChatbot } from './components/AuraChatbot';
import { applyArticleSeo, applySectionSeo } from './utils/seo';
import { stripBasePath, withBasePath } from './utils/assetUrl';
import {
  formatLKR,
  getCodLimit,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER
} from './utils/whatsapp';
import { MessageCircle } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [selectedJournalSlug, setSelectedJournalSlug] = useState<string | null>(null);
  const [fetchedArticleBySlug, setFetchedArticleBySlug] = useState<JournalArticle | null>(null);
  const [requestedProductId, setRequestedProductId] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [sessionUser, setSessionUser] = useState<AdminSessionUser | null>(null);

  // Authoritative Supabase Postgres Catalog, Editorial, and Settings State
  // Falls back cleanly to bundled defaults when offline or before Supabase is configured
  const [fragrances, setFragrances] = useState<Fragrance[]>(FRAGRANCES);
  const [articles, setArticles] = useState<JournalArticle[]>(JOURNAL_ARTICLES);
  const [occasions, setOccasions] = useState<OccasionCategory[]>(DEFAULT_OCCASION_CATEGORIES);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [bottleFormats, setBottleFormats] = useState<BottleFormatConfig[]>(DEFAULT_BOTTLE_FORMATS);

  // Customer Reviews (Approved public + Admin moderation view)
  const [publicReviews, setPublicReviews] = useState<CustomerReview[]>([]);
  const [adminReviews, setAdminReviews] = useState<CustomerReview[]>([]);

  // Admin Team & Promo Codes
  const [teamAdmins, setTeamAdmins] = useState<AdminUserRecord[]>([]);
  const [teamInvites, setTeamInvites] = useState<AdminInviteRecord[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Track Admin Authentication & Role State
  useEffect(() => {
    const unsub = subscribeAdminAuth(async (user) => {
      setSessionUser(user);
      if (user) {
        const profile = await resolveAdminProfile(user);
        setAdminRole(profile && profile.active ? profile.role : null);
      } else {
        setAdminRole(null);
      }
    });
    return () => unsub();
  }, []);

  const refreshStoreData = React.useCallback(async () => {
    const activeUser = sessionUser || (await getCurrentAdminUser());
    if (!activeUser) return;
    try {
      if (adminRole === 'admin' || adminRole === 'moderator') {
        const allReviews = await fetchAllAdminReviewsSnapshot();
        setAdminReviews(allReviews);
      }
      if (adminRole === 'admin') {
        const dir = await fetchAdminDirectorySnapshot();
        setTeamAdmins(dir.admins);
        setTeamInvites(dir.invites);
      }
    } catch (err) {
      console.warn('[App] Refresh Supabase admin data notice:', err instanceof Error ? err.message : err);
    }
  }, [adminRole, sessionUser]);

  // Live Supabase Postgres Realtime subscriptions
  useEffect(() => {
    const isCatalogAdmin = adminRole === 'admin' || adminRole === 'catalog_manager';
    const isContentAdmin = adminRole === 'admin' || adminRole === 'content_editor';
    const isModeratorOrAdmin = adminRole === 'admin' || adminRole === 'moderator';
    const isSuperAdmin = adminRole === 'admin';

    const unsubProducts = subscribeProducts(
      isCatalogAdmin,
      (cloudProducts) => {
        if (cloudProducts.length === 0) return;
        setFragrances(cloudProducts);
      },
      (err) => {
        console.warn('Supabase products listener notice:', err.message);
      }
    );

    const unsubArticles = subscribeArticles(
      isContentAdmin,
      (cloudArticles) => {
        if (cloudArticles.length === 0) return;
        setArticles(cloudArticles);
      },
      (err) => {
        console.warn('Supabase articles listener notice:', err.message);
      }
    );

    const unsubStoreSettings = subscribeStoreSettings(
      (cloudSettings) => {
        setStoreSettings(cloudSettings);
        setBottleFormats(
          mergeBottleFormatsWithDefaults(
            cloudSettings.bottleFormats && cloudSettings.bottleFormats.length > 0
              ? cloudSettings.bottleFormats
              : DEFAULT_BOTTLE_FORMATS
          )
        );
        setOccasions(
          cloudSettings.occasionCategories && cloudSettings.occasionCategories.length > 0
            ? cloudSettings.occasionCategories
            : DEFAULT_OCCASION_CATEGORIES
        );
      },
      (err) => {
        console.warn('Supabase store_settings listener notice:', err.message);
      }
    );

    const unsubReviews = subscribePublicProductReviews(
      null,
      (cloudReviews) => {
        setPublicReviews(cloudReviews);
      },
      (err) => {
        console.warn('Supabase public reviews listener notice:', err.message);
      }
    );

    let unsubAdminReviews: (() => void) | null = null;
    let unsubCoupons: (() => void) | null = null;
    let unsubAdmins: (() => void) | null = null;
    let unsubInvites: (() => void) | null = null;

    if (isModeratorOrAdmin) {
      unsubAdminReviews = subscribeAdminReviews(
        (allRevs) => {
          setAdminReviews(allRevs);
        },
        (err) => {
          console.warn('Supabase admin reviews listener notice:', err.message);
        }
      );
      unsubCoupons = subscribeCoupons(
        (cloudCoupons) => {
          setCoupons(cloudCoupons);
        },
        (err) => {
          console.warn('Supabase coupons listener notice:', err.message);
        }
      );
    } else {
      setAdminReviews([]);
      setCoupons([]);
    }

    if (isSuperAdmin) {
      unsubAdmins = subscribeAdminUsers(
        (admins) => setTeamAdmins(admins),
        (err) => console.warn('Supabase admins listener notice:', err.message)
      );
      unsubInvites = subscribeAdminInvites(
        (invites) => setTeamInvites(invites),
        (err) => console.warn('Supabase invites listener notice:', err.message)
      );
    } else {
      setTeamAdmins([]);
      setTeamInvites([]);
    }

    return () => {
      unsubProducts();
      unsubArticles();
      unsubStoreSettings();
      unsubReviews();
      unsubAdminReviews?.();
      unsubCoupons?.();
      unsubAdmins?.();
      unsubInvites?.();
    };
  }, [adminRole]);

  // URL listener for /admin, /journal, /journal/:slug, /editions, /product/:id, /about, and /order-info routing
  useEffect(() => {
    const syncFromPath = () => {
      const hashRoute =
        window.location.hash && window.location.hash.startsWith('#/')
          ? window.location.hash.slice(1)
          : null;
      const rawPath = hashRoute || stripBasePath(window.location.pathname || '/');
      const normalized = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
      const lower = normalized.toLowerCase();

      if (lower === '/admin') {
        setActiveTab('admin');
        setSelectedJournalSlug(null);
        setRequestedProductId(null);
      } else if (lower === '/journal') {
        setActiveTab('journal');
        setSelectedJournalSlug(null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(null);
      } else if (lower.startsWith('/journal/')) {
        const slug = decodeURIComponent(normalized.slice('/journal/'.length));
        setActiveTab('journal');
        setSelectedJournalSlug(slug || null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(null);
      } else if (
        lower.startsWith('/product/') ||
        lower.startsWith('/products/') ||
        lower.startsWith('/perfumes/') ||
        lower.startsWith('/fragrance/')
      ) {
        const prefixLen = normalized.indexOf('/', 1) + 1;
        const pid = decodeURIComponent(normalized.slice(prefixLen)).trim().toLowerCase();
        setActiveTab('editions');
        setSelectedJournalSlug(null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(pid || null);
      } else if (
        lower === '/editions' ||
        lower === '/collection' ||
        lower === '/shop' ||
        lower === '/perfumes'
      ) {
        setActiveTab('editions');
        setSelectedJournalSlug(null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(null);
      } else if (lower === '/about') {
        setActiveTab('about');
        setSelectedJournalSlug(null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(null);
      } else if (lower === '/order-info') {
        setActiveTab('order-info');
        setSelectedJournalSlug(null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(null);
      } else {
        setActiveTab('home');
        setSelectedJournalSlug(null);
        setFetchedArticleBySlug(null);
        setRequestedProductId(null);
      }
    };
    syncFromPath();
    window.addEventListener('popstate', syncFromPath);
    window.addEventListener('hashchange', syncFromPath);
    return () => {
      window.removeEventListener('popstate', syncFromPath);
      window.removeEventListener('hashchange', syncFromPath);
    };
  }, []);

  // Resolve requested slug strictly against published articles (with Supabase slug fallback)
  const resolvedJournalArticle = React.useMemo(() => {
    if (!selectedJournalSlug) return null;
    const target = selectedJournalSlug.toLowerCase();
    const fromStore = articles.find(
      (a) =>
        isArticleCurrentlyPublic(a) &&
        ((a.slug || '').toLowerCase() === target || (a.id || '').toLowerCase() === target)
    );
    if (fromStore) return fromStore;
    if (
      fetchedArticleBySlug &&
      isArticleCurrentlyPublic(fetchedArticleBySlug) &&
      ((fetchedArticleBySlug.slug || '').toLowerCase() === target ||
        (fetchedArticleBySlug.id || '').toLowerCase() === target)
    ) {
      return fetchedArticleBySlug;
    }
    return null;
  }, [selectedJournalSlug, articles, fetchedArticleBySlug]);

  useEffect(() => {
    if (activeTab !== 'journal' || !selectedJournalSlug) return;
    if (resolvedJournalArticle) return;
    let cancelled = false;
    fetchPublishedArticleBySlug(selectedJournalSlug).then((art) => {
      if (!cancelled && art && isArticleCurrentlyPublic(art)) {
        setFetchedArticleBySlug(art);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, selectedJournalSlug, resolvedJournalArticle]);

  // Dynamic SEO title, meta description, canonical URL, Open Graph & Article JSON-LD
  useEffect(() => {
    if (activeTab === 'admin') return;
    if (activeTab === 'journal' && resolvedJournalArticle) {
      applyArticleSeo(resolvedJournalArticle);
    } else if (
      activeTab === 'home' ||
      activeTab === 'editions' ||
      activeTab === 'journal' ||
      activeTab === 'about' ||
      activeTab === 'order-info'
    ) {
      applySectionSeo(activeTab);
    }
  }, [activeTab, resolvedJournalArticle]);

  const pushAppRoute = (routePath: string) => {
    const targetUrl = withBasePath(routePath);
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
  };

  const navigateTab = (tab: string) => {
    setActiveTab(tab);
    setSelectedJournalSlug(null);
    setFetchedArticleBySlug(null);
    setRequestedProductId(null);
    setSelectedFragrance(null);
    if (tab === 'admin') {
      pushAppRoute('/admin');
    } else if (tab === 'journal') {
      pushAppRoute('/journal');
    } else if (tab === 'editions') {
      pushAppRoute('/editions');
    } else if (tab === 'about') {
      pushAppRoute('/about');
    } else if (tab === 'order-info') {
      pushAppRoute('/order-info');
    } else {
      pushAppRoute('/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openJournalArticle = (article: JournalArticle) => {
    const slug = (article.slug || article.id).trim();
    setActiveTab('journal');
    setSelectedJournalSlug(slug);
    setFetchedArticleBySlug(null);
    setRequestedProductId(null);
    pushAppRoute(`/journal/${encodeURIComponent(slug)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openFragranceDetail = (fragrance: Fragrance) => {
    setSelectedFragrance(fragrance);
    const pid = (fragrance.id || fragrance.editionNumber || '').trim().toLowerCase();
    if (pid) {
      setRequestedProductId(pid);
      pushAppRoute(`/product/${encodeURIComponent(pid)}`);
    }
  };

  const closeFragranceDetail = () => {
    setSelectedFragrance(null);
    setRequestedProductId(null);
    const currentPath = stripBasePath(window.location.pathname || '/').toLowerCase();
    if (
      currentPath.startsWith('/product/') ||
      currentPath.startsWith('/products/') ||
      currentPath.startsWith('/perfumes/') ||
      currentPath.startsWith('/fragrance/')
    ) {
      pushAppRoute(activeTab === 'editions' ? '/editions' : '/');
    }
  };

  const handleInternalLinkClick = (href: string) => {
    if (href === '/journal' || href === '/journal/') {
      navigateTab('journal');
    } else if (href.startsWith('/journal/')) {
      const slug = decodeURIComponent(href.slice('/journal/'.length).replace(/\/+$/, ''));
      if (slug) {
        setActiveTab('journal');
        setSelectedJournalSlug(slug);
        setRequestedProductId(null);
        pushAppRoute(`/journal/${encodeURIComponent(slug)}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (
      href.startsWith('/product/') ||
      href.startsWith('/products/') ||
      href.startsWith('/perfumes/')
    ) {
      const pid = decodeURIComponent(href.split('/').filter(Boolean)[1] || '').toLowerCase();
      if (pid) {
        setActiveTab('editions');
        setRequestedProductId(pid);
        pushAppRoute(`/product/${encodeURIComponent(pid)}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (href === '/editions' || href === '/collection' || href === '/shop') {
      navigateTab('editions');
    } else if (href === '/about') {
      navigateTab('about');
    } else if (href === '/order-info') {
      navigateTab('order-info');
    } else {
      navigateTab('home');
    }
  };

  // Bottle format mutations (persisted inside store_settings in Supabase)
  const handleUpdateBottleFormat = async (
    updated: BottleFormatConfig
  ): Promise<{ ok: boolean; cloudSynced: boolean; message: string; savedFormat?: BottleFormatConfig }> => {
    const optimisticNext = mergeBottleFormatsWithDefaults(
      bottleFormats.some((f) => f.id === updated.id)
        ? bottleFormats.map((f) => (f.id === updated.id ? updated : f))
        : [...bottleFormats, updated]
    );
    setBottleFormats(optimisticNext);

    const activeUser = sessionUser || (await getCurrentAdminUser());
    if (!activeUser) {
      return {
        ok: false,
        cloudSynced: false,
        savedFormat: updated,
        message: 'Sign in with an authorized PERZAURA admin account to save Bottle Formats to Supabase.'
      };
    }

    try {
      const saved = await saveBottleFormatToSupabase(updated);
      const syncedNext = mergeBottleFormatsWithDefaults(
        optimisticNext.map((f) => (f.id === saved.id ? saved : f))
      );
      setBottleFormats(syncedNext);
      setStoreSettings((prev) => ({ ...prev, bottleFormats: syncedNext }));
      return {
        ok: true,
        cloudSynced: true,
        savedFormat: saved,
        message: `${saved.sizeLabel} (${saved.formatName}) saved and published live to Supabase.`
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        cloudSynced: false,
        message: `Supabase save failed: ${msg}`
      };
    }
  };

  const handleResetBottleFormat = async (
    id: VolumeSize
  ): Promise<{ ok: boolean; cloudSynced: boolean; message: string; savedFormat?: BottleFormatConfig }> => {
    const def = DEFAULT_BOTTLE_FORMATS.find((d) => d.id === id) || DEFAULT_BOTTLE_FORMATS[0];
    const next = mergeBottleFormatsWithDefaults(
      bottleFormats.some((f) => f.id === id)
        ? bottleFormats.map((f) => (f.id === id ? def : f))
        : [...bottleFormats, def]
    );
    setBottleFormats(next);

    const activeUser = sessionUser || (await getCurrentAdminUser());
    if (!activeUser) {
      return {
        ok: false,
        cloudSynced: false,
        savedFormat: def,
        message: 'Sign in with an authorized PERZAURA admin account to reset Bottle Formats in Supabase.'
      };
    }

    try {
      await resetBottleFormatInSupabase(id);
      setStoreSettings((prev) => ({ ...prev, bottleFormats: next }));
      return {
        ok: true,
        cloudSynced: true,
        savedFormat: def,
        message: `Restored ${def.sizeLabel} to defaults in Supabase.`
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        cloudSynced: false,
        message: `Supabase reset failed: ${msg}`
      };
    }
  };

  // Catalog Admin mutations
  const handleUpdateFragrance = (updated: Fragrance) => {
    setFragrances((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
  };

  const handleUpdateAllFragrances = (next: Fragrance[]) => {
    setFragrances(next);
  };

  const handleAddFragrance = (newF: Fragrance) => {
    setFragrances((prev) => [newF, ...prev]);
  };

  const handleDeleteFragrance = (id: string) => {
    setFragrances((prev) => prev.filter((f) => f.id !== id));
  };

  const handleResetCatalog = async () => {
    setFragrances(FRAGRANCES);
    if (adminRole === 'admin') {
      try {
        const defaults = await resetProductsCatalogOnStore();
        setFragrances(defaults);
      } catch (err) {
        console.warn('Reset catalog notice:', err);
      }
    }
  };

  const handleUpdateArticles = (nextArticles: JournalArticle[]) => {
    setArticles(nextArticles);
  };

  const handleUpdateOccasions = (nextOccasions: OccasionCategory[]) => {
    setOccasions(nextOccasions);
    setStoreSettings((prev) => ({ ...prev, occasionCategories: nextOccasions }));
  };

  const handleUpdateStoreSettings = (nextSettings: StoreSettings) => {
    setStoreSettings(nextSettings);
    if (nextSettings.bottleFormats) {
      setBottleFormats(mergeBottleFormatsWithDefaults(nextSettings.bottleFormats));
    }
    if (nextSettings.occasionCategories) {
      setOccasions(nextSettings.occasionCategories);
    }
  };

  const handleUpdateCoupons = (nextCoupons: Coupon[]) => {
    setCoupons(nextCoupons);
  };

  // Modals & Drawers
  const [selectedFragrance, setSelectedFragrance] = useState<Fragrance | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [spotlightVolume, setSpotlightVolume] = useState<VolumeSize>('30ml');

  // Resolve requested product URL (/product/:id) against active catalog
  useEffect(() => {
    if (!requestedProductId) return;
    const match = fragrances.find(
      (f) =>
        !f.isInactive &&
        (f.id.toLowerCase() === requestedProductId ||
          (f.editionNumber || f.batch || '').toLowerCase() === requestedProductId)
    );
    if (match) {
      setSelectedFragrance(match);
    }
  }, [requestedProductId, fragrances]);

  // Strict In-Memory Cart State (zero localStorage/sessionStorage persistence of customer or bag data)
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const handleAddToCart = (
    fragrance: Fragrance,
    selectedVolume: VolumeSize = '30ml',
    qty: number = 1
  ) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.fragrance.id === fragrance.id && item.selectedVolume === selectedVolume
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qty
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${fragrance.id}-${selectedVolume}-${Date.now()}`,
          fragrance,
          selectedVolume,
          price: fragrance.prices[selectedVolume],
          quantity: qty
        }
      ];
    });
    setCartOpen(true);
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleUpdateCartQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => {
          if (i.id === id) {
            const nextQty = i.quantity + delta;
            return nextQty > 0 ? { ...i, quantity: nextQty } : null;
          }
          return i;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  if (activeTab === 'admin') {
    return (
      <AdminPortal
        fragrances={fragrances}
        onUpdateFragrance={handleUpdateFragrance}
        onUpdateFragrances={handleUpdateAllFragrances}
        onAddFragrance={handleAddFragrance}
        onDeleteFragrance={handleDeleteFragrance}
        onResetCatalog={handleResetCatalog}
        onCloseAdmin={() => navigateTab('home')}
        articles={articles}
        onUpdateArticles={handleUpdateArticles}
        occasions={occasions}
        onUpdateOccasions={handleUpdateOccasions}
        reviews={adminReviews.length > 0 ? adminReviews : publicReviews}
        storeSettings={storeSettings}
        onUpdateStoreSettings={handleUpdateStoreSettings}
        coupons={coupons}
        onUpdateCoupons={handleUpdateCoupons}
        bottleFormats={bottleFormats}
        onUpdateBottleFormat={handleUpdateBottleFormat}
        onResetBottleFormat={handleResetBottleFormat}
        teamAdmins={teamAdmins}
        teamInvites={teamInvites}
        onRefreshStoreData={refreshStoreData}
      />
    );
  }

  const footerWaNum = (storeSettings.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  const footerWaDisplay = storeSettings.whatsappDisplay || WHATSAPP_DISPLAY;
  const codLimit = getCodLimit(storeSettings);

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F8F8F7] font-sans-clean selection:bg-[#C5A059]/25 selection:text-[#FFFFFF] relative overflow-x-hidden">
      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={navigateTab}
        cartCount={cartItems.reduce((a, b) => a + b.quantity, 0)}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Main Content */}
      <main>
        {/* HOMEPAGE: Focused Editorial Alternating Cadence */}
        {activeTab === 'home' && (
          <>
            {/* 1. Deep Charcoal Hero */}
            <Hero
              onShopClick={() => {
                const el = document.getElementById('z-collection-section');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                } else {
                  navigateTab('editions');
                }
              }}
              homepageConfig={storeSettings.homepageConfig}
            />

            {/* 2. Warm Ivory Z Collection */}
            <ProductTiers
              fragrances={fragrances}
              reviews={publicReviews}
              onSelectFragrance={openFragranceDetail}
              onAddToCart={(f, vol) => handleAddToCart(f, vol, 1)}
              onViewAllShop={() => navigateTab('editions')}
            />

            {/* 3. Dark Bottle-Size Experience */}
            <ScentLongevityGuide
              bottleFormats={bottleFormats}
              selectedVolume={spotlightVolume}
              onSelectVolume={setSpotlightVolume}
            />

            {/* 4. Warm Ivory Shop by Occasion */}
            <ShopByOccasionSection
              occasions={occasions}
              fragrances={fragrances}
              reviews={publicReviews}
              onSelectFragrance={openFragranceDetail}
              onAddToCart={(f, vol) => handleAddToCart(f, vol, 1)}
            />

            {/* 5. Dark Short Brand Promise */}
            <BrandPromise
              lead={storeSettings.homepageConfig.brandStatementLead}
              body={storeSettings.homepageConfig.brandStatementBody}
              onLearnMore={() => navigateTab('about')}
            />

            {/* 6. Warm Ivory WhatsApp Ordering Explanation */}
            <WhatsAppOrderingSection
              onOpenCart={() => setCartOpen(true)}
              storeSettings={storeSettings}
            />

            {/* 7. Restrained Editorial Journal Preview */}
            <HomeArticlesPreviewSection
              articles={articles}
              onSelectArticle={openJournalArticle}
              onNavigateToJournal={() => navigateTab('journal')}
            />

            {/* 8. Soft Charcoal Delivery & Policy Summary */}
            <DeliveryAndPaymentBanner
              onOpenOrderInfo={() => navigateTab('order-info')}
              storeSettings={storeSettings}
            />
          </>
        )}

        {/* DEDICATED SHOP / Z COLLECTION PAGE */}
        {activeTab === 'editions' && (
          <PerfumesPage
            fragrances={fragrances}
            bottleFormats={bottleFormats}
            occasions={occasions}
            reviews={publicReviews}
            onSelectFragrance={openFragranceDetail}
            onAddToCart={(f, vol) => handleAddToCart(f, vol, 1)}
          />
        )}

        {/* DEDICATED PERZAURA JOURNAL PAGE (/journal & /journal/:slug) */}
        {activeTab === 'journal' && (
          <ArticlesPage
            articles={articles}
            allFragrances={fragrances}
            storeSettings={storeSettings}
            selectedArticle={resolvedJournalArticle}
            requestedSlug={selectedJournalSlug}
            onSelectArticle={openJournalArticle}
            onBackToJournal={() => navigateTab('journal')}
            onExploreCollection={() => navigateTab('editions')}
            onSelectFragrance={openFragranceDetail}
            onAddToCart={(f, vol) => handleAddToCart(f, vol, 1)}
            onInternalLinkClick={handleInternalLinkClick}
          />
        )}

        {/* DEDICATED ABOUT PAGE */}
        {activeTab === 'about' && (
          <AboutPage
            config={storeSettings.aboutConfig}
            storeSettings={storeSettings}
            onShopClick={() => navigateTab('editions')}
            onOpenJournal={() => navigateTab('journal')}
          />
        )}

        {/* DEDICATED ORDER INFORMATION PAGE */}
        {activeTab === 'order-info' && <OrderInfoPage storeSettings={storeSettings} />}
      </main>

      {/* Fragrance Detail Modal */}
      <FragranceDetailModal
        fragrance={
          selectedFragrance
            ? fragrances.find((f) => f.id === selectedFragrance.id) || selectedFragrance
            : null
        }
        onClose={closeFragranceDetail}
        onAddToCart={handleAddToCart}
        allFragrances={fragrances}
        onSelectFragrance={openFragranceDetail}
        bottleFormats={bottleFormats}
        occasions={occasions}
        reviews={publicReviews}
        storeSettings={storeSettings}
      />

      {/* Order Bag & Transient WhatsApp Checkout Drawer */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        onRemoveItem={handleRemoveCartItem}
        onUpdateQuantity={handleUpdateCartQuantity}
        onClearCart={handleClearCart}
        storeSettings={storeSettings}
        coupons={coupons}
      />

      {/* Optional Floating Aura Concierge (Controlled from Store Settings) */}
      {storeSettings.conciergeVisible !== false && (
        <AuraChatbot
          isOpen={chatbotOpen}
          onClose={() => setChatbotOpen(false)}
          onOpen={() => setChatbotOpen(true)}
          fragrances={fragrances}
          occasions={occasions}
          storeSettings={storeSettings}
          onAddToCart={(f, vol) => handleAddToCart(f, vol, 1)}
          onSelectFragrance={openFragranceDetail}
        />
      )}

      {/* Black & Silver Footer (No Admin Link Exposed) */}
      <footer className="bg-[#0B0B0C] text-[#F8F8F7] border-t border-[#26272B] py-14 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <PerzauraLogo
                size="md"
                showTagline={true}
                theme="dark"
                className="!items-start"
              />
              <p className="font-sans-clean text-xs text-[#A8AAB0] leading-relaxed">
                {storeSettings.footerDescription ||
                  'Modern luxury Extrait de Parfum crafted with fine perfume oils imported from Germany.'}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-cinzel text-xs font-semibold text-[#FFFFFF] uppercase tracking-[0.2em]">
                Navigation
              </h4>
              <ul className="space-y-2 text-xs text-[#A8AAB0]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTab('home')}
                    className="hover:text-[#C5A059] transition-colors cursor-pointer"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTab('editions')}
                    className="hover:text-[#C5A059] transition-colors cursor-pointer"
                  >
                    Shop / Z Collection
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTab('journal')}
                    className="hover:text-[#C5A059] transition-colors cursor-pointer"
                  >
                    PERZAURA Journal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTab('about')}
                    className="hover:text-[#C5A059] transition-colors cursor-pointer"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTab('order-info')}
                    className="hover:text-[#C5A059] transition-colors cursor-pointer"
                  >
                    Order Information
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-cinzel text-xs font-semibold text-[#FFFFFF] uppercase tracking-[0.2em]">
                Delivery &amp; Payment
              </h4>
              <ul className="space-y-2 text-xs text-[#A8AAB0]">
                <li>
                  Colombo 1–15: {storeSettings.colomboTimeline} (
                  {formatLKR(storeSettings.colomboFeeLKR)})
                </li>
                <li>
                  Colombo Suburbs: {storeSettings.colomboSuburbsTimeline || storeSettings.colomboTimeline} (
                  {formatLKR(storeSettings.colomboSuburbsFeeLKR ?? 425)})
                </li>
                <li>
                  Outstation: {storeSettings.islandwideTimeline} (
                  {formatLKR(storeSettings.islandwideFeeLKR)})
                </li>
                <li>Bank transfer &amp; Cash on delivery (up to {formatLKR(codLimit)})</li>
                <li>Unopened exchange / return within 7 days</li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-cinzel text-xs font-semibold text-[#FFFFFF] uppercase tracking-[0.2em]">
                WhatsApp Concierge
              </h4>
              <p className="text-xs text-[#A8AAB0]">
                {storeSettings.careHoursLabel} Sri Lanka client care ({footerWaDisplay}).{' '}
                {storeSettings.responseSlaLabel}
              </p>
              <a
                href={`https://wa.me/${footerWaNum}?text=${encodeURIComponent(
                  'Hello PERZAURA, I would like to place an order.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-[#121214] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#C5A059]" />
                <span>WhatsApp ({footerWaDisplay})</span>
              </a>
            </div>
          </div>

          <div className="pt-8 border-t border-[#26272B] flex flex-col sm:flex-row items-center justify-between text-[11px] text-[#A8AAB0] gap-3">
            <span>© 2026 PERZAURA SRI LANKA. ALL RIGHTS RESERVED.</span>
            <span>Extrait de Parfum • German Perfume Oils • Z Collection</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
