import { Head, router, useForm } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Body1Strong,
    Caption1,
    Checkbox,
    Field,
    Input,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    Textarea,
    ToolbarButton,
    ToolbarDivider,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    ArrowSync20Regular,
    Delete20Regular,
    Edit20Regular,
    People16Regular,
    ShieldCheckmark20Regular,
} from '@fluentui/react-icons';
import { useState } from 'react';
import RoleController from '@/actions/App/Http/Controllers/Admin/RoleController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { FormPanel } from '@/components/fluent/form-panel';
import { CommandBar } from '@/components/fluent/command-bar';
import { DataList } from '@/components/fluent/data-list';
import type { DataListColumn } from '@/components/fluent/data-list';
import { Page, PageHeader } from '@/components/fluent/page';
import { Surface } from '@/components/fluent/surface';
import { useTableStyles } from '@/components/fluent/table-styles';
import InputError from '@/components/input-error';
import { usePermissions } from '@/hooks/use-permissions';
import { toast } from '@/lib/toast';
import { index } from '@/routes/admin/roles';

type PermissionMap = Record<string, string[]>;

type ManagedRole = {
    id: number;
    name: string;
    description: string | null;
    permissions: PermissionMap;
    full_access: boolean;
    is_system: boolean;
    users_count: number;
};

type Props = {
    roles: ManagedRole[];
    areas: Record<string, string>;
    abilities: Record<string, string>;
};

const WRITE_ABILITIES = ['create', 'update', 'delete'];

const useStyles = makeStyles({
    name: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    title: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    muted: { color: tokens.colorNeutralForeground3 },
    count: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        color: tokens.colorNeutralForeground3,
    },
    matrix: { minWidth: '560px' },
});

