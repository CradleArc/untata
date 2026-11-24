import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { d1DevPlugin } from './src/lib/dev-server-api.js';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  vite: {
    plugins: [d1DevPlugin()],
  },
});
