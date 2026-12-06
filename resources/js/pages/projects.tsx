import { router, usePage } from '@inertiajs/react'
import { useMemo, useState } from 'react'
import Icon from '@/components/icon'
import { Meta } from '@/components/meta'
import { NewTabNotice } from '@/components/new-tab-notice'
import Project from '@/components/project'
import { Layout } from '@/layouts/layout'
import { trackEvent } from '@/lib/analytics'
import { APP_URL } from '@/lib/config'
import { home, projects } from '@/routes'
import { show as showProject } from '@/routes/projects'
import type { JobType, ProjectType, TechnologyType } from '@/types'

import '../../css/_projects.scss'
import '../../css/_technologies.scss'

const ALL_TECHNOLOGIES = '*'

/**
 * Groups longer than this show a "Show all" button instead of every card.
 */
const GROUP_PREVIEW_LIMIT = 8

const GROUP_MODES = [
    { value: 'company', label: 'By company' },
    { value: 'year', label: 'By year' },
    { value: 'all', label: 'Newest first' },
] as const

type GroupMode = (typeof GROUP_MODES)[number]['value']

type ProjectEntry = { project: ProjectType; job: JobType }

type ProjectGroup = { key: string; heading: string | null; companyUrl?: string; entries: ProjectEntry[] }

const byNewest = (a: ProjectEntry, b: ProjectEntry): number => (b.project.published_at ?? '').localeCompare(a.project.published_at ?? '')

/**
 * Reads the technology filter and grouping from the page URL (e.g. /projects?tech=laravel&group=year), so filtered
 * views can be shared and server-side rendering matches what the browser shows. Unknown values fall back to defaults.
 */
const readFilters = (url: string, technologies: TechnologyType[]): { technologyKey: string; groupMode: GroupMode } => {
    const params = new URLSearchParams(url.split('?')[1] ?? '')
    const technologyKey = params.get('tech') ?? ALL_TECHNOLOGIES
    const groupMode = params.get('group') ?? 'company'

    return {
        technologyKey: technologies.some((technology) => technology.key === technologyKey) ? technologyKey : ALL_TECHNOLOGIES,
        groupMode: GROUP_MODES.some((mode) => mode.value === groupMode) ? (groupMode as GroupMode) : 'company',
    }
}

const groupEntries = (entries: ProjectEntry[], groupMode: GroupMode, jobs: JobType[]): ProjectGroup[] => {
    if (groupMode === 'all') {
        return [{ key: 'all', heading: null, entries: [...entries].sort(byNewest) }]
    }

    if (groupMode === 'year') {
        const years = new Map<string, ProjectEntry[]>()

        const newestFirst = [...entries].sort(byNewest)

        newestFirst.forEach((entry) => {
            const year = entry.project.published_at?.substring(0, 4) ?? 'Undated'
            years.set(year, [...(years.get(year) ?? []), entry])
        })

        return [...years].map(([year, yearEntries]) => ({ key: `year-${year}`, heading: year, entries: yearEntries }))
    }

    return jobs
        .map((job) => ({
            key: `job-${job.id}`,
            heading: job.company.name,
            companyUrl: job.company.url,
            entries: entries.filter((entry) => entry.job.id === job.id),
        }))
        .filter((group) => group.entries.length > 0)
}

