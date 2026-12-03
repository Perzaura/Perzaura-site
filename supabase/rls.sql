-- =============================================================================
-- PERZAURA Row Level Security (RLS), Role Helpers & Secure RPC Functions
-- Run this script immediately after supabase/schema.sql in Supabase SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Role & Bootstrap Helpers (SECURITY DEFINER avoids recursive RLS evaluation)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_active_admin(allowed_roles TEXT[] DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins a
    WHERE a.user_id = auth.uid()
      AND a.active = true
      AND (allowed_roles IS NULL OR a.role = ANY(allowed_roles))
  );
$$;

-- Bootstrap / resolve current authenticated admin profile (pure UUID lookup or verified invite claim)
CREATE OR REPLACE FUNCTION public.resolve_my_admin_profile()
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  display_name TEXT,
  role TEXT,
  active BOOLEAN,
  invite_id TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT := lower(trim(COALESCE(auth.jwt() ->> 'email', '')));
  v_name TEXT := trim(COALESCE(auth.jwt() -> 'user_metadata' ->> 'full_name', auth.jwt() -> 'user_metadata' ->> 'name', ''));
  v_email_verified BOOLEAN := false;
  v_invite RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  -- Return existing active admin record matched strictly by Auth UUID
  IF EXISTS (SELECT 1 FROM public.admins a WHERE a.user_id = v_uid) THEN
    RETURN QUERY
      SELECT a.user_id, a.email, a.display_name, a.role, a.active, a.invite_id, a.created_at, a.updated_at
      FROM public.admins a
      WHERE a.user_id = v_uid AND a.active = true;
    RETURN;
  END IF;

  -- Only verified Auth users may claim a pre-created active staff invite
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = v_uid
      AND lower(trim(COALESCE(u.email, ''))) = v_email
      AND u.email_confirmed_at IS NOT NULL
  ) INTO v_email_verified;

  IF NOT v_email_verified OR v_email = '' THEN
    RETURN;
  END IF;

  SELECT * INTO v_invite
  FROM public.admin_invites i
  WHERE lower(i.email) = v_email AND i.active = true
  LIMIT 1;

  IF FOUND THEN
    INSERT INTO public.admins (
      user_id, email, display_name, role, active, invite_id, invited_by_uid, invited_by_email
    )
    VALUES (
      v_uid,
      v_email,
      COALESCE(NULLIF(left(v_name, 80), ''), v_invite.display_name),
      v_invite.role,
      true,
      v_invite.id,
      v_invite.invited_by_uid,
      v_invite.invited_by_email
    )
    ON CONFLICT ON CONSTRAINT admins_pkey DO NOTHING;

    UPDATE public.admin_invites
      SET claimed_by_uid = v_uid
      WHERE id = v_invite.id;

    RETURN QUERY
      SELECT a.user_id, a.email, a.display_name, a.role, a.active, a.invite_id, a.created_at, a.updated_at
      FROM public.admins a
      WHERE a.user_id = v_uid AND a.active = true;
  END IF;
END;
$$;

