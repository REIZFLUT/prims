import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Body1Strong,
    Button,
    Caption1,
    Dropdown,
    Field,
    Input,
    MessageBar,
    MessageBarBody,
    Option,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    Textarea,
    Tooltip,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    ArrowRight20Regular,
    Box20Regular,
    Delete20Regular,
    Edit20Regular,
    Stack16Regular,
} from '@fluentui/react-icons';
import { useMemo, useState } from 'react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { EmptyState } from '@/components/fluent/empty-state';
import { FormDialog } from '@/components/fluent/form-dialog';
import { Page, PageHeader } from '@/components/fluent/page';
import { useTableStyles } from '@/components/fluent/table-styles';
import TextLink from '@/components/text-link';
import { usePermissions } from '@/hooks/use-permissions';
import { toast } from '@/lib/toast';
import { index as productTypesIndex } from '@/routes/admin/product-types';
import { index } from '@/routes/products';

/** Wert des Typ-Filters, der alle Produkte zeigt. */
const ALL_TYPES = 'all';

type ProductTypeSummary = {
    id: number;
    key: string;
    label: string;
};

type ProductRow = {
    id: number;
    product_type_id: number;
    name: string;
    sku: string | null;
    description: string | null;
    sort_order: number;
    variants_count: number;
    type: ProductTypeSummary | null;
};

type Props = {
    products: ProductRow[];
    productTypes: ProductTypeSummary[];
};

const useStyles = makeStyles({
    toolbar: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
    },
    filter: { minWidth: '240px' },
    muted: { color: tokens.colorNeutralForeground3 },
    row: { cursor: 'pointer' },
    name: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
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
        maxWidth: '480px',
    },
    variants: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        color: tokens.colorNeutralForeground3,
    },
    actions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: tokens.spacingHorizontalXXS,
    },
    actionsCell: { width: '140px' },
});

