# Tests

    node tests/run.mjs          # sab unit + integration tests

- `tests/unit/*`         pure logic (orders/cart, validations, shop management)
- `tests/integration/*`  server-side flows with stubs (admin auth/RBAC/audit/proxy, account API, AI routes)
- `tests/rules/*`        Firestore rules (Firebase Emulator chahiye, DEPLOY.md dekhein)
- `tests/stubs/*`        `server-only`, `next/*`, `firebase-admin/*` ke test stubs (in-memory)

Koi extra dependency nahi: Node ka built-in `node:test` + `tests/loader.mjs` (`@/` alias aur stubs).
Stubs asli Firebase ki jagah in-memory hain, isliye real Firestore transactions/rules inse verify nahi hoti.
