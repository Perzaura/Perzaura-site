import React, { useState, useEffect } from 'react';
import {
  AdminInviteRecord,
  AdminRole,
  AdminUserRecord,
  BottleFormatConfig,
  Coupon,
  CustomerReview,
  Fragrance,
  JournalArticle,
  OccasionCategory,
  SizeAvailabilityStatus,
  StoreSettings,
  VolumeSize
} from '../../types';
import { DEFAULT_BOTTLE_FORMATS } from '../../config/storeDefaults';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  ADMIN_ROLE_DEFINITIONS,
  AdminSessionUser,
  deleteCouponFromSupabase,
  deleteProductFromSupabase,
  getAuthCallbackErrorFromUrl,
  normalizeCouponCode,
  normalizeSizeAvailability,
  resolveAdminProfileWithDiagnostics,
  saveBulkProductsToStore,
  saveCouponToSupabase,
  saveProductToSupabase,
  seedInitialSupabaseData,
  sendAdminMagicLink,
  signInAdminWithGoogle,
  signInAdminWithPassword,
  signOutAdmin,
  subscribeAdminAuth,
  syncCatalogProductsToSupabase,
  verifyAdminEmailOtp
} from '../../services/supabaseService';
import { uploadBottleImage } from '../../services/supabaseStorageService';
import { formatLKR, getEffectiveCompareAtPrice } from '../../utils/whatsapp';
import { resolveAssetUrl } from '../../utils/assetUrl';
import { PerzauraLogo } from '../PerzauraLogo';
import { ProductEditorModal } from './ProductEditorModal';
import { OccasionsManagerTab } from './OccasionsManagerTab';
import { ArticlesCmsTab } from './ArticlesCmsTab';
import { ReviewsModerationTab } from './ReviewsModerationTab';
import { StoreSettingsTab } from './StoreSettingsTab';
import { TeamRolesTab } from './TeamRolesTab';
import {
  exportInventoryToExcel,
  exportMasterAtelierExcel,
  exportProductsToExcel,
  parseInventoryExcel,
  parseProductsExcel
} from '../../services/excelService';
import {
  ArrowLeft,
  BookOpen,
  Boxes,
  CheckCheck,
  Cloud,
  Compass,
  Database,
  Download,
  Edit2,
  FileSpreadsheet,
  Home,
  Info,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Users
} from 'lucide-react';

interface AdminPortalProps {
  fragrances: Fragrance[];
  onUpdateFragrance: (updated: Fragrance) => void;
  onUpdateFragrances: (fragrances: Fragrance[]) => void;
  onAddFragrance: (newFragrance: Fragrance) => void;
  onDeleteFragrance: (id: string) => void;
  onResetCatalog: () => void;
  onCloseAdmin: () => void;
  articles: JournalArticle[];
  onUpdateArticles: (articles: JournalArticle[]) => void;
  occasions: OccasionCategory[];
  onUpdateOccasions: (occasions: OccasionCategory[]) => void;
  reviews: CustomerReview[];
  storeSettings: StoreSettings;
  onUpdateStoreSettings: (settings: StoreSettings) => void;
  coupons: Coupon[];
  onUpdateCoupons: (coupons: Coupon[]) => void;
  bottleFormats: BottleFormatConfig[];
  onUpdateBottleFormat: (
    format: BottleFormatConfig
  ) => Promise<{ ok: boolean; cloudSynced: boolean; message: string; savedFormat?: BottleFormatConfig }>;
  onResetBottleFormat: (
    id: VolumeSize
  ) => Promise<{ ok: boolean; cloudSynced: boolean; message: string; savedFormat?: BottleFormatConfig }>;
  teamAdmins?: AdminUserRecord[];
  teamInvites?: AdminInviteRecord[];
  onRefreshStoreData?: () => Promise<void> | void;
}

type TabType =
  | 'overview'
  | 'catalog'
  | 'stock'
  | 'formats'
  | 'occasions'
  | 'articles'
  | 'reviews'
  | 'homepage'
  | 'about'
  | 'settings'
  | 'coupons'
  | 'team';

const ROLE_ALLOWED_TABS: Record<AdminRole, TabType[]> = {
  admin: [
    'overview',
    'catalog',
    'stock',
    'formats',
    'occasions',
    'articles',
    'reviews',
    'homepage',
    'about',
    'settings',
    'coupons',
    'team'
  ],
  catalog_manager: [
    'overview',
    'catalog',
    'stock',
    'formats',
    'occasions'
  ],
  content_editor: ['overview', 'articles', 'homepage', 'about'],
  moderator: ['overview', 'reviews', 'coupons']
};

const VOLUMES: VolumeSize[] = ['10ml', '30ml', '50ml'];

