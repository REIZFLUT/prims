import { Head, router, useForm } from '@inertiajs/react';
import {
    GripVertical,
    Layers,
    ListTree,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DragEvent, FormEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import ProductAttributeController from '@/actions/App/Http/Controllers/Admin/ProductAttributeController';
import ProductAttributeGroupController from '@/actions/App/Http/Controllers/Admin/ProductAttributeGroupController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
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
import { index } from '@/routes/admin/product-attributes';

type AttributeGroup = {
    id: number;
    key: string;
    label: string;
    sort_order: number;
};

type TableColumn = {
    key: string;
    label: string;
    type: string;
    unit?: string | null;
    options?: string[] | null;
};

type ManagedAttribute = {
    id: number;
    group_id: number | null;
    key: string;
    label: string;
    description: string | null;
    type: string;
    options: string[] | { columns?: TableColumn[] } | null;
    unit: string | null;
    applies_to: string;
    sort_order: number;
};

type Props = {
    groups: AttributeGroup[];
    attributes: ManagedAttribute[];
    attributeTypes: Record<string, string>;
    columnTypes: Record<string, string>;
    appliesTo: Record<string, string>;
};

type DragHandlers = {
    isDragging: boolean;
    isDropTarget: boolean;
    onDragStart: (event: DragEvent<HTMLDivElement>) => void;
    onDragOver: (event: DragEvent<HTMLDivElement>) => void;
    onDrop: (event: DragEvent<HTMLDivElement>) => void;
    onDragEnd: () => void;
};

const TEXTAREA_CLASS =
    'min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function ProductAttributesIndex({
    groups,
    attributes,
    attributeTypes,
    columnTypes,
    appliesTo,
}: Props) {
    const { can } = usePermissions();

    const [groupDialog, setGroupDialog] = useState<
        AttributeGroup | 'new' | null
    >(null);
    const [attributeDialog, setAttributeDialog] = useState<
        ManagedAttribute | 'new' | null
    >(null);
    const [deletingGroup, setDeletingGroup] = useState<AttributeGroup | null>(
        null,
    );
    const [deletingAttribute, setDeletingAttribute] =
        useState<ManagedAttribute | null>(null);

    const sortableGroups = useSortable(groups, (ordered, rollback) => {
        router.post(
            ProductAttributeGroupController.reorder.url(),
            {
                groups: ordered.map((group, position) => ({
                    id: group.id,
                    sort_order: position,
                })),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => {
                    rollback();
                    toast.error('Reihenfolge konnte nicht gespeichert werden.');
                },
            },
        );
    });

    const sortableAttributes = useSortable(attributes, (ordered, rollback) => {
        router.post(
            ProductAttributeController.reorder.url(),
            {
                attributes: ordered.map((attribute, position) => ({
                    id: attribute.id,
                    sort_order: position,
                })),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => {
                    rollback();
                    toast.error('Reihenfolge konnte nicht gespeichert werden.');
                },
            },
        );
    });

    const groupLabelById = new Map(
        groups.map((group) => [group.id, group.label]),
    );

    return (
        <>
            <Head title="Produkt-Attribute" />

            <div className="flex flex-col gap-6 p-4">
                <Heading
                    title="Produkt-Attribute"
                    description="Gruppen (Reiter der Produktmaske) und Attribute für alle Basistypen. Die Reihenfolge lässt sich per Drag & Drop ändern."
                />

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                            <div className="flex items-center gap-2">
                                <Layers className="size-4" />
                                <h2 className="font-semibold">
                                    Attributgruppen
                                </h2>
                            </div>
                            {can('product_definitions.create') && (
                                <Button
                                    size="sm"
                                    onClick={() => setGroupDialog('new')}
                                >
                                    <Plus />
                                    Neu
                                </Button>
                            )}
                        </div>

                        {sortableGroups.list.length === 0 ? (
                            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                                Noch keine Attributgruppen.
                            </p>
                        ) : (
                            <div {...sortableGroups.listProps}>
                                {sortableGroups.list.map((group) => (
                                    <DefinitionRow
                                        key={group.id}
                                        primary={group.label}
                                        secondary={group.key}
                                        drag={sortableGroups.rowProps(group)}
                                        onEdit={() => setGroupDialog(group)}
                                        onDelete={() => setDeletingGroup(group)}
                                    />
                                ))}
                                {sortableGroups.showEndIndicator && (
                                    <div className="h-0.5 bg-primary" />
                                )}
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                            <div className="flex items-center gap-2">
                                <ListTree className="size-4" />
                                <h2 className="font-semibold">Attribute</h2>
                            </div>
                            {can('product_definitions.create') && (
                                <Button
                                    size="sm"
                                    onClick={() => setAttributeDialog('new')}
                                >
                                    <Plus />
                                    Neu
                                </Button>
                            )}
                        </div>

                        {sortableAttributes.list.length === 0 ? (
                            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                                Noch keine Attribute.
                            </p>
                        ) : (
                            <div {...sortableAttributes.listProps}>
                                {sortableAttributes.list.map((attribute) => (
                                    <DefinitionRow
                                        key={attribute.id}
                                        primary={attribute.label}
                                        secondary={
                                            <>
                                                {attributeTypes[
                                                    attribute.type
                                                ] ?? attribute.type}{' '}
                                                ·{' '}
                                                {attribute.group_id === null
                                                    ? 'Allgemein'
                                                    : (groupLabelById.get(
                                                          attribute.group_id,
                                                      ) ?? '–')}{' '}
                                                ·{' '}
                                                {appliesTo[
                                                    attribute.applies_to
                                                ] ?? attribute.applies_to}{' '}
                                                ·{' '}
                                                <span className="font-mono">
                                                    {attribute.key}
                                                </span>
                                            </>
                                        }
                                        drag={sortableAttributes.rowProps(
                                            attribute,
                                        )}
                                        onEdit={() =>
                                            setAttributeDialog(attribute)
                                        }
                                        onDelete={() =>
                                            setDeletingAttribute(attribute)
                                        }
                                    />
                                ))}
                                {sortableAttributes.showEndIndicator && (
                                    <div className="h-0.5 bg-primary" />
                                )}
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {groupDialog !== null && (
                <GroupDialog
                    group={groupDialog === 'new' ? null : groupDialog}
                    onClose={() => setGroupDialog(null)}
                />
            )}

            {attributeDialog !== null && (
                <AttributeDialog
                    attribute={
                        attributeDialog === 'new' ? null : attributeDialog
                    }
                    groups={groups}
                    attributeTypes={attributeTypes}
                    columnTypes={columnTypes}
                    appliesTo={appliesTo}
                    onClose={() => setAttributeDialog(null)}
                />
            )}

            <DeleteDialog
                title="Attributgruppe löschen?"
                description={
                    deletingGroup
                        ? `Die Gruppe „${deletingGroup.label}“ wird gelöscht. Ihre Attribute bleiben erhalten und rutschen nach „Allgemein“.`
                        : ''
                }
                url={
                    deletingGroup
                        ? ProductAttributeGroupController.destroy.url(
                              deletingGroup.id,
                          )
                        : null
                }
                onClose={() => setDeletingGroup(null)}
            />

            <DeleteDialog
                title="Attribut löschen?"
                description={
                    deletingAttribute
                        ? `Das Attribut „${deletingAttribute.label}“ wird gelöscht. Das geht nur, solange keine Werte daran hängen.`
                        : ''
                }
                url={
                    deletingAttribute
                        ? ProductAttributeController.destroy.url(
                              deletingAttribute.id,
                          )
                        : null
                }
                onClose={() => setDeletingAttribute(null)}
            />
        </>
    );
}

/**
 * Drag & Drop für eine Definitionsliste: die Reihenfolge wird sofort angezeigt,
 * als Ganzes gespeichert und bei einem Fehler zurückgenommen.
 */
function useSortable<T extends { id: number }>(
    items: T[],
    persist: (ordered: T[], rollback: () => void) => void,
) {
    const [list, setList] = useState<T[]>(items);
    const [draggedId, setDraggedId] = useState<number | null>(null);
    const [dropBeforeId, setDropBeforeId] = useState<number | null>(null);
    const [dropAtEnd, setDropAtEnd] = useState(false);

    // An der id-Reihenfolge aufgehängt: Inertia liefert bei jedem Rendern frische
    // Arrays, über die sich das sonst endlos neu setzen würde.
    const serverOrder = items.map((item) => item.id).join(',');

    useEffect(() => {
        setList(items);
    }, [serverOrder]);

    const reset = () => {
        setDraggedId(null);
        setDropBeforeId(null);
        setDropAtEnd(false);
    };

    const move = (beforeId: number | null) => {
        const dragged = list.find((item) => item.id === draggedId);

        reset();

        if (!dragged) {
            return;
        }

        const rest = list.filter((item) => item.id !== draggedId);
        const target =
            beforeId === null
                ? -1
                : rest.findIndex((item) => item.id === beforeId);
        const at = target === -1 ? rest.length : target;
        const ordered = [...rest.slice(0, at), dragged, ...rest.slice(at)];

        if (ordered.every((item, position) => item.id === list[position].id)) {
            return;
        }

        const previous = list;

        setList(ordered);
        persist(ordered, () => setList(previous));
    };

    const rowProps = (item: T): DragHandlers => ({
        isDragging: draggedId === item.id,
        isDropTarget: dropBeforeId === item.id && draggedId !== item.id,
        onDragStart: (event) => {
            setDraggedId(item.id);
            event.dataTransfer.setData('text/plain', String(item.id));
            event.dataTransfer.effectAllowed = 'move';
        },
        onDragOver: (event) => {
            if (draggedId === null) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
            setDropBeforeId(item.id);
            setDropAtEnd(false);
        },
        onDrop: (event) => {
            event.preventDefault();
            event.stopPropagation();
            move(item.id);
        },
        onDragEnd: reset,
    });

    const listProps = {
        onDragOver: (event: DragEvent<HTMLDivElement>) => {
            if (draggedId === null) {
                return;
            }

            event.preventDefault();
            setDropBeforeId(null);
            setDropAtEnd(true);
        },
        onDrop: (event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            move(null);
        },
    };

    return {
        list,
        listProps,
        rowProps,
        showEndIndicator: dropAtEnd && draggedId !== null,
    };
}

function DefinitionRow({
    primary,
    secondary,
    drag,
    onEdit,
    onDelete,
}: {
    primary: ReactNode;
    secondary: ReactNode;
    drag: DragHandlers;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const { can } = usePermissions();
    const { isDragging, isDropTarget, ...handlers } = drag;

    return (
        <div
            draggable
            {...handlers}
            className={`flex cursor-grab items-center justify-between gap-2 border-b px-4 py-3 last:border-0 active:cursor-grabbing ${
                isDragging ? 'opacity-40' : ''
            } ${isDropTarget ? 'border-t-2 border-t-primary' : ''}`}
        >
            <div className="flex min-w-0 items-center gap-2">
                <GripVertical className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{primary}</p>
                    <p className="truncate text-xs text-muted-foreground">
                        {secondary}
                    </p>
                </div>
            </div>

            <div className="flex shrink-0 gap-1">
                {can('product_definitions.update') && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onEdit}
                        aria-label="Bearbeiten"
                    >
                        <Pencil />
                    </Button>
                )}
                {can('product_definitions.delete') && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onDelete}
                        aria-label="Löschen"
                    >
                        <Trash2 />
                    </Button>
                )}
            </div>
        </div>
    );
}

function GroupDialog({
    group,
    onClose,
}: {
    group: AttributeGroup | null;
    onClose: () => void;
}) {
    const form = useForm({
        key: group?.key ?? '',
        label: group?.label ?? '',
    });

    const [keyTouched, setKeyTouched] = useState(group !== null);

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

        if (group) {
            form.put(
                ProductAttributeGroupController.update.url(group.id),
                options,
            );
        } else {
            form.post(ProductAttributeGroupController.store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-6">
                    <DialogHeader>
                        <DialogTitle>
                            {group
                                ? 'Attributgruppe bearbeiten'
                                : 'Attributgruppe anlegen'}
                        </DialogTitle>
                        <DialogDescription>
                            Eine Gruppe ist ein Reiter in der Produktmaske.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="group-label">Bezeichnung</Label>
                        <Input
                            id="group-label"
                            value={form.data.label}
                            onChange={(event) => setLabel(event.target.value)}
                            required
                            autoComplete="off"
                        />
                        <InputError message={form.errors.label} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="group-key">Schlüssel (technisch)</Label>
                        <Input
                            id="group-key"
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

                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                        >
                            Abbrechen
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {group ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

type ColumnDraft = {
    label: string;
    key: string;
    type: string;
    unit: string;
    options: string;
    keyTouched: boolean;
};

type AttributeValues = {
    key: string;
    label: string;
    description: string;
    type: string;
    group_id: string;
    unit: string;
    applies_to: string;
    optionsText: string;
    columns: ColumnDraft[];
};

function AttributeDialog({
    attribute,
    groups,
    attributeTypes,
    columnTypes,
    appliesTo,
    onClose,
}: {
    attribute: ManagedAttribute | null;
    groups: AttributeGroup[];
    attributeTypes: Record<string, string>;
    columnTypes: Record<string, string>;
    appliesTo: Record<string, string>;
    onClose: () => void;
}) {
    const [values, setValues] = useState<AttributeValues>(() => ({
        key: attribute?.key ?? '',
        label: attribute?.label ?? '',
        description: attribute?.description ?? '',
        type: attribute?.type ?? 'text',
        group_id: attribute?.group_id != null ? String(attribute.group_id) : '',
        unit: attribute?.unit ?? '',
        applies_to: attribute?.applies_to ?? 'product',
        optionsText:
            attribute && Array.isArray(attribute.options)
                ? attribute.options.join('\n')
                : '',
        columns:
            attribute && !Array.isArray(attribute.options)
                ? (attribute.options?.columns ?? []).map((column) => ({
                      label: column.label,
                      key: column.key,
                      type: column.type,
                      unit: column.unit ?? '',
                      options: (column.options ?? []).join('\n'),
                      keyTouched: true,
                  }))
                : [],
    }));

    const [keyTouched, setKeyTouched] = useState(attribute !== null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const set = <K extends keyof AttributeValues>(
        field: K,
        value: AttributeValues[K],
    ) => setValues((current) => ({ ...current, [field]: value }));

    const setLabel = (label: string) =>
        setValues((current) => ({
            ...current,
            label,
            key: keyTouched ? current.key : slugify(label),
        }));

    const addColumn = () =>
        setValues((current) => ({
            ...current,
            columns: [
                ...current.columns,
                {
                    label: '',
                    key: '',
                    type: 'text',
                    unit: '',
                    options: '',
                    keyTouched: false,
                },
            ],
        }));

    const updateColumn = (index: number, patch: Partial<ColumnDraft>) =>
        setValues((current) => ({
            ...current,
            columns: current.columns.map((column, position) =>
                position === index ? { ...column, ...patch } : column,
            ),
        }));

    const setColumnLabel = (index: number, label: string) =>
        setValues((current) => ({
            ...current,
            columns: current.columns.map((column, position) =>
                position === index
                    ? {
                          ...column,
                          label,
                          key: column.keyTouched ? column.key : slugify(label),
                      }
                    : column,
            ),
        }));

    const removeColumn = (index: number) =>
        setValues((current) => ({
            ...current,
            columns: current.columns.filter(
                (_, position) => position !== index,
            ),
        }));

    const buildOptions = (): string[] | { columns: TableColumn[] } | null => {
        if (values.type === 'table') {
            return {
                columns: values.columns.map((column) => ({
                    key: column.key,
                    label: column.label,
                    type: column.type,
                    unit: column.unit === '' ? null : column.unit,
                    options:
                        column.type === 'select' ||
                        column.type === 'multiselect'
                            ? lines(column.options)
                            : null,
                })),
            };
        }

        if (values.type === 'select' || values.type === 'multiselect') {
            return lines(values.optionsText);
        }

        return null;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const payload = {
            key: values.key,
            label: values.label,
            description: values.description === '' ? null : values.description,
            type: values.type,
            group_id: values.group_id === '' ? null : Number(values.group_id),
            unit: values.unit === '' ? null : values.unit,
            applies_to: values.applies_to,
            options: buildOptions(),
        };

        const options = {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => onClose(),
            onError: (validationErrors: Record<string, string>) =>
                setErrors(validationErrors),
        };

        setErrors({});

        if (attribute) {
            router.put(
                ProductAttributeController.update.url(attribute.id),
                payload,
                options,
            );
        } else {
            router.post(
                ProductAttributeController.store.url(),
                payload,
                options,
            );
        }
    };

    const showOptions =
        values.type === 'select' || values.type === 'multiselect';
    const showColumns = values.type === 'table';
    const missingColumns = showColumns && values.columns.length === 0;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl">
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>
                            {attribute
                                ? 'Attribut bearbeiten'
                                : 'Attribut anlegen'}
                        </DialogTitle>
                        <DialogDescription>
                            Der Schlüssel ist global eindeutig — dasselbe
                            Attribut darf in mehreren Basistypen hängen.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="attribute-label">Bezeichnung</Label>
                        <Input
                            id="attribute-label"
                            value={values.label}
                            onChange={(event) => setLabel(event.target.value)}
                            required
                            autoComplete="off"
                        />
                        <InputError message={errors.label} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="attribute-key">
                            Schlüssel (technisch)
                        </Label>
                        <Input
                            id="attribute-key"
                            value={values.key}
                            onChange={(event) => {
                                setKeyTouched(true);
                                set('key', event.target.value);
                            }}
                            required
                            autoComplete="off"
                        />
                        <InputError message={errors.key} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="attribute-description">
                            Ausfüllhinweis
                        </Label>
                        <textarea
                            id="attribute-description"
                            value={values.description}
                            onChange={(event) =>
                                set('description', event.target.value)
                            }
                            rows={2}
                            placeholder="z. B. Auswählen aus Liste"
                            className={TEXTAREA_CLASS}
                        />
                        <InputError message={errors.description} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="attribute-type">Typ</Label>
                            <Select
                                value={values.type}
                                onValueChange={(value) => set('type', value)}
                            >
                                <SelectTrigger
                                    id="attribute-type"
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(attributeTypes).map(
                                        ([value, label]) => (
                                            <SelectItem
                                                key={value}
                                                value={value}
                                            >
                                                {label}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.type} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="attribute-unit">
                                Einheit (optional)
                            </Label>
                            <Input
                                id="attribute-unit"
                                value={values.unit}
                                onChange={(event) =>
                                    set('unit', event.target.value)
                                }
                                autoComplete="off"
                            />
                            <InputError message={errors.unit} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="attribute-group">
                                Gruppe (Reiter)
                            </Label>
                            <Select
                                value={
                                    values.group_id === ''
                                        ? 'none'
                                        : values.group_id
                                }
                                onValueChange={(value) =>
                                    set(
                                        'group_id',
                                        value === 'none' ? '' : value,
                                    )
                                }
                            >
                                <SelectTrigger
                                    id="attribute-group"
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        Allgemein (keine Gruppe)
                                    </SelectItem>
                                    {groups.map((group) => (
                                        <SelectItem
                                            key={group.id}
                                            value={String(group.id)}
                                        >
                                            {group.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.group_id} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="attribute-applies-to">
                                Geltungsbereich
                            </Label>
                            <Select
                                value={values.applies_to}
                                onValueChange={(value) =>
                                    set('applies_to', value)
                                }
                            >
                                <SelectTrigger
                                    id="attribute-applies-to"
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(appliesTo).map(
                                        ([value, label]) => (
                                            <SelectItem
                                                key={value}
                                                value={value}
                                            >
                                                {label}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.applies_to} />
                        </div>
                    </div>

                    {showOptions && (
                        <div className="grid gap-2">
                            <Label htmlFor="attribute-options">
                                Optionen (eine pro Zeile)
                            </Label>
                            <textarea
                                id="attribute-options"
                                value={values.optionsText}
                                onChange={(event) =>
                                    set('optionsText', event.target.value)
                                }
                                rows={4}
                                className={TEXTAREA_CLASS}
                            />
                            <InputError message={errors.options} />
                        </div>
                    )}

                    {showColumns && (
                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label>Spalten</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={addColumn}
                                >
                                    <Plus />
                                    Spalte hinzufügen
                                </Button>
                            </div>

                            <div className="max-h-80 space-y-3 overflow-y-auto rounded-lg border p-3">
                                {values.columns.length === 0 && (
                                    <p className="text-center text-sm text-muted-foreground">
                                        Mindestens eine Spalte ist nötig.
                                    </p>
                                )}

                                {values.columns.map((column, index) => (
                                    <div
                                        key={index}
                                        className="rounded-lg border p-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-muted-foreground">
                                                Spalte {index + 1}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() =>
                                                    removeColumn(index)
                                                }
                                                aria-label={`Spalte ${index + 1} entfernen`}
                                            >
                                                <Trash2 />
                                            </Button>
                                        </div>

                                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                            <Input
                                                placeholder="Bezeichnung"
                                                value={column.label}
                                                onChange={(event) =>
                                                    setColumnLabel(
                                                        index,
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                            <Input
                                                placeholder="Schlüssel"
                                                value={column.key}
                                                onChange={(event) =>
                                                    updateColumn(index, {
                                                        key: event.target.value,
                                                        keyTouched: true,
                                                    })
                                                }
                                            />
                                            <Select
                                                value={column.type}
                                                onValueChange={(value) =>
                                                    updateColumn(index, {
                                                        type: value,
                                                    })
                                                }
                                            >
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {Object.entries(
                                                        columnTypes,
                                                    ).map(([value, label]) => (
                                                        <SelectItem
                                                            key={value}
                                                            value={value}
                                                        >
                                                            {label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <Input
                                                placeholder="Einheit (optional)"
                                                value={column.unit}
                                                onChange={(event) =>
                                                    updateColumn(index, {
                                                        unit: event.target
                                                            .value,
                                                    })
                                                }
                                            />
                                        </div>

                                        {(column.type === 'select' ||
                                            column.type === 'multiselect') && (
                                            <textarea
                                                rows={3}
                                                placeholder="Optionen (eine pro Zeile)"
                                                value={column.options}
                                                onChange={(event) =>
                                                    updateColumn(index, {
                                                        options:
                                                            event.target.value,
                                                    })
                                                }
                                                className={`${TEXTAREA_CLASS} mt-2`}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>

                            <InputError message={errors['options']} />
                            <InputError message={errors['options.columns']} />
                        </div>
                    )}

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
                            disabled={processing || missingColumns}
                        >
                            {attribute ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function DeleteDialog({
    title,
    description,
    url,
    onClose,
}: {
    title: string;
    description: string;
    url: string | null;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        if (url === null) {
            return;
        }

        router.delete(url, {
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
        <Dialog open={url !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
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

/**
 * Eine Option je Zeile — dieselbe Eingabe wie im Vorbild.
 */
function lines(value: string): string[] {
    return value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
}

function slugify(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

ProductAttributesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Produkt-Attribute',
            href: index(),
        },
    ],
};
