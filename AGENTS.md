# Repository Guidance

## Scope and Security

- Treat this project as an MVP: prefer the smallest complete change and defer non-essential polish. Security is the exception; never defer protection where users could be put at risk.
- Treat URL state and all Solr responses as untrusted. Free-text `q` intentionally accepts raw Solr syntax, but structured controls such as IDs, graph modes, types, filters, and sort fields must remain validated or allowlisted before query composition.
- Preserve React's escaped rendering and strict outbound-link construction. When touching CSV export, account for spreadsheet-formula injection from Solr values.
- `scripts/build-help.mjs` passes Markdown through unsanitized `marked`; do not allow user-controlled Markdown into that pipeline without adding sanitization.

## Toolchain and Validation

- Use `pnpm`; the Node version of the Docker build is in the `Dockerfile`. Docker/CI validates with `CI=true pnpm install && pnpm build`.
- Run `pnpm dev` for local development. It regenerates help pages before starting Vite on port 3000; use the URL Vite prints because there is no configured `/aop/` basename.
- Run `pnpm build` for required local validation. It runs `prebuild`, regenerates help pages, and writes the site to `dist/`.
- No test, focused-test, lint, formatter, or typecheck command is configured. Do not invent one; add targeted manual checks, noting that functional search checks require network access to the live Solr service and CDN assets.

## Generated Documentation

- Edit `guide.md` and `mcp.md`, not `public/help.html` or `public/mcp.html`; regenerate tracked HTML with `pnpm run build-help` and review the generated diff.
- Help generation runs once when `pnpm dev` starts and is not watched. Rerun it after Markdown edits made while Vite is running.
- The generator strips front matter and fills in one placeholder in the Markdown body, `{{aop_version}}`, from `aop_version` in the front matter. No other placeholder is replaced.
- It also puts `src/theme.css` into both pages, so rerun it after changing that file.

## Architecture and Contracts

- This is one React/Vite browser SPA. `src/main.jsx` mounts `src/App.jsx`; `src/hooks/useAopSearch.js` owns URL/search state and request caches; `src/utils/solr.js` builds queries and talks directly to the hard-coded public Solr endpoint.
- The Solr indexing pipeline and MCP server documented in `guide.md` and `mcp.md` are external systems, not implementations in this repository.
- Search URLs are a public compatibility contract and auto-execute when opened. Add persisted form state to both `stateFromParams` and `stateToParams` in `src/hooks/useAopSearch.js`.
- Search-schema changes are cross-cutting. Coordinate the Solr `FL` list and filter allowlist, `SearchForm`, `TYPE_LABELS`, `TYPE_COLORS`, `NetworkGraph` groups, examples, and `guide.md` as applicable.
- Preserve Vite's relative `base: './'`; use relative paths or `import.meta.env.BASE_URL` rather than root-absolute application asset URLs. The font addresses in `src/theme.css` are the exception: Vite and `build-help.mjs` both rewrite them to relative ones.

## One look, in `src/theme.css`

`src/theme.css` holds the fonts, the colours (`--ink`, `--brand`, `--marker`, ...), the
Bootstrap variables set to them, the header and the footer. The app imports it, and
`build-help.mjs` puts it into the two help pages, so change a colour there and nowhere else.
`src/index.css` is the app only. The look follows the AOPMapper curation app: ink on a pale
bench, white cards without shadows, 2px lines, yellow only for what is chosen or in use.
Fonts are served from `public/assets/fonts/`, not from a CDN.

## Solr is the single source of truth for what the UI can show

**`src/utils/solr.js` is the only file that talks to Solr.** Its `FL` constant is a
hard allowlist: a Solr field absent from `FL` never reaches any component, full stop —
not the table, not the detail panel, not the graph, not the CSV export. If you add a
field to a Solr document and it isn't showing up anywhere in the UI, check `FL` first.

Other things to know about `solr.js`:
- Filter values from `SearchForm` are **ANDed into `q`**, not put in `fq`. `fq` is used
  for exactly one thing: the `type_s:(...)` result-type restriction.
- `facet.field` is hardcoded to `type_s` — there is no per-field faceting sidebar for
  anything else.
- A filter value is split on `|` and only the **last segment** is used
  (`buildSolrParams`) — this is how the `"Label | CODE"` autocomplete display string
  collapses to just the code before being sent to Solr.
- `buildSolrParams` rewrites `q` entirely for graph traversal (`{!graph}`, `{!join}`,
  `{!knn}` parsers) — read it before changing query construction, the logic is
  order-sensitive.

## Adding a new `type_s` value touches four places

1. `src/utils/aopLinks.js` — `TYPE_LABELS` (adding a key here **automatically** creates
   the "Result types" checkbox in `SearchForm` and adds it to `ALL_TYPES`) and
   `TYPE_COLORS`, one colour for the graph, its legend and every `TypeBadge`. Labels are
   written on it in dark ink, so keep it light.
