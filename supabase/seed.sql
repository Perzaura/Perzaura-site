-- =============================================================================
-- PERZAURA Official Z10–Z19 Seed & Live Firestore Export Migration
-- Run after supabase/schema.sql and supabase/rls.sql.
-- Migrates ONLY Z10–Z19 products, official bottle formats, occasion curations,
-- store settings, the 3 live exported Firestore articles, and 3 approved reviews.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PRODUCTS (Z10–Z19 ONLY)
-- -----------------------------------------------------------------------------
INSERT INTO public.products (
  id, code, brand, name, reference_fragrance, gender, profile, inspired_by,
  concentration, price_10ml, price_30ml, price_50ml, description, image_path,
  gallery_images, tags, active, bestseller, bestseller_order, display_order
)
VALUES
  (
    'z10', 'Z10', 'Creed', 'Creed Aventus - Absolute', 'Creed Aventus Absolu', 'Male',
    'Signature Executive Extrait', 'Creed Aventus - Absolute', 'Extrait de Parfum',
    2200, 5000, 7200,
    'Edition Z10 — Inspired by Creed Aventus - Absolute. Poured as a concentrated Extrait de Parfum using fine perfume oils imported from Germany for commanding all-day poise in Sri Lanka.',
    '/images/bottle_obsidian_oud_1786172121355.jpg',
    '["/images/bottle_obsidian_oud_1786172121355.jpg"]'::jsonb,
    ARRAY['Male', 'Best Seller', 'Evening'],
    true, true, 1, 1
  ),
  (
    'z11', 'Z11', 'Azzaro', 'Azzarro Most Wanted (New)', 'Azzaro The Most Wanted', 'Male',
    'Evening Statement Extrait', 'Azzarro Most Wanted (New)', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z11 — Inspired by Azzarro Most Wanted (New). Crafted as an Extrait de Parfum with imported German perfume oils tuned for warm Sri Lankan evenings.',
    '/images/bottle_obsidian_oud_1786172121355.jpg',
    '["/images/bottle_obsidian_oud_1786172121355.jpg"]'::jsonb,
    ARRAY['Male', 'Evening'],
    true, true, 2, 2
  ),
  (
    'z12', 'Z12', 'Carolina Herrera', 'Carolina Good girl', 'Carolina Herrera Good Girl', 'Feminine',
    'Modern Feminine Extrait', 'Carolina Good girl', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z12 — Inspired by Carolina Good girl. An Extrait de Parfum composed with fine German perfume oils for poised evening presence.',
    '/images/bottle_nocturnal_rose_1786172160372.jpg',
    '["/images/bottle_nocturnal_rose_1786172160372.jpg"]'::jsonb,
    ARRAY['Feminine', 'Evening'],
    true, true, 3, 3
  ),
  (
    'z13', 'Z13', 'Dior', 'Dior Feranheit', 'Dior Fahrenheit', 'Male',
    'Heritage Classic Extrait', 'Dior Feranheit', 'Extrait de Parfum',
    2000, 3000, 4000,
    'Edition Z13 — Inspired by Dior Feranheit. High-concentration Extrait de Parfum using German perfume oils for enduring architectural character.',
    '/images/bottle_obsidian_oud_1786172121355.jpg',
    '["/images/bottle_obsidian_oud_1786172121355.jpg"]'::jsonb,
    ARRAY['Male', 'Classic'],
    true, false, 4, 4
  ),
  (
    'z14', 'Z14', 'Parfums de Marly', 'Parfums de Marly Althaïr', 'Parfums de Marly Althaïr', 'Male',
    'Velvet Reserve Extrait', 'Parfums de Marly Althaïr', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z14 — Inspired by Parfums de Marly Althaïr. Poured in Extrait de Parfum strength using imported German perfume oils for lingering evening warmth.',
    '/images/bottle_solar_nectar_1786172139078.jpg',
    '["/images/bottle_solar_nectar_1786172139078.jpg"]'::jsonb,
    ARRAY['Male', 'Evening'],
    true, false, 5, 5
  ),
  (
    'z15', 'Z15', 'Parfums de Marly', 'Parfums de Marly Delina', 'Parfums de Marly Delina', 'Feminine',
    'Luminous Couture Extrait', 'Parfums de Marly Delina', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z15 — Inspired by Parfums de Marly Delina. Formulated as an Extrait de Parfum with imported German oils for graceful tropical daytime and reception wear.',
    '/images/bottle_nocturnal_rose_1786172160372.jpg',
    '["/images/bottle_nocturnal_rose_1786172160372.jpg"]'::jsonb,
    ARRAY['Feminine', 'Daytime'],
    true, true, 4, 6
  ),
  (
    'z16', 'Z16', 'Bvlgari', 'Bvlgari Tygar', 'Bvlgari Le Gemme Tygar', 'Male',
    'Refined Daytime Extrait', 'Bvlgari Tygar', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z16 — Inspired by Bvlgari Tygar. Concentrated Extrait de Parfum crafted from fine German perfume oils for crisp projection from morning to evening.',
    '/images/bottle_solar_nectar_1786172139078.jpg',
    '["/images/bottle_solar_nectar_1786172139078.jpg"]'::jsonb,
    ARRAY['Male', 'Office', 'Daytime'],
    true, true, 5, 7
  ),
  (
    'z17', 'Z17', 'Maison Martin Margiela', 'Maison Martin Margiela Fireplace', 'Maison Margiela By the Fireplace', 'Unisex',
    'Atmospheric Unisex Extrait', 'Maison Martin Margiela Fireplace', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z17 — Inspired by Maison Martin Margiela Fireplace. Unisex Extrait de Parfum poured with German perfume oils for intimate evenings and air-conditioned retreats.',
    '/images/raw_ingredients_oud_1786172180172.jpg',
    '["/images/raw_ingredients_oud_1786172180172.jpg"]'::jsonb,
    ARRAY['Unisex', 'Evening'],
    true, false, 8, 8
  ),
  (
    'z18', 'Z18', 'Creed', 'Creed Carmina', 'Creed Carmina', 'Feminine',
    'Bespoke Evening Extrait', 'Creed Carmina', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z18 — Inspired by Creed Carmina. Rich Extrait de Parfum compounded with imported German oils for poised black-tie occasions.',
    '/images/bottle_nocturnal_rose_1786172160372.jpg',
    '["/images/bottle_nocturnal_rose_1786172160372.jpg"]'::jsonb,
    ARRAY['Feminine', 'Evening'],
    true, false, 9, 9
  ),
  (
    'z19', 'Z19', 'Chanel', 'Chanel Blue De Chanel', 'Bleu de Chanel Eau de Parfum', 'Male',
    'All-Occasion Tailored Extrait', 'Chanel Blue De Chanel', 'Extrait de Parfum',
    2000, 4200, 6000,
    'Edition Z19 — Inspired by Chanel Blue De Chanel. Effortlessly versatile Extrait de Parfum formulated with imported German perfume oils for Sri Lankan boardrooms and evenings alike.',
    '/images/bottle_30ml_signature.jpg',
    '["/images/bottle_30ml_signature.jpg"]'::jsonb,
    ARRAY['Male', 'Office', 'Signature'],
    true, true, 6, 10
  )
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  brand = EXCLUDED.brand,
  name = EXCLUDED.name,
  reference_fragrance = EXCLUDED.reference_fragrance,
  gender = EXCLUDED.gender,
  price_10ml = EXCLUDED.price_10ml,
  price_30ml = EXCLUDED.price_30ml,
  price_50ml = EXCLUDED.price_50ml,
  description = EXCLUDED.description,
  image_path = EXCLUDED.image_path,
  bestseller = EXCLUDED.bestseller,
  bestseller_order = EXCLUDED.bestseller_order,
  display_order = EXCLUDED.display_order;