export const AdminPortal: React.FC<AdminPortalProps> = ({
  fragrances,
  onUpdateFragrance,
  onUpdateFragrances,
  onAddFragrance,
  onDeleteFragrance,
  onResetCatalog,
  onCloseAdmin,
  articles,
  onUpdateArticles,
  occasions,
  onUpdateOccasions,
  reviews,
  storeSettings,
  onUpdateStoreSettings,
  coupons,
  onUpdateCoupons,
  bottleFormats,
  onUpdateBottleFormat,
  onResetBottleFormat,
  teamAdmins,
  teamInvites,
  onRefreshStoreData
}) => {
  const [cloudUser, setCloudUser] = useState<AdminSessionUser | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUserRecord | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [sendingMagicLink, setSendingMagicLink] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [magicLinkTargetUrl, setMagicLinkTargetUrl] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [globalNotice, setGlobalNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);

  // Product Editor Modal
  const [editingFragrance, setEditingFragrance] = useState<Fragrance | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);

  // Bottle Format Editor (per-volume draft preservation so switching sizes never discards unsaved edits)
  const buildFormatMap = (list: BottleFormatConfig[]): Record<VolumeSize, BottleFormatConfig> => {
    const getByVol = (vol: VolumeSize): BottleFormatConfig =>
      list.find((f) => f.id === vol) ||
      DEFAULT_BOTTLE_FORMATS.find((d) => d.id === vol) ||
      DEFAULT_BOTTLE_FORMATS[0];
    return {
      '10ml': { ...getByVol('10ml') },
      '30ml': { ...getByVol('30ml') },
      '50ml': { ...getByVol('50ml') }
    };
  };

  const effectiveFormats = bottleFormats.length > 0 ? bottleFormats : DEFAULT_BOTTLE_FORMATS;
  const [selectedFormatId, setSelectedFormatId] = useState<VolumeSize>('30ml');
  const [formatDrafts, setFormatDrafts] = useState<Record<VolumeSize, BottleFormatConfig>>(() =>
    buildFormatMap(effectiveFormats)
  );
  const [dirtyFormats, setDirtyFormats] = useState<Record<VolumeSize, boolean>>({
    '10ml': false,
    '30ml': false,
    '50ml': false
  });
  const [formatSaving, setFormatSaving] = useState(false);
  const [formatUploading, setFormatUploading] = useState(false);
  const [formatFeedback, setFormatFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const formatDraft = formatDrafts[selectedFormatId] || DEFAULT_BOTTLE_FORMATS[1];
  const setFormatDraft = (
    updater: BottleFormatConfig | ((prev: BottleFormatConfig) => BottleFormatConfig)
  ) => {
    setFormatDrafts((prev) => {
      const current = prev[selectedFormatId] || DEFAULT_BOTTLE_FORMATS[1];
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [selectedFormatId]: next };
    });
    setDirtyFormats((prev) => (prev[selectedFormatId] ? prev : { ...prev, [selectedFormatId]: true }));
    setFormatFeedback(null);
  };

  // Coupons form state
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponValue, setNewCouponValue] = useState<number>(10);
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponMinSpend, setNewCouponMinSpend] = useState<string>('');
  const [newCouponMaxDiscount, setNewCouponMaxDiscount] = useState<string>('');
  const [newCouponExpiry, setNewCouponExpiry] = useState<string>('');
  const [newCouponUsageLimit, setNewCouponUsageLimit] = useState<string>('');
  const [couponSaving, setCouponSaving] = useState(false);

  useEffect(() => {
    const unsub = subscribeAdminAuth(async (user) => {
      setCloudUser(user);
      if (user) {
        const { profile, diagnostic } = await resolveAdminProfileWithDiagnostics(user);
        const ok = Boolean(profile && profile.active);
        setAdminProfile(profile);
        setIsAuthorizedAdmin(ok);
        if (!ok) {
          const reason = diagnostic?.permissionError
            ? ` Permission error querying ${diagnostic.authorizationTable}: ${diagnostic.errorMessage || diagnostic.errorCode || '42501'}`
            : diagnostic && !diagnostic.matchingRowFound
              ? ` No active row found in ${diagnostic.authorizationTable} for user_id ${diagnostic.authenticatedUserId}.`
              : '';
          setAuthError(
            `Access restricted. Signed in email (${user.email}) has not been assigned an active admin or team role.${reason}`
          );
        } else {
          setAuthError('');
        }
      } else {
        setAdminProfile(null);
        setIsAuthorizedAdmin(false);
        const urlAuthErr = getAuthCallbackErrorFromUrl();
        if (urlAuthErr) {
          setAuthError(`Email/OAuth verification failed: ${urlAuthErr}`);
        }
      }
      setCheckingAuth(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const role: AdminRole = adminProfile?.role || 'moderator';
    const allowed = ROLE_ALLOWED_TABS[role] || ['overview'];
    if (!allowed.includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [adminProfile, activeTab]);

  useEffect(() => {
    const incomingMap = buildFormatMap(effectiveFormats);
    setFormatDrafts((prev) => ({
      '10ml': dirtyFormats['10ml'] ? prev['10ml'] : incomingMap['10ml'],
      '30ml': dirtyFormats['30ml'] ? prev['30ml'] : incomingMap['30ml'],
      '50ml': dirtyFormats['50ml'] ? prev['50ml'] : incomingMap['50ml']
    }));
  }, [bottleFormats]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setAuthError('');
    try {
      const user = await signInAdminWithPassword(loginEmail, loginPassword);
      const { profile, diagnostic } = await resolveAdminProfileWithDiagnostics(user);
      const ok = Boolean(profile && profile.active);
      setAdminProfile(profile);
      setIsAuthorizedAdmin(ok);
      if (!ok) {
        await signOutAdmin();
        const reason = diagnostic?.permissionError
          ? ` Permission error querying ${diagnostic.authorizationTable}: ${diagnostic.errorMessage || diagnostic.errorCode || '42501'}`
          : diagnostic && !diagnostic.matchingRowFound
            ? ` No active row found in ${diagnostic.authorizationTable} for user_id ${diagnostic.authenticatedUserId}.`
            : '';
        setAuthError(
          `Access restricted. Signed in email (${user.email}) has not been assigned an active admin or team role.${reason}`
        );
      } else {
        setLoginEmail('');
        setLoginPassword('');
        onRefreshStoreData?.();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Email/password sign-in could not complete.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError('');
    setAuthNotice('');
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in could not start.');
      setSigningIn(false);
    }
  };

  const handleMagicLinkLogin = async () => {
    setSendingMagicLink(true);
    setAuthError('');
    setAuthNotice('');
    try {
      const targetUrl = await sendAdminMagicLink(loginEmail);
      setMagicLinkSent(true);
      setMagicLinkTargetUrl(targetUrl);
      setAuthNotice(
        'Email sent. Click the verification link in your inbox, or enter the 6-digit verification code below if your email includes one.'
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send email login link.');
    } finally {
      setSendingMagicLink(false);
    }
  };

  const handleVerifyOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingOtp(true);
    setAuthError('');
    try {
      const user = await verifyAdminEmailOtp(loginEmail, otpCode);
      const { profile, diagnostic } = await resolveAdminProfileWithDiagnostics(user);
      const ok = Boolean(profile && profile.active);
      setAdminProfile(profile);
      setIsAuthorizedAdmin(ok);
      if (!ok) {
        await signOutAdmin();
        const reason = diagnostic?.permissionError
          ? ` Permission error querying ${diagnostic.authorizationTable}: ${diagnostic.errorMessage || diagnostic.errorCode || '42501'}`
          : diagnostic && !diagnostic.matchingRowFound
            ? ` No active row found in ${diagnostic.authorizationTable} for user_id ${diagnostic.authenticatedUserId}.`
            : '';
        setAuthError(
          `Access restricted. Signed in email (${user.email}) has not been assigned an active admin or team role.${reason}`
        );
      } else {
        setLoginEmail('');
        setLoginPassword('');
        setOtpCode('');
        setMagicLinkSent(false);
        setAuthNotice('');
        onRefreshStoreData?.();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Email verification code check failed.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setLoginEmail('');
    setLoginPassword('');
    setAdminProfile(null);
    setIsAuthorizedAdmin(false);
  };

  const handleSeedCloudSupabase = async () => {
    setSeedingCloud(true);
    setGlobalNotice(null);
    try {
      const summary = await seedInitialSupabaseData();
      await onRefreshStoreData?.();
      setGlobalNotice({
        type: 'success',
        message: `Synced defaults to Supabase: ${summary.products} Z10–Z19 products, ${summary.occasions} occasions, ${summary.articles} journal stories, and ${summary.formats} bottle formats.`
      });
    } catch (err) {
      setGlobalNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Database sync failed.'
      });
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleSyncCatalogCloud = async () => {
    setSeedingCloud(true);
    setGlobalNotice(null);
    try {
      const res = await syncCatalogProductsToSupabase(fragrances);
      await onRefreshStoreData?.();
      if (res.failed > 0) {
        setGlobalNotice({
          type: 'error',
          message: `Synced ${res.synced} products to Supabase; ${res.failed} failed (${res.errors[0]}).`
        });
      } else {
        setGlobalNotice({
          type: 'success',
          message: `Synced all ${res.synced} Z Collection products & fragrance notes to Supabase.`
        });
      }
    } catch (err) {
      setGlobalNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Supabase catalog sync failed.'
      });
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleSaveProduct = async (product: Fragrance) => {
    const editionLabel = /^edition\b/i.test((product.editionNumber || '').trim())
      ? product.editionNumber.trim()
      : `Edition ${(product.editionNumber || product.batch || '').trim()}`;
    const inspiredLabel = /^inspired\s+by\b/i.test((product.name || '').trim())
      ? product.name.trim()
      : `Inspired by ${product.name.trim()}`;

    let resolvedProduct = product;
    if (isAuthorizedAdmin) {
      resolvedProduct = await saveProductToSupabase(product);
      setGlobalNotice({
        type: 'success',
        message: `${editionLabel} (${inspiredLabel}) saved to Supabase.`
      });
    }
    if (fragrances.some((f) => f.id === resolvedProduct.id)) {
      onUpdateFragrance(resolvedProduct);
    } else {
      onAddFragrance(resolvedProduct);
    }
    if (isAuthorizedAdmin) {
      await onRefreshStoreData?.();
    }
  };

  const handleDeleteProduct = async (f: Fragrance) => {
    onDeleteFragrance(f.id);
    if (isAuthorizedAdmin) {
      try {
        await deleteProductFromSupabase(f.id);
        setGlobalNotice({
          type: 'success',
          message: `Deleted Edition ${f.editionNumber} (Inspired by ${f.name}) from Supabase.`
        });
      } catch (err) {
        setGlobalNotice({
          type: 'error',
          message: err instanceof Error ? err.message : 'Delete failed.'
        });
      }
    }
  };

  const handleQuickAvailabilityChange = async (
    f: Fragrance,
    vol: VolumeSize,
    status: SizeAvailabilityStatus,
    quantity?: number
  ) => {
    const normalized = normalizeSizeAvailability(f);
    const updated: Fragrance = {
      ...f,
      sizeAvailability: {
        ...normalized,
        [vol]: {
          ...normalized[vol],
          status,
          ...(typeof quantity === 'number' ? { quantity: Math.max(0, quantity) } : {})
        }
      },
      stock: {
        '10ml':
          vol === '10ml' && typeof quantity === 'number'
            ? Math.max(0, quantity)
            : normalized['10ml'].quantity ?? 0,
        '30ml':
          vol === '30ml' && typeof quantity === 'number'
            ? Math.max(0, quantity)
            : normalized['30ml'].quantity ?? 0,
        '50ml':
          vol === '50ml' && typeof quantity === 'number'
            ? Math.max(0, quantity)
            : normalized['50ml'].quantity ?? 0
      }
    };
    onUpdateFragrance(updated);
    if (isAuthorizedAdmin) {
      try {
        await saveProductToSupabase(updated);
      } catch (err) {
        setGlobalNotice({
          type: 'error',
          message: err instanceof Error ? err.message : 'Failed to sync stock update.'
        });
      }
    }
  };

  const handleBottleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormatUploading(true);
    setFormatFeedback(null);
    try {
      const asset = await uploadBottleImage(selectedFormatId, file);
      setFormatDraft((prev) => ({
        ...prev,
        bottleImage: asset.downloadUrl,
        bottleImageStoragePath: asset.storagePath
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Supabase Storage upload failed.';
      setFormatFeedback({ type: 'error', message: msg });
      setGlobalNotice({ type: 'error', message: msg });
    } finally {
      setFormatUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveFormat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormatSaving(true);
    setGlobalNotice(null);
    setFormatFeedback(null);
    try {
      const result = await onUpdateBottleFormat(formatDraft);
      if (result.ok) {
        setDirtyFormats((prev) => ({ ...prev, [selectedFormatId]: false }));
        if (result.savedFormat) {
          setFormatDrafts((prev) => ({
            ...prev,
            [selectedFormatId]: result.savedFormat as BottleFormatConfig
          }));
        }
      }
      const notice = {
        type: result.ok ? ('success' as const) : ('error' as const),
        message: result.message
      };
      setFormatFeedback(notice);
      setGlobalNotice(notice);
    } catch (err) {
      const notice = {
        type: 'error' as const,
        message: err instanceof Error ? err.message : 'Failed to save bottle format.'
      };
      setFormatFeedback(notice);
      setGlobalNotice(notice);
    } finally {
      setFormatSaving(false);
    }
  };

  const handleSaveAllDirtyFormats = async () => {
    const dirtyVols = VOLUMES.filter((v) => dirtyFormats[v]);
    const targets = dirtyVols.length > 0 ? dirtyVols : [selectedFormatId];
    setFormatSaving(true);
    setGlobalNotice(null);
    setFormatFeedback(null);
    try {
      const savedLabels: string[] = [];
      for (const vol of targets) {
        const res = await onUpdateBottleFormat(formatDrafts[vol]);
        if (!res.ok) {
          const errNotice = { type: 'error' as const, message: res.message };
          setFormatFeedback(errNotice);
          setGlobalNotice(errNotice);
          return;
        }
        setDirtyFormats((prev) => ({ ...prev, [vol]: false }));
        if (res.savedFormat) {
          setFormatDrafts((prev) => ({
            ...prev,
            [vol]: res.savedFormat as BottleFormatConfig
          }));
        }
        savedLabels.push(formatDrafts[vol].sizeLabel);
      }
      const okNotice = {
        type: 'success' as const,
        message: `Saved ${savedLabels.join(', ')} bottle format${savedLabels.length > 1 ? 's' : ''} live to Supabase.`
      };
      setFormatFeedback(okNotice);
      setGlobalNotice(okNotice);
    } catch (err) {
      const errNotice = {
        type: 'error' as const,
        message: err instanceof Error ? err.message : 'Failed to save bottle formats.'
      };
      setFormatFeedback(errNotice);
      setGlobalNotice(errNotice);
    } finally {
      setFormatSaving(false);
    }
  };

  const resetCouponForm = () => {
    setEditingCouponId(null);
    setNewCouponCode('');
    setNewCouponValue(10);
    setNewCouponType('percentage');
    setNewCouponMinSpend('');
    setNewCouponMaxDiscount('');
    setNewCouponExpiry('');
    setNewCouponUsageLimit('');
  };

  const handleEditCoupon = (c: Coupon) => {
    setEditingCouponId(c.id);
    setNewCouponCode(c.code);
    setNewCouponType(c.type);
    setNewCouponValue(c.value);
    setNewCouponMinSpend(c.minSpendLKR ? String(c.minSpendLKR) : '');
    setNewCouponMaxDiscount(c.maxDiscountLKR ? String(c.maxDiscountLKR) : '');
    setNewCouponExpiry(c.expiryDate || '');
    setNewCouponUsageLimit(c.usageLimit ? String(c.usageLimit) : '');
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = normalizeCouponCode(newCouponCode);
    if (cleanCode.length < 2) {
      setGlobalNotice({
        type: 'error',
        message: 'Promo code must be at least 2 characters (letters, numbers, - or _).'
      });
      return;
    }

    const numericValue = Math.max(0, Number(newCouponValue) || 0);
    if (numericValue <= 0) {
      setGlobalNotice({
        type: 'error',
        message: 'Discount value must be greater than zero.'
      });
      return;
    }
    if (newCouponType === 'percentage' && numericValue > 100) {
      setGlobalNotice({
        type: 'error',
        message: 'Percentage discount cannot exceed 100%.'
      });
      return;
    }

    const existing = editingCouponId
      ? coupons.find((x) => x.id === editingCouponId)
      : coupons.find((x) => normalizeCouponCode(x.code) === cleanCode);

    const minSpendNum = Number(newCouponMinSpend);
    const maxDiscNum = Number(newCouponMaxDiscount);
    const usageLimitNum = Number(newCouponUsageLimit);

    const draft: Coupon = {
      id: cleanCode,
      code: cleanCode,
      type: newCouponType,
      value: newCouponType === 'percentage' ? Math.min(100, Math.round(numericValue)) : Math.round(numericValue),
      ...(Number.isFinite(minSpendNum) && minSpendNum > 0 ? { minSpendLKR: Math.round(minSpendNum) } : {}),
      ...(newCouponType === 'percentage' && Number.isFinite(maxDiscNum) && maxDiscNum > 0
        ? { maxDiscountLKR: Math.round(maxDiscNum) }
        : {}),
      ...(newCouponExpiry.trim() ? { expiryDate: newCouponExpiry.trim() } : {}),
      ...(Number.isFinite(usageLimitNum) && usageLimitNum > 0
        ? { usageLimit: Math.round(usageLimitNum) }
        : {}),
      ...(typeof existing?.usedCount === 'number' ? { usedCount: existing.usedCount } : {}),
      isActive: existing ? existing.isActive : true
    };

    setCouponSaving(true);
    setGlobalNotice(null);
    try {
      let savedCoupon = draft;
      if (isAuthorizedAdmin) {
        savedCoupon = await saveCouponToSupabase(draft);
        if (editingCouponId && editingCouponId !== savedCoupon.id) {
          await deleteCouponFromSupabase(editingCouponId);
        }
      }

      const filtered = coupons.filter(
        (x) => x.id !== editingCouponId && normalizeCouponCode(x.code) !== savedCoupon.id
      );
      onUpdateCoupons([savedCoupon, ...filtered]);
      resetCouponForm();
      setGlobalNotice({
        type: 'success',
        message: `Promo code ${savedCoupon.code} ${editingCouponId ? 'updated' : 'published'} in Supabase.`
      });
    } catch (err) {
      setGlobalNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save promo code.'
      });
    } finally {
      setCouponSaving(false);
    }
  };

  const handleToggleCouponActive = async (c: Coupon) => {
    const updated: Coupon = { ...c, isActive: !c.isActive };
    onUpdateCoupons(coupons.map((x) => (x.id === c.id ? updated : x)));
    if (isAuthorizedAdmin) {
      try {
        await saveCouponToSupabase(updated);
        setGlobalNotice({
          type: 'success',
          message: `Promo code ${updated.code} is now ${updated.isActive ? 'active' : 'paused'}.`
        });
      } catch (err) {
        setGlobalNotice({
          type: 'error',
          message: err instanceof Error ? err.message : 'Failed to update promo code status.'
        });
      }
    }
  };

  const handleDeleteCoupon = async (c: Coupon) => {
    onUpdateCoupons(coupons.filter((x) => x.id !== c.id));
    if (editingCouponId === c.id) {
      resetCouponForm();
    }
    if (isAuthorizedAdmin) {
      try {
        await deleteCouponFromSupabase(c.id);
        setGlobalNotice({
          type: 'success',
          message: `Promo code ${c.code} removed from Supabase.`
        });
      } catch (err) {
        setGlobalNotice({
          type: 'error',
          message: err instanceof Error ? err.message : 'Failed to remove promo code.'
        });
      }
    }
  };

  // Loading auth gate
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-[#F8F8F7] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#C5A059] mx-auto" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#A8AAB0]">
            Verifying PERZAURA Admin Session...
          </p>
        </div>
      </div>
    );
  }

  // Verified Supabase Admin Sign-In Gate
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-[#F8F8F7] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#121214] border border-[#26272B] space-y-6 text-center shadow-2xl">
          <PerzauraLogo size="md" showTagline={true} theme="dark" />

          <div className="space-y-2 pt-2">
            <div className="w-11 h-11 rounded-xl bg-[#17171A] border border-[#C5A059]/60 flex items-center justify-center mx-auto text-[#C5A059]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-cinzel text-2xl font-semibold text-[#FFFFFF]">
              PERZAURA Admin Portal
            </h1>
            <p className="text-xs text-[#A8AAB0] leading-relaxed">
              Sign in with your authorized Supabase admin account to access your assigned workspace modules (Super Admin, Catalog Manager, Content Editor, or Moderator).
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-600/60 text-xs text-amber-100 text-left space-y-1">
              <p className="font-semibold text-[#C5A059]">Supabase Environment Variables Required</p>
              <p>
                Set <span className="font-mono">VITE_SUPABASE_URL</span> and{' '}
                <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> in your environment, then execute{' '}
                <span className="font-mono">supabase/schema.sql</span>,{' '}
                <span className="font-mono">rls.sql</span>, and{' '}
                <span className="font-mono">seed.sql</span>.
              </p>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-700/60 text-xs text-red-200 text-left">
              {authError}
            </div>
          )}

          {authNotice && (
            <div className="p-3 rounded-xl bg-[#17171A] border border-[#C5A059] text-xs text-[#FFFFFF] text-left space-y-2">
              <p>{authNotice}</p>
              {magicLinkTargetUrl && (
                <p className="text-[11px] text-[#A8AAB0] leading-relaxed">
                  If clicking the email link cannot load, verify{' '}
                  <span className="font-mono text-[#F8F8F7] break-all">{magicLinkTargetUrl}</span>{' '}
                  is added under Supabase Authentication → URL Configuration → Redirect URLs, and avoid sending links from a private preview URL.
                </p>
              )}
            </div>
          )}

          {magicLinkSent && (
            <form onSubmit={handleVerifyOtpLogin} className="p-3.5 rounded-xl bg-[#0B0B0C] border border-[#26272B] space-y-2.5 text-left">
              <label className="block text-[10px] uppercase tracking-wider text-[#C5A059]">
                Verify 6-Digit Email Code (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="flex-1 bg-[#121214] border border-[#26272B] rounded-xl px-3 py-2 text-xs text-[#FFFFFF] tracking-widest focus:border-[#C5A059] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={verifyingOtp || !otpCode.trim()}
                  className="px-4 py-2 rounded-xl bg-[#17171A] border border-[#C5A059] hover:bg-[#222226] text-[#FFFFFF] font-sans-clean text-[11px] uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {verifyingOtp ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </form>
          )}

          <form onSubmit={handlePasswordLogin} className="space-y-3 text-left">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                autoComplete="off"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter admin email"
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-xl px-3.5 py-2.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter Supabase account password"
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-xl px-3.5 py-2.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn || sendingMagicLink || verifyingOtp || !isSupabaseConfigured}
              className="w-full py-3.5 px-5 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
              ) : (
                <Lock className="w-4 h-4 text-[#C5A059]" />
              )}
              <span>{signingIn ? 'Authenticating...' : 'Sign In to Admin Portal'}</span>
            </button>
          </form>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleMagicLinkLogin}
              disabled={signingIn || sendingMagicLink || verifyingOtp || !isSupabaseConfigured}
              className="w-full py-2.5 px-4 rounded-xl bg-[#17171A] border border-[#26272B] hover:border-[#C5A059]/70 text-[#FFFFFF] font-sans-clean text-xs uppercase tracking-[0.15em] flex items-center justify-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
            >
              {sendingMagicLink ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
              ) : (
                <Mail className="w-4 h-4 text-[#C5A059]" />
              )}
              <span>
                {sendingMagicLink ? 'Sending Link...' : 'Send Email Login Link'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || sendingMagicLink || verifyingOtp || !isSupabaseConfigured}
              className="w-full py-2.5 px-4 rounded-xl bg-[#17171A] border border-[#26272B] hover:border-[#C5A059]/70 text-[#FFFFFF] font-sans-clean text-xs uppercase tracking-[0.15em] flex items-center justify-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
            >
              <Cloud className="w-4 h-4 text-[#C5A059]" />
              <span>Continue with Google OAuth</span>
            </button>

            <button
              type="button"
              onClick={onCloseAdmin}
              className="w-full py-2.5 px-4 rounded-xl bg-transparent border border-[#26272B] text-xs uppercase tracking-[0.16em] text-[#A8AAB0] hover:text-[#FFFFFF] hover:border-[#C5A059]/50 inline-flex items-center justify-center space-x-2 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentRole: AdminRole = adminProfile?.role || 'moderator';
  const allowedTabs = ROLE_ALLOWED_TABS[currentRole] || ['overview'];

  const allNavItems: { id: TabType; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <TrendingUp className="w-4 h-4" /> },
    {
      id: 'catalog',
      label: 'Products (Z10–Z19)',
      icon: <Package className="w-4 h-4" />,
      badge: fragrances.length
    },
    { id: 'stock', label: 'Stock & Sizes', icon: <Boxes className="w-4 h-4" /> },
    { id: 'formats', label: 'Bottle Formats', icon: <Layers className="w-4 h-4" /> },
    {
      id: 'occasions',
      label: 'Occasions',
      icon: <Compass className="w-4 h-4" />,
      badge: occasions.length
    },
    {
      id: 'articles',
      label: 'Journal CMS',
      icon: <BookOpen className="w-4 h-4" />,
      badge: articles.length
    },
    {
      id: 'reviews',
      label: 'Reviews',
      icon: <MessageSquare className="w-4 h-4" />,
      badge: reviews.filter((r) => r.status === 'pending').length || undefined
    },
    { id: 'homepage', label: 'Homepage', icon: <Home className="w-4 h-4" /> },
    { id: 'about', label: 'About Page', icon: <Info className="w-4 h-4" /> },
    { id: 'settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'coupons', label: 'Promo Codes', icon: <Tag className="w-4 h-4" /> },
    { id: 'team', label: 'Team & Roles', icon: <Users className="w-4 h-4" /> }
  ];

  const navItems = allNavItems.filter((item) => allowedTabs.includes(item.id));

  const filteredProducts = fragrances.filter((f) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.editionNumber.toLowerCase().includes(q) ||
      (f.brand || '').toLowerCase().includes(q) ||
      (f.gender || '').toLowerCase().includes(q)
    );
  });

  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const approvedReviewsCount = reviews.filter((r) => r.status === 'approved').length;

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F8F8F7] flex flex-col lg:flex-row text-left">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#121214] border-b lg:border-b-0 lg:border-r border-[#26272B] p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center justify-between lg:block space-y-1.5 border-b border-[#26272B] pb-4">
            <PerzauraLogo size="sm" showTagline={false} theme="dark" />
            <p className="text-[11px] text-[#FFFFFF] truncate pt-1">
              {cloudUser?.email || 'Authorized Admin'}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#C5A059] truncate">
              {ADMIN_ROLE_DEFINITIONS[currentRole].label}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs whitespace-nowrap transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF] font-semibold'
                      : 'border-transparent text-[#A8AAB0] hover:text-[#FFFFFF] hover:bg-[#17171A]'
                  }`}
                >
                  <span className="flex items-center space-x-2.5">
                    <span className={active ? 'text-[#C5A059]' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                        active ? 'bg-[#17171A] text-[#C5A059]' : 'bg-[#0B0B0C] text-[#A8AAB0]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col space-y-2 pt-6 border-t border-[#26272B]">
          <button
            type="button"
            onClick={onCloseAdmin}
            className="w-full py-2.5 px-3 rounded-xl bg-[#17171A] border border-[#26272B] text-xs text-[#FFFFFF] hover:border-[#C5A059] inline-flex items-center justify-center space-x-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#A8AAB0]" />
            <span>Back to Boutique</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl text-xs text-[#A8AAB0] hover:text-red-300 inline-flex items-center justify-center space-x-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#26272B]">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] block">
              PERZAURA Cloud CMS
            </span>
            <h1 className="font-cinzel text-2xl font-semibold text-[#FFFFFF]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {currentRole === 'admin' && (
              <button
                type="button"
                onClick={handleSeedCloudSupabase}
                disabled={seedingCloud}
                className="px-4 py-2 rounded-xl bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-xs font-medium text-[#FFFFFF] inline-flex items-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
              >
                {seedingCloud ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-[#C5A059]" />
                )}
                <span>Reset Default Seed Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCloseAdmin}
              className="lg:hidden px-3.5 py-2 rounded-xl bg-[#17171A] border border-[#26272B] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
          </div>
        </div>

        {globalNotice && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
              globalNotice.type === 'success'
                ? 'bg-[#121214] border-[#C5A059]/60 text-[#FFFFFF]'
                : 'bg-red-950/40 border-red-700/50 text-red-200'
            }`}
          >
            <span>{globalNotice.message}</span>
            <button
              type="button"
              onClick={() => setGlobalNotice(null)}
              className="text-xs underline ml-4 cursor-pointer text-[#A8AAB0] hover:text-[#FFFFFF]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Active Products (Z10–Z19)
                </span>
                <p className="font-cinzel text-3xl font-bold text-[#FFFFFF] tabular-nums">
                  {fragrances.filter((f) => !f.isInactive).length} / {fragrances.length}
                </p>
                <span className="text-[11px] text-[#A8AAB0]">
                  {fragrances.filter((f) => f.isBestSeller).length} marked Bestseller
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Occasion Curations
                </span>
                <p className="font-cinzel text-3xl font-bold text-[#FFFFFF] tabular-nums">
                  {occasions.filter((o) => o.isActive).length}
                </p>
                <span className="text-[11px] text-[#A8AAB0]">
                  Visible in Shop by Occasion tabs
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Customer Reviews
                </span>
                <p className="font-cinzel text-3xl font-bold text-[#FFFFFF] tabular-nums">
                  {approvedReviewsCount}
                </p>
                <span className="text-[11px] text-[#A8AAB0]">
                  {pendingReviewsCount} pending moderation
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  COD Eligibility Limit
                </span>
                <p className="font-cinzel text-3xl font-bold text-[#FFFFFF] tabular-nums">
                  {formatLKR(storeSettings.codMaxSubtotalLKR)}
                </p>
                <span className="text-[11px] text-[#A8AAB0]">
                  Bank Transfer enabled on all orders
                </span>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#121214] border border-[#26272B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-cinzel text-base font-semibold text-[#FFFFFF]">
                  Master Dataset &amp; Excel Backup
                </h3>
                <p className="text-xs text-[#A8AAB0]">
                  Export the Z10–Z19 catalog and inventory stock levels into a multi-sheet Excel workbook.
                </p>
              </div>
              <button
                type="button"
                onClick={() => exportMasterAtelierExcel(fragrances)}
                className="px-5 py-2.5 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#C5A059]" />
                <span>Download Master Excel</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCT CATALOG */}
        {activeTab === 'catalog' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A8AAB0]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Z10–Z19 code, name, brand, gender..."
                  className="w-full bg-[#121214] border border-[#26272B] rounded-xl pl-9 pr-4 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportProductsToExcel(fragrances)}
                  className="px-3.5 py-2 rounded-xl bg-[#121214] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#A8AAB0]" />
                  <span>Export Excel</span>
                </button>

                <label className="px-3.5 py-2 rounded-xl bg-[#121214] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#A8AAB0]" />
                  <span>Import Excel</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const { updatedFragrances, count } = await parseProductsExcel(
                          file,
                          fragrances
                        );
                        onUpdateFragrances(updatedFragrances);
                        if (isAuthorizedAdmin) {
                          await saveBulkProductsToStore(updatedFragrances);
                        }
                        setGlobalNotice({
                          type: 'success',
                          message: `Imported ${count} rows from Excel${isAuthorizedAdmin ? ' and saved to Supabase' : ''}.`
                        });
                      } catch (err) {
                        setGlobalNotice({
                          type: 'error',
                          message: err instanceof Error ? err.message : 'Excel import failed.'
                        });
                      } finally {
                        e.target.value = '';
                      }
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={handleSyncCatalogCloud}
                  disabled={seedingCloud}
                  className="px-3.5 py-2 rounded-xl bg-[#121214] border border-[#C5A059]/60 hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {seedingCloud ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 text-[#C5A059]" />
                  )}
                  <span>Sync Notes to Cloud</span>
                </button>

                <button
                  type="button"
                  onClick={onResetCatalog}
                  className="px-3.5 py-2 rounded-xl bg-[#121214] border border-[#26272B] text-xs text-[#A8AAB0] hover:text-[#FFFFFF] hover:border-[#C5A059] inline-flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Local</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingFragrance(null);
                    setProductModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#C5A059]" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProducts.map((f) => {
                const editionLabel = /^edition\b/i.test((f.editionNumber || '').trim())
                  ? f.editionNumber.trim()
                  : `Edition ${(f.editionNumber || f.batch || '').trim()}`;
                const inspiredLabel = /^inspired\s+by\b/i.test((f.name || f.inspiredBy || '').trim())
                  ? (f.name || f.inspiredBy || '').trim()
                  : `Inspired by ${(f.name || f.inspiredBy || '').trim()}`;

                return (
                <div
                  key={f.id}
                  className={`p-4 rounded-2xl bg-[#121214] border flex items-center space-x-4 ${
                    f.isInactive ? 'border-red-900/50 opacity-70' : 'border-[#26272B]'
                  }`}
                >
                  <img
                    src={resolveAssetUrl(f.image || '/images/bottle_30ml_signature.jpg')}
                    alt={`${editionLabel} — ${inspiredLabel}`}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover bg-[#0B0B0C] border border-[#26272B] shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center space-x-2 text-[11px]">
                      <span className="text-[#A8AAB0]">{f.gender}</span>
                      {f.isBestSeller && (
                        <span className="text-[#FFFFFF] inline-flex items-center space-x-0.5">
                          <Star className="w-3 h-3 fill-[#C5A059] text-[#C5A059]" />
                          <span>· Bestseller</span>
                        </span>
                      )}
                      {f.isInactive && <span className="text-red-400">· Inactive</span>}
                    </div>
                    <h4 className="font-cinzel text-base sm:text-lg font-semibold text-[#C5A059] leading-tight truncate">
                      {editionLabel}
                    </h4>
                    <p className="font-sans-clean text-xs font-medium text-[#A8AAB0] truncate">
                      {inspiredLabel}
                    </p>
                    <p className="text-[11px] text-[#A8AAB0] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {(['10ml', '30ml', '50ml'] as VolumeSize[]).map((vol, idx) => {
                        const cmp = getEffectiveCompareAtPrice(f, vol);
                        return (
                          <span key={vol} className="inline-flex items-center gap-1">
                            {idx > 0 && <span className="text-[#5C5F66] mr-1">·</span>}
                            <span>{vol.replace('ml', ' ml')}:</span>
                            {cmp !== null && (
                              <span className="line-through text-[#5C5F66]">
                                {formatLKR(cmp)}
                              </span>
                            )}
                            <span className={cmp !== null ? 'text-[#C5A059] font-medium' : ''}>
                              {formatLKR(f.prices[vol])}
                            </span>
                          </span>
                        );
                      })}
                    </p>
                    <p className="text-[10px] text-[#A8AAB0]">
                      Notes: {f.notes?.published ? 'Published' : 'Draft (Hidden)'} ·
                      Occasions: {f.occasionIds?.length || 0}
                    </p>
                  </div>

                  <div className="flex flex-col space-y-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFragrance(f);
                        setProductModalOpen(true);
                      }}
                      className="p-2 rounded-lg bg-[#17171A] border border-[#26272B] text-[#FFFFFF] hover:border-[#C5A059] cursor-pointer transition-colors"
                      aria-label={`Edit ${f.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(f)}
                      className="p-2 rounded-lg bg-[#17171A] border border-[#26272B] text-red-400 hover:text-red-300 cursor-pointer"
                      aria-label={`Delete ${f.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: STOCK & PER-SIZE AVAILABILITY MATRIX */}
        {activeTab === 'stock' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#A8AAB0]">
                Set per-volume stock status (In Stock, Low Stock, Out of Stock, Coming Soon, or Hidden) directly with live server persistence.
              </p>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => exportInventoryToExcel(fragrances)}
                  className="px-3.5 py-2 rounded-xl bg-[#121214] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#A8AAB0]" />
                  <span>Export Stock Excel</span>
                </button>
                <label className="px-3.5 py-2 rounded-xl bg-[#121214] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#A8AAB0]" />
                  <span>Import Stock Excel</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const { updatedFragrances, count } = await parseInventoryExcel(
                          file,
                          fragrances
                        );
                        onUpdateFragrances(updatedFragrances);
                        if (isAuthorizedAdmin) {
                          await saveBulkProductsToStore(updatedFragrances);
                        }
                        setGlobalNotice({
                          type: 'success',
                          message: `Updated inventory for ${count} scents from Excel${isAuthorizedAdmin ? ' and saved to Supabase' : ''}.`
                        });
                      } catch (err) {
                        setGlobalNotice({
                          type: 'error',
                          message: err instanceof Error ? err.message : 'Import failed.'
                        });
                      } finally {
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3">
              {fragrances.map((f) => {
                const avail = normalizeSizeAvailability(f);
                const editionLabel = /^edition\b/i.test((f.editionNumber || '').trim())
                  ? f.editionNumber.trim()
                  : `Edition ${(f.editionNumber || f.batch || '').trim()}`;
                const inspiredLabel = /^inspired\s+by\b/i.test((f.name || f.inspiredBy || '').trim())
                  ? (f.name || f.inspiredBy || '').trim()
                  : `Inspired by ${(f.name || f.inspiredBy || '').trim()}`;
                return (
                  <div
                    key={f.id}
                    className="p-4 rounded-2xl bg-[#121214] border border-[#26272B] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                  >
                    <div className="lg:col-span-3 space-y-0.5">
                      <h4 className="font-cinzel text-base font-semibold text-[#C5A059] leading-tight">
                        {editionLabel}
                      </h4>
                      <p className="font-sans-clean text-xs text-[#A8AAB0] truncate">
                        {inspiredLabel}
                      </p>
                    </div>

                    {VOLUMES.map((vol) => {
                      const entry = avail[vol];
                      return (
                        <div
                          key={vol}
                          className="lg:col-span-3 p-2.5 rounded-xl bg-[#0B0B0C] border border-[#26272B] space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#FFFFFF]">
                              {vol.replace('ml', ' ml')}
                            </span>
                            <span className="text-[#A8AAB0]">{formatLKR(f.prices[vol])}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <select
                              value={entry.status}
                              onChange={(e) =>
                                handleQuickAvailabilityChange(
                                  f,
                                  vol,
                                  e.target.value as SizeAvailabilityStatus,
                                  entry.quantity
                                )
                              }
                              className="flex-1 bg-[#121214] border border-[#26272B] rounded px-2 py-1 text-[11px] text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                            >
                              <option value="in_stock">In Stock</option>
                              <option value="low_stock">Low Stock</option>
                              <option value="out_of_stock">Out of Stock</option>
                              <option value="coming_soon">Coming Soon</option>
                              <option value="hidden">Hidden</option>
                            </select>
                            <input
                              type="number"
                              min={0}
                              value={entry.quantity ?? 0}
                              onChange={(e) =>
                                handleQuickAvailabilityChange(
                                  f,
                                  vol,
                                  entry.status,
                                  Number(e.target.value)
                                )
                              }
                              aria-label={`${f.name} ${vol} quantity`}
                              className="w-16 bg-[#121214] border border-[#26272B] rounded px-2 py-1 text-[11px] text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: BOTTLE FORMATS & EDITORIAL SPECS */}
        {activeTab === 'formats' && (() => {
          const dirtyCount = VOLUMES.filter((v) => dirtyFormats[v]).length;
          return (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveFormat}
              className="p-6 rounded-2xl bg-[#121214] border border-[#26272B] space-y-5"
            >
              {/* Top Selector + Persistent Save Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#26272B]">
                <div className="flex flex-wrap items-center gap-2">
                  {VOLUMES.map((vol) => {
                    const isSelected = selectedFormatId === vol;
                    const isDirty = dirtyFormats[vol];
                    return (
                      <button
                        key={vol}
                        type="button"
                        onClick={() => setSelectedFormatId(vol)}
                        className={`px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-colors border inline-flex items-center space-x-2 ${
                          isSelected
                            ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF] font-semibold'
                            : 'bg-[#17171A] border-[#26272B] text-[#A8AAB0] hover:text-[#FFFFFF]'
                        }`}
                      >
                        <span>{vol.replace('ml', ' ml')} Flacon</span>
                        {isDirty && (
                          <span
                            title="Unsaved changes"
                            className="w-2 h-2 rounded-full bg-[#C5A059]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={formatSaving}
                    onClick={async () => {
                      const res = await onResetBottleFormat(selectedFormatId);
                      if (res.ok) {
                        setDirtyFormats((prev) => ({ ...prev, [selectedFormatId]: false }));
                        if (res.savedFormat) {
                          setFormatDrafts((prev) => ({
                            ...prev,
                            [selectedFormatId]: res.savedFormat as BottleFormatConfig
                          }));
                        }
                      }
                      const notice = {
                        type: res.ok ? ('success' as const) : ('error' as const),
                        message: res.message
                      };
                      setFormatFeedback(notice);
                      setGlobalNotice(notice);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer transition-colors disabled:opacity-50"
                  >
                    Restore Default
                  </button>

                  {dirtyCount > 1 && (
                    <button
                      type="button"
                      disabled={formatSaving}
                      onClick={handleSaveAllDirtyFormats}
                      className="px-5 py-2 rounded-xl bg-[#17171A] border border-[#C5A059]/80 hover:border-[#C5A059] text-[#FFFFFF] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {formatSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                      ) : (
                        <CheckCheck className="w-4 h-4 text-[#C5A059]" />
                      )}
                      <span>Save All ({dirtyCount}) Formats</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={formatSaving}
                    className="px-6 py-2 rounded-xl bg-[#C5A059] hover:bg-[#D4B26E] text-[#0B0B0C] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {formatSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#0B0B0C]" />
                    ) : (
                      <CheckCheck className="w-4 h-4 text-[#0B0B0C]" />
                    )}
                    <span>
                      {formatSaving
                        ? 'Saving...'
                        : dirtyFormats[selectedFormatId]
                          ? `Save ${formatDraft.sizeLabel} Changes`
                          : `Save ${formatDraft.sizeLabel} Format`}
                    </span>
                  </button>
                </div>
              </div>

              {formatFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                    formatFeedback.type === 'success'
                      ? 'bg-[#0B0B0C] border-[#C5A059]/70 text-[#FFFFFF]'
                      : 'bg-red-950/40 border-red-700/60 text-red-200'
                  }`}
                >
                  <span>{formatFeedback.message}</span>
                  <button
                    type="button"
                    onClick={() => setFormatFeedback(null)}
                    className="text-[11px] underline ml-4 text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-3">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#0B0B0C] border border-[#26272B]">
                    <img
                      src={resolveAssetUrl(formatDraft.bottleImage)}
                      alt={formatDraft.formatName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <label className="flex-1 py-2 px-3 rounded-lg bg-[#0B0B0C] border border-[#C5A059]/60 hover:border-[#C5A059] text-xs text-center text-[#FFFFFF] cursor-pointer transition-colors">
                      {formatUploading ? 'Uploading...' : 'Upload Image to Storage'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBottleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={formatDraft.bottleImage}
                    onChange={(e) =>
                      setFormatDraft({ ...formatDraft, bottleImage: e.target.value })
                    }
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />

                  <div className="pt-2 border-t border-[#26272B] flex items-center justify-between gap-3">
                    <label className="flex items-center space-x-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formatDraft.isActive !== false}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, isActive: e.target.checked })
                        }
                        className="accent-[#C5A059] w-4 h-4"
                      />
                      <span>Active on Storefront</span>
                    </label>

                    <div className="flex items-center space-x-1.5">
                      <span className="text-[11px] text-[#A8AAB0]">Order:</span>
                      <input
                        type="number"
                        min={0}
                        value={formatDraft.displayOrder ?? 0}
                        onChange={(e) =>
                          setFormatDraft({
                            ...formatDraft,
                            displayOrder: Number(e.target.value)
                          })
                        }
                        className="w-14 bg-[#0B0B0C] border border-[#26272B] rounded px-2 py-1 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Format Name
                      </label>
                      <input
                        type="text"
                        value={formatDraft.formatName}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, formatName: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Badge / Subtitle
                      </label>
                      <input
                        type="text"
                        value={formatDraft.badge}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, badge: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Starting Price Label
                      </label>
                      <input
                        type="text"
                        value={formatDraft.startingPriceLabel}
                        onChange={(e) =>
                          setFormatDraft({
                            ...formatDraft,
                            startingPriceLabel: e.target.value
                          })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Editorial Headline
                      </label>
                      <input
                        type="text"
                        value={formatDraft.cinematicTitle}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, cinematicTitle: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Sprays Estimate
                      </label>
                      <input
                        type="text"
                        value={formatDraft.spraysEstimate}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, spraysEstimate: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Critic Score (0–10)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={10}
                        value={formatDraft.criticRating}
                        onChange={(e) =>
                          setFormatDraft({
                            ...formatDraft,
                            criticRating: Number(e.target.value)
                          })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Atomizer &amp; Mist Spec
                      </label>
                      <input
                        type="text"
                        value={formatDraft.atomizerMistSpec}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, atomizerMistSpec: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Flacon Weight &amp; Glass
                      </label>
                      <input
                        type="text"
                        value={formatDraft.flaconWeightSpec}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, flaconWeightSpec: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Occasion Pairing
                      </label>
                      <input
                        type="text"
                        value={formatDraft.occasionPairing}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, occasionPairing: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Travel Suitability
                      </label>
                      <input
                        type="text"
                        value={formatDraft.travelSuitability}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, travelSuitability: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                      Sensory Mood Prose
                    </label>
                    <textarea
                      rows={2}
                      value={formatDraft.sensoryMoodProse}
                      onChange={(e) =>
                        setFormatDraft({ ...formatDraft, sensoryMoodProse: e.target.value })
                      }
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                      Bottle Craft Notes
                    </label>
                    <textarea
                      rows={2}
                      value={formatDraft.bottleCraftNotes}
                      onChange={(e) =>
                        setFormatDraft({ ...formatDraft, bottleCraftNotes: e.target.value })
                      }
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Collector Quote
                      </label>
                      <input
                        type="text"
                        value={formatDraft.collectorQuote}
                        onChange={(e) =>
                          setFormatDraft({ ...formatDraft, collectorQuote: e.target.value })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-[#A8AAB0] mb-1">
                        Collector Attribution
                      </label>
                      <input
                        type="text"
                        value={formatDraft.collectorAttribution}
                        onChange={(e) =>
                          setFormatDraft({
                            ...formatDraft,
                            collectorAttribution: e.target.value
                          })
                        }
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#26272B]">
                <button
                  type="button"
                  disabled={formatSaving}
                  onClick={async () => {
                    const res = await onResetBottleFormat(selectedFormatId);
                    if (res.ok) {
                      setDirtyFormats((prev) => ({ ...prev, [selectedFormatId]: false }));
                      if (res.savedFormat) {
                        setFormatDrafts((prev) => ({
                          ...prev,
                          [selectedFormatId]: res.savedFormat as BottleFormatConfig
                        }));
                      }
                    }
                    const notice = {
                      type: res.ok ? ('success' as const) : ('error' as const),
                      message: res.message
                    };
                    setFormatFeedback(notice);
                    setGlobalNotice(notice);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-xs text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer transition-colors disabled:opacity-50"
                >
                  Restore Default
                </button>
                {dirtyCount > 1 && (
                  <button
                    type="button"
                    disabled={formatSaving}
                    onClick={handleSaveAllDirtyFormats}
                    className="px-5 py-2 rounded-xl bg-[#17171A] border border-[#C5A059]/80 hover:border-[#C5A059] text-[#FFFFFF] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {formatSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                    ) : (
                      <CheckCheck className="w-4 h-4 text-[#C5A059]" />
                    )}
                    <span>Save All ({dirtyCount}) Formats</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={formatSaving}
                  className="px-6 py-2 rounded-xl bg-[#C5A059] hover:bg-[#D4B26E] text-[#0B0B0C] font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {formatSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#0B0B0C]" />
                  ) : (
                    <CheckCheck className="w-4 h-4 text-[#0B0B0C]" />
                  )}
                  <span>
                    {formatSaving
                      ? 'Saving...'
                      : dirtyFormats[selectedFormatId]
                        ? `Save ${formatDraft.sizeLabel} Changes`
                        : `Save ${formatDraft.sizeLabel} Format`}
                  </span>
                </button>
              </div>
            </form>
          </div>
          );
        })()}

        {/* TAB 5: OCCASIONS */}
        {activeTab === 'occasions' && (
          <OccasionsManagerTab
            occasions={occasions}
            fragrances={fragrances}
            isCloudAdmin={isAuthorizedAdmin}
            onUpdateOccasionsLocal={onUpdateOccasions}
          />
        )}

        {/* TAB 6: ARTICLES CMS */}
        {activeTab === 'articles' && (
          <ArticlesCmsTab
            articles={articles}
            fragrances={fragrances}
            storeSettings={storeSettings}
            isCloudAdmin={isAuthorizedAdmin}
            onUpdateArticlesLocal={onUpdateArticles}
            onUpdateStoreSettingsLocal={onUpdateStoreSettings}
          />
        )}

        {/* TAB 7: REVIEWS MODERATION */}
        {activeTab === 'reviews' && (
          <ReviewsModerationTab
            reviews={reviews}
            fragrances={fragrances}
            isCloudAdmin={isAuthorizedAdmin}
            onReviewsChanged={onRefreshStoreData}
          />
        )}

        {/* TAB 8/9/10: HOMEPAGE / ABOUT / GLOBAL SETTINGS */}
        {(activeTab === 'homepage' || activeTab === 'about' || activeTab === 'settings') && (
          <StoreSettingsTab
            storeSettings={storeSettings}
            isCloudAdmin={isAuthorizedAdmin}
            onUpdateStoreSettingsLocal={onUpdateStoreSettings}
            sectionFocus={activeTab}
          />
        )}

        {/* TAB 11: COUPONS */}
        {activeTab === 'coupons' && (
          <div className="space-y-5">
            <form
              onSubmit={handleAddCoupon}
              className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                    {editingCouponId ? `Edit Promo Code: ${editingCouponId}` : 'Create Promo Code'}
                  </h4>
                  <p className="text-[11px] text-[#A8AAB0]">
                    Codes sync immediately to Supabase and can be redeemed by customers in the Order Bag.
                  </p>
                </div>
                {editingCouponId && (
                  <button
                    type="button"
                    onClick={resetCouponForm}
                    className="text-xs text-[#A8AAB0] hover:text-[#FFFFFF] underline cursor-pointer self-start sm:self-auto"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Promo Code *
                  </label>
                  <input
                    type="text"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    placeholder="PERZAURA10"
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] uppercase tracking-wider focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Discount Type
                  </label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (LKR)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    {newCouponType === 'percentage' ? 'Discount (%)' : 'Discount (LKR)'} *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={newCouponType === 'percentage' ? 100 : 1000000}
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(Number(e.target.value))}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Min Spend (LKR, Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newCouponMinSpend}
                    onChange={(e) => setNewCouponMinSpend(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                {newCouponType === 'percentage' && (
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                      Max Discount Cap (LKR, Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newCouponMaxDiscount}
                      onChange={(e) => setNewCouponMaxDiscount(e.target.value)}
                      placeholder="e.g. 2000"
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={newCouponExpiry}
                    onChange={(e) => setNewCouponExpiry(e.target.value)}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Usage Limit (Optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newCouponUsageLimit}
                    onChange={(e) => setNewCouponUsageLimit(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  disabled={couponSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-semibold text-xs uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50 inline-flex items-center space-x-2 transition-colors"
                >
                  {couponSaving && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />}
                  <span>{editingCouponId ? 'Update Promo Code' : 'Publish Promo Code'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {coupons.map((c) => {
                const isExpired = Boolean(
                  c.expiryDate &&
                    !Number.isNaN(new Date(`${c.expiryDate}T23:59:59`).getTime()) &&
                    Date.now() > new Date(`${c.expiryDate}T23:59:59`).getTime()
                );

                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-[#121214] border border-[#26272B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-cinzel text-sm font-semibold text-[#C5A059] tracking-wider">
                          {c.code}
                        </span>
                        <span className="text-[#FFFFFF] font-medium tabular-nums">
                          {c.type === 'percentage' ? `${c.value}% Off` : `${formatLKR(c.value)} Off`}
                        </span>
                        {isExpired && (
                          <span className="text-[10px] uppercase tracking-wider text-red-300 font-medium">
                            Expired
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#A8AAB0]">
                        <span>
                          {c.minSpendLKR && c.minSpendLKR > 0
                            ? `Min spend ${formatLKR(c.minSpendLKR)}`
                            : 'No min spend'}
                        </span>
                        {c.maxDiscountLKR && c.maxDiscountLKR > 0 && (
                          <span>Max cap {formatLKR(c.maxDiscountLKR)}</span>
                        )}
                        {c.expiryDate && <span>Expires {c.expiryDate}</span>}
                        {c.usageLimit && c.usageLimit > 0 && (
                          <span>
                            Limit: {c.usedCount ?? 0}/{c.usageLimit}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCouponActive(c)}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                          c.isActive
                            ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF]'
                            : 'bg-[#0B0B0C] border-[#26272B] text-[#A8AAB0]'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditCoupon(c)}
                        title={`Edit ${c.code}`}
                        className="p-1.5 rounded-lg bg-[#17171A] border border-[#26272B] text-[#FFFFFF] hover:border-[#C5A059] cursor-pointer transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(c)}
                        title={`Delete ${c.code}`}
                        className="p-1.5 rounded-lg bg-[#17171A] border border-[#26272B] text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {coupons.length === 0 && (
                <p className="text-xs text-[#A8AAB0] italic">
                  No promo codes configured yet. Create a code above to enable discounts in the Order Bag.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 12: TEAM & ROLES */}
        {activeTab === 'team' && (
          <TeamRolesTab
            currentUserUid={cloudUser?.uid || ''}
            currentUserRole={currentRole}
            initialUsers={teamAdmins}
            initialInvites={teamInvites}
            onRefreshTeam={onRefreshStoreData}
          />
        )}
      </main>

      {/* PRODUCT EDITOR MODAL */}
      <ProductEditorModal
        isOpen={productModalOpen}
        editingFragrance={editingFragrance}
        occasions={occasions}
        customFilters={storeSettings.customFilters}
        onClose={() => {
          setProductModalOpen(false);
          setEditingFragrance(null);
        }}
        onSave={handleSaveProduct}
      />
    </div>
  );
};
