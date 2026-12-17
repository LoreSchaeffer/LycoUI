import {canZoom, zoomControls, type ImageTransform, type ZoomAction} from './gallery-model';

export const ImageViewerClose = ({onClose}: {onClose: () => void}) => (
    <button type="button" className="image-viewer-close" onClick={onClose} aria-label="Close" data-lyco-dismiss="modal">×</button>
);

export function ImageViewerNavigation({direction, onClick, disabled}: {
    direction: 'prev' | 'next';
    onClick: () => void;
    disabled: boolean;
}) {
    return <button type="button" className={`image-viewer-nav image-viewer-nav-${direction}`}
                   onClick={() => { if (!disabled) onClick(); }}
                   aria-label={`${direction === 'prev' ? 'Previous' : 'Next'} image`}
                   aria-disabled={disabled} tabIndex={disabled ? -1 : 0}>
        {direction === 'prev' ? '‹' : '›'}
    </button>;
}

export function ImageViewerZoom({transform, onZoom}: {transform: ImageTransform; onZoom: (action: ZoomAction) => void}) {
    return <div className="image-viewer-zoom" role="group" aria-label="Image zoom">
        {zoomControls.map(({action, label, text}) => (
            <button key={action} type="button" aria-label={label} aria-disabled={!canZoom(transform, action)}
                    onClick={() => onZoom(action)}>{text}</button>
        ))}
    </div>;
}

