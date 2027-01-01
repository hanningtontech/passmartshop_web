# Private test copy

Tries the admin and the database rules on this computer. Nothing reaches the live shop.

1. `firebase emulators:start --only firestore,auth --project passmartshop --config firebase.test.json`
2. `npx tsx scripts/localTest.ts` copies the public products and makes a test admin, `admin@test.local` / `test-admin-1`.
3. `VITE_LOCAL_TEST=1 npx vite --port 3000`, then open http://localhost:3000/admin
4. `npx tsx scripts/rulesTest.ts` checks who may read and write what.
