import AutocompleteInput from './AutocompleteInput.jsx';
import TypeBadge from './TypeBadge.jsx';
import { TYPE_LABELS } from '../utils/aopLinks.js';

const GRAPH_OPTIONS = [
  { value: '999',         label: 'Upstream (ALL)' },
  { value: '5',           label: 'Upstream 5' },
  { value: '4',           label: 'Upstream 4' },
  { value: '3',           label: 'Upstream 3' },
  { value: '2',           label: 'Upstream 2' },
  { value: '1',           label: 'Upstream 1' },
  { value: '0',           label: 'None' },
  { value: '-1',          label: 'Downstream -1' },
  { value: '-2',          label: 'Downstream -2' },
  { value: '-3',          label: 'Downstream -3' },
  { value: '-4',          label: 'Downstream -4' },
  { value: '-5',          label: 'Downstream -5' },
  { value: '-999',        label: 'Downstream (ALL)' },
  { value: 'AOP',         label: 'AOP graph' },
  { value: 'AOPextended', label: 'AOP extended' },
  { value: 'MIE',         label: 'MIE by AOP' },
  { value: 'AO',          label: 'AO by AOP' },
  { value: 'KE',          label: 'KE by AOP' },
  { value: 'Stressors',   label: 'Stressors by AOP' },
  { value: 'similarity',  label: 'Similarity' },
];

// ── Filters ───────────────────────────────────────────────────────────────────
// `field` is the Solr field the filter is ANDed on. The rest goes to AutocompleteInput:
// suggestions from the values of a field (facetField), or from documents (labelField, codeField, fq).
const FILTER_GROUPS = [
  {
    title: 'Key Event',
    filters: [
      { field: 'biological_object_ids_ss',       label: 'Biological Object',       labelField: 'name_t', codeField: 'id', fq: 'type_s:(biological_object)' },
      { field: 'biological_process_ids_ss',      label: 'Biological Process',      labelField: 'name_t', codeField: 'id', fq: 'type_s:(biological_process)' },
      { field: 'biological_action_ids_ss',       label: 'Biological Action',       labelField: 'name_t', codeField: 'id', fq: 'type_s:(biological_action)' },
      { field: 'biological_organization_level_t', label: 'Biological Organisation', facetField: 'biological_organization_level_t' },
      { field: 'attr_organ_term',                label: 'Organ',                   facetField: 'attr_organ_term' },
      { field: 'attr_cell_term',                 label: 'Cell',                    facetField: 'attr_cell_term' },
    ],
  },
  {
    title: 'Pathway, chemical, publication',
    filters: [
      { field: 'attr_applicability_taxonomy',    label: 'Applicability taxonomy',  placeholder: 'e.g., human', labelField: 'attr_applicability_taxonomy', fq: 'type_s:aop' },
      { field: 'molecular_initiating_event_ss',  label: 'MIE',                     placeholder: 'e.g. KE1495', labelField: 'title_t', codeField: 'id', fq: 'type_s:key_event AND MIE_ss:*' },
      { field: 'adverse_outcome_ss',             label: 'Adverse Outcomes',        placeholder: 'e.g. KE1458', labelField: 'title_t', codeField: 'id', fq: 'type_s:(key_event aop) AND adverse_outcome_ss:*' },
      { field: 'casrn_s',                        label: 'Chemical name/CAS RN',    placeholder: 'e.g., 134098-61-6', labelField: 'preferred_name_t', codeField: 'casrn_s', fq: 'type_s:chemical' },
      { field: 'doi_ss',                         label: 'DOI',                     placeholder: 'e.g. 10.3389/ftox.2021.653386', facetField: 'doi_ss' },
    ],
  },
  {
    title: 'Assay',
    filters: [
      { field: 'attr_assays',                    label: 'Measurement Methodology', placeholder: 'e.g., DAPI', labelField: 'name_t', fq: 'type_s:ke_assay' },
      // the technique itself: one consolidated method, used across many Key Events
      { field: 'technique_id_s',                 label: 'Technique',               placeholder: 'e.g., ELISA', labelField: 'name_t', codeField: 'id', fq: 'type_s:assay_technique' },
      { field: 'method_type_s',                  label: 'Method Type',             placeholder: 'e.g., in_vitro', facetField: 'method_type_s' },
      { field: 'guideline_s',                    label: 'Guideline',               placeholder: 'e.g., OECD TG 487', facetField: 'guideline_s' },
      { field: 'throughput_s',                   label: 'Throughput',              placeholder: 'e.g., medium', facetField: 'throughput_s' },
      { field: 'endpoint_direction_s',           label: 'Endpoint Direction',      placeholder: 'e.g., increase', facetField: 'endpoint_direction_s' },
      { field: 'species_ss',                     label: 'Species',                 placeholder: 'e.g., human', facetField: 'species_ss' },
      { field: 'organ_tissue_ss',                label: 'Organ/Tissue',            placeholder: 'e.g., lung', facetField: 'organ_tissue_ss' },
      { field: 'cell_types_ss',                  label: 'Cell Types',              placeholder: 'e.g., macrophages', facetField: 'cell_types_ss' },
    ],
  },
];
const FILTER_LABELS = Object.fromEntries(FILTER_GROUPS.flatMap(g => g.filters.map(f => [f.field, f.label])));

