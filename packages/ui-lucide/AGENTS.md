# Consumer reference: Lucide integration

Import `enhanceIcons` from `@wintermuted/ui-lucide` and named icons from `lucide`.
Supply a DOM root and a registry; initialize explicitly after rendering.
Do not install React or inject CSS for this adapter. Load the theme separately.
Standalone `standalone/global.js` includes Lucide and exposes `WintermutedLucide`.
Do not use the standalone full catalog in tree-shakable npm applications.
Preserve accessible button/link labels. Decorative icons are hidden from AT.
Unknown names throw; report errors visibly. See README for the complete contract.
