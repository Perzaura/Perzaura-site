-- =============================================================================
-- PERZAURA Luxury Extrait de Parfum — Supabase Postgres Schema & Storage Buckets
-- Run this script first in the Supabase SQL Editor (Project -> SQL Editor -> New query).
-- Safe to re-run (idempotent DDL where supported).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. ADMINS & INVITES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'catalog_manager', 'content_editor', 'moderator')),
  active BOOLEAN NOT NULL DEFAULT true,
  invite_id TEXT,
  invited_by_uid UUID,
  invited_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_invites (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'catalog_manager', 'content_editor', 'moderator')),
  active BOOLEAN NOT NULL DEFAULT true,
  claimed_by_uid UUID,
  invited_by_uid UUID,
  invited_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_admins_updated_at ON public.admins;
CREATE TRIGGER trg_admins_updated_at
  BEFORE UPDATE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_admin_invites_updated_at ON public.admin_invites;
CREATE TRIGGER trg_admin_invites_updated_at
  BEFORE UPDATE ON public.admin_invites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. PRODUCTS (Official Z10-Z19 Catalog)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9_-]{2,64}$'),
  code TEXT NOT NULL UNIQUE CHECK (char_length(trim(code)) BETWEEN 2 AND 16),
  brand TEXT NOT NULL DEFAULT 'PERZAURA',
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  reference_fragrance TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'Unisex' CHECK (gender IN ('Male', 'Feminine', 'Unisex')),
  profile TEXT NOT NULL DEFAULT 'Z Collection',
  inspired_by TEXT NOT NULL DEFAULT '',
  concentration TEXT NOT NULL DEFAULT 'Extrait de Parfum',
  price_10ml INTEGER NOT NULL CHECK (price_10ml >= 0 AND price_10ml <= 1000000),
  price_30ml INTEGER NOT NULL CHECK (price_30ml >= 0 AND price_30ml <= 1000000),
  price_50ml INTEGER NOT NULL CHECK (price_50ml >= 0 AND price_50ml <= 1000000),
  compare_price_10ml INTEGER CHECK (compare_price_10ml IS NULL OR (compare_price_10ml >= 0 AND compare_price_10ml <= 1000000)),
  compare_price_30ml INTEGER CHECK (compare_price_30ml IS NULL OR (compare_price_30ml >= 0 AND compare_price_30ml <= 1000000)),
  compare_price_50ml INTEGER CHECK (compare_price_50ml IS NULL OR (compare_price_50ml >= 0 AND compare_price_50ml <= 1000000)),
  description TEXT NOT NULL DEFAULT '',
  image_path TEXT NOT NULL DEFAULT '/images/bottle_30ml_signature.jpg',
  image_storage_path TEXT,
  gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  images_by_volume JSONB NOT NULL DEFAULT '{}'::jsonb,
  tags TEXT[] NOT NULL DEFAULT '{}',
  accent_color TEXT NOT NULL DEFAULT '#C5A059',
  bg_glow TEXT NOT NULL DEFAULT 'rgba(197, 160, 89, 0.12)',
  active BOOLEAN NOT NULL DEFAULT true,
  bestseller BOOLEAN NOT NULL DEFAULT false,
  bestseller_order INTEGER NOT NULL DEFAULT 99,
  display_order INTEGER NOT NULL DEFAULT 99,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS compare_price_10ml INTEGER CHECK (compare_price_10ml IS NULL OR (compare_price_10ml >= 0 AND compare_price_10ml <= 1000000)),
  ADD COLUMN IF NOT EXISTS compare_price_30ml INTEGER CHECK (compare_price_30ml IS NULL OR (compare_price_30ml >= 0 AND compare_price_30ml <= 1000000)),
  ADD COLUMN IF NOT EXISTS compare_price_50ml INTEGER CHECK (compare_price_50ml IS NULL OR (compare_price_50ml >= 0 AND compare_price_50ml <= 1000000));

CREATE INDEX IF NOT EXISTS idx_products_active_order ON public.products (active, display_order);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. PRODUCT STOCK (Per Bottle Format: 10ml, 30ml, 50ml)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_stock (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  bottle_size TEXT NOT NULL CHECK (bottle_size IN ('10ml', '30ml', '50ml')),
  status TEXT NOT NULL DEFAULT 'in_stock' CHECK (status IN ('in_stock', 'low_stock', 'out_of_stock', 'coming_soon', 'hidden')),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 3 CHECK (low_stock_threshold >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, bottle_size)
);