2. `src/components/NetworkGraph.jsx` — `GROUP_LABELS`, `getNodeShape()`. A type missing
   from these or from `TYPE_COLORS` still renders (falls back to
   grey/no-legend-entry/ellipse) but silently loses its distinct appearance.
3. Graph **edges** are built purely from `upstream_ss`/`downstream_ss` on the Solr
   doc (`NetworkGraph.jsx`'s `buildGraphData`) — a type with neither field renders as
   an isolated node no matter what else you configure. If a new type needs to
   participate in the graph, give it those fields in the Solr document itself
   (pipeline-side), not by special-casing the graph-building code.
4. `src/data/examples.js` — any example whose `types` array should include the new
   type.

## Adding a search filter touches four places

1. `src/utils/solr.js` — add the field to `filterFields` in `buildSolrParams`.
2. `src/components/SearchForm.jsx` — add an entry to `FILTER_GROUPS`. With `facetField`
   for low-cardinality enum-like fields (uses `facet.prefix`); with `labelField`,
   optionally `codeField` and `fq`, for ID/name-based lookups against a specific document
   type.
3. `src/components/DetailPanel.jsx` — add a `FIELD_LABELS` entry so the field has a
   human label; add to `ID_ARRAY_FIELDS` (array of AOP-Wiki-style ids) or
   `ID_SCALAR_FIELDS` (single non-array id) if it should render as linked ID chip(s)
   rather than plain text.
4. `src/utils/solr.js` — the field must also be in `FL` or the filter will work but
   the value will never display anywhere.

URL state (`useAopSearch.js`) serialises `filters` as URL-encoded JSON automatically —
a new filter field rides along for free once it's wired into `SearchForm`.

## Solr document shape — Methods2AOP structured assays

The index's assay representation is **two entity types**, not one flat "assay" type:

- **`assay_technique`** — one per consolidated technique name (e.g. "ELISA"), which
  may be linked to many Key Events. Carries `ke_ids_ss` (all KEs it measures) plus
  `upstream_ss: []` / `downstream_ss: <ke_ids_ss>` for the graph.
- **`ke_assay`** — one per (Key Event × technique) measurement: endpoint, direction,
  species, cell types, organ/tissue, guideline, ontology terms, and verbatim
  `evidence_ss` spans copied from the source text. Carries `upstream_ss: [technique_id]`
  / `downstream_ss: [ke_id]`.

Both are produced by `tasks/assay_consensus2solr.py` in the **aopmapper-curation**
pipeline repo (the work started in `aop4enm` and moved there for the paper) from
cross-model LLM consensus — **not curated AOP-Wiki content**. Records carry
`provenance_s`, `support_d` (how many models agreed), and `models_ss` (which models) —
render these as candidate/agreement signals, never as verification. `attr_assays` on
Key Event docs is unchanged (still a flat list of assay names) for backward
compatibility with existing queries and examples.

The task writes a file, `<release>/curated/solr/aop_solr_assay.json`; it does not post to
Solr. Loading it is a separate step, so the UI can be ahead of the index: a field wired
through `FL` and `DetailPanel` renders empty until those documents are indexed.
**`ASSAY<n>` ids are renumbered between pipeline runs** — the same id in an older index
is a different assay — so load a fresh export by deleting
`type_s:(assay OR assay_technique OR ke_assay)` first rather than relying on overwrite.
Note `type_s:assay*` does **not** cover `ke_assay`; name the three types.

## Conventions to preserve

- 2-space indent, single quotes, semicolons, trailing commas in multiline literals.
- **`.jsx` extension included in every import path**, even for components:
  `import SearchForm from './components/SearchForm.jsx'`.
- One default-exported function component per file:
  `export default function Name({ props }) { ... }`, destructured props, hooks only.
- Naming: `camelCase` functions/vars, `PascalCase` components,
  `SCREAMING_SNAKE_CASE` module-level config constants (`FL`, `TYPE_LABELS`,
  `GROUP_COLORS`, `PAGE_SIZES`, ...).
- Aligned column formatting in object literals (see `FIELD_LABELS` in
  `DetailPanel.jsx`, `GROUP_COLORS`/`GROUP_LABELS` in `NetworkGraph.jsx`) — keep values
  vertically aligned when editing these tables, don't reformat to single-space.
- `// ── Section ─────────` box-drawing banner comments mark logical sections in
  `solr.js`, `NetworkGraph.jsx`, `index.css`. Follow the pattern when adding a new
  section rather than a bare `//` line.

## Dependencies and Git

- Docker/CI installs from `pnpm-lock.yaml`, but both `pnpm-lock.yaml` and `package-lock.json` are tracked. Dependency changes must regenerate and review both lockfiles.
- Follow `CONTRIBUTING.md`: work on feature branches, use pull requests, rebase regularly, and avoid merge commits when pulling.
