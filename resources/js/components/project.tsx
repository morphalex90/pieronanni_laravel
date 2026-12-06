import { Link } from '@inertiajs/react'
import { m } from 'framer-motion'
import { useEffect, useRef } from 'react'

import placeholder from '@/../img/placeholder.svg'
import Icon from '@/components/icon'
import { trackEvent } from '@/lib/analytics'
import { showImagePlaceholder } from '@/lib/utils'
import { show } from '@/routes/projects'
import type { ProjectType } from '@/types'

/**
 * Plain-text summary of a project's markdown description: link text kept, bare URLs and formatting marks dropped.
 */
const toPlainSummary = (markdown: string | undefined): string =>
    (markdown ?? '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/https?:\/\/\S+/g, '')
        .replace(/[*_`#>]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()

interface ProjectProps {
    project: ProjectType
    companyName: string
    delay: number
    isAboveFold?: boolean
}

/**
 * A project card. The title link covers the whole card, so the card is one link with one accessible name; it goes
 * straight to the project page and is prefetched on hover so the visit feels instant.
 */
export default function Project({ project, companyName, delay, isAboveFold = false }: ProjectProps) {
    const image = project.media?.[0]
    const summary = toPlainSummary(project.description)
    const year = project.published_at?.substring(0, 4)
    const imageRef = useRef<HTMLImageElement>(null)

    // Server-rendered images can fail before React attaches onError, so check once after hydration too.
    useEffect(() => {
        const element = imageRef.current

        if (element && element.complete && element.naturalWidth === 0 && !element.src.endsWith(placeholder)) {
            element.src = placeholder
        }
    }, [])

    return (
        <m.article className="project-card" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3, delay }}>
            <div className="project-card__image">
                <span className="project-card__dots" aria-hidden="true" />
                <img
                    ref={imageRef}
                    src={image ? image.thumbnail_url : placeholder}
                    alt=""
                    width={333}
                    height={200}
                    loading={isAboveFold ? 'eager' : 'lazy'}
                    fetchPriority={isAboveFold ? 'high' : undefined}
                    onError={showImagePlaceholder}
                />
            </div>

            <div className="project-card__body">
                <h3 className="project-card__title">
                    <Link href={show(project).url} prefetch onClick={() => trackEvent('Project Card Click', { project: project.slug })}>
                        {project.title}
                    </Link>
                </h3>

                <p className="project-card__meta">
                    {year && <time dateTime={year}>{year}</time>}
                    {year && ' · '}
                    {companyName}
                </p>

                {summary && <p className="project-card__summary">{summary}</p>}

                {project.technologies?.length > 0 && (
                    <ul className="project-card__tech" aria-label="Technologies">
                        {project.technologies.map((technology) => (
                            <li key={technology.id}>
                                <span aria-hidden="true">
                                    <Icon name={technology.key} size={14} />
                                </span>
                                {technology.name}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </m.article>
    )
}
