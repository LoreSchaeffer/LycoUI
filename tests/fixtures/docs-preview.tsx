import React from 'react';
import {createRoot} from 'react-dom/client';
import '@loreschaeffer/lyco-ui/style.css';
import ModalDoc from '../../packages/docs/src/pages/components/Modal/ModalDoc';
import NotificationDoc from '../../packages/docs/src/pages/components/Notification/NotificationDoc';
import TabsDoc from '../../packages/docs/src/pages/components/Tabs/TabsDoc';

const examples = {modal: ModalDoc, notification: NotificationDoc, tabs: TabsDoc};
const component = new URLSearchParams(location.search).get('component');
const DocsPage = component === 'notification' || component === 'tabs' ? examples[component] : ModalDoc;
createRoot(document.getElementById('root')!).render(<DocsPage/>);
