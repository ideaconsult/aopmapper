import { useEffect, useRef } from 'react';
import TypeBadge from './TypeBadge.jsx';
import { aopWikiUrl, ontologyUrl } from '../utils/aopLinks.js';

const FIELD_LABELS = {
  // ── common ──────────────────────────────────────────────────────────────────
  title_t:                          'Title',
  name_t:                           'Name',
  short_name_t:                     'Short name',
  description_t:                    'Description',
  type_s:                           'Type',
  source_t:                         'Source',
  point_of_contact_t:               'Point of contact',
  oecd_project_t:                   'OECD project',
  oecd_status_t:                    'OECD status',
  doi_ss:                           'References (DOI)',
  score:                            'Relevance score',

  // ── KE ──────────────────────────────────────────────────────────────────────
  biological_organization_level_t:  'Biological organisation level',
  upstream_ss:                      'Upstream',
  downstream_ss:                    'Downstream',
  molecular_initiating_event_ss:    'MIEs',
  adverse_outcome_ss:               'Adverse outcomes',
  biological_object_ids_ss:         'Biological objects',
  biological_process_ids_ss:        'Biological processes',
  biological_action_ids_ss:         'Biological actions',
  biological_triple_ids_ss:         'Bio event triples',
  attr_organ_term:                  'Organ',
  attr_cell_term:                   'Cell',
  attr_assays:                      'Assays',
  attr_ke_assay_endpoint:           'Assay endpoints',
  attr_ke_assay_method:             'Assay methods',
  kec_models_ss:                    'KEC models',
  kec_llm_b:                        'Has LLM-extracted KEC',
  biological_triple_source_ss:      'Bio triple source',

  // ── Chemical / Stressor ─────────────────────────────────────────────────────
  casrn_s:                          'CAS RN',
  preferred_name_t:                 'Preferred name',
  dsstox_id_s:                      'DSSTox ID',

  // ── Assay (assay_technique / ke_assay) ──────────────────────────────────────
  name_clean_t:                     'Normalised name',
  attr_synonyms:                    'Synonyms',
  ke_id_s:                          'Key Event',
  technique_id_s:                   'Technique',
  ke_ids_ss:                        'Used in Key Events',
  method_type_s:                    'Method type',
  throughput_s:                     'Throughput',
  measured_endpoint_t:              'Measured endpoint',
  endpoint_direction_s:             'Endpoint direction',
  cell_types_ss:                    'Cell types',
  organ_tissue_ss:                  'Organ/tissue',
  species_ss:                       'Species',
  guideline_s:                      'Guideline',
  ontology_iri_ss:                  'Ontology terms',
  evidence_ss:                      'Evidence (verbatim source text)',
  // the KEC triple this measurement is about, embedded in the ke_assay doc
  kec_object_t:                     'KEC object',
  kec_object_id_s:                  'KEC object term',
  kec_process_t:                    'KEC process',
  kec_process_id_s:                 'KEC process term',
  kec_action_s:                     'KEC action',
  model_version_s:                  'Model version',
  // Candidate-provenance fields, shared with LLM-derived KEC triples: N models
  // independently produced this record. Signals model agreement, not curator
  // verification — see guide.md "Extracted vs curated content".
  provenance_s:                     'Provenance',
  support_d:                        'Model support',
  models_ss:                        'Extracted by',

  // ── KER ─────────────────────────────────────────────────────────────────────
  weight_of_evidence_value_t:                              'WoE overall',
  weight_of_evidence_biological_plausibility_t:            'WoE biological plausibility',
  weight_of_evidence_emperical_support_linkage_t:          'WoE empirical support',
  weight_of_evidence_uncertainties_or_inconsistencies_t:   'WoE uncertainties',
  quantitative_understanding_description_t:                'Quantitative understanding',
  quantitative_understanding_time_scale_t:                 'Time scale',
  quantitative_understanding_response_response_relationship_t: 'Dose-response relationship',
  known_modulating_factors_t:                              'Modulating factors',
  evidence_collection_strategy_t:                          'Evidence collection strategy',
};