-- Exact single promo code lookup for storefront checkout without exposing coupon list
CREATE OR REPLACE FUNCTION public.validate_coupon_code(p_code TEXT, p_subtotal INTEGER)
RETURNS TABLE (
  valid BOOLEAN,
  id TEXT,
  code TEXT,
  type TEXT,
  value INTEGER,
  min_spend_lkr INTEGER,
  max_discount_lkr INTEGER,
  expiry_date DATE,
  usage_limit INTEGER,
  used_count INTEGER,
  discount_amount INTEGER,
  message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := upper(regexp_replace(trim(COALESCE(p_code, '')), '[^A-Za-z0-9_-]', '', 'g'));
  v_sub INTEGER := GREATEST(0, COALESCE(p_subtotal, 0));
  v_coupon public.coupons%ROWTYPE;
  v_discount INTEGER := 0;
BEGIN
  IF char_length(v_clean) < 2 THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::TEXT, NULL::TEXT, 0, NULL::INTEGER, NULL::INTEGER, NULL::DATE, NULL::INTEGER, 0, 0, 'Enter a valid promo code.';
    RETURN;
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons c
  WHERE c.code = v_clean AND c.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::TEXT, NULL::TEXT, 0, NULL::INTEGER, NULL::INTEGER, NULL::DATE, NULL::INTEGER, 0, 0, 'Promo code is invalid or inactive.';
    RETURN;
  END IF;

  IF v_coupon.expiry_date IS NOT NULL AND CURRENT_DATE > v_coupon.expiry_date THEN
    RETURN QUERY SELECT false, v_coupon.id, v_coupon.code, v_coupon.type, v_coupon.value, v_coupon.min_spend_lkr, v_coupon.max_discount_lkr, v_coupon.expiry_date, v_coupon.usage_limit, v_coupon.used_count, 0, 'This promo code has expired.';
    RETURN;
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.usage_limit > 0 AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN QUERY SELECT false, v_coupon.id, v_coupon.code, v_coupon.type, v_coupon.value, v_coupon.min_spend_lkr, v_coupon.max_discount_lkr, v_coupon.expiry_date, v_coupon.usage_limit, v_coupon.used_count, 0, 'This promo code has reached its redemption limit.';
    RETURN;
  END IF;

  IF v_coupon.min_spend_lkr IS NOT NULL AND v_coupon.min_spend_lkr > 0 AND v_sub < v_coupon.min_spend_lkr THEN
    RETURN QUERY SELECT false, v_coupon.id, v_coupon.code, v_coupon.type, v_coupon.value, v_coupon.min_spend_lkr, v_coupon.max_discount_lkr, v_coupon.expiry_date, v_coupon.usage_limit, v_coupon.used_count, 0,
      format('Minimum order of Rs. %s required for %s.', to_char(v_coupon.min_spend_lkr, 'FM999,999,999'), v_coupon.code);
    RETURN;
  END IF;

  IF v_coupon.type = 'percentage' THEN
    v_discount := round((v_sub::NUMERIC * v_coupon.value::NUMERIC) / 100.0)::INTEGER;
    IF v_coupon.max_discount_lkr IS NOT NULL AND v_coupon.max_discount_lkr > 0 THEN
      v_discount := LEAST(v_discount, v_coupon.max_discount_lkr);
    END IF;
  ELSE
    v_discount := v_coupon.value;
  END IF;

  v_discount := LEAST(v_sub, GREATEST(0, v_discount));

  RETURN QUERY SELECT
    true,
    v_coupon.id,
    v_coupon.code,
    v_coupon.type,
    v_coupon.value,
    v_coupon.min_spend_lkr,
    v_coupon.max_discount_lkr,
    v_coupon.expiry_date,
    v_coupon.usage_limit,
    v_coupon.used_count,
    v_discount,
    CASE
      WHEN v_coupon.type = 'percentage' THEN
        format('%s applied (%s%% off • Save Rs. %s)', v_coupon.code, v_coupon.value, to_char(v_discount, 'FM999,999,999'))
      ELSE
        format('%s applied (Save Rs. %s)', v_coupon.code, to_char(v_discount, 'FM999,999,999'))
    END;
END;
$$;

-- -----------------------------------------------------------------------------
-- Enable Row Level Security on ALL application tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_category_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_private_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- Explicit schema & table grants (RLS policies below enforce row-level authorization)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON public.admins, public.admin_invites, public.coupons, public.review_private_meta FROM anon;
REVOKE ALL ON public.products, public.product_stock, public.product_notes, public.product_categories, public.product_category_assignments, public.articles, public.store_settings FROM anon;

GRANT SELECT ON
  public.products,
  public.product_stock,
  public.product_notes,
  public.product_categories,
  public.product_category_assignments,
  public.articles,
  public.store_settings
TO anon, authenticated;

GRANT INSERT ON public.review_private_meta TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.admins,
  public.admin_invites,
  public.products,
  public.product_stock,
  public.product_notes,
  public.product_categories,
  public.product_category_assignments,
  public.articles,
  public.reviews,
  public.review_private_meta,
  public.store_settings,
  public.coupons
TO authenticated;

-- Column-level restriction: public anon role cannot select moderation_note or approved_by
REVOKE ALL ON public.reviews FROM anon;
GRANT SELECT (
  id,
  product_id,
  display_name,
  comment,
  overall_rating,
  sillage_rating,
  longevity_rating,
  projection_rating,
  verified_purchase_claim,
  consent_to_publish,
  status,
  created_at,
  updated_at,
  approved_at
) ON public.reviews TO anon;
GRANT INSERT (
  id,
  product_id,
  display_name,
  comment,
  overall_rating,
  sillage_rating,
  longevity_rating,
  projection_rating,
  verified_purchase_claim,
  consent_to_publish,
  status
) ON public.reviews TO anon;

-- -----------------------------------------------------------------------------
-- 1. ADMINS & ADMIN INVITES POLICIES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "admins_select_own_or_superadmin" ON public.admins;
DROP POLICY IF EXISTS "Users can read their own admin record" ON public.admins;
CREATE POLICY "Users can read their own admin record" ON public.admins
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can read all admin records" ON public.admins;
CREATE POLICY "Admins can read all admin records" ON public.admins
  FOR SELECT TO authenticated
  USING (public.is_active_admin(ARRAY['admin']));

DROP POLICY IF EXISTS "admins_insert_superadmin" ON public.admins;
CREATE POLICY "admins_insert_superadmin" ON public.admins
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin(ARRAY['admin']));

