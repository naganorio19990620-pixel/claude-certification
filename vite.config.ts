import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages はリポジトリ名のサブパスで配信される
export default defineConfig({
  base: '/claude-certification/',
  plugins: [react()],
});