const SKIP = new Set([
  'id', 'jchem_inchi_key_s', 'attr_biological_events',
  'biological_triple_size_d', 'type_s', 'description_t',
  // KER nested objects already flattened into *_t fields above
  'weight_of_evidence', 'quantitative_understanding',
  // internal graph fields not useful in the panel
  'indirect_upstream_ss', 'indirect_downstream_ss',
  'MIE_ss', 'key_event_ss', 'aop_stressor_ss',
]);

// Ontology terms (not AOP-Wiki ids): rendered as links to the OBO PURL or OLS4.
const ONTOLOGY_FIELDS = new Set([
  'ontology_iri_ss', 'kec_object_id_s', 'kec_process_id_s',
]);

// Fields that contain arrays of AOP-Wiki IDs — rendered as linked chips
const ID_ARRAY_FIELDS = new Set([
  'upstream_ss', 'downstream_ss',
  'molecular_initiating_event_ss', 'adverse_outcome_ss',
  'biological_object_ids_ss', 'biological_process_ids_ss',
  'biological_action_ids_ss', 'biological_triple_ids_ss',
  'ke_ids_ss',
]);

// Fields that hold a single ID (not an array) — rendered via the same IdLink used for
// array fields. ke_id_s ("KE887") resolves through aopWikiUrl like any other KE
// reference; technique_id_s ("TECH_<hash>") is pipeline-internal and has no AOP-Wiki
// page, so IdLink falls back to plain text + the search-by-id button.
const ID_SCALAR_FIELDS = new Set(['ke_id_s', 'technique_id_s']);

function IdLink({ id, onSearch }) {
  const url = aopWikiUrl(id);
  return (
    <span className="id-link">
      {url
        ? <a href={url} target="_blank" rel="noreferrer">{id}</a>
        : <span>{id}</span>}
      <button
        type="button"
        className="btn-plain"
        style={{ fontSize: '0.75rem' }}
        title={`Search for ${id}`}
        aria-label={`Search for ${id}`}
        onClick={() => onSearch(id)}
      >
        <i className="fa fa-search" />
      </button>
    </span>
  );
}

function renderValue(field, val, onSearchId) {
  if (field === 'doi_ss' && Array.isArray(val)) {
    return val.map((doi, i) => (
      <a key={i} href={`https://doi.org/${doi}`} target="_blank"
        rel="noreferrer" className="me-2">{doi}</a>
    ));
  }

  if (ID_ARRAY_FIELDS.has(field) && Array.isArray(val)) {
    return (
      <div className="d-flex flex-wrap">
        {val.map((v, i) => <IdLink key={i} id={v} onSearch={onSearchId} />)}
      </div>
    );
  }

  if (ID_SCALAR_FIELDS.has(field)) {
    return (
      <div className="d-flex flex-wrap">
        <IdLink id={val} onSearch={onSearchId} />
      </div>
    );
  }

  if (ONTOLOGY_FIELDS.has(field)) {
    const terms = (Array.isArray(val) ? val : [val]).filter(Boolean);
    if (terms.length) {
      return (
        <div>
          {terms.map(term => {
            const url = ontologyUrl(term);
            return url
              ? <a key={term} href={url} target="_blank" rel="noreferrer"
                  className="term"
                  title="What this term means">{term}</a>
              : <span key={term} className="term">{term}</span>;
          })}
        </div>
      );
    }
  }

  // Verbatim spans the extractor quoted from the source text as justification —
  // shown quoted and visually distinct from other list fields so it reads as
  // evidence, not as another tag list.
  if (field === 'evidence_ss' && Array.isArray(val)) {
    return (
      <>
        {val.map((span, i) => <blockquote key={i}>&ldquo;{span}&rdquo;</blockquote>)}
      </>
    );
  }

  if (Array.isArray(val)) {
    return val.join(', ');
  }

  if (field === 'score') {
    return typeof val === 'number' ? val.toFixed(4) : val;
  }

  // Long text fields — render with whitespace preserved, truncated to 5 lines
  if (typeof val === 'string' && val.length > 200) {
    return (
      <span style={{
        display: '-webkit-box', WebkitLineClamp: 5,
        WebkitBoxOrient: 'vertical', overflow: 'hidden',
        whiteSpace: 'pre-wrap',
      }}>
        {val}
      </span>
    );
  }

  return String(val);
}

