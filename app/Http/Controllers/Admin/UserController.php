<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UserRequest;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * Benutzerverwaltung. Logik nach ArchStudio (AdminUserController), aber mit
 * globalen Rollen statt admin/user-Spalte.
 *
 * Regeln, die nicht in der Validierung stehen:
 * - Nur Admins dürfen die Vollzugriff-Rolle vergeben und Admins bearbeiten.
 * - Niemand deaktiviert, degradiert oder löscht sich selbst.
 * - Der letzte aktive Admin bleibt erhalten.
 */
class UserController extends Controller
{
    public function index(): Response
    {
        $users = User::query()
            ->with('role:id,name,full_access')
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_active' => $user->is_active,
                'role_id' => $user->role_id,
                'role' => $user->role?->only(['id', 'name', 'full_access']),
                'two_factor_enabled' => $user->two_factor_confirmed_at !== null,
                'created_at' => $user->created_at?->toIso8601String(),
            ]);

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'roles' => Role::query()->orderByDesc('full_access')->orderBy('name')->get(['id', 'name', 'full_access', 'is_system']),
            'defaultRoleId' => Role::defaultRole()?->id,
        ]);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        $role = Role::findOrFail($request->integer('role_id'));
        $this->ensureMayAssign($request->user(), $role);

        $password = $request->validated('password');

        $user = new User([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'password' => $password ?: Str::password(40),
            'role_id' => $role->id,
            'is_active' => $request->boolean('is_active'),
        ]);
        // Angelegt von einem Admin, die Adresse gilt damit als bestätigt.
        $user->email_verified_at = now();
        $user->save();

        if (! $password) {
            Password::sendResetLink(['email' => $user->email]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $password
                ? __('User :name created.', ['name' => $user->name])
                : __('User :name created, invitation sent.', ['name' => $user->name]),
        ]);

        return to_route('admin.users.index');
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        $this->ensureMayManage($actor, $user);

        $role = Role::findOrFail($request->integer('role_id'));
        $this->ensureMayAssign($actor, $role);

        $isActive = $request->boolean('is_active');
        $staysAdmin = $role->full_access && $isActive;

        if ($actor->is($user)) {
            if (! $isActive) {
                throw ValidationException::withMessages(['is_active' => __('You cannot deactivate yourself.')]);
            }

            if ($actor->isAdmin() && ! $role->full_access) {
                throw ValidationException::withMessages(['role_id' => __('You cannot remove your own administrator role.')]);
            }
        }

        if ($user->isAdmin() && ! $staysAdmin && $this->activeAdminCount() <= 1) {
            throw ValidationException::withMessages(['role_id' => __('The last active administrator must remain.')]);
        }

        $user->fill([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'role_id' => $role->id,
            'is_active' => $isActive,
        ]);

        if ($password = $request->validated('password')) {
            $user->password = $password;
        }

        $user->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User :name saved.', ['name' => $user->name])]);

        return to_route('admin.users.index');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        $this->ensureMayManage($actor, $user);

        if ($actor->is($user)) {
            throw ValidationException::withMessages(['user' => __('You cannot delete yourself.')]);
        }

        if ($user->isAdmin() && $this->activeAdminCount() <= 1) {
            throw ValidationException::withMessages(['user' => __('The last active administrator must remain.')]);
        }

        $user->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User :name deleted.', ['name' => $user->name])]);

        return to_route('admin.users.index');
    }

    public function sendPasswordLink(Request $request, User $user): RedirectResponse
    {
        $this->ensureMayManage($request->user(), $user);

        $status = Password::sendResetLink(['email' => $user->email]);

        Inertia::flash('toast', $status === Password::RESET_LINK_SENT
            ? ['type' => 'success', 'message' => __('Password reset link sent to :email.', ['email' => $user->email])]
            : ['type' => 'error', 'message' => __($status)]);

        return to_route('admin.users.index');
    }

    /**
     * Wer kein Admin ist, darf keine Admins bearbeiten oder löschen.
     */
    private function ensureMayManage(User $actor, User $user): void
    {
        abort_if($user->isAdmin() && ! $actor->isAdmin(), HttpResponse::HTTP_FORBIDDEN);
    }

    /**
     * Die Vollzugriff-Rolle vergeben nur Admins, sonst könnte sich jeder mit
     * dem Recht users.update selbst zum Admin machen.
     */
    private function ensureMayAssign(User $actor, Role $role): void
    {
        abort_if($role->full_access && ! $actor->isAdmin(), HttpResponse::HTTP_FORBIDDEN);
    }

    private function activeAdminCount(): int
    {
        return User::query()
            ->where('is_active', true)
            ->whereHas('role', fn ($query) => $query->where('full_access', true))
            ->count();
    }
}
