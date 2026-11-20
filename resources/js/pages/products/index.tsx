import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Body1Strong,
    Button,
    Caption1,
    Dropdown,
    MessageBar,
    MessageBarBody,
    Option,
    SearchBox,
    ToolbarButton,
    ToolbarDivider,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    ArrowSync20Regular,
    Box20Regular,
    Delete20Regular,
    Edit20Regular,
    Open20Regular,
    Stack16Regular,
} from '@fluentui/react-icons';
import { useEffect, useMemo, useState } from 'react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import { EmptyState } from '@/components/fluent/empty-state';
import { CommandBar } from '@/components/fluent/command-bar';
import { DataList } from '@/components/fluent/data-list';
import type { DataListColumn } from '@/components/fluent/data-list';
import { Page, PageHeader } from '@/components/fluent/page';
import { Surface } from '@/components/fluent/surface';
import { useTableStyles } from '@/components/fluent/table-styles';
import TextLink from '@/components/text-link';
import { usePermissions } from '@/hooks/use-permissions';
import { index as productTypesIndex } from '@/routes/admin/product-types';
import { index } from '@/routes/products';

import type {
    ProductRow,
    ProductTypeSummary,
} from '@/components/products/product-dialogs';
import {
    DeleteProductDialog,
    ProductDialog,
} from '@/components/products/product-dialogs';

/** Wert des Typ-Filters, der alle Produkte zeigt. */
const ALL_TYPES = 'all';

type Props = {
    products: ProductRow[];
    productTypes: ProductTypeSummary[];
};

const useStyles = makeStyles({
    filter: { minWidth: '170px', width: '170px' },
    search: { width: '200px' },
    muted: { color: tokens.colorNeutralForeground3 },
    name: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    nameLink: {
        color: tokens.colorNeutralForeground1,
        textDecorationLine: 'none',
        ':hover': { textDecorationLine: 'underline' },
    },
    description: {
        color: tokens.colorNeutralForeground3,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        display: 'block',
        maxWidth: '100%',
    },
    variants: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        color: tokens.colorNeutralForeground3,
    },
    footer: {
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
});

/** Suchbegriff aus der Adresse (`?search=`), z. B. aus der Suite-Leiste. */
function initialSearch(url: string): string {
    return new URL(url, 'http://localhost').searchParams.get('search') ?? '';
}

