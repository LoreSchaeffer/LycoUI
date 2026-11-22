import {useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Sidebar} from '../../packages/core/src/components/Sidebar';

function SidebarFixture() {
    const [open, setOpen] = useState(false);
    const opener = useRef<HTMLButtonElement>(null);
    return <>
        <button type="button" ref={opener} aria-controls="react-sidebar" aria-expanded={open} onClick={() => setOpen(true)}>
            Open React drawer
        </button>
        <Sidebar variant="overlay" id="react-sidebar" aria-label="React navigation"
                 isOpen={open} onClose={() => setOpen(false)} returnFocusRef={opener}>
            <Sidebar.Header><button type="button" onClick={() => setOpen(false)}>Close React drawer</button></Sidebar.Header>
            <Sidebar.Content>
                {Array.from({length: 20}, (_, index) => <p key={index}><a href="#react-sidebar">React link {index + 1}</a></p>)}
            </Sidebar.Content>
        </Sidebar>
        <button type="button">After React drawer</button>
        <Sidebar id="react-mini-sidebar" isMini style={{position: 'relative', height: '14rem'}}>
            <Sidebar.Content><Sidebar.Nav><Sidebar.Dropdown title="React customers">
                <Sidebar.DropdownItem href="#react-sidebar">React active users</Sidebar.DropdownItem>
            </Sidebar.Dropdown></Sidebar.Nav></Sidebar.Content>
        </Sidebar>
        <Sidebar id="react-resizable-sidebar" resizable defaultWidth={250} minWidth={200} maxWidth={300}
                 style={{position: 'relative', height: '12rem'}}>
            <Sidebar.Content>React resizable sidebar</Sidebar.Content>
        </Sidebar>
    </>;
}

const host = document.body.appendChild(document.createElement('div'));
createRoot(host).render(<SidebarFixture/>);
