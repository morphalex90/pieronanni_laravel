/**
 * Announces that a link opens a new tab (WCAG 3.2.5) and keeps its name distinct from same-text internal links.
 */
export function NewTabNotice() {
    return <span className="sr-only"> (opens in a new tab)</span>
}
