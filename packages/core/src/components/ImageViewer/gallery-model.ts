export function clampGalleryIndex(index: number, length: number): number {
    return length <= 0 ? 0 : Math.max(0, Math.min(index, length - 1));
}

export function nextGalleryIndex(index: number, length: number, direction: 1 | -1, loop = true): number {
    if (length <= 1) return 0;
    const next = index + direction;
    return loop ? (next + length) % length : clampGalleryIndex(next, length);
}

export function galleryImageAlt(alt: string | undefined, index: number): string {
    return alt ?? `Image ${index + 1}`;
}

export function galleryThumbnailName(alt: string | undefined, index: number): string {
    return alt ? `View ${alt}` : `View image ${index + 1}`;
}

export const zoomControls = [
    {action: 'out', label: 'Zoom out', text: '−'},
    {action: 'reset', label: 'Reset zoom', text: 'Reset'},
    {action: 'in', label: 'Zoom in', text: '+'},
] as const;

export type ZoomAction = typeof zoomControls[number]['action'];
export type ImageTransform = {scale: number; x: number; y: number};
export const initialTransform: ImageTransform = {scale: 1, x: 0, y: 0};

export function clampTransform(transform: ImageTransform, image: HTMLElement): ImageTransform {
    const frame = image.parentElement;
    const picture = image.querySelector('img') ?? image;
    const scale = Math.max(0.5, Math.min(transform.scale, 4));
    const maxX = frame && scale > 1 ? Math.max(0, (picture.offsetWidth * scale - frame.clientWidth) / 2) : 0;
    const maxY = frame && scale > 1 ? Math.max(0, (picture.offsetHeight * scale - frame.clientHeight) / 2) : 0;
    return {scale, x: Math.max(-maxX, Math.min(maxX, transform.x)), y: Math.max(-maxY, Math.min(maxY, transform.y))};
}

export function zoomTransform(transform: ImageTransform, action: ZoomAction, image: HTMLElement, increment = 0.25): ImageTransform {
    if (action === 'reset') return initialTransform;
    const scale = Math.round((transform.scale + (action === 'in' ? increment : -increment)) * 100) / 100;
    return clampTransform({...transform, scale}, image);
}

export function canZoom(transform: ImageTransform, action: ZoomAction): boolean {
    if (action === 'in') return transform.scale < 4;
    if (action === 'out') return transform.scale > 0.5;
    return transform.scale !== 1 || transform.x !== 0 || transform.y !== 0;
}

export function imageTransformStyle({scale, x, y}: ImageTransform): string {
    return `translate(${x}px, ${y}px) scale(${scale})`;
}
