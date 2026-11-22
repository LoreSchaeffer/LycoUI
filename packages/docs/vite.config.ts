import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
import {previewAssetsPlugin} from './preview-assets-plugin.ts';

export default defineConfig({
    plugins: [react(), previewAssetsPlugin(resolve(import.meta.dirname, '../core/dist'))],
    build: {
        outDir: 'dist',
        emptyOutDir: true
    }
});
