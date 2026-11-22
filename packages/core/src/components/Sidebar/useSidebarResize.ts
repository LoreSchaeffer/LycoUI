import {useLayoutEffect, useRef, useState} from 'react';
import {bindSidebarResize} from './SidebarResizeController';

interface ResizeOptions {
  initialWidth: number;
  minWidth: number;
  maxWidth: number;
  enabled: boolean;
}

export function useSidebarResize({initialWidth, minWidth, maxWidth, enabled}: ResizeOptions) {
  const [width, setWidth] = useState(initialWidth);
  const [isResizing, setIsResizing] = useState(false);
  const widthRef = useRef(width);
  const handle = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = handle.current;
    if (!enabled || !element?.parentElement) return;
    const binding = bindSidebarResize(element, element.parentElement, {
      initialWidth: widthRef.current,
      minWidth,
      maxWidth,
      onChange: next => {
        widthRef.current = next;
        setWidth(next);
      },
      onResizeState: setIsResizing,
    });
    return () => binding.destroy();
  }, [enabled, minWidth, maxWidth]);

  return {handle, width, minWidth, maxWidth, isResizing};
}
