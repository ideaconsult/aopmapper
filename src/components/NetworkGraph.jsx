import { useEffect, useRef, useState } from 'react';
import { TYPE_COLORS } from '../utils/aopLinks.js';
import { buildCsvUrl, GRAPH_NODE_CAP } from '../utils/solr.js';

// ── Colour palette ────────────────────────────────────────────────────────────
const GROUP_COLORS = {
  ...TYPE_COLORS,
  ke_mie:                 '#7fe0d0',   // Molecular Initiating Event
  ke_ao:                  '#f58a70',   // Adverse Outcome
};

const GROUP_LABELS = {
  aop:                    'AOP',
  key_event:              'Key Event',
  ke_mie:                 'Key Event (MIE)',
  ke_ao:                  'Key Event (AO)',
  key_event_relationship: 'Key Event Relationship',
  stressor:               'Stressor',
  chemical:               'Chemical',
  assay_technique:        'Assay Technique',
  ke_assay:               'KE Assay',
  bio_event_triple:       'Bio Event Triple',
  biological_process:     'Biological Process',
  biological_action:      'Biological Action',
  biological_object:      'Biological Object',
};

const LAYOUTS = [
  { key: 'force',        label: 'Force-directed' },
  { key: 'hierarchical', label: 'Hierarchical' },
];

const INK = '#26255e';

function nodeColor(group) {
  const background = GROUP_COLORS[group] || GROUP_COLORS.default;
  const chosen = { background, border: INK };
  return { background, border: 'rgba(38, 37, 94, .35)', highlight: chosen, hover: chosen };
}

function getNodeShape(type) {
  switch (type) {
    case 'key_event':
    case 'ke_mie':
    case 'ke_ao':
      return { shape: 'ellipse' };
    case 'key_event_relationship':
      return { shape: 'box', margin: 4, shapeProperties: { borderRadius: 4 } };
    case 'bio_event_triple':
      return { shape: 'box', margin: 10, shapeProperties: { borderRadius: 20 } };
    case 'chemical':
      return { shape: 'diamond' };
    case 'aop':
      return { shape: 'box', margin: 5, shapeProperties: { borderRadius: 10 } };
    // assay_technique is the consolidated node (one per technique, possibly used
    // across many KEs) — square, to read as the "hub". ke_assay is the per-KE
    // measurement — a small dot, since there can be several per KE.
    case 'assay_technique':
      return { shape: 'box', margin: 5, shapeProperties: { borderRadius: 2 } };
    case 'ke_assay':
      return { shape: 'dot', size: 6 };
    default:
      return { shape: 'ellipse' };
  }
}

