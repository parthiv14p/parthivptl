import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PROJECTS, whatsapp } from './src/js/projects-data.js';

/**
 * Makes one page for every project: work/<slug>/index.html. Runs each time Vite starts or builds (vite.config.js).
 * The words come from projects-data.js, the picture is the same scene as on the card in index.html.
 */
const SITE = 'https://parthivptl.vercel.app';
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function sceneOf(html, id) {
  const card = html.indexOf(`data-case="${id}"`);
  const start = html.indexOf('<div class="case-scene', card);
  let depth = 0;
  const tag = /<(\/?)div\b[^>]*>/g;
  tag.lastIndex = start;
  for (let m = tag.exec(html); m; m = tag.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (!depth) return { tone: html.slice(card, start).match(/data-tone="(\w+)"/)[1], art: html.slice(start, tag.lastIndex) };
  }
  throw new Error(`No scene for ${id}`);
}

const page = (p, next, { tone, art }) => {
  const url = `${SITE}/work/${p.slug}/`;
  const title = `${p.title}: ${p.kind} | Parthiv Patel`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CreativeWork', name: p.title, description: p.line, url, keywords: p.stack.join(', '), creator: { '@type': 'Person', name: 'Parthiv Patel', url: `${SITE}/` } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Parthiv Patel', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: p.title, item: url }] },
    ],
  };
  const chat = whatsapp(`Hi Parthiv, I saw ${p.title} on your website. I need `);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safe(title)}</title>
  <meta name="description" content="${safe(`${p.line} ${p.problem}`)}">
  <meta name="theme-color" content="#0d0d0e">
  <link rel="canonical" href="${url}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${safe(title)}">
  <meta property="og:description" content="${safe(p.line)}">
  <meta property="og:image" content="${SITE}/og-cover.png">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
  <link rel="preload" as="font" type="font/woff2" crossorigin href="/src/assets/fonts/big-shoulders-display-latin-900-normal.woff2">
  <link rel="stylesheet" href="/src/styles/fonts.css">
  <link rel="stylesheet" href="/src/styles/tokens.css">
  <link rel="stylesheet" href="/src/styles/cases.css">
  <link rel="stylesheet" href="/src/styles/work.css">
</head>
<body>
  <a class="wk-jump" href="#story">Skip to the story</a>
  <main class="case wk" data-tone="${tone}" data-work="${p.id}">
    <header class="wk-top">
      <a href="/#work">&larr; All projects</a>
      <a class="wk-btn" href="${chat}" target="_blank" rel="noopener noreferrer">WhatsApp me</a>
    </header>
    <div class="wk-hero">
      <div class="wk-head">
        <p class="case-kind">${safe(p.kind)}</p>
        <h1${/\w{8}/.test(p.title) ? ' class="is-long"' : ''}>${safe(p.title)}</h1>
        <p class="wk-line">${safe(p.line)}</p>${p.link ? `
        <a class="wk-btn" href="${safe(p.link)}" target="_blank" rel="noopener noreferrer">Visit the website</a>` : ''}
      </div>
      ${art}
    </div>
    <div class="wk-story" id="story">
      <section>
        <h2>The problem</h2>
        <p>${safe(p.problem)}</p>
      </section>
      <section>
        <h2>What ${p.id === 'kaviq' ? 'we make' : /clinic|knowledge/.test(p.id) ? 'it does' : 'I built'}</h2>
        <ul>${p.built.map((b) => `<li>${safe(b)}</li>`).join('')}</ul>
      </section>
      <section>
        <h2>Why like this</h2>
        <p>${safe(p.why)}</p>
      </section>
      <dl class="wk-facts">
        <div><dt>Status</dt><dd>${safe(p.status)}</dd></div>
        <div><dt>Made with</dt><dd>${safe(p.stack.join(', '))}</dd></div>
      </dl>
    </div>
    <section class="wk-ask">
      <h2>Need something <em>like this?</em></h2>
      <div><a class="wk-btn" href="${chat}" target="_blank" rel="noopener noreferrer">WhatsApp me</a><a class="wk-btn is-line" href="/#contact">Write a letter</a></div>
    </section>
    <a class="wk-next" href="/work/${next.slug}/"><span>Next project</span><b>${safe(next.title)} <i aria-hidden="true">&rarr;</i></b></a>
  </main>
  <script type="module" src="/src/work.js"></script>
</body>
</html>
`;
};

export function makeWorkPages() {
  const html = readFileSync('index.html', 'utf8');
  return Object.fromEntries(PROJECTS.map((p, i) => {
    const file = `work/${p.slug}/index.html`;
    mkdirSync(`work/${p.slug}`, { recursive: true });
    writeFileSync(file, page(p, PROJECTS[(i + 1) % PROJECTS.length], sceneOf(html, p.id)));
    return [`work-${p.slug}`, file];
  }));
}
