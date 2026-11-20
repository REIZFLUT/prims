import { Link } from '@inertiajs/react';
import {
    NavDrawer,
    NavDrawerBody,
    NavDrawerHeader,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Box20Regular,
    Grid20Regular,
    People20Regular,
    Shapes20Regular,
    ShieldCheckmark20Regular,
    TextBulletListTree20Regular,
} from '@fluentui/react-icons';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { usePermissions } from '@/hooks/use-permissions';
import { toUrl } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as productAttributesIndex } from '@/routes/admin/product-attributes';
import { index as productTypesIndex } from '@/routes/admin/product-types';
import { index as rolesIndex } from '@/routes/admin/roles';
import { index as usersIndex } from '@/routes/admin/users';
import { index as productsIndex } from '@/routes/products';
import type { NavItem } from '@/types';

const useStyles = makeStyles({
    drawer: {
        height: '100%',
        width: '280px',
        flexShrink: 0,
        borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    body: {
        paddingTop: tokens.spacingVerticalL,
        paddingLeft: tokens.spacingHorizontalS,
        paddingRight: tokens.spacingHorizontalS,
    },
    header: {
        paddingTop: tokens.spacingVerticalM,
        paddingBottom: tokens.spacingVerticalS,
    },
    logo: { textDecorationLine: 'none' },
});

/**
 * Die Navigation links. Auf dem Desktop ist sie fest eingeblendet (und lässt
 * sich über den Hamburger in der Kopfzeile wegklappen), auf dem Handy legt sie
 * sich als Overlay über die Seite.
 */
export function AppSidebar({
    open,
    type,
    onOpenChange,
}: {
    open: boolean;
    type: 'inline' | 'overlay';
    onOpenChange: (open: boolean) => void;
}) {
    const styles = useStyles();
    const { can } = usePermissions();
    const { isCurrentOrParentUrl } = useCurrentUrl();

    const mainNavItems: NavItem[] = [
        { title: 'Dashboard', href: dashboard(), icon: Grid20Regular },
        ...(can('products.view')
            ? [{ title: 'Produkte', href: productsIndex(), icon: Box20Regular }]
            : []),
    ];

    const adminNavItems: NavItem[] = [
        ...(can('users.view')
            ? [{ title: 'Benutzer', href: usersIndex(), icon: People20Regular }]
            : []),
        ...(can('roles.view')
            ? [
                  {
                      title: 'Rollen',
                      href: rolesIndex(),
                      icon: ShieldCheckmark20Regular,
                  },
              ]
            : []),
        ...(can('product_definitions.view')
            ? [
                  {
                      title: 'Produkt-Basistypen',
                      href: productTypesIndex(),
                      icon: Shapes20Regular,
                  },
                  {
                      title: 'Produkt-Attribute',
                      href: productAttributesIndex(),
                      icon: TextBulletListTree20Regular,
                  },
              ]
            : []),
    ];

    // Gewählt ist der längste passende Eintrag (/products/5 → „Produkte").
    const selected = [...mainNavItems, ...adminNavItems]
        .map((item) => toUrl(item.href))
        .filter((url) => isCurrentOrParentUrl(url))
        .sort((a, b) => b.length - a.length)[0];

    return (
        <NavDrawer
            open={open}
            type={type}
            onOpenChange={(_, data) => onOpenChange(data.open)}
            selectedValue={selected ?? ''}
            density="medium"
            className={styles.drawer}
        >
            {type === 'overlay' && (
                <NavDrawerHeader className={styles.header}>
                    <Link
                        href={dashboard()}
                        prefetch
                        className={styles.logo}
                        onClick={() => onOpenChange(false)}
                    >
                        <AppLogo />
                    </Link>
                </NavDrawerHeader>
            )}
            <NavDrawerBody
                className={styles.body}
                onClick={() => type === 'overlay' && onOpenChange(false)}
            >
                <NavMain items={mainNavItems} />
                <NavMain items={adminNavItems} label="Verwaltung" />
            </NavDrawerBody>
        </NavDrawer>
    );
}
