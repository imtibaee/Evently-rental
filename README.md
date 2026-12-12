# Evently — Event Consultant Management & Rental System

A full-stack DBMS project with three connected workspaces:

- **Admin:** users and roles, categories, listing moderation, rental and event bookings, payout approvals, revenue overview and commission settings.
- **Supplier / Provider:** rental listings, event services, item/vehicle/service-specific details, event packages, booking decisions, reviews, earnings and payout requests.
- **Customer:** searchable catalogue, date and stock availability checks, booking requests, package bookings, custom multi-supplier package builder, demo payment records, wishlist, reviews, chat and budget estimator.

All three roles use the **same SQLite relational database** through Prisma. An admin approval, supplier stock update, booking decision, payment or review is stored centrally and appears in the other relevant workspaces. The dashboard refreshes automatically every 12 seconds, and each action refreshes the current workspace immediately.

## Technology

- Next.js App Router + React
- TypeScript
- Prisma ORM 7 (SQLite driver adapter)
- SQLite database (no separate database server required)
- HTTP-only signed login cookie + bcrypt password hashing
- Plain CSS for styling

## Run locally

Install Node.js 20.19+ or 22.12+ (recommended: a current Node.js 22 LTS release), then open a terminal in this project folder. Prisma 7 requires one of those minimum versions.

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

Open <http://localhost:3000>.

If the database client does not generate during installation, run:

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

## Demo accounts

All demo accounts use the password `Demo123!`.

| Workspace | Email |
|---|---|
| Admin | `admin@eventrent.com` |
| Supplier | `supplier@eventrent.com` |
| Customer | `customer@eventrent.com` |

You can also register additional customer or supplier accounts from the registration page. Public registration cannot create an admin account.

## Main workflow to demonstrate

1. Sign in as the supplier and create a rental listing. It starts as **Pending**.
2. Sign in as the admin and approve the listing from **Listings**.
3. Sign in as the customer. The approved listing now appears in **Explore rentals**.
4. Choose dates and quantity and send a booking request.
5. Sign in as the supplier and accept the request in **Bookings**.
6. Return to the customer account and record a demo payment. The payment is stored in the `Payment` table and supplier earnings update.
7. Supplier marks the booking completed. Customer can then leave a review.
8. Supplier requests a payout. Admin approves it and marks it paid.

For an easy cross-role demo, open three browser profiles/incognito windows and sign in with the three different demo accounts. The database is shared between all of them.

## Database design

Core relational tables include `User`, `Category`, `Listing`, `ListingImage`, `ItemDetails`, `VehicleDetails`, `ServiceDetails`, `EventPackage`, `Booking`, `EventBooking`, `Payment` and `Review`, matching the proposal's main entities. Supporting tables add `Wishlist`, `Message`, `Notification`, `PayoutRequest`, `CustomPackage` and `SiteSetting`.

The database schema is in `prisma/schema.prisma`. Use Prisma Studio to inspect the database:

```bash
npm run db:studio
```

## Project folders

```text
src/
  app/
    api/                 API route handlers (server-side database operations)
    admin/               Admin dashboard route
    provider/            Supplier dashboard route
    customer/            Customer dashboard route
    login/               Login page
    register/            Registration page
  components/
    DashboardShell.tsx   Shared dashboard layout, navigation and data refresh
    AuthForm.tsx         Login and registration forms
    dashboard/
      AdminWorkspace.tsx
      ProviderWorkspace.tsx
      CustomerWorkspace.tsx
      MessagesPanel.tsx
      Shared.tsx
  lib/
    auth.ts              Session and role helpers
    prisma.ts            Shared Prisma client
    availability.ts      Rental stock/date overlap calculations
    notifications.ts     In-app notification helpers
    http.ts              API response helpers
prisma/
  schema.prisma          Relational database schema
  seed.ts                Demo accounts and starter listings/categories
prisma.config.ts         Prisma 7 CLI configuration
```

## Notes about payment and notifications

- **Payments are simulated demo records.** The app records method, amount, status and a demo transaction reference, but it does not connect to live bKash, Nagad, bank or card payment gateways. Do not enter real payment credentials.
- **Notifications are in-app.** They appear in each role's Notifications section. Real email/SMS delivery needs an email or SMS provider and credentials.
- The budget estimator is a transparent rule-based estimate, not a connected AI model or a guaranteed supplier quote.
- Images are stored as image URLs in `ListingImage`; this starter project does not include a cloud image-upload service.
- SQLite is selected for simple local setup. It is relational and suitable for demonstrating DBMS tables, keys, relations and transactions. For multi-user production hosting, migrate the Prisma datasource to MySQL or PostgreSQL, set a production database URL, and configure a persistent database provider.

## Important before public deployment

Change `AUTH_SECRET` in `.env` to a long random secret. Replace the demo payment flow with a real verified payment provider, use an email/SMS service if needed, use a persistent hosted database, configure backups and add production rate limiting. The included accounts and seeded examples are for coursework demonstrations only.
