import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' để mở được từ thư mục tĩnh bất kỳ (Netlify, file server)
export default defineConfig({ base: './', plugins: [react()], test: { environment: 'node' } });
