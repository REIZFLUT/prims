import { NavItem, NavSectionHeader } from '@fluentui/react-components';
import { inertiaClick } from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import type { NavItem as NavItemType } from '@/types';

/** Eine Gruppe der Navigation; leer gibt es sie nicht. */
export function NavMain({
    items,
    label = 'Plattform',
}: {
    items: NavItemType[];
    label?: string;
}) {
    if (items.length === 0) {
        return null;
    }

    return (
        <>
            <NavSectionHeader>{label}</NavSectionHeader>
            {items.map((item) => (
                <NavItem
                    key={item.title}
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
