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

## Theme contrast token update

Source revision `a6d24007a961948965685a3d1e397c6679e3f053` changed the
light and dark `--wm-color-border-strong` and `--wm-color-text-muted` tokens
and moved skeleton fills to `--wm-control-off`. Candidates came from
[CI run 51007089519](https://github.com/wintermuted/wintermuted-ui/actions/runs/51007089519)
in the same pinned container. 44 of the 134 PNGs changed; the other 90 were
byte-identical and were not touched.

- Above the 0.2 threshold (11, light only): FilterPanel narrow collapsed and
  open, FilterPanel wide, the three Table density stories at both widths, and
  Settings at both widths. Input and select borders moved from `#d8d8d8` to
  `#888`.
- Below the threshold (33): the same stories in dark (`#3a3a3a` to `#6c6c6c`
  borders), Menu and MultiSelect open, SearchableList filtered and
  SortableTable (muted text moved by up to 8 of 255), and both Skeleton
  stories (`#d8d8d8` to `#d2d2d2`, `#3a3a3a` to `#414141`).

The implementing agent compared every changed PNG with the committed image in
cropped side-by-side sheets. Every difference is one of the token changes
above. This is not independent human design approval.
