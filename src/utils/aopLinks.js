/**
 * Return AOP-Wiki URL for a given id string, or null if unknown prefix.
 */
export function aopWikiUrl(id) {
  if (typeof id !== 'string') return null;
  const m = id.match(/^([A-Z]+)(\d+)$/);
  if (!m) return null;
  const [, prefix, num] = m;
  switch (prefix) {
    case 'AOP': return `https://aopwiki.org/aops/${num}`;
    case 'KE':  return `https://aopwiki.org/events/${num}`;
    case 'KER': return `https://aopwiki.org/relationships/${num}`;
    case 'S':   return `https://aopwiki.org/stressors/${num}`;
    default:    return null;
  }
}

/**
 * One colour per type_s, for the graph and for the dot in front of a type everywhere else.
 * All are light enough for dark text on them.
 */
export const TYPE_COLORS = {
  aop:                    '#a9b1fb',
  key_event:              '#ffe45e',
  chemical:               '#f9b4d0',
  stressor:               '#a9d86e',
  assay_technique:        '#d9b3f0',
  ke_assay:               '#b57ae0',
  biological_process:     '#86cdf5',
  biological_object:      '#bfe6ee',
  biological_action:      '#f29be8',
  bio_event_triple:       '#aebccb',
  taxonomy:               '#e6c08f',
  key_event_relationship: '#d6d7e8',
  default:                '#cfcfd8',
};

/**
 * Human-readable label for type_s
 */
export const TYPE_LABELS = {
  aop: 'AOP',
  key_event: 'KE',
  chemical: 'Chemical',
  stressor: 'Stressor',
  // Structured Methods2AOP assay records (replaced the old single 'assay' type):
  // assay_technique is one consolidated technique (e.g. "ELISA"), possibly used
  // across many KEs; ke_assay is one specific (KE, technique) measurement with its
  // own endpoint/direction/evidence.
  assay_technique: 'Technique',
  ke_assay: 'KE assay',
  biological_process: 'Bio process',
  biological_object: 'Bio object',
  biological_action: 'Bio action',
  bio_event_triple: 'Bio event',
  taxonomy: 'Taxonomy',
  key_event_relationship: 'KER',
};

export const ALL_TYPES = Object.keys(TYPE_LABELS);

// ── Ontology terms ───────────────────────────────────────────────────────────
// Terms arrive from the pipeline mostly as `PREFIX_1234`, sometimes as `PREFIX:1234`,
// and sometimes as something that is not a term at all (a bare number, `PR_XXXXXXX`,
// `S26A2_HUMAN`). An OBO PURL resolves straight to the term page, so use it where the
// shape is right, and fall back to an OLS4 search, which never 404s.
//
// Checked against purl.obolibrary.org: CHEBI_15718, UBERON_0000948, NCIT_C3263,
// PR_P00724 and PR_000000001 all resolve. Three prefixes are deliberately absent and
// fall through to the search: EFO and BAO are not served under /obo/ at all (404), and
// GO's PURL redirects to AmiGO, which answered 403 even to a browser user agent.
const OBO_PREFIXES = new Set([
  'CHEBI', 'UBERON', 'PR', 'OBI', 'CL', 'SO', 'CHMO', 'MP', 'NCIT',
  'NCBITaxon', 'PATO', 'BFO', 'HP', 'MONDO', 'DOID', 'UO', 'ENVO',
]);

/** Where to read what an ontology term means, or null if there is nothing to point at. */
export function ontologyUrl(term) {
  const text = String(term || '').trim();
  if (!text) return null;
  if (/^https?:\/\//.test(text)) return text;
  const [, prefix, local] = /^([A-Za-z]+)[_:](.+)$/.exec(text) || [];
  const known = prefix && [...OBO_PREFIXES].find(p => p.toLowerCase() === prefix.toLowerCase());
  if (known && /^[A-Za-z]{0,2}\d+$/.test(local)) {   // NCIT_C3263 and PR_P00724 too
    return `http://purl.obolibrary.org/obo/${known}_${local}`;
  }
  return `https://www.ebi.ac.uk/ols4/search?q=${encodeURIComponent(text)}`;
}