CREATE INDEX IF NOT EXISTS idx_product_stock_product ON public.product_stock (product_id);

DROP TRIGGER IF EXISTS trg_product_stock_updated_at ON public.product_stock;
CREATE TRIGGER trg_product_stock_updated_at
  BEFORE UPDATE ON public.product_stock
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. PRODUCT NOTES (With Z19 Bleu de Chanel Reference Enforcement)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_notes (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  top_notes TEXT[] NOT NULL DEFAULT '{}',
  heart_notes TEXT[] NOT NULL DEFAULT '{}',
  base_notes TEXT[] NOT NULL DEFAULT '{}',
  published BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE OR REPLACE FUNCTION public.enforce_z19_notes_rule()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_code TEXT;
  v_ref TEXT;
  v_has_notes BOOLEAN;
BEGIN
  v_has_notes :=
    COALESCE(array_length(NEW.top_notes, 1), 0) > 0
    OR COALESCE(array_length(NEW.heart_notes, 1), 0) > 0
    OR COALESCE(array_length(NEW.base_notes, 1), 0) > 0
    OR NEW.published = true;

  IF NOT v_has_notes THEN
    RETURN NEW;
  END IF;

  SELECT upper(code), trim(reference_fragrance)
  INTO v_code, v_ref
  FROM public.products
  WHERE id = NEW.product_id;

  IF lower(NEW.product_id) = 'z19' OR v_code = 'Z19' THEN
    IF v_ref NOT IN (
      'Bleu de Chanel Eau de Toilette',
      'Bleu de Chanel Eau de Parfum',
      'Bleu de Chanel Parfum'
    ) THEN
      RAISE EXCEPTION 'Z19 requires selecting one approved Bleu de Chanel concentration (Eau de Toilette, Eau de Parfum, or Parfum) before adding or publishing notes.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_notes_z19_rule ON public.product_notes;
CREATE TRIGGER trg_product_notes_z19_rule
  BEFORE INSERT OR UPDATE ON public.product_notes
  FOR EACH ROW EXECUTE FUNCTION public.enforce_z19_notes_rule();

DROP TRIGGER IF EXISTS trg_product_notes_updated_at ON public.product_notes;
CREATE TRIGGER trg_product_notes_updated_at
  BEFORE UPDATE ON public.product_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. PRODUCT CATEGORIES (Occasions) & ORDERED ASSIGNMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_categories (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9_-]{2,64}$'),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS public.product_category_assignments (
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES public.product_categories(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (product_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_pca_category_order ON public.product_category_assignments (category_id, display_order);

-- -----------------------------------------------------------------------------
-- 6. ARTICLES (PERZAURA Journal CMS)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.articles (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9_-]{2,80}$'),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  slug TEXT NOT NULL UNIQUE CHECK (char_length(trim(slug)) BETWEEN 2 AND 140),
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  cover_image_path TEXT NOT NULL DEFAULT '/images/bottle_50ml_grand.jpg',
  cover_image_alt TEXT NOT NULL DEFAULT '',
  cover_image_storage_path TEXT,
  cover_media_type TEXT NOT NULL DEFAULT 'image' CHECK (cover_media_type IN ('image', 'video')),
  cover_video_url TEXT NOT NULL DEFAULT '',
  cover_video_storage_path TEXT,
  cover_video_poster TEXT NOT NULL DEFAULT '',
  cover_video_poster_storage_path TEXT,
  cover_video_caption TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT 'PERZAURA Editorial',
  date_label TEXT NOT NULL DEFAULT '',
  read_time TEXT NOT NULL DEFAULT '4 min read',
  category TEXT NOT NULL DEFAULT 'Fragrance Journal',
  pull_quote TEXT NOT NULL DEFAULT '',
  content_paragraphs TEXT[] NOT NULL DEFAULT '{}',
  blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags TEXT[] NOT NULL DEFAULT '{}',
  related_fragrance_ids TEXT[] NOT NULL DEFAULT '{}',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished', 'scheduled', 'deleted', 'archived')),
  published_at TIMESTAMPTZ,
  scheduled_publish_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_articles_status_slug ON public.articles (status, slug);

DROP TRIGGER IF EXISTS trg_articles_updated_at ON public.articles;
CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. CUSTOMER REVIEWS + ISOLATED PRIVATE REVIEWER META (Zero Public PII)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{4,80}$'),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 60),
  comment TEXT NOT NULL DEFAULT '' CHECK (char_length(comment) <= 1500),
  overall_rating SMALLINT NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  sillage_rating SMALLINT NOT NULL CHECK (sillage_rating BETWEEN 1 AND 5),
  longevity_rating SMALLINT NOT NULL CHECK (longevity_rating BETWEEN 1 AND 5),
  projection_rating SMALLINT NOT NULL CHECK (projection_rating BETWEEN 1 AND 5),
  verified_purchase_claim BOOLEAN NOT NULL DEFAULT false,
  consent_to_publish BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'hidden')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  moderation_note TEXT CHECK (moderation_note IS NULL OR char_length(moderation_note) <= 500)
);

CREATE INDEX IF NOT EXISTS idx_reviews_status_product ON public.reviews (status, product_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.review_private_meta (
  review_id TEXT PRIMARY KEY REFERENCES public.reviews(id) ON DELETE CASCADE,
  contact_email TEXT NOT NULL CHECK (char_length(contact_email) BETWEEN 3 AND 160),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 8. STORE SETTINGS (Singleton 'store')
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY CHECK (id = 'store'),
  whatsapp_number TEXT NOT NULL DEFAULT '94785791791',
  whatsapp_display TEXT NOT NULL DEFAULT '078 579 1791',
  cod_limit INTEGER NOT NULL DEFAULT 2500 CHECK (cod_limit >= 0 AND cod_limit <= 1000000),
  colombo_delivery_fee INTEGER NOT NULL DEFAULT 350 CHECK (colombo_delivery_fee >= 0 AND colombo_delivery_fee <= 50000),
  colombo_timeline TEXT NOT NULL DEFAULT '1–2 working days',
  colombo_suburbs_delivery_fee INTEGER NOT NULL DEFAULT 425 CHECK (colombo_suburbs_delivery_fee >= 0 AND colombo_suburbs_delivery_fee <= 50000),
  colombo_suburbs_timeline TEXT NOT NULL DEFAULT '1–2 working days',
  islandwide_delivery_fee INTEGER NOT NULL DEFAULT 500 CHECK (islandwide_delivery_fee >= 0 AND islandwide_delivery_fee <= 50000),
  islandwide_timeline TEXT NOT NULL DEFAULT '2–4 working days',
  customer_service_hours TEXT NOT NULL DEFAULT '24/7',
  expected_response_time TEXT NOT NULL DEFAULT 'We aim to reply within 30 minutes.',
  cod_enabled BOOLEAN NOT NULL DEFAULT true,
  bank_transfer_enabled BOOLEAN NOT NULL DEFAULT true,
  concierge_visible BOOLEAN NOT NULL DEFAULT true,
  homepage_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  about_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  exchange_policy_summary TEXT NOT NULL DEFAULT '',
  exchange_policy_full TEXT NOT NULL DEFAULT '',
  footer_description TEXT NOT NULL DEFAULT '',
  custom_filters TEXT[] NOT NULL DEFAULT '{}',
  journal_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  bottle_formats JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS colombo_suburbs_delivery_fee INTEGER NOT NULL DEFAULT 425 CHECK (colombo_suburbs_delivery_fee >= 0 AND colombo_suburbs_delivery_fee <= 50000),
  ADD COLUMN IF NOT EXISTS colombo_suburbs_timeline TEXT NOT NULL DEFAULT '1–2 working days';

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. PROMO COUPONS (Validated Server-Side via RPC; Admin Managed)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coupons (
  id TEXT PRIMARY KEY CHECK (id ~ '^[A-Z0-9_-]{2,32}$'),
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9_-]{2,32}$'),
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value INTEGER NOT NULL CHECK (value > 0),
  min_spend_lkr INTEGER CHECK (min_spend_lkr IS NULL OR min_spend_lkr >= 0),
  max_discount_lkr INTEGER CHECK (max_discount_lkr IS NULL OR max_discount_lkr >= 0),
  expiry_date DATE,
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 10. SUPABASE STORAGE BUCKETS
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'product-images',
    'product-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'bottle-images',
    'bottle-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'article-media',
    'article-media',
    true,
    26214400,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
