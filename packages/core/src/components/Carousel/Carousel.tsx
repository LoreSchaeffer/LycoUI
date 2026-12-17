import React, {Children, useLayoutEffect} from 'react';
import clsx from 'clsx';
import './Carousel.scss';
import {CarouselControls} from './CarouselControls';
import {useCarouselScroll} from './useCarouselScroll';
import {canLoop, toLogicalIndex} from './carousel-model';
import {carouselKeyDirection} from './carousel-track';
import {applyInertFallback} from '../../interaction/inert-fallback';

/**
 * CarouselProps.
 */
export interface CarouselProps extends React.HTMLAttributes<HTMLDivElement> {
    /**
     * Whether to show Prev/Next arrows.
     * @default true
     */
    showArrows?: boolean;
    /**
     * Whether to show bottom pagination dots.
     * @default true
     */
    showDots?: boolean;
    /**
     * Space between slides.
     * @default 'var(--spacing-4)'
     */
    gap?: string;
    /**
     * Width of each slide. Defaults to 100%. Useful if you want multiple items visible.
     * @default '100%'
     */
    slideWidth?: string;
    /**
     * When true, the active slide is centered and adjacent slides peek from the edges.
     * @default false
     */
    centerMode?: boolean;
    /**
     * When true, scrolling wraps around infinitely.
     * @default false
     */
    infinite?: boolean;
    /** Called when controls or settled scrolling select a different slide. */
    onSlideChange?: (index: number) => void;
}

/**
 * Carousel component.
 */
export const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(({
                                                                             children,
                                                                             showArrows = true,
                                                                             showDots = true,
                                                                             gap = 'var(--spacing-4)',
                                                                             slideWidth = '100%',
                                                                             centerMode = false,
                                                                             infinite = false,
                                                                             className,
                                                                             style,
                                                                             onKeyDown,
                                                                             onSlideChange,
                                                                             tabIndex = 0,
                                                                             'aria-label': ariaLabel = 'Carousel',
                                                                             ...props
                                                                         }, ref) => {
    const childrenArray = Children.toArray(children);
    const count = childrenArray.length;
    const {trackRef, activeIndex, goTo, move} = useCarouselScroll({count, infinite, onSlideChange});
    useLayoutEffect(() => {
        const releases = Array.from(trackRef.current?.querySelectorAll<HTMLElement>(':scope > [inert]') ?? [], applyInertFallback);
        return () => releases.forEach(release => release());
    }, [trackRef, count, infinite]);

    const loop = canLoop(count, infinite);
    const domItems = loop ? [childrenArray[count - 1], ...childrenArray, childrenArray[0]] : childrenArray;

    return (
        <div
            ref={ref}
            className={clsx('carousel', {
                'carousel-center-mode': centerMode,
            }, className)}
            data-lyco-react
            role="region"
            aria-roledescription="carousel"
            aria-label={ariaLabel}
            tabIndex={tabIndex}
            onKeyDown={event => {
                onKeyDown?.(event);
                if (event.defaultPrevented) return;
                const direction = carouselKeyDirection(event.nativeEvent, event.currentTarget);
                if (direction === undefined) return;
                event.preventDefault();
                move(direction);
            }}
            style={{
                '--carousel-gap': gap,
                '--carousel-slide-width': slideWidth,
                ...style
            } as React.CSSProperties}
            {...props}
        >
            <div className="carousel-track" ref={trackRef}>
                {domItems.map((child, index) => {
                    const itemLogicIndex = toLogicalIndex(index, count, infinite);
                    const clone = loop && (index === 0 || index === count + 1);

                    return (
                        <div
                            className={clsx('carousel-slide', {
                                'is-active': activeIndex === itemLogicIndex
                            })}
                            key={clone ? `clone-${index === 0 ? 'prev' : 'next'}` : React.isValidElement(child) ? child.key : itemLogicIndex}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${itemLogicIndex + 1} of ${count}`}
                            data-lyco-carousel-clone={clone || undefined}
                            aria-hidden={clone || undefined}
                            inert={clone || undefined}
                        >
                            {child}
                        </div>
                    );
                })}
            </div>

            <CarouselControls count={count} index={activeIndex} infinite={infinite} showArrows={showArrows} showDots={showDots} onMove={move} onSelect={goTo}/>
        </div>
    );
});

Carousel.displayName = 'Carousel';


