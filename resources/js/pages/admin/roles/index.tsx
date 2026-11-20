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
    Delete20Regular,
    Edit20Regular,
    People16Regular,
    ShieldCheckmark20Regular,
} from '@fluentui/react-icons';
import { useState } from 'react';
import RoleController from '@/actions/App/Http/Controllers/Admin/RoleController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { FormDialog } from '@/components/fluent/form-dialog';
import { Page, PageHeader } from '@/components/fluent/page';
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
    grid: {
        display: 'grid',
        gap: tokens.spacingHorizontalL,
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    },
    card: { height: '100%' },
    title: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    muted: { color: tokens.colorNeutralForeground3 },
    cardActions: { display: 'flex', flexWrap: 'nowrap' },
    footer: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        marginTop: 'auto',
        color: tokens.colorNeutralForeground3,
    },
    matrix: { minWidth: '560px' },
});

export default function RolesIndex({ roles, areas, abilities }: Props) {
    const styles = useStyles();
    const { can, isAdmin } = usePermissions();
    const [editing, setEditing] = useState<ManagedRole | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ManagedRole | null>(null);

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

    return (
        <>
            <Head title="Rollen" />

            <Page>
                <PageHeader
                    title="Rollen"
                    description="Rechte je Bereich bündeln und Benutzern zuweisen"
                    actions={
                        can('roles.create') && (
                            <Button
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                            >
                                Rolle anlegen
                            </Button>
                        )
                    }
                />

                <div className={styles.grid}>
                    {roles.map((role) => (
                        <Card
                            key={role.id}
                            className={styles.card}
                            data-test={`role-card-${role.name}`}
                        >
                            <CardHeader
                                image={
                                    role.full_access ? (
                                        <ShieldCheckmark20Regular />
                                    ) : undefined
                                }
                                header={
                                    <span className={styles.title}>
                                        <Subtitle2>{role.name}</Subtitle2>
                                        {role.is_system && (
                                            <Badge
                                                appearance="outline"
                                                color="informative"
                                            >
                                                System
                                            </Badge>
                                        )}
                                    </span>
                                }
                                description={
                                    role.description ? (
                                        <Caption1 className={styles.muted}>
                                            {role.description}
                                        </Caption1>
                                    ) : undefined
                                }
                                action={
                                    <span className={styles.cardActions}>
                                        {can('roles.update') &&
                                            (isAdmin || !role.full_access) && (
                                                <Tooltip
                                                    content="Bearbeiten"
                                                    relationship="label"
                                                >
                                                    <Button
                                                        appearance="subtle"
                                                        icon={<Edit20Regular />}
                                                        onClick={() =>
                                                            setEditing(role)
                                                        }
                                                        aria-label={`${role.name} bearbeiten`}
                                                    />
                                                </Tooltip>
                                            )}
                                        {can('roles.delete') &&
                                            !role.is_system && (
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
                                                            setDeleting(role)
                                                        }
                                                        aria-label={`${role.name} löschen`}
                                                    />
                                                </Tooltip>
                                            )}
                                    </span>
                                }
                            />

                            <Body1>{summary(role)}</Body1>

                            <Caption1 className={styles.footer}>
                                <People16Regular />
                                {role.users_count === 1
                                    ? '1 Benutzer'
                                    : `${role.users_count} Benutzer`}
                            </Caption1>
                        </Card>
                    ))}
                </div>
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
        <FormDialog
            size="large"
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
        </FormDialog>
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
