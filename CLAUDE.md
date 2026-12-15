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

Do not commit `.env` or `VITE_ADMIN_PASSWORD`. Use Render/Firebase env for production secrets.

## Notes

- Checkout CORS must allow `https://passmartshop.com` and `https://www.passmartshop.com`.
- `/admin` is gated by `VITE_ADMIN_PASSWORD` (baked in at build time).