-- -----------------------------------------------------------------------------
-- 2. PRODUCT STOCK (10ml, 30ml, 50ml per Z10-Z19)
-- -----------------------------------------------------------------------------
INSERT INTO public.product_stock (id, product_id, bottle_size, status, quantity, low_stock_threshold)
SELECT
  p.id || '-' || s.bottle_size,
  p.id,
  s.bottle_size,
  'in_stock',
  s.default_qty,
  s.default_threshold
FROM public.products p
CROSS JOIN (
  VALUES
    ('10ml', 20, 5),
    ('30ml', 30, 5),
    ('50ml', 15, 3)
) AS s(bottle_size, default_qty, default_threshold)
WHERE p.id IN ('z10','z11','z12','z13','z14','z15','z16','z17','z18','z19')
ON CONFLICT (product_id, bottle_size) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. PRODUCT NOTES (Default Unpublished Empty Rows Ready for Curator Notes)
-- -----------------------------------------------------------------------------
INSERT INTO public.product_notes (id, product_id, top_notes, heart_notes, base_notes, published)
SELECT
  p.id || '-notes',
  p.id,
  '{}'::TEXT[],
  '{}'::TEXT[],
  '{}'::TEXT[],
  false
FROM public.products p
WHERE p.id IN ('z10','z11','z12','z13','z14','z15','z16','z17','z18','z19')
ON CONFLICT (product_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 4. OCCASION CATEGORIES & ASSIGNMENTS
-- -----------------------------------------------------------------------------
INSERT INTO public.product_categories (id, name, slug, subtitle, description, active, display_order)
VALUES
  ('daytime', 'Daytime & Warm Weather', 'daytime-warm-weather', 'Composed Clarity for Tropical Light', 'Editions crafted to stay crisp, airy, and polished under Sri Lankan sun and coastal humidity.', true, 1),
  ('evening', 'Evening & After Hours', 'evening-after-hours', 'Commanding Projection After Dusk', 'Rich, concentrated Extrait de Parfum creations built for receptions, dinners, and late nights.', true, 2),
  ('office', 'Office & Boardroom', 'office-boardroom', 'Tailored Presence in Air-Conditioned Spaces', 'Focused, confident trails engineered to command respect in formal meetings without overwhelming.', true, 3),
  ('date-night', 'Date Night & Special Occasions', 'intimate-date-night', 'Close-Range Magnetism', 'Memorable signatures designed for inviting skin-scent allure across evening gatherings.', true, 4),
  ('signature', 'Everyday Signatures', 'all-year-signature', 'Versatile Wardrobe Cornerstones', 'Reliable multi-setting Extraits chosen most frequently by collectors across Sri Lanka.', true, 5)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  active = EXCLUDED.active,
  display_order = EXCLUDED.display_order;

INSERT INTO public.product_category_assignments (product_id, category_id, display_order)
VALUES
  ('z16', 'daytime', 1), ('z19', 'daytime', 2), ('z15', 'daytime', 3), ('z13', 'daytime', 4),
  ('z10', 'evening', 1), ('z11', 'evening', 2), ('z12', 'evening', 3), ('z14', 'evening', 4), ('z17', 'evening', 5), ('z18', 'evening', 6),
  ('z10', 'office', 1), ('z19', 'office', 2), ('z16', 'office', 3), ('z13', 'office', 4),
  ('z11', 'date-night', 1), ('z12', 'date-night', 2), ('z15', 'date-night', 3), ('z17', 'date-night', 4), ('z18', 'date-night', 5),
  ('z10', 'signature', 1), ('z19', 'signature', 2), ('z12', 'signature', 3), ('z15', 'signature', 4), ('z16', 'signature', 5), ('z14', 'signature', 6)
ON CONFLICT (product_id, category_id) DO UPDATE SET display_order = EXCLUDED.display_order;

-- -----------------------------------------------------------------------------
-- 5. STORE SETTINGS (WhatsApp +94 78 579 1791, COD Rs. 2,500, Delivery Fees)
-- -----------------------------------------------------------------------------
INSERT INTO public.store_settings (
  id, whatsapp_number, whatsapp_display, cod_limit, colombo_delivery_fee, colombo_timeline,
  colombo_suburbs_delivery_fee, colombo_suburbs_timeline,
  islandwide_delivery_fee, islandwide_timeline, customer_service_hours, expected_response_time,
  cod_enabled, bank_transfer_enabled, concierge_visible, homepage_config, about_config,
  exchange_policy_summary, exchange_policy_full, footer_description, custom_filters,
  journal_categories, bottle_formats
)
VALUES (
  'store',
  '94785791791',
  '078 579 1791',
  2500,
  350,
  '1–2 working days',
  425,
  '1–2 working days',
  500,
  '2–4 working days',
  '24/7',
  'We aim to reply within 30 minutes.',
  true,
  true,
  true,
  '{
    "heroTitle": "THE Z COLLECTION",
    "heroTagline": "Your Aura Precedes You.",
    "heroSubtitle": "Concentrated Extrait de Parfum crafted with fine perfume oils imported from Germany—tailored for composed all-day wear in Sri Lanka.",
    "heroImage": "/images/perzaura_hero_bg_1786172102883.jpg",
    "brandStatementLead": "Quiet Luxury. Lasting Concentration.",
    "brandStatementBody": "Every Z Collection bottle is compounded with imported German perfume oils in high-longevity Extrait de Parfum strength, poured into minimalist clear architectural glass in 10 ml, 30 ml, and 50 ml formats.",
    "discoverySetTitle": "Explore 10 ml Pocket Editions",
    "discoverySetSubtitle": "Experience any Z10–Z19 Extrait de Parfum from Rs. 2,000 before choosing your 50 ml Reserve.",
    "featuredFragranceIds": ["z10", "z11", "z12", "z15", "z16", "z19"]
  }'::jsonb,
  '{
    "badgeText": "PERZAURA Sri Lanka",
    "heroHeading": "Composed Luxury, Crafted for Lasting Memory.",
    "tagline": "Your Aura Precedes You.",
    "storyParagraph1": "PERZAURA was founded in Sri Lanka with a singular conviction: exceptional fragrance should feel calm, enduring, and honest. Rather than fleeting body mists or diluted sprays, we bottle pure Extrait de Parfum crafted with fine perfume oils imported from Germany.",
    "storyParagraph2": "Each edition in the Z10–Z19 Collection is evaluated in real tropical warmth and air-conditioned spaces across Colombo, Kandy, and Galle before release—ensuring graceful projection from morning boardrooms to evening receptions.",
    "principle1Title": "German Perfume Oils",
    "principle1Desc": "Compounded with fine imported German perfume oils selected for clarity, balance, and 8+ hours of skin longevity.",
    "principle2Title": "Three Measured Formats",
    "principle2Desc": "Choose 10 ml Pocket (>150 sprays), 30 ml Signature (>300 sprays), or 50 ml Grand (>500 sprays) in clear heavy-base glass flacons.",
    "principle3Title": "Human WhatsApp Concierge",
    "principle3Desc": "No stored customer addresses or intrusive tracking—every order is confirmed personally on WhatsApp at 078 579 1791."
  }'::jsonb,
  'Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days.',
  'Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days of delivery. Contact PERZAURA Client Care via WhatsApp (078 579 1791) with your sealed package photo.',
  'Modern Sri Lankan Extrait de Parfum house crafting the Z10–Z19 Collection with fine perfume oils imported from Germany.',
  ARRAY['Best Seller', 'Evening', 'Daytime', 'Office', 'Classic', 'Signature'],
  '[
    {"id":"cat-journal","name":"Fragrance Journal","slug":"fragrance-journal","visible":true,"order":1},
    {"id":"cat-craft","name":"Extrait Craft","slug":"extrait-craft","visible":true,"order":2},
    {"id":"cat-climate","name":"Tropical Climate Guide","slug":"tropical-climate-guide","visible":true,"order":3},
    {"id":"cat-rituals","name":"Wearing Rituals","slug":"wearing-rituals","visible":true,"order":4}
  ]'::jsonb,
  '[
    {
      "id":"10ml","sizeLabel":"10 ml","formatName":"Pocket","badge":"Try a new aura","startingPriceLabel":"From Rs. 2,000","spraysEstimate":"More than 150 sprays",
      "bottleImage":"/images/bottle_10ml_pocket.jpg","cinematicTitle":"Discovery & Carry Flacon","criticRating":9.2,
      "sensoryMoodProse":"Designed for effortless pocket carry and midday refreshment across Colombo commutes or weekend escapes, giving you generous time to experience an Extrait de Parfum on skin before choosing a larger flacon.",
      "bottleCraftNotes":"Heavy-walled clear architectural glass finished with a precision black cap and minimal serif label.",
      "atomizerMistSpec":"Fine pressurized micro-mist plume calibrated for clean pulse-point application.","flaconWeightSpec":"Approx. 48g pocket glass • Travel cabin ready",
      "occasionPairing":"Office carry, gym kit, dinner transitions, and fragrance testing","travelSuitability":"Flight-safe & humid climate seal",
      "collectorQuote":"Ideal for testing a new Z Edition for three full weeks before upgrading to 50 ml.","collectorAttribution":"PERZAURA Studio Curators • Colombo",
      "isActive":true,"displayOrder":1
    },
    {
      "id":"30ml","sizeLabel":"30 ml","formatName":"Signature","badge":"Everyday signature wear","startingPriceLabel":"From Rs. 3,000","spraysEstimate":"More than 300 sprays",
      "bottleImage":"/images/bottle_30ml_signature.jpg","cinematicTitle":"Daily Ritual Flacon","criticRating":9.6,
      "sensoryMoodProse":"Balanced in the hand and generous on the dresser—the 30 ml Signature bottle delivers months of confident daily wear with Extrait de Parfum longevity that stays composed through tropical afternoons and air-conditioned offices.",
      "bottleCraftNotes":"Thick-base square clear glass flacon crowned with a weighted matte obsidian collar and gold atomizer.",
      "atomizerMistSpec":"Wide satin dispersion cone for even collarbone and collar projection.","flaconWeightSpec":"Approx. 135g solid glass flacon",
      "occasionPairing":"Daily executive wear, evening dinners, and curated rotation","travelSuitability":"Hand-luggage compliant & compact desk footprint",
      "collectorQuote":"The most balanced daily size in the Z Collection—compact yet commanding.","collectorAttribution":"PERZAURA Collector Circle • Kandy",
      "isActive":true,"displayOrder":2
    },
    {
      "id":"50ml","sizeLabel":"50 ml","formatName":"Grand","badge":"For making it your signature","startingPriceLabel":"From Rs. 4,000","spraysEstimate":"More than 500 sprays",
      "bottleImage":"/images/bottle_50ml_grand.jpg","cinematicTitle":"Statement Reserve Flacon","criticRating":9.8,
      "sensoryMoodProse":"For the edition you reach for instinctively. The 50 ml Grand Reserve anchors your dressing table with substantial crystal-clear glass walls and delivers maximum value per millilitre for committed daily signature wear.",
      "bottleCraftNotes":"Monumental clear crystal-base glass silhouette with heavy magnetic obsidian cap and gold plaque detailing.",
      "atomizerMistSpec":"High-volume luxury mist valve for seamless single-press aura diffusion.","flaconWeightSpec":"Approx. 240g heavyweight display glass",
      "occasionPairing":"Your primary signature scent, weddings, and milestone gifting","travelSuitability":"Countertop display centerpiece with leak-resistant crimped collar",
      "collectorQuote":"Unmatched oil concentration longevity wrapped in understated Sri Lankan luxury.","collectorAttribution":"PERZAURA Collector Circle • Galle",
      "isActive":true,"displayOrder":3
    }
  ]'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  whatsapp_number = EXCLUDED.whatsapp_number,
  cod_limit = EXCLUDED.cod_limit,
  colombo_delivery_fee = EXCLUDED.colombo_delivery_fee,
  colombo_suburbs_delivery_fee = EXCLUDED.colombo_suburbs_delivery_fee,
  islandwide_delivery_fee = EXCLUDED.islandwide_delivery_fee;

