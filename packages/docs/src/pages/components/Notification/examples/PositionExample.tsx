import React, {useState} from 'react';
import type {NotificationPosition} from '@loreschaeffer/lyco-ui';
import {Button, NotificationProvider, useNotification} from '@loreschaeffer/lyco-ui';

export const title = 'Position';
export const description = <p>Wrap your app in a <code>NotificationProvider</code> with a <code>position</code> prop to change the stack corner. Select a position below and fire a notification to see it in action.</p>;
export const order = 4;

export const vanillaHtml = `
<form id="notification-position-demo">
  <label for="notification-position">Position</label>
  <select id="notification-position" name="position">
    <option value="top-left">Top left</option>
    <option value="top-right">Top right</option>
    <option value="bottom-left">Bottom left</option>
    <option value="bottom-right" selected>Bottom right</option>
  </select>
  <button type="submit" class="btn btn-primary">Fire notification</button>
</form>
<script type="module">
  import {notification} from '@loreschaeffer/lyco-ui/vanilla';

  const form = document.getElementById('notification-position-demo');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const position = new FormData(form).get('position');
    notification.setPosition(position);
    notification.show({message: 'Notification shown at ' + position.replaceAll('-', ' ') + '.'});
  });
</script>
`;

function PositionButton({position}: { position: NotificationPosition }) {
    const {showNotification} = useNotification();
    const label = position.replace('-', ' ');

    return (
        <Button
            variant="primary"
            onClick={() => showNotification({
                description: `This notification appears at ${label}.`,
                title: label.charAt(0).toUpperCase() + label.slice(1),
                variant: 'primary',
            })}
        >
            Fire notification
        </Button>
    );
}

export default function PositionExample() {
    const [position, setPosition] = useState<NotificationPosition>('bottom-right');

    return (
        <div style={{display: 'flex', flexDirection: 'column', gap: '2rem', alignItems: 'flex-start'}}>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', width: '280px'}}>
                <Button variant={position === 'top-left' ? 'primary' : 'secondary'} outlined={position !== 'top-left'} onClick={() => setPosition('top-left')}>Top Left</Button>
                <Button variant={position === 'top-right' ? 'primary' : 'secondary'} outlined={position !== 'top-right'} onClick={() => setPosition('top-right')}>Top Right</Button>
                <Button variant={position === 'bottom-left' ? 'primary' : 'secondary'} outlined={position !== 'bottom-left'} onClick={() => setPosition('bottom-left')}>Bottom Left</Button>
                <Button variant={position === 'bottom-right' ? 'primary' : 'secondary'} outlined={position !== 'bottom-right'} onClick={() => setPosition('bottom-right')}>Bottom Right</Button>
            </div>
            <NotificationProvider position={position}>
                <PositionButton position={position}/>
            </NotificationProvider>
        </div>
    );
}
