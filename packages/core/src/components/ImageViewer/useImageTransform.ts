import {useLayoutEffect, useRef, useState} from 'react';
import {initialTransform, type ZoomAction} from './gallery-model';
import {ImageTransformController} from './image-transform';

export function useImageTransform(open: boolean) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const controllerRef = useRef<ImageTransformController>(undefined);
    const [transform, setTransform] = useState(initialTransform);
    const [dragging, setDragging] = useState(false);
    useLayoutEffect(() => {
        if (!open || !wrapperRef.current) return;
        const controller = new ImageTransformController(wrapperRef.current, (value, isDragging) => {
            setTransform(value);
            setDragging(isDragging);
        });
        controllerRef.current = controller;
        setTransform(initialTransform);
        setDragging(false);
        return () => {
            controller.destroy();
            controllerRef.current = undefined;
        };
    }, [open]);

    return {
        wrapperRef,
        value: transform,
        dragging,
        reset: () => controllerRef.current?.reset(),
        zoom: (action: ZoomAction) => controllerRef.current?.zoom(action),
    };
}
