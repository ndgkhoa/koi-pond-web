import { defineConfig, envField } from 'astro/config';
import { loadEnv } from 'vite';

const { SITE_URL } = loadEnv(process.env['NODE_ENV'] ?? 'production', process.cwd(), '');

export default defineConfig({
  site: SITE_URL || 'http://localhost:4321',
  output: 'static',
  build: {
    inlineStylesheets: 'always',
  },
  env: {
    schema: {
      PUBLIC_CF_WEB_ANALYTICS_TOKEN: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
    },
  },
});
