import { TYPE_COLORS, TYPE_LABELS } from '../utils/aopLinks.js';

/** What kind of thing a result is: its name, and a dot in the colour it has in the graph. */
export default function TypeBadge({ type, label }) {
  return (
    <span className="type-badge">
      <i className="dot" style={{ background: TYPE_COLORS[type] || TYPE_COLORS.default }} />
      {label || TYPE_LABELS[type] || type}
    </span>
  );
}
