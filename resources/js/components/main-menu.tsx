import '../../css/_main-menu.scss'
import Icon from '@/components/icon'
import { trackEvent } from '@/lib/analytics'
import { about, contact, cv, home, projects } from '@/routes'
import NavLink from './nav-link'

export default function MainMenu({ className = '', position }: { className?: string; position: string }) {
    return (
        <nav aria-label={position === 'header' ? 'Main' : 'Footer'} className={'main-menu ' + (position ? '--' + position : '') + (' ' + className)}>
            <ul id={position === 'header' ? 'main-menu' : ''}>
                {position === 'header' && (
                    <li className="has-icon">
                        <a
                            href="https://github.com/morphalex90"
                            title="GitHub"
                            target="_blank"
                            rel="me noopener noreferrer"
                            onClick={() => trackEvent('Social Click', { network: 'github', position })}
                        >
                            <Icon name="github-ring" size={28} />
                            <span className="sr-only">GitHub</span>
                        </a>
                    </li>
                )}
                <li>
                    <NavLink href={home().url} title="Home">
                        Home
                    </NavLink>
                </li>
                <li>
                    <NavLink href={about().url} title="About">
                        About
                    </NavLink>
                </li>
                <li>
                    <NavLink href={projects().url} title="Projects">
                        Projects
                    </NavLink>
                </li>
                <li>
                    <NavLink href={contact().url} title="Contact">
                        Contact
                    </NavLink>
                </li>
                <li>
                    <a href={cv().url} title="Piero Nanni - CV" onClick={() => trackEvent('CV Download', { position })}>
                        CV
                    </a>
                </li>

                {position === 'header' && (
                    <li className="has-icon">
                        <a
                            href="https://www.linkedin.com/in/piero-nanni-87407193"
                            title="LinkedIn"
                            target="_blank"
                            rel="me noopener noreferrer"
                            onClick={() => trackEvent('Social Click', { network: 'linkedin', position })}
                        >
                            <Icon name="linkedin-ring" size={28} />
                            <span className="sr-only">LinkedIn</span>
                        </a>
                    </li>
                )}
            </ul>
        </nav>
    )
}
