import React, {useEffect, useState} from 'react';
import {Modal} from '../Modal';
import {clampGalleryIndex, nextGalleryIndex} from './gallery-model';
import {ImageViewerRenderer, type GalleryImage} from './ImageViewerRenderer';
import {useImageTransform} from './useImageTransform';
import './ImageViewer.scss';

export interface ImageViewerImage extends GalleryImage {}

export interface ImageViewerProps {
    isOpen: boolean;
    images: ImageViewerImage[];
    initialIndex?: number;
    onClose: () => void;
    className?: string;
    id?: string;
    'aria-label'?: string;
}

export const ImageViewer = React.forwardRef<HTMLDialogElement, ImageViewerProps>(({
    isOpen, images, initialIndex = 0, onClose, className = '', id, 'aria-label': ariaLabel = 'Image viewer',
}, ref) => {
    const [index, setIndex] = useState(initialIndex);
    const open = isOpen && images.length > 0;
    const transform = useImageTransform(open);
    useEffect(() => {
        if (open) setIndex(clampGalleryIndex(initialIndex, images.length));
    }, [open, initialIndex, images.length]);

    if (!open) return null;
    const currentIndex = clampGalleryIndex(index, images.length);
    const select = (next: number) => {
        setIndex(next);
        transform.reset();
    };
    const navigate = (direction: 1 | -1) => select(nextGalleryIndex(currentIndex, images.length, direction, false));

    return <Modal isOpen={open} onClose={onClose} className={`image-viewer ${className}`} id={id} aria-label={ariaLabel} ref={ref}>
        <ImageViewerRenderer images={images} currentIndex={currentIndex} transform={transform.value} dragging={transform.dragging}
                             wrapperRef={transform.wrapperRef} onClose={onClose} onPrevious={() => navigate(-1)}
                             onNext={() => navigate(1)} onSelect={select} onZoom={transform.zoom}/>
    </Modal>;
});
ImageViewer.displayName = 'ImageViewer';
