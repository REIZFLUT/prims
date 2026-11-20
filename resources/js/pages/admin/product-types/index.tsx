import { Head, Link, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import ProductTypeController from '@/actions/App/Http/Controllers/Admin/ProductTypeController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { index as attributesIndex } from '@/routes/admin/product-attributes';
import { index } from '@/routes/admin/product-types';

type ManagedType = {
    id: number;
    key: string;
    label: string;
    description: string | null;
    sort_order: number;
    products_count: number;
    group_ids: number[];
    attribute_ids: number[];
};

type AttributeGroup = {
    id: number;
    key: string;
    label: string;
    sort_order: number;
};

type Attribute = {
    id: number;
    group_id: number | null;
    key: string;
    label: string;
    type: string;
    applies_to: string;
    sort_order: number;
};

type Props = {
    types: ManagedType[];
    groups: AttributeGroup[];
    attributes: Attribute[];
};

export default function ProductTypesIndex({
    types,
    groups,
    attributes,
}: Props) {
    const { can } = usePermissions();
    const [editing, setEditing] = useState<ManagedType | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ManagedType | null>(null);

    return (
        <>
            <Head title="Produkt-Basistypen" />

            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Produkt-Basistypen"
                        description="Je Typ festlegen, welche Gruppen und Attribute seine Produkte haben"
                    />

                    {can('product_definitions.create') && (
                        <Button onClick={() => setEditing('new')}>
                            <Plus />
                            Basistyp anlegen
                        </Button>
                    )}
                </div>

                {types.length === 0 && (
                    <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Noch keine Basistypen. Attribute lassen sich auf der
                        Seite{' '}
                        <Link
                            href={attributesIndex()}
                            className="underline underline-offset-4"
                        >
                            Produkt-Attribute
                        </Link>{' '}
                        pflegen.
                    </p>
                )}

                <div className="grid gap-4 xl:grid-cols-2">
                    {types.map((type) => (
                        <TypeCard
                            key={type.id}
                            type={type}
                            groups={groups}
                            attributes={attributes}
                            onEdit={() => setEditing(type)}
                            onDelete={() => setDeleting(type)}
                        />
                    ))}
                </div>
            </div>

            {editing !== null && (
                <TypeDialog
                    type={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}

            <DeleteTypeDialog
                type={deleting}
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

function TypeCard({
    type,
    groups,
    attributes,
    onEdit,
    onDelete,
}: {
    type: ManagedType;
    groups: AttributeGroup[];
    attributes: Attribute[];
    onEdit: () => void;
    onDelete: () => void;
}) {
    const { can } = usePermissions();
    const editable = can('product_definitions.update');

    const [groupIds, setGroupIds] = useState<number[]>(type.group_ids);
    const [attributeIds, setAttributeIds] = useState<number[]>(
        type.attribute_ids,
    );

    // Nach dem Speichern kommen die Zuordnungen als neue Props zurück.
    const serverState = `${type.group_ids.join(',')}|${type.attribute_ids.join(',')}`;

    useEffect(() => {
        setGroupIds(type.group_ids);
        setAttributeIds(type.attribute_ids);
        // Absichtlich an der Serverreihenfolge aufgehängt: Inertia liefert bei
        // jedem Rendern neue Arrays, die sonst endlos neu gesetzt würden.
    }, [serverState]);

    const loose = attributes.filter((attribute) => attribute.group_id === null);

    const toggleGroup = (id: number) => {
        setGroupIds((current) =>
            current.includes(id)
                ? current.filter((entry) => entry !== id)
                : [...current, id],
        );
    };

    const toggleAttribute = (id: number) => {
        setAttributeIds((current) =>
            current.includes(id)
                ? current.filter((entry) => entry !== id)
                : [...current, id],
        );
    };

    const dirty =
        !hasSameIds(groupIds, type.group_ids) ||
        !hasSameIds(attributeIds, type.attribute_ids);

    const save = () => {
        router.put(
            ProductTypeController.updateAssignments.url(type.id),
            { group_ids: groupIds, attribute_ids: attributeIds },
            {
                preserveScroll: true,
                onError: (errors) =>
                    toast.error(
                        Object.values(errors)[0] ?? 'Speichern fehlgeschlagen.',
                    ),
            },
        );
    };

    return (
        <div
            className="flex flex-col gap-4 rounded-xl border border-sidebar-border/70 p-4 dark:border-sidebar-border"
            data-test={`type-card-${type.key}`}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-medium">
                        {type.label}
                        <Badge variant="outline">{type.key}</Badge>
                    </div>
                    {type.description && (
                        <p className="text-sm text-muted-foreground">
                            {type.description}
                        </p>
                    )}
                </div>

                <div className="flex shrink-0 gap-1">
                    {can('product_definitions.update') && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onEdit}
                            aria-label={`${type.label} bearbeiten`}
                        >
                            <Pencil />
                        </Button>
                    )}
                    {can('product_definitions.delete') && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onDelete}
                            aria-label={`${type.label} löschen`}
                        >
                            <Trash2 />
                        </Button>
                    )}
                </div>
            </div>

            <p className="text-xs text-muted-foreground">
                {type.products_count === 1
                    ? '1 Produkt'
                    : `${type.products_count} Produkte`}
            </p>

            <div className="space-y-3 rounded-lg border p-3">
                <p className="text-xs font-medium text-muted-foreground">
                    Zuordnung
                </p>

                {groups.length === 0 && loose.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        Es gibt noch keine Gruppen oder Attribute.
                    </p>
                )}

                {groups.map((group) => {
                    const groupAttributes = attributes.filter(
                        (attribute) => attribute.group_id === group.id,
                    );
                    const selected = groupIds.includes(group.id);
                    const dropped = groupAttributes.filter((attribute) =>
                        attributeIds.includes(attribute.id),
                    ).length;

                    return (
                        <div key={group.id} className="space-y-2">
                            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                                <Checkbox
                                    checked={selected}
                                    disabled={!editable}
                                    onCheckedChange={() =>
                                        toggleGroup(group.id)
                                    }
                                    aria-label={`Gruppe ${group.label}`}
                                    data-test={`group-${type.key}-${group.key}`}
                                />
                                {group.label}
                            </label>

                            <div className="ml-6 space-y-1.5">
                                {groupAttributes.length === 0 && (
                                    <p className="text-xs text-muted-foreground">
                                        Keine Attribute in dieser Gruppe.
                                    </p>
                                )}

                                {groupAttributes.map((attribute) => (
                                    <label
                                        key={attribute.id}
                                        className="flex cursor-pointer items-center gap-2 text-sm"
                                    >
                                        <Checkbox
                                            checked={attributeIds.includes(
                                                attribute.id,
                                            )}
                                            disabled={!editable || !selected}
                                            onCheckedChange={() =>
                                                toggleAttribute(attribute.id)
                                            }
                                            aria-label={`Attribut ${attribute.label}`}
                                            data-test={`attribute-${type.key}-${attribute.key}`}
                                        />
                                        <span
                                            className={
                                                selected
                                                    ? undefined
                                                    : 'text-muted-foreground'
                                            }
                                        >
                                            {attribute.label}
                                        </span>
                                    </label>
                                ))}

                                {!selected && dropped > 0 && (
                                    <p className="text-xs text-muted-foreground">
                                        {dropped === 1
                                            ? '1 Attribut fällt beim Speichern heraus.'
                                            : `${dropped} Attribute fallen beim Speichern heraus.`}
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}

                {loose.length > 0 && (
                    <div className="space-y-2">
                        <p className="text-sm font-medium">Allgemein</p>
                        <div className="ml-6 space-y-1.5">
                            {loose.map((attribute) => (
                                <label
                                    key={attribute.id}
                                    className="flex cursor-pointer items-center gap-2 text-sm"
                                >
                                    <Checkbox
                                        checked={attributeIds.includes(
                                            attribute.id,
                                        )}
                                        disabled={!editable}
                                        onCheckedChange={() =>
                                            toggleAttribute(attribute.id)
                                        }
                                        aria-label={`Attribut ${attribute.label}`}
                                        data-test={`attribute-${type.key}-${attribute.key}`}
                                    />
                                    {attribute.label}
                                </label>
                            ))}
                        </div>
                    </div>
                )}

                {editable && (
                    <div className="flex items-center gap-3">
                        <Button
                            size="sm"
                            onClick={save}
                            disabled={!dirty}
                            data-test={`save-assignments-${type.key}`}
                        >
                            Zuordnungen speichern
                        </Button>
                        {dirty && (
                            <span className="text-xs text-muted-foreground">
                                Noch nicht gespeichert
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function TypeDialog({
    type,
    onClose,
}: {
    type: ManagedType | null;
    onClose: () => void;
}) {
    const form = useForm({
        key: type?.key ?? '',
        label: type?.label ?? '',
        description: type?.description ?? '',
    });

    const [keyTouched, setKeyTouched] = useState(type !== null);

    const setLabel = (label: string) => {
        form.setData((data) => ({
            ...data,
            label,
            key: keyTouched ? data.key : slugify(label),
        }));
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const options = { preserveScroll: true, onSuccess: () => onClose() };

        if (type) {
            form.put(ProductTypeController.update.url(type.id), options);
        } else {
            form.post(ProductTypeController.store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-6">
                    <DialogHeader>
                        <DialogTitle>
                            {type ? 'Basistyp bearbeiten' : 'Basistyp anlegen'}
                        </DialogTitle>
                        <DialogDescription>
                            Der Basistyp bestimmt, welche Gruppen und Attribute
                            ein Produkt hat.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="type-label">Bezeichnung</Label>
                        <Input
                            id="type-label"
                            value={form.data.label}
                            onChange={(event) => setLabel(event.target.value)}
                            required
                            autoComplete="off"
                        />
                        <InputError message={form.errors.label} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="type-key">Schlüssel (technisch)</Label>
                        <Input
                            id="type-key"
                            value={form.data.key}
                            onChange={(event) => {
                                setKeyTouched(true);
                                form.setData('key', event.target.value);
                            }}
                            required
                            autoComplete="off"
                        />
                        <InputError message={form.errors.key} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="type-description">Beschreibung</Label>
                        <textarea
                            id="type-description"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            rows={2}
                            className="min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
                        <Button type="submit" disabled={form.processing}>
                            {type ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function DeleteTypeDialog({
    type,
    onClose,
}: {
    type: ManagedType | null;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        if (!type) {
            return;
        }

        router.delete(ProductTypeController.destroy.url(type.id), {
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
            open={type !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Basistyp löschen?</DialogTitle>
                    <DialogDescription>
                        Der Basistyp „{type?.label}“ wird gelöscht. Das geht
                        nur, solange ihn kein Produkt verwendet.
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
                    >
                        Löschen
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function hasSameIds(a: number[], b: number[]): boolean {
    if (a.length !== b.length) {
        return false;
    }

    const sortedA = [...a].sort((left, right) => left - right);
    const sortedB = [...b].sort((left, right) => left - right);

    return sortedA.every((id, position) => id === sortedB[position]);
}

function slugify(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

ProductTypesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Produkt-Basistypen',
            href: index(),
        },
    ],
};