DROP POLICY IF EXISTS "admins_update_superadmin" ON public.admins;
CREATE POLICY "admins_update_superadmin" ON public.admins
  FOR UPDATE TO authenticated
  USING (public.is_active_admin(ARRAY['admin']))
  WITH CHECK (public.is_active_admin(ARRAY['admin']));

DROP POLICY IF EXISTS "admins_delete_superadmin" ON public.admins;
CREATE POLICY "admins_delete_superadmin" ON public.admins
  FOR DELETE TO authenticated
  USING (public.is_active_admin(ARRAY['admin']) AND user_id <> auth.uid());

DROP POLICY IF EXISTS "admin_invites_superadmin_all" ON public.admin_invites;
CREATE POLICY "admin_invites_superadmin_all" ON public.admin_invites
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin']))
  WITH CHECK (public.is_active_admin(ARRAY['admin']));

-- -----------------------------------------------------------------------------
-- 2. PRODUCTS, STOCK, NOTES & CATEGORIES POLICIES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "products_public_select_active" ON public.products;
CREATE POLICY "products_public_select_active" ON public.products
  FOR SELECT TO anon, authenticated
  USING (active = true OR public.is_active_admin(ARRAY['admin', 'catalog_manager', 'content_editor', 'moderator']));

DROP POLICY IF EXISTS "products_catalog_write" ON public.products;
CREATE POLICY "products_catalog_write" ON public.products
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'catalog_manager']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'catalog_manager']));

DROP POLICY IF EXISTS "product_stock_public_select" ON public.product_stock;
CREATE POLICY "product_stock_public_select" ON public.product_stock
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true)
    OR public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  );

DROP POLICY IF EXISTS "product_stock_catalog_write" ON public.product_stock;
CREATE POLICY "product_stock_catalog_write" ON public.product_stock
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'catalog_manager']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'catalog_manager']));

DROP POLICY IF EXISTS "product_notes_public_select_published" ON public.product_notes;
CREATE POLICY "product_notes_public_select_published" ON public.product_notes
  FOR SELECT TO anon, authenticated
  USING (
    (
      published = true
      AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true)
    )
    OR public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  );

DROP POLICY IF EXISTS "product_notes_catalog_write" ON public.product_notes;
CREATE POLICY "product_notes_catalog_write" ON public.product_notes
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'catalog_manager']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'catalog_manager']));

DROP POLICY IF EXISTS "categories_public_select_active" ON public.product_categories;
CREATE POLICY "categories_public_select_active" ON public.product_categories
  FOR SELECT TO anon, authenticated
  USING (active = true OR public.is_active_admin(ARRAY['admin', 'catalog_manager']));

DROP POLICY IF EXISTS "categories_catalog_write" ON public.product_categories;
CREATE POLICY "categories_catalog_write" ON public.product_categories
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'catalog_manager']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'catalog_manager']));

DROP POLICY IF EXISTS "assignments_public_select" ON public.product_category_assignments;
CREATE POLICY "assignments_public_select" ON public.product_category_assignments
  FOR SELECT TO anon, authenticated
  USING (
    (
      EXISTS (SELECT 1 FROM public.product_categories c WHERE c.id = category_id AND c.active = true)
      AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true)
    )
    OR public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  );

DROP POLICY IF EXISTS "assignments_catalog_write" ON public.product_category_assignments;
CREATE POLICY "assignments_catalog_write" ON public.product_category_assignments
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'catalog_manager']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'catalog_manager']));

-- -----------------------------------------------------------------------------
-- 3. ARTICLES POLICIES (Only status = 'published' visible to public)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "articles_public_select_published" ON public.articles;
CREATE POLICY "articles_public_select_published" ON public.articles
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_active_admin(ARRAY['admin', 'content_editor']));

DROP POLICY IF EXISTS "articles_content_write" ON public.articles;
CREATE POLICY "articles_content_write" ON public.articles
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'content_editor']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'content_editor']));

