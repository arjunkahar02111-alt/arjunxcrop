# ArjunXCorporation — Full-Stack Storefront

Production-ready React + Vite + Tailwind CSS v4 + Express storefront with real account authentication, strict account-gated purchasing, server-side catalog validation, persistent cart sync, unique license key generation, optional Razorpay payments, optional SMTP emails, optional Discord/Google OAuth, and an authenticated `/dashboard`.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend (Vite): `http://localhost:5173` (proxies `/api` to Express)
- Backend API (Express): `http://localhost:4000`

## Production Build & Single-Server Run

```bash
npm run build
npm start
```

Express serves both `/api/*` and the built SPA from `dist/` on `http://localhost:4000`.

## Key Features & Security

- **Account required to buy**: Both the UI (`/products/:slug`, `/cart`) and server (`POST /api/orders/checkout`, `POST /api/orders/verify`, `GET /api/orders`) strictly enforce authenticated sessions (`401 AUTH_REQUIRED`).
- **Password & session security**: `crypto.scryptSync` + per-user random salt + `timingSafeEqual`, SHA-256 hashed session tokens stored server-side, `HttpOnly` + `SameSite=Lax` cookies, rate limiting on auth and checkout routes, `helmet` security headers, and `zod` input validation.
- **Server-authoritative pricing**: Product prices and plan durations are resolved strictly from `server/catalog.js` — client-sent totals are never trusted.
- **Persistent storage**: Atomic temp-file rename JSON store (`DATA_DIR/arjunx-db.json`) with zero native addon compile issues. Persists users, sessions, carts, orders, license keys, and password reset tokens across restarts.
- **Member Dashboard (`/dashboard`)**: View order history, copy issued unique `AX-XXXX-XXXX-XXXX-XXXX` license keys, change password, and see live store-wide metrics when signed in as `ADMIN_EMAIL`.

## Optional Integrations (via `.env`)

1. **Razorpay Payments**: Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. When unset, the store runs in **Sandbox Order Mode** (creates real server-side persisted orders and license keys without charging).
2. **SMTP Emails**: Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` for order receipts and password reset emails.
3. **Discord / Google OAuth**: Set `APP_BASE_URL` plus `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` or `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
   - Discord callback URL: `{APP_BASE_URL}/api/auth/discord/callback`
   - Google callback URL: `{APP_BASE_URL}/api/auth/google/callback`

## Hosting

### Render (Blueprint)
Push this repo to GitHub and create a **Blueprint** using `render.yaml` (includes a persistent `/var/data` disk and `/api/health` check).

### Docker / VPS
```bash
docker build -t arjunx-corp .
docker run -p 4000:4000 -v arjunx_data:/var/data --env-file .env arjunx-corp
```
