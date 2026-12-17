import {useLayoutEffect, useRef, useState} from 'react';
import {CarouselTrack, notifyCarouselChange} from './carousel-track';

interface CarouselScrollOptions {
    count: number;
    infinite: boolean;
    onSlideChange?: (index: number) => void;
}

export function useCarouselScroll({count, infinite, onSlideChange}: CarouselScrollOptions) {
    const trackRef = useRef<HTMLDivElement>(null);
    const controller = useRef<CarouselTrack>(undefined);
    const index = useRef(0);
    const listener = useRef(onSlideChange);
    const [activeIndex, setActiveIndex] = useState(0);
    useLayoutEffect(() => {
        listener.current = onSlideChange;
    }, [onSlideChange]);

    useLayoutEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const root = track.parentElement;
        const connection = new CarouselTrack(track, count, infinite, next => {
            index.current = next;
            setActiveIndex(next);
            if (root) notifyCarouselChange(root, next);
            listener.current?.(next);
        }, index.current);
        controller.current = connection;
        return () => {
            connection.destroy();
            controller.current = undefined;
        };
    }, [count, infinite]);

    return {
        trackRef,
        activeIndex,
        goTo: (next: number) => controller.current?.goTo(next),
        move: (direction: 1 | -1) => controller.current?.move(direction)
    };
}
