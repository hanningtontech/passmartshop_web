# Firebase Hosting – Single Site (Store + Admin)

Admin and storefront are **one app** in `design/`, deployed to the default Firebase Hosting site.

| URL | Purpose |
|-----|---------|
| **https://passmartshop.com** | Storefront |
| **https://passmartshop.com/admin** | Admin (password gate: `VITE_ADMIN_PASSWORD`) |
| https://passmartshop.web.app | Same default site |

## Deploy

From `design/`:

```powershell
cd design
pnpm run build
firebase deploy --only hosting --project passmartshop
```

Do **not** put `"site": "passmartshop-admin"` in `design/firebase.json` — that would target the old separate admin hosting site.

## Old separate admin site (`passmartshop-admin`)

Previously admin lived at **https://passmartshop-admin.web.app**. That is obsolete now that admin is on `/admin`.

Recommended cleanup (Firebase Console → Hosting):

1. Stop deploying to site **passmartshop-admin**.
2. Optionally delete the **passmartshop-admin** Hosting site, or leave it and add a redirect/note that admin moved to `https://passmartshop.com/admin`.
3. If you added a custom domain like `admin.passmart.com`, point it to the main site or remove it.
4. Reference UI pack only: `passmartshop-admin-modern-ui/` (not a separate deploy).
