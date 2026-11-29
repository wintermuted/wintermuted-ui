# Consumer migration diagnostics

From a trusted Wintermuted UI checkout with root dependencies installed, inspect
explicitly submitted integration data without importing or running the consumer:

```powershell
node scripts/consumer-diagnostics.mjs .\consumer-submission.json > .\diagnostics.json
```

Keep the submission outside the repository. Copy the importing workspace's
`package.json` into `manifest`, selected JS/JSX/TS/TSX modules into `sources`, and
optionally the actual installed package manifests into `installedManifests`.
Paths are labels only, never filesystem inputs. No directory scanning, installation,
consumer scripts, imports, or automatic edits occur. The command reads only the
named JSON input and this checkout's trusted source contracts.

```json
{
  "manifest": {
    "dependencies": {
      "@wintermuted/ui-theme": "2.0.2"
    }
  },
  "sources": [
    {
      "path": "src/entry.ts",
      "code": "import \"@wintermuted/ui-theme/index.css\";"
    }
  ],
  "installedManifests": []
}
```

This example intentionally reports **unknown installed compatibility**. Its
version is a declaration, not evidence of installation or npm availability.
For version checks, submit full installed manifests for each relevant Wintermuted
package and its theme/React/React DOM/react-select dependencies. Data provenance
is caller-supplied; neither installed metadata nor npm publication is independently
verified. Evaluate each importing workspace separately; multiple installations
of one package cannot be represented by duplicate names.

Exit **0** means no findings in the supported scope, **1** means errors or manual
review findings, and **2** means invalid JSON/schema, usage, read, or internal
failure. JSON findings include stable codes, severity, actionable messages, and
source label/line when applicable. Reports omit submitted code and manifests,
but labels, versions, syntax errors and messages remain visible: inspect them
before sharing. No output is a security or runtime compatibility guarantee.

## Supported scope

The command checks current-source removed theme `/react`, `/react/select`,
`/theme`, and core `/select` imports, re-exports, literal dynamic imports/require,
and TypeScript import types. Named runtime imports/re-exports distinguish native
`Select` in `ui-react` from `MultiSelect` in the independent `ui-react-select`
adapter. It checks public subpaths, direct declarations, required peers, and
explicit CSS loading. CSS-only consumers never require React or the adapter;
theme-helper and type-only imports do not trigger component CSS findings.

Aggregate side-effect theme/root CSS loads in submitted modules satisfy the CSS
check. Modular CSS, HTML links, CSS loaded outside submitted files, and computed
imports require manual review. Literal require calls are syntactic only (including
potentially shadowed `require`); no binding or resolution analysis is performed.
Comments and strings that merely mention imports are ignored.

Version checks use submitted installed manifests' dependency/peer ranges when
present, otherwise clearly labeled source-reference contracts. Exact stable
`major.minor.patch`, caret ranges, and unions of those ranges are supported.
Tags, prereleases, workspace/file specs, tilde/comparator ranges and missing actual
versions are **unknown**, not passes or invented upgrade recommendations.
Consumer declarations are also compared with submitted installed Wintermuted
versions. Different package versions are not intrinsically incompatible:
the adapter has independent versioning and does not require core `ui-react`.

These are migration diagnostics against this checkout, not a historical API
database. Old installed packages may still expose paths removed in current source.
The command does not validate arbitrary named exports, default/namespace bindings,
component props, native-versus-adapter event handling, full transitive resolution,
lockfiles, duplicate React instances, or peer relationships outside these packages.
Use consumer CI and the package manager for those checks; never execute untrusted
submitted modules to validate them.

See [migration guidance](migration-to-v1.md) for destination imports and
[agent usability evaluation](agent-usability.md) for narrower controlled-component
checks. Maintainer regressions:

```powershell
node --test scripts/consumer-diagnostics.test.mjs scripts/agent-usability.test.mjs
```
