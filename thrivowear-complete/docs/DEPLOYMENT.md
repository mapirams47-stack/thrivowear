# Thrivo Wear — Complete Deployment Guide

> Deploy to production at **thrivoclothing.co.za** using Vercel + Supabase.
> Estimated setup time: 45–60 minutes.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Supabase Setup](#2-supabase-setup)
3. [Cloudinary Setup (Image Uploads)](#3-cloudinary-setup)
4. [Resend Setup (Email Alerts)](#4-resend-setup)
5. [Vercel Deployment](#5-vercel-deployment)
6. [Custom Domain (thrivoclothing.co.za)](#6-custom-domain)
7. [Environment Variables Reference](#7-environment-variables-reference)
8. [First Login & Admin Setup](#8-first-login--admin-setup)
9. [Ongoing Maintenance](#9-ongoing-maintenance)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Prerequisites

Install these tools on your computer:

```bash
# Node.js 18 or later
node --version   # should print v18.x.x or higher

# Git
git --version

# Supabase CLI
npm install -g supabase

# Vercel CLI
npm install -g vercel
```

Clone or upload your project:

```bash
git init
git add .
git commit -m "Initial Thrivo Wear commit"

# Create a GitHub repo and push
git remote add origin https://github.com/YOUR_USERNAME/thrivowear.git
git push -u origin main
```

---

## 2. Supabase Setup

### 2a. Create a project

1. Go to [https://supabase.com](https://supabase.com) and sign up (free)
2. Click **New project**
3. Fill in:
   - **Name**: `thrivowear`
   - **Database password**: Generate a strong one and **save it**
   - **Region**: `South Africa (af-south-1)` — closest to Johannesburg
4. Click **Create new project** and wait ~2 minutes

### 2b. Run the database schema

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click **New query**
3. Copy the entire contents of `supabase/migrations/001_complete_schema.sql`
4. Paste into the editor and click **Run**
5. You should see "Success. No rows returned" — this means it worked

### 2c. Get your API keys

Go to **Settings → API** in your Supabase project:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | "Project URL" |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | "anon public" key |
| `SUPABASE_SERVICE_ROLE_KEY` | "service_role" key (keep secret!) |

### 2d. Enable email auth

1. Go to **Authentication → Providers**
2. Email is enabled by default ✓
3. Go to **Authentication → Email Templates**
4. Customise the invite template with your Thrivo Wear branding

### 2e. Configure storage (for backups)

1. Go to **Storage → New bucket**
2. Name: `product-images`
3. Set to **Public** (images are served publicly)
4. Add this RLS policy:
```sql
CREATE POLICY "Authenticated upload" ON storage.objects FOR INSERT
WITH CHECK (auth.role() = 'authenticated' AND bucket_id = 'product-images');

CREATE POLICY "Public read" ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');
```

### 2f. Enable automatic backups (Supabase Pro — recommended)

Upgrade to the **Pro plan** ($25/month) for:
- Daily automatic database backups (7-day retention)
- Point-in-time recovery
- Better performance

Or use the free plan with manual backups (see [Section 9](#9-ongoing-maintenance)).

---

## 3. Cloudinary Setup

Cloudinary handles product image uploads.

1. Go to [https://cloudinary.com](https://cloudinary.com) — free plan is sufficient
2. Sign up and note your **Cloud name** from the dashboard
3. Go to **Settings → Upload**
4. Click **Add upload preset**:
   - Preset name: `thrivowear_products`
   - Signing mode: **Unsigned**
   - Folder: `thrivowear/products`
   - Incoming transformations: `c_limit,w_800,h_800,q_auto,f_auto`
5. Save the preset
6. Note your **API key** and **API secret** from the dashboard

---

## 4. Resend Setup

Resend sends transactional emails (low-stock alerts, employee invites).

1. Go to [https://resend.com](https://resend.com) — free plan: 3,000 emails/month
2. Sign up and create an API key under **API Keys**
3. Add your domain:
   - Go to **Domains → Add domain**
   - Enter `thrivoclothing.co.za`
   - Add the DNS records shown to your domain registrar (see Section 6)

---

## 5. Vercel Deployment

### 5a. Deploy from GitHub

1. Go to [https://vercel.com](https://vercel.com) and sign in with GitHub
2. Click **New Project**
3. Import your `thrivowear` GitHub repository
4. Configure:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root directory**: `./` (default)
   - **Build command**: `npm run build` (default)
5. Click **Deploy** — the first deploy will fail (missing env vars) — that's OK

### 5b. Add environment variables

In Vercel:
1. Go to your project → **Settings → Environment Variables**
2. Add ALL variables from `.env.example` with your real values:

```
NEXT_PUBLIC_SUPABASE_URL         = https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY    = eyJh...
SUPABASE_SERVICE_ROLE_KEY        = eyJh...
NEXT_PUBLIC_APP_URL              = https://thrivoclothing.co.za
NEXT_PUBLIC_APP_NAME             = Thrivo Wear
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = your-cloud-name
CLOUDINARY_API_KEY               = 123456789
CLOUDINARY_API_SECRET            = abc123...
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET = thrivowear_products
RESEND_API_KEY                   = re_...
RESEND_FROM_EMAIL                = noreply@thrivoclothing.co.za
RESEND_FROM_NAME                 = Thrivo Wear
JWT_SECRET                       = your-32-char-random-secret
NODE_ENV                         = production
```

3. Apply to **Production**, **Preview**, and **Development** environments
4. Go to **Deployments** and click **Redeploy** on the latest deployment

### 5c. Verify deployment

Visit your Vercel URL (e.g., `https://thrivowear.vercel.app`).
You should see the Thrivo Wear login page.

---

## 6. Custom Domain

### 6a. Add domain in Vercel

1. Go to your Vercel project → **Settings → Domains**
2. Add `thrivoclothing.co.za`
3. Also add `www.thrivoclothing.co.za`
4. Vercel shows you DNS records to add

### 6b. Configure DNS at your registrar

Log into where you registered `thrivoclothing.co.za` (e.g., AFRINIC, Domains.co.za, GoDaddy):

**For the apex domain** (`thrivoclothing.co.za`):
```
Type:  A
Name:  @ (or leave blank)
Value: 76.76.21.21   (Vercel's IP)
TTL:   300
```

**For www**:
```
Type:  CNAME
Name:  www
Value: cname.vercel-dns.com
TTL:   300
```

**For Resend email** (add these too):
```
Type:  TXT
Name:  @
Value: v=spf1 include:amazonses.com ~all

Type:  TXT
Name:  resend._domainkey
Value: [copy from Resend dashboard]

Type:  MX
Name:  @
Value: [copy from Resend dashboard]
```

DNS changes take 10 minutes to 24 hours to propagate.

### 6c. Verify SSL

Vercel automatically provisions a free SSL certificate (HTTPS).
Once DNS propagates, `https://thrivoclothing.co.za` will work with a padlock.

### 6d. Update Supabase URL allowlist

1. Supabase → **Authentication → URL Configuration**
2. **Site URL**: `https://thrivoclothing.co.za`
3. **Redirect URLs**: Add `https://thrivoclothing.co.za/auth/callback`

---

## 7. Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase service key (server-only!) |
| `NEXT_PUBLIC_APP_URL` | ✅ | Your production URL |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | ✅ | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | ✅ | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | ✅ | Cloudinary API secret |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | ✅ | Unsigned upload preset name |
| `RESEND_API_KEY` | ⚠️ | For email alerts (optional) |
| `RESEND_FROM_EMAIL` | ⚠️ | Sender email address |
| `JWT_SECRET` | ✅ | Random 32+ char string |

Generate JWT_SECRET:
```bash
openssl rand -base64 32
```

---

## 8. First Login & Admin Setup

### 8a. Create your owner account

Run this in Supabase **SQL Editor**:

```sql
-- 1. Create the auth user (replace with your email + password)
SELECT supabase.auth.admin.create_user(
  '{"email": "owner@thrivoclothing.co.za", "password": "YourSecurePassword123!", "email_confirm": true}'
);

-- 2. Then update the profile to set role to 'owner'
-- (get the UUID from the result above)
UPDATE profiles
SET role = 'owner', full_name = 'Your Full Name'
WHERE email = 'owner@thrivoclothing.co.za';
```

Or use the Supabase Dashboard:
1. **Authentication → Users → Invite user**
2. Enter your email
3. After signing in, run: `UPDATE profiles SET role = 'owner' WHERE email = 'your@email.com';`

### 8b. Invite employees

1. Log in as owner at `https://thrivoclothing.co.za`
2. Go to **Employees → Invite employee**
3. Enter name, email, and role
4. They receive an email with a link to set their password

### 8c. Verify data seeded correctly

Go to **Inventory** — you should see 8 pre-loaded products.
Go to **Sellers** — you should see 5 pre-loaded sellers.

---

## 9. Ongoing Maintenance

### Database backups (free plan manual backup)

```bash
# Install pg_dump (comes with PostgreSQL)
# Run this weekly and store the file safely

pg_dump "postgresql://postgres:[YOUR-DB-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres" \
  --format=custom \
  --file="thrivowear-backup-$(date +%Y%m%d).dump"
```

Get your connection string from: Supabase → **Settings → Database → Connection string**

### Deploying updates

```bash
# Push code changes to GitHub — Vercel auto-deploys
git add .
git commit -m "Update: description of change"
git push origin main
```

### Database migrations

```bash
# For schema changes, create a new migration file:
# supabase/migrations/002_add_feature.sql
# Then run it in the Supabase SQL Editor
```

### Monitoring

- **Vercel**: Dashboard shows request logs, errors, performance
- **Supabase**: Dashboard shows DB usage, slow queries, auth events
- Set up alerts in Vercel → Notifications for deployment failures

### Scaling

When your business grows:
- **Supabase Pro** ($25/mo): More DB size, auto-backups, realtime connections
- **Vercel Pro** ($20/mo): More bandwidth, preview deployments, analytics
- **Cloudinary** (free → paid): More storage for product images

---

## 10. Troubleshooting

### "Invalid login credentials"
- Check Supabase Auth → Users: is the user confirmed?
- Reset password via Supabase Dashboard

### "Could not find column X"
- Schema migration may not have run. Re-run `001_complete_schema.sql`

### Images not uploading
- Check Cloudinary env vars are correct
- Verify the upload preset is set to "Unsigned"
- Check file size < 5MB

### 500 errors on API routes
- Check Vercel Function Logs (Vercel dashboard → your project → Deployments → Functions)
- Most common cause: missing environment variable

### Domain not working
- DNS propagation can take up to 24h
- Verify with: `dig thrivoclothing.co.za A`
- Check Vercel Domains page shows "Valid configuration" ✓

### "Insufficient permissions" for a user
- Check the user's `role` in the Supabase `profiles` table
- Update: `UPDATE profiles SET role = 'manager' WHERE email = 'user@example.com';`

---

## Support Contacts

| Service | Support URL |
|---|---|
| Supabase | https://supabase.com/support |
| Vercel | https://vercel.com/help |
| Cloudinary | https://support.cloudinary.com |
| Resend | https://resend.com/docs |

---

*Thrivo Wear · thrivoclothing.co.za · Built for real business.*
