<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RoleRequest;
use App\Models\Role;
use App\Models\User;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * Rollen und ihre Rechtematrix.
 *
 * Systemrollen lassen sich nicht löschen; die Vollzugriff-Rolle hat keine
 * Matrix (sie darf alles) und ist nur für Admins bearbeitbar. Wer selbst kein
 * Admin ist, kann nur Rechte vergeben, die er selbst hat – sonst wäre
 * roles.update eine Hintertür zu jedem anderen Recht.
 */
class RoleController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/roles/index', [
            'roles' => Role::query()
                ->withCount('users')
                ->orderByDesc('full_access')
                ->orderByDesc('is_system')
                ->orderBy('name')
                ->get()
                ->map(fn (Role $role) => [
                    'id' => $role->id,
                    'name' => $role->name,
                    'description' => $role->description,
                    'permissions' => Role::sanitizePermissions($role->permissions ?? []),
                    'full_access' => $role->full_access,
                    'is_system' => $role->is_system,
                    'users_count' => $role->users_count,
                ]),
            'areas' => Permissions::areas(),
            'abilities' => Permissions::abilities(),
        ]);
    }

    public function store(RoleRequest $request): RedirectResponse
    {
        $permissions = $request->permissions();
        $this->ensureMayGrant($request->user(), $permissions);

        $role = Role::create([
            'name' => $request->validated('name'),
            'description' => $request->validated('description'),
            'permissions' => $permissions,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Role :name created.', ['name' => $role->name])]);

        return to_route('admin.roles.index');
    }

    public function update(RoleRequest $request, Role $role): RedirectResponse
    {
        $actor = $request->user();
        abort_if($role->full_access && ! $actor->isAdmin(), HttpResponse::HTTP_FORBIDDEN);

        $role->fill([
            'name' => $request->validated('name'),
            'description' => $request->validated('description'),
        ]);

        if (! $role->full_access) {
            $permissions = $request->permissions();
            $this->ensureMayGrant($actor, $permissions);
            $role->permissions = $permissions;
        }

        $role->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Role :name saved.', ['name' => $role->name])]);

        return to_route('admin.roles.index');
    }

    public function destroy(Request $request, Role $role): RedirectResponse
    {
        if ($role->is_system) {
            throw ValidationException::withMessages(['role' => __('System roles cannot be deleted.')]);
        }

        $count = $role->users()->count();

        if ($count > 0) {
            throw ValidationException::withMessages([
                'role' => trans_choice('The role is still assigned to :count user.|The role is still assigned to :count users.', $count, ['count' => $count]),
            ]);
        }

        $role->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Role :name deleted.', ['name' => $role->name])]);

        return to_route('admin.roles.index');
    }

    /**
     * @param  array<string, list<string>>  $permissions
     */
    private function ensureMayGrant(User $actor, array $permissions): void
    {
        if ($actor->isAdmin()) {
            return;
        }

        $own = $actor->permissionList();

        foreach ($permissions as $area => $abilities) {
            foreach ($abilities as $ability) {
                if (! in_array("{$area}.{$ability}", $own, true)) {
                    throw ValidationException::withMessages([
                        'permissions' => __('You can only grant permissions you have yourself.'),
                    ]);
                }
            }
        }
    }
}
