# Consumer integration

Use the public root with separately installed `@wintermuted/ui-prism` and Prism,
or `/bundled` without vendor peers. React remains external. Explicitly import
theme and Prism CSS as documented in README.md; components do not inject styles.
Pass source as text, not HTML. Unknown languages remain readable. Preserve
visible errors and accessible surrounding context; do not mutate code DOM.
The code is a focusable region named `{language} code sample`; pass
`regionLabel` for a translated name, and `errorMessage` for a translated alert.
