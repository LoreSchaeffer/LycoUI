import {useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import '@loreschaeffer/lyco-ui/style.css';
import {
  AlertDialog, AlertDialogAction, AlertDialogBody, AlertDialogCancel, AlertDialogContent, AlertDialogTitle,
  AlertDialogTrigger, Button, Modal,
} from '@loreschaeffer/lyco-ui';

function DialogFixture() {
  const childRef = useRef<HTMLButtonElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const triggerChildRef = useRef<HTMLButtonElement>(null);
  const [triggerActions, setTriggerActions] = useState(0);
  const [triggerChildActions, setTriggerChildActions] = useState(0);
  const [matchedTriggerRefs, setMatchedTriggerRefs] = useState(false);
  const [submits, setSubmits] = useState(0);
  const [actions, setActions] = useState(0);
  const [childActions, setChildActions] = useState(0);
  const [matchedRefs, setMatchedRefs] = useState(false);
  const [closes, setCloses] = useState(0);
  const [updated, setUpdated] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [escapeRequests, setEscapeRequests] = useState(0);

  return <>
    <AlertDialog onOpenChange={(open) => { if (!open) setCloses((count) => count + 1); }}>
      <form onSubmit={(event) => { event.preventDefault(); setSubmits((count) => count + 1); }}>
        <AlertDialogTrigger asChild ref={triggerRef} onClick={(event) => {
          setTriggerActions((count) => count + 1);
          setMatchedTriggerRefs(triggerChildRef.current === event.currentTarget && triggerRef.current === event.currentTarget);
        }}>
          <Button ref={triggerChildRef} onClick={() => setTriggerChildActions((count) => count + 1)}>Open React alert</Button>
        </AlertDialogTrigger>
      </form>
      <AlertDialogContent>
        <AlertDialogTitle key={String(updated)} id={updated ? 'react-alert-title-updated' : 'react-alert-title'}>
          {updated ? 'Publish the revised update?' : 'Publish this update?'}
        </AlertDialogTitle>
        <AlertDialogBody key={`description-${updated}`}>
          {updated ? 'All subscribers will be notified.' : 'Subscribers will be notified.'}
        </AlertDialogBody>
        <AlertDialogAction asChild ref={actionRef} onClick={(event) => {
          setActions((count) => count + 1);
          setMatchedRefs(childRef.current === event.currentTarget && actionRef.current === event.currentTarget);
        }}>
          <Button ref={childRef} onClick={() => setChildActions((count) => count + 1)}>Publish update</Button>
        </AlertDialogAction>
        <AlertDialogCancel asChild><Button>Cancel update</Button></AlertDialogCancel>
        <button type="button" onClick={() => setUpdated(true)}>Revise update</button>
      </AlertDialogContent>
    </AlertDialog>
    <output data-testid="trigger-result">{[triggerActions, triggerChildActions, matchedTriggerRefs, submits].join(',')}</output>
    <output data-testid="alert-result">{[actions, childActions, closes, matchedRefs].join(',')}</output>
    <button type="button" onClick={() => setModalOpen(true)}>Open React modal</button>
    <Modal isOpen={modalOpen} onClose={() => setEscapeRequests((count) => count + 1)}>
      <Modal.Title>Controlled modal</Modal.Title>
      <button type="button" onClick={() => setModalOpen(false)}>Close React modal</button>
    </Modal>
    <output data-testid="escape-requests">{escapeRequests}</output>
  </>;
}

const host = document.body.appendChild(document.createElement('div'));
createRoot(host).render(<DialogFixture/>);
