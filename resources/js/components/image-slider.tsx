import { useEffect, useId, useRef, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import { showImagePlaceholder } from '@/lib/utils'
import type { ImageType } from '@/types'

import '../../css/_image-slider.scss'

/**
 * Screenshot carousel following the WAI-ARIA APG pattern: no autoplay, labelled prev/next buttons that control the
 * slide track, and a polite live region so screen readers hear which slide is now showing. The viewport takes the
 * height of the current slide, so screenshots of different heights don't leave empty space under the shorter ones.
 */
export default function ImageSlider({ images, alt, trackingId }: { images: ImageType[]; alt: string; trackingId?: string }) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const trackId = useId()
    const slideRefs = useRef<(HTMLDivElement | null)[]>([])
    const [viewportHeight, setViewportHeight] = useState<number>()
    const hasMultipleImages = images.length > 1

    // Observed rather than measured once: lazy images only get their real height when they finish loading. Until then
    // the slide is 0px tall, so the previous height is kept instead of collapsing the viewport.
    useEffect(() => {
        const slide = slideRefs.current[currentIndex]

        if (!slide || !hasMultipleImages) {
            return
        }

        const observer = new ResizeObserver(() => {
            if (slide.offsetHeight > 0) {
                setViewportHeight(slide.offsetHeight)
            }
        })
        observer.observe(slide)

        return () => observer.disconnect()
    }, [currentIndex, hasMultipleImages])

    const goTo = (index: number, direction: 'prev' | 'next') => {
        trackEvent('Image Slider', { direction, ...(trackingId ? { project: trackingId } : {}) })
        setCurrentIndex((index + images.length) % images.length)
    }

    return (
        <div className="image-slider" role="region" aria-roledescription="carousel" aria-label={`${alt} screenshots`}>
            <div className="image-slider__stage">
                <div className="image-slider__viewport" style={{ height: viewportHeight }}>
                    <div id={trackId} className="image-slider__track" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
                        {images.map((image, index) => (
                            <div
                                key={image.id}
                                ref={(element) => {
                                    slideRefs.current[index] = element
                                }}
                                className="image-slider__slide"
                                role="group"
                                aria-roledescription="slide"
                                aria-label={`${index + 1} of ${images.length}`}
                                aria-hidden={index !== currentIndex}
                            >
                                <img
                                    src={image.url}
                                    alt={`${alt} screenshot ${index + 1}`}
                                    loading={index === 0 ? 'eager' : 'lazy'}
                                    onError={showImagePlaceholder}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {hasMultipleImages && (
                    <>
                        <button
                            type="button"
                            className="image-slider__arrow image-slider__arrow--prev"
                            onClick={() => goTo(currentIndex - 1, 'prev')}
                            aria-controls={trackId}
                            aria-label="Previous screenshot"
                        >
                            <span aria-hidden="true">&#8249;</span>
                        </button>
                        <button
                            type="button"
                            className="image-slider__arrow image-slider__arrow--next"
                            onClick={() => goTo(currentIndex + 1, 'next')}
                            aria-controls={trackId}
                            aria-label="Next screenshot"
                        >
                            <span aria-hidden="true">&#8250;</span>
                        </button>
                    </>
                )}
            </div>

            {hasMultipleImages && (
                <p className="image-slider__status" aria-live="polite" aria-atomic="true">
                    <span aria-hidden="true">
                        {currentIndex + 1} / {images.length}
                    </span>
                    <span className="sr-only">
                        Screenshot {currentIndex + 1} of {images.length}
                    </span>
                </p>
            )}
        </div>
    )
}
