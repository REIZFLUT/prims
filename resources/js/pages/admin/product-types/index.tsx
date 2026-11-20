import { Head, router, useForm } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Button,
    Caption1,
    Card,
    CardHeader,
    Checkbox,
    Field,
    Input,
    Subtitle2,
    Textarea,
    Tooltip,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    Delete20Regular,
    Edit20Regular,
} from '@fluentui/react-icons';
import { useEffect, useState } from 'react';
import ProductTypeController from '@/actions/App/Http/Controllers/Admin/ProductTypeController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { EmptyState } from '@/components/fluent/empty-state';
import { FormDialog } from '@/components/fluent/form-dialog';
import { Page, PageHeader } from '@/components/fluent/page';
import TextLink from '@/components/text-link';
import { usePermissions } from '@/hooks/use-permissions';
import { slugify } from '@/lib/slug';
import { toast } from '@/lib/toast';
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

const useStyles = makeStyles({
    grid: {
        display: 'grid',
        gap: tokens.spacingHorizontalL,
        gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))',
        '@media (max-width: 640px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
        },
    },
    title: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    muted: { color: tokens.colorNeutralForeground3 },
    cardActions: { display: 'flex', flexWrap: 'nowrap' },
    assignments: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
        padding: tokens.spacingHorizontalM,
        borderRadius: tokens.borderRadiusMedium,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        backgroundColor: tokens.colorNeutralBackground2,
    },
    group: { display: 'flex', flexDirection: 'column' },
    nested: {
        display: 'flex',
        flexDirection: 'column',
        paddingLeft: tokens.spacingHorizontalXXL,
    },
    hint: {
        color: tokens.colorNeutralForeground3,
        paddingLeft: tokens.spacingHorizontalS,
    },
    general: {
        paddingLeft: tokens.spacingHorizontalS,
        paddingTop: tokens.spacingVerticalXS,
    },
    save: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
    },
});

