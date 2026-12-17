import {useRef} from 'react';
import type React from 'react';
import {ImageViewerClose, ImageViewerNavigation, ImageViewerZoom} from './ImageViewerControls';
import {galleryImageAlt, galleryThumbnailName, imageTransformStyle, type ImageTransform, type ZoomAction} from './gallery-model';

export interface GalleryImage {
    id: string | number;
    url: string;
    thumbnailUrl?: string;
    alt?: string;
}

interface Props {
    images: GalleryImage[];
    currentIndex: number;
    transform: ImageTransform;
    dragging: boolean;
    wrapperRef: React.Ref<HTMLDivElement>;
    onClose: () => void;
    onPrevious: () => void;
    onNext: () => void;
    onSelect: (index: number) => void;
    onZoom: (action: ZoomAction) => void;
}

export function ImageViewerRenderer({
    images, currentIndex, transform, dragging, wrapperRef, onClose, onPrevious, onNext, onSelect, onZoom,
}: Props) {
    const image = images[currentIndex];
    const pointerDownInsideMedia = useRef(false);
    const isBackdropTarget = (target: EventTarget | null, container: EventTarget | null) =>
        target === container || (target as Element | null)?.classList?.contains('image-viewer-stage') === true;
    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        pointerDownInsideMedia.current = !isBackdropTarget(event.target, event.currentTarget);
    };
    const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
        const wasInsideMedia = pointerDownInsideMedia.current;
        pointerDownInsideMedia.current = false;
        if (wasInsideMedia) return;
        if (isBackdropTarget(event.target, event.currentTarget)) onClose();
    };
    return <div className="image-viewer-container" data-lyco-react onPointerDown={handlePointerDown} onClick={handleBackdropClick}>
        <ImageViewerClose onClose={onClose}/>
        <ImageViewerZoom transform={transform} onZoom={onZoom}/>
        {images.length > 1 && <ImageViewerNavigation direction="prev" onClick={onPrevious} disabled={currentIndex === 0}/>}
        <div className="image-viewer-stage">
            <div ref={wrapperRef} className="image-viewer-image-wrapper"
                 data-zoomed={transform.scale > 1 || undefined} data-dragging={dragging || undefined}
                 style={{transform: imageTransformStyle(transform)}}>
                <img src={image.url} alt={galleryImageAlt(image.alt, currentIndex)} className="image-viewer-image" draggable={false}/>
            </div>
        </div>
        {images.length > 1 && <ImageViewerNavigation direction="next" onClick={onNext} disabled={currentIndex === images.length - 1}/>}
        {images.length > 1 && <div className="image-viewer-thumbnails">
            <div className="image-viewer-thumbnails-track">
                {images.map((item, index) => <button key={item.id} type="button"
                    className={`image-viewer-thumbnail ${index === currentIndex ? 'is-active' : ''}`}
                    onClick={() => onSelect(index)} aria-label={galleryThumbnailName(item.alt, index)}
                    aria-current={index === currentIndex ? 'true' : undefined}>
                    <img src={item.thumbnailUrl || item.url} alt="" draggable={false}/>
                </button>)}
            </div>
        </div>}
    </div>;
}

