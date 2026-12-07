import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom', 'lucide-react', 'date-fns', 'canvas-confetti']
  },
  server: {
    port: 5170,
    host: true
  }
});
