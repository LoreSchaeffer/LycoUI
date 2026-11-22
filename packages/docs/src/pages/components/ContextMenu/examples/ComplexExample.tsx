import {ContextMenuProvider, useContextMenu} from '@loreschaeffer/lyco-ui';

export const title = 'Complex Nested Menu';
export const description = <p>Right-click inside the dashed box, or focus it and press Shift+F10, to open the menu.</p>;
export const order = 2;

export const vanillaHtml = `
<div class="interactive-zone" tabindex="0" data-lyco-toggle="context-menu" data-lyco-target="#context-menu-example">
  File actions
</div>
<template id="context-menu-example">
  <ul class="context-menu" role="menu">
    <li class="context-menu-item" role="menuitem" data-lyco-command="edit">Edit File</li>
    <li class="context-menu-item" role="menuitem" data-lyco-submenu="#context-share">Share...</li>
    <template id="context-share">
      <ul class="context-menu" role="menu">
        <li class="context-menu-item" role="menuitem" data-lyco-command="email">Via Email</li>
        <li class="context-menu-item" role="menuitem" data-lyco-command="copy-link">Copy Link</li>
      </ul>
    </template>
    <li class="context-menu-separator" role="separator"></li>
    <li class="context-menu-item context-menu-item-danger" role="menuitem" data-lyco-command="delete">Delete</li>
  </ul>
</template>
`;

function ContextBox() {
    const {showContextMenu} = useContextMenu();

    const handleContextMenu = (e: React.MouseEvent | React.KeyboardEvent) => {
        showContextMenu(e, [
            {id: 'edit', label: 'Edit File', onClick: () => console.log('Edit')},
            {id: 'dup', label: 'Duplicate'},
            {id: 'sep1', type: 'separator'},
            {
                id: 'share',
                label: 'Share...',
                submenu: [
                    {id: 'social', label: 'To Social'},
                    {id: 'email', label: 'Via Email'},
                    {
                        id: 'advanced',
                        label: 'Advanced Options',
                        submenu: [
                            {id: 'link', label: 'Copy Link'},
                            {id: 'embed', label: 'Embed Code'}
                        ]
                    }
                ]
            },
            {id: 'sep2', type: 'separator'},
            {id: 'delete', label: 'Delete', danger: true}
        ]);
    };

    return (
        <div
            onContextMenu={handleContextMenu}
            onKeyDown={handleContextMenu}
            aria-haspopup="menu"
            tabIndex={0}
            style={{
                width: '100%',
                height: '250px',
                border: '2px dashed var(--color-border-strong)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--color-bg-surface)',
                cursor: 'context-menu'
            }}
        >
            <p className="text-muted">Right-click or press Shift+F10 for file actions</p>
        </div>
    );
}

export default function ComplexExample() {
    return (
        <ContextMenuProvider>
            <ContextBox/>
        </ContextMenuProvider>
    );
}
