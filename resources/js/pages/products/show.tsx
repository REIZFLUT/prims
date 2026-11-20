import { Head, router, useForm } from '@inertiajs/react';
import { Layers, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from '@/lib/toast';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import ProductVariantController from '@/actions/App/Http/Controllers/ProductVariantController';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import type { AttributeValue } from '@/components/products/attribute-field';
import {
    AttributeGrid,
    AttributeTabBar,
    buildAttributeTabs,
    type AttributeGroup,
    type ProductAttribute,
} from '@/components/products/attribute-tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermissions } from '@/hooks/use-permissions';
import { index } from '@/routes/products';

type ProductTypeSummary = {
    id: number;
    key: string;
    label: string;
};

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
    attributeGroups: AttributeGroup[];
    attributes: ProductAttribute[];
    attributeValues: Record<number, AttributeValue>;
    variants: Variant[];
    attributeTypes: Record<string, string>;
};

export default function ProductShow({
    product,
    attributeGroups,
    attributes,
    attributeValues,
    variants,
}: Props) {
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

            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight">
                            {product.name}
                        </h1>
                        <p className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                            <Badge variant="outline">
                                {product.type?.label ?? 'Ohne Basistyp'}
                            </Badge>
                            {product.sku && <span>SKU: {product.sku}</span>}
                        </p>
                        {product.description && (
                            <p className="max-w-2xl text-sm text-muted-foreground">
                                {product.description}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-6 lg:flex-row">
                    <VariantSelector
                        variants={variants}
                        selectedVariantId={selectedVariantId}
                        onSelect={setSelectedVariantId}
                        onCreate={() => setVariantDialog('new')}
                        onEdit={setVariantDialog}
                        onDelete={setDeletingVariant}
                    />

                    <section className="min-w-0 flex-1 rounded-xl border p-4 lg:p-6">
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
                    </section>
                </div>
            </div>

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
    const { can } = usePermissions();
    const canWrite = can('products.update');
    const canDelete = can('products.delete');

    return (
        <aside className="w-full shrink-0 lg:w-72">
            <div className="overflow-hidden rounded-xl border">
                <button
                    type="button"
                    data-test="select-product"
                    onClick={() => onSelect(null)}
                    className={`flex w-full items-center gap-2 border-b px-4 py-3 text-left text-sm font-medium transition-colors ${
                        selectedVariantId === null
                            ? 'bg-muted'
                            : 'hover:bg-muted/50'
                    }`}
                >
                    <Package className="size-4 shrink-0" />
                    Basisprodukt
                </button>

                <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-1">
                    <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Varianten
                    </span>
                    {can('products.create') && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label="Variante anlegen"
                            data-test="new-variant-button"
                            onClick={onCreate}
                        >
                            <Plus />
                        </Button>
                    )}
                </div>

                {variants.length === 0 ? (
                    <p className="px-4 pb-4 text-xs text-muted-foreground">
                        Noch keine Varianten.
                    </p>
                ) : (
                    <div className="pb-2">
                        {variants.map((variant) => (
                            <div
                                key={variant.id}
                                className={`flex items-center justify-between gap-1 px-2 py-1 text-sm transition-colors ${
                                    selectedVariantId === variant.id
                                        ? 'bg-muted'
                                        : 'hover:bg-muted/50'
                                }`}
                            >
                                <button
                                    type="button"
                                    data-test={`select-variant-${variant.id}`}
                                    onClick={() => onSelect(variant.id)}
                                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1 text-left"
                                >
                                    <Layers className="size-4 shrink-0" />
                                    <span className="truncate">
                                        {variant.name}
                                    </span>
                                </button>

                                {canWrite && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-7"
                                        aria-label={`${variant.name} umbenennen`}
                                        onClick={() => onEdit(variant)}
                                    >
                                        <Pencil />
                                    </Button>
                                )}
                                {canDelete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-7"
                                        aria-label={`${variant.name} löschen`}
                                        onClick={() => onDelete(variant)}
                                    >
                                        <Trash2 />
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </aside>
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
            <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                Dieser Basistyp führt noch keine Attribute. Sie werden unter
                „Produkt-Basistypen“ zugeordnet.
            </p>
        );
    }

    if (productAttributes.length === 0) {
        return (
            <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                Alle Attribute dieses Basistyps werden je Variante gepflegt.
                Wähle eine Variante, um sie zu bearbeiten.
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-5">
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
                <div className="flex justify-end">
                    <Button
                        onClick={save}
                        disabled={saving}
                        data-test="save-attributes-button"
                    >
                        {saving ? 'Speichern…' : 'Eigenschaften speichern'}
                    </Button>
                </div>
            )}
        </div>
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
            <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                Dieser Basistyp führt noch keine Attribute. Sie werden unter
                „Produkt-Basistypen“ zugeordnet.
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-5">
            <p className="text-sm text-muted-foreground">
                Werte der Variante „{variant.name}“. Leere oder geerbte Felder
                gelten vom Produkt, bis sie überschrieben werden.
            </p>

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
                <div className="flex justify-end">
                    <Button
                        onClick={save}
                        disabled={saving}
                        data-test="save-variant-attributes-button"
                    >
                        {saving ? 'Speichern…' : 'Eigenschaften speichern'}
                    </Button>
                </div>
            )}
        </div>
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

    const submit = (event: FormEvent) => {
        event.preventDefault();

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
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-5">
                    <DialogHeader>
                        <DialogTitle>
                            {variant ? 'Variante umbenennen' : 'Neue Variante'}
                        </DialogTitle>
                        <DialogDescription>
                            Eine Variante hat eigene Attributwerte und erbt die
                            übrigen vom Produkt.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="variant-name">Name</Label>
                        <Input
                            id="variant-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            required
                            autoComplete="off"
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="variant-sku">SKU (optional)</Label>
                        <Input
                            id="variant-sku"
                            value={form.data.sku}
                            onChange={(event) =>
                                form.setData('sku', event.target.value)
                            }
                            autoComplete="off"
                        />
                        <InputError message={form.errors.sku} />
                    </div>

                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                        >
                            Abbrechen
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            data-test="save-variant-button"
                        >
                            {variant ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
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
        <Dialog
            open={variant !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Variante löschen?</DialogTitle>
                    <DialogDescription>
                        Die Variante „{variant?.name}“ wird mit ihren
                        Attributwerten gelöscht. Das lässt sich nicht rückgängig
                        machen.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2">
                    <Button variant="secondary" onClick={onClose}>
                        Abbrechen
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={confirm}
                        disabled={processing}
                        data-test="confirm-delete-variant-button"
                    >
                        Löschen
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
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
