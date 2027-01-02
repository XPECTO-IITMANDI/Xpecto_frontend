import { readFile, readdir, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

/** Puts the smallest possible .br and .gz next to a file. serve.mjs sends the one that a browser understands. */
const [br, gz] = [brotliCompress, gzip].map(promisify);
async function squeeze(file) {
  const content = await readFile(file);
  const [small, older] = await Promise.all([br(content, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: content.length } }), gz(content, { level: 9 })]);
  await Promise.all([writeFile(`${file}.br`, small), writeFile(`${file}.gz`, older)]);
}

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
        h(Footer, { staticView: true }),
      ),
    )),
  );
  // Only the poster for the current time of day should load, so a script picks it (`poster` is set in index.html),
  // and the preload tags React adds for pictures go: the poster is the one to come first, and the rest are found in
  // the page anyway.
  const day = ' src="/village/poster.webp"', still = /<img class="village-poster"[^>]*>/;
  if (!still.exec(landing)?.[0].includes(day)) throw new Error('The village poster is missing from the landing view.');
  const page = landing.replace(/<link rel="preload" as="image"[^>]*>/g, '').replace(still, tag => tag.replace(day, '') + '<script>document.currentScript.previousElementSibling.src=poster</script>');
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('Run the full build to regenerate the Vite HTML entry before prerendering.');
  }
  const initialStyles = '<style>html.deep-link #preflight{display:none}html{background:#14508f}body{margin:0;color:#fff}' + css.join('') + '</style>';
  const output = template
    .replace('</head>', initialStyles + '<script>if(!["/","/about"].includes(location.pathname))document.documentElement.classList.add("deep-link")</script></head>')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="\/assets\/[^"]+"[^>]*>/, tag =>
      tag.replace('rel="stylesheet"', 'rel="stylesheet" fetchpriority="high" media="print" onload="this.media=\'all\'"') +
      '<script>if(!["/","/about"].includes(location.pathname))document.currentScript.previousElementSibling.media="all"</script>')
    .replace('<div id="root"></div>', '<div id="root">' + page + '</div>');
  if (!output.includes('id="preflight"')) throw new Error('Landing markup missing from the production HTML');
  await Promise.all([
    writeFile('dist/app.html', template),
    writeFile('dist/index.html', output),
  ]);
  // Code, pages and the other files made of text. Pictures and the island's files are packed already.
  const text = /\.(js|css|svg|json|xml|txt)$/, code = (await readdir('dist', { recursive: true })).filter(name => text.test(name) && !name.startsWith('fonts')).map(name => `dist/${name}`);
  await Promise.all(['dist/app.html', 'dist/index.html', ...code].map(squeeze));
  console.log('Rendered the village landing view and destination links into dist/index.html.');
} finally {
  await vite.close();
}
