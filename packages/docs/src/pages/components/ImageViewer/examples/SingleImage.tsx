import React, {useState} from 'react';
import {Button, ImageViewer} from '@loreschaeffer/lyco-ui';

export const title = 'Single Image';
export const description = 'Open an image and use Zoom in, Zoom out or Reset zoom with a pointer or keyboard. Drag the image while zoomed to pan.';
export const order = 1;

export const vanillaHtml = `
<button class="btn btn-primary" data-lyco-toggle="modal" data-lyco-target="#my-viewer-single">
  View Image
</button>

<div class="modal image-viewer" id="my-viewer-single" data-lyco-image-viewer="true" style="display: none;">
  <div class="image-viewer-container" data-lyco-dismiss="modal">
    <button class="image-viewer-close" aria-label="Close" data-lyco-dismiss="modal">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>

    <div class="image-viewer-image-wrapper">
      <img src="https://picsum.photos/seed/lyco1/800/600" alt="Random placeholder" class="image-viewer-image" />
    </div>
  </div>
</div>
`;

export default function SingleImageExample() {
    const [isOpen, setIsOpen] = useState(false);

    const images = [
        {
            id: '1',
            url: 'https://picsum.photos/seed/lyco1/800/600',
            alt: 'Random placeholder'
        }
    ];

    return (
        <div>
            <Button variant="primary" onClick={() => setIsOpen(true)}>
                View Image
            </Button>

            <ImageViewer
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                images={images}
            />
        </div>
    );
}
