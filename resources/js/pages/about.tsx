import { Link } from '@inertiajs/react'
import { m } from 'framer-motion'
import { useMemo } from 'react'
import Markdown from 'react-markdown'
import Icon from '@/components/icon'
import { Meta, SELF_COMPANY_NAME } from '@/components/meta'
import { NewTabNotice } from '@/components/new-tab-notice'
import { Layout } from '@/layouts/layout'
import { trackEvent } from '@/lib/analytics'
import '../../css/_about.scss'
import '../../css/_timeline.scss'
import { about, contact, home, projects as projectsPage } from '@/routes'
import { show as showProject } from '@/routes/projects'
import type { JobType, TechnologyType } from '@/types'

const PROJECTS_PREVIEW_LIMIT = 6

/**
 * Technology keys shown in the profile card's main stack, in display order.
 */
const MAIN_STACK_KEYS = ['laravel', 'react', 'wordpress', 'next.js', 'drupal']

/**
 * Dates arrive as "YYYY-MM-DD" and are parsed as UTC, so format them in UTC to avoid showing the previous month west of Greenwich.
 */
const formatMonth = (date: string): string => new Date(date).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', timeZone: 'UTC' })

const toMonthCount = (year: number, month: number): number => year * 12 + month

/**
 * Calendar months covered by the job, counting both the first and the last month (e.g. Jan 2024 - Dec 2026 is 3 yrs).
 * Current jobs have a null (or empty) end date and run up to today.
 */
const countJobMonths = (job: JobType, today: Date): number => {
    const start = toMonthCount(parseInt(job.started_at.substring(0, 4)), parseInt(job.started_at.substring(5, 7)))
    const end = job.ended_at
        ? toMonthCount(parseInt(job.ended_at.substring(0, 4)), parseInt(job.ended_at.substring(5, 7)))
        : toMonthCount(today.getFullYear(), today.getMonth() + 1)

    return end - start + 1
}

/**
 * "3 yrs 7 mos" for display, or "3 years 7 months" when spelled out for screen readers.
 */
const formatDuration = (totalMonths: number, spelledOut = false): string => {
    const years = Math.floor(totalMonths / 12)
    const months = totalMonths % 12
    const parts = []

    if (years > 0) {
        parts.push(`${years} ${spelledOut ? 'year' : 'yr'}${years === 1 ? '' : 's'}`)
    }

    if (months > 0 || years === 0) {
        parts.push(`${months} ${spelledOut ? 'month' : 'mo'}${months === 1 ? '' : 's'}`)
    }

    return parts.join(' ')
}

