import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowRight,
    Layers,
    Package,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from '@/lib/toast';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { usePermissions } from '@/hooks/use-permissions';
import { index as productTypesIndex } from '@/routes/admin/product-types';
import { index } from '@/routes/products';

const TEXTAREA_CLASS =
    'min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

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

export default function ProductsIndex({ products, productTypes }: Props) {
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

    return (
        <>
            <Head title="Produkte" />

            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Produkte"
                        description="Produkte mit Basistyp, Varianten und Attributwerten"
                    />

                    {canCreate && (
                        <Button
                            onClick={() => setEditing('new')}
                            disabled={productTypes.length === 0}
                            title={
                                productTypes.length === 0
                                    ? 'Zuerst einen Produkt-Basistyp anlegen.'
                                    : undefined
                            }
                            data-test="new-product-button"
                        >
                            <Plus />
                            Produkt anlegen
                        </Button>
                    )}
                </div>

                {productTypes.length === 0 && (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Es gibt noch keinen Produkt-Basistyp. Ein Produkt lässt
                        sich erst anlegen, wenn ein Basistyp definiert ist.
                        {can('product_definitions.view') && (
                            <>
                                {' '}
                                <Link
                                    href={productTypesIndex()}
                                    className="underline"
                                >
                                    Zu den Produkt-Basistypen
                                </Link>
                            </>
                        )}
                    </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger
                            id="product-type-filter"
                            className="w-64"
                            data-test="type-filter"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL_TYPES}>
                                Alle Basistypen
                            </SelectItem>
                            {productTypes.map((type) => (
                                <SelectItem
                                    key={type.id}
                                    value={String(type.id)}
                                >
                                    {type.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <span className="text-sm text-muted-foreground">
                        {visible.length === 1
                            ? '1 Produkt'
                            : `${visible.length} Produkte`}
                    </span>
                </div>

                {products.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16">
                        <Package className="size-8 text-muted-foreground" />
                        <p className="text-muted-foreground">
                            Noch keine Produkte vorhanden.
                        </p>
                        {canCreate && productTypes.length > 0 && (
                            <Button onClick={() => setEditing('new')}>
                                <Plus />
                                Erstes Produkt anlegen
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium">
                                        Name
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium">
                                        SKU
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium">
                                        Basistyp
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium">
                                        Varianten
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Aktionen
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {visible.length === 0 && (
                                    <tr className="border-t">
                                        <td
                                            colSpan={5}
                                            className="px-4 py-8 text-center text-muted-foreground"
                                        >
                                            Kein Produkt dieses Basistyps.
                                        </td>
                                    </tr>
                                )}

                                {visible.map((product) => (
                                    <tr
                                        key={product.id}
                                        data-test={`product-row-${product.id}`}
                                        onClick={() =>
                                            router.visit(
                                                ProductController.show.url(
                                                    product.id,
                                                ),
                                            )
                                        }
                                        className="cursor-pointer border-t transition-colors hover:bg-muted/40"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2 font-medium">
                                                <Package className="size-4 text-muted-foreground" />
                                                <Link
                                                    href={ProductController.show.url(
                                                        product.id,
                                                    )}
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                    className="hover:underline"
                                                >
                                                    {product.name}
                                                </Link>
                                            </div>
                                            {product.description && (
                                                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                                    {product.description}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {product.sku ?? '–'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {product.type ? (
                                                <Badge variant="outline">
                                                    {product.type.label}
                                                </Badge>
                                            ) : (
                                                '–'
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                                <Layers className="size-3.5" />
                                                {product.variants_count}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div
                                                className="flex items-center justify-end gap-1"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                {can('products.update') && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`${product.name} bearbeiten`}
                                                        onClick={() =>
                                                            setEditing(product)
                                                        }
                                                    >
                                                        <Pencil />
                                                    </Button>
                                                )}
                                                {can('products.delete') && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`${product.name} löschen`}
                                                        onClick={() =>
                                                            setDeleting(product)
                                                        }
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`${product.name} öffnen`}
                                                    asChild
                                                >
                                                    <Link
                                                        href={ProductController.show.url(
                                                            product.id,
                                                        )}
                                                    >
                                                        <ArrowRight />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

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

    const submit = (event: FormEvent) => {
        event.preventDefault();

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
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-5">
                    <DialogHeader>
                        <DialogTitle>
                            {product ? 'Produkt bearbeiten' : 'Produkt anlegen'}
                        </DialogTitle>
                        <DialogDescription>
                            {product
                                ? 'Name, SKU und Beschreibung des Produkts. Die Attributwerte stehen in der Produktmaske.'
                                : 'Basistyp und Name legen fest, welche Attribute die Produktmaske zeigt.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="product-type">Basistyp</Label>
                        <Select
                            value={form.data.product_type_id}
                            onValueChange={(value) =>
                                form.setData('product_type_id', value)
                            }
                        >
                            <SelectTrigger
                                id="product-type"
                                className="w-full"
                                data-test="product-type-select"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {productTypes.map((type) => (
                                    <SelectItem
                                        key={type.id}
                                        value={String(type.id)}
                                    >
                                        {type.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.product_type_id} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="product-name">Name</Label>
                        <Input
                            id="product-name"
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
                        <Label htmlFor="product-sku">SKU (optional)</Label>
                        <Input
                            id="product-sku"
                            value={form.data.sku}
                            onChange={(event) =>
                                form.setData('sku', event.target.value)
                            }
                            autoComplete="off"
                        />
                        <InputError message={form.errors.sku} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="product-description">
                            Beschreibung (optional)
                        </Label>
                        <textarea
                            id="product-description"
                            rows={3}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            className={TEXTAREA_CLASS}
                        />
                        <InputError message={form.errors.description} />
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
                            data-test="save-product-button"
                        >
                            {product ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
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
        <Dialog
            open={product !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Produkt löschen?</DialogTitle>
                    <DialogDescription>
                        Das Produkt „{product?.name}“ wird mit allen Varianten
                        und Attributwerten gelöscht. Das lässt sich nicht
                        rückgängig machen.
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
                        data-test="confirm-delete-product-button"
                    >
                        Löschen
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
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
