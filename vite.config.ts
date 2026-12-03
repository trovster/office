import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  publicDir: 'public',
  server: {
    host: '127.0.0.1',
    allowedHosts: ['office.trovster.test', 'office-trovster.test'],
    port: 5188,
    strictPort: true,
    fs: { strict: true, allow: ['.'], deny: ['**/.env', '**/.env.*', '**/*.{crt,pem}', '**/.git/**', '**/data/**', '**/local-source/**', '**/.agents/**', '**/.codex/**', '**/.aws/**'] },
    watch: { ignored: ['**/data/**', '**/local-source/**', '**/.agents/**', '**/.codex/**'] },
  },
  preview: { host: '127.0.0.1', port: 5189, strictPort: true },
  build: { outDir: 'dist', emptyOutDir: true },
});
