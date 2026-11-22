import './ProgressBar.scss';
import React, {forwardRef, memo} from 'react';
import clsx from 'clsx';
import type {FullVariant, SizeVariant} from '../../types/types';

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
        const percent = Math.max(0, Math.min(100, (Number(value) / Number(max)) * 100));

        return (
            <div
                className={clsx(
                    'progress',
                    `progress-${variant}`,
                    `progress-${size}`,
                    className
                )}
                role="progressbar"
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={max}
                ref={ref}
                style={style}
                {...props}
            >
                <div
                    className="progress-bar"
                    style={{transform: `scaleX(${percent / 100})`}}
                />
            </div>
        );
    }
));
ProgressBar.displayName = 'ProgressBar';