export default function DetailPanel({ doc, onClose, onSearchId }) {
  const panel = useRef(null);

  // On a narrow screen the panel lies over the page (index.css), so the keyboard has to follow it
  useEffect(() => {
    if (!panel.current || getComputedStyle(panel.current).position !== 'fixed') return undefined;
    const opener = document.activeElement;
    panel.current.focus();
    return () => opener?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!doc) return null;

  const wikiUrl   = aopWikiUrl(doc.id);
  const isKer     = doc.type_s === 'key_event_relationship';

  return (
    <div className="detail-panel" ref={panel} tabIndex={-1} role="region" aria-label={`Details of ${doc.id}`}>
      <div className="detail-panel__header">
        <div className="d-flex align-items-center gap-3 flex-wrap">
          {wikiUrl
            ? <a href={wikiUrl} target="_blank" rel="noreferrer" className="detail-id">{doc.id}</a>
            : <span className="detail-id">{doc.id}</span>}
          <TypeBadge type={doc.type_s} />
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onClose}
          aria-label="Close detail panel"
        >
          Close
        </button>
      </div>

      <h2 className="detail-panel__title">
        {doc.title_t || doc.name_t || doc.short_name_t || doc.preferred_name_t || doc.id}
      </h2>

      {/* KER: show upstream → downstream as a prominent link chain */}
      {isKer && (doc.upstream_ss?.length || doc.downstream_ss?.length) && (
        <div className="detail-panel__desc d-flex align-items-center gap-2 flex-wrap">
          {(doc.upstream_ss || []).map(id => (
            <IdLink key={id} id={id} onSearch={onSearchId} />
          ))}
          <i className="fa fa-arrow-right soft" />
          {(doc.downstream_ss || []).map(id => (
            <IdLink key={id} id={id} onSearch={onSearchId} />
          ))}
        </div>
      )}

      {doc.description_t && (
        <div className="detail-panel__desc">
          <p>{doc.description_t}</p>
        </div>
      )}

      <dl>
        {Object.entries(FIELD_LABELS).map(([field, label]) => {
          if (SKIP.has(field)) return null;
          const val = doc[field];
          if (val == null || val === '' || (Array.isArray(val) && val.length === 0)) return null;
          // kec_llm_b is a presence flag ("this KE has an LLM-extracted KEC triple")
          // — false just means absent, same as the field not being set at all.
          if (field === 'kec_llm_b' && val === false) return null;
          // Already shown above
          if (field === 'description_t') return null;
          if (field === 'type_s') return null;
          // For KER, upstream/downstream already shown in the chain above
          if (isKer && (field === 'upstream_ss' || field === 'downstream_ss')) return null;

          return (
            <div key={field} className={field === 'evidence_ss' ? 'quoted' : undefined}>
              <dt>{label}</dt>
              <dd>{renderValue(field, val, onSearchId)}</dd>
            </div>
          );
        })}

        {/* Any remaining fields not in FIELD_LABELS and not in SKIP */}
        {Object.entries(doc)
          .filter(([f]) => !FIELD_LABELS[f] && !SKIP.has(f) && f !== 'id')
          .filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0))
          .map(([f, v]) => (
            <div key={f} className="soft">
              <dt>{f}</dt>
              <dd>{Array.isArray(v) ? v.join(', ') : String(v)}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}
