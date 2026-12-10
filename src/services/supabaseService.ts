import type { User } from '@supabase/supabase-js';
import {
  assertSupabaseConfigured,
  isSupabaseConfigured,
  supabase,
  SUPABASE_ANON_KEY,
  SUPABASE_URL
} from '../lib/supabaseClient';
import { withBasePath } from '../utils/assetUrl';
import {
  AdminInviteRecord,
  AdminRole,
  AdminUserRecord,
  ArticleBlock,
  ArticleStatus,
  BottleFormatConfig,
  Coupon,
  CustomerReview,
  Fragrance,
  JournalArticle,
  OccasionCategory,
  ReviewStatus,
  SizeAvailabilityStatus,
  StoreSettings,
  VolumeAvailability,
  VolumeSize
} from '../types';
import {
  createDefaultSizeAvailability,
  DEFAULT_BOTTLE_FORMATS,
  DEFAULT_JOURNAL_CATEGORIES,
  DEFAULT_OCCASION_CATEGORIES,
  DEFAULT_STORE_SETTINGS,
  FRAGRANCES,
  JOURNAL_ARTICLES,
  Z19_ALLOWED_REFERENCE_FRAGRANCES
} from '../config/storeDefaults';

export const PRIMARY_ADMIN_EMAIL = 'tuancorporate01@gmail.com';

export interface AdminSessionUser {
  uid: string;
  email: string;
  displayName?: string;
  emailVerified: boolean;
}

function mapSupabaseUser(user: User | null | undefined): AdminSessionUser | null {
  if (!user) return null;
  return {
    uid: user.id,
    email: (user.email || '').trim().toLowerCase(),
    displayName:
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      undefined,
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at || user.email)
  };
}

export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

// =========================================================
// AUTH & ROLE ACCESS CONTROL (Supabase Auth + admins/admin_invites)
// =========================================================
export const VALID_ADMIN_ROLES: AdminRole[] = [
  'admin',
  'catalog_manager',
  'content_editor',
  'moderator'
];

export interface AdminRoleMeta {
  label: string;
  description: string;
  summary: string;
  permissions: string[];
}

export const ADMIN_ROLE_DEFINITIONS: Record<AdminRole, AdminRoleMeta> = {
  admin: {
    label: 'Super Admin',
    description:
      'Full access across Z10–Z19 Catalog, Bottle Formats, Journal CMS, Reviews, Store Settings, Promo Codes, and Team & Roles.',
    summary:
      'Complete system authority over catalog, editorial CMS, moderation, store configuration, and team roles.',
    permissions: [
      'Catalog Z10–Z19, Stock & Bottle Formats',
      'Journal CMS & Public Store Settings',
      'Customer Review Moderation & Promo Codes',
      'Admin Team & Role Access Management'
    ]
  },
  catalog_manager: {
    label: 'Catalog Manager',
    description:
      'Manages Z10–Z19 fragrances, pricing, stock availability, bottle formats, occasion curations, and Supabase Storage product photos.',
    summary:
      'Curates Z10–Z19 editions, pricing, inventory matrices, bottle formats, and occasion pairings.',
    permissions: [
      'Edit Z10–Z19 Fragrances & Note Pyramids',
      'Manage Per-Size Stock & Availability',
      'Configure Bottle Formats & Occasions',
      'Upload Product & Bottle Imagery to Storage'
    ]
  },
  content_editor: {
    label: 'Content Editor',
    description:
      'Creates and publishes PERZAURA Journal articles, hero imagery, Homepage copy, and About page editorial content.',
    summary: 'Authors and publishes Journal stories alongside Homepage and About editorial copy.',
    permissions: [
      'Compose & Publish PERZAURA Journal CMS',
      'Upload Article Images & Videos to Storage',
      'Update Homepage Hero & Brand Promise',
      'Edit About Page Story & Pillars'
    ]
  },
  moderator: {
    label: 'Moderator',
    description:
      'Approves, edits, hides, or rejects customer fragrance reviews and manages promo codes.',
    summary: 'Moderates customer fragrance reviews and manages promotional discount codes.',
    permissions: [
      'Approve, Reject & Hide Customer Reviews',
      'Edit Public Reviewer Display Names',
      'Create & Manage Promo Codes'
    ]
  }
};

export async function getCurrentAdminUser(): Promise<AdminSessionUser | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return mapSupabaseUser(data.session?.user);
}

export function subscribeAdminAuth(callback: (user: AdminSessionUser | null) => void): () => void {
  if (!supabase) {
    callback(null);
    return () => {};
  }
  supabase.auth.getSession().then(({ data }) => {
    callback(mapSupabaseUser(data.session?.user));
  });
  const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(mapSupabaseUser(session?.user));
  });
  return () => {
    sub.subscription.unsubscribe();
  };
}

export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<AdminSessionUser> {
  const client = assertSupabaseConfigured();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password
  });
  if (error || !data.user) {
    throw new Error(error?.message || 'Unable to sign in with email and password.');
  }
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Authentication session missing.');
  return mapped;
}

export async function isGoogleAuthEnabledInSupabase(): Promise<boolean | null> {
  if (!isSupabaseConfigured || !SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  try {
    const res = await fetch(`${SUPABASE_URL.replace(/\/+$/, '')}/auth/v1/settings`, {
      headers: {
        apikey: SUPABASE_ANON_KEY
      }
    });
    if (!res.ok) return null;
    const settings = await res.json();
    if (settings && typeof settings.external?.google === 'boolean') {
      return settings.external.google;
    }
    return null;
  } catch {
    return null;
  }
}

export async function signInAdminWithGoogle(): Promise<void> {
  const client = assertSupabaseConfigured();
  const googleEnabled = await isGoogleAuthEnabledInSupabase();
  if (googleEnabled === false) {
    throw new Error(
      'Google OAuth is not enabled in Supabase yet. Enable Google under Supabase Dashboard → Authentication → Providers → Google, or use "Send Email Login Link" below.'
    );
  }
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}${withBasePath('/admin')}` : undefined;
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' }
    }
  });
  if (error) {
    throw new Error(error.message || 'Google sign-in could not start.');
  }
}

export async function sendAdminMagicLink(email: string): Promise<string> {
  const client = assertSupabaseConfigured();
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid admin email address first.');
  }
  const emailRedirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}${withBasePath('/admin')}` : '';
  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      emailRedirectTo: emailRedirectTo || undefined,
      shouldCreateUser: true
    }
  });
  if (error) {
    throw new Error(error.message || 'Unable to send email login link.');
  }
  return emailRedirectTo;
}

export async function verifyAdminEmailOtp(
  email: string,
  code: string
): Promise<AdminSessionUser> {
  const client = assertSupabaseConfigured();
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Enter your invited admin email address first.');
  }
  if (!/^\d{6,8}$/.test(cleanCode)) {
    throw new Error('Enter the 6-digit verification code from your email.');
  }
  const { data, error } = await client.auth.verifyOtp({
    email: cleanEmail,
    token: cleanCode,
    type: 'email'
  });
  if (error || !data.user) {
    throw new Error(error?.message || 'Verification code is invalid or expired.');
  }
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Authentication session missing.');
  return mapped;
}

export function getAuthCallbackErrorFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search || '');
  const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw.includes('=') && !hashRaw.startsWith('/') ? hashRaw : '');
  const desc = searchParams.get('error_description') || hashParams.get('error_description');
  const err = searchParams.get('error') || hashParams.get('error');
  if (desc) return desc.replace(/\+/g, ' ');
  if (err) return err.replace(/\+/g, ' ');
  return null;
}

