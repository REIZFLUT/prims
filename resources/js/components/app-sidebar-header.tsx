import { Hamburger, makeStyles, tokens } from '@fluentui/react-components';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { NavUser } from '@/components/nav-user';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

const useStyles = makeStyles({
    header: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        height: '56px',
        flexShrink: 0,
        padding: `0 ${tokens.spacingHorizontalL}`,
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        backgroundColor: tokens.colorNeutralBackground1,
    },
    crumbs: { flexGrow: 1, minWidth: 0, overflow: 'hidden' },
});

export function AppSidebarHeader({
    breadcrumbs = [],
    navOpen,
    onToggleNav,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    navOpen: boolean;
    onToggleNav: () => void;
}) {
    const styles = useStyles();

    return (
        <header className={styles.header}>
            <Hamburger
                onClick={onToggleNav}
                aria-expanded={navOpen}
                aria-label={
                    navOpen ? 'Navigation ausblenden' : 'Navigation einblenden'
                }
                data-test="toggle-navigation"
            />
            <div className={styles.crumbs}>
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <NavUser />
        </header>
    );
}
