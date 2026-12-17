import React from 'react';
import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

export default function ImageViewerDoc() {
    return (
        <DocTemplate
            title="Image Viewer"
            description={<p>A component for displaying images with built-in zoom, pan, and full-screen capabilities. In HTML galleries, add <code>data-image-src</code> and optional <code>data-image-alt</code> on <code>.image-viewer-thumbnail</code> buttons; the bundle generates the zoom toolbar and accessible labels automatically.</p>}
            apiConfig={apiConfig}
            a11yNotes="Images must have meaningful alt text. Provides keyboard-accessible Zoom in, Zoom out, Reset zoom, Close, and Prev/Next buttons alongside wheel zoom and pointer pan bounded to the stage, while Escape closes the dialog and returns focus to the trigger."
            exampleModules={exampleModules}
            rawSources={rawSources}
        />
    );
}