export async function signOutAdmin(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export interface AdminAuthDiagnostic {
  authenticatedUserId: string;
  authenticatedEmail: string;
  authorizationTable: 'public.admins';
  matchingRowFound: boolean;
  permissionError: boolean;
  errorCode: string | null;
  errorMessage: string | null;
}

export async function resolveAdminProfileWithDiagnostics(
  user: AdminSessionUser | null
): Promise<{ profile: AdminUserRecord | null; diagnostic: AdminAuthDiagnostic | null }> {
  if (!user || !supabase) return { profile: null, diagnostic: null };

  const diagnostic: AdminAuthDiagnostic = {
    authenticatedUserId: user.uid,
    authenticatedEmail: user.email,
    authorizationTable: 'public.admins',
    matchingRowFound: false,
    permissionError: false,
    errorCode: null,
    errorMessage: null
  };

  try {
    // 1. Direct UUID-based RLS lookup against public.admins
    const { data: ownRow, error: ownErr } = await supabase
      .from('admins')
      .select('user_id, email, display_name, role, active, invite_id, created_at, updated_at')
      .eq('user_id', user.uid)
      .maybeSingle();

    if (ownErr) {
      diagnostic.permissionError =
        ownErr.code === '42501' || /permission denied|row-level security/i.test(ownErr.message);
      diagnostic.errorCode = ownErr.code || null;
      diagnostic.errorMessage = ownErr.message || null;
    }

    if (ownRow) {
      diagnostic.matchingRowFound = true;
    }

    if (ownRow && ownRow.active && VALID_ADMIN_ROLES.includes(ownRow.role)) {
      console.info('[Auth Diagnostic]', diagnostic);
      return {
        profile: {
          uid: ownRow.user_id,
          email: String(ownRow.email || user.email).toLowerCase(),
          displayName: ownRow.display_name || user.displayName,
          role: ownRow.role as AdminRole,
          active: true,
          inviteId: ownRow.invite_id || undefined,
          createdAt: ownRow.created_at || undefined,
          updatedAt: ownRow.updated_at || undefined
        },
        diagnostic
      };
    }

    // 2. Fallback RPC for claiming an active verified invite into public.admins
    const { data: rpcRows, error: rpcErr } = await supabase.rpc('resolve_my_admin_profile');
    if (rpcErr && !diagnostic.errorMessage) {
      diagnostic.permissionError =
        diagnostic.permissionError ||
        rpcErr.code === '42501' ||
        /permission denied|row-level security/i.test(rpcErr.message);
      diagnostic.errorCode = rpcErr.code || diagnostic.errorCode;
      diagnostic.errorMessage = rpcErr.message || diagnostic.errorMessage;
    }

    if (!rpcErr && Array.isArray(rpcRows) && rpcRows.length > 0) {
      const row = rpcRows[0];
      diagnostic.matchingRowFound = true;
      if (row.active && VALID_ADMIN_ROLES.includes(row.role)) {
        console.info('[Auth Diagnostic]', diagnostic);
        return {
          profile: {
            uid: row.user_id,
            email: String(row.email || user.email).toLowerCase(),
            displayName: row.display_name || user.displayName,
            role: row.role as AdminRole,
            active: true,
            inviteId: row.invite_id || undefined,
            createdAt: row.created_at || undefined,
            updatedAt: row.updated_at || undefined
          },
          diagnostic
        };
      }
    }

    console.warn('[Auth Diagnostic]', diagnostic);
    return { profile: null, diagnostic };
  } catch (err) {
    diagnostic.errorMessage = err instanceof Error ? err.message : String(err);
    console.warn('[Auth Diagnostic]', diagnostic);
    return { profile: null, diagnostic };
  }
}

export async function resolveAdminProfile(
  user: AdminSessionUser | null
): Promise<AdminUserRecord | null> {
  const { profile } = await resolveAdminProfileWithDiagnostics(user);
  return profile;
}

async function requireVerifiedAuthorizedUser(): Promise<{
  user: AdminSessionUser;
  profile: AdminUserRecord;
}> {
  assertSupabaseConfigured();
  const user = await getCurrentAdminUser();
  if (!user) {
    throw new Error('Sign in with your authorized PERZAURA admin account to save changes.');
  }
  const profile = await resolveAdminProfile(user);
  if (!profile || !profile.active) {
    throw new Error(
      `Signed in as ${user.email}, which does not have an active PERZAURA admin or staff role.`
    );
  }
  return { user, profile };
}

export async function prepareAuthorizedAdminWriteSession(): Promise<AdminSessionUser> {
  const { user } = await requireVerifiedAuthorizedUser();
  return user;
}

// =========================================================
// 1. BOTTLE FORMATS & OCCASIONS
// =========================================================
const VALID_BOTTLE_VOLUMES: VolumeSize[] = ['10ml', '30ml', '50ml'];

function cleanBottleFieldText(raw: string | undefined, fallback: string): string {
  const val = (raw ?? fallback).trim();
  if (!val || /smoked\s+glass/i.test(val)) return fallback;
  return val;
}

export function sanitizeBottleFormatPayload(
  format: Partial<BottleFormatConfig> & { id: VolumeSize }
): BottleFormatConfig {
  const def =
    DEFAULT_BOTTLE_FORMATS.find((d) => d.id === format.id) || DEFAULT_BOTTLE_FORMATS[0];
  const imgCandidate = (format.bottleImage || def.bottleImage).trim();

  return stripUndefinedDeep({
    id: format.id,
    sizeLabel: (format.sizeLabel || def.sizeLabel).trim().slice(0, 24),
    formatName: (format.formatName || def.formatName).trim().slice(0, 40),
    badge: (format.badge || def.badge).trim().slice(0, 40),
    startingPriceLabel: (format.startingPriceLabel || def.startingPriceLabel).trim().slice(0, 48),
    spraysEstimate: (format.spraysEstimate || def.spraysEstimate).trim().slice(0, 64),
    bottleImage: imgCandidate.slice(0, 750000),
    ...(format.bottleImageStoragePath
      ? { bottleImageStoragePath: format.bottleImageStoragePath.slice(0, 300) }
      : {}),
    cinematicTitle: (format.cinematicTitle || def.cinematicTitle).trim().slice(0, 120),
    criticRating: Math.min(10, Math.max(0, Number(format.criticRating ?? def.criticRating) || 0)),
    sensoryMoodProse: cleanBottleFieldText(format.sensoryMoodProse, def.sensoryMoodProse).slice(0, 900),
    bottleCraftNotes: cleanBottleFieldText(format.bottleCraftNotes, def.bottleCraftNotes).slice(0, 700),
    atomizerMistSpec: cleanBottleFieldText(format.atomizerMistSpec, def.atomizerMistSpec).slice(0, 320),
    flaconWeightSpec: cleanBottleFieldText(format.flaconWeightSpec, def.flaconWeightSpec).slice(0, 200),
    occasionPairing: (format.occasionPairing || def.occasionPairing).trim().slice(0, 320),
    travelSuitability: (format.travelSuitability || def.travelSuitability).trim().slice(0, 220),
    collectorQuote: (format.collectorQuote || def.collectorQuote).trim().slice(0, 450),
    collectorAttribution: (format.collectorAttribution || def.collectorAttribution)
      .trim()
      .slice(0, 120),
    isActive: format.isActive !== false,
    displayOrder: Number(format.displayOrder ?? def.displayOrder ?? 0)
  });
}

export function mergeBottleFormatsWithDefaults(
  incoming?: Partial<BottleFormatConfig>[]
): BottleFormatConfig[] {
  const byId = new Map<VolumeSize, BottleFormatConfig>();
  DEFAULT_BOTTLE_FORMATS.forEach((def) => byId.set(def.id, { ...def }));
  (incoming || []).forEach((item) => {
    if (item?.id && VALID_BOTTLE_VOLUMES.includes(item.id)) {
      byId.set(item.id, sanitizeBottleFormatPayload({ ...item, id: item.id }));
    }
  });
  return Array.from(byId.values()).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

function sanitizeOccasionPayload(occasion: OccasionCategory): OccasionCategory {
  const cleanId = occasion.id
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 64);
  if (!cleanId) throw new Error('Occasion ID is required.');
  return stripUndefinedDeep({
    id: cleanId,
    slug: (occasion.slug || cleanId).trim().slice(0, 80),
    title: (occasion.title || 'Occasion').trim().slice(0, 80),
    ...(occasion.subtitle ? { subtitle: occasion.subtitle.trim().slice(0, 160) } : {}),
    ...(occasion.description ? { description: occasion.description.trim().slice(0, 600) } : {}),
    productIds: Array.isArray(occasion.productIds)
      ? occasion.productIds.map((p) => p.trim().toLowerCase()).filter(Boolean).slice(0, 30)
      : [],
    displayOrder: Math.min(100, Math.max(0, Number(occasion.displayOrder ?? 1) || 0)),
    isActive: occasion.isActive !== false
  });
}

async function fetchStoreSettingsFromSupabase(): Promise<StoreSettings> {
  if (!supabase) return DEFAULT_STORE_SETTINGS;

  const [{ data: row }, { data: cats }, { data: assigns }] = await Promise.all([
    supabase.from('store_settings').select('*').eq('id', 'store').maybeSingle(),
    supabase
      .from('product_categories')
      .select('id, name, slug, subtitle, description, active, display_order')
      .order('display_order', { ascending: true }),
    supabase
      .from('product_category_assignments')
      .select('product_id, category_id, display_order')
      .order('display_order', { ascending: true })
  ]);

  const occasionList: OccasionCategory[] =
    Array.isArray(cats) && cats.length > 0
      ? cats.map((c: any) => ({
          id: c.id,
          slug: c.slug || c.id,
          title: c.name,
          subtitle: c.subtitle || '',
          description: c.description || '',
          displayOrder: Number(c.display_order ?? 1),
          isActive: c.active !== false,
          productIds: (assigns || [])
            .filter((a: any) => a.category_id === c.id)
            .sort((a: any, b: any) => Number(a.display_order ?? 0) - Number(b.display_order ?? 0))
            .map((a: any) => String(a.product_id).toLowerCase())
        }))
      : DEFAULT_OCCASION_CATEGORIES;

  if (!row) {
    return {
      ...DEFAULT_STORE_SETTINGS,
      occasionCategories: occasionList
    };
  }

  return {
    id: 'store',
    whatsappNumber: String(row.whatsapp_number || DEFAULT_STORE_SETTINGS.whatsappNumber),
    whatsappDisplay: String(row.whatsapp_display || DEFAULT_STORE_SETTINGS.whatsappDisplay),
    careHoursLabel: String(row.customer_service_hours || DEFAULT_STORE_SETTINGS.careHoursLabel),
    responseSlaLabel: String(row.expected_response_time || DEFAULT_STORE_SETTINGS.responseSlaLabel),
    colomboFeeLKR: Number(row.colombo_delivery_fee ?? DEFAULT_STORE_SETTINGS.colomboFeeLKR),
    colomboTimeline: String(row.colombo_timeline || DEFAULT_STORE_SETTINGS.colomboTimeline),
    colomboSuburbsFeeLKR: Number(
      row.colombo_suburbs_delivery_fee ?? DEFAULT_STORE_SETTINGS.colomboSuburbsFeeLKR
    ),
    colomboSuburbsTimeline: String(
      row.colombo_suburbs_timeline || DEFAULT_STORE_SETTINGS.colomboSuburbsTimeline
    ),
    islandwideFeeLKR: Number(row.islandwide_delivery_fee ?? DEFAULT_STORE_SETTINGS.islandwideFeeLKR),
    islandwideTimeline: String(row.islandwide_timeline || DEFAULT_STORE_SETTINGS.islandwideTimeline),
    codMaxSubtotalLKR: Number(row.cod_limit ?? DEFAULT_STORE_SETTINGS.codMaxSubtotalLKR),
    codEnabled: row.cod_enabled !== false,
    bankTransferEnabled: row.bank_transfer_enabled !== false,
    conciergeVisible: row.concierge_visible !== false,
    homepageConfig: {
      ...DEFAULT_STORE_SETTINGS.homepageConfig,
      ...(row.homepage_config || {})
    },
    aboutConfig: {
      ...DEFAULT_STORE_SETTINGS.aboutConfig,
      ...(row.about_config || {})
    },
    exchangePolicySummary: String(
      row.exchange_policy_summary || DEFAULT_STORE_SETTINGS.exchangePolicySummary
    ),
    exchangePolicyFull: String(
      row.exchange_policy_full || DEFAULT_STORE_SETTINGS.exchangePolicyFull
    ),
    footerDescription: String(row.footer_description || DEFAULT_STORE_SETTINGS.footerDescription),
    customFilters:
      Array.isArray(row.custom_filters) && row.custom_filters.length > 0
        ? row.custom_filters
        : DEFAULT_STORE_SETTINGS.customFilters,
    journalCategories:
      Array.isArray(row.journal_categories) && row.journal_categories.length > 0
        ? row.journal_categories
        : DEFAULT_JOURNAL_CATEGORIES,
    bottleFormats: mergeBottleFormatsWithDefaults(
      Array.isArray(row.bottle_formats) ? row.bottle_formats : DEFAULT_BOTTLE_FORMATS
    ),
    occasionCategories: occasionList
  };
}

export async function saveBottleFormatToSupabase(
  format: BottleFormatConfig
): Promise<BottleFormatConfig> {
  if (!VALID_BOTTLE_VOLUMES.includes(format.id)) {
    throw new Error(`Invalid bottle format ID: ${format.id}`);
  }
  await requireVerifiedAuthorizedUser();
  const sanitized = sanitizeBottleFormatPayload(format);
  const current = await fetchStoreSettingsFromSupabase();
  const nextFormats = mergeBottleFormatsWithDefaults(
    (current.bottleFormats || DEFAULT_BOTTLE_FORMATS).some((f) => f.id === sanitized.id)
      ? (current.bottleFormats || DEFAULT_BOTTLE_FORMATS).map((f) =>
          f.id === sanitized.id ? sanitized : f
        )
      : [...(current.bottleFormats || DEFAULT_BOTTLE_FORMATS), sanitized]
  );

  await saveStoreSettingsToSupabase({
    ...current,
    bottleFormats: nextFormats
  });
  return sanitized;
}

export async function resetBottleFormatInSupabase(formatId: VolumeSize): Promise<void> {
  if (!VALID_BOTTLE_VOLUMES.includes(formatId)) return;
  await requireVerifiedAuthorizedUser();
  const def = DEFAULT_BOTTLE_FORMATS.find((d) => d.id === formatId) || DEFAULT_BOTTLE_FORMATS[0];
  const current = await fetchStoreSettingsFromSupabase();
  const nextFormats = mergeBottleFormatsWithDefaults(
    (current.bottleFormats || DEFAULT_BOTTLE_FORMATS).map((f) =>
      f.id === formatId ? { ...def } : f
    )
  );
  await saveStoreSettingsToSupabase({
    ...current,
    bottleFormats: nextFormats
  });
}

export async function saveOccasionToSupabase(occasion: OccasionCategory): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const sanitized = sanitizeOccasionPayload(occasion);

  const { error: catErr } = await client.from('product_categories').upsert(
    {
      id: sanitized.id,
      name: sanitized.title,
      slug: sanitized.slug,
      subtitle: sanitized.subtitle || '',
      description: sanitized.description || '',
      active: sanitized.isActive,
      display_order: sanitized.displayOrder
    },
    { onConflict: 'id' }
  );
  if (catErr) throw new Error(catErr.message);

  await client.from('product_category_assignments').delete().eq('category_id', sanitized.id);

  if (sanitized.productIds.length > 0) {
    const rows = sanitized.productIds.map((pid, idx) => ({
      product_id: pid,
      category_id: sanitized.id,
      display_order: idx + 1
    }));
    const { error: assignErr } = await client
      .from('product_category_assignments')
      .upsert(rows, { onConflict: 'product_id,category_id' });
    if (assignErr) throw new Error(assignErr.message);
  }
}

