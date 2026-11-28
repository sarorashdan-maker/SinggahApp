# Singgah (`SinggahApp`)

Gamified local food & heritage discovery PWA (**Player** `/(player)`, **Merchant Portal** `/merchant`, **ASAI Admin** `/admin`) built to the **Kuching Quest Pilot v2** specification under the **Singgah** brand.

## Architecture Highlights
- **3-Tier Verification (R1):**
  - **T1 Discover:** GPS within 75m (accuracy ≤ 100m) for public landmarks → XP & Kuching Cats collectible (never vouchers).
  - **T2 Check-In:** Partner QR standee (`/c/<code>`) → stamp, Kuching Cat, XP, voucher issued, and verified-visit review eligibility.
  - **T3 Redeem:** Staff-present verification via **30s rotating HMAC counter QR** (`/merchant/counter`) or **4-digit hashed staff PIN**, atomically enforcing MYT (`Asia/Kuala_Lumpur`) daily caps and CPA billing.
- **Server-Authoritative SQL & RLS (R2):** Complete Postgres + PostGIS migration in `supabase/migrations/001_init.sql` (with explicit `GRANT EXECUTE ... TO service_role`, nullable `vouchers.user_id ON DELETE SET NULL` for PDPA billing retention, and `get_public_reviews`) plus `supabase/tests/01_rls_and_rpcs.sql` pgTAP suite.
- **Dual Mode (R11):** Works out-of-the-box with zero API keys via `MockDataSource` mirroring every SQL rule, and switches automatically to `SupabaseDataSource` when Supabase env vars are provided.
- **Renameable Brand (R7):** All names, voucher prefix (`SG`), and MYR currency formatting live in `src/config/brand.ts` and env vars.

## Commands

```powershell
npm install --legacy-peer-deps
npm test           # Vitest pure rules & security suite
npm run typecheck  # Strict TypeScript check
npm run lint       # ESLint
npm run dev        # Dev server with DevBar (loaded from .env.development)
npm run build      # Production build (throws if NEXT_PUBLIC_ENABLE_DEV_TOOLS=true)
```
