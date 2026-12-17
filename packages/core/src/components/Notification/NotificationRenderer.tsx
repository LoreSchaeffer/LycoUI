import type React from 'react';
import {Notification} from './Notification';
import type {NotificationOptions} from './NotificationContext';
import type {NotificationPosition} from '../../types/types';
import {bindToastPause} from '../../interaction/toast-store';

export interface RenderableNotification extends NotificationOptions {
    id: string;
    isExiting: boolean;
    durationSec: number;
}

interface NotificationRendererProps {
    items: readonly RenderableNotification[];
    position: NotificationPosition;
    onClose(id: string): void;
    onPause(id: string, paused: boolean): void;
}

export function NotificationRenderer({items, position, onClose, onPause}: NotificationRendererProps): React.ReactElement {
    const ordered = position.startsWith('bottom') ? items : [...items].reverse();
    return <div className={`notification-stack notification-stack-${position}`} role="region" aria-label="Notifications">
        {ordered.map(item => <Notification key={item.id} id={item.id}
            ref={element => element ? bindToastPause(element, paused => onPause(item.id, paused)) : undefined}
            variant={item.variant} icon={item.icon} title={item.title} closable={item.closable ?? true}
            isFlat={item.isFlat} isExiting={item.isExiting} duration={item.durationSec}
            position={position} onClose={() => onClose(item.id)}>{item.description ?? item.message}</Notification>)}
    </div>;
}

