import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useAopSearch } from './hooks/useAopSearch.js';
import SearchForm from './components/SearchForm.jsx';
import ResultsTable from './components/ResultsTable.jsx';
import NetworkGraph from './components/NetworkGraph.jsx';
import ExampleQueries from './components/ExampleQueries.jsx';
import DebugPanel from './components/DebugPanel.jsx';
import FacetSidebar from './components/FacetSidebar.jsx';
import DetailPanel from './components/DetailPanel.jsx';

import { GRAPH_NODE_CAP, fetchAopWikiVersion } from './utils/solr.js';

const GENERAL_FEEDBACK = 'https://forms.gle/h6xwjhzeqshjh53p7';

const TABS = [
  { key: 'results',  label: 'Results' },
  { key: 'network',  label: 'View & Download' },
  { key: 'examples', label: 'Example Queries' },
  { key: 'debug',    label: 'Debug Info' },
  { key: 'help',     label: 'Help' },
  { key: 'feedback',     label: 'Feedback' },
];

function AopMapper() {
  const {
    formState, updateForm,
    submitted, search,
    rows, total, loading, error,
    fullDocs, fullLoading, fullError,
    solrParams, fetchPage, fetchFull,
    facets, loadExample,
  } = useAopSearch();

  const [activeTab, setActiveTab]     = useState('results');
  const [page, setPage]               = useState(0);
  const [pageSize, setPageSize]       = useState(10);
  const [sortField, setSortField]     = useState('title_t');
  const [sortDir, setSortDir]         = useState('asc');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [aopWikiVersion, setAopWikiVersion] = useState(null);

  useEffect(() => {
    fetchAopWikiVersion().then(v => setAopWikiVersion(v));
  }, []);

  useEffect(() => {
    if (!solrParams) return;
    fetchPage(solrParams, page * pageSize, pageSize, sortField, sortDir);
  }, [solrParams, page, pageSize, sortField, sortDir, fetchPage]);

  useEffect(() => { setPage(0); }, [solrParams]);

  useEffect(() => {
    if (activeTab === 'network' && solrParams && fullDocs.length === 0) {
      fetchFull(solrParams);
    }
  }, [activeTab, solrParams, fullDocs.length, fetchFull]);

  function handleSort(key) {
    if (sortField === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(key);
      setSortDir('asc');
    }
    setPage(0);
  }

  function handleSetFieldId(id) { updateForm({ fieldId: id }); }

  function handleFacetToggle(type) {
    const types = formState.types;
    const next = types.includes(type) ? types.filter(t => t !== type) : [...types, type];
    updateForm({ types: next });
  }

  function handleNodeClick(doc) { setSelectedDoc(doc); }

  function handleSearchId(id) {
    updateForm({ fieldId: id });
    search({ ...formState, fieldId: id });
    setActiveTab('results');
    setSelectedDoc(null);
  }

  const isSorted = sortField !== null && sortField !== 'score';

  const details = selectedDoc && (
    <DetailPanel doc={selectedDoc} onClose={() => setSelectedDoc(null)} onSearchId={handleSearchId} />
  );
  const runExample = ex => { loadExample(ex); setSelectedDoc(null); setActiveTab('results'); };
  const wikiVersion = aopWikiVersion && (
    <a href="https://aopwiki.org/downloads" target="_blank" rel="noreferrer">{aopWikiVersion}</a>
  );

  return (
    <div className="d-flex flex-column min-vh-100">
      <header className="aop-header">
        <a href="./">
          <img src={`${import.meta.env.BASE_URL}assets/img/logo-aopmapper.svg`} alt="AOP Mapper" />
        </a>
        <nav aria-label="More about AOP Mapper">
          <a href="./help.html" target="_blank" rel="noreferrer">User guide</a>
          <a href="./mcp.html" target="_blank" rel="noreferrer">AI assistants</a>
          <a href={GENERAL_FEEDBACK} target="_blank" rel="noreferrer">Feedback</a>
        </nav>
      </header>

      <main className="page">
        {submitted ? <h1 className="visually-hidden">AOP Mapper</h1> : (
          <div className="lead-in">
            <h1>Search the pathways of AOP-Wiki</h1>
            <p>
              Adverse Outcome Pathways, their Key Events, and the assays and chemicals linked to them. AOP Mapper works towards
              bridging <a href="https://enanomapper.adma.ai" target="_blank" rel="noreferrer">eNanoMapper</a> assays
              and <a href="https://aopwiki.org/" target="_blank" rel="noreferrer">AOP</a> pathways.
            </p>
          </div>
        )}

        <SearchForm state={formState} onChange={updateForm} onSubmit={() => search()} />

        <nav className="aop-tabs" aria-label="Views">
          {TABS.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              aria-current={activeTab === t.key ? 'true' : undefined}
            >
              {t.label}
              {t.key === 'results' && total > 0 && (
                <span className="n">{total > 9999 ? '9999+' : total}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Results tab */}
        <div hidden={activeTab !== 'results'}>
          {!submitted ? <ExampleQueries title="Not sure where to start?" onLoad={runExample} /> : (
            <div className="results">
              <FacetSidebar
                facets={facets}
                activeTypes={formState.types}
                onToggle={handleFacetToggle}
              />
              <div className="main">
                <ResultsTable
                  rows={rows} total={total} loading={loading} error={error}
                  page={page} setPage={setPage}
                  pageSize={pageSize} setPageSize={setPageSize}
                  sortField={sortField} sortDir={sortDir} onSort={handleSort}
                  onSetFieldId={handleSetFieldId}
                  onRowClick={setSelectedDoc}
                  selectedId={selectedDoc?.id}
                  isSorted={isSorted}
                />
              </div>
              {activeTab === 'results' && details}
            </div>
          )}
        </div>

        {/* Network tab */}
        <div hidden={activeTab !== 'network'}>
          <div className="results">
            <div className="main">
              <NetworkGraph
                fullDocs={fullDocs} loading={fullLoading} error={fullError}
                onNodeClick={handleNodeClick}
              />
            </div>
            {activeTab === 'network' && details}
          </div>
        </div>

        {activeTab === 'examples' && <div><ExampleQueries onLoad={runExample} /></div>}
        {activeTab === 'debug' && <div><DebugPanel solrParams={solrParams} /></div>}

        {/* Help tab */}
        {activeTab === 'help' && (
          <div className="prose">
            <h2>Help</h2>
            <p>
              Read the <a href="./help.html" target="_blank" rel="noreferrer">AOP Mapper user guide</a>,
              or how to use AOP Mapper <a href="./mcp.html" target="_blank" rel="noreferrer">from an AI assistant</a>.
            </p>
            <h3>Quick reference</h3>
            <ul>
              <li><strong>Free text</strong> – searches all indexed fields.</li>
              <li><strong>ID</strong> – exact AOP-Wiki identifier, e.g. <code>AOP144</code>, <code>KE1696</code>, <code>KER1</code>.</li>
              <li><strong>Graph Traversal</strong> – expands results to upstream/downstream neighbours.</li>
              <li><strong>Result types</strong> – filter to AOP, KE, Chemical, Stressor, Assay Technique, KE Assay, Bio process/object/action, Bio event, Taxonomy, KER.</li>
              <li><strong>Filters</strong> – open them under the result types. Those in use stay in sight, marked in yellow.</li>
              <li><strong>Facet sidebar</strong> – click a type count to toggle that type filter.</li>
              <li><strong>Table rows</strong> – click a row to open the detail panel.</li>
              <li><strong>View &amp; Download</strong> – network graph + CSV export. Capped at {GRAPH_NODE_CAP} nodes. Click a node to open its details.</li>
              <li><strong>URL</strong> – search state is in the URL; bookmark or share any query.</li>
            </ul>
            <h3>AI Assistants (MCP)</h3>
            <p>
              Connect Mistral's Le Chat, Claude, ChatGPT, or any MCP-compatible assistant to AOP-Wiki data
              at <code>https://mcp.aop.adma.ai/mcp</code>.{' '}
              <a href="./mcp.html" target="_blank" rel="noreferrer">Setup instructions</a>
            </p>
            {wikiVersion && (
              <>
                <h3>Data</h3>
                <p>AOP-Wiki knowledge base: {wikiVersion}</p>
              </>
            )}
          </div>
        )}

        {/* Feedback tab */}
        {activeTab === 'feedback' && (
          <div className="prose">
            <h2>Submit feedback</h2>
            <p>
              Report issues, suggest improvements, or share comments about the platform:{' '}
              <a href={GENERAL_FEEDBACK} target="_blank" rel="noreferrer">submit general feedback</a>.
            </p>
            <h3>AI-assisted Key Event Component (KEC) annotation and curation</h3>
            <p>
              Review the predicted Key Event Component term, AI assessment, proposed curation action, and
              supporting rationale:{' '}
              <a href="https://forms.gle/T4o3TRvSSLx5Q9zn8" target="_blank" rel="noreferrer">review AI-generated KEC annotations</a>.
            </p>
          </div>
        )}
      </main>

      <footer className="aop-footer">
        <span>
          Funded by the European Union's H2020 under{' '}
          <a href="https://www.harmless-project.eu/" target="_blank" rel="noreferrer">953183 HARMLESS</a>
          {' '}and{' '}
          <a href="https://polyrisk.science/" target="_blank" rel="noreferrer">964766 POLYRISK</a>
          {' '}and Horizon Europe{' '}
          <a href="https://phantastic-project.eu/" target="_blank" rel="noreferrer">101130073 PHANTASTIC</a>
        </span>
        {wikiVersion && <span>AOP-Wiki: {wikiVersion}</span>}
        <a href="mailto:support@ideaconsult.net">support@ideaconsult.net</a>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/*" element={<AopMapper />} />
      </Routes>
    </BrowserRouter>
  );
}