const uniqueTechnologies = (job: JobType): TechnologyType[] => {
    const technologies = new Map<number, TechnologyType>()

    job.projects?.forEach((project) => project.technologies?.forEach((technology) => technologies.set(technology.id, technology)))

    return [...technologies.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * The main stack technologies used in at least one project, in MAIN_STACK_KEYS order.
 */
const getMainStack = (jobs: JobType[]): TechnologyType[] => {
    const usedTechnologies = new Map<string, TechnologyType>()

    jobs.forEach((job) =>
        job.projects?.forEach((project) => project.technologies?.forEach((technology) => usedTechnologies.set(technology.key, technology))),
    )

    return MAIN_STACK_KEYS.flatMap((key) => usedTechnologies.get(key) ?? [])
}

interface ProfileCardProps {
    jobs: JobType[]
    today: Date
}

const ProfileCard = ({ jobs, today }: ProfileCardProps) => {
    const firstYear = jobs.reduce((earliest, job) => Math.min(earliest, parseInt(job.started_at.substring(0, 4))), today.getFullYear())
    const projectCount = jobs.reduce((total, job) => total + (job.projects?.length ?? 0), 0)
    const mainStack = getMainStack(jobs)

    const stats = [
        { value: `${today.getFullYear() - firstYear}+`, label: 'years coding' },
        { value: jobs.length, label: 'roles' },
        { value: `${projectCount}`, label: 'projects' },
    ]

    return (
        <aside className="about__profile" aria-label="Profile">
            <h2>Piero Nanni</h2>
            <p className="about__role">Full-stack developer · Laravel &amp; React</p>

            <ul className="about__links">
                <li>
                    <Icon name="location" size={16} /> London, UK
                </li>
                <li>
                    <Icon name="mail" size={16} />{' '}
                    <Link
                        href={contact().url}
                        title="Contact me"
                        onClick={() => trackEvent('Hire CTA Click', { page: 'about', position: 'profile' })}
                    >
                        piero.nanni@gmail.com
                    </Link>
                </li>
                <li>
                    <Icon name="github" size={16} />{' '}
                    <a
                        href="https://github.com/morphalex90"
                        target="_blank"
                        rel="me noreferrer"
                        title="GitHub"
                        onClick={() => trackEvent('Social Click', { network: 'github', position: 'about' })}
                    >
                        github.com/morphalex90
                        <NewTabNotice />
                    </a>
                </li>
                <li>
                    <Icon name="linkedin" size={16} />{' '}
                    <a
                        href="https://www.linkedin.com/in/piero-nanni-87407193"
                        target="_blank"
                        rel="me noopener noreferrer"
                        title="LinkedIn"
                        onClick={() => trackEvent('Social Click', { network: 'linkedin', position: 'about' })}
                    >
                        linkedin.com/in/piero-nanni
                        <NewTabNotice />
                    </a>
                </li>
            </ul>

            <dl className="about__stats">
                {stats.map((stat) => (
                    <div key={stat.label}>
                        <dt>{stat.label}</dt>
                        <dd>{stat.value}</dd>
                    </div>
                ))}
            </dl>

            {mainStack.length > 0 && (
                <div className="about__stack">
                    <h3>Main stack</h3>
                    <ul>
                        {mainStack.map((technology) => (
                            <li key={technology.id}>{technology.name}</li>
                        ))}
                    </ul>
                </div>
            )}
        </aside>
    )
}

interface TimelineItemProps {
    job: JobType
    today: Date
}

const TimelineItem = ({ job, today }: TimelineItemProps) => {
    const isCurrent = !job.ended_at
    const technologies = uniqueTechnologies(job)
    const projects = job.projects ?? []
    const previewProjects = projects.slice(0, PROJECTS_PREVIEW_LIMIT)
    const hiddenProjectCount = projects.length - previewProjects.length

    return (
        <li className={`timeline__item${isCurrent ? ' --current' : ''}`}>
            <div className="timeline__when">
                <span className="timeline__years" aria-hidden="true">
                    {job.started_at.substring(0, 4)} – {isCurrent ? 'Now' : job.ended_at?.substring(0, 4)}
                </span>
                <span className="timeline__range">
                    <time dateTime={job.started_at.substring(0, 7)}>{formatMonth(job.started_at)}</time> –{' '}
                    {isCurrent ? 'Present' : <time dateTime={job.ended_at?.substring(0, 7)}>{formatMonth(job.ended_at as string)}</time>}
                </span>
                <span className="timeline__duration">
                    <span aria-hidden="true">{formatDuration(countJobMonths(job, today))}</span>
                    <span className="sr-only">, {formatDuration(countJobMonths(job, today), true)}</span>
                </span>
            </div>

            <div className="timeline__card">
                <h3>
                    {job.title} {isCurrent && <span className="timeline__present">Present</span>}
                </h3>
                <p className="timeline__company">
                    <a href={job.company.url} target="_blank" rel="noreferrer">
                        {job.company.name}
                        <NewTabNotice />
                    </a>{' '}
                    · {job.location}
                </p>

                <div className="timeline__description">
                    <Markdown>{job.description}</Markdown>
                </div>

                {technologies.length > 0 && (
                    <div className="timeline__chips">
                        <h4>Stack</h4>
                        <ul>
                            {technologies.map((technology) => (
                                <li key={technology.id}>{technology.name}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {projects.length > 0 && (
                    <div className="timeline__chips --projects">
                        <h4>Projects</h4>
                        <ul>
                            {previewProjects.map((project) => (
                                <li key={project.id}>
                                    <Link href={showProject(project.slug).url}>{project.title}</Link>
                                </li>
                            ))}
                            {hiddenProjectCount > 0 && (
                                <li className="--more">
                                    <Link href={projectsPage().url}>
                                        +{hiddenProjectCount} more<span className="sr-only"> projects</span>
                                    </Link>
                                </li>
                            )}
                        </ul>
                    </div>
                )}
            </div>
        </li>
    )
}

/**
 * Structured data for the person's career: current employers as EmployeeRole on worksFor, past ones as OrganizationRole
 * on alumniOf (schema.org has no "worked for" property), and knowsAbout ranked by how many projects use each technology.
 * Freelance work is listed under the person's own name, so it is not an employer.
 */
const buildPersonCareer = (jobs: JobType[]): Record<string, unknown> => {
    const employerJobs = jobs.filter((job) => job.company.name !== SELF_COMPANY_NAME)
    const toRole = (job: JobType, type: 'EmployeeRole' | 'OrganizationRole', property: 'worksFor' | 'alumniOf') => ({
        '@type': type,
        roleName: job.title.trim(),
        startDate: job.started_at.substring(0, 10),
        ...(job.ended_at ? { endDate: job.ended_at.substring(0, 10) } : {}),
        [property]: { '@type': 'Organization', name: job.company.name, url: job.company.url },
    })

    const technologyCounts = new Map<string, number>()
    jobs.flatMap((job) => job.projects)
        .flatMap((project) => project.technologies)
        .forEach((technology) => technologyCounts.set(technology.name, (technologyCounts.get(technology.name) ?? 0) + 1))

    return {
        worksFor: employerJobs.filter((job) => !job.ended_at).map((job) => toRole(job, 'EmployeeRole', 'worksFor')),
        alumniOf: employerJobs.filter((job) => job.ended_at).map((job) => toRole(job, 'OrganizationRole', 'alumniOf')),
        ...(technologyCounts.size > 0 ? { knowsAbout: [...technologyCounts].sort((a, b) => b[1] - a[1]).map(([name]) => name) } : {}),
    }
}

export default function About({ jobs }: { jobs: JobType[] }) {
    const today = useMemo(() => new Date(), [])
    const personCareer = useMemo(() => buildPersonCareer(jobs), [jobs])

    return (
        <Layout className="about">
            <Meta
                url={about().url}
                description="Piero Nanni is a full-stack developer with over ten years of experience across London and Bologna, specialising in Laravel, React, WordPress and Drupal."
                title="About Me: Laravel & React Developer in London"
                pageType="ProfilePage"
                person={personCareer}
                breadcrumbs={[
                    { name: 'Home', url: home().url },
                    { name: 'About', url: about().url },
                ]}
            />

            <h1 className="text-center">About Piero Nanni, Laravel &amp; React developer in London</h1>

            <m.p className="about__intro" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3, delay: 0.1 }}>
                I have been building for the web since 2011: first websites and app back-ends for an indie games team in Bologna, then WordPress,
                Drupal and Magento sites at agencies in Bologna and London, and a Laravel &amp; React music streaming startup. Today I am a backend
                developer at CACI (formerly Cyber-Duck), working on large Laravel platforms such as Worcester Bosch.
            </m.p>

            <div className="about__layout">
                <m.div
                    className="about__sidebar"
                    initial={{ x: -30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                >
                    <ProfileCard jobs={jobs} today={today} />
                </m.div>

                <m.section
                    className="timeline"
                    aria-labelledby="timeline-heading"
                    initial={{ x: 30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                >
                    <h2 id="timeline-heading">Experience</h2>

                    <ol className="timeline__list">
                        {jobs.map((job) => (
                            <TimelineItem key={job.id} job={job} today={today} />
                        ))}
                    </ol>
                </m.section>
            </div>
        </Layout>
    )
}
