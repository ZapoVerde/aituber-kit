# aituber-kit Patched — Local Fork

This checkout is the source tree for the `stacks/aituber` stack. It is a fork of
[`tegnike/aituber-kit`](https://github.com/tegnike/aituber-kit) with a small,
ledgered set of local patches.

## Remotes

- `origin`: `https://github.com/ZapoVerde/aituber-kit` — fork with local patch and
  integration branches
- `upstream`: `https://github.com/tegnike/aituber-kit` — authoritative source

## Patch model

Patch branches contain one independent local source change and are based directly
on the exact upstream tag they modify. The patched integration branch combines the
upstream tag with every still-active patch.

- Integration branch: `aituber-patched`
- Base tag: `v2.82.0`
- Ledger: `PATCHES.md` (authoritative)

Deployment files (`Dockerfile`, `.dockerignore`) are part of the integration
branch, not upstream patches.

## Build and deploy

The stack builds this checkout directly; there is no clone-at-build step:

```sh
cd /config/workspace/stacks/aituber
docker compose up -d --build
```

`compose.yaml` sets `build.context: ../../aituber-kit`, so rebuilds pick up
whatever is checked out here. Deploy from the integration branch:

```sh
git checkout aituber-patched
```

## Verification

```sh
# no analytics client survives the build
grep -rn "@vercel/analytics\|<Analytics" src || echo clean

# production build
npm ci && npm run build
```

## Isolation

This checkout is separate from the other workspace repos. Do not point the stack
at `stacks/aituber`'s old clone-at-build Dockerfile; that path is retired.