export default function SearchForm({ state, onChange, onSubmit }) {
  const { q, fieldId, graph, types, filters } = state;
  const active = Object.entries(filters).filter(([, v]) => v);

  function setFilter(field, val) {
    onChange({ filters: { ...filters, [field]: val } });
  }

  function toggleType(type) {
    const next = types.includes(type)
      ? types.filter(t => t !== type)
      : [...types, type];
    onChange({ types: next });
  }

  return (
    <form
      className="aop-search-form"
      onSubmit={e => { e.preventDefault(); onSubmit(); }}
    >
      <div className="search-main">
        <div>
          <label htmlFor="q" className="form-label">Free text search</label>
          <input
            type="text"
            id="q"
            className="form-control"
            placeholder="e.g., neutrophils"
            value={q}
            onChange={e => onChange({ q: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="fieldId" className="form-label"
            title="AOP Wiki identifier e.g. AOP144, KE1696, KER1">ID</label>
          <input
            type="text"
            id="fieldId"
            className="form-control"
            placeholder="e.g., KE1696"
            value={fieldId}
            onChange={e => onChange({ fieldId: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="graph" className="form-label">Graph Traversal</label>
          <select
            id="graph"
            className="form-select"
            value={graph}
            onChange={e => onChange({ graph: e.target.value })}
          >
            {GRAPH_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-aop">AOP Wiki Search</button>
      </div>

      <fieldset className="types">
        <legend>Result types</legend>
        {Object.keys(TYPE_LABELS).map(value => (
          <label key={value} className="chip">
            <input
              type="checkbox"
              id={`type_${value}`}
              checked={types.includes(value)}
              onChange={() => toggleType(value)}
            />
            <TypeBadge type={value} />
          </label>
        ))}
        <button type="button" className="btn-plain" onClick={() => onChange({ types: Object.keys(TYPE_LABELS) })}>All</button>
        <button type="button" className="btn-plain" onClick={() => onChange({ types: [] })}>None</button>
      </fieldset>

      <details className="filters">
        <summary>Filters{active.length > 0 && ` (${active.length} in use)`}</summary>
        <div className="filter-groups">
          {FILTER_GROUPS.map(g => (
            <section key={g.title}>
              <h2>{g.title}</h2>
              <div>
                {g.filters.map(({ field, placeholder = 'type for suggestions', ...rest }) => (
                  <AutocompleteInput key={field} id={`field_${field}`} name={`field_${field}`}
                    placeholder={placeholder} mode={rest.facetField ? 'facet' : 'doc'} {...rest}
                    value={filters[field] || ''} onChange={v => setFilter(field, v)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </details>

      {/* always in sight, also when the filters are folded */}
      {active.length > 0 && (
        <div className="active-filters">
          {active.map(([field, v]) => (
            <span key={field} className="chip">
              {FILTER_LABELS[field] || field}: {v}
              <button type="button" aria-label={`Remove the filter ${FILTER_LABELS[field] || field}`}
                onClick={() => setFilter(field, '')}>×</button>
            </span>
          ))}
        </div>
      )}
    </form>
  );
}
