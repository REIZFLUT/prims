import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    KeyRound,
    MoreHorizontal,
    Pencil,
    Plus,
    Search,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from '@/lib/toast';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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

function firstError(errors: Record<string, string>): string {
    return Object.values(errors)[0] ?? 'Aktion fehlgeschlagen.';
}

export default function UsersIndex({ users, roles, defaultRoleId }: Props) {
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

            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Benutzer"
                        description="Konten anlegen, Rollen zuweisen und Zugänge sperren"
                    />

                    {can('users.create') && (
                        <Button onClick={() => setEditing('new')}>
                            <Plus />
                            Benutzer anlegen
                        </Button>
                    )}
                </div>

                <div className="relative max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Name, E-Mail oder Rolle suchen"
                        className="pl-9"
                        aria-label="Benutzer suchen"
                    />
                </div>

                <div className="overflow-x-auto rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-left text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">Name</th>
                                <th className="px-4 py-3 font-medium">Rolle</th>
                                <th className="px-4 py-3 font-medium">
                                    Status
                                </th>
                                <th className="px-4 py-3 font-medium">2FA</th>
                                <th className="w-12 px-4 py-3">
                                    <span className="sr-only">Aktionen</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((user) => (
                                <tr
                                    key={user.id}
                                    className="border-t border-sidebar-border/70 dark:border-sidebar-border"
                                    data-test={`user-row-${user.email}`}
                                >
                                    <td className="px-4 py-3">
                                        <div className="font-medium">
                                            {user.name}
                                            {user.id === auth.user.id && (
                                                <span className="ml-2 text-xs font-normal text-muted-foreground">
                                                    (du)
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-muted-foreground">
                                            {user.email}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        {user.role ? (
                                            <Badge
                                                variant={
                                                    user.role.full_access
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                            >
                                                {user.role.full_access && (
                                                    <ShieldCheck />
                                                )}
                                                {user.role.name}
                                            </Badge>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                Keine Rolle
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        {user.is_active ? (
                                            <Badge variant="outline">
                                                Aktiv
                                            </Badge>
                                        ) : (
                                            <Badge variant="destructive">
                                                Deaktiviert
                                            </Badge>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {user.two_factor_enabled
                                            ? 'Aktiv'
                                            : '–'}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {mayManage(user) &&
                                            (can('users.update') ||
                                                can('users.delete')) && (
                                                <DropdownMenu modal={false}>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Aktionen für ${user.name}`}
                                                        >
                                                            <MoreHorizontal />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        {can(
                                                            'users.update',
                                                        ) && (
                                                            <>
                                                                <DropdownMenuItem
                                                                    onSelect={() =>
                                                                        setEditing(
                                                                            user,
                                                                        )
                                                                    }
                                                                >
                                                                    <Pencil />
                                                                    Bearbeiten
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onSelect={() =>
                                                                        sendPasswordLink(
                                                                            user,
                                                                        )
                                                                    }
                                                                >
                                                                    <KeyRound />
                                                                    Link zum
                                                                    Passwort-Setzen
                                                                    senden
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                        {can('users.delete') &&
                                                            user.id !==
                                                                auth.user
                                                                    .id && (
                                                                <>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        variant="destructive"
                                                                        onSelect={() =>
                                                                            setDeleting(
                                                                                user,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2 />
                                                                        Löschen
                                                                    </DropdownMenuItem>
                                                                </>
                                                            )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                    </td>
                                </tr>
                            ))}

                            {filtered.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-8 text-center text-muted-foreground"
                                    >
                                        Keine Benutzer gefunden.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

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

    const submit = (event: FormEvent) => {
        event.preventDefault();

        form.submit(
            user ? UserController.update(user.id) : UserController.store(),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="space-y-6">
                    <DialogHeader>
                        <DialogTitle>
                            {user ? 'Benutzer bearbeiten' : 'Benutzer anlegen'}
                        </DialogTitle>
                        <DialogDescription>
                            {user
                                ? 'Name, E-Mail, Rolle und Status ändern.'
                                : 'Ohne Passwort bekommt der Benutzer eine E-Mail, mit der er sein Passwort selbst setzt.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="user-name">Name</Label>
                        <Input
                            id="user-name"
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
                        <Label htmlFor="user-email">E-Mail-Adresse</Label>
                        <Input
                            id="user-email"
                            type="email"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                            required
                            autoComplete="off"
                        />
                        <InputError message={form.errors.email} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="user-role">Rolle</Label>
                        <Select
                            value={form.data.role_id}
                            onValueChange={(value) =>
                                form.setData('role_id', value)
                            }
                        >
                            <SelectTrigger id="user-role" className="w-full">
                                <SelectValue placeholder="Rolle wählen" />
                            </SelectTrigger>
                            <SelectContent>
                                {roles.map((role) => (
                                    <SelectItem
                                        key={role.id}
                                        value={String(role.id)}
                                    >
                                        {role.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.role_id} />
                    </div>

                    <div className="flex items-center gap-3">
                        <Checkbox
                            id="user-active"
                            checked={form.data.is_active}
                            disabled={isSelf}
                            onCheckedChange={(checked) =>
                                form.setData('is_active', checked === true)
                            }
                        />
                        <Label htmlFor="user-active">
                            Aktiv – darf sich anmelden
                        </Label>
                    </div>
                    <InputError message={form.errors.is_active} />

                    <div className="grid gap-2">
                        <Label htmlFor="user-password">
                            {user ? 'Neues Passwort' : 'Passwort'}
                        </Label>
                        <PasswordInput
                            id="user-password"
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                            autoComplete="new-password"
                            placeholder={
                                user
                                    ? 'Leer lassen: bleibt unverändert'
                                    : 'Leer lassen: Einladung per E-Mail'
                            }
                        />
                        <InputError message={form.errors.password} />
                    </div>

                    {form.data.password !== '' && (
                        <div className="grid gap-2">
                            <Label htmlFor="user-password-confirmation">
                                Passwort bestätigen
                            </Label>
                            <PasswordInput
                                id="user-password-confirmation"
                                value={form.data.password_confirmation}
                                onChange={(event) =>
                                    form.setData(
                                        'password_confirmation',
                                        event.target.value,
                                    )
                                }
                                autoComplete="new-password"
                            />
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
                            disabled={form.processing}
                            data-test="save-user-button"
                        >
                            {user ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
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
        <Dialog
            open={user !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Benutzer löschen?</DialogTitle>
                    <DialogDescription>
                        {user?.name} ({user?.email}) wird endgültig gelöscht.
                        Wer nur vorübergehend keinen Zugang haben soll, wird
                        besser deaktiviert.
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
                        data-test="confirm-delete-user-button"
                    >
                        Löschen
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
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
