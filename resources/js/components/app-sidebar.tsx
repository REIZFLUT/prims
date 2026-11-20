import { Link } from '@inertiajs/react';
import {
    LayoutGrid,
    ListTree,
    Package,
    ShieldCheck,
    Shapes,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import { index as productAttributesIndex } from '@/routes/admin/product-attributes';
import { index as productTypesIndex } from '@/routes/admin/product-types';
import { index as rolesIndex } from '@/routes/admin/roles';
import { index as usersIndex } from '@/routes/admin/users';
import { index as productsIndex } from '@/routes/products';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { can } = usePermissions();

    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
        ...(can('products.view')
            ? [{ title: 'Produkte', href: productsIndex(), icon: Package }]
            : []),
    ];

    const adminNavItems: NavItem[] = [
        ...(can('users.view')
            ? [{ title: 'Benutzer', href: usersIndex(), icon: Users }]
            : []),
        ...(can('roles.view')
            ? [{ title: 'Rollen', href: rolesIndex(), icon: ShieldCheck }]
            : []),
        ...(can('product_definitions.view')
            ? [
                  {
                      title: 'Produkt-Basistypen',
                      href: productTypesIndex(),
                      icon: Shapes,
                  },
              ]
            : []),
        ...(can('product_definitions.view')
            ? [
                  {
                      title: 'Produkt-Attribute',
                      href: productAttributesIndex(),
                      icon: ListTree,
                  },
              ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
                <NavMain items={adminNavItems} label="Verwaltung" />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
