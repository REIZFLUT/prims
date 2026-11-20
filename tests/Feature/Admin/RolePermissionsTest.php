<?php

namespace Tests\Feature\Admin;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class RolePermissionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_system_roles_exist_after_migration()
    {
        $this->assertTrue(Role::query()->where('name', 'Administrator')->where('full_access', true)->where('is_system', true)->exists());
        $this->assertSame('Benutzer', Role::defaultRole()?->name);
    }

    public function test_sanitize_drops_unknown_entries_and_implies_view()
    {
        $this->assertSame(
            ['users' => ['view', 'update']],
            Role::sanitizePermissions([
                'users' => ['update', 'fly'],
                'unknown' => ['view'],
                'roles' => [],
            ]),
        );
    }

    public function test_gate_resolves_permissions_through_the_role()
    {
        $user = User::factory()->withPermissions(['users' => ['view']])->create();

        $this->assertTrue(Gate::forUser($user)->allows('users.view'));
        $this->assertFalse(Gate::forUser($user)->allows('users.update'));
        $this->assertFalse(Gate::forUser($user)->allows('roles.view'));
    }

    public function test_admins_have_every_permission()
    {
        $admin = User::factory()->admin()->create();

        $this->assertTrue(Gate::forUser($admin)->allows('roles.delete'));
        $this->assertSame(count(config('permissions.areas')) * 4, count($admin->permissionList()));
    }

    public function test_inactive_users_have_no_permissions()
    {
        $admin = User::factory()->admin()->inactive()->create();

        $this->assertFalse(Gate::forUser($admin)->allows('users.view'));
        $this->assertSame([], $admin->permissionList());
    }

    public function test_permissions_are_shared_with_the_frontend()
    {
        $user = User::factory()->withPermissions(['users' => ['view']])->create();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn ($page) => $page->where('auth.permissions', ['users.view']));
    }
}
