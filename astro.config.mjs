import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';

// https://astro.new/config
export default defineConfig({
  site: 'https://hnerylnug.com',
  integrations: [mdx(), react()],
});
