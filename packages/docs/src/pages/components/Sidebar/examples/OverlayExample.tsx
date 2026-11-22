import {Button, Sidebar} from '@loreschaeffer/lyco-ui';
import React, {useId, useRef, useState} from 'react';

export const title = 'Overlay Mode';
export const description = <p>Use <code>variant="overlay"</code> with <code>isOpen</code> for a mobile drawer. In HTML, use <code>data-lyco-toggle="sidebar"</code> with the sidebar's ID in <code>data-lyco-target</code>. The drawer creates its backdrop, keeps focus inside while open, and dismisses on Escape or a backdrop click.</p>;
export const order = 5;

export const vanillaHtml = `
<button class="btn btn-primary" type="button" data-lyco-toggle="sidebar"
        data-lyco-target="#my-sidebar" aria-controls="my-sidebar" aria-expanded="false">
    Open Drawer
</button>

<aside id="my-sidebar" class="sidebar sidebar-overlay" role="dialog"
       aria-labelledby="my-sidebar-title" aria-hidden="true" tabindex="-1" inert>
  <div class="sidebar-header">
    <strong id="my-sidebar-title">Mobile Menu</strong>
    <button type="button" class="btn btn-ghost" data-lyco-dismiss="sidebar">Close drawer</button>
  </div>
  <div class="sidebar-content">
    <ul class="sidebar-nav">
      <li class="sidebar-item">
        <a class="sidebar-link is-active" href="#">
          <span class="sidebar-icon">H</span>
          <span class="sidebar-label">Home</span>
        </a>
      </li>
    </ul>
  </div>
</aside>
`;

export default function OverlayExample() {
    const [isOpen, setIsOpen] = useState(false);
    const drawerId = useId();
    const opener = useRef<HTMLButtonElement>(null);

    return (
        <div style={{padding: '1rem', border: '1px solid var(--color-border-base)', borderRadius: 'var(--radius-lg)'}}>
            <Button ref={opener} type="button" aria-controls={drawerId} aria-expanded={isOpen} onClick={() => setIsOpen(true)}>
                Open Drawer
            </Button>

            {/* The overlay sidebar is position: fixed by default and will slide in from the screen edge */}
            <Sidebar
                variant="overlay"
                id={drawerId}
                aria-labelledby={`${drawerId}-title`}
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                returnFocusRef={opener}
            >
                <Sidebar.Header>
                    <strong id={`${drawerId}-title`}>Mobile Menu</strong>
                    <Button ghost type="button" onClick={() => setIsOpen(false)}>Close drawer</Button>
                </Sidebar.Header>
                <Sidebar.Content>
                    <Sidebar.Nav>
                        <Sidebar.Item>
                            <Sidebar.Link href="#" active>
                                Home
                            </Sidebar.Link>
                        </Sidebar.Item>
                        <Sidebar.Item>
                            <Sidebar.Link href="#">
                                Profile
                            </Sidebar.Link>
                        </Sidebar.Item>
                    </Sidebar.Nav>
                </Sidebar.Content>
            </Sidebar>
        </div>
    );
}