export async function deleteOccasionFromSupabase(id: string): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = id.trim().toLowerCase();
  const { error } = await client.from('product_categories').delete().eq('id', cleanId);
  if (error) throw new Error(error.message);
}

// =========================================================
// 2. PRODUCTS, STOCK, NOTES & OCCASION ASSIGNMENTS
// =========================================================
const VALID_AVAILABILITY_STATUSES: SizeAvailabilityStatus[] = [
  'in_stock',
  'low_stock',
  'out_of_stock',
  'coming_soon',
  'hidden'
];

export function normalizeSizeAvailability(f: Partial<Fragrance>): VolumeAvailability {
  const def = createDefaultSizeAvailability();
  const result: VolumeAvailability = {
    '10ml': { ...def['10ml'] },
    '30ml': { ...def['30ml'] },
    '50ml': { ...def['50ml'] }
  };

  (['10ml', '30ml', '50ml'] as VolumeSize[]).forEach((sz) => {
    const incoming = f.sizeAvailability?.[sz];
    const legacyQty = f.stock?.[sz];
    if (incoming && VALID_AVAILABILITY_STATUSES.includes(incoming.status)) {
      result[sz] = {
        status: incoming.status,
        quantity:
          typeof incoming.quantity === 'number'
            ? Math.max(0, Math.round(incoming.quantity))
            : typeof legacyQty === 'number'
              ? Math.max(0, Math.round(legacyQty))
              : def[sz].quantity,
        lowStockThreshold:
          typeof incoming.lowStockThreshold === 'number'
            ? Math.max(0, Math.round(incoming.lowStockThreshold))
            : def[sz].lowStockThreshold
      };
    } else if (typeof legacyQty === 'number') {
      const cleanQty = Math.max(0, Math.round(legacyQty));
      result[sz] = {
        status: cleanQty <= 0 ? 'out_of_stock' : cleanQty <= 3 ? 'low_stock' : 'in_stock',
        quantity: cleanQty,
        lowStockThreshold: 3
      };
    }
  });
  return result;
}

export function validateProductNotesRules(f: Partial<Fragrance>): void {
  const idLower = (f.id || '').trim().toLowerCase();
  const editionUpper = (f.editionNumber || f.batch || '').trim().toUpperCase();
  const isZ19 = idLower === 'z19' || editionUpper === 'Z19';

  if (isZ19 && f.notes) {
    const hasNotes =
      (f.notes.top?.length || 0) > 0 ||
      (f.notes.heart?.length || 0) > 0 ||
      (f.notes.base?.length || 0) > 0 ||
      Boolean(f.notes.published);
    const ref = (f.referenceFragrance || '').trim();
    if (hasNotes && !(Z19_ALLOWED_REFERENCE_FRAGRANCES as readonly string[]).includes(ref)) {
      throw new Error(
        'Z19 requires selecting one approved Bleu de Chanel concentration (Eau de Toilette, Eau de Parfum, or Parfum) before adding or publishing notes.'
      );
    }
  }
}

