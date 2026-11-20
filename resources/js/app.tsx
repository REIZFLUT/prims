import { FluentProvider } from '@fluentui/react-components';
import { createInertiaApp } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { initializeTheme, useAppearance } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { themeFor } from '@/lib/theme';
import { AppToaster } from '@/lib/toast';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

/** Fluent-Theme (hell/dunkel nach „Darstellung“) und der Toaster der App. */
function AppProviders({ children }: { children: ReactNode }) {
    const { resolvedAppearance } = useAppearance();

    // Bewusst ohne eigene Klasse: Fluent überträgt sie auf die Portal-Knoten
    // (Dialoge, Menüs), die dann als sichtbare Blöcke unter der Seite landen.
    return (
        <FluentProvider theme={themeFor(resolvedAppearance)}>
            {children}
            <AppToaster />
        </FluentProvider>
    );
}

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return <AppProviders>{app}</AppProviders>;
    },
    progress: {
        color: '#0f6cbd',
    },
});

// Hell/Dunkel sofort setzen (Klasse an <html> für den Hintergrund vor React).
initializeTheme();
