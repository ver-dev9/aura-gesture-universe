import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: { manualChunks: { three: ['three'], mediapipe: ['@mediapipe/tasks-vision'] } },
    },
  },
  optimizeDeps: { exclude: ['@mediapipe/tasks-vision'] },
});
