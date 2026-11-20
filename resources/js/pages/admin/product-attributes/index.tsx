import { Head, router, useForm } from '@inertiajs/react';
import {
    Body1,
    Body1Strong,
    Button,
    Caption1,
    Card,
    Dropdown,
    Field,
    Input,
    Option,
    Subtitle2,
    Textarea,
    Tooltip,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    Delete20Regular,
    Edit20Regular,
    ReOrderDotsVertical20Regular,
    Stack20Regular,
    TextBulletListTree20Regular,
} from '@fluentui/react-icons';
import { useEffect, useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import ProductAttributeController from '@/actions/App/Http/Controllers/Admin/ProductAttributeController';
import ProductAttributeGroupController from '@/actions/App/Http/Controllers/Admin/ProductAttributeGroupController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { FormDialog } from '@/components/fluent/form-dialog';
import { Page, PageHeader } from '@/components/fluent/page';
import InputError from '@/components/input-error';
import { usePermissions } from '@/hooks/use-permissions';
import { slugify } from '@/lib/slug';
import { toast } from '@/lib/toast';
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

const useStyles = makeStyles({
    grid: {
        display: 'grid',
        gap: tokens.spacingHorizontalL,
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        alignItems: 'start',
        '@media (max-width: 1023px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
        },
    },
    section: { padding: 0, gap: 0 },
    sectionHead: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    sectionTitle: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    empty: {
        padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalL}`,
        textAlign: 'center',
        color: tokens.colorNeutralForeground3,
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        borderTop: `${tokens.strokeWidthThick} solid transparent`,
        cursor: 'grab',
        ':last-child': { borderBottomColor: 'transparent' },
        ':hover': { backgroundColor: tokens.colorSubtleBackgroundHover },
        ':active': { cursor: 'grabbing' },
    },
    dragging: { opacity: 0.4 },
    dropTarget: { borderTopColor: tokens.colorBrandStroke1 },
    endIndicator: {
        height: tokens.strokeWidthThick,
        backgroundColor: tokens.colorBrandStroke1,
    },
    rowMain: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    grip: { flexShrink: 0, color: tokens.colorNeutralForeground3 },
    text: { display: 'flex', flexDirection: 'column', minWidth: 0 },
    truncate: {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    muted: { color: tokens.colorNeutralForeground3 },
    mono: { fontFamily: tokens.fontFamilyMonospace },
    actions: { display: 'flex', flexShrink: 0 },
    pair: {
        display: 'grid',
        alignItems: 'start',
        gap: tokens.spacingHorizontalL,
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        '@media (max-width: 640px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
        },
    },
    columnsHead: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    columns: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
        maxHeight: '320px',
        overflowY: 'auto',
        padding: tokens.spacingHorizontalM,
        borderRadius: tokens.borderRadiusMedium,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        backgroundColor: tokens.colorNeutralBackground2,
    },
    column: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
        padding: tokens.spacingHorizontalM,
    },
});

export default function ProductAttributesIndex({
    groups,
    attributes,
    attributeTypes,
    columnTypes,
    appliesTo,
}: Props) {
    const styles = useStyles();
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

            <Page>
                <PageHeader
                    title="Produkt-Attribute"
                    description="Gruppen (Reiter der Produktmaske) und Attribute für alle Basistypen. Die Reihenfolge lässt sich per Drag & Drop ändern."
                />

                <div className={styles.grid}>
                    <Card className={styles.section}>
                        <div className={styles.sectionHead}>
                            <span className={styles.sectionTitle}>
                                <Stack20Regular />
                                <Subtitle2 as="h2">Attributgruppen</Subtitle2>
                            </span>
                            {can('product_definitions.create') && (
                                <Button
                                    size="small"
                                    icon={<Add20Regular />}
                                    onClick={() => setGroupDialog('new')}
                                >
                                    Neu
                                </Button>
                            )}
                        </div>

                        {sortableGroups.list.length === 0 ? (
                            <Body1 className={styles.empty}>
                                Noch keine Attributgruppen.
                            </Body1>
                        ) : (
                            <div {...sortableGroups.listProps}>
                                {sortableGroups.list.map((group) => (
                                    <DefinitionRow
                                        key={group.id}
                                        primary={group.label}
                                        secondary={
                                            <span className={styles.mono}>
                                                {group.key}
                                            </span>
                                        }
                                        drag={sortableGroups.rowProps(group)}
                                        onEdit={() => setGroupDialog(group)}
                                        onDelete={() => setDeletingGroup(group)}
                                    />
                                ))}
                                {sortableGroups.showEndIndicator && (
                                    <div className={styles.endIndicator} />
                                )}
                            </div>
                        )}
                    </Card>

                    <Card className={styles.section}>
                        <div className={styles.sectionHead}>
                            <span className={styles.sectionTitle}>
                                <TextBulletListTree20Regular />
                                <Subtitle2 as="h2">Attribute</Subtitle2>
                            </span>
                            {can('product_definitions.create') && (
                                <Button
                                    size="small"
                                    icon={<Add20Regular />}
                                    onClick={() => setAttributeDialog('new')}
                                >
                                    Neu
                                </Button>
                            )}
                        </div>

                        {sortableAttributes.list.length === 0 ? (
                            <Body1 className={styles.empty}>
                                Noch keine Attribute.
                            </Body1>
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
                                                <span className={styles.mono}>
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
                                    <div className={styles.endIndicator} />
                                )}
                            </div>
                        )}
                    </Card>
                </div>
            </Page>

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
    const styles = useStyles();
    const { can } = usePermissions();
    const { isDragging, isDropTarget, ...handlers } = drag;

    return (
        <div
            draggable
            {...handlers}
            className={mergeClasses(
                styles.row,
                isDragging && styles.dragging,
                isDropTarget && styles.dropTarget,
            )}
        >
            <div className={styles.rowMain}>
                <ReOrderDotsVertical20Regular className={styles.grip} />
                <div className={styles.text}>
                    <Body1Strong className={styles.truncate}>
                        {primary}
                    </Body1Strong>
                    <Caption1
                        className={mergeClasses(styles.truncate, styles.muted)}
                    >
                        {secondary}
                    </Caption1>
                </div>
            </div>

            <div className={styles.actions}>
                {can('product_definitions.update') && (
                    <Tooltip content="Bearbeiten" relationship="label">
                        <Button
                            appearance="subtle"
                            icon={<Edit20Regular />}
                            onClick={onEdit}
                        />
                    </Tooltip>
                )}
                {can('product_definitions.delete') && (
                    <Tooltip content="Löschen" relationship="label">
                        <Button
                            appearance="subtle"
                            icon={<Delete20Regular />}
                            onClick={onDelete}
                        />
                    </Tooltip>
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

    const submit = () => {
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
        <FormDialog
            title={
                group ? 'Attributgruppe bearbeiten' : 'Attributgruppe anlegen'
            }
            description="Eine Gruppe ist ein Reiter in der Produktmaske."
            submitLabel={group ? 'Speichern' : 'Anlegen'}
            processing={form.processing}
            onSubmit={submit}
            onClose={onClose}
        >
            <Field
                label="Bezeichnung"
                required
                validationMessage={form.errors.label}
            >
                <Input
                    id="group-label"
                    value={form.data.label}
                    onChange={(_, data) => setLabel(data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field
                label="Schlüssel (technisch)"
                required
                hint="Kleinbuchstaben, Ziffern und _"
                validationMessage={form.errors.key}
            >
                <Input
                    id="group-key"
                    value={form.data.key}
                    onChange={(_, data) => {
                        setKeyTouched(true);
                        form.setData('key', data.value);
                    }}
                    autoComplete="off"
                />
            </Field>
        </FormDialog>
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
    const styles = useStyles();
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

    const submit = () => {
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
    const groupLabel =
        values.group_id === ''
            ? 'Allgemein (keine Gruppe)'
            : (groups.find((group) => String(group.id) === values.group_id)
                  ?.label ?? '');

    return (
        <FormDialog
            size="large"
            title={attribute ? 'Attribut bearbeiten' : 'Attribut anlegen'}
            description="Der Schlüssel ist global eindeutig — dasselbe Attribut darf in mehreren Basistypen hängen."
            submitLabel={attribute ? 'Speichern' : 'Anlegen'}
            processing={processing}
            submitDisabled={missingColumns}
            onSubmit={submit}
            onClose={onClose}
        >
            <div className={styles.pair}>
                <Field
                    label="Bezeichnung"
                    required
                    validationMessage={errors.label}
                >
                    <Input
                        id="attribute-label"
                        value={values.label}
                        onChange={(_, data) => setLabel(data.value)}
                        autoComplete="off"
                    />
                </Field>

                <Field
                    label="Schlüssel (technisch)"
                    required
                    hint="Kleinbuchstaben, Ziffern und _"
                    validationMessage={errors.key}
                >
                    <Input
                        id="attribute-key"
                        value={values.key}
                        onChange={(_, data) => {
                            setKeyTouched(true);
                            set('key', data.value);
                        }}
                        autoComplete="off"
                    />
                </Field>
            </div>

            <Field
                label="Ausfüllhinweis"
                validationMessage={errors.description}
            >
                <Textarea
                    id="attribute-description"
                    value={values.description}
                    onChange={(_, data) => set('description', data.value)}
                    rows={2}
                    resize="vertical"
                    placeholder="z. B. Auswählen aus Liste"
                />
            </Field>

            <div className={styles.pair}>
                <Field label="Typ" validationMessage={errors.type}>
                    <Dropdown
                        id="attribute-type"
                        value={attributeTypes[values.type] ?? values.type}
                        selectedOptions={[values.type]}
                        onOptionSelect={(_, data) =>
                            set('type', data.optionValue ?? 'text')
                        }
                    >
                        {Object.entries(attributeTypes).map(
                            ([value, label]) => (
                                <Option key={value} value={value}>
                                    {label}
                                </Option>
                            ),
                        )}
                    </Dropdown>
                </Field>

                <Field
                    label="Einheit (optional)"
                    validationMessage={errors.unit}
                >
                    <Input
                        id="attribute-unit"
                        value={values.unit}
                        onChange={(_, data) => set('unit', data.value)}
                        autoComplete="off"
                    />
                </Field>
            </div>

            <div className={styles.pair}>
                <Field
                    label="Gruppe (Reiter)"
                    validationMessage={errors.group_id}
                >
                    <Dropdown
                        id="attribute-group"
                        value={groupLabel}
                        selectedOptions={[
                            values.group_id === '' ? 'none' : values.group_id,
                        ]}
                        onOptionSelect={(_, data) =>
                            set(
                                'group_id',
                                data.optionValue === 'none' ||
                                    data.optionValue === undefined
                                    ? ''
                                    : data.optionValue,
                            )
                        }
                    >
                        <Option value="none">Allgemein (keine Gruppe)</Option>
                        {groups.map((group) => (
                            <Option key={group.id} value={String(group.id)}>
                                {group.label}
                            </Option>
                        ))}
                    </Dropdown>
                </Field>

                <Field
                    label="Geltungsbereich"
                    validationMessage={errors.applies_to}
                >
                    <Dropdown
                        id="attribute-applies-to"
                        value={
                            appliesTo[values.applies_to] ?? values.applies_to
                        }
                        selectedOptions={[values.applies_to]}
                        onOptionSelect={(_, data) =>
                            set('applies_to', data.optionValue ?? 'product')
                        }
                    >
                        {Object.entries(appliesTo).map(([value, label]) => (
                            <Option key={value} value={value}>
                                {label}
                            </Option>
                        ))}
                    </Dropdown>
                </Field>
            </div>

            {showOptions && (
                <Field
                    label="Optionen (eine pro Zeile)"
                    validationMessage={errors.options}
                >
                    <Textarea
                        id="attribute-options"
                        value={values.optionsText}
                        onChange={(_, data) => set('optionsText', data.value)}
                        rows={4}
                        resize="vertical"
                    />
                </Field>
            )}

            {showColumns && (
                <div>
                    <div className={styles.columnsHead}>
                        <Body1Strong>Spalten</Body1Strong>
                        <Button
                            type="button"
                            appearance="subtle"
                            size="small"
                            icon={<Add20Regular />}
                            onClick={addColumn}
                        >
                            Spalte hinzufügen
                        </Button>
                    </div>

                    <div className={styles.columns}>
                        {values.columns.length === 0 && (
                            <Body1 className={styles.empty}>
                                Mindestens eine Spalte ist nötig.
                            </Body1>
                        )}

                        {values.columns.map((column, index) => (
                            <Card key={index} className={styles.column}>
                                <div className={styles.columnsHead}>
                                    <Caption1 className={styles.muted}>
                                        Spalte {index + 1}
                                    </Caption1>
                                    <Button
                                        type="button"
                                        appearance="subtle"
                                        size="small"
                                        icon={<Delete20Regular />}
                                        onClick={() => removeColumn(index)}
                                        aria-label={`Spalte ${index + 1} entfernen`}
                                    />
                                </div>

                                <div className={styles.pair}>
                                    <Input
                                        aria-label="Bezeichnung"
                                        placeholder="Bezeichnung"
                                        value={column.label}
                                        onChange={(_, data) =>
                                            setColumnLabel(index, data.value)
                                        }
                                    />
                                    <Input
                                        aria-label="Schlüssel"
                                        placeholder="Schlüssel"
                                        value={column.key}
                                        onChange={(_, data) =>
                                            updateColumn(index, {
                                                key: data.value,
                                                keyTouched: true,
                                            })
                                        }
                                    />
                                    <Dropdown
                                        aria-label="Spaltentyp"
                                        value={
                                            columnTypes[column.type] ??
                                            column.type
                                        }
                                        selectedOptions={[column.type]}
                                        onOptionSelect={(_, data) =>
                                            updateColumn(index, {
                                                type:
                                                    data.optionValue ?? 'text',
                                            })
                                        }
                                    >
                                        {Object.entries(columnTypes).map(
                                            ([value, label]) => (
                                                <Option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </Option>
                                            ),
                                        )}
                                    </Dropdown>
                                    <Input
                                        aria-label="Einheit"
                                        placeholder="Einheit (optional)"
                                        value={column.unit}
                                        onChange={(_, data) =>
                                            updateColumn(index, {
                                                unit: data.value,
                                            })
                                        }
                                    />
                                </div>

                                {(column.type === 'select' ||
                                    column.type === 'multiselect') && (
                                    <Textarea
                                        aria-label="Optionen"
                                        rows={3}
                                        resize="vertical"
                                        placeholder="Optionen (eine pro Zeile)"
                                        value={column.options}
                                        onChange={(_, data) =>
                                            updateColumn(index, {
                                                options: data.value,
                                            })
                                        }
                                    />
                                )}

                                <InputError
                                    message={
                                        errors[
                                            `options.columns.${index}.key`
                                        ] ??
                                        errors[`options.columns.${index}.label`]
                                    }
                                />
                            </Card>
                        ))}
                    </div>

                    <InputError message={errors['options']} />
                    <InputError message={errors['options.columns']} />
                </div>
            )}
        </FormDialog>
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
        <ConfirmDialog
            open={url !== null}
            title={title}
            processing={processing}
            onConfirm={confirm}
            onClose={onClose}
        >
            {description}
        </ConfirmDialog>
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

ProductAttributesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Produkt-Attribute',
            href: index(),
        },
    ],
};