export default function ProductsIndex({ products, productTypes }: Props) {
    const styles = useStyles();
    const table = useTableStyles();
    const { url } = usePage();
    const { can } = usePermissions();
    const [typeFilter, setTypeFilter] = useState<string>(ALL_TYPES);
    const [search, setSearch] = useState(() => initialSearch(url));
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [editing, setEditing] = useState<ProductRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ProductRow | null>(null);

    // Eine neue Suche aus der Suite-Leiste übernehmen.
    useEffect(() => {
        setSearch(initialSearch(url));
    }, [url]);

    const visible = useMemo(() => {
        const term = search.trim().toLowerCase();

        return products.filter(
            (product) =>
                (typeFilter === ALL_TYPES ||
                    String(product.product_type_id) === typeFilter) &&
                (term === '' ||
                    [product.name, product.sku ?? '', product.description ?? '']
                        .join(' ')
                        .toLowerCase()
                        .includes(term)),
        );
    }, [products, typeFilter, search]);

    const canCreate = can('products.create');
    const selected =
        products.find((product) => product.id === selectedId) ?? null;
    const filterLabel =
        typeFilter === ALL_TYPES
            ? 'Alle Basistypen'
            : (productTypes.find((type) => String(type.id) === typeFilter)
                  ?.label ?? '');

    const open = (product: ProductRow) =>
        router.visit(ProductController.show.url(product.id));

    const columns: DataListColumn<ProductRow>[] = [
        {
            id: 'name',
            label: 'Name',
            width: 440,
            sortValue: (product) => product.name,
            render: (product) => (
                <div className={table.stacked}>
                    <span className={styles.name}>
                        <Box20Regular className={styles.muted} />
                        <Link
                            href={ProductController.show.url(product.id)}
                            className={styles.nameLink}
                            onClick={(event) => event.stopPropagation()}
                        >
                            <Body1Strong>{product.name}</Body1Strong>
                        </Link>
                    </span>
                    {product.description && (
                        <Caption1 className={styles.description}>
                            {product.description}
                        </Caption1>
                    )}
                </div>
            ),
        },
        {
            id: 'sku',
            label: 'SKU',
            width: 140,
            sortValue: (product) => product.sku ?? '',
            render: (product) => (
                <Body1 className={styles.muted}>{product.sku ?? '–'}</Body1>
            ),
        },
        {
            id: 'type',
            label: 'Basistyp',
            width: 180,
            sortValue: (product) => product.type?.label ?? '',
            render: (product) =>
                product.type ? (
                    <Badge appearance="outline" color="brand">
                        {product.type.label}
                    </Badge>
                ) : (
                    '–'
                ),
        },
        {
            id: 'variants',
            label: 'Varianten',
            width: 120,
            sortValue: (product) => product.variants_count,
            render: (product) => (
                <Body1 className={styles.variants}>
                    <Stack16Regular />
                    {product.variants_count}
                </Body1>
            ),
        },
    ];

    return (
        <>
            <Head title="Produkte" />

            <Page>
                <PageHeader
                    title="Produkte"
                    description="Produkte mit Basistyp, Varianten und Attributwerten"
                />

                {productTypes.length === 0 && (
                    <MessageBar intent="info" layout="multiline">
                        <MessageBarBody>
                            Es gibt noch keinen Produkt-Basistyp. Ein Produkt
                            lässt sich erst anlegen, wenn ein Basistyp definiert
                            ist.
                            {can('product_definitions.view') && (
                                <>
                                    {' '}
                                    <TextLink href={productTypesIndex()}>
                                        Zu den Produkt-Basistypen
                                    </TextLink>
                                </>
                            )}
                        </MessageBarBody>
                    </MessageBar>
                )}

                <Surface>
                    <CommandBar
                        end={
                            <>
                                <Dropdown
                                    id="product-type-filter"
                                    className={styles.filter}
                                    aria-label="Basistyp filtern"
                                    data-test="type-filter"
                                    value={filterLabel}
                                    selectedOptions={[typeFilter]}
                                    onOptionSelect={(_, data) =>
                                        setTypeFilter(
                                            data.optionValue ?? ALL_TYPES,
                                        )
                                    }
                                >
                                    <Option value={ALL_TYPES}>
                                        Alle Basistypen
                                    </Option>
                                    {productTypes.map((type) => (
                                        <Option
                                            key={type.id}
                                            value={String(type.id)}
                                        >
                                            {type.label}
                                        </Option>
                                    ))}
                                </Dropdown>
                                <SearchBox
                                    className={styles.search}
                                    value={search}
                                    onChange={(_, data) =>
                                        setSearch(data.value)
                                    }
                                    placeholder="Suchen"
                                    aria-label="Produkte suchen"
                                />
                            </>
                        }
                    >
                        {canCreate && (
                            <ToolbarButton
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                                disabled={productTypes.length === 0}
                                data-test="new-product-button"
                            >
                                Produkt anlegen
                            </ToolbarButton>
                        )}
                        <ToolbarButton
                            icon={<Open20Regular />}
                            disabled={selected === null}
                            onClick={() => selected && open(selected)}
                        >
                            Öffnen
                        </ToolbarButton>
                        <ToolbarButton
                            icon={<Edit20Regular />}
                            disabled={
                                selected === null || !can('products.update')
                            }
                            onClick={() => selected && setEditing(selected)}
                        >
                            Bearbeiten
                        </ToolbarButton>
                        <ToolbarButton
                            icon={<Delete20Regular />}
                            disabled={
                                selected === null || !can('products.delete')
                            }
                            onClick={() => selected && setDeleting(selected)}
                        >
                            Löschen
                        </ToolbarButton>
                        <ToolbarDivider />
                        <ToolbarButton
                            icon={<ArrowSync20Regular />}
                            onClick={() => router.reload()}
                        >
                            Aktualisieren
                        </ToolbarButton>
                    </CommandBar>

                    {products.length === 0 ? (
                        <EmptyState
                            action={
                                canCreate &&
                                productTypes.length > 0 && (
                                    <Button
                                        appearance="primary"
                                        icon={<Add20Regular />}
                                        onClick={() => setEditing('new')}
                                    >
                                        Erstes Produkt anlegen
                                    </Button>
                                )
                            }
                        >
                            Noch keine Produkte vorhanden.
                        </EmptyState>
                    ) : (
                        <DataList
                            items={visible}
                            columns={columns}
                            getRowId={(product) => product.id}
                            selectedId={selectedId}
                            onSelect={setSelectedId}
                            onOpen={open}
                            rowTest={(product) => `product-row-${product.id}`}
                            emptyText="Kein Produkt passt zu Filter und Suche."
                            ariaLabel="Produkte"
                        />
                    )}

                    <div className={styles.footer}>
                        <Caption1 className={styles.muted}>
                            {visible.length === 1
                                ? '1 Produkt'
                                : `${visible.length} Produkte`}
                        </Caption1>
                    </div>
                </Surface>
            </Page>

            {editing !== null && (
                <ProductDialog
                    product={editing === 'new' ? null : editing}
                    productTypes={productTypes}
                    defaultTypeId={
                        typeFilter === ALL_TYPES ? null : Number(typeFilter)
                    }
                    onClose={() => setEditing(null)}
                />
            )}

            <DeleteProductDialog
                product={deleting}
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

ProductsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Produkte',
            href: index(),
        },
    ],
};
