import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';
import { DOOR_SIGN_ENABLED } from './src/lib/features.mjs';

export default defineConfig({
  site: 'https://togblocks.com',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: {
    host: '0.0.0.0',
    port: 5003,
    allowedHosts: ['deeptrendlab.com', 'togblocks.com', 'www.togblocks.com'],
  },
  security: {
    checkOrigin: false,
  },
  integrations: [
    sitemap({
      // Only public marketing pages — keep account, checkout and admin out of the index (FIX-08).
      filter: (page) =>
        !/\/(admin|account|cart|checkout|login|orders|review|api|builder-3d)(\/|$)/.test(new URL(page).pathname) &&
        (DOOR_SIGN_ENABLED || !page.includes('/products/door-sign')),
    }),
  ],
});
