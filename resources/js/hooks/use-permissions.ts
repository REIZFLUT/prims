import { usePage } from '@inertiajs/react';

/**
 * Rechte des angemeldeten Benutzers.
 *
 * Nur zum Ein- und Ausblenden: Die eigentliche Prüfung macht der Server
 * (->can() an jeder Route).
 */
export function usePermissions() {
    const { auth } = usePage().props;

    const permissions = auth.permissions ?? [];
    const isAdmin = Boolean(
        auth.user?.is_active && auth.user?.role?.full_access,
    );

    return {
        isAdmin,
        can: (permission: string) =>
            isAdmin || permissions.includes(permission),
    };
}
