import {
    NavItem,
    NavSectionHeader,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { inertiaClick } from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import type { NavItem as NavItemType } from '@/types';

const useStyles = makeStyles({
    header: {
        paddingTop: tokens.spacingVerticalS,
        paddingBottom: tokens.spacingVerticalXS,
        // Jede weitere Gruppe bekommt sichtbar Abstand zur vorigen.
        ':not(:first-child)': { marginTop: tokens.spacingVerticalXL },
    },
    item: {
        marginBottom: tokens.spacingVerticalXXS,
        paddingTop: tokens.spacingVerticalS,
        paddingBottom: tokens.spacingVerticalS,
        gap: tokens.spacingHorizontalM,
    },
});

/** Eine Gruppe der Navigation; leer gibt es sie nicht. */
export function NavMain({
    items,
    label = 'Plattform',
}: {
    items: NavItemType[];
    label?: string;
}) {
    const styles = useStyles();

    if (items.length === 0) {
        return null;
    }

    return (
        <>
            <NavSectionHeader className={styles.header}>
                {label}
            </NavSectionHeader>
            {items.map((item) => (
                <NavItem
                    key={item.title}
                    className={styles.item}
                    value={toUrl(item.href)}
                    href={toUrl(item.href)}
                    icon={item.icon ? <item.icon /> : undefined}
                    onClick={inertiaClick(item.href)}
                >
                    {item.title}
                </NavItem>
            ))}
        </>
    );
}
