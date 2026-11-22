import {Sidebar} from '@loreschaeffer/lyco-ui';
import React from 'react';

export const title = 'Resizable Sidebar';
export const description = <p>Enable <code>resizable</code> in React or add a <code>data-lyco-sidebar-resizer</code> handle in HTML. Drag it with a mouse, pen, or touch. When focused, Left and Right adjust the width, and Home and End move to its limits.</p>;
export const order = 4;

export const vanillaHtml = `
<aside id="resizable-sidebar" class="sidebar sidebar-fixed" data-default-width="256"
       data-min-width="150" data-max-width="400" style="position: relative; height: 300px;">
  <div class="sidebar-content">
    <ul class="sidebar-nav">
      <li class="sidebar-item">
        <a class="sidebar-link is-active" href="#">
          <span class="sidebar-icon">R</span>
          <span class="sidebar-label">Resizable</span>
        </a>
      </li>
    </ul>
  </div>
  <div data-lyco-sidebar-resizer aria-label="Resize sidebar"></div>
</aside>
`;

export default function ResizableExample() {
    return (
        <div style={{height: '300px', display: 'flex', border: '1px solid var(--color-border-base)', borderRadius: 'var(--radius-lg)', overflow: 'hidden'}}>
            <Sidebar variant="fixed" resizable minWidth={150} maxWidth={400} style={{position: 'relative'}}>
                <Sidebar.Header>
                    <strong>Drag my right edge!</strong>
                </Sidebar.Header>
                <Sidebar.Content>
                    <Sidebar.Nav>
                        <Sidebar.Item>
                            <Sidebar.Link href="#" active>
                                Resizable
                            </Sidebar.Link>
                        </Sidebar.Item>
                        <Sidebar.Item>
                            <Sidebar.Link href="#">
                                Feature
                            </Sidebar.Link>
                        </Sidebar.Item>
                    </Sidebar.Nav>
                </Sidebar.Content>
            </Sidebar>
            <div style={{padding: '2rem', flex: 1, backgroundColor: 'var(--color-bg-root)'}}>
                <p>Drag the border between the sidebar and this content to resize.</p>
            </div>
        </div>
    );
}