export default function Projects({ technologies, allJobs }: { technologies: TechnologyType[]; allJobs: JobType[] }) {
    const { url } = usePage()
    const { technologyKey, groupMode } = readFilters(url, technologies)
    const [expandedGroups, setExpandedGroups] = useState<string[]>([])

    const allEntries = useMemo(() => allJobs.flatMap((job) => job.projects.map((project) => ({ project, job }))), [allJobs])

    const projectCounts = useMemo(() => {
        const counts = new Map<string, number>([[ALL_TECHNOLOGIES, allEntries.length]])

        allEntries.forEach(({ project }) =>
            project.technologies.forEach((technology) => counts.set(technology.key, (counts.get(technology.key) ?? 0) + 1)),
        )

        return counts
    }, [allEntries])

    const filteredEntries =
        technologyKey === ALL_TECHNOLOGIES
            ? allEntries
            : allEntries.filter(({ project }) => project.technologies.some((technology) => technology.key === technologyKey))

    const groups = groupEntries(filteredEntries, groupMode, allJobs)

    /**
     * Every project, newest first, regardless of the active filter: the structured data describes the canonical /projects page.
     */
    const projectListId = APP_URL + projects().url + '#projects'
    const projectList = useMemo(
        () => ({
            '@type': 'ItemList',
            '@id': projectListId,
            numberOfItems: allEntries.length,
            itemListElement: [...allEntries].sort(byNewest).map(({ project }, index) => {
                const projectUrl = APP_URL + showProject(project).url

                return {
                    '@type': 'ListItem',
                    position: index + 1,
                    item: { '@id': projectUrl + '#project', name: project.title, url: projectUrl },
                }
            }),
        }),
        [allEntries, projectListId],
    )

    const activeTechnology = technologies.find((technology) => technology.key === technologyKey)
    const resultSummary =
        technologyKey === ALL_TECHNOLOGIES
            ? `Showing all ${filteredEntries.length} projects`
            : `Showing ${filteredEntries.length} ${activeTechnology?.name} ${filteredEntries.length === 1 ? 'project' : 'projects'}`

    /**
     * Client-side visit: updates the URL and history entry without a server request, since every project is already
     * on the page. Defaults are left out so the plain /projects URL stays canonical.
     */
    const updateFilters = (next: { technologyKey?: string; groupMode?: GroupMode }) => {
        const tech = next.technologyKey ?? technologyKey
        const group = next.groupMode ?? groupMode

        router.replace({
            url: projects({
                query: {
                    tech: tech === ALL_TECHNOLOGIES ? undefined : tech,
                    group: group === 'company' ? undefined : group,
                },
            }).url,
            preserveScroll: true,
            preserveState: true,
        })
    }

    const toggleGroup = (key: string) => {
        trackEvent('Project Group Change', { group: key, action: expandedGroups.includes(key) ? 'collapse' : 'expand' })
        setExpandedGroups((current) => (current.includes(key) ? current.filter((groupKey) => groupKey !== key) : [...current, key]))
    }

    return (
        <Layout className="page-projects">
            <Meta
                url={projects().url}
                description="Browse 30+ web projects by Piero Nanni: Laravel e-commerce, React apps, WordPress and Drupal sites built across London and Bologna."
                title="Laravel, React & WordPress Projects"
                pageType="CollectionPage"
                mainEntity={{ '@id': projectListId }}
                entities={[projectList]}
                breadcrumbs={[
                    { name: 'Home', url: home().url },
                    { name: 'Projects', url: projects().url },
                ]}
            />

            <h1 className="text-center">Web development projects in Laravel, React and WordPress</h1>

            <div className="projects-toolbar">
                {technologies.length > 0 && (
                    <div className="technologies" role="group" aria-label="Filter by technology">
                        {technologies
                            .filter((technology) => (projectCounts.get(technology.key) ?? 0) > 0)
                            .map((technology) => (
                                <button
                                    key={technology.key}
                                    type="button"
                                    className={'technologies__single' + (technologyKey === technology.key ? ' is-active' : '')}
                                    onClick={() => {
                                        trackEvent('Project Filter', { tech: technology.key })
                                        updateFilters({ technologyKey: technology.key })
                                    }}
                                    aria-pressed={technologyKey === technology.key}
                                >
                                    {technology.key !== ALL_TECHNOLOGIES && (
                                        <span aria-hidden="true">
                                            <Icon name={technology.key} size={20} />
                                        </span>
                                    )}
                                    <span>{technology.name}</span>
                                    <span className="technologies__count">
                                        {projectCounts.get(technology.key) ?? 0}
                                        <span className="sr-only"> projects</span>
                                    </span>
                                </button>
                            ))}
                    </div>
                )}

                <label className="projects-toolbar__sort">
                    <span className="projects-toolbar__sort-label">
                        Sort<span className="sr-only"> projects</span>
                    </span>
                    <select
                        value={groupMode}
                        onChange={(event) => {
                            trackEvent('Project Group Change', { group: event.target.value })
                            updateFilters({ groupMode: event.target.value as GroupMode })
                        }}
                    >
                        {GROUP_MODES.map((mode) => (
                            <option key={mode.value} value={mode.value}>
                                {mode.label}
                            </option>
                        ))}
                    </select>
                </label>

                <p className="sr-only" aria-live="polite">
                    {resultSummary}
                </p>
            </div>

            {groups.map((group, groupIndex) => {
                const isCollapsible = group.heading !== null && group.entries.length > GROUP_PREVIEW_LIMIT
                const isExpanded = expandedGroups.includes(group.key)
                const visibleEntries = isCollapsible && !isExpanded ? group.entries.slice(0, GROUP_PREVIEW_LIMIT) : group.entries
                const gridId = `${group.key}-projects`

                return (
                    <section
                        key={group.key}
                        className="projects-section"
                        aria-labelledby={group.heading ? `${group.key}-heading` : undefined}
                        aria-label={group.heading ? undefined : 'All projects'}
                    >
                        {group.heading && (
                            <div className="projects-section__header">
                                <h2 id={`${group.key}-heading`} className="projects-section__heading">
                                    {group.heading} <span className="projects-section__count">({group.entries.length})</span>
                                </h2>
                                {group.companyUrl && (
                                    <a className="projects-section__link" href={group.companyUrl} target="_blank" rel="noreferrer">
                                        Visit site
                                        <span className="sr-only"> of {group.heading}</span>
                                        <NewTabNotice />
                                    </a>
                                )}
                            </div>
                        )}

                        <div className="projects-grid" id={gridId}>
                            {visibleEntries.map(({ project, job }, index) => (
                                <Project
                                    key={project.id}
                                    project={project}
                                    companyName={job.company.name}
                                    delay={Math.min(index, 8) / 12}
                                    isAboveFold={groupIndex === 0 && index < 2}
                                />
                            ))}
                        </div>

                        {isCollapsible && (
                            <button
                                type="button"
                                className="projects-section__toggle"
                                aria-expanded={isExpanded}
                                aria-controls={gridId}
                                onClick={() => toggleGroup(group.key)}
                            >
                                {isExpanded ? 'Show fewer' : `Show all ${group.entries.length} projects`}
                                <span className="sr-only"> from {group.heading}</span>
                            </button>
                        )}
                    </section>
                )
            })}

            {filteredEntries.length === 0 && <p className="text-center">No projects use this technology yet.</p>}
        </Layout>
    )
}
