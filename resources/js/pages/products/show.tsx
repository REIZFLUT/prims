import { Head, router, useForm } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Button,
    Caption1,
    Card,
    Field,
    Input,
    Menu,
    MenuItem,
    MenuList,
    MenuPopover,
    MenuTrigger,
    ToolbarButton,
    ToolbarDivider,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    ArrowLeft20Regular,
    Box20Regular,
    Delete20Regular,
    Edit20Regular,
    MoreHorizontal20Regular,
    Stack20Regular,
} from '@fluentui/react-icons';
import { useEffect, useMemo, useState } from 'react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import ProductVariantController from '@/actions/App/Http/Controllers/ProductVariantController';
import AlertError from '@/components/alert-error';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { EmptyState } from '@/components/fluent/empty-state';
import { FormPanel } from '@/components/fluent/form-panel';
import { CommandBar } from '@/components/fluent/command-bar';
import { Page, PageHeader } from '@/components/fluent/page';
import { Stack } from '@/components/fluent/stack';
import { Surface } from '@/components/fluent/surface';
import type { AttributeValue } from '@/components/products/attribute-field';
import {
    AttributeGrid,
    AttributeTabBar,
    buildAttributeTabs,
    type AttributeGroup,
    type ProductAttribute,
} from '@/components/products/attribute-tabs';
import {
    DeleteProductDialog,
    ProductDialog,
} from '@/components/products/product-dialogs';
import type { ProductTypeSummary } from '@/components/products/product-dialogs';
import { usePermissions } from '@/hooks/use-permissions';
import { toast } from '@/lib/toast';
import { index } from '@/routes/products';

