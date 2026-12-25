---
layout: "layouts/simple.njk"
eleventyExcludeFromCollections: true
permalink: "/aop/help.html"
title: "AOP Mapper guide"
description: "User guide for AOP Mapper"
date: Last Modified
container_type: container
logoUri: "/assets/img/logo-aopmapper.svg"
logoHref: "/aop"
aop_version: "2026-07-01"
---

# AOP Mapper User Guide

**AOP Mapper** URL: [https://aop.adma.ai/](https://aop.adma.ai)

## Overview

The AOP Mapper is an interactive web tool for exploring and querying the [AOP-Wiki](https://aopwiki.org) knowledge base. It enables users to search, filter, and visualise relationships among all AOP-Wiki object types: Adverse Outcome Pathways (AOPs), Molecular Initiating Events (MIEs), Key Events (KEs), Key Event Relationships (KERs), Key Event Components (biological objects, processes, and actions), Adverse Outcomes (AOs), chemicals, stressors, assays, and taxonomy applicability entries.

### Implementation

AOP Mapper is a React single-page application that queries an [Apache Solr](https://solr.apache.org/) index built from the AOP-Wiki XML export (version **{{aop_version}}**), available at [https://aopwiki.org/downloads](https://aopwiki.org/downloads). The index is built by a separate Python preprocessing pipeline.

Search state is fully encoded in the browser URL, so any query can be bookmarked or shared as a link. Loading a URL with query parameters automatically executes the search.

---

## Search Form

The search form at the top of the page has the main search, the result types, and the filters, which are folded until you open **Filters**.

### Free text, ID, and graph traversal

| Field | Description |
|---|---|
| **Free text search** | Full-text search across all indexed fields. Accepts plain keywords or Solr query syntax (e.g. `type_s:(stressor OR chemical) AND nano*`). Leave empty to match all documents. |
| **ID** | Exact AOP-Wiki object identifier, e.g. `AOP144`, `KE1696`, `KER1`. Matched against the `id` field. Can be combined with free text. |
| **Graph Traversal** | Extends the result set by traversing the AOP network. See [Graph Traversal Options](#graph-traversal-options) below. |
| **AOP Wiki Search** | Executes the search with all current form values. |

### Filters

Click **Filters** to open them. All of them use autocomplete: type at least two characters to see suggestions, then select from the dropdown. Each value is added as a filter (`AND` clause) to the next search. The filters in use are listed in yellow under the form, also when the filters are folded; click × to remove one, then search again.

#### Key Event

| Field | Solr field | Description |
|---|---|---|
| **Biological Object** | `biological_object_ids_ss` | Biological object component of a key event (e.g. *mitochondria*, *DNA*). |
| **Biological Process** | `biological_process_ids_ss` | Biological process component of a key event (e.g. *oxidative phosphorylation*). |
| **Biological Action** | `biological_action_ids_ss` | Biological action component of a key event (e.g. *increased*, *decreased*). |
| **Biological Organisation** | `biological_organization_level_t` | Level of biological organisation (e.g. *molecular*, *cellular*, *organ*). |
| **Organ** | `attr_organ_term` | Organ or tissue to which the KE applies (e.g. *liver*, *lung*). |
| **Cell** | `attr_cell_term` | Cell type associated with the KE (e.g. *hepatocyte*, *macrophage*). |

#### Pathway, chemical, publication

| Field | Solr field | Description |
|---|---|---|
| **Applicability taxonomy** | `attr_applicability_taxonomy` | Species or taxon applicability (e.g. *human*, *rat*, *zebrafish*). |
| **MIE** | `molecular_initiating_event_ss` | Filter AOPs by a specific Molecular Initiating Event. Type a KE title or ID (e.g. `KE1495`). |
| **Adverse Outcomes** | `adverse_outcome_ss` | Filter AOPs by a specific Adverse Outcome. Type a KE title or ID (e.g. `KE1458`). |
| **Chemical name/CAS RN** | `casrn_s` | Chemical name or CAS registry number of a stressor (e.g. `134098-61-6`). |
| **DOI** | `doi_ss` | Filter to items citing a specific publication by DOI (e.g. `10.3389/ftox.2021.653386`). |

#### Assay

| Field | Solr field | Description |
|---|---|---|
| **Measurement Methodology** | `attr_assays` | Assay or measurement method associated with a key event (e.g. `DAPI`, `ELISA`). |
| **Technique** | `technique_id_s` | One consolidated measurement method, used across many Key Events (e.g. *ELISA*). |
| **Method Type** | `method_type_s` | How the assay was performed: `in_vitro`, `in_vivo`, `ex_vivo`, or `in_silico`. |
| **Guideline** | `guideline_s` | Formal test guideline the assay follows, if any (e.g. `OECD TG 487`). |
| **Throughput** | `throughput_s` | Throughput of the assay (e.g. *medium*). |
| **Endpoint Direction** | `endpoint_direction_s` | Direction of change that is measured (e.g. *increase*). |
| **Species** | `species_ss` | Species the assay is done in or on (e.g. *human*). |
| **Organ/Tissue** | `organ_tissue_ss` | Organ or tissue used in the assay (e.g. *lung*). |
| **Cell Types** | `cell_types_ss` | Cell types used in the assay (e.g. *macrophages*). |

### Result types

Click a type to switch it on or off, and so restrict results to one or more object types. **All** selects every type; **None** clears all.

| Type | `type_s` value | Description |
|---|---|---|
| AOP | `aop` | Adverse Outcome Pathway |
| KE | `key_event` | Key Event (includes MIEs and AOs) |
| Chemical | `chemical` | Chemical entity |
| Stressor | `stressor` | Stressor (physical or chemical agent) |
| Assay Technique | `assay_technique` | One consolidated measurement method (e.g. *ELISA*), which may be used across many Key Events |
| KE Assay | `ke_assay` | One specific measurement of a Key Event by a technique — endpoint, direction, species, evidence |
| Bio process | `biological_process` | Biological process component |
| Bio object | `biological_object` | Biological object component |
| Bio action | `biological_action` | Biological action component |
| Bio event | `bio_event_triple` | Biological event triple (object–process–action) |
| Taxonomy | `taxonomy` | Taxonomic applicability entry |
| KER | `key_event_relationship` | Key Event Relationship |

---

## Graph Traversal Options

The **Graph Traversal** dropdown controls whether and how the query result set is expanded by walking the AOP network in Solr.

| Option | Direction | Description |
|---|---|---|
| `None` | — | No traversal. Returns only the documents directly matching the query. |
| `Upstream 1–5` | Upstream | Expands results up to N steps upstream (`upstream_ss` links). |
| `Upstream (ALL)` | Upstream | Expands results to all upstream nodes (no depth limit). |
| `Downstream -1 to -5` | Downstream | Expands results up to N steps downstream (`downstream_ss` links). |
| `Downstream (ALL)` | Downstream | Expands results to all downstream nodes (no depth limit). |
| `AOP graph` | Both | Returns all KEs, MIEs, AOs, and stressors linked to matching AOPs via a multi-directional join. Useful for retrieving the full content of one or more AOPs. |
| `AOP extended` | Both | As `AOP graph` plus a depth-1 graph traversal, adding bio event triples, assay techniques and their KE measurements, and chemicals associated with those KEs. |
| `MIE by AOP` | — | Returns the MIEs of matching AOPs. |
| `AO by AOP` | — | Returns the Adverse Outcomes of matching AOPs. |
| `KE by AOP` | — | Returns all Key Events of matching AOPs. |
| `Stressors by AOP` | — | Returns the stressors of matching AOPs. |
| `Similarity` | — | Returns the 10 most chemically similar documents to the query compound using a molecular fingerprint vector index. Requires the query to resolve to a compound with a stored fingerprint. |

**Tip:** Combine `ID = AOP144` with `Graph = AOP graph` to retrieve the complete pathway for AOP144. Add `Graph = AOP extended` to also see its associated assay techniques/measurements and chemicals.

---

## Results Tab

The default tab shows a paginated results table.

- **ID column** — links directly to the corresponding AOP-Wiki page for AOPs, KEs, KERs, and stressors.
- **Copy icon** (📋) — copies the identifier into the **ID** field for a follow-up search.
- **Columns** — table columns are auto-hidden when empty. Use the **Columns** button to toggle visibility.
- **Sort** — click any column header to sort; click again to reverse.
- **Pagination** — select 10, 25, or 50 rows per page.
- **Row click** — opens the **Detail Panel** on the right (see below). On a narrow screen it opens over the page.
- **Long lists** — a cell with many references or links scrolls.

### Facet Sidebar

When results contain mixed object types, a facet sidebar appears on the left (above the table on a phone) showing the count for each `type_s`. Click a type to toggle it in the active type filter. This is equivalent to checking/unchecking the corresponding **Result type** checkbox.

### Detail Panel

Clicking a result row opens a detail panel showing all available metadata for that object:

- Title, short name, description
- Biological organisation level, organ, cell type
- Upstream and downstream linked IDs — each with a 🔍 button to re-run the search for that ID
- MIEs and Adverse Outcomes (for AOPs)
- Associated assay names (`attr_assays`), plus their endpoints and method types on the KE itself
- For an **Assay Technique**: consolidated name, synonyms, method type, throughput, ontology terms, and the Key Events it measures
- For a **KE assay**: measured endpoint, direction, species, cell types, organ/tissue, guideline, ontology terms, and the verbatim source-text evidence it was extracted from
- Chemical name and CAS RN (for chemicals)
- DOI references as clickable `https://doi.org/…` links
- OECD status and project
- Point of contact

### Extracted vs curated content

Assay records and some biological-event triples in this index are produced by large
language models reading the AOP-Wiki text — they are not curated AOP-Wiki content.
Where a record carries a **Provenance**, **Model support**, or **Extracted by** field,
those describe how many independent models produced the same record and which ones —
agreement is a signal of plausibility, not curatorial confirmation. Treat these fields
as you would any automatically extracted candidate: useful for discovery, not a
substitute for the underlying evidence, which is why `ke_assay` records also carry the
verbatim text span(s) they were extracted from.

---

## View & Download Tab (Network Graph)

Switching to this tab renders a force-directed network graph of the current results using [vis-network](https://visjs.github.io/vis-network/docs/network/).

### Node colours by type

The same colours mark the type in the results table, the facets and the detail panel.

| Colour | Type |
|---|---|
| Periwinkle | AOP |
| Yellow | KE |
| Turquoise | KE that is a Molecular Initiating Event (graph only) |
| Coral | KE that is an Adverse Outcome (graph only) |
| Green | Stressor |
| Pink | Chemical |
| Light purple | Assay Technique |
| Purple | KE Assay |
| Grey-blue | Bio event triple |
| Blue | Bio process |
| Pale blue | Bio object |
| Magenta | Bio action |
| Tan | Taxonomy |
| Light grey | KER |

### Interactions

- **Hover** over a node to see a tooltip with its title.
- **Click** a node to open the Detail Panel.
- **Scroll** to zoom; **drag the background** to pan.
- **Force-directed / Hierarchical** toggle — switches between physics-based layout and a top-down hierarchy.
- **Physics** toggle — enables or disables the physics simulation (auto-disabled above 500 nodes).

### Download

The **Download CSV** button exports all result documents as a CSV file. Multi-value fields are joined with `|`. The graph is capped at **500 nodes** for rendering performance; the CSV always contains all results regardless of this cap.

---

## Example Queries Tab

Click any example to run it; it also fills in the search form. The same examples are shown when you open AOP Mapper without a search. Examples cover common use cases including AOP graph retrieval, nanotoxicology stressor queries, assay-to-pathway mapping, in-vitro/OECD-guideline assay filtering, OECD status filtering, and literature DOI searches.

---

## Debug Info Tab

Shows the exact Solr query string sent for the last search, including the full `q` parameter after graph traversal expansion. Also includes a generated **Python** code snippet using `requests` that you can copy and run to reproduce the query programmatically.

---

## URL Parameters

Every search is fully encoded in the browser URL. You can share or bookmark any query. Loading a URL with parameters automatically executes the search — no need to click Search manually.

| Parameter | Description | Example |
|---|---|---|
| `q` | Free text query | `q=oxidative+stress` |
| `fieldId` | AOP-Wiki identifier | `fieldId=AOP144` |
| `graph` | Graph traversal option | `graph=AOP` |
| `types` | Comma-separated result types | `types=aop,key_event` |
| `filters` | URL-encoded JSON of filter field values | (set automatically by the form) |

**Example:** [`https://aop.adma.ai/?fieldId=AOP144&graph=AOP`](https://aop.adma.ai/?fieldId=AOP144&graph=AOP) — loads and immediately runs the AOP graph for AOP144.

---

## Frequently Used Queries

| Goal | How |
|---|---|
| Full pathway for a known AOP | ID = `AOP144`, Graph = `AOP graph`, types = AOP + KE |
| All KEs for a nano stressor | Free text = `nano*`, Graph = `Downstream (ALL)`, types = KE + Stressor |
| Which AOPs use a specific assay | Measurement Methodology = `DAPI`, Graph = `Upstream (ALL)`, types = KE + AOP |
| Which KEs have an in vitro assay | Method Type = `in_vitro`, types = KE + KE Assay |
| Which KEs have an OECD-guideline assay | Guideline = an OECD TG value, types = KE + KE Assay |
| AOPs endorsed by OECD | Free text = `oecd_status_t:(WPHA/WNT Endorsed)`, types = AOP |
| AOPs citing a specific paper | DOI = `10.3389/ftox.2021.653386` |
| Full extended view of one AOP | ID = `AOP451`, Graph = `AOP extended`, all types selected |
| AOPs applicable to human | Applicability taxonomy = `human`, types = AOP |
| Find AOPs by adverse outcome | Adverse Outcomes = type or select a KE title, Graph = `AOP graph` |

---

## About

AOP Mapper is funded by the European Union's H2020 programme under grants [953183 HARMLESS](https://www.harmless-project.eu/) and [964766 POLYRISK](https://polyrisk.science/) & Horizon Europe [101130073 PHANTASTIC](https://phantastic-project.eu/)

For questions or feedback: [support@ideaconsult.net](mailto:support@ideaconsult.net) or use the **💬** feedback link in the search form.