export function sanitizeProductPayload(f: Fragrance) {
  const cleanId = (f.id || `prod-${Date.now()}`)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 64);

  const normalizedGender: 'Male' | 'Feminine' | 'Unisex' =
    f.gender === 'Male' || f.gender === 'Feminine' ? f.gender : 'Unisex';

  const cleanNotes = {
    top: Array.isArray(f.notes?.top)
      ? f.notes.top.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
      : [],
    heart: Array.isArray(f.notes?.heart)
      ? f.notes.heart.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
      : [],
    base: Array.isArray(f.notes?.base)
      ? f.notes.base.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
      : [],
    published: Boolean(f.notes?.published)
  };

  const sizeAvailability = normalizeSizeAvailability(f);
  const cleanStock = {
    '10ml': sizeAvailability['10ml'].quantity ?? 0,
    '30ml': sizeAvailability['30ml'].quantity ?? 0,
    '50ml': sizeAvailability['50ml'].quantity ?? 0
  };

  const cleanPrices = {
    '10ml': Math.min(1000000, Math.max(0, Number(f.prices?.['10ml'] ?? 2000) || 0)),
    '30ml': Math.min(1000000, Math.max(0, Number(f.prices?.['30ml'] ?? 4200) || 0)),
    '50ml': Math.min(1000000, Math.max(0, Number(f.prices?.['50ml'] ?? 6000) || 0))
  };

  const cleanCompareAtPrices: Partial<Record<VolumeSize, number>> = {};
  (['10ml', '30ml', '50ml'] as VolumeSize[]).forEach((vol) => {
    const raw = f.compareAtPrices?.[vol];
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      cleanCompareAtPrices[vol] = Math.min(1000000, Math.round(raw));
    }
  });

  const cleanImagesByVol: Partial<Record<VolumeSize, string>> = {};
  if (f.imagesByVolume?.['10ml']?.trim()) cleanImagesByVol['10ml'] = f.imagesByVolume['10ml'].trim();
  if (f.imagesByVolume?.['30ml']?.trim()) cleanImagesByVol['30ml'] = f.imagesByVolume['30ml'].trim();
  if (f.imagesByVolume?.['50ml']?.trim()) cleanImagesByVol['50ml'] = f.imagesByVolume['50ml'].trim();

  const rawEdition = (f.editionNumber || f.batch || cleanId.toUpperCase()).trim().slice(0, 16);
  const rawBrand = (f.brand || 'PERZAURA').trim().slice(0, 80);
  const rawName = (f.name || f.inspiredBy || cleanId.toUpperCase()).trim().slice(0, 120);

  return stripUndefinedDeep({
    id: cleanId,
    editionNumber:
      rawEdition.length >= 2 ? rawEdition : cleanId.toUpperCase().padEnd(2, '0').slice(0, 16),
    brand: rawBrand.length >= 1 ? rawBrand : 'PERZAURA',
    name: rawName.length >= 2 ? rawName : cleanId.toUpperCase().padEnd(2, '0').slice(0, 120),
    referenceFragrance: (f.referenceFragrance || '').trim().slice(0, 160),
    gender: normalizedGender,
    profile: (f.profile || 'Z Collection').trim().slice(0, 80),
    inspiredBy: (f.inspiredBy || rawName).trim().slice(0, 120),
    batch: (f.batch || rawEdition).trim().slice(0, 32),
    concentration: (f.concentration || 'Extrait de Parfum').trim().slice(0, 64),
    description: (f.description || '').trim().slice(0, 1200),
    quote: (f.quote || '').trim().slice(0, 400),
    image: (f.image || '/images/bottle_30ml_signature.jpg').trim().slice(0, 750000),
    ...(f.imageStoragePath ? { imageStoragePath: f.imageStoragePath.slice(0, 300) } : {}),
    galleryImages: Array.isArray(f.galleryImages)
      ? f.galleryImages.map((g) => String(g).trim()).filter(Boolean).slice(0, 8)
      : [],
    imagesByVolume: cleanImagesByVol,
    prices: cleanPrices,
    compareAtPrices: cleanCompareAtPrices,
    stock: cleanStock,
    sizeAvailability,
    notes: cleanNotes,
    occasionIds: Array.isArray(f.occasionIds)
      ? f.occasionIds.map((o) => String(o).trim().toLowerCase()).filter(Boolean).slice(0, 15)
      : [],
    isBestSeller: Boolean(f.isBestSeller),
    bestSellerOrder:
      typeof f.bestSellerOrder === 'number' && Number.isFinite(f.bestSellerOrder)
        ? Math.min(1000, Math.max(0, f.bestSellerOrder))
        : 99,
    isInactive: Boolean(f.isInactive),
    sortOrder:
      typeof f.sortOrder === 'number' && Number.isFinite(f.sortOrder)
        ? Math.min(1000, Math.max(0, f.sortOrder))
        : 99,
    accentColor: (f.accentColor || '#C5A059').trim().slice(0, 24),
    bgGlow: (f.bgGlow || 'rgba(197, 160, 89, 0.12)').trim().slice(0, 64),
    tags: Array.isArray(f.tags)
      ? f.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 15)
      : []
  });
}

function hydrateFragranceFromRows(
  row: Record<string, any>,
  stockRows: Record<string, any>[],
  notesRow: Record<string, any> | undefined,
  occasionIds: string[]
): Fragrance {
  const defAvail = createDefaultSizeAvailability();
  const sizeAvailability: VolumeAvailability = {
    '10ml': { ...defAvail['10ml'] },
    '30ml': { ...defAvail['30ml'] },
    '50ml': { ...defAvail['50ml'] }
  };

  stockRows.forEach((s) => {
    const vol = s.bottle_size as VolumeSize;
    if (vol === '10ml' || vol === '30ml' || vol === '50ml') {
      sizeAvailability[vol] = {
        status: VALID_AVAILABILITY_STATUSES.includes(s.status) ? s.status : 'in_stock',
        quantity: typeof s.quantity === 'number' ? s.quantity : defAvail[vol].quantity,
        lowStockThreshold:
          typeof s.low_stock_threshold === 'number'
            ? s.low_stock_threshold
            : defAvail[vol].lowStockThreshold
      };
    }
  });

  const code = String(row.code || row.id || '').toUpperCase();
  const isAllNotesPublished = Boolean(notesRow?.published);

  const compareAtPrices: Partial<Record<VolumeSize, number>> = {};
  if (typeof row.compare_price_10ml === 'number' && row.compare_price_10ml > 0) {
    compareAtPrices['10ml'] = Number(row.compare_price_10ml);
  }
  if (typeof row.compare_price_30ml === 'number' && row.compare_price_30ml > 0) {
    compareAtPrices['30ml'] = Number(row.compare_price_30ml);
  }
  if (typeof row.compare_price_50ml === 'number' && row.compare_price_50ml > 0) {
    compareAtPrices['50ml'] = Number(row.compare_price_50ml);
  }

  return {
    id: String(row.id).toLowerCase(),
    editionNumber: code,
    brand: row.brand || 'PERZAURA',
    name: row.name || row.inspired_by || code,
    referenceFragrance: row.reference_fragrance || '',
    profile: row.profile || 'Z Collection',
    inspiredBy: row.inspired_by || row.name || '',
    batch: code,
    gender: row.gender || 'Unisex',
    concentration: row.concentration || 'Extrait de Parfum',
    description: row.description || '',
    image: row.image_path || '/images/bottle_30ml_signature.jpg',
    imageStoragePath: row.image_storage_path || undefined,
    galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images : [],
    imagesByVolume:
      row.images_by_volume && typeof row.images_by_volume === 'object' ? row.images_by_volume : {},
    accentColor: row.accent_color || '#C5A059',
    bgGlow: row.bg_glow || 'rgba(197, 160, 89, 0.12)',
    prices: {
      '10ml': Number(row.price_10ml ?? 2000),
      '30ml': Number(row.price_30ml ?? 4200),
      '50ml': Number(row.price_50ml ?? 6000)
    },
    ...(Object.keys(compareAtPrices).length > 0 ? { compareAtPrices } : {}),
    sizeAvailability,
    stock: {
      '10ml': sizeAvailability['10ml'].quantity ?? 0,
      '30ml': sizeAvailability['30ml'].quantity ?? 0,
      '50ml': sizeAvailability['50ml'].quantity ?? 0
    },
    notes: {
      top: Array.isArray(notesRow?.top_notes) ? notesRow.top_notes : [],
      heart: Array.isArray(notesRow?.heart_notes) ? notesRow.heart_notes : [],
      base: Array.isArray(notesRow?.base_notes) ? notesRow.base_notes : [],
      published: isAllNotesPublished
    },
    occasionIds,
    tags: Array.isArray(row.tags) ? row.tags : [],
    isBestSeller: Boolean(row.bestseller),
    bestSellerOrder: typeof row.bestseller_order === 'number' ? row.bestseller_order : 99,
    isInactive: row.active === false,
    sortOrder: typeof row.display_order === 'number' ? row.display_order : 99,
    updatedAt: row.updated_at || undefined,
    updatedBy: row.updated_by || undefined
  };
}

async function fetchJoinedProductsFromSupabase(isAdminMode: boolean): Promise<Fragrance[]> {
  if (!supabase) return [];

  let prodQuery = supabase.from('products').select('*').order('display_order', { ascending: true });
  if (!isAdminMode) {
    prodQuery = prodQuery.eq('active', true);
  }

  const [{ data: prodRows, error: prodErr }, { data: stockRows }, { data: noteRows }, { data: assigns }] =
    await Promise.all([
      prodQuery,
      supabase.from('product_stock').select('*'),
      supabase.from('product_notes').select('*'),
      supabase.from('product_category_assignments').select('product_id, category_id, display_order')
    ]);

  if (prodErr) {
    throw new Error(prodErr.message);
  }

  return (prodRows || []).map((row: any) => {
    const pid = String(row.id).toLowerCase();
    const pStock = (stockRows || []).filter((s: any) => String(s.product_id).toLowerCase() === pid);
    const pNotes = (noteRows || []).find((n: any) => String(n.product_id).toLowerCase() === pid);
    const pOccs = (assigns || [])
      .filter((a: any) => String(a.product_id).toLowerCase() === pid)
      .map((a: any) => String(a.category_id).toLowerCase());
    return hydrateFragranceFromRows(row, pStock, pNotes, pOccs);
  });
}

