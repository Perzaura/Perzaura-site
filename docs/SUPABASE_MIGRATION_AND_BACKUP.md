# PERZAURA — Supabase Free Migration, Setup & Backup Guide

## 1. Supabase Free Project Setup
1. Create one **Supabase Free** project at `https://supabase.com/dashboard`.
2. Open **SQL Editor -> New Query** and run the scripts in this exact order:
   - `supabase/schema.sql` (tables, constraints, triggers, Z19 note integrity rule, Storage buckets)
   - `supabase/rls.sql` (Row Level Security policies, role helpers, `resolve_my_admin_profile`, `validate_coupon_code`, Storage object policies)
   - `supabase/seed.sql` (official Z10–Z19 products, stock rows, occasion categories, store settings, migrated Journal articles, and migrated approved reviews)
   - Optionally run `supabase/rls_verification_tests.sql` inside a rolled-back transaction to verify public `anon` isolation.

## 2. Admin Authentication Setup
1. In **Supabase Dashboard -> Authentication -> Providers**:
   - Enable **Email** (and optionally **Google** OAuth for `/admin` Google Sign-In).
2. In **Authentication -> Users**:
   - Create/invite your primary admin account (`tuancorporate01@gmail.com`) and verify its email.
3. Link the primary admin role in **SQL Editor**:
   ```sql
   INSERT INTO public.admins (user_id, email, display_name, role, active)
   SELECT id, lower(email), 'PERZAURA Owner', 'admin', true
   FROM auth.users
   WHERE lower(email) = 'tuancorporate01@gmail.com'
   ON CONFLICT (user_id) DO UPDATE SET role = 'admin', active = true;
   ```
4. Configure public environment variables in your host / AI Studio Secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code or `VITE_*` variables.

## 3. Uploading Static Product & Bottle Images to Supabase Storage
1. Ensure buckets `product-images`, `bottle-images`, and `article-media` exist (created automatically by `supabase/schema.sql`).
2. Upload the existing image files from `/public/images/` or upload fresh media directly inside `/admin` (`Products`, `Bottle Formats`, `Journal CMS`, and `Store Settings`).
3. Keep product/bottle images optimized (4:3 WebP/JPEG under 5 MB) and article videos under 25 MB (MP4/WebM/MOV) to stay comfortably within the Supabase Free 1 GB Storage and 5 GB egress limits.

## 4. Backup, Export & Free-Plan Usage Monitoring
### Free Plan Quotas (Monitor Monthly in Supabase Dashboard -> Project Settings -> Usage)
- **Database**: 500 MB (PERZAURA text/JSON dataset uses < 5 MB)
- **Storage**: 1 GB (optimize photos to WebP/JPEG ~80–250 KB; compress videos)
- **Cached + Uncached Egress**: 5 GB / month (Storage uploads use `cacheControl: 31536000` for CDN caching)
- **Monthly Active Users**: 50,000 MAU (only admins authenticate via Supabase Auth; shoppers browse anonymously and order via WhatsApp)

### Backup & Export Checklist
1. **In-App Catalog & Stock Export**: `/admin -> Overview -> Download Master Excel` (or `Products -> Export Excel`) downloads an `.xlsx` workbook of all Z10–Z19 products, pricing, notes, and bottle stock.
2. **Supabase Postgres Export**: Run `pg_dump` or export CSV/SQL snapshots from **Supabase Dashboard -> Database -> Backups** or **Table Editor -> Export to CSV** monthly and before major catalog updates.
   ```bash
   pg_dump "$SUPABASE_DB_URL" --schema=public --no-owner --no-privileges -f perzaura_backup_$(date +%F).sql
   ```
3. **Storage Backup**: Periodically download files from `product-images`, `bottle-images`, and `article-media` in **Supabase Dashboard -> Storage** or keep original masters in versioned brand folders.
