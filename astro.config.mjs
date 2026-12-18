// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  // El sitio sigue siendo estatico; el adapter solo convierte en funcion serverless las rutas con
  // `prerender = false` (hoy unicamente src/pages/api/contact.ts).
  adapter: vercel(),
  vite: {
    plugins: [tailwindcss()]
  }
});
