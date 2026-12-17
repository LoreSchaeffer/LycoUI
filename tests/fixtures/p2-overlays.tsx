import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
    Accordion, AccordionItem, Modal, NotificationProvider, SnackbarProvider,
    Tabs, TabsList, TabTrigger, TabContent, Tooltip, Select, useNotification, useSnackbar,
} from '@loreschaeffer/lyco-ui';
import {initLycoUI, notification, snackbar} from '@loreschaeffer/lyco-ui/vanilla';
import '@loreschaeffer/lyco-ui/style.css';

const longText = 'unbroken'.repeat(37);
const vanillaTooltip = document.getElementById('tooltip-vanilla')!;
vanillaTooltip.dataset.lycoTooltip = longText;

const defaultVanillaToasts = () => {
    for (let index = 0; index < 5; index++) {
        notification.show({message: `HTML notification ${index} ${longText}`, duration: 60});
        snackbar.show({message: `HTML snackbar ${index} ${longText}`, duration: 60, closable: true});
    }
};

document.getElementById('show-vanilla-toasts')!.addEventListener('click', defaultVanillaToasts);
initLycoUI();

const options = Array.from({length: 20}, (_, index) => ({label: `Choice ${index}`, value: index}));

function Preview() {
    const [open, setOpen] = useState(false);
    const {showNotification} = useNotification();
    const {showSnackbar} = useSnackbar();
    return <>
        <p id="react-description">Original description</p>
        <Tooltip content={longText} position="right" offset={14}>
            <button type="button" id="tooltip-react" aria-describedby="react-description">React tooltip</button>
        </Tooltip>
        <Accordion>
            <AccordionItem title="Overview"><button type="button">Hidden action</button></AccordionItem>
        </Accordion>
        <Tabs defaultValue="first">
            <TabsList aria-label="Outer tabs">
                <TabTrigger value="first">Outer first</TabTrigger>
                <TabTrigger value="last">Outer last</TabTrigger>
            </TabsList>
            <TabContent value="first">
                <Tabs>
                    <TabsList aria-label="Inner tabs">
                        <TabTrigger value="first">Inner first</TabTrigger>
                        <TabTrigger value="last">Inner last</TabTrigger>
                    </TabsList>
                    <TabContent value="first">Nested first content</TabContent>
                    <TabContent value="last">Nested final content</TabContent>
                </Tabs>
            </TabContent>
            <TabContent value="last">Outer final content</TabContent>
        </Tabs>
        <button type="button" onClick={(event) => { event.currentTarget.focus(); setOpen(true); }}>Open overlay modal</button>
        <Modal isOpen={open} onClose={() => setOpen(false)} scrollable aria-label="Overlay modal">
            <Modal.Header onClose={() => setOpen(false)}><Modal.Title>Overlay modal</Modal.Title></Modal.Header>
            <Modal.Body>
                <Select aria-label="Dialog choices" options={options}/>
                {Array.from({length: 22}, (_, index) => <p key={index}>Modal paragraph {index}</p>)}
            </Modal.Body>
            <Modal.Footer><button type="button" onClick={() => setOpen(false)}>Dismiss overlay modal</button></Modal.Footer>
        </Modal>
        <button type="button" onClick={() => {
            for (let index = 0; index < 5; index++) {
                showNotification({message: `React notification ${index} ${longText}`, duration: 60});
                showSnackbar({message: `React snackbar ${index} ${longText}`, duration: 60, closable: true});
            }
        }}>Show React toasts</button>
    </>;
}

createRoot(document.getElementById('root')!).render(<SnackbarProvider><NotificationProvider><Preview/></NotificationProvider></SnackbarProvider>);
