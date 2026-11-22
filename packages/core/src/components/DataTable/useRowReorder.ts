import {useCallback, useRef, useState} from 'react';
import type {DragEvent} from 'react';

export function useRowReorder(onReorder?: (sourceIndex: number, destinationIndex: number) => void) {
    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const dragged = useRef<number | null>(null);
    const onDragStart = useCallback((event: DragEvent<HTMLTableRowElement>, index: number) => {
        dragged.current = index;
        setDragIndex(index);
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
    }, []);
    const onDragOver = useCallback((event: DragEvent<HTMLTableRowElement>, index: number) => {
        if (dragged.current === null) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDragOverIndex(index);
    }, []);
    const reset = useCallback(() => {
        dragged.current = null;
        setDragIndex(null);
        setDragOverIndex(null);
    }, []);
    const onDrop = useCallback((event: DragEvent<HTMLTableRowElement>, destinationIndex: number) => {
        if (dragged.current === null) return;
        event.preventDefault();
        if (dragged.current !== destinationIndex) onReorder?.(dragged.current, destinationIndex);
        reset();
    }, [onReorder, reset]);
    return {dragIndex, dragOverIndex, onDragStart, onDragOver, onDragLeave: () => setDragOverIndex(null), onDrop, onDragEnd: reset};
}
