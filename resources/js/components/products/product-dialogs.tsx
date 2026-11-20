import { router, useForm } from '@inertiajs/react';
import {
    Dropdown,
    Field,
    Input,
    Option,
    Textarea,
} from '@fluentui/react-components';
import { useState } from 'react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { FormPanel } from '@/components/fluent/form-panel';
import { toast } from '@/lib/toast';

export type ProductTypeSummary = {
    id: number;
    key: string;
    label: string;
};

export type ProductRow = {
    id: number;
    product_type_id: number;
    name: string;
    sku: string | null;
    description: string | null;
    sort_order: number;
    variants_count: number;
    type: ProductTypeSummary | null;
};

/** Kopfdaten, die die Panels brauchen (Liste und Maske liefern sie beide). */
export type ProductHead = Pick<
    ProductRow,
    'id' | 'product_type_id' | 'name' | 'sku' | 'description'
>;

export function ProductDialog({
    product,
    productTypes,
    defaultTypeId,
    onClose,
}: {
    product: ProductHead | null;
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
        <FormPanel
            title={product ? `Stammdaten: ${product.name}` : 'Produkt anlegen'}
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
        </FormPanel>
    );
}

export function DeleteProductDialog({
    product,
    onClose,
}: {
    product: ProductHead | null;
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
