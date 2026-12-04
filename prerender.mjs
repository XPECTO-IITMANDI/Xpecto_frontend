import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

// Render the public, signed-out landing view from the same components as the app.
// Deep links boot the router directly and never display the galaxy over a form.
const vite = await createServer({
  cacheDir: 'node_modules/.vite-prerender',
  appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const [{ default: Galaxy }, { default: Navigation }, { default: Footer }, { AuthProvider }, css, template] = await Promise.all([
    vite.ssrLoadModule('/src/galaxy/Galaxy.jsx'),
    vite.ssrLoadModule('/src/components/GlitchNav.jsx'),
    vite.ssrLoadModule('/src/components/FestivalFooter.jsx'),
    vite.ssrLoadModule('/src/context/AuthContext.jsx'),
    readFile('src/styles/galaxy.css', 'utf8'),
    readFile('dist/index.html', 'utf8'),
  ]);
  const landing = renderToStaticMarkup(
    h(MemoryRouter, null, h(AuthProvider, null,
      h('div', { id: 'bd-preflight', className: 'app-shell galaxy-shell' },
        h(Navigation, { staticView: true }),
        h('main', { id: 'main' }, h(Galaxy, { staticView: true })),
        h(Footer),
      ),
    )),
  );
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('Run the full build to regenerate the Vite HTML entry before prerendering.');
  }
  const initialStyles = '<style>html.bd-deep-link #bd-preflight{display:none}body{margin:0;background:#090912}' + css + '</style>';
  const output = template
    .replace('</head>', initialStyles + '<script>if(!["/","/about"].includes(location.pathname))document.documentElement.classList.add("bd-deep-link")</script></head>')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="\/assets\/[^"]+"[^>]*>/, tag =>
      tag.replace('rel="stylesheet"', 'rel="stylesheet" media="print" onload="this.media=\'all\'"') +
      '<script>if(!["/","/about"].includes(location.pathname))document.currentScript.previousElementSibling.media="all"</script>')
    .replace('<div id="root"></div>', '<div id="root">' + landing + '</div>');
  if (!output.includes('id="bd-preflight"')) throw new Error('Landing markup missing from the production HTML');
  await Promise.all([
    writeFile('dist/app.html', template),
    writeFile('dist/app.html.gz', gzipSync(template)),
    writeFile('dist/index.html', output),
    writeFile('dist/index.html.gz', gzipSync(output)),
  ]);
  console.log('Rendered the galaxy landing view and destination links into dist/index.html.');
} finally {
  await vite.close();
}