function buildGraphData(docs, showKer) {
  const nodes     = [];
  const edges     = [];
  const seenNodes = new Set();
  const validIds  = new Set();

  // ── Pass 1: identify MIE and AO KE ids ──────────────────────────────────
  //
  // Two sources:
  //
  // A) AOP documents:
  //    - molecular_initiating_event_ss  → list of KE ids that are MIEs of this AOP
  //    - adverse_outcome_ss             → list of KE ids that are AOs of this AOP
  //
  // B) KE documents (populated by pydantic2solr from ke_links):
  //    - MIE_ss non-empty              → this KE IS a MIE in some AOP
  //    - adverse_outcome_ss non-empty  → this KE IS an AO in some AOP
  //
  // MIE_ss is now in FL so it is returned for KE docs.
  // molecular_initiating_event_ss is in FL so it is returned for AOP docs.

  const mieIds = new Set();
  const aoIds  = new Set();

  docs.forEach(doc => {
    if (doc.type_s === 'aop') {
      // AOP doc: molecular_initiating_event_ss lists the MIE KE ids
      (doc.molecular_initiating_event_ss || []).forEach(id => mieIds.add(id));
      // AOP doc: adverse_outcome_ss lists the AO KE ids
      (doc.adverse_outcome_ss || []).forEach(id => aoIds.add(id));
    }
    if (doc.type_s === 'key_event') {
      // KE doc: MIE_ss is non-empty when this KE is a MIE in ≥1 AOP
      if (doc.MIE_ss?.length)             mieIds.add(doc.id);
      // KE doc: adverse_outcome_ss is non-empty when this KE is an AO in ≥1 AOP
      if (doc.adverse_outcome_ss?.length) aoIds.add(doc.id);
    }
  });

  // ── Pass 2: build nodes ──────────────────────────────────────────────────
  docs.forEach(doc => {
    if (doc.type_s === 'key_event_relationship' && !showKer) return;
    if (seenNodes.has(doc.id)) return;

    let group = doc.type_s || 'default';

    if (group === 'key_event') {
      if (mieIds.has(doc.id)) {
        group = 'ke_mie';
      } else if (aoIds.has(doc.id)) {
        group = 'ke_ao';
      }
    }

    const tooltip = doc.title_t || doc.name_t || doc.short_name_t || '';
    nodes.push({
      id:    doc.id,
      label: doc.id,
      group,
      title: tooltip ? `${doc.id}. ${tooltip}` : doc.id,
      color: nodeColor(group),
      ...getNodeShape(group),
      _doc: doc,
    });
    seenNodes.add(doc.id);
    validIds.add(doc.id);
  });

  // ── Pass 3: build edges ──────────────────────────────────────────────────
  docs.forEach(doc => {
    if (doc.type_s === 'key_event_relationship' && !showKer) return;

    const fromId = doc.id;

    if (doc.type_s === 'key_event_relationship' && showKer) {
      (doc.upstream_ss || []).forEach(upId => {
        if (validIds.has(upId) && validIds.has(fromId))
          edges.push({ from: upId, to: fromId });
      });
      (doc.downstream_ss || []).forEach(downId => {
        if (validIds.has(downId) && validIds.has(fromId))
          edges.push({ from: fromId, to: downId });
      });
      return;
    }

    (doc.upstream_ss || []).forEach(upId => {
      if (!validIds.has(upId) || !validIds.has(fromId)) return;
      const upDoc = docs.find(d => d.id === upId);
      if (upDoc?.type_s === 'key_event_relationship' && !showKer) return;
      edges.push({ from: upId, to: fromId });
    });

    (doc.downstream_ss || []).forEach(downId => {
      if (!validIds.has(downId) || !validIds.has(fromId)) return;
      const downDoc = docs.find(d => d.id === downId);
      if (downDoc?.type_s === 'key_event_relationship' && !showKer) return;
      edges.push({ from: fromId, to: downId });
    });
  });

  // Deduplicate edges
  const edgeSet     = new Set();
  const uniqueEdges = edges.filter(e => {
    const k = `${e.from}->${e.to}`;
    if (edgeSet.has(k)) return false;
    edgeSet.add(k);
    return true;
  });

  return { nodes, edges: uniqueEdges };
}

function buildVisOptions(layout, physicsEnabled) {
  const hierarchical = layout === 'hierarchical';
  return {
    nodes: {
      font: { face: 'Figtree Variable, system-ui, sans-serif', color: INK, size: 15 },
      borderWidth: 1.5,
      borderWidthSelected: 3,
    },
    edges: {
      color: { color: '#a5a6c2', highlight: INK },
      smooth: hierarchical ? { type: 'cubicBezier', forceDirection: 'vertical' } : false,
      arrows: { to: { enabled: true, scaleFactor: 0.5 } },
    },
    layout: {
      improvedLayout: !hierarchical,
      hierarchical: hierarchical
        ? { enabled: true, direction: 'UD', sortMethod: 'directed', levelSeparation: 120 }
        : { enabled: false },
    },
    physics: {
      enabled: !hierarchical && physicsEnabled,
      solver: 'forceAtlas2Based',
      forceAtlas2Based: {
        gravitationalConstant: -50, centralGravity: 0.01,
        springLength: 100, springConstant: 0.08,
      },
      stabilization: { iterations: 100, fit: true, updateInterval: 10 },
    },
  };
}

