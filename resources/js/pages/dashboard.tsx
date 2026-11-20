import { Head, Link, usePage } from '@inertiajs/react';
import {
    Caption1,
    Card,
    CardHeader,
    Subtitle2,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Box24Regular,
    People24Regular,
    Shapes24Regular,
    ShieldCheckmark24Regular,
    TextBulletListTree24Regular,
} from '@fluentui/react-icons';
import type { FluentIcon } from '@fluentui/react-icons';
import { EmptyState } from '@/components/fluent/empty-state';
import { Page, PageHeader } from '@/components/fluent/page';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import { index as productAttributesIndex } from '@/routes/admin/product-attributes';
import { index as productTypesIndex } from '@/routes/admin/product-types';
import { index as rolesIndex } from '@/routes/admin/roles';
import { index as usersIndex } from '@/routes/admin/users';
import { index as productsIndex } from '@/routes/products';

const useStyles = makeStyles({
    grid: {
        display: 'grid',
        gap: tokens.spacingHorizontalL,
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    },
    link: { textDecorationLine: 'none', color: 'inherit' },
    card: { height: '100%' },
    icon: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '40px',
        height: '40px',
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorBrandBackground2,
        color: tokens.colorBrandForeground1,
    },
    muted: { color: tokens.colorNeutralForeground3 },
});

type Tile = {
    title: string;
    description: string;
    href: ReturnType<typeof dashboard>;
    icon: FluentIcon;
    permission: string;
};

const tiles: Tile[] = [
    {
        title: 'Produkte',
        description: 'Produkte, Varianten und ihre Attributwerte pflegen',
        href: productsIndex(),
        icon: Box24Regular,
        permission: 'products.view',
    },
    {
        title: 'Produkt-Basistypen',
        description: 'Festlegen, welche Gruppen und Attribute ein Typ hat',
        href: productTypesIndex(),
        icon: Shapes24Regular,
        permission: 'product_definitions.view',
    },
    {
        title: 'Produkt-Attribute',
        description: 'Gruppen und Attribute der Produktmaske',
        href: productAttributesIndex(),
        icon: TextBulletListTree24Regular,
        permission: 'product_definitions.view',
    },
    {
        title: 'Benutzer',
        description: 'Konten anlegen, Rollen zuweisen, Zugänge sperren',
        href: usersIndex(),
        icon: People24Regular,
        permission: 'users.view',
    },
    {
        title: 'Rollen',
        description: 'Rechte je Bereich bündeln',
        href: rolesIndex(),
        icon: ShieldCheckmark24Regular,
        permission: 'roles.view',
    },
];

export default function Dashboard() {
    const styles = useStyles();
    const { auth } = usePage().props;
    const { can } = usePermissions();
    const visible = tiles.filter((tile) => can(tile.permission));

    return (
        <>
            <Head title="Dashboard" />

            <Page>
                <PageHeader
                    title={`Hallo, ${auth.user.name}`}
                    description="Willkommen bei PRIMS"
                />

                {visible.length === 0 ? (
                    <EmptyState>
                        Deine Rolle hat noch keine Rechte. Wende dich an die
                        Verwaltung.
                    </EmptyState>
                ) : (
                    <div className={styles.grid}>
                        {visible.map((tile) => (
                            <Link
                                key={tile.title}
                                href={tile.href}
                                className={styles.link}
                                prefetch
                            >
                                <Card className={styles.card}>
                                    <CardHeader
                                        image={
                                            <span className={styles.icon}>
                                                <tile.icon />
                                            </span>
                                        }
                                        header={
                                            <Subtitle2>{tile.title}</Subtitle2>
                                        }
                                        description={
                                            <Caption1 className={styles.muted}>
                                                {tile.description}
                                            </Caption1>
                                        }
                                    />
                                </Card>
                            </Link>
                        ))}
                    </div>
                )}
            </Page>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
