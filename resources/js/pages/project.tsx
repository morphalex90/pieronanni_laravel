import { Link } from '@inertiajs/react'
import Markdown from 'react-markdown'
import Icon from '@/components/icon'
import ImageSlider from '@/components/image-slider'
import { Meta, PERSON_ID, SELF_COMPANY_NAME } from '@/components/meta'
import { NewTabNotice } from '@/components/new-tab-notice'
import { Layout } from '@/layouts/layout'
import { trackEvent } from '@/lib/analytics'
import { APP_URL } from '@/lib/config'
import { home, projects } from '@/routes'
import { show } from '@/routes/projects'
import type { ProjectType } from '@/types'

import '../../css/_project.scss'

type ProjectLink = Pick<ProjectType, 'title' | 'slug'>

export default function Project({
    project,
    isIndexable,
    previousProject,
    nextProject,
}: {
    project: ProjectType
    isIndexable: boolean
    previousProject: ProjectLink | null
    nextProject: ProjectLink | null
}) {
    const url = show(project).url
    const technologyNames = project.technologies.map((technology) => technology.name)
    const company = project.job?.company
    const companyName = company?.name
    const projectId = APP_URL + url + '#project'
    const year = project.published_at.substring(0, 4)
    const title = `${project.title}: ${technologyNames.length > 0 ? technologyNames.slice(0, 2).join(' & ') : 'web'} project`
    const description = project.description_cv
        ? `${project.title}, built by Piero Nanni: ${project.description_cv}`
        : `${project.title}, a web project built by Piero Nanni.`

    return (
        <Layout className="page-project">
            <Meta
                url={url}
                title={title}
                description={description.length > 160 ? description.substring(0, 157).trimEnd() + '...' : description}
                image={project.media?.[0]?.thumbnail_url}
                noIndex={!isIndexable}
                mainEntity={{ '@id': projectId }}
                breadcrumbs={[
                    { name: 'Home', url: home().url },
                    { name: 'Projects', url: projects().url },
                    { name: project.title, url },
                ]}
                entities={[
                    {
                        '@type': 'CreativeWork',
                        '@id': projectId,
                        name: project.title,
                        url: APP_URL + url,
                        isPartOf: { '@id': APP_URL + projects().url + '#webpage' },
                        ...(project.description_cv ? { abstract: project.description_cv } : {}),
                        dateCreated: project.published_at,
                        creator: { '@id': PERSON_ID },
                        ...(company && company.name !== SELF_COMPANY_NAME
                            ? { sourceOrganization: { '@type': 'Organization', name: company.name, url: company.url } }
                            : {}),
                        keywords: technologyNames,
                        ...(project.media?.[0] ? { image: project.media[0].thumbnail_url } : {}),
                        ...(project.url ? { sameAs: project.url } : {}),
                        ...(project.github ? { subjectOf: { '@type': 'SoftwareSourceCode', codeRepository: project.github } } : {}),
                    },
                ]}
            />

            <article className="project-page">
                <nav aria-label="Breadcrumb" className="project-page__breadcrumb">
                    <ol>
                        <li>
                            <Link href={projects().url}>Projects</Link>
                        </li>
                        <li aria-current="page">{project.title}</li>
                    </ol>
                </nav>

                <h1>{project.title}</h1>

                <p className="project-page__meta">
                    {companyName ? `${companyName}, ` : ''}
                    {year}
                </p>

                {project.technologies.length > 0 && (
                    <ul className="project-page__tech" aria-label="Technologies">
                        {project.technologies.map((technology) => (
                            <li key={technology.id}>
                                <span aria-hidden="true">
                                    <Icon name={technology.key} size={20} />
                                </span>
                                <span>{technology.name}</span>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="d-flex --reverse">
                    <div className="project-page__content">
                        <Markdown>{project.description}</Markdown>

                        <div className="project-page__actions">
                            {project.url && (
                                <a
                                    href={project.url}
                                    className="button"
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => trackEvent('Project Visit Site', { project: project.slug })}
                                >
                                    Visit site
                                    <NewTabNotice />
                                </a>
                            )}
                            {project.github && (
                                <a
                                    href={project.github}
                                    className="button"
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => trackEvent('Project GitHub', { project: project.slug })}
                                >
                                    GitHub
                                    <NewTabNotice />
                                </a>
                            )}
                        </div>
                    </div>

                    {project.media && project.media.length > 0 && (
                        <div className="project-page__images">
                            <ImageSlider images={project.media} alt={project.title} trackingId={project.slug} />
                        </div>
                    )}
                </div>

                {(previousProject || nextProject) && (
                    <nav aria-label="More projects" className="project-page__pager">
                        {previousProject && (
                            <Link
                                href={show(previousProject).url}
                                rel="prev"
                                className="project-page__pager-link --prev"
                                onClick={() => trackEvent('Project Pager', { direction: 'prev', project: project.slug })}
                            >
                                <span className="project-page__pager-label">
                                    <span aria-hidden="true">← </span>Previous project
                                </span>
                                <span className="project-page__pager-title">{previousProject.title}</span>
                            </Link>
                        )}
                        {nextProject && (
                            <Link
                                href={show(nextProject).url}
                                rel="next"
                                className="project-page__pager-link --next"
                                onClick={() => trackEvent('Project Pager', { direction: 'next', project: project.slug })}
                            >
                                <span className="project-page__pager-label">
                                    Next project<span aria-hidden="true"> →</span>
                                </span>
                                <span className="project-page__pager-title">{nextProject.title}</span>
                            </Link>
                        )}
                    </nav>
                )}
            </article>
        </Layout>
    )
}
