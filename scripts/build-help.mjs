/**
 * scripts/build-help.mjs
 *
 * Converts guide.md and mcp.md → public/help.html and public/mcp.html.
 * Run automatically via "prebuild" and at the start of "dev".
 */

import { readFileSync, writeFileSync } from 'fs';
import { marked } from 'marked';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

marked.setOptions({ gfm: true, breaks: false });

// Inline the SVG logo so it works without base-path dependency
const logo = readFileSync(resolve(root, 'public', 'assets', 'img', 'logo-aopmapper.svg'), 'utf8');

// ── shared styles ─────────────────────────────────────────────────────────────

// The app's own theme, with addresses that also work in a page without a bundler
const theme = readFileSync(resolve(root, 'src', 'theme.css'), 'utf8')
  .replaceAll("url('/assets/", "url('./assets/");

const SHARED_STYLES = `${theme}
/* ── Help page ── */
.help-card { max-width: 52rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
h1 { font-size: clamp(1.9rem, 6vw, 2.8rem); line-height: 1.08; font-weight: 750; letter-spacing: -.025em; margin-bottom: .6rem; }
h1 + p { font-size: 1.1rem; margin-bottom: 1.75rem; }
h2 { font-size: 1.5rem; font-weight: 700; margin-top: 2.8rem; padding-top: 1.1rem; border-top: 2px solid var(--rule); }
h3 { font-size: 1.1rem; font-weight: 700; margin-top: 1.75rem; }
hr { display: none; }
table { width: 100%; margin: 1rem 0 1.5rem; border-collapse: collapse; }
th, td { padding: .55rem 1.2rem .55rem 0; border-top: 2px solid var(--rule); vertical-align: top; overflow-wrap: anywhere; }
thead th { border-top: 0; font-weight: 600; color: var(--soft-ink); }
code { background: var(--paper); overflow-wrap: anywhere; }
@media (max-width: 40rem) { table { display: block; overflow-x: auto; } td { min-width: 6rem; } }
pre { background: var(--paper); border-radius: 1rem; padding: 1.1rem 1.3rem; overflow-x: auto; }
pre code { padding: 0; }
blockquote { background: var(--paper); border-left: 6px solid var(--marker); padding: .8rem 1rem; margin: 1rem 0; }
blockquote p { margin: 0; }
blockquote p + p { margin-top: .5rem; }
`;

// ── page template ─────────────────────────────────────────────────────────────

function buildPage({ title, body, navLinks, footerExtra = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.3/css/bootstrap.min.css" />
  <style>${SHARED_STYLES}</style>
</head>
<body>

  <header class="aop-header">
    <a href="./" aria-label="AOP Mapper home">${logo}</a>
    <nav>
      ${navLinks}
    </nav>
  </header>

  <main class="help-card">
    ${body}
  </main>

  <footer class="aop-footer">
      <span>
        Funded by the European Union's H2020 under
        <a href="https://www.harmless-project.eu/" target="_blank" rel="noreferrer">953183 HARMLESS</a>
        and
        <a href="https://polyrisk.science/" target="_blank" rel="noreferrer">964766 POLYRISK</a>
        and Horizon Europe
        <a href="https://phantastic-project.eu/" target="_blank" rel="noreferrer">101130073 PHANTASTIC</a>
        ${footerExtra}
      </span>
      <a href="mailto:support@ideaconsult.net">support@ideaconsult.net</a>
  </footer>

</body>
</html>`;
}

// ── compile one markdown file ─────────────────────────────────────────────────

function compile({ src, dest, title, navLinks, footerExtra = '' }) {
  const raw      = readFileSync(resolve(root, src), 'utf8');
  const version  = raw.match(/^aop_version:\s*"?([^"\r\n]+)/m)?.[1];
  const stripped = raw.replace(/^---[\s\S]*?---\s*\n/, '')
    .replaceAll('{{aop_version}}', version ?? '');
  const body     = marked(stripped);
  const html     = buildPage({ title, body, navLinks, footerExtra });
  writeFileSync(resolve(root, 'public', dest), html, 'utf8');
  console.log(`✓ public/${dest} generated from ${src}`);
}

// ── build all pages ───────────────────────────────────────────────────────────

compile({
  src:   'guide.md',
  dest:  'help.html',
  title: 'AOP Mapper – User Guide',
  navLinks: `
    <a href="./">Back to AOP Mapper</a>
    <a href="./mcp.html">AI assistants</a>
  `,
});

compile({
  src:   'mcp.md',
  dest:  'mcp.html',
  title: 'AOP Mapper – MCP / AI Assistants',
  navLinks: `
    <a href="./">Back to AOP Mapper</a>
    <a href="./help.html">User guide</a>
  `,
  footerExtra: ' · MCP endpoint: <code>https://mcp.aop.adma.ai/mcp</code>',
});
