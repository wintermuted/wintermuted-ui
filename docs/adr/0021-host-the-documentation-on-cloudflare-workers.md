# 0021: Host the documentation on Cloudflare Workers

- Status: Accepted
- Status note: Live at `https://wintermuted-ui.jnyeholt.io/` since 2026-12-29. This repository's links and badges name it, and since the same day the old address shows notice pages that link to it, with `releases/` unchanged.
- Date: 2026-12-28
- Supersedes: None
- Superseded by: None
- Kind: New decision
- Implementation evidence: This change

## Context

The showcase, Storybook, coverage, the WCAG checks badge and the released
documentation snapshots were published to GitHub Pages at
`https://wintermuted.github.io/wintermuted-ui/`, with pull request previews under
`previews/pr-<number>/` on the same `gh-pages` branch. The owner decided to move
every wintermuted app off `wintermuted.github.io` to its own subdomain of
`jnyeholt.io`, served by Cloudflare Workers and deployed with one shared token
([corpo ADR 0008](https://github.com/wintermuted/corpo/blob/main/docs/adr/0008-host-each-app-on-cloudflare-workers-with-one-shared-deploy-token.md),
[#308](https://github.com/wintermuted/wintermuted-ui/issues/308)). `wrangler.jsonc`
and `_headers` already configured this repository's Worker, but nothing deployed it.

Two things here don't fit corpo's hosting template as it is:

- `releases/` holds an immutable snapshot of every sealed showcase release. Each
  Pages deploy carried the snapshots forward on `gh-pages` and imported new ones
  there. `gh-pages` freezes when the old address becomes notice pages, so the
  snapshots need a store that each deploy can read and add to.
- Production deploys after CI on `main`, from `workflow_run`, and builds
  `main`'s current head, so the site ships with the WCAG checks badge from CI's
  scans of the same commit.

## Decision

We will build the documentation site in GitHub Actions and deploy it to the
`wintermuted-ui` Cloudflare Worker at `https://wintermuted-ui.jnyeholt.io/`,
following corpo's ADR 0008 and its
[hosting runbook](https://github.com/wintermuted/corpo/blob/main/hosting/README.md):

- `deploy-showcase-pages.yml` assembles one site in `dist/site/` and uploads it
  as the `site` artifact. Its `cloudflare` job, the only job with the Cloudflare
  token, deploys `main`'s site with Wrangler from the `cloudflare` environment,
  with only `wrangler.jsonc`, the lockfile and `.nvmrc` checked out.
- Pull requests get Worker Previews from `cloudflare-preview.yml`, which
  `cloudflare-preview-cleanup.yml` deletes when they close. Both are corpo's.
- Every build sets `SITE_URL` to the new address, previews included.
- The `release-docs` branch stores `releases/`. A `releases` job, the only job
  that can push, adds each newly sealed release to it with Node's built-in modules
  only. It pushes as a fast-forward and never changes or removes a stored
  snapshot. Every site copies `releases/` from the branch, and a deploy goes
  ahead only while its site has `main`'s head and the branch's head.
- Nothing deploys to GitHub Pages any more. The old address keeps its last
  deploy, and its preview cleanup keeps running, until it becomes notice pages.

## Alternatives considered

- Keep reading `releases/` from `gh-pages`. That ties every deploy to the branch
  the move retires, whose content the notice pages replace.
- Rebuild `releases/` from the GitHub release archives on every deploy. Each
  deploy would download every archive, and a deleted or edited release would
  drop or change a snapshot without notice. The store keeps what was published
  and refuses changes.
- Store `releases/` as a release asset or in Cloudflare storage. Either needs
  another credential or store to manage, while a branch uses the repository token
  the deploy already has.
- Import releases in the job that builds the site. That job runs npm packages,
  which would then share a token that can push.

## Consequences

- The deploy uses three credentials in three jobs: `contents: write` to push
  `release-docs`, a read-only token for the build, and the Cloudflare token for
  Wrangler.
- `release-docs` must keep its history. Protect it from deletion and force-pushes
  as `main` is. A deploy fails if the branch is missing.
- Coverage, the badge and `releases/` come only from CI's build. A local
  `wrangler dev` check gets `releases/` from the branch, and leaves out coverage
  and the badge unless they're copied in.
- Previews have no WCAG checks badge, as Pages previews didn't.
- Links, README badges and package `homepage` fields name the old address, which
  shows its last Pages deploy, until `scripts/documentation-url.mjs` moves them.

## Evidence and references

- [corpo ADR 0008](https://github.com/wintermuted/corpo/blob/main/docs/adr/0008-host-each-app-on-cloudflare-workers-with-one-shared-deploy-token.md)
  and the hosting runbook's step 2.
- [#308](https://github.com/wintermuted/wintermuted-ui/issues/308), and
  [#309](https://github.com/wintermuted/wintermuted-ui/pull/309) for `wrangler.jsonc`.
- `.github/workflows/deploy-showcase-pages.yml`, `cloudflare-preview.yml`,
  `cloudflare-preview-cleanup.yml`, `scripts/stage-pages.mjs` and
  `scripts/stage-release-docs.mjs`.
- [Documentation deployments](../repository-guide.md#documentation-deployments).
