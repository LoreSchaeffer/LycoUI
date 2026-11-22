import './FileUpload.scss';
import type {ChangeEvent, DragEvent, InputHTMLAttributes, KeyboardEvent} from 'react';
import React, {forwardRef, useCallback, useRef, useState} from 'react';
import clsx from 'clsx';
import type {FullVariant} from '../../types/types';
import {dispatchDropChange, isDropChange, selectDroppedFiles, selectPickedFiles, type FileUploadSource} from './file-selection';

/**
 * Props for the FileUpload component.
 */
export interface FileUploadProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    /** The semantic color variant of the dropzone. */
    variant?: FullVariant;
    /** Callback fired when files are dropped or selected. */
    onDropFiles?: (files: File[], source: FileUploadSource) => void;
    /** Callback fired when the drag state changes. */
    onDragStateChange?: (isDragActive: boolean) => void;
    /** Children to render inside the dropzone container. */
    children?: React.ReactNode;
}

/**
 * FileUpload component providing a drag-and-drop zone and click-to-select functionality.
 */
export const FileUpload = forwardRef<HTMLInputElement, FileUploadProps>(
    (
        {
            className,
            variant = 'primary',
            onDropFiles,
            onDragStateChange,
            children,
            disabled,
            multiple,
            accept,
            onChange,
            ...props
        },
        ref
    ) => {
        const innerRef = useRef<HTMLInputElement>(null);
        const [isDragActive, setIsDragActive] = useState(false);

        const mergedRef = useCallback((node: HTMLInputElement | null) => {
            (innerRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
        }, [ref]);

        const handleDragEnter = useCallback((e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            if (innerRef.current?.matches(':disabled')) return;
            setIsDragActive(true);
            onDragStateChange?.(true);
        }, [onDragStateChange]);

        const handleDragLeave = useCallback((e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            if (innerRef.current?.matches(':disabled')) return;
            // Prevent flickering when dragging over child elements
            if (e.currentTarget.contains(e.relatedTarget as Node)) {
                return;
            }
            setIsDragActive(false);
            onDragStateChange?.(false);
        }, [onDragStateChange]);

        const handleDragOver = useCallback((e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            if (innerRef.current?.matches(':disabled')) return;
            if (!isDragActive) {
                setIsDragActive(true);
                onDragStateChange?.(true);
            }
        }, [isDragActive, onDragStateChange]);

        const handleDrop = useCallback((e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault();
            e.stopPropagation();
            const input = innerRef.current;
            if (!input || input.matches(':disabled')) return;
            setIsDragActive(false);
            onDragStateChange?.(false);

            if (!e.dataTransfer?.files) return;
            const {files, source, inputSynced} = selectDroppedFiles(input, e.dataTransfer.files);
            if (files.length === 0) return;
            onDropFiles?.(files, source);
            if (inputSynced) dispatchDropChange(input);
        }, [onDropFiles, onDragStateChange]);

        const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
            if (e.currentTarget.matches(':disabled')) return;
            if (!isDropChange(e.nativeEvent)) {
                const {files, source} = selectPickedFiles(e.currentTarget);
                if (files.length > 0) onDropFiles?.(files, source);
            }
            onChange?.(e);
        }, [onChange, onDropFiles]);

        const handleKeyDown = useCallback((e: KeyboardEvent<HTMLLabelElement>) => {
            const input = innerRef.current;
            if (!input || input.matches(':disabled')) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                input.click();
            }
        }, []);

        return (
            <label
                className={clsx(
                    'fileupload',
                    isDragActive && 'is-drag-active',
                    disabled && 'is-disabled',
                    className
                )}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onKeyDown={handleKeyDown}
                tabIndex={disabled ? -1 : 0}
                style={{
                    '--fileupload-color-base': `var(--${variant}-500, var(--color-${variant}))`,
                } as React.CSSProperties}
            >
                <input
                    ref={mergedRef}
                    type="file"
                    className="fileupload-input"
                    disabled={disabled}
                    multiple={multiple}
                    accept={accept}
                    onChange={handleChange}
                    tabIndex={-1}
                    {...props}
                />
                {children}
            </label>
        );
    }
);
FileUpload.displayName = 'FileUpload';

