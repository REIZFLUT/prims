import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Badge,
    Body1,
    Body1Strong,
    Button,
    Caption1,
    Checkbox,
    Dropdown,
    Field,
    Input,
    Menu,
    MenuDivider,
    MenuItem,
    MenuList,
    MenuPopover,
    MenuTrigger,
    Option,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Add20Regular,
    Delete20Regular,
    Edit20Regular,
    Key20Regular,
    MoreHorizontal20Regular,
    Search20Regular,
    ShieldCheckmark16Regular,
} from '@fluentui/react-icons';
import { useMemo, useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import { FormDialog } from '@/components/fluent/form-dialog';
import { Page, PageHeader } from '@/components/fluent/page';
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
    search: { maxWidth: '360px', width: '100%' },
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

    return (
        <>
            <Head title="Benutzer" />

            <Page>
                <PageHeader
                    title="Benutzer"
                    description="Konten anlegen, Rollen zuweisen und Zugänge sperren"
                    actions={
                        can('users.create') && (
                            <Button
                                appearance="primary"
                                icon={<Add20Regular />}
                                onClick={() => setEditing('new')}
                            >
                                Benutzer anlegen
                            </Button>
                        )
                    }
                />

                <Input
                    className={styles.search}
                    value={search}
                    onChange={(_, data) => setSearch(data.value)}
                    placeholder="Name, E-Mail oder Rolle suchen"
                    aria-label="Benutzer suchen"
                    contentBefore={<Search20Regular />}
                />

                <div className={table.wrap}>
                    <Table aria-label="Benutzer" className={table.table}>
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>Name</TableHeaderCell>
                                <TableHeaderCell>Rolle</TableHeaderCell>
                                <TableHeaderCell>Status</TableHeaderCell>
                                <TableHeaderCell>2FA</TableHeaderCell>
                                <TableHeaderCell
                                    className={table.actionsCell}
                                    aria-label="Aktionen"
                                />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((user) => (
                                <TableRow
                                    key={user.id}
                                    data-test={`user-row-${user.email}`}
                                >
                                    <TableCell>
                                        <div className={table.stacked}>
                                            <Body1Strong>
                                                {user.name}
                                                {user.id === auth.user.id && (
                                                    <Caption1
                                                        className={styles.self}
                                                    >
                                                        (du)
                                                    </Caption1>
                                                )}
                                            </Body1Strong>
                                            <Caption1 className={styles.muted}>
                                                {user.email}
                                            </Caption1>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {user.role ? (
                                            <Badge
                                                appearance={
                                                    user.role.full_access
                                                        ? 'filled'
                                                        : 'tint'
                                                }
                                                color={
                                                    user.role.full_access
                                                        ? 'brand'
                                                        : 'informative'
                                                }
                                                icon={
                                                    user.role.full_access ? (
                                                        <ShieldCheckmark16Regular />
                                                    ) : undefined
                                                }
                                            >
                                                {user.role.name}
                                            </Badge>
                                        ) : (
                                            <Body1 className={styles.muted}>
                                                Keine Rolle
                                            </Body1>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {user.is_active ? (
                                            <Badge
                                                appearance="tint"
                                                color="success"
                                            >
                                                Aktiv
                                            </Badge>
                                        ) : (
                                            <Badge
                                                appearance="tint"
                                                color="danger"
                                            >
                                                Deaktiviert
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className={styles.muted}>
                                        {user.two_factor_enabled
                                            ? 'Aktiv'
                                            : '–'}
                                    </TableCell>
                                    <TableCell className={table.actionsCell}>
                                        {mayManage(user) &&
                                            (can('users.update') ||
                                                can('users.delete')) && (
                                                <Menu positioning="below-end">
                                                    <MenuTrigger
                                                        disableButtonEnhancement
                                                    >
                                                        <Button
                                                            appearance="subtle"
                                                            icon={
                                                                <MoreHorizontal20Regular />
                                                            }
                                                            aria-label={`Aktionen für ${user.name}`}
                                                        />
                                                    </MenuTrigger>
                                                    <MenuPopover>
                                                        <MenuList>
                                                            {can(
                                                                'users.update',
                                                            ) && (
                                                                <>
                                                                    <MenuItem
                                                                        icon={
                                                                            <Edit20Regular />
                                                                        }
                                                                        onClick={() =>
                                                                            setEditing(
                                                                                user,
                                                                            )
                                                                        }
                                                                    >
                                                                        Bearbeiten
                                                                    </MenuItem>
                                                                    <MenuItem
                                                                        icon={
                                                                            <Key20Regular />
                                                                        }
                                                                        onClick={() =>
                                                                            sendPasswordLink(
                                                                                user,
                                                                            )
                                                                        }
                                                                    >
                                                                        Link zum
                                                                        Passwort-Setzen
                                                                        senden
                                                                    </MenuItem>
                                                                </>
                                                            )}
                                                            {can(
                                                                'users.delete',
                                                            ) &&
                                                                user.id !==
                                                                    auth.user
                                                                        .id && (
                                                                    <>
                                                                        <MenuDivider />
                                                                        <MenuItem
                                                                            icon={
                                                                                <Delete20Regular />
                                                                            }
                                                                            onClick={() =>
                                                                                setDeleting(
                                                                                    user,
                                                                                )
                                                                            }
                                                                        >
                                                                            Löschen
                                                                        </MenuItem>
                                                                    </>
                                                                )}
                                                        </MenuList>
                                                    </MenuPopover>
                                                </Menu>
                                            )}
                                    </TableCell>
                                </TableRow>
                            ))}

                            {filtered.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className={table.empty}
                                    >
                                        Keine Benutzer gefunden.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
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
        <FormDialog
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
        </FormDialog>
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
