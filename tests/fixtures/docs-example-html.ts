import {readFileSync} from 'node:fs';

export function readDocsExampleHtml(example: string): string {
    const source = readFileSync(new URL(`../../packages/docs/src/pages/components/${example}.tsx`, import.meta.url), 'utf8');
    const html = source.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
    if (html === undefined) throw new Error(`${example} is missing its Vanilla HTML snippet`);
    return html;
}
