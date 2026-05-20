import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages 部署时使用相对路径
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
  server: {
    port: 3000,
    open: true,
  },
});
