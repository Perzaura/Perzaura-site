-- =============================================================================
-- PERZAURA Supabase RLS Verification Script (Safe Non-Destructive Transaction)
-- Run in Supabase SQL Editor after schema.sql, rls.sql, and seed.sql.
-- Rolls back at the end so zero test rows remain in production.
-- =============================================================================

BEGIN;

-- 1. Seed a temporary inactive product, draft note, draft article, and pending review as postgres
INSERT INTO public.products (id, code, brand, name, gender, price_10ml, price_30ml, price_50ml, active)
VALUES ('z99', 'Z99', 'Test', 'Hidden Test Edition', 'Unisex', 2000, 4200, 6000, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_notes (id, product_id, top_notes, published)
VALUES ('z10-test-draft', 'z10', ARRAY['SecretDraftNote'], false)
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO public.articles (id, title, slug, status)
VALUES ('test-draft-art', 'Draft Hidden Story', 'test-draft-art', 'draft')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reviews (id, product_id, display_name, overall_rating, sillage_rating, longevity_rating, projection_rating, consent_to_publish, status)
VALUES ('rev-test-pending', 'z10', 'Pending Tester', 5, 5, 5, 5, true, 'pending')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.review_private_meta (review_id, contact_email)
VALUES ('rev-test-pending', 'private-tester@example.com')
ON CONFLICT (review_id) DO NOTHING;

-- 2. Impersonate anonymous public storefront role
SET LOCAL ROLE anon;

DO $$
DECLARE
  v_count INTEGER;
BEGIN
  -- Public MUST NOT see inactive products
  SELECT count(*) INTO v_count FROM public.products WHERE id = 'z99';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS FAIL: anon read inactive product z99';
  END IF;

  -- Public MUST NOT see unpublished notes
  SELECT count(*) INTO v_count FROM public.product_notes WHERE published = false;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS FAIL: anon read unpublished notes';
  END IF;

  -- Public MUST NOT see draft articles
  SELECT count(*) INTO v_count FROM public.articles WHERE status <> 'published';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS FAIL: anon read non-published articles';
  END IF;

  -- Public MUST NOT see pending reviews (column-safe query)
  SELECT count(*) INTO v_count FROM public.reviews WHERE status <> 'approved';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS FAIL: anon read non-approved reviews';
  END IF;
END $$;

-- Public MUST be blocked from reading private review emails or admins table
DO $$
BEGIN
  BEGIN
    PERFORM * FROM public.review_private_meta LIMIT 1;
    RAISE EXCEPTION 'RLS FAIL: anon was able to select review_private_meta';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM public.admins LIMIT 1;
    RAISE EXCEPTION 'RLS FAIL: anon was able to select admins';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

-- Public MUST be blocked from self-approving a review on INSERT
DO $$
BEGIN
  BEGIN
    INSERT INTO public.reviews (
      id, product_id, display_name, overall_rating, sillage_rating, longevity_rating, projection_rating, consent_to_publish, status
    ) VALUES (
      'rev-evil-self-approve', 'z10', 'Attacker', 5, 5, 5, 5, true, 'approved'
    );
    RAISE EXCEPTION 'RLS FAIL: anon self-approved a review!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

-- Public MUST be allowed to submit a pending review with consent_to_publish = true
INSERT INTO public.reviews (
  id, product_id, display_name, comment, overall_rating, sillage_rating, longevity_rating, projection_rating, consent_to_publish, status
) VALUES (
  'rev-valid-pending-test', 'z10', 'Kasun R.', 'Calm citrus and smoky depth.', 5, 4, 5, 4, true, 'pending'
);

RESET ROLE;

ROLLBACK;
