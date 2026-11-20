import { Link, router } from '@inertiajs/react';
import {
    Button,
    Hamburger,
    SearchBox,
    Tooltip,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Settings20Regular } from '@fluentui/react-icons';
import { useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { NavUser } from '@/components/nav-user';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import { index as productsIndex } from '@/routes/products';
import { edit as editProfile } from '@/routes/profile';

const useStyles = makeStyles({
    bar: {
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 480px) minmax(0, 1fr)',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
        height: '48px',
        flexShrink: 0,
        padding: `0 ${tokens.spacingHorizontalS}`,
        backgroundColor: tokens.colorBrandBackground,
        color: tokens.colorNeutralForegroundOnBrand,
        '@media (max-width: 767px)': {
            gridTemplateColumns: 'auto minmax(0, 1fr) auto',
        },
    },
    start: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        minWidth: 0,
    },
    onBrand: {
        color: tokens.colorNeutralForegroundOnBrand,
        ':hover': {
            color: tokens.colorNeutralForegroundOnBrand,
            backgroundColor: tokens.colorBrandBackgroundHover,
        },
        ':hover:active': {
            color: tokens.colorNeutralForegroundOnBrand,
            backgroundColor: tokens.colorBrandBackgroundPressed,
        },
    },
    brand: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        padding: `0 ${tokens.spacingHorizontalS}`,
        height: '48px',
        color: tokens.colorNeutralForegroundOnBrand,
        textDecorationLine: 'none',
        fontSize: tokens.fontSizeBase400,
        fontWeight: tokens.fontWeightSemibold,
        ':hover': { backgroundColor: tokens.colorBrandBackgroundHover },
    },
    logo: { width: '22px', height: '22px' },
    search: {
        width: '100%',
        maxWidth: '480px',
        '@media (max-width: 767px)': { maxWidth: 'none' },
    },
    end: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: tokens.spacingHorizontalXS,
    },
    hideMobile: { '@media (max-width: 767px)': { display: 'none' } },
});

/**
 * Die Suite-Leiste über der ganzen Breite, wie in Microsoft 365: Navigation
 * ein-/ausklappen und App-Name links, die Produktsuche in der Mitte,
 * Einstellungen und Benutzermenü rechts.
 */
export function AppSuiteBar({
    navOpen,
    onToggleNav,
}: {
    navOpen: boolean;
    onToggleNav: () => void;
}) {
    const styles = useStyles();
    const { can } = usePermissions();
    const [term, setTerm] = useState('');

    const search = () => {
        const value = term.trim();

        router.visit(
            productsIndex.url(value ? { query: { search: value } } : undefined),
        );
    };

    return (
        <header className={styles.bar}>
            <div className={styles.start}>
                <Hamburger
                    className={styles.onBrand}
                    onClick={onToggleNav}
                    aria-expanded={navOpen}
                    aria-label={
                        navOpen
                            ? 'Navigation ausblenden'
                            : 'Navigation einblenden'
                    }
                    data-test="toggle-navigation"
                />
                <Link href={dashboard()} className={styles.brand} prefetch>
                    <AppLogoIcon className={styles.logo} />
                    <span className={styles.hideMobile}>PRIMS</span>
                </Link>
            </div>

            <div>
                {can('products.view') && (
                    <SearchBox
                        className={styles.search}
                        placeholder="Produkte suchen"
                        aria-label="Produkte suchen"
                        value={term}
                        onChange={(_, data) => setTerm(data.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                search();
                            }
                        }}
                        data-test="suite-search"
                    />
                )}
            </div>

            <div className={styles.end}>
                <Tooltip content="Einstellungen" relationship="label">
                    <Button
                        appearance="transparent"
                        className={styles.onBrand}
                        icon={<Settings20Regular />}
                        onClick={() => router.visit(editProfile.url())}
                    />
                </Tooltip>
                <NavUser />
            </div>
        </header>
    );
}
