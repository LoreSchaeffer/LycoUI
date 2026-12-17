import './ProgressBar.scss';
import React, {forwardRef, memo} from 'react';
import clsx from 'clsx';
import type {FullVariant, SizeVariant} from '../../types/types';
import {normalizeProgress} from './progress-model';

/**
 * ProgressBarProps.
 */
export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
    /** The current progress value */
    value?: number;
    /** The maximum progress value */
    max?: number;
    /** Semantic color variant */
    variant?: FullVariant;
    /** Height size of the progress bar */
    size?: SizeVariant;
}

/**
 * ProgressBar component.
 */
export const ProgressBar = memo(forwardRef<HTMLDivElement, ProgressBarProps>(
    (
        {
            className,
            value = 0,
            max = 100,
            variant = 'primary',
            size = 'md',
            style,
            ...props
        },
        ref
    ) => {
        const progress = normalizeProgress(value, max);

        return (
            <div
                className={clsx(
                    'progress',
                    `progress-${variant}`,
                    `progress-${size}`,
                    className
                )}
                ref={ref}
                style={style}
                {...props}
                role="progressbar"
                aria-valuenow={progress.value}
                aria-valuemin={0}
                aria-valuemax={progress.max}
            >
                <div
                    className="progress-bar"
                    style={{transform: `scaleX(${progress.fraction})`}}
                />
            </div>
        );
    }
));
ProgressBar.displayName = 'ProgressBar';






