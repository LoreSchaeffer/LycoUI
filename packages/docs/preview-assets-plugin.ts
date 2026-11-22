import {createReadStream, existsSync, readFileSync, readdirSync} from 'node:fs';
import {extname, join} from 'node:path';
import type {Plugin} from 'vite';
import {previewAssetDirectory} from './src/components/html-preview-document.ts';

const mimeTypes: Record<string, string> = {
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
};

/** Keep the published module graph and CSS font paths intact for the HTML preview. */
export function previewAssetsPlugin(dist: string): Plugin {
    const requirePackage = () => {
        const missing = ['index.es.js', 'vanilla.es.js', 'lyco-ui.css'].filter(file => !existsSync(join(dist, file)));
        if (missing.length) {
            throw new Error(`Lyco UI package assets are missing (${missing.join(', ')}). Run npm run build -w @loreschaeffer/lyco-ui from the workspace before starting or building the docs.`);
        }
    };
    return {
        name: 'lyco-ui-preview-package-assets',
        buildStart: requirePackage,
        configureServer(server) {
            requirePackage();
            const prefix = `${server.config.base}${previewAssetDirectory}/`;
            server.middlewares.use((request, response, next) => {
                const path = request.url?.split('?')[0];
                if (!path?.startsWith(prefix)) return next();
                const file = path.slice(prefix.length);
                const contentType = mimeTypes[extname(file)];
                const safePath = file.split('/').every(part => /^[\w.-]+$/.test(part) && part !== '.' && part !== '..');
                if (!contentType || !safePath || !existsSync(join(dist, file))) {
                    response.statusCode = 404;
                    response.end();
                    return;
                }
                response.setHeader('Content-Type', contentType);
                response.setHeader('Cache-Control', 'no-cache');
                const stream = createReadStream(join(dist, file));
                stream.on('error', () => { response.statusCode = 404; response.end(); });
                stream.pipe(response);
            });
        },
        generateBundle() {
            for (const relativePath of readdirSync(dist, {recursive: true, encoding: 'utf8'})) {
                if (!mimeTypes[extname(relativePath)] || relativePath === 'index.es.js') continue;
                this.emitFile({
                    type: 'asset',
                    fileName: `${previewAssetDirectory}/${relativePath.replaceAll('\\', '/')}`,
                    source: readFileSync(join(dist, relativePath)),
                });
            }
        },
    };
}