export default function ProductTypesIndex({
    types,
    groups,
    attributes,
}: Props) {
    const styles = useStyles();
    const { can } = usePermissions();
    const [editing, setEditing] = useState<ManagedType | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ManagedType | null>(null);

    return (
        <>
            <Head title="Produkt-Basistypen" />

            <Page>
                <PageHeader
                    title="Produkt-Basistypen"
                    description="Je Typ festlegen, welche Gruppen und Attribute seine Produkte haben"
                    actions={
                        can('product_definitions.create') && (
                            <Button
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                            >
                                Basistyp anlegen
                            </Button>
                        )
                    }
                />

                {types.length === 0 && (
                    <EmptyState>
                        Noch keine Basistypen. Attribute lassen sich auf der
                        Seite{' '}
                        <TextLink href={attributesIndex()}>
                            Produkt-Attribute
                        </TextLink>{' '}
                        pflegen.
                    </EmptyState>
                )}

                <div className={styles.grid}>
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
            </Page>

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
    const styles = useStyles();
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
        <Card data-test={`type-card-${type.key}`}>
            <CardHeader
                header={
                    <span className={styles.title}>
                        <Subtitle2>{type.label}</Subtitle2>
                        <Badge appearance="outline" color="informative">
                            {type.key}
                        </Badge>
                    </span>
                }
                description={
                    <Caption1 className={styles.muted}>
                        {type.description ? `${type.description} · ` : ''}
                        {type.products_count === 1
                            ? '1 Produkt'
                            : `${type.products_count} Produkte`}
                    </Caption1>
                }
                action={
                    <span className={styles.cardActions}>
                        {can('product_definitions.update') && (
                            <Tooltip content="Bearbeiten" relationship="label">
                                <Button
                                    appearance="subtle"
                                    icon={<Edit20Regular />}
                                    onClick={onEdit}
                                    aria-label={`${type.label} bearbeiten`}
                                />
                            </Tooltip>
                        )}
                        {can('product_definitions.delete') && (
                            <Tooltip content="Löschen" relationship="label">
                                <Button
                                    appearance="subtle"
                                    icon={<Delete20Regular />}
                                    onClick={onDelete}
                                    aria-label={`${type.label} löschen`}
                                />
                            </Tooltip>
                        )}
                    </span>
                }
            />

            <div className={styles.assignments}>
                <Caption1 className={styles.muted}>Zuordnung</Caption1>

                {groups.length === 0 && loose.length === 0 && (
                    <Body1 className={styles.muted}>
                        Es gibt noch keine Gruppen oder Attribute.
                    </Body1>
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
                        <div key={group.id} className={styles.group}>
                            <Checkbox
                                checked={selected}
                                disabled={!editable}
                                onChange={() => toggleGroup(group.id)}
                                label={<strong>{group.label}</strong>}
                                aria-label={`Gruppe ${group.label}`}
                                data-test={`group-${type.key}-${group.key}`}
                            />

                            <div className={styles.nested}>
                                {groupAttributes.length === 0 && (
                                    <Caption1 className={styles.hint}>
                                        Keine Attribute in dieser Gruppe.
                                    </Caption1>
                                )}

                                {groupAttributes.map((attribute) => (
                                    <Checkbox
                                        key={attribute.id}
                                        checked={attributeIds.includes(
                                            attribute.id,
                                        )}
                                        disabled={!editable || !selected}
                                        onChange={() =>
                                            toggleAttribute(attribute.id)
                                        }
                                        label={attribute.label}
                                        aria-label={`Attribut ${attribute.label}`}
                                        data-test={`attribute-${type.key}-${attribute.key}`}
                                    />
                                ))}

                                {!selected && dropped > 0 && (
                                    <Caption1 className={styles.hint}>
                                        {dropped === 1
                                            ? '1 Attribut fällt beim Speichern heraus.'
                                            : `${dropped} Attribute fallen beim Speichern heraus.`}
                                    </Caption1>
                                )}
                            </div>
                        </div>
                    );
                })}

                {loose.length > 0 && (
                    <div className={styles.group}>
                        <Body1 className={styles.general}>
                            <strong>Allgemein</strong>
                        </Body1>
                        <div className={styles.nested}>
                            {loose.map((attribute) => (
                                <Checkbox
                                    key={attribute.id}
                                    checked={attributeIds.includes(
                                        attribute.id,
                                    )}
                                    disabled={!editable}
                                    onChange={() =>
                                        toggleAttribute(attribute.id)
                                    }
                                    label={attribute.label}
                                    aria-label={`Attribut ${attribute.label}`}
                                    data-test={`attribute-${type.key}-${attribute.key}`}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {editable && (
                    <div className={styles.save}>
                        <Button
                            appearance="primary"
                            size="small"
                            onClick={save}
                            disabled={!dirty}
                            data-test={`save-assignments-${type.key}`}
                        >
                            Zuordnungen speichern
                        </Button>
                        {dirty && (
                            <Caption1 className={styles.muted}>
                                Noch nicht gespeichert
                            </Caption1>
                        )}
                    </div>
                )}
            </div>
        </Card>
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

    const submit = () => {
        const options = { preserveScroll: true, onSuccess: () => onClose() };

        if (type) {
            form.put(ProductTypeController.update.url(type.id), options);
        } else {
            form.post(ProductTypeController.store.url(), options);
        }
    };

    return (
        <FormDialog
            title={type ? 'Basistyp bearbeiten' : 'Basistyp anlegen'}
            description="Der Basistyp bestimmt, welche Gruppen und Attribute ein Produkt hat."
            submitLabel={type ? 'Speichern' : 'Anlegen'}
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
                    id="type-label"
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
                    id="type-key"
                    value={form.data.key}
                    onChange={(_, data) => {
                        setKeyTouched(true);
                        form.setData('key', data.value);
                    }}
                    autoComplete="off"
                />
            </Field>

            <Field
                label="Beschreibung"
                validationMessage={form.errors.description}
            >
                <Textarea
                    id="type-description"
                    value={form.data.description}
                    onChange={(_, data) =>
                        form.setData('description', data.value)
                    }
                    rows={2}
                    resize="vertical"
                />
            </Field>
        </FormDialog>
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
        <ConfirmDialog
            open={type !== null}
            title="Basistyp löschen?"
            processing={processing}
            onConfirm={confirm}
            onClose={onClose}
        >
            Der Basistyp „{type?.label}“ wird gelöscht. Das geht nur, solange
            ihn kein Produkt verwendet.
        </ConfirmDialog>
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

ProductTypesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Produkt-Basistypen',
            href: index(),
        },
    ],
};