-- -----------------------------------------------------------------------------
-- 4. REVIEWS & PRIVATE META POLICIES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reviews_public_select_approved" ON public.reviews;
CREATE POLICY "reviews_public_select_approved" ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR public.is_active_admin(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "reviews_public_insert_pending" ON public.reviews;
CREATE POLICY "reviews_public_insert_pending" ON public.reviews
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND consent_to_publish = true
    AND overall_rating BETWEEN 1 AND 5
    AND sillage_rating BETWEEN 1 AND 5
    AND longevity_rating BETWEEN 1 AND 5
    AND projection_rating BETWEEN 1 AND 5
    AND approved_at IS NULL
    AND approved_by IS NULL
    AND moderation_note IS NULL
  );

DROP POLICY IF EXISTS "reviews_moderator_update" ON public.reviews;
CREATE POLICY "reviews_moderator_update" ON public.reviews
  FOR UPDATE TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'moderator']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "reviews_moderator_delete" ON public.reviews;
CREATE POLICY "reviews_moderator_delete" ON public.reviews
  FOR DELETE TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "review_private_meta_insert" ON public.review_private_meta;
CREATE POLICY "review_private_meta_insert" ON public.review_private_meta
  FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.reviews r WHERE r.id = review_id));

DROP POLICY IF EXISTS "review_private_meta_moderator_read_delete" ON public.review_private_meta;
CREATE POLICY "review_private_meta_moderator_read_delete" ON public.review_private_meta
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'moderator']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'moderator']));

-- -----------------------------------------------------------------------------
-- 5. STORE SETTINGS & COUPONS POLICIES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "store_settings_public_select" ON public.store_settings;
CREATE POLICY "store_settings_public_select" ON public.store_settings
  FOR SELECT TO anon, authenticated
  USING (id = 'store');

DROP POLICY IF EXISTS "store_settings_authorized_write" ON public.store_settings;
CREATE POLICY "store_settings_authorized_write" ON public.store_settings
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'catalog_manager', 'content_editor']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'catalog_manager', 'content_editor']));

DROP POLICY IF EXISTS "coupons_moderator_admin_all" ON public.coupons;
CREATE POLICY "coupons_moderator_admin_all" ON public.coupons
  FOR ALL TO authenticated
  USING (public.is_active_admin(ARRAY['admin', 'moderator']))
  WITH CHECK (public.is_active_admin(ARRAY['admin', 'moderator']));

-- -----------------------------------------------------------------------------
-- 6. SUPABASE STORAGE OBJECT POLICIES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "perzaura_storage_public_read" ON storage.objects;
CREATE POLICY "perzaura_storage_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('product-images', 'bottle-images', 'article-media'));

DROP POLICY IF EXISTS "perzaura_storage_catalog_write" ON storage.objects;
CREATE POLICY "perzaura_storage_catalog_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'bottle-images')
    AND public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  );

DROP POLICY IF EXISTS "perzaura_storage_catalog_update" ON storage.objects;
CREATE POLICY "perzaura_storage_catalog_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images', 'bottle-images')
    AND public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'bottle-images')
    AND public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  );

DROP POLICY IF EXISTS "perzaura_storage_catalog_delete" ON storage.objects;
CREATE POLICY "perzaura_storage_catalog_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images', 'bottle-images')
    AND public.is_active_admin(ARRAY['admin', 'catalog_manager'])
  );

DROP POLICY IF EXISTS "perzaura_storage_article_write" ON storage.objects;
CREATE POLICY "perzaura_storage_article_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'article-media'
    AND public.is_active_admin(ARRAY['admin', 'content_editor'])
  );

DROP POLICY IF EXISTS "perzaura_storage_article_update" ON storage.objects;
CREATE POLICY "perzaura_storage_article_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'article-media'
    AND public.is_active_admin(ARRAY['admin', 'content_editor'])
  )
  WITH CHECK (
    bucket_id = 'article-media'
    AND public.is_active_admin(ARRAY['admin', 'content_editor'])
  );

DROP POLICY IF EXISTS "perzaura_storage_article_delete" ON storage.objects;
CREATE POLICY "perzaura_storage_article_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'article-media'
    AND public.is_active_admin(ARRAY['admin', 'content_editor'])
  );

-- RPC execution grants (revoke PUBLIC default first)
REVOKE ALL ON FUNCTION public.is_active_admin(TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin(TEXT[]) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.validate_coupon_code(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_coupon_code(TEXT, INTEGER) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.resolve_my_admin_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_my_admin_profile() TO authenticated;

DROP FUNCTION IF EXISTS public.is_primary_owner_jwt();

