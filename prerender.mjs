import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

// Render the public, signed-out landing view from the same components as the app.
// Deep links boot the router directly and never display the village over a form.
const vite = await createServer({
  cacheDir: 'node_modules/.vite-prerender',
  appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const [{ default: Village }, { default: Header }, { default: Footer }, { AuthProvider }, template, ...css] = await Promise.all([
    vite.ssrLoadModule('/src/village/Village.jsx'),
    vite.ssrLoadModule('/src/components/SiteHeader.jsx'),
    vite.ssrLoadModule('/src/components/FestivalFooter.jsx'),
    vite.ssrLoadModule('/src/context/AuthContext.jsx'),
    readFile('dist/index.html', 'utf8'),
    ...['tokens', 'layout', 'village', 'story'].map(name => readFile(`src/styles/${name}.css`, 'utf8')),
  ]);
  const landing = renderToStaticMarkup(
    h(MemoryRouter, null, h(AuthProvider, null,
      h('div', { id: 'preflight', className: 'app-shell' },
        h(Header, { staticView: true }),
        h('main', { id: 'main' }, h(Village, { staticView: true })),
        h(Footer),
      ),
    )),
  );
  // Only the poster for the current time of day should load, so a script picks it (`poster` is set in index.html),
  // and the preload tag React adds for the daytime one goes.
  const day = ' src="/village/poster.webp"', still = /<img class="village-poster"[^>]*>/;
  if (!still.exec(landing)?.[0].includes(day)) throw new Error('The village poster is missing from the landing view.');
  const page = landing.replace(/<link rel="preload"[^>]*poster\.webp[^>]*>/, '').replace(still, tag => tag.replace(day, '') + '<script>document.currentScript.previousElementSibling.src=poster</script>');
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('Run the full build to regenerate the Vite HTML entry before prerendering.');
  }
  const initialStyles = '<style>html.deep-link #preflight{display:none}html{background:#14508f}body{margin:0;color:#fff}' + css.join('') + '</style>';
  const output = template
    .replace('</head>', initialStyles + '<script>if(!["/","/about"].includes(location.pathname))document.documentElement.classList.add("deep-link")</script></head>')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="\/assets\/[^"]+"[^>]*>/, tag =>
      tag.replace('rel="stylesheet"', 'rel="stylesheet" media="print" onload="this.media=\'all\'"') +
      '<script>if(!["/","/about"].includes(location.pathname))document.currentScript.previousElementSibling.media="all"</script>')
    .replace('<div id="root"></div>', '<div id="root">' + page + '</div>');
  if (!output.includes('id="preflight"')) throw new Error('Landing markup missing from the production HTML');
  await Promise.all([
    writeFile('dist/app.html', template),
    writeFile('dist/app.html.gz', gzipSync(template)),
    writeFile('dist/index.html', output),
    writeFile('dist/index.html.gz', gzipSync(output)),
  ]);
  console.log('Rendered the village landing view and destination links into dist/index.html.');
} finally {
  await vite.close();
}
