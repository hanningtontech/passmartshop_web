# Passmartshop web (`passmartshop_web`)

## Layout

- **Storefront + API:** `design/` (Vite React client, Express/tRPC server)
- **Firebase hosting:** `design/firebase.json`
- **Render backend:** root `render.yaml` → `passmartshop-backend`, root `design`
- **Admin UI (modern):** `passmartshop-admin-modern-ui/`
- **Sibling admin repo:** `../passmartshob_web_admin`
- Live: `https://passmartshop.com` · API: `https://passmartshop-backend.onrender.com`

## Commands (from `design/`)

```bash
pnpm install
pnpm run build
pnpm run start
```

## Secrets

Do not commit `.env` or any key. Use Render/Firebase env for production secrets.

## Notes

- Checkout CORS must allow `https://passmartshop.com` and `https://www.passmartshop.com`.
- `/admin` needs a Firebase login whose account has the claim `role: "admin"`. There is no shared password any more.
- The look, texts, delivery prices, flash sale and ads live in Firestore `settings/shop` and `settings/ads` (edited at `/admin/design` and `/admin/ads`). Defaults: `design/client/src/lib/storeSettings.ts`. `settings/previous` holds the last version for Undo.
- Picture uploads go through the Cloudflare Worker in `design/media-worker/` (checks the admin login, stores in Backblaze B2).
- Hide a product with `hidden: true`; `tracking/{orderNumber}` is the only order data the public can read.
- Test copy with emulators: `design/scripts/localTest.md`. Rules test: `design/scripts/rulesTest.ts`.
- Deploy from `design/`: `pnpm run build`, then `firebase deploy --only hosting --project passmartshop`; rules: `firebase deploy --only firestore:rules --project passmartshop`. The Render backend builds from branch `master`, but pushes do not start a deploy: run `render deploys create srv-d6s2itaa214c73bphbig --wait --confirm` (Render CLI) or press Manual Deploy. GitHub default branch is `main`: keep it in step with `master`.
