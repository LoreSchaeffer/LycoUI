import type {CSSProperties} from 'react';
import {Button, Tooltip} from '@loreschaeffer/lyco-ui';

export const title = 'Tooltip Examples & Directions';
export const description = <p>Tooltips try the preferred side of their trigger and adjust when space is limited.</p>;
export const order = 1;

export const vanillaHtml = `
<div class="grid-container">
  <div class="d-flex flex-wrap gap-3 justify-content-center py-8" style="max-inline-size:24rem;margin-inline:auto">
    <button type="button" class="btn btn-primary" data-lyco-tooltip="Save document (⌘S)" data-lyco-tooltip-position="top">Save action</button>
    <button type="button" class="btn btn-secondary btn-outline" data-lyco-tooltip="View profile details" data-lyco-tooltip-position="left">Profile</button>
    <button type="button" class="btn btn-secondary btn-outline" data-lyco-tooltip="Manage account settings" data-lyco-tooltip-position="right">Settings</button>
    <button type="button" class="btn btn-danger" data-lyco-tooltip="This action cannot be undone" data-lyco-tooltip-position="bottom">Delete account</button>
  </div>
</div>
`;

const layoutStyle: CSSProperties = {maxInlineSize: '24rem', marginInline: 'auto'};

export default function DirectionExample() {
    return (
        <div className="grid-container">
            <div className="d-flex flex-wrap gap-3 justify-content-center py-8" style={layoutStyle}>
                <Tooltip content="Save document (⌘S)" position="top"><Button>Save action</Button></Tooltip>
                <Tooltip content="View profile details" position="left"><Button variant="secondary" outlined>Profile</Button></Tooltip>
                <Tooltip content="Manage account settings" position="right"><Button variant="secondary" outlined>Settings</Button></Tooltip>
                <Tooltip content="This action cannot be undone" position="bottom"><Button variant="danger">Delete account</Button></Tooltip>
            </div>
        </div>
    );
}
