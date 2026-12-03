import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { d1DevPlugin } from './src/lib/dev-server-api.js';

const useLocalD1 = process.env.LOCAL_D1 === '1';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  vite: {
    plugins: useLocalD1 ? [d1DevPlugin()] : [],
    server: useLocalD1
      ? undefined
      : {
          proxy: {
            '/api': {
              target: 'https://untata.reheart.fun',
              changeOrigin: true,
              secure: true,
            },
          },
        },
  },
});
