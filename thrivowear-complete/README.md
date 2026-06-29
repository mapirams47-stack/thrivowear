# Thrivo Wear — Distribution Management System

> A production-ready, cloud-based clothing distribution management platform built for **Thrivo Wear** (thrivoclothing.co.za).

![Stack](https://img.shields.io/badge/Next.js-14-black) ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-3-teal)

---

## Features

| Module | Description |
|---|---|
| 🔐 **Auth + RBAC** | Secure login, 4 role levels, session middleware |
| 📦 **Inventory** | Real-time stock, barcode scan, image upload, low-stock alerts |
| 👥 **Sellers** | Distribution agents, balances, collection tracking |
| 🛒 **Customers** | Customer profiles, purchase history |
| 🚛 **Distribution** | Assign/return/damage stock with full audit trail |
| 💳 **Payments** | Record collections, EFT, cash, Capitec Send |
| 📊 **Analytics** | Revenue trends, top sellers, inventory turnover |
| 🔔 **Alerts** | Auto low-stock, overdue payments, system events |
| 👨‍💼 **Employees** | Invite team, manage roles, activity logs |
| 📱 **Mobile** | Fully responsive — works on phones and tablets |

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 App Router |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS + custom design system |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth (email + RBAC) |
| Images | Cloudinary |
| Email | Resend |
| Charts | Recharts |
| Forms | React Hook Form + Zod |
| Hosting | Vercel (Edge Network) |

## Roles

| Role | Access |
|---|---|
| **Owner** | Full access — settings, employees, all modules |
| **Manager** | All operations + analytics — cannot manage employees |
| **Sales Staff** | Sellers, customers, payments, distribution |
| **Warehouse Staff** | Inventory management, receive/distribute stock |

## Project Structure

```
thrivowear/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── auth/login/         # Login page
│   │   ├── dashboard/          # Main dashboard
│   │   ├── sellers/            # Seller management
│   │   ├── inventory/          # Inventory management
│   │   ├── distribution/       # Stock distribution
│   │   ├── payments/           # Payment collection
│   │   ├── analytics/          # Reports and charts
│   │   ├── employees/          # Employee management
│   │   ├── customers/          # Customer management
│   │   ├── notifications/      # Alerts centre
│   │   ├── settings/           # System settings
│   │   └── api/                # API routes (REST)
│   ├── components/
│   │   ├── layout/             # Sidebar, Topbar
│   │   ├── ui/                 # KpiCard, Modal, Badge, Scanner...
│   │   ├── charts/             # Recharts wrappers
│   │   ├── forms/              # Reusable form components
│   │   └── modals/             # Feature-specific modals
│   ├── lib/
│   │   ├── supabase/           # Browser + server clients
│   │   ├── utils/              # Formatters, helpers, activity logger
│   │   └── validators/         # Zod schemas
│   └── types/                  # TypeScript types
├── supabase/
│   └── migrations/             # SQL schema files
├── docs/
│   └── DEPLOYMENT.md           # Full deployment guide
├── middleware.ts               # Auth + route protection
├── next.config.js              # Security headers, image domains
├── tailwind.config.js          # Dark navy theme
└── .env.example                # Environment variable template
```

## Quick Start (Local Development)

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/thrivowear.git
cd thrivowear

# 2. Install dependencies
npm install

# 3. Copy environment file
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# 4. Run database migrations
# Copy supabase/migrations/001_complete_schema.sql into Supabase SQL Editor and run

# 5. Start development server
npm run dev

# 6. Open http://localhost:3000
```

## Deployment

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for the complete step-by-step guide covering:
- Supabase database setup
- Cloudinary image hosting
- Vercel deployment
- Custom domain (thrivoclothing.co.za)
- SSL, DNS, and email configuration

---

*© 2025 Thrivo Wear · thrivoclothing.co.za*