const useStyles = makeStyles({
    meta: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
        color: tokens.colorNeutralForeground3,
    },
    body: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: tokens.spacingHorizontalXL,
        '@media (max-width: 1023px)': {
            flexDirection: 'column',
            alignItems: 'stretch',
        },
    },
    aside: {
        width: '280px',
        flexShrink: 0,
        padding: 0,
        gap: 0,
        '@media (max-width: 1023px)': { width: 'auto' },
    },
    panel: {
        flexGrow: 1,
        minWidth: 0,
        padding: tokens.spacingHorizontalXL,
    },
    item: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXXS,
        paddingRight: tokens.spacingHorizontalXS,
        borderLeft: `${tokens.strokeWidthThicker} solid transparent`,
        ':hover': { backgroundColor: tokens.colorSubtleBackgroundHover },
    },
    selected: {
        backgroundColor: tokens.colorSubtleBackgroundSelected,
        borderLeftColor: tokens.colorBrandStroke1,
        ':hover': { backgroundColor: tokens.colorSubtleBackgroundSelected },
    },
    select: {
        flexGrow: 1,
        minWidth: 0,
        justifyContent: 'flex-start',
        fontWeight: tokens.fontWeightRegular,
        paddingTop: tokens.spacingVerticalS,
        paddingBottom: tokens.spacingVerticalS,
    },
    product: {
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    section: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM} ${tokens.spacingVerticalXS}`,
        color: tokens.colorNeutralForeground3,
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
    },
    noVariants: {
        padding: `0 ${tokens.spacingHorizontalM} ${tokens.spacingVerticalM}`,
        color: tokens.colorNeutralForeground3,
    },
    list: { paddingBottom: tokens.spacingVerticalS },
    muted: { color: tokens.colorNeutralForeground3 },
    actions: { display: 'flex', justifyContent: 'flex-end' },
});

type ProductHeader = {
    id: number;
    product_type_id: number;
    name: string;
    sku: string | null;
    description: string | null;
    sort_order: number;
    type: ProductTypeSummary | null;
};

/**
 * Ein aufgelöster Wert einer Variante: `inherited: true` heißt „kommt vom
 * Produkt". Der Vertrag liefert nur Schlüssel mit Wert — ein fehlender
 * Schlüssel ist ein leeres Feld.
 */
type ResolvedValue = {
    value: AttributeValue;
    inherited: boolean;
};

type Variant = {
    id: number;
    product_id: number;
    name: string;
    sku: string | null;
    sort_order: number;
    resolved_attribute_values: Record<number, ResolvedValue>;
};

type Props = {
    product: ProductHeader;
    productTypes: ProductTypeSummary[];
    attributeGroups: AttributeGroup[];
    attributes: ProductAttribute[];
    attributeValues: Record<number, AttributeValue>;
    variants: Variant[];
    attributeTypes: Record<string, string>;
};

export default function ProductShow({
    product,
    productTypes,
    attributeGroups,
    attributes,
    attributeValues,
    variants,
}: Props) {
    const styles = useStyles();
    const { can } = usePermissions();
    const canWrite = can('products.update');

    const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
        null,
    );
    const [variantDialog, setVariantDialog] = useState<Variant | 'new' | null>(
        null,
    );
    const [deletingVariant, setDeletingVariant] = useState<Variant | null>(
        null,
    );
    const [editingProduct, setEditingProduct] = useState(false);
    const [deletingProduct, setDeletingProduct] = useState(false);

    const selectedVariant =
        selectedVariantId === null
            ? null
            : (variants.find((variant) => variant.id === selectedVariantId) ??
              null);

    // Wurde die gewählte Variante gelöscht, gilt wieder das Basisprodukt.
    useEffect(() => {
        if (selectedVariantId !== null && selectedVariant === null) {
            setSelectedVariantId(null);
        }
    }, [selectedVariantId, selectedVariant]);

    return (
        <>
            <Head title={product.name} />

            <Page>
                <PageHeader
                    title={product.name}
                    meta={
                        <span className={styles.meta}>
                            <Badge appearance="outline" color="brand">
                                {product.type?.label ?? 'Ohne Basistyp'}
                            </Badge>
                            {product.sku && (
                                <Caption1>SKU: {product.sku}</Caption1>
                            )}
                        </span>
                    }
                    description={product.description ?? undefined}
                />

                <Surface>
                    <CommandBar divided={false}>
                        {can('products.create') && (
                            <ToolbarButton
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setVariantDialog('new')}
                            >
                                Neue Variante
                            </ToolbarButton>
                        )}
                        {canWrite && (
                            <ToolbarButton
                                icon={<Edit20Regular />}
                                onClick={() => setEditingProduct(true)}
                                data-test="edit-product-button"
                            >
                                Produkt bearbeiten
                            </ToolbarButton>
                        )}
                        {can('products.delete') && (
                            <ToolbarButton
                                icon={<Delete20Regular />}
                                onClick={() => setDeletingProduct(true)}
                            >
                                Produkt löschen
                            </ToolbarButton>
                        )}
                        <ToolbarDivider />
                        <ToolbarButton
                            icon={<ArrowLeft20Regular />}
                            onClick={() => router.visit(index.url())}
                        >
                            Zur Liste
                        </ToolbarButton>
                    </CommandBar>
                </Surface>

                <div className={styles.body}>
                    <VariantSelector
                        variants={variants}
                        selectedVariantId={selectedVariantId}
                        onSelect={setSelectedVariantId}
                        onCreate={() => setVariantDialog('new')}
                        onEdit={setVariantDialog}
                        onDelete={setDeletingVariant}
                    />

                    <Card className={styles.panel}>
                        {selectedVariant === null ? (
                            <ProductAttributesPanel
                                product={product}
                                attributeGroups={attributeGroups}
                                attributes={attributes}
                                attributeValues={attributeValues}
                                canWrite={canWrite}
                            />
                        ) : (
                            <VariantAttributesPanel
                                key={selectedVariant.id}
                                product={product}
                                variant={selectedVariant}
                                attributeGroups={attributeGroups}
                                attributes={attributes}
                                attributeValues={attributeValues}
                                canWrite={canWrite}
                            />
                        )}
                    </Card>
                </div>
            </Page>

            {variantDialog !== null && (
                <VariantDialog
                    product={product}
                    variant={variantDialog === 'new' ? null : variantDialog}
                    onClose={() => setVariantDialog(null)}
                />
            )}

            <DeleteVariantDialog
                product={product}
                variant={deletingVariant}
                onClose={() => setDeletingVariant(null)}
            />

            {editingProduct && (
                <ProductDialog
                    product={product}
                    productTypes={productTypes}
                    defaultTypeId={null}
                    onClose={() => setEditingProduct(false)}
                />
            )}

            <DeleteProductDialog
                product={deletingProduct ? product : null}
                onClose={() => setDeletingProduct(false)}
            />
        </>
    );
}

/** Auswahl links: Basisprodukt und Varianten, mit Anlegen/Umbenennen/Löschen. */
function VariantSelector({
    variants,
    selectedVariantId,
    onSelect,
    onCreate,
    onEdit,
    onDelete,
}: {
    variants: Variant[];
    selectedVariantId: number | null;
    onSelect: (variantId: number | null) => void;
    onCreate: () => void;
    onEdit: (variant: Variant) => void;
    onDelete: (variant: Variant) => void;
}) {
    const styles = useStyles();
    const { can } = usePermissions();
    const canWrite = can('products.update');
    const canDelete = can('products.delete');

    return (
        <Card className={styles.aside}>
            <div
                className={mergeClasses(
                    styles.item,
                    styles.product,
                    selectedVariantId === null && styles.selected,
                )}
            >
                <Button
                    appearance="transparent"
                    className={styles.select}
                    icon={<Box20Regular />}
                    data-test="select-product"
                    aria-pressed={selectedVariantId === null}
                    onClick={() => onSelect(null)}
                >
                    Basisprodukt
                </Button>
            </div>

            <div className={styles.section}>
                <Caption1>Varianten</Caption1>
                {can('products.create') && (
                    <Button
                        appearance="subtle"
                        size="small"
                        icon={<Add20Regular />}
                        aria-label="Variante anlegen"
                        data-test="new-variant-button"
                        onClick={onCreate}
                    />
                )}
            </div>

            {variants.length === 0 ? (
                <Caption1 className={styles.noVariants}>
                    Noch keine Varianten.
                </Caption1>
            ) : (
                <div className={styles.list}>
                    {variants.map((variant) => (
                        <div
                            key={variant.id}
                            className={mergeClasses(
                                styles.item,
                                selectedVariantId === variant.id &&
                                    styles.selected,
                            )}
                        >
                            <Button
                                appearance="transparent"
                                className={styles.select}
                                icon={<Stack20Regular />}
                                data-test={`select-variant-${variant.id}`}
                                aria-pressed={selectedVariantId === variant.id}
                                onClick={() => onSelect(variant.id)}
                            >
                                {variant.name}
                            </Button>

                            {(canWrite || canDelete) && (
                                <Menu positioning="below-end">
                                    <MenuTrigger disableButtonEnhancement>
                                        <Button
                                            appearance="subtle"
                                            size="small"
                                            icon={<MoreHorizontal20Regular />}
                                            aria-label={`Aktionen für ${variant.name}`}
                                        />
                                    </MenuTrigger>
                                    <MenuPopover>
                                        <MenuList>
                                            {canWrite && (
                                                <MenuItem
                                                    icon={<Edit20Regular />}
                                                    onClick={() =>
                                                        onEdit(variant)
                                                    }
                                                >
                                                    Umbenennen
                                                </MenuItem>
                                            )}
                                            {canDelete && (
                                                <MenuItem
                                                    icon={<Delete20Regular />}
                                                    onClick={() =>
                                                        onDelete(variant)
                                                    }
                                                >
                                                    Löschen
                                                </MenuItem>
                                            )}
                                        </MenuList>
                                    </MenuPopover>
                                </Menu>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}

/**
 * Die Fehler des Servers auf Felder abbilden. Der Server meldet einen Wert
 * unter `values.<attribut-id>`, eine Tabellenzelle unter
 * `values.<attribut-id>.<zeile>.<spalte>`.
 */
function useAttributeErrors(errors: Record<string, string>): {
    fieldErrors: Record<number, string>;
    cellErrors: Record<number, Record<string, string>>;
} {
    return useMemo(() => {
        const fieldErrors: Record<number, string> = {};
        const cellErrors: Record<number, Record<string, string>> = {};

        Object.entries(errors).forEach(([key, message]) => {
            const cell = /^values\.(\d+)\.(\d+)\.(.+)$/.exec(key);

            if (cell) {
                const id = Number(cell[1]);
                cellErrors[id] = {
                    ...cellErrors[id],
                    [`${cell[2]}.${cell[3]}`]: message,
                };

                return;
            }

            const field = /^values\.(\d+)(?:\.\d+)?$/.exec(key);

            if (field) {
                fieldErrors[Number(field[1])] ??= message;
            }
        });

        return { fieldErrors, cellErrors };
    }, [errors]);
}

/** Die gespeicherten Produktwerte als Rasterwerte. */
function productValues(
    attributes: ProductAttribute[],
    attributeValues: Record<number, AttributeValue>,
): Record<number, AttributeValue> {
    const values: Record<number, AttributeValue> = {};

    attributes.forEach((attribute) => {
        values[attribute.id] = attributeValues[attribute.id] ?? null;
    });

    return values;
}

/** Die Attributwerte des Basisprodukts. */
export function ProductAttributesPanel({
    product,
    attributeGroups,
    attributes,
    attributeValues,
    canWrite,
}: {
    product: ProductHeader;
    attributeGroups: AttributeGroup[];
    attributes: ProductAttribute[];
    attributeValues: Record<number, AttributeValue>;
    canWrite: boolean;
}) {
    const styles = useStyles();
    // Reine Variantenattribute haben am Basisprodukt keinen Wert; sie erscheinen
    // nur in der Variante. Reiter, die dadurch leer werden, fallen weg.
    const productAttributes = useMemo(
        () =>
            attributes.filter(
                (attribute) => attribute.applies_to === 'product',
            ),
        [attributes],
    );
    const tabs = useMemo(
        () => buildAttributeTabs(attributeGroups, productAttributes),
        [attributeGroups, productAttributes],
    );
    const [activeTab, setActiveTab] = useState<string | null>(
        tabs[0]?.key ?? null,
    );
    // Aus den Props vorbelegt, damit das Raster schon im ersten Durchlauf die
    // gespeicherten Werte zeigt (und nicht kurz leer ist).
    const [values, setValues] = useState<Record<number, AttributeValue>>(() =>
        productValues(productAttributes, attributeValues),
    );
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!tabs.some((tab) => tab.key === activeTab)) {
            setActiveTab(tabs[0]?.key ?? null);
        }
    }, [tabs, activeTab]);

    // Neue Props übernehmen, solange nichts Ungespeichertes offen ist.
    useEffect(() => {
        if (dirty) {
            return;
        }

        setValues(productValues(productAttributes, attributeValues));
    }, [productAttributes, attributeValues, dirty]);

    const setValue = (attributeId: number, value: AttributeValue) => {
        setValues((previous) => ({ ...previous, [attributeId]: value }));
        setDirty(true);
    };

    const { fieldErrors, cellErrors } = useAttributeErrors(errors);

    const save = () => {
        setSaving(true);
        setErrors({});

        router.put(
            ProductController.updateAttributes.url(product.id),
            {
                attributes: productAttributePayload(productAttributes, values),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => setDirty(false),
                onError: (bag) => setErrors(bag),
                onFinish: () => setSaving(false),
            },
        );
    };

    if (attributes.length === 0) {
        return (
            <EmptyState>
                Dieser Basistyp führt noch keine Attribute. Sie werden unter
                „Produkt-Basistypen“ zugeordnet.
            </EmptyState>
        );
    }

    if (productAttributes.length === 0) {
        return (
            <EmptyState>
                Alle Attribute dieses Basistyps werden je Variante gepflegt.
                Wähle eine Variante, um sie zu bearbeiten.
            </EmptyState>
        );
    }

    return (
        <Stack gap="l">
            <AttributeTabBar
                tabs={tabs}
                activeTab={activeTab}
                onChange={setActiveTab}
            />

            <AttributeGrid
                tabs={tabs}
                activeTab={activeTab}
                values={values}
                onChange={setValue}
                canWrite={canWrite}
                errors={fieldErrors}
                cellErrors={cellErrors}
            />

            {Object.keys(errors).length > 0 && (
                <AlertError
                    errors={Object.values(errors)}
                    title="Die Werte wurden nicht gespeichert."
                />
            )}

            {canWrite && (
                <div className={styles.actions}>
                    <Button
                        appearance="primary"
                        onClick={save}
                        disabled={saving}
                        data-test="save-attributes-button"
                    >
                        {saving ? 'Speichern…' : 'Eigenschaften speichern'}
                    </Button>
                </div>
            )}
        </Stack>
    );
}

/** Ein Wert im Schreibformat des Vertrags. */
export type AttributeWrite = {
    attribute_id: number;
    value: AttributeValue;
};

/**
 * Der Schreibweg des Basisprodukts: nur Attribute mit `applies_to = product`.
 * Variantenattribute haben am Produkt keinen Wert — der Server würde sie
 * ignorieren.
 */
export function productAttributePayload(
    attributes: ProductAttribute[],
    values: Record<number, AttributeValue>,
): AttributeWrite[] {
    return attributes
        .filter((attribute) => attribute.applies_to === 'product')
        .map((attribute) => ({
            attribute_id: attribute.id,
            value: values[attribute.id] ?? null,
        }));
}

/**
 * Der Schreibweg einer Variante: reine Variantenattribute und die
 * Überschreibungen geerbter Produktattribute.
 */
export function variantAttributePayload(
    attributes: ProductAttribute[],
    ownValues: Set<number>,
    values: Record<number, AttributeValue>,
): AttributeWrite[] {
    return attributes
        .filter(
            (attribute) =>
                attribute.applies_to === 'variant' ||
                ownValues.has(attribute.id),
        )
        .map((attribute) => ({
            attribute_id: attribute.id,
            value: values[attribute.id] ?? null,
        }));
}

/** Zurücksetzen: ein leerer Wert löscht die Überschreibung. */
export function resetOverridePayload(attributeId: number): {
    attributes: AttributeWrite[];
} {
    return { attributes: [{ attribute_id: attributeId, value: null }] };
}

/**
 * Die Rasterwerte einer Variante: eigene Werte, sonst der geerbte Produktwert
 * (auch dann, wenn der Server keinen Eintrag liefert — das Feld ist dann leer
 * und gesperrt, bis es überschrieben wird).
 */
function variantValues(
    attributes: ProductAttribute[],
    resolved: Record<number, ResolvedValue>,
    attributeValues: Record<number, AttributeValue>,
): Record<number, AttributeValue> {
    const values: Record<number, AttributeValue> = {};

    attributes.forEach((attribute) => {
        const entry = resolved[attribute.id];
        const own = hasOwnValue(attribute, entry);

        values[attribute.id] = own
            ? (entry?.value ?? null)
            : attribute.applies_to === 'product'
              ? (attributeValues[attribute.id] ?? null)
              : (entry?.value ?? null);
    });

    return values;
}

/** Die Attribute, für die die Variante einen eigenen Wert hat. */
function variantOwnValueIds(
    attributes: ProductAttribute[],
    resolved: Record<number, ResolvedValue>,
): Set<number> {
    return new Set(
        attributes
            .filter((attribute) =>
                hasOwnValue(attribute, resolved[attribute.id]),
            )
            .map((attribute) => attribute.id),
    );
}

/** Nur Produktattribute können überschrieben werden; `inherited: false` = eigener Wert. */
function hasOwnValue(
    attribute: ProductAttribute,
    entry: ResolvedValue | undefined,
): boolean {
    return (
        attribute.applies_to === 'product' &&
        entry !== undefined &&
        entry.inherited === false
    );
}

/**
 * Die Werte einer Variante: eigene Werte, geerbte Produktwerte zum
 * Überschreiben und reine Variantenattribute.
 */
export function VariantAttributesPanel({
    product,
    variant,
    attributeGroups,
    attributes,
    attributeValues,
    canWrite,
}: {
    product: ProductHeader;
    variant: Variant;
    attributeGroups: AttributeGroup[];
    attributes: ProductAttribute[];
    attributeValues: Record<number, AttributeValue>;
    canWrite: boolean;
}) {
    const styles = useStyles();
    const tabs = useMemo(
        () => buildAttributeTabs(attributeGroups, attributes),
        [attributeGroups, attributes],
    );
    const [activeTab, setActiveTab] = useState<string | null>(
        tabs[0]?.key ?? null,
    );
    const resolved = variant.resolved_attribute_values;

    // Aus den Props vorbelegt, damit das Raster schon im ersten Durchlauf die
    // gespeicherten Werte und die Vererbung zeigt (und nicht kurz leer ist).
    const [values, setValues] = useState<Record<number, AttributeValue>>(() =>
        variantValues(attributes, resolved, attributeValues),
    );
    const [ownValues, setOwnValues] = useState<Set<number>>(() =>
        variantOwnValueIds(attributes, resolved),
    );
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!tabs.some((tab) => tab.key === activeTab)) {
            setActiveTab(tabs[0]?.key ?? null);
        }
    }, [tabs, activeTab]);

    // Neue Props übernehmen, solange nichts Ungespeichertes offen ist.
    useEffect(() => {
        if (dirty) {
            return;
        }

        setValues(variantValues(attributes, resolved, attributeValues));
        setOwnValues(variantOwnValueIds(attributes, resolved));
    }, [attributes, attributeValues, resolved, dirty]);

    const setValue = (attributeId: number, value: AttributeValue) => {
        setValues((previous) => ({ ...previous, [attributeId]: value }));
        setDirty(true);
    };

    const activateOverride = (attributeId: number) => {
        setOwnValues((previous) => new Set(previous).add(attributeId));
        setDirty(true);
    };

    const url = ProductVariantController.updateAttributes.url({
        product: product.id,
        variant: variant.id,
    });

    // Zurücksetzen schickt einen leeren Wert: der Produktwert gilt wieder.
    const resetOverride = (attributeId: number) => {
        setOwnValues((previous) => {
            const next = new Set(previous);
            next.delete(attributeId);

            return next;
        });
        setValues((previous) => ({
            ...previous,
            [attributeId]: attributeValues[attributeId] ?? null,
        }));

        router.put(url, resetOverridePayload(attributeId), {
            preserveScroll: true,
            preserveState: true,
            onError: (bag) => setErrors(bag),
        });
    };

    const save = () => {
        setSaving(true);
        setErrors({});

        router.put(
            url,
            {
                attributes: variantAttributePayload(
                    attributes,
                    ownValues,
                    values,
                ),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => setDirty(false),
                onError: (bag) => setErrors(bag),
                onFinish: () => setSaving(false),
            },
        );
    };

    const { fieldErrors, cellErrors } = useAttributeErrors(errors);

    if (attributes.length === 0) {
        return (
            <EmptyState>
                Dieser Basistyp führt noch keine Attribute. Sie werden unter
                „Produkt-Basistypen“ zugeordnet.
            </EmptyState>
        );
    }

    return (
        <Stack gap="l">
            <Body1 className={styles.muted}>
                Werte der Variante „{variant.name}“. Leere oder geerbte Felder
                gelten vom Produkt, bis sie überschrieben werden.
            </Body1>

            <AttributeTabBar
                tabs={tabs}
                activeTab={activeTab}
                onChange={setActiveTab}
            />

            <AttributeGrid
                tabs={tabs}
                activeTab={activeTab}
                values={values}
                onChange={setValue}
                canWrite={canWrite}
                overrideActive={ownValues}
                onActivateOverride={activateOverride}
                onReset={resetOverride}
                errors={fieldErrors}
                cellErrors={cellErrors}
            />

            {Object.keys(errors).length > 0 && (
                <AlertError
                    errors={Object.values(errors)}
                    title="Die Werte wurden nicht gespeichert."
                />
            )}

            {canWrite && (
                <div className={styles.actions}>
                    <Button
                        appearance="primary"
                        onClick={save}
                        disabled={saving}
                        data-test="save-variant-attributes-button"
                    >
                        {saving ? 'Speichern…' : 'Eigenschaften speichern'}
                    </Button>
                </div>
            )}
        </Stack>
    );
}

/** Variante anlegen oder umbenennen. */
function VariantDialog({
    product,
    variant,
    onClose,
}: {
    product: ProductHeader;
    variant: Variant | null;
    onClose: () => void;
}) {
    const form = useForm<{ name: string; sku: string }>({
        name: variant?.name ?? '',
        sku: variant?.sku ?? '',
    });

    const submit = () => {
        form.submit(
            variant
                ? ProductVariantController.update({
                      product: product.id,
                      variant: variant.id,
                  })
                : ProductVariantController.store({ product: product.id }),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <FormPanel
            title={variant ? 'Variante umbenennen' : 'Neue Variante'}
            description="Eine Variante hat eigene Attributwerte und erbt die übrigen vom Produkt."
            submitLabel={variant ? 'Speichern' : 'Anlegen'}
            processing={form.processing}
            submitTest="save-variant-button"
            onSubmit={submit}
            onClose={onClose}
        >
            <Field label="Name" required validationMessage={form.errors.name}>
                <Input
                    id="variant-name"
                    value={form.data.name}
                    onChange={(_, data) => form.setData('name', data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field label="SKU (optional)" validationMessage={form.errors.sku}>
                <Input
                    id="variant-sku"
                    value={form.data.sku}
                    onChange={(_, data) => form.setData('sku', data.value)}
                    autoComplete="off"
                />
            </Field>
        </FormPanel>
    );
}

function DeleteVariantDialog({
    product,
    variant,
    onClose,
}: {
    product: ProductHeader;
    variant: Variant | null;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        if (!variant) {
            return;
        }

        router.delete(
            ProductVariantController.destroy.url({
                product: product.id,
                variant: variant.id,
            }),
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () => onClose(),
                onError: (bag) => {
                    toast.error(
                        Object.values(bag)[0] ?? 'Löschen fehlgeschlagen.',
                    );
                    onClose();
                },
            },
        );
    };

    return (
        <ConfirmDialog
            open={variant !== null}
            title="Variante löschen?"
            processing={processing}
            confirmTest="confirm-delete-variant-button"
            onConfirm={confirm}
            onClose={onClose}
        >
            Die Variante „{variant?.name}“ wird mit ihren Attributwerten
            gelöscht. Das lässt sich nicht rückgängig machen.
        </ConfirmDialog>
    );
}

ProductShow.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: 'Produkte',
            href: index(),
        },
        {
            title: props.product.name,
            href: ProductController.show(props.product.id),
        },
    ],
});
