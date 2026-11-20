import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Body1Strong,
    Caption1,
    Checkbox,
    Dropdown,
    Field,
    Input,
    Link,
    Option,
    SearchBox,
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
    Key20Regular,
    ShieldCheckmark16Regular,
} from '@fluentui/react-icons';
import { useMemo, useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { FormPanel } from '@/components/fluent/form-panel';
import { CommandBar } from '@/components/fluent/command-bar';
import { DataList } from '@/components/fluent/data-list';
import type { DataListColumn } from '@/components/fluent/data-list';
import { Page, PageHeader } from '@/components/fluent/page';
import { Surface } from '@/components/fluent/surface';
import { useTableStyles } from '@/components/fluent/table-styles';
import PasswordInput from '@/components/password-input';
import { usePermissions } from '@/hooks/use-permissions';
import { toast } from '@/lib/toast';
import { index } from '@/routes/admin/users';

type RoleOption = {
    id: number;
    name: string;
    full_access: boolean;
    is_system: boolean;
};

type ManagedUser = {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
    role_id: number | null;
    role: { id: number; name: string; full_access: boolean } | null;
    two_factor_enabled: boolean;
    created_at: string | null;
};

type Props = {
    users: ManagedUser[];
    roles: RoleOption[];
    defaultRoleId: number | null;
};

const useStyles = makeStyles({
    search: { width: '240px' },
    nameLink: { fontWeight: 'inherit' },
    muted: { color: tokens.colorNeutralForeground3 },
    self: {
        marginLeft: tokens.spacingHorizontalS,
        color: tokens.colorNeutralForeground3,
    },
});

function firstError(errors: Record<string, string>): string {
    return Object.values(errors)[0] ?? 'Aktion fehlgeschlagen.';
}

export default function UsersIndex({ users, roles, defaultRoleId }: Props) {
    const styles = useStyles();
    const table = useTableStyles();
    const { auth } = usePage().props;
    const { can, isAdmin } = usePermissions();
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<ManagedUser | 'new' | null>(null);
    const [deleting, setDeleting] = useState<ManagedUser | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (term === '') {
            return users;
        }

        return users.filter((user) =>
            [user.name, user.email, user.role?.name ?? '']
                .join(' ')
                .toLowerCase()
                .includes(term),
        );
    }, [users, search]);

    // Admins dürfen nur von Admins angefasst werden (serverseitig ebenso).
    const mayManage = (user: ManagedUser) => isAdmin || !user.role?.full_access;

    const sendPasswordLink = (user: ManagedUser) => {
        router.post(
            UserController.sendPasswordLink.url(user.id),
            {},
            {
                preserveScroll: true,
                onError: (errors) => toast.error(firstError(errors)),
            },
        );
    };

    const selected = users.find((user) => user.id === selectedId) ?? null;
    const canEditSelected =
        selected !== null && can('users.update') && mayManage(selected);
    const canDeleteSelected =
        selected !== null &&
        can('users.delete') &&
        mayManage(selected) &&
        selected.id !== auth.user.id;

    const columns: DataListColumn<ManagedUser>[] = [
        {
            id: 'name',
            label: 'Name',
            width: 260,
            sortValue: (user) => user.name,
            render: (user) => (
                <div className={table.stacked}>
                    <Body1Strong>
                        {mayManage(user) && can('users.update') ? (
                            <Link
                                className={styles.nameLink}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    setEditing(user);
                                }}
                            >
                                {user.name}
                            </Link>
                        ) : (
                            user.name
                        )}
                        {user.id === auth.user.id && (
                            <Caption1 className={styles.self}>(du)</Caption1>
                        )}
                    </Body1Strong>
                    <Caption1 className={styles.muted}>{user.email}</Caption1>
                </div>
            ),
        },
        {
            id: 'role',
            label: 'Rolle',
            width: 180,
            sortValue: (user) => user.role?.name ?? '',
            render: (user) =>
                user.role ? (
                    <Badge
                        appearance={user.role.full_access ? 'filled' : 'tint'}
                        color={user.role.full_access ? 'brand' : 'informative'}
                        icon={
                            user.role.full_access ? (
                                <ShieldCheckmark16Regular />
                            ) : undefined
                        }
                    >
                        {user.role.name}
                    </Badge>
                ) : (
                    <Body1 className={styles.muted}>Keine Rolle</Body1>
                ),
        },
        {
            id: 'status',
            label: 'Status',
            width: 120,
            sortValue: (user) => (user.is_active ? 0 : 1),
            render: (user) =>
                user.is_active ? (
                    <Badge appearance="tint" color="success">
                        Aktiv
                    </Badge>
                ) : (
                    <Badge appearance="tint" color="danger">
                        Deaktiviert
                    </Badge>
                ),
        },
        {
            id: 'tfa',
            label: '2FA',
            width: 80,
            sortValue: (user) => (user.two_factor_enabled ? 0 : 1),
            render: (user) => (
                <Body1 className={styles.muted}>
                    {user.two_factor_enabled ? 'Aktiv' : '–'}
                </Body1>
            ),
        },
    ];

    return (
        <>
            <Head title="Benutzer" />

            <Page>
                <PageHeader
                    title="Benutzer"
                    description="Konten anlegen, Rollen zuweisen und Zugänge sperren"
                />

                <Surface>
                    <CommandBar
                        end={
                            <SearchBox
                                className={styles.search}
                                value={search}
                                onChange={(_, data) => setSearch(data.value)}
                                placeholder="Suchen"
                                aria-label="Benutzer suchen"
                            />
                        }
                    >
                        {can('users.create') && (
                            <ToolbarButton
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                                data-test="new-user-button"
                            >
                                Benutzer anlegen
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
                            icon={<Key20Regular />}
                            disabled={!canEditSelected}
                            onClick={() =>
                                selected && sendPasswordLink(selected)
                            }
                        >
                            Link zum Passwort-Setzen
                        </ToolbarButton>
                        <ToolbarButton
                            icon={<Delete20Regular />}
                            disabled={!canDeleteSelected}
                            onClick={() => selected && setDeleting(selected)}
                            data-test="delete-user-button"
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
                        items={filtered}
                        columns={columns}
                        getRowId={(user) => user.id}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onOpen={(user) =>
                            mayManage(user) &&
                            can('users.update') &&
                            setEditing(user)
                        }
                        rowTest={(user) => `user-row-${user.email}`}
                        emptyText="Keine Benutzer gefunden."
                        ariaLabel="Benutzer"
                    />
                </Surface>
            </Page>

            {editing !== null && (
                <UserDialog
                    user={editing === 'new' ? null : editing}
                    roles={roles.filter(
                        (role) =>
                            isAdmin ||
                            !role.full_access ||
                            (editing !== 'new' && editing.role_id === role.id),
                    )}
                    defaultRoleId={defaultRoleId}
                    isSelf={editing !== 'new' && editing.id === auth.user.id}
                    onClose={() => setEditing(null)}
                />
            )}

            <DeleteUserDialog
                user={deleting}
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

function UserDialog({
    user,
    roles,
    defaultRoleId,
    isSelf,
    onClose,
}: {
    user: ManagedUser | null;
    roles: RoleOption[];
    defaultRoleId: number | null;
    isSelf: boolean;
    onClose: () => void;
}) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role_id: String(user?.role_id ?? defaultRoleId ?? ''),
        is_active: user?.is_active ?? true,
        password: '',
        password_confirmation: '',
    });

    const selectedRole = roles.find(
        (role) => String(role.id) === form.data.role_id,
    );

    const submit = () => {
        form.submit(
            user ? UserController.update(user.id) : UserController.store(),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <FormPanel
            title={user ? 'Benutzer bearbeiten' : 'Benutzer anlegen'}
            description={
                user
                    ? 'Name, E-Mail, Rolle und Status ändern.'
                    : 'Ohne Passwort bekommt der Benutzer eine E-Mail, mit der er sein Passwort selbst setzt.'
            }
            submitLabel={user ? 'Speichern' : 'Anlegen'}
            processing={form.processing}
            submitTest="save-user-button"
            onSubmit={submit}
            onClose={onClose}
        >
            <Field label="Name" required validationMessage={form.errors.name}>
                <Input
                    id="user-name"
                    value={form.data.name}
                    onChange={(_, data) => form.setData('name', data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field
                label="E-Mail-Adresse"
                required
                validationMessage={form.errors.email}
            >
                <Input
                    id="user-email"
                    type="email"
                    value={form.data.email}
                    onChange={(_, data) => form.setData('email', data.value)}
                    autoComplete="off"
                />
            </Field>

            <Field label="Rolle" validationMessage={form.errors.role_id}>
                <Dropdown
                    id="user-role"
                    placeholder="Rolle wählen"
                    value={selectedRole?.name ?? ''}
                    selectedOptions={
                        form.data.role_id ? [form.data.role_id] : []
                    }
                    onOptionSelect={(_, data) =>
                        form.setData('role_id', data.optionValue ?? '')
                    }
                >
                    {roles.map((role) => (
                        <Option key={role.id} value={String(role.id)}>
                            {role.name}
                        </Option>
                    ))}
                </Dropdown>
            </Field>

            <Field validationMessage={form.errors.is_active}>
                <Checkbox
                    id="user-active"
                    label="Aktiv – darf sich anmelden"
                    checked={form.data.is_active}
                    disabled={isSelf}
                    onChange={(_, data) =>
                        form.setData('is_active', data.checked === true)
                    }
                />
            </Field>

            <Field
                label={user ? 'Neues Passwort' : 'Passwort'}
                validationMessage={form.errors.password}
            >
                <PasswordInput
                    id="user-password"
                    value={form.data.password}
                    onChange={(_, data) => form.setData('password', data.value)}
                    autoComplete="new-password"
                    placeholder={
                        user
                            ? 'Leer lassen: bleibt unverändert'
                            : 'Leer lassen: Einladung per E-Mail'
                    }
                />
            </Field>

            {form.data.password !== '' && (
                <Field label="Passwort bestätigen">
                    <PasswordInput
                        id="user-password-confirmation"
                        value={form.data.password_confirmation}
                        onChange={(_, data) =>
                            form.setData('password_confirmation', data.value)
                        }
                        autoComplete="new-password"
                    />
                </Field>
            )}
        </FormPanel>
    );
}

function DeleteUserDialog({
    user,
    onClose,
}: {
    user: ManagedUser | null;
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        if (!user) {
            return;
        }

        router.delete(UserController.destroy.url(user.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => onClose(),
            onError: (errors) => {
                toast.error(firstError(errors));
                onClose();
            },
        });
    };

    return (
        <ConfirmDialog
            open={user !== null}
            title="Benutzer löschen?"
            processing={processing}
            confirmTest="confirm-delete-user-button"
            onConfirm={confirm}
            onClose={onClose}
        >
            {user?.name} ({user?.email}) wird endgültig gelöscht. Wer nur
            vorübergehend keinen Zugang haben soll, wird besser deaktiviert.
        </ConfirmDialog>
    );
}

UsersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Benutzer',
            href: index(),
        },
    ],
};
