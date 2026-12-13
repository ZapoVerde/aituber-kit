# aituber-kit Patch Changelog

Authoritative ledger of local source patches carried on top of upstream
AITuberKit.

Each active patch lives on its own branch based directly on the upstream tag it
modifies. The integration branch `aituber-patched` cherry-picks every still-active
patch. Deployment files (`Dockerfile`, `.dockerignore` changes) live on the
integration branch only; they are not upstream source patches.

---

## Base

- Upstream: <https://github.com/tegnike/aituber-kit>
- Base tag: `v2.82.0` (`2ed70501`, 2026-11-23)
- Fork: `ZapoVerde/aituber-kit`
- Integration branch: `aituber-patched`

---

## Active patches

### `fix/strip-vercel-analytics` — remove the Vercel Analytics client

- **Branch:** `fix/strip-vercel-analytics` (based on `v2.82.0`)
- **Files:** `src/pages/_app.tsx`
- **Change:** drop the `@vercel/analytics/react` import and the `<Analytics />`
  mount from the app shell.
- **Why:** upstream mounts the client unconditionally. Off Vercel it resolves to
  a relative `/_vercel/insights/script.js` on our own origin, so it 404s instead
  of reporting, but a self-hosted companion should not ship an analytics client
  that cannot be disabled from config.
- **Dependency note:** `@vercel/analytics` stays in `package.json` so
  `package-lock.json` remains in sync with `npm ci`. Nothing imports it, so it is
  removed from the bundle by tree-shaking.
- **Verification:** `npm run build` succeeds; `grep -r "@vercel/analytics" src`
  returns nothing; the built pages contain no `/_vercel/insights` request.

### `fix/html-lang-from-config` — derive the document lang from config

- **Branch:** `fix/html-lang-from-config` (based on `v2.82.0`)
- **Files:** `src/pages/_document.tsx`
- **Change:** `<Html lang="ja">` becomes
  `<Html lang={process.env.NEXT_PUBLIC_SELECT_LANGUAGE || 'ja'}>`.
- **Why:** the UI language already comes from `NEXT_PUBLIC_SELECT_LANGUAGE`
  (store default `ja`), but the document always announced Japanese. With this
  stack's env set to `en`, the page now reports `lang="en"` to screen readers
  and search engines.
- **Verification:** built HTML contains `<html lang="en">`; `npm run build`
  succeeds.

### `fix/opencode-session-header` — OpenCode inference auth

- **Branch:** `fix/opencode-session-header` (based on `v2.82.0`)
- **Files:** `src/features/chat/opencodeAuth.ts` (new),
  `src/features/chat/vercelAIChat.ts`,
  `src/__tests__/features/chat/opencodeAuth.test.ts` (new)
- **Change:** for Custom API URLs on `opencode.ai/inference/*`, add a stable
  `x-opencode-session` header when the caller has not supplied one.
- **Why:** ports Dibbler's rule (`rowMapping.ts` / `modelRuntime.ts`): OpenCode
  Go and Console reject inference requests without the header, and the id must
  stay stable for routing and prompt caching.
- **Session id:** `NEXT_PUBLIC_OPENCODE_SESSION_ID` wins; otherwise a UUID is
  generated once and kept in localStorage. An explicit header in
  `customApiHeaders` is preserved.
- **Verification:** `npm run build`;
  `npx jest src/__tests__/features/chat/opencodeAuth.test.ts`.

---

## Adding a patch

1. `git fetch upstream --tags` and identify the exact base tag/commit.
2. Branch from that upstream commit, never from `aituber-patched`:
   `git checkout -b fix/<name> v2.82.0`.
3. Implement and verify exactly one local deviation.
4. Commit and push the independent branch to `origin`.
5. Cherry-pick it into `aituber-patched`.
6. Record it here.
7. Rebuild the image and re-run the smoke check.

## Updating upstream

Treat an update as a fresh base, not a mechanical carry-forward. Review every
ledger entry against the new tag, retire patches upstream has absorbed, and
replay only what is still required. Rebase each patch branch onto the new tag,
then rebuild `aituber-patched` from it.

## License

Upstream v2.x is a custom license: free for non-commercial use, commercial use
requires a separate license. This fork inherits it unchanged.
