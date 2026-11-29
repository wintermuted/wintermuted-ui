# Initial visual baseline provenance

These 32 PNGs capture the eight canonical stories listed in the
[Storybook visual guide](../../README.md#visual-regression-checks), in all four
theme/viewport projects.

- Source revision: `bd92d17597be7a63fb7aa823af09b72e498555f9`
- Generation and fresh comparison: [CI run 46304456896](https://github.com/wintermuted/wintermuted-ui/actions/runs/46304456896)
- Environment: `mcr.microsoft.com/playwright:v1.65.1-noble`, Playwright 1.65.1,
  Chromium, React 19, Node 22, committed root lockfile.
- Review: the implementing agent inspected all 32 images in eight four-project
  contact sheets on 2026-11-29. Confirmed real controls, disabled styling, visible
  validation messages, responsive table wrapping, and open menu/select/dialog
  content including the modal backdrop. This is not independent human design
  approval or accessibility certification.

The generation run passed 32 capture cases and 32 fresh comparisons, plus both
React compatibility lanes. Later changes to the failure-probe script and
documentation did not change stories, CSS, screenshot setup, or dependencies.
Use normal comparison CI after committing these images; generation success
alone does not establish that committed baselines compare correctly.

Follow the explicit review/update procedure in the guide for future changes.
Record the new source revision and run alongside any baseline update. Do not
regenerate on a different OS, silently approve diffs, or import unfinished
sibling stories.