export function subscribeProducts(
  isAdminMode: boolean,
  onData: (products: Fragrance[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      const items = await fetchJoinedProductsFromSupabase(isAdminMode);
      if (active) onData(items);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`products-sync-${isAdminMode ? 'admin' : 'public'}-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => void load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'product_stock' }, () => void load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'product_notes' }, () => void load())
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'product_category_assignments' },
      () => void load()
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

async function writeProductWithAuthorizedUser(
  user: AdminSessionUser,
  product: Fragrance
): Promise<Fragrance> {
  validateProductNotesRules(product);
  const client = assertSupabaseConfigured();
  const base = sanitizeProductPayload(product);

  const baseUpsertRow = {
    id: base.id,
    code: base.editionNumber.toUpperCase(),
    brand: base.brand,
    name: base.name,
    reference_fragrance: base.referenceFragrance || '',
    gender: base.gender,
    profile: base.profile || 'Z Collection',
    inspired_by: base.inspiredBy || base.name,
    concentration: base.concentration || 'Extrait de Parfum',
    price_10ml: base.prices['10ml'],
    price_30ml: base.prices['30ml'],
    price_50ml: base.prices['50ml'],
    description: base.description || '',
    image_path: base.image,
    image_storage_path: base.imageStoragePath || null,
    gallery_images: base.galleryImages,
    images_by_volume: base.imagesByVolume,
    tags: base.tags,
    accent_color: base.accentColor,
    bg_glow: base.bgGlow,
    active: !base.isInactive,
    bestseller: base.isBestSeller,
    bestseller_order: base.bestSellerOrder ?? 99,
    display_order: base.sortOrder ?? 99,
    updated_by: user.uid
  };

  const fullUpsertRow = {
    ...baseUpsertRow,
    compare_price_10ml: base.compareAtPrices?.['10ml'] ?? null,
    compare_price_30ml: base.compareAtPrices?.['30ml'] ?? null,
    compare_price_50ml: base.compareAtPrices?.['50ml'] ?? null
  };

  let { error: prodErr } = await client
    .from('products')
    .upsert(fullUpsertRow, { onConflict: 'id' });

  let missingCompareColumns = false;
  if (
    prodErr &&
    (prodErr.code === 'PGRST204' ||
      prodErr.code === '42703' ||
      /compare_price_/i.test(prodErr.message))
  ) {
    missingCompareColumns = true;
    const retry = await client.from('products').upsert(baseUpsertRow, { onConflict: 'id' });
    prodErr = retry.error;
  }

  if (prodErr) throw new Error(prodErr.message);

  const hasDiscountSet = Object.values(base.compareAtPrices || {}).some(
    (v) => typeof v === 'number' && v > 0
  );
  if (missingCompareColumns && hasDiscountSet) {
    throw new Error(
      'Product saved, but discounted "Was" prices could not be stored because the compare_price columns have not been added to Supabase yet. Run the ALTER TABLE SQL migration in your Supabase SQL Editor.'
    );
  }

  const stockRows = (['10ml', '30ml', '50ml'] as VolumeSize[]).map((sz) => ({
    id: `${base.id}-${sz}`,
    product_id: base.id,
    bottle_size: sz,
    status: base.sizeAvailability[sz].status,
    quantity: base.sizeAvailability[sz].quantity ?? 0,
    low_stock_threshold: base.sizeAvailability[sz].lowStockThreshold ?? 3
  }));

  const { error: stockErr } = await client
    .from('product_stock')
    .upsert(stockRows, { onConflict: 'product_id,bottle_size' });
  if (stockErr) throw new Error(stockErr.message);

  const { error: notesErr } = await client.from('product_notes').upsert(
    {
      id: `${base.id}-notes`,
      product_id: base.id,
      top_notes: base.notes.top,
      heart_notes: base.notes.heart,
      base_notes: base.notes.base,
      published: base.notes.published,
      updated_by: user.uid
    },
    { onConflict: 'product_id' }
  );
  if (notesErr) throw new Error(notesErr.message);

  await client.from('product_category_assignments').delete().eq('product_id', base.id);
  if (base.occasionIds.length > 0) {
    const { data: validCats } = await client
      .from('product_categories')
      .select('id')
      .in('id', base.occasionIds);
    const validSet = new Set((validCats || []).map((c: any) => String(c.id).toLowerCase()));
    const assignRows = base.occasionIds
      .filter((cid) => validSet.has(cid))
      .map((cid, idx) => ({
        product_id: base.id,
        category_id: cid,
        display_order: idx + 1
      }));
    if (assignRows.length > 0) {
      await client
        .from('product_category_assignments')
        .upsert(assignRows, { onConflict: 'product_id,category_id' });
    }
  }

  return {
    ...product,
    ...base,
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid
  };
}

export async function saveProductToSupabase(product: Fragrance): Promise<Fragrance> {
  validateProductNotesRules(product);
  const { user } = await requireVerifiedAuthorizedUser();
  return writeProductWithAuthorizedUser(user, product);
}

export async function saveBulkProductsToStore(products: Fragrance[]): Promise<Fragrance[]> {
  const { user } = await requireVerifiedAuthorizedUser();
  const saved: Fragrance[] = [];
  for (const item of products) {
    saved.push(await writeProductWithAuthorizedUser(user, item));
  }
  return saved;
}

export async function syncCatalogProductsToSupabase(
  products: Fragrance[]
): Promise<{ synced: number; failed: number; errors: string[] }> {
  const { user } = await requireVerifiedAuthorizedUser();
  let synced = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const item of products) {
    try {
      await writeProductWithAuthorizedUser(user, item);
      synced++;
    } catch (err) {
      failed++;
      const label = (item.id || item.editionNumber || 'product').toLowerCase();
      const rawMsg = err instanceof Error ? err.message : String(err);
      errors.push(`${label}: ${rawMsg}`);
    }
  }
  return { synced, failed, errors };
}

export async function resetProductsCatalogOnStore(): Promise<Fragrance[]> {
  await saveBulkProductsToStore(FRAGRANCES);
  return FRAGRANCES;
}

export async function deleteProductFromSupabase(productId: string): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = productId.trim().toLowerCase();
  const { error } = await client.from('products').delete().eq('id', cleanId);
  if (error) throw new Error(error.message);
}

// =========================================================
// 3. ARTICLES / JOURNAL CMS
// =========================================================
export function isArticleCurrentlyPublic(article: JournalArticle): boolean {
  const status = article.status || (article.isPublished === false ? 'draft' : 'published');
  return status === 'published';
}

function hydrateArticleFromRow(row: Record<string, any>): JournalArticle {
  const status = (row.status || 'draft') as ArticleStatus;
  return {
    id: row.id,
    title: row.title || 'Untitled Story',
    slug: row.slug || row.id,
    category: row.category || 'Fragrance Journal',
    readTime: row.read_time || '3 min read',
    excerpt: row.excerpt || '',
    image: row.cover_image_path || '/images/bottle_50ml_grand.jpg',
    coverImageAlt: row.cover_image_alt || '',
    coverImageStoragePath: row.cover_image_storage_path || undefined,
    coverMediaType: row.cover_media_type === 'video' ? 'video' : 'image',
    coverVideoUrl: row.cover_video_url || '',
    coverVideoStoragePath: row.cover_video_storage_path || undefined,
    coverVideoPoster: row.cover_video_poster || '',
    coverVideoPosterStoragePath: row.cover_video_poster_storage_path || undefined,
    coverVideoCaption: row.cover_video_caption || '',
    date: row.date_label || '',
    scheduledPublishAt: row.scheduled_publish_at || '',
    author: row.author || 'PERZAURA Editorial',
    pullQuote: row.pull_quote || '',
    contentParagraphs: Array.isArray(row.content_paragraphs)
      ? row.content_paragraphs
      : row.content
        ? String(row.content).split('\n\n').filter(Boolean)
        : [],
    blocks: Array.isArray(row.blocks) ? (row.blocks as ArticleBlock[]) : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    status,
    isPublished: status === 'published',
    relatedFragranceIds: Array.isArray(row.related_fragrance_ids) ? row.related_fragrance_ids : [],
    seoTitle: row.seo_title || '',
    seoDescription: row.seo_description || '',
    updatedAt: row.updated_at || undefined
  };
}

export function subscribeArticles(
  isContentAdmin: boolean,
  onData: (articles: JournalArticle[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      let query = supabase.from('articles').select('*').order('created_at', { ascending: false });
      if (!isContentAdmin) {
        query = query.eq('status', 'published');
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      if (active) {
        onData((data || []).map(hydrateArticleFromRow));
      }
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`articles-sync-${isContentAdmin ? 'admin' : 'public'}-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'articles' }, () => void load())
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function fetchPublishedArticleBySlug(slug: string): Promise<JournalArticle | null> {
  if (!supabase) return null;
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;

  try {
    const { data: bySlug } = await supabase
      .from('articles')
      .select('*')
      .eq('status', 'published')
      .eq('slug', clean)
      .maybeSingle();

    if (bySlug) return hydrateArticleFromRow(bySlug);

    const { data: byId } = await supabase
      .from('articles')
      .select('*')
      .eq('status', 'published')
      .eq('id', clean)
      .maybeSingle();

    return byId ? hydrateArticleFromRow(byId) : null;
  } catch (err) {
    console.warn('[Supabase] fetchPublishedArticleBySlug notice:', err);
    return null;
  }
}

export async function saveArticleToSupabase(article: JournalArticle): Promise<void> {
  const { user } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = (article.id || `art-${Date.now()}`)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 80);

  const status: ArticleStatus = article.status || (article.isPublished ? 'published' : 'draft');
  const paragraphs = Array.isArray(article.contentParagraphs)
    ? article.contentParagraphs.map((p) => String(p).trim()).filter(Boolean).slice(0, 60)
    : [];
  const plainContent = paragraphs.join('\n\n');
  const scheduledDate = article.scheduledPublishAt ? new Date(article.scheduledPublishAt) : null;
  const validScheduledIso =
    scheduledDate && !Number.isNaN(scheduledDate.getTime()) ? scheduledDate.toISOString() : null;

  const { error } = await client.from('articles').upsert(
    {
      id: cleanId,
      slug: (article.slug || cleanId).trim().toLowerCase().slice(0, 140),
      title: (article.title || 'Untitled Story').trim().slice(0, 180),
      excerpt: (article.excerpt || '').trim().slice(0, 800),
      content: plainContent,
      cover_image_path: (article.image || '/images/bottle_50ml_grand.jpg').trim().slice(0, 750000),
      cover_image_alt: (article.coverImageAlt || '').trim().slice(0, 200),
      cover_image_storage_path: article.coverImageStoragePath?.slice(0, 300) || null,
      cover_media_type: article.coverMediaType === 'video' ? 'video' : 'image',
      cover_video_url: (article.coverVideoUrl || '').trim().slice(0, 2048),
      cover_video_storage_path: article.coverVideoStoragePath?.slice(0, 300) || null,
      cover_video_poster: (article.coverVideoPoster || '').trim().slice(0, 750000),
      cover_video_poster_storage_path: article.coverVideoPosterStoragePath?.slice(0, 300) || null,
      cover_video_caption: (article.coverVideoCaption || '').trim().slice(0, 300),
      author: (article.author || 'PERZAURA Editorial').trim().slice(0, 100),
      date_label: (article.date || '').trim().slice(0, 40),
      read_time: (article.readTime || '4 min read').trim().slice(0, 32),
      category: (article.category || 'Fragrance Journal').trim().slice(0, 60),
      pull_quote: (article.pullQuote || '').trim().slice(0, 500),
      content_paragraphs: paragraphs,
      blocks: Array.isArray(article.blocks) ? article.blocks.slice(0, 80) : [],
      tags: Array.isArray(article.tags)
        ? article.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
        : [],
      related_fragrance_ids: Array.isArray(article.relatedFragranceIds)
        ? article.relatedFragranceIds.map((r) => String(r).trim().toLowerCase()).filter(Boolean).slice(0, 10)
        : [],
      seo_title: (article.seoTitle || '').trim().slice(0, 160),
      seo_description: (article.seoDescription || '').trim().slice(0, 320),
      status,
      published_at: status === 'published' ? new Date().toISOString() : null,
      scheduled_publish_at: validScheduledIso,
      created_by: user.uid
    },
    { onConflict: 'id' }
  );
  if (error) throw new Error(error.message);
}

