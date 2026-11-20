import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from '@/lib/toast';
import RoleController from '@/actions/App/Http/Controllers/Admin/RoleController';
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

export default function RolesIndex({ roles, areas, abilities }: Props) {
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

            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Rollen"
                        description="Rechte je Bereich bündeln und Benutzern zuweisen"
                    />

                    {can('roles.create') && (
                        <Button onClick={() => setEditing('new')}>
                            <Plus />
                            Rolle anlegen
                        </Button>
                    )}
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {roles.map((role) => (
                        <div
                            key={role.id}
                            className="flex flex-col gap-3 rounded-xl border border-sidebar-border/70 p-4 dark:border-sidebar-border"
                            data-test={`role-card-${role.name}`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2 font-medium">
                                        {role.full_access && (
                                            <ShieldCheck className="size-4" />
                                        )}
                                        {role.name}
                                        {role.is_system && (
                                            <Badge variant="outline">
                                                System
                                            </Badge>
                                        )}
                                    </div>
                                    {role.description && (
                                        <p className="text-sm text-muted-foreground">
                                            {role.description}
                                        </p>
                                    )}
                                </div>

                                <div className="flex shrink-0 gap-1">
                                    {can('roles.update') &&
                                        (isAdmin || !role.full_access) && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setEditing(role)}
                                                aria-label={`${role.name} bearbeiten`}
                                            >
                                                <Pencil />
                                            </Button>
                                        )}
                                    {can('roles.delete') && !role.is_system && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => setDeleting(role)}
                                            aria-label={`${role.name} löschen`}
                                        >
                                            <Trash2 />
                                        </Button>
                                    )}
                                </div>
                            </div>

                            <p className="text-sm">{summary(role)}</p>

                            <div className="mt-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Users className="size-3.5" />
                                {role.users_count === 1
                                    ? '1 Benutzer'
                                    : `${role.users_count} Benutzer`}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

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

    const submit = (event: FormEvent) => {
        event.preventDefault();

        form.submit(
            role ? RoleController.update(role.id) : RoleController.store(),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl">
                <form onSubmit={submit} className="space-y-6">
                    <DialogHeader>
                        <DialogTitle>
                            {role ? 'Rolle bearbeiten' : 'Rolle anlegen'}
                        </DialogTitle>
                        <DialogDescription>
                            {fullAccess
                                ? 'Diese Rolle hat Vollzugriff. Ihre Rechte lassen sich nicht einschränken.'
                                : 'Rechte je Bereich. Anlegen, Bearbeiten und Löschen schließen Sehen ein.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2">
                        <Label htmlFor="role-name">Name</Label>
                        <Input
                            id="role-name"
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
                        <Label htmlFor="role-description">Beschreibung</Label>
                        <textarea
                            id="role-description"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            rows={2}
                            className="min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
                        <InputError message={form.errors.description} />
                    </div>

                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-muted-foreground">
                                <tr>
                                    <th className="px-3 py-2 text-left font-medium">
                                        Bereich
                                    </th>
                                    {Object.entries(abilities).map(
                                        ([key, label]) => (
                                            <th
                                                key={key}
                                                className="px-3 py-2 text-center font-medium"
                                            >
                                                {label}
                                            </th>
                                        ),
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(areas).map(
                                    ([area, areaLabel]) => (
                                        <tr key={area} className="border-t">
                                            <td className="px-3 py-2 font-medium">
                                                {areaLabel}
                                            </td>
                                            {Object.entries(abilities).map(
                                                ([ability, abilityLabel]) => (
                                                    <td
                                                        key={ability}
                                                        className="px-3 py-2 text-center"
                                                    >
                                                        <Checkbox
                                                            checked={has(
                                                                area,
                                                                ability,
                                                            )}
                                                            disabled={
                                                                fullAccess ||
                                                                !mayGrant(
                                                                    area,
                                                                    ability,
                                                                )
                                                            }
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                toggle(
                                                                    area,
                                                                    ability,
                                                                    checked ===
                                                                        true,
                                                                )
                                                            }
                                                            aria-label={`${areaLabel}: ${abilityLabel}`}
                                                            data-test={`perm-${area}-${ability}`}
                                                        />
                                                    </td>
                                                ),
                                            )}
                                        </tr>
                                    ),
                                )}
                            </tbody>
                        </table>
                    </div>
                    <InputError message={form.errors.permissions} />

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
                            data-test="save-role-button"
                        >
                            {role ? 'Speichern' : 'Anlegen'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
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
        <Dialog
            open={role !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Rolle löschen?</DialogTitle>
                    <DialogDescription>
                        Die Rolle „{role?.name}“ wird gelöscht. Das geht nur,
                        solange ihr keine Benutzer mehr zugewiesen sind.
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

RolesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Rollen',
            href: index(),
        },
    ],
};
