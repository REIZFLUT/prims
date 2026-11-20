import type { InertiaLinkProps } from '@inertiajs/react';
import { router } from '@inertiajs/react';
import type { MouseEvent } from 'react';
import { toUrl } from '@/lib/utils';

/**
 * Klick-Handler für Fluent-Komponenten mit `href` (NavItem, BreadcrumbButton,
 * MenuItem …): navigiert über Inertia statt mit vollem Seitenneuladen. Mit
 * Strg/Cmd/Shift oder Mittelklick bleibt das Verhalten des Browsers (neuer Tab).
 */
export function inertiaClick(href: NonNullable<InertiaLinkProps['href']>) {
    return (event: MouseEvent) => {
        if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        event.preventDefault();
        router.visit(toUrl(href));
    };
}
