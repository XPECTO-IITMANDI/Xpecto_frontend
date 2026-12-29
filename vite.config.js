import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Changes with any file of the island. They only fit each other, so a browser must never mix old and new ones. */
function island() {
  const folder = new URL('./public/village/world/', import.meta.url), hash = createHash('md5');
  for (const file of readdirSync(folder).sort()) hash.update(file).update(readFileSync(new URL(file, folder)));
  return hash.digest('hex').slice(0, 10);
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // xfwd tells the backend who is really asking, which it needs for rate limits and to spot other websites.
  const target = { target: env.VITE_PROXY_TARGET || 'http://localhost:3000', changeOrigin: true, xfwd: true };
  return {
  plugins: [react(), tailwindcss()],
  define: { __ISLAND__: JSON.stringify(island()) },
  optimizeDeps: { include: ['motion/react'] },
  // Same-origin API in dev: the browser talks to the Vite server, which forwards to the backend.
  // This keeps the login cookie first-party, so it is always sent (no localhost vs 127.0.0.1 problems).
  server: { proxy: { '/api': target, '/uploads': target } },
  preview: { proxy: { '/api': target, '/uploads': target } },
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/, priority: 3 },
            { name: 'motion', test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/, priority: 2 },
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 2 },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  };
});
