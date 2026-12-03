export type VolumeSize = '10ml' | '30ml' | '50ml';

export type SizeAvailabilityStatus =
  | 'in_stock'
  | 'low_stock'
  | 'out_of_stock'
  | 'coming_soon'
  | 'hidden';

export interface SizeAvailabilityEntry {
  status: SizeAvailabilityStatus;
  quantity?: number;
  lowStockThreshold?: number;
}

export type VolumeAvailability = Record<VolumeSize, SizeAvailabilityEntry>;

export type NotesStatus = 'draft' | 'published';

export interface VolumePrices {
  '10ml': number;
  '30ml': number;
  '50ml': number;
}

export interface VolumeStock {
  '10ml': number;
  '30ml': number;
  '50ml': number;
}

export interface ScentNotes {
  top: string[];
  heart: string[];
  base: string[];
  published: boolean;
}

export interface ReviewItem {
  id: string;
  author: string;
  city: string;
  quote: string;
  rating: number;
  date: string;
  isApproved?: boolean;
  isFeatured?: boolean;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

export interface CustomerReview {
  id: string;
  productId: string;
  displayName: string;
  overallRating: number;
  sillageRating?: number;
  longevityRating?: number;
  projectionRating?: number;
  comment: string;
  verifiedPurchaseClaim: boolean;
  consentGiven: boolean;
  status: ReviewStatus;
  moderationNote?: string;
  contactEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRatingSummary {
  count: number;
  overallAvg: number;
}

export interface Fragrance {
  id: string;
  editionNumber: string; // e.g. 'Z10'
  brand?: string; // e.g. 'Creed'
  name: string; // e.g. 'Creed Aventus - Absolute'
  referenceFragrance?: string;
  profile: string;
  inspiredBy: string;
  batch: string;
  prices: VolumePrices;
  compareAtPrices?: Partial<Record<VolumeSize, number>>;
  image: string;
  imageStoragePath?: string;
  galleryImages?: string[];
  imagesByVolume?: Partial<Record<VolumeSize, string>>;
  accentColor: string;
  bgGlow: string;
  notes: ScentNotes;
  notesStatus?: NotesStatus;
  occasionIds?: string[];
  description: string;
  gender?: string;
  quote?: string;
  mood?: string;
  subtitle?: string;
  story?: string;
  tags?: string[];
  skus?: Partial<Record<VolumeSize, string>>;
  concentration?: string;
  isBestSeller?: boolean;
  bestSellerOrder?: number;
  isFeatured?: boolean;
  isLimitedDrop?: boolean;
  isSoldOut?: boolean;
  isInactive?: boolean;
  sortOrder?: number;
  stockCount?: number;
  stock?: VolumeStock;
  sizeAvailability?: VolumeAvailability;
  reviews?: ReviewItem[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface OccasionCategory {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  productIds: string[];
  displayOrder: number;
  isActive: boolean;
}

export interface CartItem {
  id: string;
  fragrance: Fragrance;
  selectedVolume: VolumeSize;
  price: number;
  quantity: number;
  isAuraSet?: boolean;
}

export interface WaitlistEntry {
  editionName: string;
  email: string;
  whatsapp: string;
}

export interface ConciergeRecommendation {
  fragranceName: string;
  matchPercentage: number;
  whyItFits: string;
  scentMemory: string;
  wearAdvice: string;
}

export interface ConciergeResult {
  curatorNote: string;
  recommendations: ConciergeRecommendation[];
  bespokeEngravingIdea?: string;
}

export type ArticleBlockType =
  | 'heading'
  | 'paragraph'
  | 'quote'
  | 'list'
  | 'link'
  | 'image'
  | 'video'
  | 'text';

export interface ArticleBlock {
  id: string;
  type: ArticleBlockType;
  content?: string;
  level?: 2 | 3;
  items?: string[];
  listStyle?: 'unordered' | 'ordered';
  url?: string;
  linkLabel?: string;
  alt?: string;
  caption?: string;
  posterImage?: string;
  citation?: string;
  storagePath?: string;
  posterStoragePath?: string;
}

export type ArticleStatus =
  | 'draft'
  | 'published'
  | 'unpublished'
  | 'scheduled'
  | 'deleted'
  | 'archived';

export interface JournalCategoryConfig {
  id: string;
  name: string;
  slug: string;
  visible: boolean;
  order: number;
}

export interface JournalArticle {
  id: string;
  title: string;
  slug: string;
  category: string;
  readTime: string;
  excerpt: string;
  image: string;
  coverImageAlt?: string;
  coverImageStoragePath?: string;
  coverMediaType?: 'image' | 'video';
  coverVideoUrl?: string;
  coverVideoStoragePath?: string;
  coverVideoPoster?: string;
  coverVideoPosterStoragePath?: string;
  coverVideoCaption?: string;
  date: string;
  scheduledPublishAt?: string;
  author: string;
  pullQuote: string;
  contentParagraphs: string[];
  blocks?: ArticleBlock[];
  tags?: string[];
  status?: ArticleStatus;
  isPublished?: boolean;
  relatedFragranceIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  updatedAt?: string;
}

export interface HomepageConfig {
  heroTitle: string;
  heroTagline: string;
  heroSubtitle: string;
  heroImage: string;
  heroImageStoragePath?: string;
  brandStatementLead: string;
  brandStatementBody: string;
  discoverySetTitle: string;
  discoverySetSubtitle: string;
  featuredFragranceIds: string[];
  activeBuyersCount?: string;
  ordersFulfilledCount?: string;
  customerReviewsMetric?: string;
  dropRecordText?: string;
  socialProofTitle?: string;
  testimonials?: ReviewItem[];
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minSpendLKR?: number;
  maxDiscountLKR?: number;
  expiryDate?: string;
  usageLimit?: number;
  usedCount?: number;
  isActive: boolean;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
}

export interface AboutConfig {
  badgeText: string;
  heroHeading: string;
  tagline: string;
  storyParagraph1: string;
  storyParagraph2: string;
  principle1Title: string;
  principle1Desc: string;
  principle2Title: string;
  principle2Desc: string;
  principle3Title: string;
  principle3Desc: string;
}

export interface BottleFormatConfig {
  id: VolumeSize;
  sizeLabel: string;
  formatName: string;
  badge: string;
  startingPriceLabel: string;
  spraysEstimate: string;
  bottleImage: string;
  bottleImageStoragePath?: string;
  cinematicTitle: string;
  criticRating: number;
  sensoryMoodProse: string;
  bottleCraftNotes: string;
  atomizerMistSpec: string;
  flaconWeightSpec: string;
  occasionPairing: string;
  travelSuitability: string;
  collectorQuote: string;
  collectorAttribution: string;
  isActive?: boolean;
  displayOrder?: number;
}

export interface StoreSettings {
  id: 'store';
  whatsappNumber: string;
  whatsappDisplay: string;
  careHoursLabel: string;
  responseSlaLabel: string;
  colomboFeeLKR: number;
  colomboTimeline: string;
  colomboSuburbsFeeLKR: number;
  colomboSuburbsTimeline: string;
  islandwideFeeLKR: number;
  islandwideTimeline: string;
  codMaxSubtotalLKR: number;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  conciergeVisible: boolean;
  homepageConfig: HomepageConfig;
  aboutConfig: AboutConfig;
  exchangePolicySummary: string;
  exchangePolicyFull: string;
  footerDescription: string;
  customFilters: string[];
  journalCategories?: JournalCategoryConfig[];
  bottleFormats?: BottleFormatConfig[];
  occasionCategories?: OccasionCategory[];
}

export interface WebsiteDataPayload {
  timestamp: string;
  version: string;
  fragrances: Fragrance[];
  articles: JournalArticle[];
  homepageConfig: HomepageConfig;
  aboutConfig?: AboutConfig;
  coupons: Coupon[];
  customFilters?: string[];
  whatsappNumber?: string;
  bottleFormats?: BottleFormatConfig[];
  occasionCategories?: OccasionCategory[];
  storeSettings?: StoreSettings;
}

export type AdminRole = 'admin' | 'catalog_manager' | 'content_editor' | 'moderator';

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  active: boolean;
  inviteId?: string;
  invitedByUid?: string;
  invitedByEmail?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminInviteRecord {
  id: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  active: boolean;
  claimedByUid?: string;
  invitedByUid: string;
  invitedByEmail: string;
  createdAt?: string;
  updatedAt?: string;
}
