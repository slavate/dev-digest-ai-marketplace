import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // GitHub Pages serves the site from /dev-digest-ai-marketplace/
  plugins: [react()],
  build: {
    license: { fileName: 'licenses.md' }, // MIT asks to publish the licence of React with the code
    // The first versions with light-dark(). An older target would replace it and break the theme button.
    cssTarget: ['chrome123', 'firefox120', 'safari17.5'],
  },
});
