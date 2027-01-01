import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base allows deployments under a repository subdirectory.
export default defineConfig({
  base: './',
  plugins: [react()],
});