export default function RolesIndex({ roles, areas, abilities }: Props) {
    const styles = useStyles();
    const { can, isAdmin } = usePermissions();
    const [editing, setEditing] = useState<ManagedRole | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ManagedRole | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const table = useTableStyles();

    const summary = (role: ManagedRole) => {
        if (role.full_access) {
            return 'Alle Rechte in allen Bereichen';
        }

        const parts = Object.entries(role.permissions)
            .filter(([, granted]) => granted.length > 0)
            .map(
                ([area, granted]) =>
                    `${areas[area] ?? area}: ${granted.map((ability) => abilities[ability] ?? ability).join(', ')}`,
            );

        return parts.length > 0 ? parts.join(' · ') : 'Keine Rechte';
    };

    const selected = roles.find((role) => role.id === selectedId) ?? null;
    const canEditSelected =
        selected !== null &&
        can('roles.update') &&
        (isAdmin || !selected.full_access);
    const canDeleteSelected =
        selected !== null && can('roles.delete') && !selected.is_system;

    const columns: DataListColumn<ManagedRole>[] = [
        {
            id: 'name',
            label: 'Name',
            width: 240,
            sortValue: (role) => role.name,
            render: (role) => (
                <div className={styles.name}>
                    {role.full_access && <ShieldCheckmark20Regular />}
                    <div className={table.stacked}>
                        <span className={styles.title}>
                            <Body1Strong>{role.name}</Body1Strong>
                            {role.is_system && (
                                <Badge appearance="outline" color="informative">
                                    System
                                </Badge>
                            )}
                        </span>
                        {role.description && (
                            <Caption1 className={styles.muted}>
                                {role.description}
                            </Caption1>
                        )}
                    </div>
                </div>
            ),
        },
        {
            id: 'permissions',
            label: 'Rechte',
            width: 360,
            render: (role) => <Body1>{summary(role)}</Body1>,
        },
        {
            id: 'users',
            label: 'Benutzer',
            width: 100,
            sortValue: (role) => role.users_count,
            render: (role) => (
                <Body1 className={styles.count}>
                    <People16Regular />
                    {role.users_count}
                </Body1>
            ),
        },
    ];

    return (
        <>
            <Head title="Rollen" />

            <Page>
                <PageHeader
                    title="Rollen"
                    description="Rechte je Bereich bündeln und Benutzern zuweisen"
                />

                <Surface>
                    <CommandBar>
                        {can('roles.create') && (
                            <ToolbarButton
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                            >
                                Rolle anlegen
                            </ToolbarButton>
                        )}
                        <ToolbarButton
                            icon={<Edit20Regular />}
                            disabled={!canEditSelected}
                            onClick={() => selected && setEditing(selected)}
                        >
                            Bearbeiten
                        </ToolbarButton>
                        <ToolbarButton
                            icon={<Delete20Regular />}
                            disabled={!canDeleteSelected}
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

                    <DataList
                        items={roles}
                        columns={columns}
                        getRowId={(role) => role.id}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onOpen={(role) =>
                            can('roles.update') &&
                            (isAdmin || !role.full_access) &&
                            setEditing(role)
                        }
                        rowTest={(role) => `role-card-${role.name}`}
                        emptyText="Noch keine Rollen."
                        ariaLabel="Rollen"
                    />
                </Surface>
            </Page>

            {editing !== null && (
                <RoleDialog
                    role={editing === 'new' ? null : editing}
                    areas={areas}
                    abilities={abilities}
                    onClose={() => setEditing(null)}
                />
            )}

            <DeleteRoleDialog
                role={deleting}
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

function RoleDialog({
    role,
    areas,
    abilities,
    onClose,
}: {
    role: ManagedRole | null;
    areas: Record<string, string>;
    abilities: Record<string, string>;
    onClose: () => void;
}) {
    const styles = useStyles();
    const table = useTableStyles();
    const { can, isAdmin } = usePermissions();
    const form = useForm<{
        name: string;
        description: string;
        permissions: PermissionMap;
    }>({
        name: role?.name ?? '',
        description: role?.description ?? '',
        permissions: role?.permissions ?? {},
    });

    const fullAccess = role?.full_access ?? false;

    const has = (area: string, ability: string) =>
        fullAccess || (form.data.permissions[area] ?? []).includes(ability);

    // Nicht-Admins können nur Rechte vergeben, die sie selbst haben (der
    // Server lehnt den Rest ab) – die übrigen Kästchen sind gesperrt.
    const mayGrant = (area: string, ability: string) =>
        isAdmin || can(`${area}.${ability}`);

    const toggle = (area: string, ability: string, checked: boolean) => {
        const current = new Set(form.data.permissions[area] ?? []);

        if (checked) {
            current.add(ability);

            // Wer schreiben darf, darf auch sehen.
            if (WRITE_ABILITIES.includes(ability)) {
                current.add('view');
            }
        } else if (ability === 'view') {
            current.clear();
        } else {
            current.delete(ability);
        }

        form.setData('permissions', {
            ...form.data.permissions,
            [area]: Object.keys(abilities).filter((key) => current.has(key)),
        });
    };

    const submit = () => {
        form.submit(
            role ? RoleController.update(role.id) : RoleController.store(),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <FormPanel
            size="medium"
            title={role ? 'Rolle bearbeiten' : 'Rolle anlegen'}
            description={
                fullAccess
                    ? 'Diese Rolle hat Vollzugriff. Ihre Rechte lassen sich nicht einschränken.'
                    : 'Rechte je Bereich. Anlegen, Bearbeiten und Löschen schließen Sehen ein.'
            }
            submitLabel={role ? 'Speichern' : 'Anlegen'}
            processing={form.processing}
            submitTest="save-role-button"
            onSubmit={submit}
            onClose={onClose}
        >
            <Field label="Name" required validationMessage={form.errors.name}>
                <Input
                    id="role-name"
                    value={form.data.name}
                    onChange={(_, data) => form.setData('name', data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field
                label="Beschreibung"
                validationMessage={form.errors.description}
            >
                <Textarea
                    id="role-description"
                    value={form.data.description}
                    onChange={(_, data) =>
                        form.setData('description', data.value)
                    }
                    rows={2}
                    resize="vertical"
                />
            </Field>

            <div className={table.wrap}>
                <Table
                    size="small"
                    className={styles.matrix}
                    aria-label="Rechte"
                >
                    <TableHeader>
                        <TableRow>
                            <TableHeaderCell>Bereich</TableHeaderCell>
                            {Object.entries(abilities).map(([key, label]) => (
                                <TableHeaderCell key={key}>
                                    {label}
                                </TableHeaderCell>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {Object.entries(areas).map(([area, areaLabel]) => (
                            <TableRow key={area}>
                                <TableCell>{areaLabel}</TableCell>
                                {Object.entries(abilities).map(
                                    ([ability, abilityLabel]) => (
                                        <TableCell key={ability}>
                                            <Checkbox
                                                checked={has(area, ability)}
                                                disabled={
                                                    fullAccess ||
                                                    !mayGrant(area, ability)
                                                }
                                                onChange={(_, data) =>
                                                    toggle(
                                                        area,
                                                        ability,
                                                        data.checked === true,
                                                    )
                                                }
                                                aria-label={`${areaLabel}: ${abilityLabel}`}
                                                data-test={`perm-${area}-${ability}`}
                                            />
                                        </TableCell>
                                    ),
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <InputError message={form.errors.permissions} />
        </FormPanel>
    );
}

function DeleteRoleDialog({
    role,
    onClose,
}: {
    role: ManagedRole | null;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        if (!role) {
            return;
        }

        router.delete(RoleController.destroy.url(role.id), {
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
            open={role !== null}
            title="Rolle löschen?"
            processing={processing}
            onConfirm={confirm}
            onClose={onClose}
        >
            Die Rolle „{role?.name}“ wird gelöscht. Das geht nur, solange ihr
            keine Benutzer mehr zugewiesen sind.
        </ConfirmDialog>
    );
}

RolesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Rollen',
            href: index(),
        },
    ],
};
