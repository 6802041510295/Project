import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  plugins: [tailwindcss()],
  base: './',
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        // Give now-protected videos a new URL so browsers fetch them under the new policy.
        assetFileNames: asset => asset.names.some(name => /\.(mp4|webm)$/.test(name))
          ? 'assets/lesson-[name]-[hash][extname]'
          : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
