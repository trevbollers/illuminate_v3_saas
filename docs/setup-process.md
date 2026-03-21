# Illuminate V3 SaaS — Setup & Testing Checklist

## Core Infrastructure (test first)

1. **Docker / Local Services** — Run `docker compose up -d`. MongoDB, Redis, MailHog, and n8n all need to be running before anything else works.

2. **Environment Variables** — Copy `.env.example` to `.env` and fill in:
   - `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — needed for OAuth (skip if testing credentials only)
   - `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY` / `STRIPE_WEBHOOK_SECRET` — needed for billing
   - `ANTHROPIC_API_KEY` — needed for AI features
   - `RESEND_API_KEY` — or rely on MailHog SMTP for dev

3. **`npm install` + `npm run dev`** — Build and run the monorepo successfully.

4. **Seed Script** — Run `scripts/seed.sh` to create the admin user (`admin@illuminate.dev` / `admin123`) and sample tenant.

---

## Auth Flows (test second)

5. **Email/Password Login** — `http://localhost:3000/auth/login`
6. **Registration** — `http://localhost:3000/register`
7. **Email Verification** — Does the verification email send? Check MailHog at `http://localhost:8025`.
8. **Google OAuth** — If you've configured the Google credentials.
9. **Password Reset** — `http://localhost:3000/auth/forgot-password`
10. **Admin Login** — `http://localhost:3001/login` with `admin@illuminate.dev`
11. **Tenant Dashboard Access** — `http://localhost:3002` — does the tenant context resolve correctly?

---

## Admin Portal (`localhost:3001`)

12. **Dashboard** — Does the admin home page render with stats?
13. **Tenants List** — `/tenants` — view all tenants
14. **Tenant Detail** — `/tenants/[id]` — individual tenant management
15. **Billing Page** — `/billing` — revenue analytics
16. **Feature Flags** — `/features` — create/toggle flags
17. **Plans & Pricing** — `/plans` — are these empty until Stripe sync?
18. **Stripe Config** — `/stripe` — test connection, sync products
19. **Roles Page** — `/roles` — does the PermissionTreeEditor render? Can you toggle permissions?
20. **Settings** — `/settings`

---

## Stripe Integration

21. **Stripe Product Sync** — Admin → Stripe → sync products → do plans populate?
22. **Checkout Flow** — Web → Pricing → select plan → does Stripe Checkout open?
23. **Webhook Handling** — Set up `stripe listen --forward-to localhost:3000/api/billing/webhook` for local testing
24. **Subscription Management** — Dashboard → billing portal
25. **Payment Failure** — Simulate failed payment in Stripe test mode

---

## Tenant Dashboard (`localhost:3002`)

26. **Products CRUD** — `/products`, `/products/new`
27. **Recipes CRUD** — `/recipes`, `/recipes/new`
28. **Inventory** — Sidebar references it but pages may be stubs
29. **Sales/Purchasing/Production** — Sidebar links exist but pages may be stubs
30. **Team Management** — Invite, role assignment
31. **Roles Page** — `/settings/roles` — tenant role editor
32. **Tenant Switching** — If a user has multiple memberships

---

## Storefront (`localhost:3003`)

33. **Home Page** — Does it render?
34. **Product Catalog** — `/products`
35. **Product Detail + Configurator** — `/products/[slug]`
36. **Cart** — `/cart`
37. **Checkout** — `/checkout` (Stripe integration, tenant's own Stripe account)

---

## Other Features

38. **AI Integration** — Product configurator using Claude (needs `ANTHROPIC_API_KEY`)
39. **Email Templates** — Check MailHog for sent emails during signup/invite flows
40. **n8n Workflows** — `http://localhost:5678` — import the 4 workflow templates from `n8n/workflows/`
41. **Multi-tenant DB Isolation** — Verify tenant data doesn't leak across tenant DBs
42. **Permission Checks** — Login as a `viewer` role user and confirm they can't access admin actions

---

## Not Yet Built

43. **Automated Tests** — No unit/integration/e2e tests exist in the project yet.

---

## Recommended Testing Order

1. Items 1–4 (infrastructure)
2. Items 5–6 (auth)
3. Item 18 (Stripe sync to get plans)
4. Item 22 (checkout)
5. Work through admin/dashboard/storefront pages

Most features are client-side with mock data right now, so the key unknowns are whether the auth flow, Stripe integration, and database operations actually work end-to-end.