export async function deleteArticleFromSupabase(
  articleId: string,
  hardDelete = true
): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = articleId.trim().toLowerCase();

  if (hardDelete) {
    const { error } = await client.from('articles').delete().eq('id', cleanId);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await client
      .from('articles')
      .update({ status: 'deleted' })
      .eq('id', cleanId);
    if (error) throw new Error(error.message);
  }
}

// =========================================================
// 4. CUSTOMER REVIEWS (Safe Public Columns + Isolated Private Meta)
// =========================================================
const reviewSessionTimestamps: Record<string, number> = {};

const PUBLIC_REVIEW_SAFE_COLUMNS =
  'id, product_id, display_name, comment, overall_rating, verified_purchase_claim, consent_to_publish, status, created_at, updated_at, approved_at';

function stripHtmlTags(input: string): string {
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hydrateReviewFromRow(row: Record<string, any>, contactEmail?: string): CustomerReview {
  return {
    id: row.id,
    productId: String(row.product_id || '').toLowerCase(),
    displayName: String(row.display_name || 'Collector'),
    overallRating: Number(row.overall_rating || 5),
    comment: String(row.comment || ''),
    verifiedPurchaseClaim: Boolean(row.verified_purchase_claim),
    consentGiven: Boolean(row.consent_to_publish),
    status: (row.status || 'pending') as ReviewStatus,
    ...(row.moderation_note ? { moderationNote: String(row.moderation_note) } : {}),
    ...(contactEmail ? { contactEmail } : {}),
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString()
  };
}

export function subscribePublicProductReviews(
  productId: string | null,
  onData: (reviews: CustomerReview[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      let q = supabase
        .from('reviews')
        .select(PUBLIC_REVIEW_SAFE_COLUMNS)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(60);

      if (productId) {
        q = q.eq('product_id', productId.toLowerCase());
      }

      const { data, error } = await q;
      if (error) throw new Error(error.message);
      if (active) {
        onData((data || []).map((r: any) => hydrateReviewFromRow(r)));
      }
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`public-reviews-${productId || 'all'}-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => void load())
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function fetchAllAdminReviewsSnapshot(): Promise<CustomerReview[]> {
  if (!supabase) return [];
  const [{ data: revRows, error }, { data: metaRows }] = await Promise.all([
    supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(150),
    supabase.from('review_private_meta').select('review_id, contact_email')
  ]);

  if (error) throw new Error(error.message);

  const emailByReviewId = new Map<string, string>();
  (metaRows || []).forEach((m: any) => {
    if (m.review_id && m.contact_email) {
      emailByReviewId.set(String(m.review_id), String(m.contact_email));
    }
  });

  return (revRows || []).map((r: any) =>
    hydrateReviewFromRow(r, emailByReviewId.get(String(r.id)))
  );
}

export function subscribeAdminReviews(
  onData: (reviews: CustomerReview[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      const items = await fetchAllAdminReviewsSnapshot();
      if (active) onData(items);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`admin-reviews-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => void load())
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'review_private_meta' },
      () => void load()
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export interface SubmitReviewInput {
  productId: string;
  displayName: string;
  contactEmail?: string;
  overallRating: number;
  comment: string;
  verifiedPurchaseClaim: boolean;
  consentGiven: boolean;
  honeypot?: string;
}

export async function submitCustomerReview(input: SubmitReviewInput): Promise<void> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error('Invalid review submission.');
  }

  const client = assertSupabaseConfigured();
  const cleanProductId = (input.productId || '').trim().toLowerCase();
  if (!/^[a-z0-9_-]{1,64}$/.test(cleanProductId)) {
    throw new Error('Invalid product reference.');
  }

  const cleanName = stripHtmlTags(input.displayName || '').slice(0, 60);
  if (cleanName.length < 2) {
    throw new Error('Please enter your display name (at least 2 characters).');
  }

  const cleanComment = stripHtmlTags(input.comment || '').slice(0, 1500);
  const cleanEmail = stripHtmlTags(input.contactEmail || '').slice(0, 160);
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid optional email address.');
  }

  const overall = Number(input.overallRating);
  if (Number.isNaN(overall) || overall < 1 || overall > 5 || !Number.isInteger(overall)) {
    throw new Error('An overall rating between 1 and 5 is required.');
  }

  if (input.consentGiven !== true) {
    throw new Error('Please confirm publication consent before submitting your review.');
  }

  const lastSubmittedAt = reviewSessionTimestamps[cleanProductId];
  if (lastSubmittedAt && Date.now() - lastSubmittedAt < 60_000) {
    throw new Error('You recently submitted a review for this edition. Please wait a moment.');
  }

  const reviewId = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const { error: revErr } = await client.from('reviews').insert({
    id: reviewId,
    product_id: cleanProductId,
    display_name: cleanName,
    comment: cleanComment,
    overall_rating: overall,
    sillage_rating: overall,
    longevity_rating: overall,
    projection_rating: overall,
    verified_purchase_claim: Boolean(input.verifiedPurchaseClaim),
    consent_to_publish: true,
    status: 'pending'
  });

  if (revErr) {
    throw new Error(revErr.message || 'Unable to submit review.');
  }

  if (cleanEmail) {
    await client.from('review_private_meta').insert({
      review_id: reviewId,
      contact_email: cleanEmail
    });
  }

  reviewSessionTimestamps[cleanProductId] = Date.now();
}

export async function moderateReviewInSupabase(
  reviewId: string,
  updates: {
    displayName?: string;
    status: ReviewStatus;
    moderationNote?: string;
  }
): Promise<void> {
  const { user } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = reviewId.trim();

  const payload: Record<string, any> = {
    status: updates.status,
    ...(updates.displayName ? { display_name: updates.displayName.trim().slice(0, 60) } : {}),
    ...(updates.moderationNote !== undefined
      ? { moderation_note: updates.moderationNote.trim().slice(0, 500) || null }
      : {}),
    ...(updates.status === 'approved'
      ? { approved_at: new Date().toISOString(), approved_by: user.uid }
      : {})
  };

  const { error } = await client.from('reviews').update(payload).eq('id', cleanId);
  if (error) throw new Error(error.message);
}

export async function deleteReviewFromSupabase(reviewId: string): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = reviewId.trim();
  const { error } = await client.from('reviews').delete().eq('id', cleanId);
  if (error) throw new Error(error.message);
}

