# Released documentation

This branch stores the sealed showcase snapshots that the documentation site serves at `releases/`. Each production run of `.github/workflows/deploy-showcase-pages.yml` reads `releases/` from here, adds the snapshots of new showcase releases from their GitHub release archives, pushes them here, and deploys the whole folder with the site. Pull request previews read it without changing it.

Snapshots are immutable: the deploy refuses to change one that's already here. Don't edit, rewrite or delete this branch.

It started as the `releases/` folder of the `gh-pages` branch at b73baa2bf809fcd6acbf6b5d62533c898c87f630, unchanged: its tree is 5248c445d5973f43a8f92931e57123dabb2086eb.