-- -----------------------------------------------------------------------------
-- 6. MIGRATED JOURNAL ARTICLES (Exported from live Firestore)
-- -----------------------------------------------------------------------------
INSERT INTO public.articles (
  id, title, slug, excerpt, content, cover_image_path, cover_image_alt, cover_media_type,
  author, date_label, read_time, category, pull_quote, content_paragraphs, blocks, tags,
  related_fragrance_ids, seo_title, seo_description, status, published_at, scheduled_publish_at
)
VALUES
  (
    'choosing-your-bottle-size',
    'Pocket, Signature, or Grand: Choosing Your PERZAURA Format',
    'choosing-your-bottle-size',
    'Understanding our 10 ml, 30 ml, and 50 ml clear glass formats and how each serves your daily ritual across Sri Lanka.',
    'Choosing a fine fragrance begins with discovering how it settles on your skin across a full eight-hour day in tropical humidity or evening air. Our 10 ml Pocket flacon offers more than 150 calibrated sprays, making it the effortless entry point to wear an edition across workdays, travel, and formal evenings before committing. When a scent earns a place in your regular wardrobe, the 30 ml Signature delivers more than 300 sprays, while the 50 ml Grand decanter preserves your unmistakably personal signature with over 500 sprays.',
    '/images/bottle_50ml_grand.jpg',
    'PERZAURA 50ml Grand black and champagne Extrait de Parfum flacon',
    'image',
    'PERZAURA Atelier',
    'March 12, 2026',
    '4 min read',
    'Atelier Guide',
    'Every format holds the same high-oil Extrait de Parfum formulation; the flacon simply reflects how intimately the scent belongs to you.',
    ARRAY[
      'Choosing a fine fragrance begins with discovering how it settles on your skin across a full eight-hour day in tropical humidity or evening air.',
      'Our 10 ml Pocket flacon offers more than 150 calibrated sprays, making it the effortless entry point to wear an edition across workdays, travel, and formal evenings before committing.',
      'When a scent earns a place in your regular wardrobe, the 30 ml Signature delivers more than 300 sprays in weighted clear architectural glass, while the 50 ml Grand decanter preserves your unmistakably personal signature with over 500 sprays.'
    ],
    '[
      {"id":"b1","type":"paragraph","content":"Choosing a fine fragrance begins with discovering how it settles on your skin across a full eight-hour day in tropical humidity or evening air."},
      {"id":"b2","type":"heading","level":2,"content":"From First Discovery to Permanent Stature"},
      {"id":"b3","type":"paragraph","content":"Our 10 ml Pocket flacon offers more than 150 calibrated sprays, making it the effortless entry point to wear an edition across workdays, travel, and formal evenings before committing."},
      {"id":"b4","type":"quote","citation":"PERZAURA Atelier, Colombo","content":"Every format holds the same high-oil Extrait de Parfum formulation; the flacon simply reflects how intimately the scent belongs to you."},
      {"id":"b5","type":"paragraph","content":"When a scent earns a place in your regular wardrobe, the 30 ml Signature delivers more than 300 sprays in weighted clear architectural glass, while the 50 ml Grand decanter preserves your unmistakably personal signature with over 500 sprays."},
      {"id":"b6","type":"list","items":["10 ml Pocket — More than 150 sprays for discovery and pocket carry","30 ml Signature — More than 300 sprays for daily dressing table poise","50 ml Grand — More than 500 sprays for dedicated signature collectors"]}
    ]'::jsonb,
    ARRAY['Format Guide', 'Z Collection', 'Extrait'],
    ARRAY['z10', 'z15', 'z19'],
    'Choosing Your Bottle Size | PERZAURA Journal',
    'Compare PERZAURA 10 ml Pocket, 30 ml Signature, and 50 ml Grand Extrait de Parfum formats.',
    'published',
    '2026-11-17T11:00:59.616Z'::timestamptz,
    '2026-11-17T11:00:59.616Z'::timestamptz
  ),
  (
    'curating-day-to-evening-wardrobe',
    'Daytime Clarity to Evening Depth: Curating a Three-Bottle Wardrobe',
    'curating-day-to-evening-wardrobe',
    'How to pair Z Collection editions for sunlit daytime schedules, air-conditioned rooms, and cooler hill-country evenings.',
    'A thoughtful fragrance wardrobe does not require dozens of shelves. Three considered creations from the Z Collection move naturally across every hour of your week. For sunlit hours, Z15 Parfums de Marly Delina, Z16 Bvlgari Tygar, and Z19 Chanel Blue De Chanel deliver poised daytime clarity. As the afternoon cools or you step into formal evening interiors, Z10 Creed Aventus - Absolute, Z11 Azzarro Most Wanted (New), Z14 Parfums de Marly Althaïr, and Z18 Creed Carmina settle with composed depth, while Z17 Maison Martin Margiela Fireplace anchors cooler nights.',
    '/images/bottle_obsidian_oud_1786172121355.jpg',
    'PERZAURA Extrait de Parfum studio flacon in champagne lighting',
    'image',
    'PERZAURA Curators',
    'February 20, 2026',
    '4 min read',
    'Fragrance Wardrobe',
    'Two or three deliberate bottles cover every climate and occasion with effortless restraint.',
    ARRAY[
      'A thoughtful fragrance wardrobe does not require dozens of shelves. Three considered creations from the Z Collection move naturally across every hour of your week.',
      'For sunlit hours, Z15 Parfums de Marly Delina, Z16 Bvlgari Tygar, and Z19 Chanel Blue De Chanel deliver poised daytime clarity.',
      'As the afternoon cools or you step into formal evening interiors, Z10 Creed Aventus - Absolute, Z11 Azzarro Most Wanted (New), Z14 Parfums de Marly Althaïr, and Z18 Creed Carmina settle with composed depth, while Z17 Maison Martin Margiela Fireplace anchors cooler nights.'
    ],
    '[
      {"id":"b1","type":"paragraph","content":"A thoughtful fragrance wardrobe does not require dozens of shelves. Three considered creations from the Z Collection move naturally across every hour of your week."},
      {"id":"b2","type":"paragraph","content":"For sunlit hours, Z15 Parfums de Marly Delina, Z16 Bvlgari Tygar, and Z19 Chanel Blue De Chanel deliver poised daytime clarity."},
      {"id":"b3","type":"paragraph","content":"As the afternoon cools or you step into formal evening interiors, Z10 Creed Aventus - Absolute, Z11 Azzarro Most Wanted (New), Z14 Parfums de Marly Althaïr, and Z18 Creed Carmina settle with composed depth, while Z17 Maison Martin Margiela Fireplace anchors cooler nights."},
      {"id":"b4","type":"link","url":"https://wa.me/94785791791","linkLabel":"Order via WhatsApp Atelier Care"}
    ]'::jsonb,
    ARRAY['Wardrobe', 'Daytime', 'Evenings'],
    ARRAY['z15', 'z16', 'z17', 'z18'],
    'Curating a Luxury Fragrance Wardrobe | PERZAURA Journal',
    'Build a versatile three-bottle fragrance wardrobe from the PERZAURA Z Collection.',
    'published',
    '2026-11-17T11:00:59.617Z'::timestamptz,
    '2026-11-17T11:00:59.617Z'::timestamptz
  ),
  (
    'extrait-longevity-in-tropical-air',
    'Extrait de Parfum in Sri Lankan Air: Precision for 8+ Hours',
    'extrait-longevity-in-tropical-air',
    'Why PERZAURA formulates exclusively in Extrait concentration using fine perfume oils imported from Germany.',
    'Warm coastal air accelerates evaporation in ordinary Eau de Toilette formulations. That is why every PERZAURA edition in the Z10–Z19 catalog is poured strictly in Extrait de Parfum strength. Crafted using fine perfume oils imported from Germany, each creation balances skin comfort with sustained 8+ hours longevity so your evening presence remains intact without harsh over-application.',
    '/images/bottle_30ml_signature.jpg',
    'PERZAURA 30ml Signature clear glass bottle resting on dark stone',
    'image',
    'PERZAURA Editorial',
    'March 4, 2026',
    '5 min read',
    'Craft & Formulation',
    'A lasting impression never shouts; it unfolds steadily on warm pulse points hour after hour.',
    ARRAY[
      'Warm coastal air accelerates evaporation in ordinary Eau de Toilette formulations. That is why every PERZAURA edition in the Z10–Z19 catalog is poured strictly in Extrait de Parfum strength.',
      'Crafted using fine perfume oils imported from Germany, each creation balances skin comfort with sustained 8+ hours longevity so your evening presence remains intact without harsh over-application.',
      'For best performance, mist twice onto clean pulse points—wrists and collarbone—and allow the mist to dry naturally without rubbing.'
    ],
    '[
      {"id":"b1","type":"paragraph","content":"Warm coastal air accelerates evaporation in ordinary Eau de Toilette formulations. That is why every PERZAURA edition in the Z10–Z19 catalog is poured strictly in Extrait de Parfum strength."},
      {"id":"b2","type":"image","url":"/images/bottle_10ml_pocket.jpg","alt":"PERZAURA 10ml Pocket travel atomizer","caption":"Precision clear glass atomizer protects high-concentration German perfume oils."},
      {"id":"b3","type":"paragraph","content":"Crafted using fine perfume oils imported from Germany, each creation balances skin comfort with sustained 8+ hours longevity so your evening presence remains intact without harsh over-application."},
      {"id":"b4","type":"quote","content":"A lasting impression never shouts; it unfolds steadily on warm pulse points hour after hour."}
    ]'::jsonb,
    ARRAY['Extrait de Parfum', 'Longevity', 'German Oils'],
    ARRAY['z10', 'z14', 'z16'],
    'Extrait de Parfum Longevity | PERZAURA Journal',
    'Explore why PERZAURA crafts Extrait de Parfum with imported German perfume oils for 8+ hour skin longevity.',
    'published',
    '2026-11-17T11:00:59.617Z'::timestamptz,
    '2026-11-17T11:00:59.617Z'::timestamptz
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  slug = EXCLUDED.slug,
  excerpt = EXCLUDED.excerpt,
  content = EXCLUDED.content,
  cover_image_path = EXCLUDED.cover_image_path,
  status = EXCLUDED.status;

