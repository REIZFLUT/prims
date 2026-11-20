import { usePage } from '@inertiajs/react';
import { makeStyles, tokens } from '@fluentui/react-components';
import { useState } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { useIsMobile } from '@/hooks/use-mobile';
import type { AppLayoutProps } from '@/types';

const useStyles = makeStyles({
    shell: {
        display: 'flex',
        height: '100vh',
        backgroundColor: tokens.colorNeutralBackground2,
    },
    main: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        minWidth: 0,
        overflowY: 'auto',
        backgroundColor: tokens.colorNeutralBackground1,
    },
    content: { flexGrow: 1, minWidth: 0 },
});

/** Zustand der Navigation, wie ihn der Server beim nächsten Laden kennt. */
function rememberNavState(open: boolean): void {
    document.cookie = `sidebar_state=${open};path=/;max-age=${60 * 60 * 24 * 7};SameSite=Lax`;
}

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    const styles = useStyles();
    const isMobile = useIsMobile();
    const { sidebarOpen } = usePage().props;
    const [desktopOpen, setDesktopOpen] = useState(sidebarOpen);
    const [mobileOpen, setMobileOpen] = useState(false);

    const open = isMobile ? mobileOpen : desktopOpen;

    const setOpen = (next: boolean) => {
        if (isMobile) {
            setMobileOpen(next);

            return;
        }

        setDesktopOpen(next);
        rememberNavState(next);
    };

    return (
        <div className={styles.shell}>
            <AppSidebar
                open={open}
                type={isMobile ? 'overlay' : 'inline'}
                onOpenChange={setOpen}
            />
            <div className={styles.main}>
                <AppSidebarHeader
                    breadcrumbs={breadcrumbs}
                    navOpen={open}
                    onToggleNav={() => setOpen(!open)}
                />
                <main className={styles.content}>{children}</main>
            </div>
        </div>
    );
}