export default function ProductsIndex({ products, productTypes }: Props) {
    const styles = useStyles();
    const table = useTableStyles();
    const { can } = usePermissions();
    const [typeFilter, setTypeFilter] = useState<string>(ALL_TYPES);
    const [editing, setEditing] = useState<ProductRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ProductRow | null>(null);

    const visible = useMemo(
        () =>
            typeFilter === ALL_TYPES
                ? products
                : products.filter(
                      (product) =>
                          String(product.product_type_id) === typeFilter,
                  ),
        [products, typeFilter],
    );

    const canCreate = can('products.create');
    const filterLabel =
        typeFilter === ALL_TYPES
            ? 'Alle Basistypen'
            : (productTypes.find((type) => String(type.id) === typeFilter)
                  ?.label ?? '');

    return (
        <>
            <Head title="Produkte" />

            <Page>
                <PageHeader
                    title="Produkte"
                    description="Produkte mit Basistyp, Varianten und Attributwerten"
                    actions={
                        canCreate && (
                            <Button
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                                disabled={productTypes.length === 0}
                                title={
                                    productTypes.length === 0
                                        ? 'Zuerst einen Produkt-Basistyp anlegen.'
                                        : undefined
                                }
                                data-test="new-product-button"
                            >
                                Produkt anlegen
                            </Button>
                        )
                    }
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

                <div className={styles.toolbar}>
                    <Dropdown
                        id="product-type-filter"
                        className={styles.filter}
                        aria-label="Basistyp filtern"
                        data-test="type-filter"
                        value={filterLabel}
                        selectedOptions={[typeFilter]}
                        onOptionSelect={(_, data) =>
                            setTypeFilter(data.optionValue ?? ALL_TYPES)
                        }
                    >
                        <Option value={ALL_TYPES}>Alle Basistypen</Option>
                        {productTypes.map((type) => (
                            <Option key={type.id} value={String(type.id)}>
                                {type.label}
                            </Option>
                        ))}
                    </Dropdown>

                    <Caption1 className={styles.muted}>
                        {visible.length === 1
                            ? '1 Produkt'
                            : `${visible.length} Produkte`}
                    </Caption1>
                </div>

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
                    <div className={table.wrap}>
                        <Table aria-label="Produkte" className={table.table}>
                            <TableHeader>
                                <TableRow>
                                    <TableHeaderCell>Name</TableHeaderCell>
                                    <TableHeaderCell>SKU</TableHeaderCell>
                                    <TableHeaderCell>Basistyp</TableHeaderCell>
                                    <TableHeaderCell>Varianten</TableHeaderCell>
                                    <TableHeaderCell
                                        className={styles.actionsCell}
                                        aria-label="Aktionen"
                                    />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {visible.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className={table.empty}
                                        >
                                            Kein Produkt dieses Basistyps.
                                        </TableCell>
                                    </TableRow>
                                )}

                                {visible.map((product) => (
                                    <TableRow
                                        key={product.id}
                                        className={styles.row}
                                        data-test={`product-row-${product.id}`}
                                        onClick={() =>
                                            router.visit(
                                                ProductController.show.url(
                                                    product.id,
                                                ),
                                            )
                                        }
                                    >
                                        <TableCell>
                                            <div className={table.stacked}>
                                                <span className={styles.name}>
                                                    <Box20Regular
                                                        className={styles.muted}
                                                    />
                                                    <Link
                                                        href={ProductController.show.url(
                                                            product.id,
                                                        )}
                                                        className={
                                                            styles.nameLink
                                                        }
                                                        onClick={(event) =>
                                                            event.stopPropagation()
                                                        }
                                                    >
                                                        <Body1Strong>
                                                            {product.name}
                                                        </Body1Strong>
                                                    </Link>
                                                </span>
                                                {product.description && (
                                                    <Caption1
                                                        className={
                                                            styles.description
                                                        }
                                                    >
                                                        {product.description}
                                                    </Caption1>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className={styles.muted}>
                                            {product.sku ?? '–'}
                                        </TableCell>
                                        <TableCell>
                                            {product.type ? (
                                                <Badge
                                                    appearance="outline"
                                                    color="brand"
                                                >
                                                    {product.type.label}
                                                </Badge>
                                            ) : (
                                                '–'
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Body1 className={styles.variants}>
                                                <Stack16Regular />
                                                {product.variants_count}
                                            </Body1>
                                        </TableCell>
                                        <TableCell>
                                            <div
                                                className={styles.actions}
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                {can('products.update') && (
                                                    <Tooltip
                                                        content="Bearbeiten"
                                                        relationship="label"
                                                    >
                                                        <Button
                                                            appearance="subtle"
                                                            icon={
                                                                <Edit20Regular />
                                                            }
                                                            onClick={() =>
                                                                setEditing(
                                                                    product,
                                                                )
                                                            }
                                                        />
                                                    </Tooltip>
                                                )}
                                                {can('products.delete') && (
                                                    <Tooltip
                                                        content="Löschen"
                                                        relationship="label"
                                                    >
                                                        <Button
                                                            appearance="subtle"
                                                            icon={
                                                                <Delete20Regular />
                                                            }
                                                            onClick={() =>
                                                                setDeleting(
                                                                    product,
                                                                )
                                                            }
                                                        />
                                                    </Tooltip>
                                                )}
                                                <Tooltip
                                                    content="Öffnen"
                                                    relationship="label"
                                                >
                                                    <Button
                                                        appearance="subtle"
                                                        icon={
                                                            <ArrowRight20Regular />
                                                        }
                                                        onClick={() =>
                                                            router.visit(
                                                                ProductController.show.url(
                                                                    product.id,
                                                                ),
                                                            )
                                                        }
                                                    />
                                                </Tooltip>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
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

function ProductDialog({
    product,
    productTypes,
    defaultTypeId,
    onClose,
}: {
    product: ProductRow | null;
    productTypes: ProductTypeSummary[];
    defaultTypeId: number | null;
    onClose: () => void;
}) {
    const form = useForm<{
        product_type_id: string;
        name: string;
        sku: string;
        description: string;
    }>({
        product_type_id: String(
            product?.product_type_id ??
                defaultTypeId ??
                productTypes[0]?.id ??
                '',
        ),
        name: product?.name ?? '',
        sku: product?.sku ?? '',
        description: product?.description ?? '',
    });

    const selectedType = productTypes.find(
        (type) => String(type.id) === form.data.product_type_id,
    );

    const submit = () => {
        // Der Server will die id als Zahl; die Auswahlliste liefert Text.
        form.transform((data) => ({
            ...data,
            product_type_id: Number(data.product_type_id),
        }));

        form.submit(
            product
                ? ProductController.update(product.id)
                : ProductController.store(),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <FormDialog
            title={product ? 'Produkt bearbeiten' : 'Produkt anlegen'}
            description={
                product
                    ? 'Name, SKU und Beschreibung des Produkts. Die Attributwerte stehen in der Produktmaske.'
                    : 'Basistyp und Name legen fest, welche Attribute die Produktmaske zeigt.'
            }
            submitLabel={product ? 'Speichern' : 'Anlegen'}
            processing={form.processing}
            submitTest="save-product-button"
            onSubmit={submit}
            onClose={onClose}
        >
            <Field
                label="Basistyp"
                required
                validationMessage={form.errors.product_type_id}
            >
                <Dropdown
                    id="product-type"
                    data-test="product-type-select"
                    value={selectedType?.label ?? ''}
                    selectedOptions={[form.data.product_type_id]}
                    onOptionSelect={(_, data) =>
                        form.setData('product_type_id', data.optionValue ?? '')
                    }
                >
                    {productTypes.map((type) => (
                        <Option key={type.id} value={String(type.id)}>
                            {type.label}
                        </Option>
                    ))}
                </Dropdown>
            </Field>

            <Field label="Name" required validationMessage={form.errors.name}>
                <Input
                    id="product-name"
                    value={form.data.name}
                    onChange={(_, data) => form.setData('name', data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field label="SKU (optional)" validationMessage={form.errors.sku}>
                <Input
                    id="product-sku"
                    value={form.data.sku}
                    onChange={(_, data) => form.setData('sku', data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field
                label="Beschreibung (optional)"
                validationMessage={form.errors.description}
            >
                <Textarea
                    id="product-description"
                    rows={3}
                    resize="vertical"
                    value={form.data.description}
                    onChange={(_, data) =>
                        form.setData('description', data.value)
                    }
                />
            </Field>
        </FormDialog>
    );
}

function DeleteProductDialog({
    product,
    onClose,
}: {
    product: ProductRow | null;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        if (!product) {
            return;
        }

        router.delete(ProductController.destroy.url(product.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => onClose(),
            onError: (errors) => {
                toast.error(
                    Object.values(errors)[0] ?? 'Löschen fehlgeschlagen.',
                );
                onClose();
            },
        });
    };

    return (
        <ConfirmDialog
            open={product !== null}
            title="Produkt löschen?"
            processing={processing}
            confirmTest="confirm-delete-product-button"
            onConfirm={confirm}
            onClose={onClose}
        >
            Das Produkt „{product?.name}“ wird mit allen Varianten und
            Attributwerten gelöscht. Das lässt sich nicht rückgängig machen.
        </ConfirmDialog>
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