-- -----------------------------------------------------------------------------
-- 7. MIGRATED APPROVED CUSTOMER REVIEWS (Exported from live Firestore)
-- -----------------------------------------------------------------------------
INSERT INTO public.reviews (
  id, product_id, display_name, comment, overall_rating, sillage_rating,
  longevity_rating, projection_rating, verified_purchase_claim, consent_to_publish,
  status, moderation_note, created_at, updated_at, approved_at
)
VALUES
  (
    'rev-1794746794545-bhdgda', 'z10', 'Test', '', 5, 4, 4, 3, true, true,
    'approved', 'good',
    to_timestamp(1794746795.075), to_timestamp(1794801663.131), to_timestamp(1794801663.131)
  ),
  (
    'rev-1794801209141-jmye4k', 'z15', 'naveen', '', 5, 3, 4, 4, true, true,
    'approved', '',
    to_timestamp(1794801208.445), to_timestamp(1794801585.142), to_timestamp(1794801585.142)
  ),
  (
    'rev-1795070355499-k0oe4e', 'z19', 'Hh', 'Superb', 5, 5, 4, 4, true, true,
    'approved', 'ykhk',
    to_timestamp(1795070356.047), to_timestamp(1795070428.407), to_timestamp(1795070428.407)
  )
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 8. PRIMARY ADMIN SEED NOTE
-- After creating your admin user in Supabase Authentication -> Users
-- (e.g. tuancorporate01@gmail.com), link their Auth UUID by running:
--
-- INSERT INTO public.admins (user_id, email, display_name, role, active)
-- SELECT id, lower(email), 'PERZAURA Owner', 'admin', true
-- FROM auth.users
-- WHERE lower(email) = 'tuancorporate01@gmail.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'admin', active = true;
-- -----------------------------------------------------------------------------
