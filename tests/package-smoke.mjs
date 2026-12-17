import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const repository = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this check with npm run test:package');

const temporaryRoot = realpathSync(tmpdir());
const consumer = realpathSync(mkdtempSync(join(temporaryRoot, 'lyco-package-smoke-')));
if (dirname(consumer) !== temporaryRoot) throw new Error('Consumer directory must be directly inside the temporary directory');

const runNpm = (args, cwd) => execFileSync(process.execPath, [npm, ...args], {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
const packOptions = ['pack', '--json', '--ignore-scripts', '--pack-destination', consumer];

try {
    const packageArchives = JSON.parse(runNpm([...packOptions, '--workspace', '@loreschaeffer/lyco-ui'], repository));

    // Pack the workspace's installed dependencies so a clean consumer can install offline.
    const runtimeDependencies = ['clsx', 'react', 'react-dom', 'scheduler'].map((name) => {
        const directory = require.resolve.paths(name)?.map((root) => join(root, name))
            .find((entry) => existsSync(join(entry, 'package.json')));
        if (!directory) throw new Error(`Install the workspace dependencies before testing ${name}`);
        return directory;
    });
    const dependencyArchives = JSON.parse(runNpm([...packOptions, ...runtimeDependencies], repository));
    const dependencies = Object.fromEntries([...packageArchives, ...dependencyArchives].map(({name, filename}) => [name, `file:${filename}`]));
    writeFileSync(join(consumer, 'package.json'), JSON.stringify({name: 'lyco-package-consumer', private: true, dependencies}));
    runNpm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock'], consumer);

    const check = `
        import assert from 'node:assert/strict';
        import {readFileSync} from 'node:fs';
        import {createRequire} from 'node:module';
        import {createElement} from 'react';
        import {renderToStaticMarkup} from 'react-dom/server';

        const require = createRequire(import.meta.url);
        function verify(mode, core, vanilla) {
            assert.match(renderToStaticMarkup(createElement(core.Button, {type: 'button'}, 'Package consumer')), /<button[^>]*>Package consumer<\\/button>/);
            assert.match(renderToStaticMarkup(createElement(core.ColorPicker)), /<input[^>]*type="color"/);
            for (const Picker of [core.DatePicker, core.TimePicker, core.DateTimePicker]) {
                assert.match(renderToStaticMarkup(createElement(Picker)), /<input[^>]*type="text"/);
            }
            assert.equal(typeof vanilla.initLycoUI, 'function');
            assert.equal(typeof vanilla.destroyLycoUI, 'function');
            console.log(mode + ' package entries render without a browser');
        }

        const startEsm = performance.now();
        const esm = await import('@loreschaeffer/lyco-ui');
        console.log('Cold ESM import: ' + Math.round(performance.now() - startEsm) + ' ms');
        verify('ESM', esm, await import('@loreschaeffer/lyco-ui/vanilla'));
        const startCommonJs = performance.now();
        const commonJs = require('@loreschaeffer/lyco-ui');
        console.log('Cold CommonJS load: ' + Math.round(performance.now() - startCommonJs) + ' ms');
        verify('CommonJS', commonJs, require('@loreschaeffer/lyco-ui/vanilla'));
        const css = require.resolve('@loreschaeffer/lyco-ui/style.css');
        assert.equal(css, require.resolve('@loreschaeffer/lyco-ui/lyco-ui.css'));
        assert.match(readFileSync(css, 'utf8'), /\\.btn\\b/);
    `;
    execFileSync(process.execPath, ['--input-type=module', '-e', check], {cwd: consumer, stdio: 'inherit'});
} finally {
    rmSync(consumer, {recursive: true, force: true});
}