// =========================================================
// 5. STORE SETTINGS (Singleton 'store' + Categories)
// =========================================================
export function subscribeStoreSettings(
  onData: (settings: StoreSettings) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      const settings = await fetchStoreSettingsFromSupabase();
      if (active) onData(settings);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`store-settings-sync-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'store_settings' }, () => void load())
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'product_categories' },
      () => void load()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'product_category_assignments' },
      () => void load()
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function saveStoreSettingsToSupabase(settings: StoreSettings): Promise<void> {
  const { user } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const normalizedFormats = mergeBottleFormatsWithDefaults(
    settings.bottleFormats || DEFAULT_BOTTLE_FORMATS
  );

  const baseSettingsRow = {
    id: 'store',
    whatsapp_number: (settings.whatsappNumber || '94785791791').trim().slice(0, 24),
    whatsapp_display: (settings.whatsappDisplay || '078 579 1791').trim().slice(0, 32),
    customer_service_hours: (settings.careHoursLabel || '24/7').trim().slice(0, 80),
    expected_response_time: (
      settings.responseSlaLabel || 'We aim to reply within 30 minutes.'
    )
      .trim()
      .slice(0, 120),
    colombo_delivery_fee: Math.min(50000, Math.max(0, Number(settings.colomboFeeLKR ?? 350))),
    colombo_timeline: (settings.colomboTimeline || '1–2 working days').trim().slice(0, 64),
    islandwide_delivery_fee: Math.min(50000, Math.max(0, Number(settings.islandwideFeeLKR ?? 500))),
    islandwide_timeline: (settings.islandwideTimeline || '2–4 working days').trim().slice(0, 64),
    cod_limit: Math.min(1000000, Math.max(0, Number(settings.codMaxSubtotalLKR ?? 2500))),
    cod_enabled: Boolean(settings.codEnabled),
    bank_transfer_enabled: Boolean(settings.bankTransferEnabled),
    concierge_visible: settings.conciergeVisible !== false,
    homepage_config: settings.homepageConfig || DEFAULT_STORE_SETTINGS.homepageConfig,
    about_config: settings.aboutConfig || DEFAULT_STORE_SETTINGS.aboutConfig,
    exchange_policy_summary: (
      settings.exchangePolicySummary || DEFAULT_STORE_SETTINGS.exchangePolicySummary
    )
      .trim()
      .slice(0, 600),
    exchange_policy_full: (
      settings.exchangePolicyFull || DEFAULT_STORE_SETTINGS.exchangePolicyFull
    )
      .trim()
      .slice(0, 1200),
    footer_description: (settings.footerDescription || DEFAULT_STORE_SETTINGS.footerDescription)
      .trim()
      .slice(0, 400),
    custom_filters: Array.isArray(settings.customFilters)
      ? settings.customFilters.map((f) => String(f).trim()).filter(Boolean).slice(0, 20)
      : [],
    journal_categories: Array.isArray(settings.journalCategories)
      ? settings.journalCategories.slice(0, 24)
      : DEFAULT_JOURNAL_CATEGORIES,
    bottle_formats: normalizedFormats,
    updated_by: user.uid
  };

  const fullSettingsRow = {
    ...baseSettingsRow,
    colombo_suburbs_delivery_fee: Math.min(
      50000,
      Math.max(0, Number(settings.colomboSuburbsFeeLKR ?? 425))
    ),
    colombo_suburbs_timeline: (settings.colomboSuburbsTimeline || '1–2 working days')
      .trim()
      .slice(0, 64)
  };

  let { error } = await client
    .from('store_settings')
    .upsert(fullSettingsRow, { onConflict: 'id' });

  if (
    error &&
    (error.code === 'PGRST204' ||
      error.code === '42703' ||
      /colombo_suburbs_/i.test(error.message))
  ) {
    const retry = await client
      .from('store_settings')
      .upsert(baseSettingsRow, { onConflict: 'id' });
    error = retry.error;
  }

  if (error) throw new Error(error.message);
}

export async function seedInitialSupabaseData(): Promise<{
  products: number;
  occasions: number;
  articles: number;
  formats: number;
}> {
  const { user } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();

  for (const occ of DEFAULT_OCCASION_CATEGORIES) {
    const cleanOcc = sanitizeOccasionPayload(occ);
    await client.from('product_categories').upsert(
      {
        id: cleanOcc.id,
        name: cleanOcc.title,
        slug: cleanOcc.slug,
        subtitle: cleanOcc.subtitle || '',
        description: cleanOcc.description || '',
        active: cleanOcc.isActive,
        display_order: cleanOcc.displayOrder
      },
      { onConflict: 'id' }
    );
  }

  for (const product of FRAGRANCES) {
    await writeProductWithAuthorizedUser(user, product);
  }

  for (const occ of DEFAULT_OCCASION_CATEGORIES) {
    await saveOccasionToSupabase(occ);
  }

  for (const art of JOURNAL_ARTICLES) {
    await saveArticleToSupabase({
      ...art,
      status: 'published',
      isPublished: true
    });
  }

  await saveStoreSettingsToSupabase({
    ...DEFAULT_STORE_SETTINGS,
    bottleFormats: mergeBottleFormatsWithDefaults(DEFAULT_BOTTLE_FORMATS),
    occasionCategories: DEFAULT_OCCASION_CATEGORIES
  });

  return {
    products: FRAGRANCES.length,
    occasions: DEFAULT_OCCASION_CATEGORIES.length,
    articles: JOURNAL_ARTICLES.length,
    formats: DEFAULT_BOTTLE_FORMATS.length
  };
}

// =========================================================
// 6. TEAM & ROLES MANAGEMENT (admins + admin_invites)
// =========================================================
function normalizeInviteId(email: string): string {
  const slug = email
    .trim()
    .toLowerCase()
    .replace(/@/g, '-at-')
    .replace(/\./g, '-')
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
  return `inv-${slug || Date.now()}`;
}

function hydrateAdminUser(row: Record<string, any>): AdminUserRecord {
  return {
    uid: String(row.user_id),
    email: String(row.email || '').toLowerCase(),
    displayName: row.display_name || undefined,
    role: (row.role || 'moderator') as AdminRole,
    active: row.active !== false,
    inviteId: row.invite_id || undefined,
    invitedByUid: row.invited_by_uid || undefined,
    invitedByEmail: row.invited_by_email || undefined,
    createdAt: row.created_at || undefined,
    updatedAt: row.updated_at || undefined
  };
}

function hydrateAdminInvite(row: Record<string, any>): AdminInviteRecord {
  return {
    id: String(row.id),
    email: String(row.email || '').toLowerCase(),
    displayName: row.display_name || undefined,
    role: (row.role || 'moderator') as AdminRole,
    active: row.active !== false,
    claimedByUid: row.claimed_by_uid || undefined,
    invitedByUid: String(row.invited_by_uid || ''),
    invitedByEmail: String(row.invited_by_email || PRIMARY_ADMIN_EMAIL),
    createdAt: row.created_at || undefined,
    updatedAt: row.updated_at || undefined
  };
}

export async function fetchAdminDirectorySnapshot(): Promise<{
  admins: AdminUserRecord[];
  invites: AdminInviteRecord[];
}> {
  if (!supabase) return { admins: [], invites: [] };
  const [{ data: adminRows, error: admErr }, { data: inviteRows, error: invErr }] =
    await Promise.all([
      supabase.from('admins').select('*').order('created_at', { ascending: true }).limit(50),
      supabase
        .from('admin_invites')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)
    ]);

  if (admErr) throw new Error(admErr.message);
  if (invErr) throw new Error(invErr.message);

  return {
    admins: (adminRows || []).map(hydrateAdminUser),
    invites: (inviteRows || []).map(hydrateAdminInvite)
  };
}

export function subscribeAdminUsers(
  onData: (admins: AdminUserRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      const { data, error } = await supabase
        .from('admins')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(50);
      if (error) throw new Error(error.message);
      if (active) onData((data || []).map(hydrateAdminUser));
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`admins-sync-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'admins' }, () => void load())
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export function subscribeAdminInvites(
  onData: (invites: AdminInviteRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_invites')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      if (active) onData((data || []).map(hydrateAdminInvite));
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`admin-invites-sync-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'admin_invites' },
      () => void load()
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function addAdminMemberOrInvite(input: {
  email: string;
  role: AdminRole;
  uid?: string;
  displayName?: string;
}): Promise<{ mode: 'direct_uid' | 'email_invite'; targetId: string }> {
  const { user: actor } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const cleanRole: AdminRole = VALID_ADMIN_ROLES.includes(input.role) ? input.role : 'moderator';
  const cleanName = (input.displayName || '').trim().slice(0, 80);
  const cleanUid = (input.uid || '').trim();

  if (cleanUid) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanUid)) {
      throw new Error('Supabase User ID must be a valid UUID (from Supabase Auth -> Users).');
    }
    if (cleanEmail === PRIMARY_ADMIN_EMAIL.toLowerCase() && cleanRole !== 'admin') {
      throw new Error('Cannot downgrade the Primary Owner role.');
    }
    const { error } = await client.from('admins').upsert(
      {
        user_id: cleanUid,
        email: cleanEmail,
        display_name: cleanName || null,
        role: cleanRole,
        active: true,
        invited_by_uid: actor.uid,
        invited_by_email: actor.email || PRIMARY_ADMIN_EMAIL
      },
      { onConflict: 'user_id' }
    );
    if (error) throw new Error(error.message);
    return { mode: 'direct_uid', targetId: cleanUid };
  }

  const inviteId = normalizeInviteId(cleanEmail);
  const { error } = await client.from('admin_invites').upsert(
    {
      id: inviteId,
      email: cleanEmail,
      display_name: cleanName || null,
      role: cleanRole,
      active: true,
      invited_by_uid: actor.uid,
      invited_by_email: actor.email || PRIMARY_ADMIN_EMAIL
    },
    { onConflict: 'email' }
  );
  if (error) throw new Error(error.message);
  return { mode: 'email_invite', targetId: inviteId };
}

export async function updateAdminUserRoleOrStatus(
  targetUid: string,
  updates: { role?: AdminRole; active?: boolean; displayName?: string }
): Promise<void> {
  const { user: actor } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  if (targetUid === actor.uid) {
    throw new Error('Your active Primary Super Admin session cannot be downgraded or suspended.');
  }

  const { data: existing } = await client
    .from('admins')
    .select('email')
    .eq('user_id', targetUid)
    .maybeSingle();

  if (existing && String(existing.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('The Primary Owner account cannot be downgraded or suspended.');
  }

  const payload: Record<string, any> = {};
  if (updates.role && VALID_ADMIN_ROLES.includes(updates.role)) {
    payload.role = updates.role;
  }
  if (typeof updates.active === 'boolean') {
    payload.active = updates.active;
  }
  if (typeof updates.displayName === 'string') {
    payload.display_name = updates.displayName.trim().slice(0, 80) || null;
  }

  const { error } = await client.from('admins').update(payload).eq('user_id', targetUid);
  if (error) throw new Error(error.message);
}

export async function deleteAdminUserFromSupabase(targetUid: string): Promise<void> {
  const { user: actor } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  if (targetUid === actor.uid) {
    throw new Error('You cannot remove your own active admin account.');
  }
  const { data: existing } = await client
    .from('admins')
    .select('email')
    .eq('user_id', targetUid)
    .maybeSingle();

  if (existing && String(existing.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Cannot remove the Primary Owner account.');
  }

  const { error } = await client.from('admins').delete().eq('user_id', targetUid);
  if (error) throw new Error(error.message);
}

export async function updateAdminInvite(
  inviteId: string,
  updates: { role?: AdminRole; active?: boolean; displayName?: string }
): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const payload: Record<string, any> = {};
  if (updates.role && VALID_ADMIN_ROLES.includes(updates.role)) {
    payload.role = updates.role;
  }
  if (typeof updates.active === 'boolean') {
    payload.active = updates.active;
  }
  if (typeof updates.displayName === 'string') {
    payload.display_name = updates.displayName.trim().slice(0, 80) || null;
  }

  const { error } = await client.from('admin_invites').update(payload).eq('id', inviteId);
  if (error) throw new Error(error.message);
}

export async function deleteAdminInviteFromSupabase(inviteId: string): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const { error } = await client.from('admin_invites').delete().eq('id', inviteId);
  if (error) throw new Error(error.message);
}

// =========================================================
// 7. PROMO COUPONS (coupons table + RPC validate_coupon_code)
// =========================================================
export function normalizeCouponCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

function hydrateCouponFromRow(row: Record<string, any>): Coupon {
  return {
    id: String(row.id || row.code),
    code: String(row.code || row.id),
    type: row.type === 'fixed' ? 'fixed' : 'percentage',
    value: Number(row.value || 0),
    minSpendLKR: row.min_spend_lkr != null ? Number(row.min_spend_lkr) : undefined,
    maxDiscountLKR: row.max_discount_lkr != null ? Number(row.max_discount_lkr) : undefined,
    expiryDate: row.expiry_date ? String(row.expiry_date) : undefined,
    usageLimit: row.usage_limit != null ? Number(row.usage_limit) : undefined,
    usedCount: row.used_count != null ? Number(row.used_count) : 0,
    isActive: row.is_active !== false
  };
}

export function subscribeCoupons(
  onData: (coupons: Coupon[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!supabase) return () => {};
  let active = true;

  const load = async () => {
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      if (active) onData((data || []).map(hydrateCouponFromRow));
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  void load();

  const channel = supabase
    .channel(`coupons-sync-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'coupons' }, () => void load())
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function saveCouponToSupabase(coupon: Coupon): Promise<Coupon> {
  const { user } = await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanCode = normalizeCouponCode(coupon.code || coupon.id);
  if (cleanCode.length < 2) {
    throw new Error('Promo code must be at least 2 characters (letters, numbers, - or _).');
  }
  const cleanType = coupon.type === 'fixed' ? 'fixed' : 'percentage';
  const cleanVal =
    cleanType === 'percentage'
      ? Math.min(100, Math.max(1, Math.round(Number(coupon.value) || 0)))
      : Math.min(1000000, Math.max(1, Math.round(Number(coupon.value) || 0)));

  const row = {
    id: cleanCode,
    code: cleanCode,
    type: cleanType,
    value: cleanVal,
    min_spend_lkr: coupon.minSpendLKR && coupon.minSpendLKR > 0 ? Math.round(coupon.minSpendLKR) : null,
    max_discount_lkr:
      cleanType === 'percentage' && coupon.maxDiscountLKR && coupon.maxDiscountLKR > 0
        ? Math.round(coupon.maxDiscountLKR)
        : null,
    expiry_date: coupon.expiryDate?.trim() ? coupon.expiryDate.trim().slice(0, 10) : null,
    usage_limit: coupon.usageLimit && coupon.usageLimit > 0 ? Math.round(coupon.usageLimit) : null,
    used_count: typeof coupon.usedCount === 'number' ? Math.max(0, coupon.usedCount) : 0,
    is_active: coupon.isActive !== false,
    updated_by: user.uid
  };

  const { error } = await client.from('coupons').upsert(row, { onConflict: 'id' });
  if (error) throw new Error(error.message);

  return hydrateCouponFromRow(row);
}

