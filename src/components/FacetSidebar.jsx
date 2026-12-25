import TypeBadge from './TypeBadge.jsx';
import { TYPE_LABELS } from '../utils/aopLinks.js';

/**
 * Shows Solr facet counts per type_s.
 * Clicking a count toggles that type in the active filter.
 */
export default function FacetSidebar({ facets, activeTypes, onToggle }) {
  if (!facets || Object.keys(facets).length === 0) return null;

  const total = Object.values(facets).reduce((a, b) => a + b, 0);

  return (
    <div className="facet-sidebar">
      <div className="facet-title">Filter by type</div>
      <ul className="list-unstyled mb-0">
        {Object.entries(facets)
          .sort((a, b) => b[1] - a[1])
          .map(([type, count]) => {
            const active = activeTypes.includes(type);
            return (
              <li key={type}>
                <button
                  type="button"
                  className={`facet-item ${active ? 'facet-item--active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggle(type)}
                  title={`${active ? 'Remove' : 'Add'} filter: ${TYPE_LABELS[type] || type}`}
                >
                  <TypeBadge type={type} />
                  <span className="facet-count">{count.toLocaleString()}</span>
                </button>
              </li>
            );
          })}
        <li className="facet-total">{total.toLocaleString()} total</li>
      </ul>
    </div>
  );
}