export default function NetworkGraph({ fullDocs, loading, error, onNodeClick }) {
  const containerRef = useRef(null);
  const networkRef   = useRef(null);
  const [layout,    setLayout]    = useState('force');
  const [physics,   setPhysics]   = useState(true);
  const [showKer,   setShowKer]   = useState(false);
  const [csvUrl,    setCsvUrl]    = useState(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    if (!fullDocs?.length || !containerRef.current) return;

    (async () => {
      const vis = await import('vis-network/standalone');
      let docs = fullDocs;
      let wasTruncated = false;

      if (docs.length > GRAPH_NODE_CAP) {
        docs = docs.slice(0, GRAPH_NODE_CAP);
        wasTruncated = true;
      }
      setTruncated(wasTruncated);
      setCsvUrl(buildCsvUrl(fullDocs));

      const { nodes, edges } = buildGraphData(docs, showKer);
      const data = {
        nodes: new vis.DataSet(nodes),
        edges: new vis.DataSet(edges),
      };

      const physicsEnabled = docs.length < 500;
      setPhysics(physicsEnabled);

      if (networkRef.current) networkRef.current.destroy();
      networkRef.current = new vis.Network(
        containerRef.current,
        data,
        buildVisOptions(layout, physicsEnabled)
      );

      networkRef.current.once('stabilizationIterationsDone', () => {
        networkRef.current.setOptions({ physics: { enabled: false } });
        setPhysics(false);
      });

      networkRef.current.on('click', params => {
        if (params.nodes.length > 0) {
          const nodeId = params.nodes[0];
          const node   = data.nodes.get(nodeId);
          if (node?._doc && onNodeClick) onNodeClick(node._doc);
        }
      });
    })();
  }, [fullDocs, layout, showKer]);

  function togglePhysics() {
    const next = !physics;
    setPhysics(next);
    networkRef.current?.setOptions({ physics: { enabled: next } });
  }

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="spinner-border spinner-border-sm me-2" />
        Loading graph data…
      </div>
    );
  }
  if (error) {
    return (
      <div className="alert py-2">{error}</div>
    );
  }
  if (!fullDocs?.length) {
    return <p className="soft">Run a search first to see the network graph.</p>;
  }

  const presentTypes = new Set(fullDocs.map(d => d.type_s));
  if (presentTypes.has('key_event')) {
    presentTypes.add('ke_mie');
    presentTypes.add('ke_ao');
  }
  const legendEntries = Object.entries(GROUP_LABELS).filter(([k]) => presentTypes.has(k));

  return (
    <div>
      <div className="toolbar">
        <h2>Network View</h2>

        {csvUrl && (
          <a href={csvUrl} download="aop_results.csv" className="btn btn-sm">
            Download CSV ({fullDocs.length})
          </a>
        )}

        <div className="choice" role="group" aria-label="Layout">
          {LAYOUTS.map(l => (
            <button
              key={l.key}
              type="button"
              aria-pressed={layout === l.key}
              onClick={() => setLayout(l.key)}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="form-check form-switch mb-0">
          <input className="form-check-input" type="checkbox" id="physics-toggle"
            checked={physics} onChange={togglePhysics} />
          <label className="form-check-label" htmlFor="physics-toggle">Physics</label>
        </div>

        <div className="form-check form-switch mb-0">
          <input className="form-check-input" type="checkbox" id="ker-toggle"
            checked={showKer} onChange={() => setShowKer(v => !v)} />
          <label className="form-check-label" htmlFor="ker-toggle">Show KERs</label>
        </div>
      </div>

      {truncated && (
        <div className="alert alert-warning py-2 mb-2">
          Graph limited to {GRAPH_NODE_CAP} nodes. Download CSV for the full result set.
        </div>
      )}

      <div className="legend">
        {legendEntries.map(([k, label]) => (
          <span key={k} className="type-badge">
            <i className="dot" style={{ background: GROUP_COLORS[k] }} />{label}
          </span>
        ))}
      </div>

      <div id="aop-network" ref={containerRef} />
    </div>
  );
}
