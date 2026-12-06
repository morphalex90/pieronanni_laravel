type AnalyticsProps = Record<string, string | number | boolean>

/**
 * Custom events sent to Plausible. Each name needs a matching goal in the Plausible dashboard to show up in reports.
 */
export type AnalyticsEvent =
    | 'Contact Submitted'
    | 'Contact Failed'
    | 'CV Download'
    | 'Hire CTA Click'
    | 'Project Filter'
    | 'Project Group Change'
    | 'Project Visit Site'
    | 'Project GitHub'
    | 'Project Pager'
    | 'Project Card Click'
    | 'Image Slider'
    | 'Social Click'
    | 'Cookie Consent'
    | 'Mobile Menu Open'
    | '404'
    | 'Error Page'

declare global {
    interface Window {
        plausible?: (event: string, options?: { props?: AnalyticsProps }) => void
    }
}

/**
 * Sends a custom event to Plausible. The script is only loaded in production, so this is a no-op everywhere else.
 */
export function trackEvent(name: AnalyticsEvent, props?: AnalyticsProps): void {
    if (typeof window === 'undefined' || typeof window.plausible !== 'function') {
        return
    }

    window.plausible(name, props ? { props } : undefined)
}