export async function deleteCouponFromSupabase(couponId: string): Promise<void> {
  await requireVerifiedAuthorizedUser();
  const client = assertSupabaseConfigured();
  const cleanId = normalizeCouponCode(couponId);
  const { error } = await client.from('coupons').delete().eq('id', cleanId);
  if (error) throw new Error(error.message);
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: Coupon;
  discountAmount: number;
  message: string;
}

export async function validateCouponForCart(
  rawCode: string,
  subtotalLKR: number,
  localCoupons: Coupon[] = []
): Promise<CouponValidationResult> {
  const cleanCode = normalizeCouponCode(rawCode);
  if (cleanCode.length < 2) {
    return { valid: false, discountAmount: 0, message: 'Enter a valid promo code.' };
  }

  if (supabase && isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('validate_coupon_code', {
        p_code: cleanCode,
        p_subtotal: Math.max(0, Math.round(subtotalLKR))
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        const res = data[0];
        const coupon: Coupon | undefined = res.code
          ? {
              id: res.id || res.code,
              code: res.code,
              type: res.type === 'fixed' ? 'fixed' : 'percentage',
              value: Number(res.value || 0),
              minSpendLKR: res.min_spend_lkr != null ? Number(res.min_spend_lkr) : undefined,
              maxDiscountLKR: res.max_discount_lkr != null ? Number(res.max_discount_lkr) : undefined,
              expiryDate: res.expiry_date ? String(res.expiry_date) : undefined,
              usageLimit: res.usage_limit != null ? Number(res.usage_limit) : undefined,
              usedCount: res.used_count != null ? Number(res.used_count) : 0,
              isActive: Boolean(res.valid)
            }
          : undefined;
        return {
          valid: Boolean(res.valid),
          coupon,
          discountAmount: Number(res.discount_amount || 0),
          message: String(res.message || '')
        };
      }
    } catch (err) {
      console.warn('[Coupons] RPC validation fallback:', err);
    }
  }

  const coupon = localCoupons.find((c) => normalizeCouponCode(c.code || c.id) === cleanCode);
  if (!coupon || coupon.isActive === false) {
    return { valid: false, discountAmount: 0, message: 'Promo code is invalid or inactive.' };
  }

  if (coupon.expiryDate) {
    const expMs = new Date(`${coupon.expiryDate}T23:59:59`).getTime();
    if (!Number.isNaN(expMs) && Date.now() > expMs) {
      return { valid: false, discountAmount: 0, message: 'This promo code has expired.' };
    }
  }

  if (coupon.usageLimit && coupon.usageLimit > 0 && (coupon.usedCount ?? 0) >= coupon.usageLimit) {
    return {
      valid: false,
      discountAmount: 0,
      message: 'This promo code has reached its redemption limit.'
    };
  }

  if (coupon.minSpendLKR && coupon.minSpendLKR > 0 && subtotalLKR < coupon.minSpendLKR) {
    return {
      valid: false,
      discountAmount: 0,
      message: `Minimum order of Rs. ${coupon.minSpendLKR.toLocaleString()} required for ${coupon.code}.`
    };
  }

  let discountAmount =
    coupon.type === 'percentage'
      ? Math.round((subtotalLKR * coupon.value) / 100)
      : Math.round(coupon.value);

  if (coupon.type === 'percentage' && coupon.maxDiscountLKR && coupon.maxDiscountLKR > 0) {
    discountAmount = Math.min(discountAmount, coupon.maxDiscountLKR);
  }
  discountAmount = Math.min(subtotalLKR, Math.max(0, discountAmount));

  return {
    valid: true,
    coupon,
    discountAmount,
    message:
      coupon.type === 'percentage'
        ? `${coupon.code} applied (${coupon.value}% off • Save Rs. ${discountAmount.toLocaleString()})`
        : `${coupon.code} applied (Save Rs. ${discountAmount.toLocaleString()})`
  };
}
